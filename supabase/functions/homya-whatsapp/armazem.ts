// Mya no WhatsApp (piloto) — onde o webhook guarda o que é DELE (fila de entrada, códigos de conexão, vínculos, propostas, contagens).
// Nada aqui é dado da casa: tarefas, compromissos, compras e anotações só se leem e gravam pelo motor da Mya, com o token delegado da
// pessoa (RLS). A implementação real chama as funções wa_* do banco (migração v213), que só a service_role executa; os testes usam
// a versão em memória de __tests__/apoio/whatsapp.ts, com as mesmas regras.

export type Item = { bloco: string; args: Record<string, unknown> };

export type Vinculo = {
  id: string;
  user_id: string;
  chave_b: string | null; // HMAC do BSUID
  chave_t: string | null; // HMAC do telefone
  destino_cifrado: string; // para onde responder (telefone ou BSUID), no cofre
  casa_atual: string | null;
  casa_padrao: string | null;
  refresh_cifrado: string; // o token de renovação da autorização delegada, no cofre
  refresh_versao: number;
  historico_cifrado: string | null; // as últimas falas (no cofre), para a Mya entender "sim, às 15h"; somem em 30 min
  historico_ate: string | null;
  ultimo_uso: string;
};

export type EstadoProposta = 'aberta' | 'aplicando' | 'feita' | 'parcial' | 'falhou' | 'cancelada' | 'desfazendo' | 'desfeita';
export type Proposta = {
  id: string;
  vinculo_id: string;
  user_id: string;
  casa_id: string;
  itens: Item[];
  marca: string; // os 8 primeiros do hash do conteúdo: vai no id do botão e prende o botão a ESTE conteúdo
  estado: EstadoProposta;
  expira: string;
  desfazer: Item[] | null;
  desfazer_ate: string | null;
};

export type Tomada = { ok: true; proposta: Proposta } | { ok: false; estado: EstadoProposta | 'vencida' | 'nao_achada' };

export type Desafio = { id: string; user_id: string; estado: 'aberto' | 'recebido' | 'confirmado'; rotulo_cifrado: string | null; verificador_cifrado: string };

export interface Armazem {
  /** Fila de entrada: false = a Meta mandou de novo (o id já estava). O conteúdo vai no cofre e sai quando termina. */
  guardarEntrada(e: { id: string; fila: string; quando: number; conteudo: string }): Promise<boolean>;
  /** A próxima pendente (de uma fila, ou de qualquer uma), com prazo de 90 s; nunca duas da mesma fila ao mesmo tempo. */
  pegarEntrada(fila?: string): Promise<{ id: string; fila: string; conteudo: string; tentativas: number } | null>;
  /** ok = feita (o conteúdo é apagado). Falha volta para a fila até 3 tentativas; depois fica "falhou", também sem conteúdo. */
  fecharEntrada(id: string, ok: boolean): Promise<void>;

  /** Até 5 códigos por pessoa por hora. */
  criarDesafio(d: { user_id: string; codigo: string; verificador_cifrado: string; expira: string }): Promise<{ id: string } | { erro: 'limite' }>;
  /** O código chegou pelo WhatsApp: só se aberto e no prazo; uma vez só. */
  receberDesafio(d: { codigo: string; chave_b: string | null; chave_t: string | null; destino_cifrado: string; rotulo_cifrado: string }): Promise<{ id: string } | null>;
  /** user_id null = o retorno do OAuth (o servidor ainda não sabe quem é; confere depois pelo token). */
  lerDesafio(id: string, user_id: string | null): Promise<Desafio | null>;
  /** Fecha o desafio e cria o vínculo (o mesmo remetente perde o vínculo antigo, de qualquer conta). */
  ativarVinculo(d: { desafio_id: string; user_id: string; refresh_cifrado: string }): Promise<{ id: string } | null>;

  /** Pelo BSUID primeiro; pelo telefone só quando o vínculo não tem BSUID ou a mensagem não traz. Ativo e usado nos últimos 30 dias. */
  acharVinculo(k: { b: string | null; t: string | null }): Promise<Vinculo | null>;
  vinculosDe(user_id: string): Promise<Vinculo[]>;
  atualizarVinculo(id: string, m: Partial<Pick<Vinculo, 'casa_atual' | 'casa_padrao' | 'chave_b' | 'historico_cifrado' | 'historico_ate' | 'destino_cifrado'>> & { uso?: boolean }): Promise<void>;
  /** Troca o token de renovação só se ninguém trocou antes (versão). */
  trocarRefresh(id: string, versao: number, novo: string): Promise<boolean>;
  /** Revoga e apaga o token. user_id = a pessoa pelo app (só o dela); null = pelo próprio WhatsApp ou pelo sistema. */
  revogarVinculo(id: string, user_id: string | null): Promise<boolean>;

  /** Limite por chave numa janela (segundos). true = ainda pode. */
  contar(chave: string, janela: number, maximo: number): Promise<boolean>;

  criarProposta(p: Omit<Proposta, 'id' | 'estado' | 'desfazer' | 'desfazer_ate'>): Promise<string>;
  /** Troca o estado de uma vez só (uso único): confere vínculo, marca, prazo e o estado de antes. */
  tomarProposta(o: { id: string; vinculo_id: string; marca: string; de: EstadoProposta[]; para: EstadoProposta; agora: string; prazo: 'expira' | 'desfazer_ate' }): Promise<Tomada>;
  fecharProposta(id: string, estado: EstadoProposta, desfazer?: Item[] | null, desfazer_ate?: string | null): Promise<void>;
}

/* ---------- a real: as funções wa_* da v213 (só a service_role executa) ---------- */

type Rpc = (fn: string, args: Record<string, unknown>) => Promise<{ data: unknown; error: { message: string } | null }>;

export function armazemDoBanco(rpc: Rpc): Armazem {
  const chamar = async <T>(fn: string, args: Record<string, unknown>): Promise<T> => {
    const { data, error } = await rpc(fn, args);
    if (error) throw new Error(`armazem: ${fn}`); // nunca a mensagem do banco no log (pode citar valores)
    return data as T;
  };
  return {
    guardarEntrada: e => chamar('wa_entrada_guardar', { p_id: e.id, p_fila: e.fila, p_quando: e.quando, p_conteudo: e.conteudo }),
    pegarEntrada: fila => chamar('wa_entrada_pegar', { p_fila: fila ?? null }),
    fecharEntrada: (id, ok) => chamar('wa_entrada_fechar', { p_id: id, p_ok: ok }),
    criarDesafio: d => chamar('wa_desafio_criar', { p_user: d.user_id, p_codigo: d.codigo, p_verificador: d.verificador_cifrado, p_expira: d.expira }),
    receberDesafio: d => chamar('wa_desafio_receber', { p_codigo: d.codigo, p_chave_b: d.chave_b, p_chave_t: d.chave_t, p_destino: d.destino_cifrado, p_rotulo: d.rotulo_cifrado }),
    lerDesafio: (id, user) => chamar('wa_desafio_ler', { p_id: id, p_user: user }),
    ativarVinculo: d => chamar('wa_vinculo_ativar', { p_desafio: d.desafio_id, p_user: d.user_id, p_refresh: d.refresh_cifrado }),
    acharVinculo: k => chamar('wa_vinculo_achar', { p_chave_b: k.b, p_chave_t: k.t }),
    vinculosDe: async user => (await chamar<Vinculo[] | null>('wa_vinculos_de', { p_user: user })) ?? [],
    atualizarVinculo: (id, m) => chamar('wa_vinculo_atualizar', { p_id: id, p_mudar: m }),
    trocarRefresh: (id, versao, novo) => chamar('wa_vinculo_trocar_refresh', { p_id: id, p_versao: versao, p_refresh: novo }),
    revogarVinculo: (id, user) => chamar('wa_vinculo_revogar', { p_id: id, p_user: user }),
    contar: (chave, janela, maximo) => chamar('wa_contar', { p_chave: chave, p_janela: janela, p_maximo: maximo }),
    criarProposta: p => chamar('wa_proposta_criar', { p_vinculo: p.vinculo_id, p_user: p.user_id, p_casa: p.casa_id, p_itens: p.itens, p_marca: p.marca, p_expira: p.expira }),
    tomarProposta: o => chamar('wa_proposta_tomar', { p_id: o.id, p_vinculo: o.vinculo_id, p_marca: o.marca, p_de: o.de, p_para: o.para, p_agora: o.agora, p_prazo: o.prazo }),
    fecharProposta: (id, estado, desfazer, ate) => chamar('wa_proposta_fechar', { p_id: id, p_estado: estado, p_desfazer: desfazer ?? null, p_desfazer_ate: ate ?? null }),
  };
}
