// Homya 2 — os blocos da Casa (lote 2B): o que a casa tem de costume em casa (Em casa), os bolsos de Finanças, as votações
// e os combinados da casa, os cômodos e o resumo da semana ou do mês. As regras são as do app (src/dados e src/dados/regras),
// copiadas aqui porque o deploy da função só leva esta pasta; __tests__/mcp-casa.test.ts confere que dão o mesmo que as do app.
// Sempre com o cliente da PESSOA (o RLS de sempre); a IA nunca recebe e-mail nem id de outra pessoa; editar e apagar pedem
// confirmado=true; cada gravação vai para o registro (registrar).
// @ts-ignore o Deno exige a extensão .ts; o tsc do app só aceitaria com allowImportingTsExtensions (os tipos continuam valendo)
import { chaveDoProduto, contaValeNoMes, diaNoFuso, dm, ehHabitoDoApp, lerId, meiaNoiteNoFuso, moeda, normalizar, somarDias, tipoDaConta, tipoDoGasto, type Ferramenta, type Json } from './blocos.ts';
// @ts-ignore idem
import { dados, quemDaCasa, registrar, texto, type Ctx } from './executar.ts';
// @ts-ignore idem
import { chaveProduto, detalheDaReceita, faltaDoCardapio, paraComparar, sabeDaCasa, textoDaReceita, type CasaDaReceita, type Receita } from './receitas.ts';

type Erro = { erro: string };
const ehErro = (x: unknown): x is Erro => typeof x === 'object' && x !== null && 'erro' in x;
const txt = (v: unknown, max: number): string | null => (typeof v === 'string' && v.trim() && v.trim().length <= max ? v.trim() : null);
const centavos = (v: number) => Math.round(v * 100) / 100;
const reais = (v: number) => moeda(v, null);

/* o esquema da resposta (outputSchema) das leituras, como em blocos.ts */
const obj = (properties: Json, required: string[] = []): Json => ({ type: 'object', properties, ...(required.length ? { required } : {}) });
const lista = (items: Json): Json => ({ type: 'array', items });
const S = { type: 'string' }, N = { type: 'number' }, B = { type: 'boolean' };
const SN = { type: ['string', 'null'] }, NN = { type: ['number', 'null'] };
const CONFIRMADO = { type: 'boolean', const: true, description: 'true só depois que a pessoa confirmou nesta conversa.' };
const LEITURA = { readOnlyHint: true, destructiveHint: false, openWorldHint: false };
const MUDA = { readOnlyHint: false, destructiveHint: true, openWorldHint: false };
const NOMES_ITENS = { type: 'array', items: { type: 'string', maxLength: 60 }, minItems: 1, maxItems: 20 };

export const FERRAMENTAS_CASA: Ferramenta[] = [
  {
    name: 'ver_em_casa',
    title: 'Ver Em casa',
    description: 'Os produtos de costume da casa (Em casa): se tem, está acabando ou acabou, se repete na lista e se já está nela.',
    inputSchema: { type: 'object', properties: {}, additionalProperties: false },
    outputSchema: obj({ produtos: lista(obj({ nome: S, quantidade: SN, estoque: S, na_lista: B, repete_a_cada_dias: NN })), acabando: lista(S) }, ['produtos', 'acabando']),
    annotations: LEITURA,
  },
  {
    name: 'mudar_em_casa',
    title: 'Mudar Em casa',
    description: 'Em casa: criar ou apagar produtos de costume, marcar o estoque (acabou já põe na lista) ou pôr na lista de compras (sem itens: os que estão acabando). Repetir: repetir_na_lista.',
    inputSchema: {
      type: 'object',
      properties: {
        acao: { type: 'string', enum: ['criar', 'editar', 'apagar', 'por_na_lista'] },
        itens: { ...NOMES_ITENS, description: 'os nomes dos produtos' },
        quantidade: { type: 'string', maxLength: 20, description: 'só criar, com um item' },
        estoque: { type: 'string', enum: ['tem', 'acabando', 'acabou'], description: 'só editar' },
        confirmado: CONFIRMADO,
      },
      required: ['acao', 'confirmado'],
      additionalProperties: false,
    },
    annotations: MUDA,
  },
  {
    name: 'ver_bolsos',
    title: 'Ver bolsos',
    description: 'Os bolsos de Finanças da pessoa (Pessoal, Casa e os que ela criou, com a renda do mês) e se o plano deixa criar outro.',
    inputSchema: { type: 'object', properties: {}, additionalProperties: false },
    outputSchema: obj({ fixos: lista(S), criados: lista(obj({ nome: S, renda: NN, itens: N })), pode_criar: B }, ['fixos', 'criados', 'pode_criar']),
    annotations: LEITURA,
  },
  {
    name: 'mudar_bolso',
    title: 'Mudar bolso',
    description: 'Cria, renomeia ou apaga um bolso criado (Pessoal e Casa não mudam). Renomear leva junto contas, gastos e entradas; apagar devolve tudo ao Pessoal. Bolso novo é do Plus.',
    inputSchema: {
      type: 'object',
      properties: {
        acao: { type: 'string', enum: ['criar', 'renomear', 'apagar'] },
        bolso: { type: 'string', maxLength: 30, description: 'o bolso de agora (renomear, apagar)' },
        nome: { type: 'string', maxLength: 30, description: 'o nome novo (criar, renomear)' },
        confirmado: CONFIRMADO,
      },
      required: ['acao', 'confirmado'],
      additionalProperties: false,
    },
    annotations: MUDA,
  },
  {
    name: 'ver_combinados',
    title: 'Ver votações e combinados',
    description: 'As votações abertas da casa (tirar a tarefa de alguém) e os combinados com o saldo de pontos da pessoa.',
    inputSchema: { type: 'object', properties: {}, additionalProperties: false },
    outputSchema: obj(
      {
        votacoes: lista(obj({ id: S, o_que: S, fecha: S, sua_vez: B, seu_voto: SN, pode_cancelar: B })),
        combinados: lista(obj({ titulo: S, pontos: N })), saldo: NN, meus_pedidos: lista(obj({ titulo: S, situacao: S })),
      },
      ['votacoes', 'combinados', 'meus_pedidos'],
    ),
    annotations: LEITURA,
  },
  {
    name: 'mudar_votacao',
    title: 'Votar ou propor',
    description: 'Vota numa votação aberta (id de ver_combinados), cancela a sua ou propõe tirar a tarefa de outra pessoa (tarefa_id): a casa vota.',
    inputSchema: {
      type: 'object',
      properties: {
        acao: { type: 'string', enum: ['votar_sim', 'votar_nao', 'cancelar', 'propor_tirar'] },
        votacao_id: { type: 'string' },
        tarefa_id: { type: 'string' },
        confirmado: CONFIRMADO,
      },
      required: ['acao', 'confirmado'],
      additionalProperties: false,
    },
    annotations: MUDA,
  },
  {
    name: 'mudar_comodos',
    title: 'Mudar cômodos',
    description: 'Adiciona, renomeia ou tira cômodos da casa (a lista está em ver_perfil). Só quem pode mexer na casa.',
    inputSchema: {
      type: 'object',
      properties: {
        acao: { type: 'string', enum: ['adicionar', 'renomear', 'tirar'] },
        comodos: { type: 'array', items: { type: 'string', maxLength: 30 }, minItems: 1, maxItems: 20, description: 'os nomes (adicionar, tirar) ou o de agora (renomear)' },
        nome: { type: 'string', maxLength: 30, description: 'o nome novo (renomear)' },
        confirmado: CONFIRMADO,
      },
      required: ['acao', 'comodos', 'confirmado'],
      additionalProperties: false,
    },
    annotations: MUDA,
  },
  {
    name: 'ver_resumo',
    title: 'Ver resumo',
    description: 'Os números da semana ou do mês: tarefas da casa por morador, contas e gastos por tipo, mercado e constância dos hábitos.',
    inputSchema: {
      type: 'object',
      properties: { periodo: { type: 'string', enum: ['esta_semana', 'semana_passada', 'este_mes', 'mes_passado'], default: 'esta_semana' } },
      additionalProperties: false,
    },
    outputSchema: obj(
      {
        de: S, ate: S,
        tarefas: obj({ feitas: N, no_prazo: N, atrasadas: N, em_dia_pct: NN, por_morador: lista(obj({ nome: S, feitas: N, no_prazo: N })) }),
        contas: obj({ venceram: N, pagas: N, no_prazo: N, pago: N, por_tipo: lista(obj({ tipo: S, total: N })) }),
        gastos: obj({ total: N, por_tipo: lista(obj({ tipo: S, total: N })) }),
        mercado: obj({ idas: N, itens: N, total: N, lojas: lista(S), mais_comprados: lista(S) }),
        habitos: obj({ dias: N, dias_com_algo: N, lista: lista(obj({ titulo: S, dias_com_registro: N, constancia_pct: N })) }),
      },
      ['de', 'ate', 'tarefas', 'contas', 'gastos', 'mercado', 'habitos'],
    ),
    annotations: LEITURA,
  },
  {
    name: 'ver_receita',
    title: 'Ver uma receita inteira',
    description: 'A receita inteira: passos, quantidades nas porções pedidas, kcal e macros da porção, custo pelas compras e o que falta (vai para a lista com adicionar_compras).',
    inputSchema: {
      type: 'object',
      properties: {
        receita_id: { type: 'string', description: 'de ver_receitas (ou o nome da receita)' },
        porcoes: { type: 'integer', minimum: 1, maximum: 50, description: 'para quantas porções; padrão o da receita' },
        semana: { type: 'boolean', description: 'true (sem receita_id): o que falta para o cardápio dos próximos 7 dias' },
      },
      additionalProperties: false,
    },
    outputSchema: obj({
      receita: { type: ['object', 'null'] },
      falta: lista(obj({ nome: S, quantidade: SN, receita: S }, ['nome'])),
    }, ['receita', 'falta']),
    annotations: LEITURA,
  },
];

/* ======================= Em casa (shopping_templates, src/dados/compras.ts e regras/compras.ts) ======================= */

/** O frequente (shopping_templates): o estoque é 2 tem, 1 acabando, 0 acabou. */
export type Frequente = { id: string; title: string; quantity: string | null; uses: number; repeat_days?: number | null; repeat_next?: string | null; repeat_ask?: boolean | null; stock?: number | null; stock_at?: string | null };
export type ItemDaLista = { title: string; checked: boolean };
export type ItemComprado = { purchase_id: string; title: string };
export type Ida = { id: string; purchased_on: string };
export const NOMES_ESTOQUE: Record<number, string> = { 2: 'Tem', 1: 'Acabando', 0: 'Acabou' };
const NIVEL: Record<string, number> = { tem: 2, acabando: 1, acabou: 0 };
/** O frequente que só guarda o "Agora não" da sugestão de repetir não é produto da casa (soResposta). */
export const soResposta = (f: Frequente) => !f.uses && f.repeat_ask === false;
/** estoqueDoFrequente do app: a compra depois de marcado volta para "tem". */
export function estoqueDoFrequente(f: Frequente, itens: ItemComprado[], compras: Ida[]) {
  if (f.stock == null || f.stock === 2) return 2;
  const k = chaveDoProduto(f.title), at = String(f.stock_at ?? '').slice(0, 10), dia = new Map(compras.map(c => [c.id, c.purchased_on]));
  return itens.some(i => chaveDoProduto(i.title) === k && String(dia.get(i.purchase_id) ?? '') > at) ? 2 : f.stock;
}
/** emCasa do app: o que falta primeiro; o que já está na lista conta como falta, mas vai depois. */
export function emCasaDe(fs: Frequente[], lista: ItemDaLista[], itens: ItemComprado[], compras: Ida[]) {
  const na = new Set(lista.filter(i => !i.checked).map(i => chaveDoProduto(i.title)));
  return fs
    .filter(f => !soResposta(f))
    .map(f => ({ f, nivel: estoqueDoFrequente(f, itens, compras), naLista: na.has(chaveDoProduto(f.title)) }))
    .sort((a, b) => (a.naLista ? 2 : a.nivel) - (b.naLista ? 2 : b.nivel));
}
export function estruturaDeEmCasa(linhas: ReturnType<typeof emCasaDe>) {
  return {
    produtos: linhas.map(({ f, nivel, naLista }) => ({ nome: f.title, quantidade: f.quantity ?? null, estoque: NOMES_ESTOQUE[nivel].toLowerCase(), na_lista: naLista, repete_a_cada_dias: f.repeat_days ?? null })),
    acabando: linhas.filter(l => l.nivel < 2 && !l.naLista).map(l => l.f.title),
  };
}
const lerNomes = (v: unknown, max = 60): string[] | Erro => {
  if (!Array.isArray(v) || !v.length || v.length > 20) return { erro: 'itens: de 1 a 20 nomes.' };
  const r: string[] = [];
  for (const x of v) {
    const t = txt(x, max);
    if (!t) return { erro: `Cada nome tem até ${max} letras.` };
    if (!r.some(y => chaveDoProduto(y) === chaveDoProduto(t))) r.push(t);
  }
  return r;
};
const achar = (nome: string, fs: Frequente[]) => fs.find(f => chaveDoProduto(f.title) === chaveDoProduto(nome)) ?? null;

export type PlanoEmCasa =
  | { acao: 'criar'; novos: { title: string; quantity: string | null }[]; ja: string[] }
  | { acao: 'apagar'; sai: Frequente[]; fora: string[] }
  | { acao: 'editar'; muda: Frequente[]; nivel: number; fora: string[]; paraLista: Frequente[] }
  | { acao: 'por_na_lista'; paraLista: Frequente[]; ja: string[]; fora: string[] };
/** mudar_em_casa: o que fazer, com as mesmas regras do app (o mesmo produto não entra duas vezes; "Acabou" põe na lista). */
export function lerMudarEmCasa(a: Json, linhas: ReturnType<typeof emCasaDe>): PlanoEmCasa | Erro {
  if (a.confirmado !== true) return { erro: 'Confirme com a pessoa antes e mande confirmado=true.' };
  const fs = linhas.map(l => l.f), naLista = (f: Frequente) => !!linhas.find(l => l.f.id === f.id)?.naLista;
  const acao = a.acao;
  if (acao === 'por_na_lista' && (a.itens === undefined || (Array.isArray(a.itens) && !a.itens.length))) {
    const acabando = linhas.filter(l => l.nivel < 2 && !l.naLista).map(l => l.f);
    if (!acabando.length) return { erro: 'Nada acabando fora da lista. Diga quais produtos pôr.' };
    return { acao, paraLista: acabando, ja: [], fora: [] };
  }
  const nomes = lerNomes(a.itens);
  if (ehErro(nomes)) return nomes;
  if (acao === 'criar') {
    const q = a.quantidade === undefined || a.quantidade === null || a.quantidade === '' ? null : txt(a.quantidade, 20);
    if (a.quantidade && !q) return { erro: 'quantidade: até 20 letras.' };
    if (q && nomes.length > 1) return { erro: 'quantidade só com um item.' };
    const ja = nomes.filter(n => achar(n, fs)).map(n => achar(n, fs)!.title);
    return { acao, novos: nomes.filter(n => !achar(n, fs)).map(n => ({ title: n.slice(0, 80), quantity: q })), ja };
  }
  const achados = nomes.map(n => achar(n, fs)).filter((f): f is Frequente => !!f);
  const fora = nomes.filter(n => !achar(n, fs));
  if (!achados.length) return { erro: `Não está em Em casa: ${fora.join(', ')}. Veja em ver_em_casa.` };
  if (acao === 'apagar') return { acao, sai: achados, fora };
  if (acao === 'editar') {
    if (typeof a.estoque !== 'string' || !(a.estoque in NIVEL)) return { erro: 'estoque: tem, acabando ou acabou.' };
    const nivel = NIVEL[a.estoque];
    return { acao, muda: achados, nivel, fora, paraLista: nivel === 0 ? achados.filter(f => !naLista(f)) : [] };
  }
  if (acao === 'por_na_lista') return { acao, paraLista: achados.filter(f => !naLista(f)), ja: achados.filter(naLista).map(f => f.title), fora };
  return { erro: 'acao: criar, editar, apagar ou por_na_lista.' };
}
/** A linha da lista de compras como o anotarItem do app grava (o nome e a quantidade do frequente). */
export const linhaDaLista = (f: Frequente, casa: string, eu: string) => ({ household_id: casa, title: f.title, quantity: f.quantity ?? null, added_by: eu, checked: false, checked_at: null, price: null });

/* ======================= bolsos (pockets, src/dados/bolsos.ts, dinheiro.ts#mudarBolso e regras/dinheiro.ts) ======================= */

/** nomeDoBolsoNovo do app: o nome arrumado (primeira maiúscula, até 30) ou a frase do erro. */
export function nomeDoBolsoNovo(t: string): { nome: string } | Erro {
  const n = t.replace(/\s+/g, ' ').trim();
  if (!n) return { erro: 'Escreva o nome do bolso, como Empresa.' };
  const nome = `${n[0].toUpperCase()}${n.slice(1)}`.slice(0, 30);
  if (/^(casa|pessoal|tudo)$/i.test(nome)) return { erro: `${nome} já existe. Escolha outro nome.` };
  return { nome };
}
/* os que nunca mudam de nome: Pessoal, Casa e a vista que junta tudo (Tudo, que a pessoa também chama de Todos) */
const FIXOS = ['casa', 'pessoal', 'tudo', 'todos'];
export const ehBolsoFixo = (n: string) => FIXOS.includes(normalizar(n));
type ComBolso = { private?: boolean | null; pocket?: string | null };
/** Os bolsos criados da pessoa: os de pockets e os que só moram nos itens dela (useMeusBolsos), em ordem de nome. */
export function bolsosDaPessoa(pockets: { name: string }[], itens: ComBolso[]): string[] {
  const dosItens = itens.filter(x => !!x.private && (x.pocket || '').trim()).map(x => (x.pocket as string).trim());
  return [...new Set([...dosItens, ...pockets.map(p => p.name)])].sort((a, b) => a.localeCompare(b));
}
/* o plano (src/dados/regras/planos.ts): o Plus da pessoa ou o Plus Casa de alguém da casa; com os planos desligados, sem limite */
export type PlanoLido = { user_id: string; until: string | null; lifetime: boolean | null; casa?: boolean | null };
export const planoAtivo = (p: PlanoLido | null | undefined, agora = new Date()) => !!p && (!!p.lifetime || !p.until || new Date(p.until) > agora);
export const planoDe = (eu: string, planos: PlanoLido[] | null, agora = new Date()) =>
  (planos || []).some(p => planoAtivo(p, agora) && (p.user_id === eu || p.casa !== false)) ? ('plus' as const) : ('free' as const);
/** O limite de bolsos além de Pessoal e Casa (PLAN_LIMITS: 0 no Grátis, sem limite no Plus ou com os planos desligados). */
export const limiteDeBolsos = (ligados: boolean, nivel: 'plus' | 'free') => (!ligados ? Infinity : nivel === 'plus' ? Infinity : 0);

export type PlanoBolso = { acao: 'criar'; nome: string } | { acao: 'renomear'; velho: string; novo: string; junta: boolean } | { acao: 'apagar'; velho: string };
/** mudar_bolso: Pessoal e Casa não mudam; o bolso tem de existir; criar só dentro do limite do plano (quem chama confere). */
export function lerMudarBolso(a: Json, bolsos: string[]): PlanoBolso | Erro {
  if (a.confirmado !== true) return { erro: 'Confirme com a pessoa antes e mande confirmado=true.' };
  const doNome = (v: unknown) => (typeof v === 'string' ? bolsos.find(b => normalizar(b) === normalizar(v)) ?? null : null);
  if (a.acao === 'criar') {
    const n = typeof a.nome === 'string' ? nomeDoBolsoNovo(a.nome) : { erro: 'nome: o nome do bolso, como Empresa.' };
    if (ehErro(n)) return n;
    if (ehBolsoFixo(n.nome)) return { erro: `${n.nome} já existe. Escolha outro nome.` };
    if (doNome(n.nome)) return { erro: `O bolso ${doNome(n.nome)} já existe.` };
    return { acao: 'criar', nome: n.nome };
  }
  if (a.acao !== 'renomear' && a.acao !== 'apagar') return { erro: 'acao: criar, renomear ou apagar.' };
  if (typeof a.bolso === 'string' && ehBolsoFixo(a.bolso)) return { erro: 'Pessoal, Casa e Tudo são fixos: não mudam de nome nem saem.' };
  const velho = doNome(a.bolso);
  if (!velho) return { erro: `Bolso não encontrado. Os seus: ${bolsos.join(', ') || 'nenhum criado'}.` };
  if (a.acao === 'apagar') return { acao: 'apagar', velho };
  const n = typeof a.nome === 'string' ? nomeDoBolsoNovo(a.nome) : { erro: 'nome: o nome novo do bolso.' };
  if (ehErro(n)) return n;
  if (ehBolsoFixo(n.nome)) return { erro: `${n.nome} já existe. Escolha outro nome.` };
  if (n.nome === velho) return { erro: 'É o mesmo nome.' };
  const destino = doNome(n.nome);
  return { acao: 'renomear', velho, novo: destino ?? n.nome, junta: !!destino && destino !== velho };
}

/* ======================= votações e combinados (house_votes, reward_shop; src/dados/casa.ts e regras/casa.ts) ======================= */

export type Membro = { user_id: string; role?: string | null; perms?: Record<string, unknown> | null };
export type Voto = { id: string; kind: string; task_id: string | null; created_by: string; yes_ids: string[]; no_ids: string[]; status: string; created_at: string; ends_at: string };
export type TarefaDoVoto = { id: string; title: string; private?: boolean | null; status: string; created_by?: string | null };
export const ehDependente = (m?: Membro | null) => m?.role === 'dependent';
/** votosAbertos do app com o placar fora de vista (DEC-M-035): só a de tirar tarefa, aberta, no prazo, de quem ainda mora na casa. */
export const votosAbertos = (votos: Voto[], membros: Membro[], agora: Date) =>
  votos.filter(v => v.status === 'open' && new Date(v.ends_at).getTime() > agora.getTime() && (!membros.length || membros.some(m => m.user_id === v.created_by)) && v.kind === 'task');
export const meuVoto = (v: Voto, eu: string) => (v.yes_ids.includes(eu) ? 'sim' : v.no_ids.includes(eu) ? 'nao' : null);
/** minhaVez do app: a proposta é de outra pessoa, você não votou e não é dependente. */
export const minhaVez = (v: Voto, eu: string, membros: Membro[]) => v.created_by !== eu && !meuVoto(v, eu) && !ehDependente(membros.find(m => m.user_id === eu));
/** podeProporTirar do app: responsável, tarefa da casa, aberta, de outra pessoa e sem votação aberta. */
export const podeProporTirar = (t: TarefaDoVoto, eu: string, membros: Membro[], abertos: Voto[]) =>
  !ehDependente(membros.find(m => m.user_id === eu)) && !t.private && t.status === 'open' && !!t.created_by && t.created_by !== eu && !abertos.some(v => v.kind === 'task' && v.task_id === t.id);
/** As votações para a IA: o que pedem (com o nome, nunca o id de quem pediu), quando fecham e se é a vez da pessoa. */
export function votacoesDe(votos: Voto[], membros: Membro[], tarefas: TarefaDoVoto[], eu: string, nomes: Map<string, string>, agora: Date, tz: string) {
  return votosAbertos(votos, membros, agora)
    .filter(v => tarefas.some(t => t.id === v.task_id))
    .sort((a, b) => a.ends_at.localeCompare(b.ends_at))
    .map(v => {
      const t = tarefas.find(x => x.id === v.task_id)!;
      const quem = v.created_by === eu ? 'Você' : nomes.get(v.created_by) ?? 'Alguém';
      return {
        id: v.id, o_que: `${quem} pediu para tirar “${t.title}”`, fecha: diaNoFuso(v.ends_at, tz),
        sua_vez: minhaVez(v, eu, membros), seu_voto: meuVoto(v, eu), pode_cancelar: v.created_by === eu,
      };
    });
}
export type PlanoVoto = { acao: 'votar'; id: string; sim: boolean } | { acao: 'cancelar'; id: string } | { acao: 'propor_tirar'; tarefa: string };
/** mudar_votacao: o que o app deixa (Janelas.tsx#Votar e JanelaTarefa#TirarDaLista); o banco confere de novo. */
export function lerMudarVotacao(a: Json, votos: Voto[], membros: Membro[], eu: string, agora: Date): PlanoVoto | Erro {
  if (a.confirmado !== true) return { erro: 'Confirme com a pessoa antes e mande confirmado=true.' };
  if (a.acao === 'propor_tirar') {
    const t = lerId(a.tarefa_id);
    return t ? { acao: 'propor_tirar', tarefa: t } : { erro: 'tarefa_id: o id da tarefa (ver_tarefas).' };
  }
  if (!['votar_sim', 'votar_nao', 'cancelar'].includes(a.acao as string)) return { erro: 'acao: votar_sim, votar_nao, cancelar ou propor_tirar.' };
  const id = lerId(a.votacao_id);
  const v = id ? votosAbertos(votos, membros, agora).find(x => x.id === id) : null;
  if (!v) return { erro: 'Votação aberta não encontrada: pegue o id em ver_combinados.' };
  if (a.acao === 'cancelar') return v.created_by === eu ? { acao: 'cancelar', id: v.id } : { erro: 'Só quem propôs cancela a votação.' };
  if (ehDependente(membros.find(m => m.user_id === eu))) return { erro: 'Só os responsáveis votam.' };
  if (v.created_by === eu) return { erro: 'A proposta é sua: o seu voto já conta. Para desistir, cancele.' };
  if (meuVoto(v, eu)) return { erro: 'Você já votou nesta.' };
  return { acao: 'votar', id: v.id, sim: a.acao === 'votar_sim' };
}

/* ======================= cômodos (households.rooms; src/dados/casa.ts#salvarComodos e as janelas do cômodo) ======================= */

export type ComodoCheio = { id: string; n: string; e?: string; i?: string };
/** Os cômodos de fábrica do app (regras/casa.ts#COMODOS_PADRAO), quando a casa não mexeu na lista. */
export const COMODOS_DE_FABRICA: ComodoCheio[] = [
  { id: 'cozinha', e: '🍳', n: 'Cozinha' },
  { id: 'sala', e: '🛋️', n: 'Sala' },
  { id: 'banheiro', e: '🚿', n: 'Banheiro' },
  { id: 'quartos', e: '🛏️', n: 'Quartos' },
  { id: 'servico', e: '🧺', n: 'Área de serviço' },
  { id: 'varanda', e: '🪴', n: 'Varanda' },
];
export const comodosCheios = (rooms: unknown): ComodoCheio[] => (Array.isArray(rooms) ? (rooms as ComodoCheio[]).filter(r => r && typeof r.id === 'string') : COMODOS_DE_FABRICA);
/** Quem mexe nos cômodos no app (useCasa#podeCasa): o responsável, ou o dependente com a chave "house". */
export const podeMexerNaCasa = (m?: Membro | null) => !!m && (!ehDependente(m) || m.perms?.house === true);
/* só os campos que o banco aceita (house_rooms_ok): id, nome, o emoji do PWA e o ícone escolhido */
const limpo = (x: ComodoCheio): ComodoCheio => ({ id: x.id, n: x.n, ...(x.e ? { e: x.e } : {}), ...(x.i ? { i: x.i } : {}) });
const idNovo = () => crypto.randomUUID().replace(/[^a-z0-9]/g, '').slice(0, 8);
const nomeDoComodoNovo = (v: unknown) => (typeof v === 'string' ? v.trim().slice(0, 30) : '');
/** mudar_comodos: a lista inteira nova (como o app grava) e o resumo. Mesmo nome não repete (sem diferença de maiúscula, como o app). */
export function lerMudarComodos(a: Json, antes: ComodoCheio[], novoId = idNovo): { lista: ComodoCheio[]; resumo: string } | Erro {
  if (a.confirmado !== true) return { erro: 'Confirme com a pessoa antes e mande confirmado=true.' };
  if (!Array.isArray(a.comodos) || !a.comodos.length || a.comodos.length > 20) return { erro: 'comodos: de 1 a 20 nomes.' };
  const nomes = a.comodos.map(nomeDoComodoNovo);
  if (nomes.some(n => !n)) return { erro: 'Escreva o nome do cômodo, como “Quarto da Ana”.' };
  const doNome = (n: string) => antes.find(x => normalizar(x.n) === normalizar(n) || x.id === n) ?? null;
  const igual = (l: ComodoCheio[], n: string, menos?: ComodoCheio) => l.some(x => x !== menos && x.n.toLowerCase() === n.toLowerCase());
  if (a.acao === 'adicionar') {
    const lista = [...antes];
    const novos: string[] = [];
    for (const n of nomes) {
      if (igual(lista, n)) continue;
      lista.push({ id: novoId(), n });
      novos.push(n);
    }
    if (!novos.length) return { erro: 'Esses cômodos já existem.' };
    if (lista.length > 20) return { erro: 'A casa tem no máximo 20 cômodos.' };
    return { lista: lista.map(limpo), resumo: `Adicionou ${novos.join(', ')}` };
  }
  if (a.acao === 'renomear') {
    if (nomes.length !== 1) return { erro: 'Renomeie um cômodo por vez.' };
    const r = doNome(nomes[0]);
    if (!r) return { erro: `Cômodo não encontrado. Os da casa: ${antes.map(x => x.n).join(', ')}.` };
    const n = nomeDoComodoNovo(a.nome);
    if (!n) return { erro: 'nome: o nome novo do cômodo.' };
    if (n === r.n) return { erro: 'É o mesmo nome.' };
    if (igual(antes, n, r)) return { erro: 'Já existe um cômodo com esse nome.' };
    return { lista: antes.map(x => limpo(x === r ? { ...x, n } : x)), resumo: `Renomeou ${r.n} para ${n}` };
  }
  if (a.acao === 'tirar') {
    const sai = nomes.map(doNome);
    if (sai.some(x => !x)) return { erro: `Cômodo não encontrado. Os da casa: ${antes.map(x => x.n).join(', ')}.` };
    return { lista: antes.filter(x => !sai.includes(x)).map(limpo), resumo: `Tirou ${[...new Set(sai.map(x => x!.n))].join(', ')}` };
  }
  return { erro: 'acao: adicionar, renomear ou tirar.' };
}

/* ======================= o resumo (src/dados/regras/resumo.ts e habitos/constancia.ts) ======================= */

export type Periodo = { tipo: 'semana' | 'mes'; de: string; ate: string };
const diaDaSemana = (d: string) => new Date(Date.parse(d + 'T12:00:00Z')).getUTCDay();
const proximoMes = (k: string) => {
  const y = Number(k.slice(0, 4)), m = Number(k.slice(5, 7));
  return m === 12 ? `${y + 1}-01-01` : `${y}-${String(m + 1).padStart(2, '0')}-01`;
};
const fimDoMes = (k: string) => somarDias(proximoMes(k), -1);
const mesAnterior = (k: string) => {
  const y = Number(k.slice(0, 4)), m = Number(k.slice(5, 7));
  return m === 1 ? `${y - 1}-12-01` : `${y}-${String(m - 1).padStart(2, '0')}-01`;
};
/** A semana vai de segunda a domingo (inicioDaSemana do app); o período de agora termina hoje. */
export function periodoDe(qual: unknown, hoje: string): Periodo | Erro {
  const seg = somarDias(hoje, -((diaDaSemana(hoje) + 6) % 7)), mes = hoje.slice(0, 8) + '01';
  switch (qual ?? 'esta_semana') {
    case 'esta_semana': return { tipo: 'semana', de: seg, ate: hoje };
    case 'semana_passada': return { tipo: 'semana', de: somarDias(seg, -7), ate: somarDias(seg, -1) };
    case 'este_mes': return { tipo: 'mes', de: mes, ate: hoje };
    case 'mes_passado': return { tipo: 'mes', de: mesAnterior(mes), ate: somarDias(mes, -1) };
    default: return { erro: 'periodo: esta_semana, semana_passada, este_mes ou mes_passado.' };
  }
}
const dentro = (dia: string, p: { de: string; ate: string }) => dia >= p.de && dia <= p.ate;

export type Conclusao = { user_id: string | null; task_id?: string | null; title: string; completed_at: string; on_time?: boolean | null; private?: boolean | null };
export type TarefaAberta = { status: string; private?: boolean | null; due_date: string };
/** emDiaNoPeriodo e quemFezNoPeriodo do app (só os números): as tarefas da casa feitas (o "só eu" fica de fora), no prazo e por pessoa. */
export function tarefasNoPeriodo(conclusoes: Conclusao[], tarefas: TarefaAberta[], membros: { user_id: string; nome: string }[], p: { de: string; ate: string }, hoje: string, diaDe: (iso: string) => string) {
  const feitas = conclusoes.filter(c => !c.private && dentro(diaDe(c.completed_at), p));
  const noPrazo = feitas.filter(c => c.on_time !== false).length;
  const atrasadas = tarefas.filter(t => t.status === 'open' && !t.private && dentro(t.due_date, p) && t.due_date < hoje).length;
  const base = feitas.length + atrasadas;
  const por_morador = membros
    .map(m => ({ nome: m.nome, feitas: feitas.filter(c => c.user_id === m.user_id).length, no_prazo: feitas.filter(c => c.user_id === m.user_id && c.on_time !== false).length }))
    .sort((a, b) => b.feitas - a.feitas || a.nome.localeCompare(b.nome));
  const tit = new Map<string, number>();
  for (const c of feitas) tit.set(c.title, (tit.get(c.title) ?? 0) + 1);
  const [mt, mn] = [...tit.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))[0] ?? [null, 0];
  return { feitas: feitas.length, no_prazo: noPrazo, atrasadas, em_dia_pct: base ? Math.round((noPrazo / base) * 100) : null, por_morador, mais_feita: mt && mn >= 2 ? mt : null };
}
export type ContaLida = { id: string; title: string; category?: string | null; due_day?: number | null; private?: boolean | null; recurring?: boolean | null; month?: string | null; active?: boolean | null; installments?: number | null; start_month?: string | null; created_at?: string | null; yearly?: boolean | null };
export type PagamentoLido = { bill_id: string; month: string; amount: number; paid: boolean; paid_on: string | null; left_unpaid?: boolean | null };
/** contasNoPeriodo do app (as contas da casa que venceram: pagas e no prazo) e o que foi pago no período, por tipo. */
export function contasDoPeriodo(contas: ContaLida[], pagamentos: PagamentoLido[], p: { de: string; ate: string }) {
  const meses = [...new Set([p.de.slice(0, 8) + '01', p.ate.slice(0, 8) + '01'])];
  let venceram = 0, noPrazo = 0, pagas = 0;
  for (const k of meses) {
    const ult = Number(fimDoMes(k).slice(8, 10));
    for (const c of contas) {
      if (c.private || !contaValeNoMes(c, k, pagamentos)) continue;
      const vence = `${k.slice(0, 8)}${String(Math.min(c.due_day || 1, ult)).padStart(2, '0')}`;
      if (!dentro(vence, p)) continue;
      const pg = pagamentos.find(x => x.bill_id === c.id && String(x.month).slice(0, 10) === k);
      if (pg?.left_unpaid) continue;
      venceram++;
      if (pg?.paid) pagas++;
      if (pg?.paid && (!pg.paid_on || String(pg.paid_on).slice(0, 10) <= vence)) noPrazo++;
    }
  }
  const por = new Map<string, number>();
  let pago = 0;
  for (const pg of pagamentos) {
    if (!pg.paid || !pg.paid_on || !dentro(String(pg.paid_on).slice(0, 10), p)) continue;
    const c = contas.find(x => x.id === pg.bill_id);
    if (!c) continue;
    const tipo = c.category || tipoDaConta(c.title) || 'Outros';
    por.set(tipo, centavos((por.get(tipo) ?? 0) + Number(pg.amount)));
    pago = centavos(pago + Number(pg.amount));
  }
  return { venceram, pagas, no_prazo: noPrazo, pago, por_tipo: [...por].map(([tipo, total]) => ({ tipo, total })).sort((a, b) => b.total - a.total) };
}
export type GastoLido = { title: string; amount: number; category: string | null; day: string };
export function gastosDoPeriodo(gastos: GastoLido[], p: { de: string; ate: string }) {
  const por = new Map<string, number>();
  let total = 0;
  for (const g of gastos) {
    if (!dentro(String(g.day).slice(0, 10), p)) continue;
    const tipo = g.category || tipoDoGasto(g.title);
    por.set(tipo, centavos((por.get(tipo) ?? 0) + Number(g.amount)));
    total = centavos(total + Number(g.amount));
  }
  return { total, por_tipo: [...por].map(([tipo, total]) => ({ tipo, total })).sort((a, b) => b.total - a.total) };
}
export type IdaLida = { id: string; purchased_on: string; store: string | null; total: number | null; item_count: number | null; private?: boolean | null };
/** mercadoNoPeriodo do app (as idas da casa, as lojas e os mais comprados) e o total das idas. */
export function mercadoDoPeriodo(idas: IdaLida[], itens: ItemComprado[], p: { de: string; ate: string }) {
  const doPer = idas.filter(x => !x.private && dentro(String(x.purchased_on).slice(0, 10), p));
  const ids = new Set(doPer.map(x => x.id));
  const cont = new Map<string, number>();
  for (const it of itens) if (ids.has(it.purchase_id)) cont.set(it.title, (cont.get(it.title) ?? 0) + 1);
  return {
    idas: doPer.length,
    itens: doPer.reduce((s, x) => s + (x.item_count || 0), 0),
    total: centavos(doPer.reduce((s, x) => s + Number(x.total || 0), 0)),
    lojas: [...new Set(doPer.map(x => (x.store ?? '').trim()).filter(Boolean))].slice(0, 3),
    mais_comprados: [...cont.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).slice(0, 3).map(([t]) => t),
  };
}
export type HabitoLido = { id: string; title: string; kind: string };
export type RegistroLido = { goal_id: string; on_day: string; user_id: string };
/** A constância (habitos/constancia.ts): o dia conta quando a pessoa registrou um hábito (sem os de parar) ou concluiu uma tarefa; e cada hábito, em quantos dias do período teve registro. */
export function habitosDoPeriodo(habitos: HabitoLido[], registros: RegistroLido[], conclusoes: Conclusao[], eu: string, p: { de: string; ate: string }, diaDe: (iso: string) => string) {
  const ids = new Set(habitos.filter(g => g.kind !== 'quit').map(g => g.id));
  const dias = Math.round((Date.parse(p.ate) - Date.parse(p.de)) / 864e5) + 1;
  const comAlgo = new Set<string>();
  for (const e of registros) if (e.user_id === eu && ids.has(e.goal_id) && dentro(e.on_day, p)) comAlgo.add(e.on_day);
  for (const x of conclusoes) if (x.user_id === eu && x.completed_at && dentro(diaDe(x.completed_at), p)) comAlgo.add(diaDe(x.completed_at));
  return {
    dias,
    dias_com_algo: comAlgo.size,
    lista: habitos.map(g => {
      const n = new Set(registros.filter(e => e.goal_id === g.id && e.user_id === eu && dentro(e.on_day, p)).map(e => e.on_day)).size;
      return { titulo: g.title, dias_com_registro: n, constancia_pct: Math.round((n / dias) * 100) };
    }),
  };
}
type Resumo = { de: string; ate: string; tarefas: ReturnType<typeof tarefasNoPeriodo>; contas: ReturnType<typeof contasDoPeriodo>; gastos: ReturnType<typeof gastosDoPeriodo>; mercado: ReturnType<typeof mercadoDoPeriodo>; habitos: ReturnType<typeof habitosDoPeriodo> };
export function textoDoResumo(r: Resumo): string {
  const t = r.tarefas, c = r.contas, g = r.gastos, m = r.mercado, h = r.habitos;
  const tipos = (xs: { tipo: string; total: number }[]) => xs.slice(0, 5).map(x => `${x.tipo} ${reais(x.total)}`).join('; ');
  return [
    `De ${dm(r.de)} a ${dm(r.ate)}:`,
    `Tarefas da casa: ${t.feitas} feitas (${t.no_prazo} no prazo)${t.atrasadas ? `, ${t.atrasadas} atrasadas` : ''}${t.em_dia_pct !== null ? `, ${t.em_dia_pct}% em dia` : ''}.` +
      (t.feitas ? ` ${t.por_morador.filter(x => x.feitas).map(x => `${x.nome} ${x.feitas}`).join(', ')}.` : ''),
    `Contas da casa: ${c.venceram ? `${c.pagas} de ${c.venceram} pagas (${c.no_prazo} no prazo)` : 'nenhuma venceu'}${c.pago ? `; pago ${reais(c.pago)}: ${tipos(c.por_tipo)}` : ''}.`,
    `Gastos: ${g.total ? `${reais(g.total)} (${tipos(g.por_tipo)})` : 'nenhum'}.`,
    `Mercado: ${m.idas ? `${m.idas} ida${m.idas > 1 ? 's' : ''}, ${m.itens} itens, ${reais(m.total)}${m.mais_comprados.length ? ` (mais: ${m.mais_comprados.join(', ')})` : ''}` : 'nenhuma ida'}.`,
    `Constância: algo feito em ${h.dias_com_algo} de ${h.dias} dias${h.lista.length ? `; ${h.lista.map(x => `${x.titulo} ${x.dias_com_registro}/${h.dias}`).join(', ')}` : ''}.`,
  ].join('\n');
}

/* ======================= o executor ======================= */

const NOMES_CASA = new Set(FERRAMENTAS_CASA.map(f => f.name));
type Resultado = ReturnType<typeof texto> | ReturnType<typeof dados>;

async function lerEmCasa(c: Ctx) {
  const desde = somarDias(c.hoje, -120);
  const [f, l, p] = await Promise.all([
    c.db.from('shopping_templates').select('id,title,quantity,uses,repeat_days,repeat_next,repeat_ask,stock,stock_at').eq('household_id', c.casa).limit(1000),
    c.db.from('shopping_items').select('title,checked').eq('household_id', c.casa).eq('checked', false).limit(500),
    c.db.from('purchases').select('id,purchased_on').eq('household_id', c.casa).gte('purchased_on', desde).limit(500),
  ]);
  if (f.error || l.error || p.error) return null;
  const idas = (p.data ?? []) as Ida[];
  const it = idas.length ? await c.db.from('purchase_items').select('purchase_id,title').in('purchase_id', idas.map(x => x.id)).limit(5000) : { data: [], error: null };
  if (it.error) return null;
  return emCasaDe((f.data ?? []) as Frequente[], (l.data ?? []) as ItemDaLista[], (it.data ?? []) as ItemComprado[], idas);
}

/** O que a casa sabe para uma receita (como useSabeDaCasa e os preços do app): a lista, Em casa, o comprado nos últimos 10 dias
    e os preços das compras do último ano, da mais nova para a mais velha. */
async function casaDaReceita(c: Ctx): Promise<CasaDaReceita | null> {
  const desde = somarDias(c.hoje, -365), recente = somarDias(c.hoje, -10);
  const [f, l, p] = await Promise.all([
    c.db.from('shopping_templates').select('id,title,quantity,uses,repeat_days,repeat_next,repeat_ask,stock,stock_at').eq('household_id', c.casa).limit(1000),
    c.db.from('shopping_items').select('title,checked').eq('household_id', c.casa).eq('checked', false).limit(500),
    c.db.from('purchases').select('id,purchased_on').eq('household_id', c.casa).gte('purchased_on', desde).order('purchased_on', { ascending: false }).limit(500),
  ]);
  if (f.error || l.error || p.error) return null;
  const idas = (p.data ?? []) as Ida[];
  const it = idas.length ? await c.db.from('purchase_items').select('purchase_id,title,price,quantity').in('purchase_id', idas.map(x => x.id)).limit(5000) : { data: [], error: null };
  if (it.error) return null;
  const itens = (it.data ?? []) as (ItemComprado & { price: number | null; quantity: string | null })[], lista = (l.data ?? []) as ItemDaLista[];
  const dia = new Map(idas.map(x => [x.id, String(x.purchased_on).slice(0, 10)]));
  const emCasa = emCasaDe((f.data ?? []) as Frequente[], lista, itens, idas).map(x => ({ chave: chaveProduto(x.f.title), nivel: x.nivel }));
  return {
    casa: sabeDaCasa(lista, emCasa, itens.filter(i => (dia.get(i.purchase_id) ?? '') >= recente).map(i => i.title)),
    precos: itens
      .filter(i => dia.has(i.purchase_id))
      .sort((a, b) => dia.get(b.purchase_id)!.localeCompare(dia.get(a.purchase_id)!))
      .map(i => paraComparar(i, dia.get(i.purchase_id)!)),
  };
}

async function meuMembro(c: Ctx): Promise<Membro | null> {
  const { data } = await c.db.from('members').select('user_id,role,perms').eq('household_id', c.casa).eq('user_id', c.eu).maybeSingle();
  return (data as Membro | null) ?? null;
}

/* os bolsos da pessoa: as linhas de pockets e os itens dela com bolso (gastos, contas, entradas e compras) */
async function lerBolsos(c: Ctx) {
  const [pk, g, b, x, p] = await Promise.all([
    c.db.from('pockets').select('id,name,income,currency').eq('household_id', c.casa).eq('user_id', c.eu).limit(100),
    c.db.from('expenses').select('pocket,private').eq('household_id', c.casa).eq('user_id', c.eu).eq('private', true).not('pocket', 'is', null).limit(5000),
    c.db.from('bills').select('pocket,private').eq('household_id', c.casa).eq('private', true).not('pocket', 'is', null).or(`created_by.eq.${c.eu},created_by.is.null`).limit(2000),
    c.db.from('income_extras').select('pocket,private').eq('household_id', c.casa).eq('user_id', c.eu).eq('private', true).not('pocket', 'is', null).limit(2000),
    c.db.from('purchases').select('pocket,private').eq('household_id', c.casa).eq('created_by', c.eu).eq('private', true).not('pocket', 'is', null).limit(2000),
  ]);
  if (pk.error || g.error || b.error || x.error || p.error) return null;
  const itens = [...(g.data ?? []), ...(b.data ?? []), ...(x.data ?? []), ...(p.data ?? [])] as ComBolso[];
  const pockets = (pk.data ?? []) as { id: string; name: string; income: number | null; currency: string | null }[];
  return { pockets, itens, nomes: bolsosDaPessoa(pockets, itens) };
}
async function limiteDoPlano(c: Ctx) {
  const [pl, fl] = await Promise.all([
    c.db.from('user_plans').select('user_id,until,lifetime,casa'),
    c.db.from('app_config').select('key,value').eq('key', 'flags'),
  ]);
  // sem resposta do plano, o mais seguro: sem bolso novo
  if (pl.error || fl.error) return 0;
  const flags = ((fl.data ?? [])[0]?.value ?? {}) as Json;
  return limiteDeBolsos(flags.planos === true, planoDe(c.eu, (pl.data ?? []) as PlanoLido[]));
}

/** Executa um bloco da Casa; null quando o nome não é daqui (quem chama segue para o executar.ts). */
export async function chamarCasa(c: Ctx, nome: string, a: Json): Promise<Resultado | null> {
  if (!NOMES_CASA.has(nome)) return null;
  switch (nome) {
    case 'ver_receita': {
      const id = lerId(a.receita_id);
      if (a.receita_id !== undefined && !id) return texto('receita_id inválido: pegue o id em ver_receitas.', true);
      if (!id && a.semana !== true) return texto('Diga a receita (receita_id) ou mande semana=true.', true);
      const porcoes = a.porcoes === undefined || a.porcoes === null ? null : Number(a.porcoes);
      if (porcoes !== null && !(Number.isInteger(porcoes) && porcoes >= 1 && porcoes <= 50)) return texto('porcoes: de 1 a 50.', true);
      const casa = await casaDaReceita(c);
      if (!casa) return texto('Não deu para ler a casa agora.', true);
      const COLS = 'id,title,items,servings,minutes,kcal,steps,private';
      if (id) {
        const { data: r } = await c.db.from('recipes').select(COLS).eq('id', id).eq('household_id', c.casa).maybeSingle();
        if (!r) return texto('Receita não encontrada: veja em ver_receitas.', true);
        const x = detalheDaReceita(r as Receita, porcoes, casa);
        return dados(textoDaReceita(x), { receita: x, falta: x.falta.map(f => ({ ...f, receita: x.nome })) });
      }
      const [rs, ps] = await Promise.all([
        c.db.from('recipes').select(COLS).eq('household_id', c.casa).limit(300),
        c.db.from('meals').select('day,recipe_id,eaten').eq('household_id', c.casa).gte('day', c.hoje).lte('day', somarDias(c.hoje, 6)).limit(100),
      ]);
      if (rs.error || ps.error) return texto('Não deu para ler o cardápio agora.', true);
      const falta = faltaDoCardapio((ps.data ?? []).map(p => ({ ...p, day: String(p.day).slice(0, 10) })) as { day: string; recipe_id: string | null; eaten: boolean }[], (rs.data ?? []) as Receita[], c.hoje, casa.casa);
      return dados(
        falta.length
          ? `Falta comprar para o cardápio dos próximos 7 dias: ${falta.map(f => `${f.nome}${f.quantidade ? ` (${f.quantidade})` : ''} [${f.receita}]`).join(', ')}. Para pôr na lista, mande esses itens em adicionar_compras.`
          : 'Nada falta para o cardápio dos próximos 7 dias (ou ele não tem receitas).',
        { receita: null, falta },
      );
    }
    case 'ver_em_casa': {
      const linhas = await lerEmCasa(c);
      if (!linhas) return texto('Não deu para ler Em casa agora.', true);
      const s = estruturaDeEmCasa(linhas);
      return dados(
        s.produtos.length
          ? `Em casa (${s.produtos.length}):\n${s.produtos.slice(0, 60).map(p => `- ${p.nome}${p.quantidade ? ` (${p.quantidade})` : ''}: ${p.na_lista ? 'na lista' : p.estoque}${p.repete_a_cada_dias != null ? `, repete a cada ${p.repete_a_cada_dias} d` : ''}`).join('\n')}`
          : 'Nada em Em casa ainda: os itens anotados na lista ficam aqui.',
        s,
      );
    }
    case 'mudar_em_casa': {
      const linhas = await lerEmCasa(c);
      if (!linhas) return texto('Não deu para ler Em casa agora.', true);
      const r = lerMudarEmCasa(a, linhas);
      if (ehErro(r)) return texto(r.erro, true);
      const fora = 'fora' in r && r.fora.length ? ` Não estão em Em casa: ${r.fora.join(', ')}.` : '';
      if (r.acao === 'criar') {
        if (r.novos.length) {
          const { error } = await c.db.from('shopping_templates').insert(r.novos.map(n => ({ household_id: c.casa, title: n.title, quantity: n.quantity, created_by: c.eu })));
          if (error) return texto('O Homya recusou os produtos.', true);
          await registrar(c, nome, `Pôs em Em casa: ${r.novos.map(n => n.title).join(', ')}`);
        }
        return texto((r.novos.length ? `Em Em casa: ${r.novos.map(n => n.title).join(', ')}.` : 'Nada novo.') + (r.ja.length ? ` Já estavam: ${r.ja.join(', ')}.` : ''));
      }
      if (r.acao === 'apagar') {
        const { data, error } = await c.db.from('shopping_templates').delete().in('id', r.sai.map(f => f.id)).select('id');
        if (error || !data?.length) return texto('O Homya recusou tirar.', true);
        await registrar(c, nome, `Tirou de Em casa: ${r.sai.map(f => f.title).join(', ')}`);
        return texto(`Saiu de Em casa (o histórico continua): ${r.sai.map(f => f.title).join(', ')}.${fora}`);
      }
      if (r.acao === 'editar') {
        const { data, error } = await c.db.from('shopping_templates').update({ stock: r.nivel, stock_at: new Date().toISOString() }).in('id', r.muda.map(f => f.id)).select('id');
        if (error || !data?.length) return texto('O Homya recusou marcar.', true);
      }
      // pôr na lista como o anotarItem do app: o nome e a quantidade do frequente, e conta o uso ("costuma acabar")
      if (r.paraLista.length) {
        const { error } = await c.db.from('shopping_items').insert(r.paraLista.map(f => linhaDaLista(f, c.casa, c.eu)));
        if (error) return texto('O Homya recusou pôr na lista.', true);
        await Promise.all(r.paraLista.map(f => c.db.from('shopping_templates').update({ uses: (f.uses || 0) + 1 }).eq('id', f.id)));
      }
      const naLista = r.paraLista.length ? ` Na lista: ${r.paraLista.map(f => f.title).join(', ')}.` : '';
      if (r.acao === 'editar') {
        await registrar(c, nome, `Marcou ${NOMES_ESTOQUE[r.nivel].toLowerCase()}: ${r.muda.map(f => f.title).join(', ')}`, r.paraLista.length ? 'shopping_items' : undefined);
        return texto(`Marcado ${NOMES_ESTOQUE[r.nivel].toLowerCase()}: ${r.muda.map(f => f.title).join(', ')}.${naLista}${fora}`);
      }
      if (r.paraLista.length) await registrar(c, nome, `Pôs na lista: ${r.paraLista.map(f => f.title).join(', ')}`, 'shopping_items');
      return texto((naLista.trim() || 'Nada novo para pôr.') + (r.ja.length ? ` Já estavam: ${r.ja.join(', ')}.` : '') + fora);
    }
    case 'ver_bolsos': {
      const [b, lim, m] = await Promise.all([lerBolsos(c), limiteDoPlano(c), meuMembro(c)]);
      if (!b) return texto('Não deu para ler os bolsos agora.', true);
      const conta = (n: string) => b.itens.filter(x => (x.pocket || '').trim() === n).length;
      const criados = b.nomes.map(n => ({ nome: n, renda: b.pockets.find(p => p.name === n)?.income ?? null, itens: conta(n) }));
      const pode = !ehDependente(m) && b.pockets.length < lim;
      return dados(
        `Bolsos: Pessoal (só a pessoa vê) e Casa (a casa vê)${criados.length ? `; criados: ${criados.map(x => `${x.nome}${x.renda ? ` (renda ${reais(Number(x.renda))}/mês)` : ''}, ${x.itens} ${x.itens === 1 ? 'item' : 'itens'}`).join('; ')}` : ''}. ` +
          (pode ? 'Pode criar outro.' : ehDependente(m) ? 'Dependente não cria bolso.' : 'Bolso novo é do Homya Plus.'),
        { fixos: ['Pessoal', 'Casa'], criados, pode_criar: pode },
      );
    }
    case 'mudar_bolso': {
      const b = await lerBolsos(c);
      if (!b) return texto('Não deu para ler os bolsos agora.', true);
      const r = lerMudarBolso(a, b.nomes);
      if (ehErro(r)) return texto(r.erro, true);
      if (r.acao === 'criar') {
        const [lim, m] = await Promise.all([limiteDoPlano(c), meuMembro(c)]);
        if (ehDependente(m)) return texto('Dependente não cria bolso.', true);
        if (b.pockets.length >= lim) return texto('No Grátis, os bolsos são Pessoal e Casa. No Homya Plus, a pessoa cria outros, como Empresa ou Viagem. Os que já tem continuam.', true);
        const { error } = await c.db.from('pockets').insert({ household_id: c.casa, user_id: c.eu, name: r.nome, income: null, currency: null, plan: null });
        if (error) return texto('O Homya recusou o bolso.', true);
        await registrar(c, nome, `Criou o bolso ${r.nome}`);
        return texto(`Bolso criado: ${r.nome}. Ao anotar um gasto, uma conta ou uma entrada, dá para pôr nele.`);
      }
      // o bolso mora em cada item (mudarBolso do app): os gastos, as entradas e as compras da pessoa e as contas que ela criou
      const pocket = r.acao === 'renomear' ? r.novo.slice(0, 30) : null;
      const mudar = (tabela: string, dono: string | null) => {
        let q = c.db.from(tabela).update({ pocket }).eq('household_id', c.casa).eq('private', true).eq('pocket', r.velho);
        q = dono ? q.eq(dono, c.eu) : q.or(`created_by.eq.${c.eu},created_by.is.null`);
        return q.select('id');
      };
      const rs = await Promise.all([mudar('expenses', 'user_id'), mudar('bills', null), mudar('income_extras', 'user_id'), mudar('purchases', 'created_by')]);
      if (rs.some(x => x.error)) return texto('O Homya recusou mudar o bolso. Nada se perdeu: confira em Finanças › Bolsos.', true);
      const n = rs.reduce((s, x) => s + (x.data?.length ?? 0), 0);
      // a linha do bolso acompanha (useBolsos#renomear): junta com o que já existia, muda o nome ou nasce com o nome novo
      const linha = b.pockets.find(p => p.name === r.velho);
      if (r.acao === 'apagar' || r.junta) {
        if (linha) await c.db.from('pockets').delete().eq('id', linha.id);
      } else if (linha) await c.db.from('pockets').update({ name: r.novo }).eq('id', linha.id);
      else await c.db.from('pockets').insert({ household_id: c.casa, user_id: c.eu, name: r.novo, income: null, currency: null, plan: null });
      const itens = `${n} ${n === 1 ? 'item' : 'itens'}`;
      if (r.acao === 'apagar') {
        await registrar(c, nome, `Apagou o bolso ${r.velho} (${itens} voltaram ao Pessoal)`);
        return texto(`Bolso ${r.velho} apagado: ${itens} voltaram para o Pessoal (nada foi apagado).`);
      }
      await registrar(c, nome, r.junta ? `Juntou o bolso ${r.velho} em ${r.novo} (${itens})` : `Renomeou o bolso ${r.velho} para ${r.novo} (${itens})`);
      return texto(r.junta ? `${r.velho} entrou em ${r.novo}: ${itens} mudaram.` : `Bolso renomeado: ${r.novo} (${itens} foram junto).`);
    }
    case 'ver_combinados': {
      const [q, ms, vs, loja] = await Promise.all([
        quemDaCasa(c),
        c.db.from('members').select('user_id,role').eq('household_id', c.casa).limit(50),
        c.db.from('house_votes').select('id,kind,task_id,created_by,yes_ids,no_ids,status,created_at,ends_at').eq('household_id', c.casa).eq('status', 'open').limit(100),
        c.db.rpc('reward_shop'),
      ]);
      if (ms.error || vs.error) return texto('Não deu para ler as votações agora.', true);
      const votos = (vs.data ?? []) as Voto[];
      const ids = [...new Set(votos.map(v => v.task_id).filter(Boolean))] as string[];
      const ts = ids.length ? await c.db.from('tasks').select('id,title,private,status,created_by').in('id', ids).limit(100) : { data: [] };
      const votacoes = votacoesDe(votos, (ms.data ?? []) as Membro[], (ts.data ?? []) as TarefaDoVoto[], c.eu, q.nomes, new Date(), c.tz);
      const L = (loja.error ? null : loja.data) as { rewards?: { title: string; cost: number }[]; claims?: { title: string; status: string; user_id: string }[]; balance?: number } | null;
      const SIT: Record<string, string> = { wait: 'esperando resposta', ok: 'aceito', no: 'recusado' };
      const combinados = (L?.rewards ?? []).map(r => ({ titulo: r.title, pontos: Number(r.cost) }));
      const meus = (L?.claims ?? []).filter(x => x.user_id === c.eu).slice(0, 10).map(x => ({ titulo: x.title, situacao: SIT[x.status] ?? x.status }));
      const saldo = L && typeof L.balance === 'number' ? L.balance : null;
      return dados(
        [
          votacoes.length
            ? `Votações abertas:\n${votacoes.map(v => `- ${v.o_que}, fecha ${dm(v.fecha)}${v.sua_vez ? ' (sua vez de votar)' : v.seu_voto ? ` (votou ${v.seu_voto})` : ''} · id ${v.id}`).join('\n')}`
            : 'Nenhuma votação aberta.',
          combinados.length ? `Combinados: ${combinados.map(x => `${x.titulo} (${x.pontos} pts)`).join(', ')}${saldo !== null ? `; saldo ${saldo} pts` : ''}.` : '',
          meus.length ? `Seus pedidos: ${meus.map(x => `${x.titulo} (${x.situacao})`).join(', ')}.` : '',
        ].filter(Boolean).join('\n'),
        { votacoes, combinados, saldo, meus_pedidos: meus },
      );
    }
    case 'mudar_votacao': {
      const [ms, vs] = await Promise.all([
        c.db.from('members').select('user_id,role').eq('household_id', c.casa).limit(50),
        c.db.from('house_votes').select('id,kind,task_id,created_by,yes_ids,no_ids,status,created_at,ends_at').eq('household_id', c.casa).eq('status', 'open').limit(100),
      ]);
      if (ms.error || vs.error) return texto('Não deu para ler as votações agora.', true);
      const membros = (ms.data ?? []) as Membro[], votos = (vs.data ?? []) as Voto[], agora = new Date();
      const r = lerMudarVotacao(a, votos, membros, c.eu, agora);
      if (ehErro(r)) return texto(r.erro, true);
      const msg = (e: { message?: string } | null, padrao: string) => (e?.message && e.message.length < 120 ? e.message : padrao);
      if (r.acao === 'propor_tirar') {
        const { data: t } = await c.db.from('tasks').select('id,title,private,status,created_by').eq('id', r.tarefa).maybeSingle();
        if (!t) return texto('Tarefa não encontrada: pegue o id em ver_tarefas.', true);
        const tarefa = t as TarefaDoVoto;
        if (tarefa.created_by === c.eu) return texto(`"${tarefa.title}" é sua: você mesmo pode apagar (apagar_tarefa).`, true);
        if (!podeProporTirar(tarefa, c.eu, membros, votosAbertos(votos, membros, agora))) return texto(`Não dá para propor tirar "${tarefa.title}": só um responsável, numa tarefa aberta da casa, sem outra votação aberta.`, true);
        const { data, error } = await c.db.rpc('start_vote', { p_kind: 'task', p_task_id: r.tarefa, p_change: null });
        if (error || !data) return texto(msg(error, 'O Homya recusou abrir a votação.'), true);
        const v = data as Voto;
        await registrar(c, nome, v.status === 'ok' ? `Tirou "${tarefa.title}" (um responsável só)` : `Propôs tirar "${tarefa.title}"`);
        return texto(v.status === 'ok' ? `"${tarefa.title}" saiu da lista (a casa tem um responsável só).` : `Pedido enviado: a casa vota se tira "${tarefa.title}". id ${v.id}`);
      }
      if (r.acao === 'cancelar') {
        const { error } = await c.db.rpc('cancel_vote', { p_vote_id: r.id });
        if (error) return texto(msg(error, 'O Homya recusou cancelar.'), true);
        await registrar(c, nome, 'Cancelou a proposta de votação');
        return texto('Proposta cancelada.');
      }
      const { data, error } = await c.db.rpc('cast_vote', { p_vote_id: r.id, p_yes: r.sim });
      if (error) return texto(msg(error, 'O Homya recusou o voto.'), true);
      const n = data as Voto | null;
      await registrar(c, nome, `Votou ${r.sim ? 'sim' : 'não'} numa votação da casa`);
      return texto(n?.status === 'ok' ? 'A casa concordou: a tarefa saiu da lista.' : n?.status === 'no' ? 'A tarefa continua na lista.' : 'Voto registrado.');
    }
    case 'mudar_comodos': {
      const [m, h] = await Promise.all([meuMembro(c), c.db.from('households').select('rooms').eq('id', c.casa).maybeSingle()]);
      if (h.error || !h.data) return texto('Não deu para ler os cômodos agora.', true);
      if (!podeMexerNaCasa(m)) return texto('Só um responsável (ou quem tem a chave da casa) muda os cômodos.', true);
      const r = lerMudarComodos(a, comodosCheios(h.data.rooms));
      if (ehErro(r)) return texto(r.erro, true);
      const { data, error } = await c.db.from('households').update({ rooms: r.lista }).eq('id', c.casa).select('id');
      if (error || !data?.length) return texto('O Homya recusou mudar os cômodos.', true);
      await registrar(c, nome, `${r.resumo} nos cômodos`);
      return texto(`${r.resumo}. Cômodos: ${r.lista.map(x => x.n).join(', ')}.`);
    }
    case 'ver_resumo': {
      const p = periodoDe(a.periodo, c.hoje);
      if (ehErro(p)) return texto(p.erro, true);
      const ini = meiaNoiteNoFuso(p.de, c.tz), fim = meiaNoiteNoFuso(somarDias(p.ate, 1), c.tz);
      const [q, f, t, b, pg, g, pu, gs] = await Promise.all([
        quemDaCasa(c),
        c.db.from('completions').select('user_id,task_id,title,completed_at,on_time,private').eq('household_id', c.casa).gte('completed_at', ini).lt('completed_at', fim).limit(5000),
        c.db.from('tasks').select('status,private,due_date').eq('household_id', c.casa).eq('status', 'open').gte('due_date', p.de).lt('due_date', c.hoje).limit(2000),
        c.db.from('bills').select('id,title,category,due_day,private,recurring,month,active,installments,start_month,created_at,yearly').eq('household_id', c.casa).limit(1000),
        c.db.from('bill_payments').select('bill_id,month,amount,paid,paid_on,left_unpaid').eq('household_id', c.casa).gte('month', mesAnterior(p.de.slice(0, 8) + '01')).lte('month', p.ate.slice(0, 8) + '01').limit(3000),
        c.db.from('expenses').select('title,amount,category,day').eq('household_id', c.casa).gte('day', p.de).lte('day', p.ate).limit(3000),
        c.db.from('purchases').select('id,purchased_on,store,total,item_count,private').eq('household_id', c.casa).gte('purchased_on', p.de).lte('purchased_on', p.ate).limit(500),
        c.db.from('goals').select('id,title,kind').eq('household_id', c.casa).eq('status', 'active').limit(100),
      ]);
      if ([f, t, b, pg, g, pu, gs].some(x => x.error)) return texto('Não deu para ler o resumo agora. Tente de novo.', true);
      const idas = (pu.data ?? []) as IdaLida[];
      const casa = idas.filter(x => !x.private).map(x => x.id);
      const habitos = ((gs.data ?? []) as HabitoLido[]).filter(ehHabitoDoApp);
      const [it, re] = await Promise.all([
        casa.length ? c.db.from('purchase_items').select('purchase_id,title').in('purchase_id', casa).limit(5000) : Promise.resolve({ data: [], error: null }),
        habitos.length
          ? c.db.from('goal_entries').select('goal_id,on_day,user_id').in('goal_id', habitos.map(h => h.id)).eq('user_id', c.eu).gte('on_day', p.de).lte('on_day', p.ate).limit(5000)
          : Promise.resolve({ data: [], error: null }),
      ]);
      const diaDe = (iso: string) => diaNoFuso(iso, c.tz);
      const conclusoes = (f.data ?? []) as Conclusao[];
      const membros = q.moradores.map(m => ({ user_id: m.user_id, nome: m.user_id === c.eu ? 'você' : m.nome }));
      const r: Resumo = {
        de: p.de, ate: p.ate,
        tarefas: tarefasNoPeriodo(conclusoes, (t.data ?? []) as TarefaAberta[], membros, p, c.hoje, diaDe),
        contas: contasDoPeriodo((b.data ?? []) as ContaLida[], (pg.data ?? []) as PagamentoLido[], p),
        gastos: gastosDoPeriodo((g.data ?? []) as GastoLido[], p),
        mercado: mercadoDoPeriodo(idas, (it.data ?? []) as ItemComprado[], p),
        habitos: habitosDoPeriodo(habitos, (re.data ?? []) as RegistroLido[], conclusoes, c.eu, p, diaDe),
      };
      return dados(textoDoResumo(r), r);
    }
  }
  return null;
}
