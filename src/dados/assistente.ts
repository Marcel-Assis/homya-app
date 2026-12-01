/* Homya 2.0 — o assistente no app (ADR 0005 e 0006): entende o pedido (IA no servidor, ou o intérprete local sem rede), monta a
   revisão pelo planejador e aplica só o que a pessoa aprovou, pelas MESMAS gravações das telas (useTarefas, useCompromissos,
   useCompras: fila + RLS + Desfazer). Registro e retorno vão pela fila, na ordem (o banco confere a flag e o dono no envio).
   A memória é online, como a faixa privada dos planos: a tela mostra na hora se o banco recusou (repetida, cheia, outra versão).
   O texto do pedido nunca é guardado: vai só para a função, que também não o grava. */
import { useCallback, useRef } from 'react';

import { hojeStr } from '@/lib/datas';
import { interpretarLocal } from '../../supabase/functions/assistente/simulado';
import { blocoHabitoValido, validarPedido, type Pedido } from '../../supabase/functions/assistente/contrato';
import { useCompras } from './compras';
import { useCompromissos } from './compromissos';
import { useHabitos } from './habitos';
import { MAX_ATIVOS } from './regras/habitos';
import { meusAtivos } from './regras/habitos/progresso';
import { montarHabitoComposto } from './regras/assistente/habitos';
import { listarPlanosPessoais, lerLinhaPlanos, operacaoExcecao, operacaoPlano, enviarOperacaoPlano } from './planosPessoais';
import { useDados } from './dados';
import { chamarFuncao, novoId } from './fila';
import { podeMudar } from './regras/tarefas';
import { diaDoAssistente, incluirAtividades, incluirPlanos, pedePlano, selecionarMemoria, consultarRecorteOperacional, escoposDoPedido, type DiaDoAssistente } from './regras/assistente/dia';
import { formReagendado, formTarefaDaOperacao, type Operacao, type Revisao } from './regras/assistente/operacoes';
import { criarControleRevisao, revisaoDoPedido } from './regras/assistente/revisao';
import { consultarChatGPTLocal } from './regras/assistente/chatgptLocal';
import { validarConsumo, type ConsumoMes } from './regras/assistente/consumo';
import { useSessao } from './sessao';
import { supabase } from './supabase';
import { useTarefas } from './tarefas';

export type Fonte = 'ia' | 'simulado' | 'local' | 'chatgpt-local';
export type Entendido = { execucao: string; pedido: Pedido; revisao: Revisao; fonte: Fonte; diaUsado: DiaDoAssistente; limite?: boolean };
type Desfazer = () => void | Promise<void | string>;
export type Resultado = { aplicadas: number; falhas: string[]; desfazer: (() => Promise<string[]>) | null };
export type Fato = { id: string; categoria: string; chave: string; valor: string; fonte: string; valido_ate: string | null; versao: number; updated_at: string };

const agoraMin = (d = new Date()) => d.getHours() * 60 + d.getMinutes();
const hhmm = (m: number) => `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;

/** Só quem tem a flag no app_metadata (o admin liga; a pessoa não consegue mudar). O servidor confere de novo. */
export function useAssistenteLiberado() {
  const { sessao } = useSessao();
  return sessao?.user.app_metadata?.homya_assistente === true;
}

export function useAssistente() {
  const liberado = useAssistenteLiberado();
  const { dados, eu, casaId } = useDados();
  const tarefas = useTarefas();
  const habitos = useHabitos();
  const compromissos = useCompromissos();
  const compras = useCompras();
  const controle = useRef(criarControleRevisao());

  const entender = useCallback(
    async (texto: string, memoria: Fato[] = [], usarIA = false, codigoChatGPT?: string): Promise<Entendido> => {
      const hoje = hojeStr(), agora = agoraMin();
      let d = diaDoAssistente(hoje, agora, dados.tarefas, dados.compromissos, dados.compras, eu ? { eu, membros: dados.membros } : undefined);
      if (liberado && eu && pedePlano(texto)) {
        try { d = incluirPlanos(d, await listarPlanosPessoais(eu)); } catch { /* sem rede: não inventar plano */ }
      }
      const recorte = consultarRecorteOperacional(d, escoposDoPedido(texto), texto);
      const contexto = { texto, hoje, agora: hhmm(agora), itens: recorte.itens, memoria: selecionarMemoria(memoria, texto, hoje).map(f => ({ chave: f.chave, valor: f.valor })) };
      let pedido: Pedido | null = null, fonte: Fonte = 'local', limite = false;
      if (codigoChatGPT !== undefined) {
        if (!liberado || !eu || (await supabase.auth.getSession()).data.session?.user.id !== eu) throw new Error('Conta indisponível.');
        pedido = await consultarChatGPTLocal(contexto, codigoChatGPT);
        if ((await supabase.auth.getSession()).data.session?.user.id !== eu) throw new Error('Conta mudou.');
        fonte = 'chatgpt-local';
      } else if (usarIA) {
        try {
        if (!eu || (await supabase.auth.getSession()).data.session?.user.id !== eu) throw new Error('conta mudou');
        const { data, error } = await supabase.functions.invoke('assistente', {
          body: { usarIA: true, ...contexto },
        });
        const v = !error ? validarPedido(data?.pedido) : null; // a resposta do servidor também passa pelo contrato
        if (v?.ok) { pedido = v.pedido; fonte = data.fonte === 'ia' ? 'ia' : 'simulado'; limite = fonte === 'simulado' && data.motivo === 'limite'; }
        } catch { /* sem rede: o intérprete local responde */ }
      }
      // Uma resposta do fornecedor só pode citar as referências efetivamente compartilhadas.
      // O planejador mantém o snapshot completo no aparelho para proteger os compromissos.
      if (pedido) d = { ...d, refs: recorte.refs };
      else pedido = interpretarLocal(texto, hoje, d.refs);
      let planosIncompletos = false;
      if (liberado && eu && pedido.intencoes.some(i => i.tipo === 'replanejar_dia' && i.data === hoje)) {
        try {
          const linhas = await lerLinhaPlanos(eu, hoje, Intl.DateTimeFormat().resolvedOptions().timeZone);
          const antes = d.dia.itens.length;
          d = incluirAtividades(d, linhas);
          planosIncompletos = d.dia.itens.length - antes < linhas.filter(a => !a.feito && a.valorRegistro === undefined && a.modo !== 'link').length;
        } catch { planosIncompletos = true; }
      }
      const revisao = revisaoDoPedido(pedido, d);
      if (planosIncompletos) revisao.observacoes.push('Nem todas as atividades dos planos puderam entrar no cálculo. Confira os horários na tela Hoje.');
      const e: Entendido = { execucao: novoId(), pedido, revisao, fonte, diaUsado: d, limite };
      controle.current.publicar(e.execucao, { pessoa: eu ?? null, casa: casaId ?? null, dia: hoje }, e.revisao.operacoes);
      return e;
    },
    [dados.tarefas, dados.compromissos, dados.compras, dados.membros, eu, casaId, liberado],
  );

  /* aplica uma operação pela gravação da tela dela; devolve o Desfazer ou um motivo de falha */
  const uma = useCallback(
    async (o: Operacao, hoje: string, novosHabitos: number): Promise<Desfazer | string> => {
      const a = o.args;
      switch (o.ferramenta) {
        case 'tarefa.reagendar': {
          const t = tarefas.tarefas.find(x => x.id === o.alvo);
          if (!t || t.status !== 'open') return 'a tarefa não está mais aberta';
          if (!eu || !podeMudar(t, eu, dados.membros)) return 'você não pode editar esta tarefa';
          const f = formReagendado(t, a, hoje);
          if (!f) return 'a mudança não é compatível com o horário ou a recorrência da tarefa';
          const des = tarefas.salvar(t, f);
          return des ?? (() => {});
        }
        case 'tarefa.criar': {
          const r = tarefas.criar(formTarefaDaOperacao(a, hoje, novoId));
          return r ? r.desfazer : 'sem casa aberta para criar a tarefa';
        }
        case 'habito.criar': {
          if (!habitos.ctx || meusAtivos(habitos.ctx).length + novosHabitos >= MAX_ATIVOS) return 'limite de hábitos ativos atingido ou conta indisponível';
          const b: unknown = JSON.parse(String(a.habito));
          if (!blocoHabitoValido(b)) return 'parâmetros de hábito inválidos';
          const m = montarHabitoComposto(b, hoje);
          if ('erro' in m) return m.erro.frase;
          const r = habitos.criar(m.row);
          return r.g ? r.desfazer : 'não foi possível criar o hábito';
        }
        case 'atividade.reagendar': {
          if (!eu || a.data !== hoje || typeof a.plano !== 'string' || typeof a.atividade !== 'string' ||
            typeof a.revisao !== 'number' || typeof a.versao !== 'number' || typeof a.duracao !== 'number') return 'atividade indisponível';
          const op = operacaoExcecao(eu, a.plano, a.revisao, hoje, a.atividade, a.versao, true, typeof a.hora === 'string' ? a.hora : null, a.duracao);
          const r = await enviarOperacaoPlano(op);
          if (r.estado !== 'ok') return r.estado === 'incerta' ? 'INCERTA: confira o plano antes de tentar novamente.' : r.mensagem;
          const ativa = a.anteriorAtiva === 1;
          const inversa = operacaoExcecao(eu, a.plano, a.revisao, hoje, a.atividade, a.versao + 1, ativa, ativa && typeof a.anteriorHora === 'string' ? a.anteriorHora : null, ativa && typeof a.anteriorDuracao === 'number' ? a.anteriorDuracao : null);
          return async () => {
            const volta = await enviarOperacaoPlano(inversa);
            return volta.estado === 'ok' ? undefined : volta.mensagem;
          };
        }
        case 'plano.pausar': {
          if (!eu || !o.alvo || typeof a.revisao !== 'number') return 'plano indisponível';
          const op = operacaoPlano(eu, o.alvo, 'status', a.revisao, { from: 'active', to: 'paused' });
          const r = await enviarOperacaoPlano(op);
          if (r.estado !== 'ok') return r.estado === 'incerta' ? 'INCERTA: confira o plano antes de tentar novamente.' : r.mensagem;
          const inversa = operacaoPlano(eu, o.alvo, 'status', a.revisao, { from: 'paused', to: 'active' });
          return async () => {
            const volta = await enviarOperacaoPlano(inversa);
            return volta.estado === 'ok' ? undefined : volta.mensagem;
          };
        }
        case 'compromisso.criar': {
          const des = compromissos.criar({ titulo: String(a.titulo), dia: String(a.dia), hora: String(a.hora ?? ''), ate: '', todoAno: false, soEu: true });
          return des ?? 'sem casa aberta para criar o compromisso';
        }
        case 'compra.adicionar': {
          const r = compras.anotarItem(String(a.nome), a.quantidade && Number(a.quantidade) > 1 ? `${a.quantidade} un` : null);
          if (r.ja) return () => {}; // já estava na lista: nada a desfazer
          return r.desfazer ?? 'não deu para pôr na lista';
        }
        case 'compra.marcar_comprado': {
          const i = dados.compras.find(x => x.id === o.alvo);
          if (!i) return 'o item não está mais na lista';
          return i.checked ? () => {} : compras.alternar(i);
        }
        case 'memoria.salvar': {
          const { data, error } = await supabase.rpc('assistente_memoria_salvar', {
            p_id: null as unknown as string, p_categoria: String(a.categoria), p_chave: String(a.chave), p_valor: String(a.valor),
            p_valido_ate: (a.ate ? String(a.ate) : null) as unknown as string, p_versao: 1, p_fonte: 'assistente_confirmado',
          });
          if (error || !data) return error?.code === '23505' ? 'isso já está na memória' : 'não deu para guardar na memória';
          const id = (data as { id: string }).id;
          return async () => { const r = await supabase.rpc('assistente_memoria_apagar', { p_id: id }); return r.error || r.data !== true ? 'Não foi possível confirmar a remoção da memória.' : undefined; };
        }
        default:
          return 'essa ação ainda não é feita pelo assistente';
      }
    },
    [tarefas, habitos, compromissos, compras, dados.compras, dados.membros, eu],
  );

  /** Aplica uma única vez a proposta local emitida, usando apenas os IDs selecionados e o escopo original. */
  const aplicar = useCallback(
    async (e: Entendido, ids: readonly string[]): Promise<Resultado> => {
      const hoje = hojeStr();
      const aprovadas = liberado ? controle.current.consumir(e.execucao, { pessoa: eu ?? null, casa: casaId ?? null, dia: hoje }, ids) : null;
      if (!aprovadas) return { aplicadas: 0, falhas: ['Esta proposta não está mais disponível. Faça um novo pedido.'], desfazer: null };
      const desfazeres: Desfazer[] = [];
      const falhas: string[] = [];
      let novosHabitos = 0;
      try {
        for (const [indice, o] of aprovadas.entries()) {
          try {
            if (!eu || (await supabase.auth.getSession()).data.session?.user.id !== eu) { falhas.push('A conta mudou; operações restantes não executadas.'); break; }
            const r = await uma(o, hoje, novosHabitos);
            if (typeof r === 'string') {
              falhas.push(`${o.frase}: ${r}`);
              if (r.startsWith('INCERTA:')) {
                if (indice + 1 < aprovadas.length) {
                  falhas.push('Operações restantes não executadas.');
                }
                break;
              }
            } else {
              desfazeres.push(r);
              if (o.ferramenta === 'habito.criar') novosHabitos++;
            }
          } catch {
            falhas.push(`${o.frase}: não deu certo`);
          }
        }
        const intencoes = [...new Set(e.pedido.intencoes.map(i => i.tipo).filter(t => t !== 'pergunta' && t !== 'nao_suportado' && t !== 'orientar'))];
        if (intencoes.length && eu && (await supabase.auth.getSession()).data.session?.user.id === eu) chamarFuncao('assistente_registrar', { p_id: e.execucao, p_dia: hoje, p_intencoes: intencoes, p_aplicadas: desfazeres.length, p_falhas: falhas.length }, null);
        let desfeita = false;
        return {
          aplicadas: desfazeres.length,
          falhas,
          desfazer: desfazeres.length
            ? async () => {
                if (desfeita) return ['Desfazer já solicitado. Confira as alterações.'];
                desfeita = true;
                const erros: string[] = [];
                for (const f of [...desfazeres].reverse()) {
                  try {
                    if (!eu || (await supabase.auth.getSession()).data.session?.user.id !== eu) { erros.push('Conta mudou; desfazer interrompido.'); break; }
                    const erro = await f(); if (erro) erros.push(erro);
                  } catch { erros.push('Não foi possível confirmar o desfazer.'); }
                }
                if (!erros.length && eu && (await supabase.auth.getSession()).data.session?.user.id === eu) chamarFuncao('assistente_feedback', { p_id: e.execucao, p_resultado: null, p_motivo: null, p_desfeita: true }, null);
                return erros;
              }
            : null,
        };
      } finally {
        controle.current.finalizar(e.execucao);
      }
    },
    [liberado, uma, eu, casaId],
  );

  return { liberado, entender, aplicar };
}

/** O retorno depois de aplicar (I01): só o resultado e o motivo, sem texto livre. Pela fila, depois do registro da execução. */
export function darRetorno(execucao: string, resultado: 'resolveu' | 'em_parte' | 'nao', motivo?: 'errou_o_pedido' | 'plano_ruim' | 'faltou_algo' | 'outro') {
  chamarFuncao('assistente_feedback', { p_id: execucao, p_resultado: resultado, p_motivo: motivo ?? null, p_desfeita: false }, null);
}


/* Memória pessoal (F03, M-02, M-14): ler e apagar valem mesmo sem a flag (direito do titular); criar e mudar pedem a flag. */
export async function lerMemoria(): Promise<Fato[] | null> {
  const { data, error } = await supabase.from('memory_facts').select('id,categoria,chave,valor,fonte,valido_ate,versao,updated_at').order('updated_at', { ascending: false }).limit(300);
  return error ? null : (data as Fato[]);
}
export async function salvarFato(f: { id?: string; categoria: string; chave: string; valor: string; valido_ate?: string | null; versao?: number }) {
  const { data, error } = await supabase.rpc('assistente_memoria_salvar', {
    p_id: (f.id ?? null) as unknown as string, p_categoria: f.categoria, p_chave: f.chave, p_valor: f.valor,
    p_valido_ate: (f.valido_ate ?? null) as unknown as string, p_versao: f.versao ?? 1, p_fonte: 'usuario',
  });
  if (!error) return { ok: true as const, fato: data as unknown as Fato };
  const erro = error.code === '23505' ? 'Já existe um item com esse nome.' : error.code === '40001' ? 'Mudou em outro aparelho. Abra de novo.' : error.code === '54000' ? 'A memória está cheia. Apague itens antigos.' : 'Não deu para salvar. Confira a conexão.';
  return { ok: false as const, erro };
}
export async function apagarFato(id: string) {
  const { data, error } = await supabase.rpc('assistente_memoria_apagar', { p_id: id });
  return !error && data === true;
}


/** Consulta autenticada ao gateway; nunca recebe ID de outra conta nem usa a IA. */
export async function lerConsumoIA(): Promise<ConsumoMes | null> {
  try {
    const { data, error } = await supabase.functions.invoke('assistente', { body: { acao: 'consumo' } });
    return error ? null : validarConsumo(data?.consumo);
  } catch { return null; }
}
