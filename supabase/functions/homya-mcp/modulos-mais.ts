// Homya — os blocos que faltavam para o conector e a Mya fazerem o que o app faz (paridade, Gus 14/12/2026, DEC-M-202):
// ver_detalhe (o registro inteiro, com os filhos e o histórico), anotar_habito (água, corrida, leitura, sono, estudo, respirar,
// jejum, luta, parar de…, do jeito que a página de cada hábito grava), os projetos (ver e mudar, etapa a etapa), adiar_tarefa,
// tempo_da_tarefa, as dívidas (ver o caminho e mudar juros e mínima) e fechar_o_dia.
// As gravações são as mesmas do app (src/dados/habitos.ts, anotarHabitos.ts, regras/projetos.ts, regras/dividas.ts), copiadas
// aqui porque o deploy da função só leva esta pasta; __tests__/mcp-mais.test.ts confere as contas com as do app.
// Sempre com o cliente da PESSOA (o RLS de sempre); nunca devolve e-mail nem id de outra pessoa (os ids de quem mora viram o nome).
// Cada mudança vai para o registro e deixa em c.volta o caminho de volta (o Desfazer pelo conector).
// @ts-ignore o Deno exige a extensão .ts; o tsc do app só aceitaria com allowImportingTsExtensions (os tipos continuam valendo)
import { dm, feitoDaMeta, lerId, moeda, normalizar, tipoDoObjetivo, REGISTRAVEIS, type Ferramenta, type Json } from './blocos.ts';
// @ts-ignore idem
import { chamar, dados, quemDaCasa, registrar, texto, type Ctx } from './executar.ts';
// @ts-ignore idem
import { chamarCasa } from './modulos-casa.ts';
// @ts-ignore idem
import { FERRAMENTAS_RECEITAS, chamarReceitas, completarVerReceita } from './modulos-receitas.ts';

type Resultado = { content: { type: string; text: string }[]; structuredContent?: unknown; isError: boolean };
const obj = (properties: Json, required: string[] = []): Json => ({ type: 'object', properties, ...(required.length ? { required } : {}) });
const lista = (items: Json): Json => ({ type: 'array', items });
const S = { type: 'string' }, N = { type: 'number' }, B = { type: 'boolean' };
const SN = { type: ['string', 'null'] }, NN = { type: ['number', 'null'] };
const CONFIRMADO = { type: 'boolean', const: true, description: 'true só depois que a pessoa confirmou nesta conversa.' };
const LEITURA = { readOnlyHint: true, destructiveHint: false, openWorldHint: false };
const MUDA = { readOnlyHint: false, destructiveHint: true, openWorldHint: false };
const HORA = { type: 'string', pattern: '^([01]\\d|2[0-3]):[0-5]\\d$' };
const DIA = { type: 'string', pattern: '^\\d{4}-\\d{2}-\\d{2}$' };
const r2 = (n: number) => Math.round(n * 100) / 100;
const centavos = r2;
const novoId = () => crypto.randomUUID();
const txt = (v: unknown, max: number): string | null => (typeof v === 'string' && v.trim() && v.trim().length <= max ? v.trim() : null);

/* ---------------- o caminho de volta das gravações daqui (c.volta, guardado no registro pelo nucleo) ---------------- */
/** Uma volta é uma lista curta de passos nas tabelas que estes blocos mudam, sempre com o login da pessoa (o RLS de sempre). */
export type PassoDeVolta =
  | { op: 'del'; t: string; id: string }
  | { op: 'upd'; t: string; id: string; linha: Json }
  | { op: 'ins'; t: string; linha: Json }
  | { op: 'somar'; goal: string; dia: string; delta: number; id: string };
export const TABELAS_DA_VOLTA = new Set(['goal_entries', 'goals', 'tasks', 'completions', 'recipes']);
const volta = (c: Ctx, passos: PassoDeVolta[]) => { c.volta = { bloco: 'restaurar_linhas', args: { passos } }; };

/** restaurar_linhas: só o Desfazer chama (não é bloco da IA). Cada passo é conferido: tabela da lista, id de verdade, só nesta casa. */
export async function restaurarLinhas(c: Ctx, a: Json): Promise<Resultado> {
  // até 50 passos: o fechar o dia adia até 50 tarefas e todas precisam voltar
  const ps = Array.isArray(a.passos) ? (a.passos as PassoDeVolta[]).slice(0, 50) : [];
  if (!ps.length) return texto('Nada para voltar.', true);
  for (const p of ps) {
    if (p.op === 'somar') {
      const goal = lerId(p.goal), id = lerId(p.id);
      if (!goal || !id || !/^\d{4}-\d{2}-\d{2}$/.test(String(p.dia)) || !Number.isFinite(Number(p.delta))) return texto('Volta inválida.', true);
      const { error } = await c.db.rpc('goal_day_add', { p_goal: goal, p_day: p.dia, p_delta: Number(p.delta), p_id: id, p_op: novoId() });
      if (error) return texto('O Homya recusou desfazer.', true);
      continue;
    }
    if (!TABELAS_DA_VOLTA.has(p.t)) return texto('Volta inválida.', true);
    if (p.op === 'del') {
      const id = lerId(p.id);
      if (!id) return texto('Volta inválida.', true);
      const { error } = await c.db.from(p.t).delete().eq('id', id).eq('household_id', c.casa);
      if (error) return texto('O Homya recusou desfazer.', true);
    } else if (p.op === 'upd') {
      const id = lerId(p.id);
      if (!id || typeof p.linha !== 'object' || !p.linha) return texto('Volta inválida.', true);
      const { household_id: _h, id: _i, created_by: _c, user_id: _u, ...linha } = p.linha as Json;
      const { error } = await c.db.from(p.t).update(linha).eq('id', id).eq('household_id', c.casa);
      if (error) return texto('O Homya recusou desfazer.', true);
    } else if (p.op === 'ins') {
      if (typeof p.linha !== 'object' || !p.linha) return texto('Volta inválida.', true);
      const { error } = await c.db.from(p.t).insert({ ...(p.linha as Json), household_id: c.casa });
      if (error) return texto('O Homya recusou desfazer.', true);
    } else return texto('Volta inválida.', true);
  }
  return texto('Voltou como estava.');
}

/* ---------------- os blocos ---------------- */
const UM_DOS_IDS = ['tarefa_id', 'compromisso_id', 'anotacao_id', 'conta_id', 'gasto_id', 'habito_id', 'projeto_id', 'receita_id', 'pet_id', 'filme_id', 'item_id'];
const ID_OU_NOME = { type: 'string', maxLength: 80, description: 'o id, ou o nome (o Homya acha pelo nome; com vários parecidos, pergunta qual)' };

export const FERRAMENTAS_MAIS: Ferramenta[] = [
  {
    name: 'ver_detalhe',
    title: 'Ver tudo de um item',
    description: 'Tudo de um item da casa, como na tela dele: os campos, os passos ou etapas, quem faz (pelo nome), o histórico (concluídas, pagamentos, registros, refeições) e o que as IAs mudaram nele. Mande só um dos ids.',
    inputSchema: { type: 'object', properties: Object.fromEntries(UM_DOS_IDS.map(k => [k, ID_OU_NOME])), additionalProperties: false },
    outputSchema: obj({ tipo: S, id: S, nome: S, campos: { type: 'object' }, historico: lista({ type: 'object' }), mudancas_das_ias: lista(obj({ quando: S, resumo: S })) }, ['tipo', 'id', 'campos']),
    annotations: LEITURA,
  },
  {
    name: 'anotar_habito',
    title: 'Anotar num hábito',
    description: 'Anota num hábito do jeito da página dele: água (quantidade em ml; soma no dia), corrida (quantidade em km e minutos), leitura (quantidade = páginas; o livro avança), sono (quantidade = horas, ou deitou e acordou; troca a noite de hoje), estudo (minutos e matéria), respirar (sessões), luta (treinos), jejum (jejum=comecar ou terminar), parar de… (recaida=true). Hábito, contar, peso, guardar e dívida também (como registrar_progresso). Dieta: anotar_comida; treino: anotar_treino.',
    inputSchema: {
      type: 'object',
      properties: {
        habito_id: ID_OU_NOME,
        quantidade: { type: 'number', description: 'ml, km, páginas, horas, minutos, vezes ou o valor, conforme o hábito' },
        minutos: { type: 'number', minimum: 0, maximum: 1440, description: 'corrida: o tempo' },
        livro: { type: 'string', maxLength: 80, description: 'leitura: o nome do livro (sem: o de agora)' },
        materia: { type: 'string', maxLength: 60, description: 'estudo: a matéria (sem: a primeira)' },
        deitou: HORA, acordou: HORA,
        jejum: { type: 'string', enum: ['comecar', 'terminar'] },
        recaida: { type: 'boolean', description: 'parar de…: true anota uma recaída' },
        dia: { ...DIA, description: 'sem: hoje (nunca no futuro)' },
        nota: { type: 'string', maxLength: 60 },
      },
      required: ['habito_id'],
      additionalProperties: false,
    },
    annotations: MUDA,
  },
  {
    name: 'ver_projetos',
    title: 'Ver projetos',
    description: 'Os projetos (algo grande em etapas: reforma, mudança): cada etapa com feita ou não, quem fez, prazo, quem faz, se já começou, e as notas do projeto.',
    inputSchema: { type: 'object', properties: { projeto_id: ID_OU_NOME, fechados: { type: 'boolean', description: 'true: também os terminados' } }, additionalProperties: false },
    outputSchema: obj({ projetos: lista(obj({ id: S, nome: S, so_meu: B, aberto: B, feitas: N, total: N, nota: SN, etapas: lista(obj({ id: S, texto: S, feita: B, quem_fez: SN, dia: SN, prazo: SN, quem_faz: SN, fazendo: B })) })) }, ['projetos']),
    annotations: LEITURA,
  },
  {
    name: 'mudar_projeto',
    title: 'Mudar projeto',
    description: 'Projetos: criar (titulo e de 2 a 30 etapas), editar (titulo, etapas: a lista nova inteira; a etapa de mesmo texto guarda o que já foi feito), etapa_feita, etapa_reabrir, etapa_comecar, etapa (prazo e quem_faz), nota (o texto inteiro das notas), terminar, reabrir ou apagar. Editar, apagar e terminar pedem confirmado.',
    inputSchema: {
      type: 'object',
      properties: {
        acao: { type: 'string', enum: ['criar', 'editar', 'etapa_feita', 'etapa_reabrir', 'etapa_comecar', 'etapa', 'nota', 'terminar', 'reabrir', 'apagar'] },
        projeto_id: ID_OU_NOME,
        titulo: { type: 'string', maxLength: 60 },
        etapas: { type: 'array', items: { type: 'string', maxLength: 80 }, minItems: 2, maxItems: 30 },
        etapa: { type: 'string', maxLength: 80, description: 'o texto ou o id da etapa' },
        prazo: { type: ['string', 'null'], pattern: '^\\d{4}-\\d{2}-\\d{2}$', description: 'null tira o prazo' },
        quem_faz: { type: ['string', 'null'], maxLength: 60, description: 'o nome de quem mora; null: qualquer um' },
        nota: { type: 'string', maxLength: 1500 },
        so_meu: { type: 'boolean', description: 'criar: true = só seu' },
        confirmado: CONFIRMADO,
      },
      required: ['acao'],
      additionalProperties: false,
    },
    annotations: MUDA,
  },
  {
    name: 'adiar_tarefa',
    title: 'Adiar tarefa',
    description: 'Passa a tarefa para amanhã (como o "Amanhã" do app) ou, na que repete, pula esta vez (pular=true) e vai para a próxima.',
    inputSchema: { type: 'object', properties: { tarefa_id: ID_OU_NOME, pular: { type: 'boolean' } }, required: ['tarefa_id'], additionalProperties: false },
    annotations: MUDA,
  },
  {
    name: 'tempo_da_tarefa',
    title: 'Tempo da tarefa',
    description: 'Anota quanto tempo levou a última vez que a pessoa concluiu a tarefa (de 1 a 600 minutos), como o "Quanto tempo levou?" do app.',
    inputSchema: { type: 'object', properties: { tarefa_id: ID_OU_NOME, minutos: { type: 'integer', minimum: 1, maximum: 600 } }, required: ['tarefa_id', 'minutos'], additionalProperties: false },
    annotations: MUDA,
  },
  {
    name: 'ver_dividas',
    title: 'Ver o caminho das dívidas',
    description: 'As dívidas com o que falta, juros e mínima, a ordem para pagar (juros mais altos ou a menor primeiro), quanto vai para cada uma no próximo mês e quando fica livre, pela mesma conta da página Dívidas.',
    inputSchema: { type: 'object', properties: { por_mes: { type: 'number', minimum: 0, maximum: 1e7, description: 'quanto dá por mês (sem: o que a pessoa escolheu no app ou o sugerido)' }, ordem: { type: 'string', enum: ['juros', 'menor'] } }, additionalProperties: false },
    outputSchema: obj({ dividas: lista(obj({ id: S, nome: S, falta: N, juros_ao_mes: N, minima: N })), por_mes: N, ordem: S, meses: NN, livre_em: SN, juros_no_caminho: N, proximo_mes: lista(obj({ nome: S, valor: N })) }, ['dividas']),
    annotations: LEITURA,
  },
  {
    name: 'mudar_divida',
    title: 'Mudar juros e mínima da dívida',
    description: 'Muda os juros (% ao mês) e a parcela mínima (R$ por mês) de uma dívida, que entram na conta do caminho. Só quem criou.',
    inputSchema: { type: 'object', properties: { divida_id: ID_OU_NOME, juros: { type: 'number', minimum: 0, maximum: 30 }, minimo: { type: 'number', minimum: 0, maximum: 1e7 }, confirmado: CONFIRMADO }, required: ['divida_id', 'confirmado'], additionalProperties: false },
    annotations: MUDA,
  },
  {
    name: 'fechar_o_dia',
    title: 'Fechar o dia',
    description: 'Fecha o dia como o "Fechar o dia" do Hoje: o que ficou aberto de hoje passa para amanhã (ou fica, com mover=false) e conta o dia fechado.',
    inputSchema: { type: 'object', properties: { mover: { type: 'boolean', description: 'false: não passa nada para amanhã' }, confirmado: CONFIRMADO }, required: ['confirmado'], additionalProperties: false },
    annotations: MUDA,
  },
  {
    name: 'aprovar_tarefa',
    title: 'Aprovar tarefa feita',
    description: 'As tarefas que dependentes concluíram e esperam aprovação de um responsável. Sem conclusao_id: lista as que esperam. Com conclusao_id: aprova (os pontos valem) ou recusa (ok=false; a tarefa segue feita, sem pontos). Só um responsável da casa.',
    inputSchema: { type: 'object', properties: { conclusao_id: { type: 'string' }, ok: { type: 'boolean' }, confirmado: CONFIRMADO }, additionalProperties: false },
    annotations: MUDA,
  },
  {
    name: 'ver_moradores',
    title: 'Ver quem mora na casa',
    description: 'Quem mora na casa: o nome e o papel (dono, morador, dependente). Nunca o e-mail. Convidar ou tirar alguém é só no app.',
    inputSchema: { type: 'object', properties: {}, additionalProperties: false },
    outputSchema: obj({ moradores: lista(obj({ nome: S, papel: S, voce: B })) }, ['moradores']),
    annotations: LEITURA,
  },
  ...FERRAMENTAS_RECEITAS,
];
const NOMES_MAIS = new Set(FERRAMENTAS_MAIS.map(f => f.name));

/* ---------------- ver_detalhe ---------------- */
const DETALHE: Record<string, { tipo: string; t: string; nome: string; casa?: boolean }> = {
  tarefa_id: { tipo: 'tarefa', t: 'tasks', nome: 'title' },
  compromisso_id: { tipo: 'compromisso', t: 'events', nome: 'title' },
  anotacao_id: { tipo: 'anotação', t: 'notes', nome: 'body' },
  conta_id: { tipo: 'conta', t: 'bills', nome: 'title' },
  gasto_id: { tipo: 'gasto', t: 'expenses', nome: 'title' },
  habito_id: { tipo: 'hábito ou meta', t: 'goals', nome: 'title' },
  projeto_id: { tipo: 'projeto', t: 'goals', nome: 'title' },
  receita_id: { tipo: 'receita', t: 'recipes', nome: 'title' },
  pet_id: { tipo: 'pet', t: 'pets', nome: 'name' },
  filme_id: { tipo: 'filme', t: 'movies', nome: 'title' },
  item_id: { tipo: 'item da lista', t: 'shopping_items', nome: 'title' },
};
/* o que nunca sai: o id da casa, os carimbos internos e o que o app guarda para si */
const FORA_DO_DETALHE = new Set(['household_id', 'reminded_at', 'updated_at', 'op', 'held']);

/** Troca, em qualquer lugar do objeto, o id de quem mora pelo nome (a IA nunca vê o id de outra pessoa) e tira o que não sai. */
const CAMPOS_DE_PESSOA = /^(user_id|created_by|assigned_to|paid_by|logged_by|cook|u|owner_id|quem|fav)$/;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
export function semIdsDePessoas(v: unknown, nomes: Map<string, string>, fundo = 0, chave = ''): unknown {
  if (fundo > 6) return null;
  // o id de quem já saiu da casa também não sai (num campo de pessoa)
  if (typeof v === 'string') return nomes.get(v.toLowerCase()) ?? (CAMPOS_DE_PESSOA.test(chave) && UUID.test(v) ? 'alguém que saiu da casa' : v);
  if (Array.isArray(v)) return v.slice(0, 60).map(x => semIdsDePessoas(x, nomes, fundo + 1, chave));
  if (v && typeof v === 'object') {
    const o: Json = {};
    for (const [k, x] of Object.entries(v as Json)) if (!FORA_DO_DETALHE.has(k)) o[k] = semIdsDePessoas(x, nomes, fundo + 1, k);
    return o;
  }
  return v;
}

async function verDetalhe(c: Ctx, a: Json): Promise<Resultado> {
  const campos = UM_DOS_IDS.filter(k => a[k] !== undefined);
  if (campos.length !== 1) return texto('Mande um só id (tarefa_id, conta_id, gasto_id, habito_id, projeto_id, receita_id...).', true);
  const k = campos[0], d = DETALHE[k], id = lerId(a[k]);
  if (!id) return texto(`${k} inválido.`, true);
  const { data: linha } = await c.db.from(d.t).select('*').eq('id', id).eq('household_id', c.casa).maybeSingle();
  if (!linha) return texto(`Não achei ${d.tipo === 'anotação' ? 'essa' : 'esse'} ${d.tipo} nesta casa.`, true);
  // o só meu de outra pessoa não sai (o RLS já esconde; aqui de novo, por garantia)
  if ((linha as Json).private === true && (linha as Json).created_by && (linha as Json).created_by !== c.eu) return texto(`Não achei esse ${d.tipo} nesta casa.`, true);
  const filhos: Promise<{ data: unknown[] | null }>[] = [];
  const L = (linha as Json);
  if (d.t === 'tasks') filhos.push(c.db.from('completions').select('completed_at,user_id,minutes,on_time,points').eq('task_id', id).order('completed_at', { ascending: false }).limit(20) as never);
  if (d.t === 'bills') filhos.push(c.db.from('bill_payments').select('month,amount,paid,paid_at,paid_by').eq('bill_id', id).order('month', { ascending: false }).limit(24) as never);
  if (d.t === 'goals') filhos.push(c.db.from('goal_entries').select('on_day,amount,note,user_id,info').eq('goal_id', id).order('on_day', { ascending: false }).limit(30) as never);
  if (d.t === 'recipes') filhos.push(c.db.from('meals').select('day,meal,eaten,cook').eq('recipe_id', id).order('day', { ascending: false }).limit(20) as never);
  if (d.t === 'pets') filhos.push(c.db.from('tasks').select('title,due_date,recurrence_days,status').eq('household_id', c.casa).contains('opts', { pet: id }).limit(20) as never);
  const [q, ...hs] = await Promise.all([quemDaCasa(c), ...filhos]);
  const { data: regs } = await c.db.from('h2_registro').select('created_at,resumo').eq('alvo_id', id).order('created_at', { ascending: false }).limit(10);
  const nomes = new Map<string, string>([...q.nomes].map(([u, n]) => [u.toLowerCase(), n]));
  const camposLimpos = semIdsDePessoas(L, nomes) as Json;
  const historico = (hs[0]?.data ?? []).map(x => semIdsDePessoas(x, nomes) as Json);
  const nome = String(L[d.nome] ?? '').slice(0, 80);
  const tipo = d.t === 'goals' && L.kind === 'steps' ? 'projeto' : d.t === 'goals' ? tipoDoObjetivo(String(L.kind)) : d.tipo;
  const mudancas = (regs ?? []).map(r => ({ quando: String(r.created_at).slice(0, 16).replace('T', ' '), resumo: String(r.resumo) }));
  const resumoCampos = Object.entries(camposLimpos).filter(([, v]) => v !== null && v !== '' && !(Array.isArray(v) && !v.length)).map(([k2, v]) => `${k2}: ${typeof v === 'object' ? JSON.stringify(v).slice(0, 300) : String(v).slice(0, 200)}`);
  return dados(
    `${tipo} "${nome}" (id ${id})\n${resumoCampos.join('\n')}${historico.length ? `\nHistórico (${historico.length}): ${historico.slice(0, 10).map(h => JSON.stringify(h)).join('; ')}` : ''}${mudancas.length ? `\nO que as IAs mudaram: ${mudancas.map(m => `${m.quando} ${m.resumo}`).join('; ')}` : ''}`,
    { tipo, id, nome, campos: camposLimpos, historico, mudancas_das_ias: mudancas },
  );
}

/* ---------------- anotar_habito ---------------- */
type Meta = { id: string; title: string; kind: string; created_by: string; private: boolean; cfg: Json | null; status: string };
type Entrada = { id: string; amount: number; note: string | null; info: Json | null; on_day: string; created_at?: string };
const SO_DAQUI = ['water', 'fight', 'run', 'read', 'sleep', 'study', 'calm', 'fast', 'quit'];
export const COPO_ML = 250; // AGUA.cup do app (regras/habitos/agua.ts)
export const PEGAR_NO_SONO = 15; // regras/habitos/sono.ts
export const CFG_LEITURA_MAX = 1700; // regras/habitos/leitura.ts
const minutosDe = (h: string) => +h.slice(0, 2) * 60 + +h.slice(3, 5);
/** As horas da noite como no app (horasDeSono): o vão entre deitar e acordar, menos 15 min para pegar no sono, em passos de 5 min. */
export const horasDeSono = (bed: string, wake: string) => Math.max(0, Math.round(((((minutosDe(wake) - minutosDe(bed)) % 1440 + 1440) % 1440) / 60 - PEGAR_NO_SONO / 60) * 12) / 12);
type Livro = { id: string; t: string; n?: number; at?: number; done?: string; q?: boolean; [k: string]: unknown };
/** O livro depois de ler n páginas (livrosDepois no modo "n"): avança e, se chegou ao fim, marca o dia em que terminou. */
export function livrosDepoisDe(books: Livro[], id: string, n: number, dia: string): { books: Livro[]; fim: boolean } {
  const b = books.find(x => x.id === id);
  if (!b) return { books, fim: false };
  const at = (b.at || 0) + n, fim = !!b.n && at >= b.n;
  return { books: books.map(x => (x.id === id ? { ...x, at: b.n ? Math.min(at, b.n) : at, ...(fim ? { done: dia } : {}) } : x)), fim };
}
/** cfgDosLivros: guarda os 60 últimos e, passando de 1.700 bytes, tira os já lidos mais antigos. */
export function cfgDosLivros(cfg: Json | null, books: Livro[], cur: string | null): Json {
  let bs = books.slice(-60);
  const tam = () => new TextEncoder().encode(JSON.stringify({ ...(cfg || {}), books: bs, cur })).length;
  while (tam() > CFG_LEITURA_MAX) {
    const i = bs.findIndex(x => x.done);
    if (i < 0) break;
    bs = bs.filter((_, j) => j !== i);
  }
  return { ...(cfg || {}), books: bs, cur };
}
const livroAtual = (cfg: Json | null): Livro | null => {
  const b = (Array.isArray(cfg?.books) ? cfg!.books : []) as Livro[];
  return b.find(x => x.id === cfg?.cur && !x.done && !x.q) || b.filter(x => !x.done && !x.q).at(-1) || null;
};

async function anotarHabito(c: Ctx, a: Json): Promise<Resultado> {
  const id = lerId(a.habito_id);
  if (!id) return texto('habito_id inválido: pegue o id em ver_habitos.', true);
  const { data: g0 } = await c.db.from('goals').select('id,title,kind,created_by,private,cfg,status').eq('id', id).eq('household_id', c.casa).maybeSingle();
  if (!g0) return texto('Hábito não encontrado: veja em ver_habitos.', true);
  const g = g0 as unknown as Meta;
  if (g.private && g.created_by !== c.eu) return texto(`"${g.title}" é só de outra pessoa da casa.`, true);
  if (g.kind === 'diet') return texto('Na dieta, anote a comida com anotar_comida.', true);
  if (g.kind === 'gym') return texto('No treino, anote com anotar_treino.', true);
  if (g.kind === 'steps') return texto('No projeto, marque a etapa com mudar_projeto (acao etapa_feita).', true);
  if (!SO_DAQUI.includes(g.kind)) {
    if (!REGISTRAVEIS.includes(g.kind)) return texto(`"${g.title}" (${tipoDoObjetivo(g.kind)}) se anota no app, na tela dele.`, true);
    const r = await chamar(c, 'registrar_progresso', { habito_id: id, ...(a.quantidade !== undefined ? { quantidade: a.quantidade } : {}), ...(a.dia ? { dia: a.dia } : {}), ...(a.nota ? { nota: a.nota } : {}) }) as Resultado;
    if (!r.isError && c.criado) volta(c, [{ op: 'del', t: 'goal_entries', id: c.criado }]);
    return r;
  }
  const dia = typeof a.dia === 'string' && a.dia ? a.dia : c.hoje;
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dia)) return texto('O dia é AAAA-MM-DD.', true);
  if (dia > c.hoje) return texto('Não dá para anotar no futuro.', true);
  const q = a.quantidade === undefined || a.quantidade === null ? null : Number(a.quantidade);
  if (q !== null && !(Number.isFinite(q) && q > 0 && q < 1e5)) return texto('A quantidade é um número maior que zero.', true);
  const { data: es } = await c.db.from('goal_entries').select('id,amount,note,info,on_day,created_at').eq('goal_id', id).eq('user_id', c.eu).eq('on_day', dia).limit(50);
  const doDia = (es ?? []) as Entrada[];
  const inserir = async (amount: number, note: string | null, info: Json | null = null) => {
    const { data, error } = await c.db.from('goal_entries').insert({ goal_id: id, household_id: c.casa, user_id: c.eu, amount: r2(amount), on_day: dia, note, ...(info ? { info } : {}) }).select('id').single();
    return error ? null : String(data.id);
  };
  const feito = async (resumo: string, entrada: string | null, passos: PassoDeVolta[]) => {
    await registrar(c, 'anotar_habito', resumo, 'goal_entries', entrada ?? undefined);
    volta(c, passos);
    return texto(`${resumo}.${entrada ? ` id ${entrada}` : ''}`);
  };
  switch (g.kind) {
    case 'water': case 'fight': {
      const delta = g.kind === 'water' ? Math.round(q ?? (Number(g.cfg?.cup) || COPO_ML)) : Math.round(q ?? 1);
      if (g.kind === 'water' && delta > 10000) return texto('De 1 ml a 10 L de uma vez.', true);
      if (g.kind === 'fight' && delta > 10) return texto('De 1 a 10 treinos de uma vez.', true);
      const e = doDia[0], eid = e?.id ?? novoId();
      // a água guarda a hora de cada copo de hoje (o minuto do dia, como o app)
      const agora = new Date(Date.now() + fusoMs(c.tz));
      const min = g.kind === 'water' && dia === c.hoje ? agora.getUTCHours() * 60 + agora.getUTCMinutes() : undefined;
      const { error } = await c.db.rpc('goal_day_add', { p_goal: id, p_day: dia, p_delta: delta, p_id: eid, p_op: novoId(), ...(min !== undefined ? { p_min: min } : {}) });
      if (error) return texto('O Homya recusou anotar.', true);
      const total = (e ? Number(e.amount) : 0) + delta;
      return await feito(g.kind === 'water' ? `Água em "${g.title}": +${delta} ml (${total} ml em ${dm(dia)})` : `Luta em "${g.title}": +${delta} (${total} em ${dm(dia)})`, eid, [{ op: 'somar', goal: id, dia, delta: -delta, id: eid }]);
    }
    case 'calm': {
      const n = Math.round(q ?? 1);
      const e = doDia[0];
      if (e) {
        const { error } = await c.db.from('goal_entries').update({ amount: Number(e.amount) + n }).eq('id', e.id);
        if (error) return texto('O Homya recusou anotar.', true);
        return await feito(`Respirar em "${g.title}": +${n} (${Number(e.amount) + n} em ${dm(dia)})`, e.id, [{ op: 'upd', t: 'goal_entries', id: e.id, linha: { amount: e.amount } }]);
      }
      const nid = await inserir(n, null);
      return nid ? await feito(`Respirar em "${g.title}": ${n} em ${dm(dia)}`, nid, [{ op: 'del', t: 'goal_entries', id: nid }]) : texto('O Homya recusou anotar.', true);
    }
    case 'run': {
      if (q === null || q >= 300) return texto('Mande a distância em km (quantidade), como 5.', true);
      const min = a.minutos === undefined ? 0 : Number(a.minutos);
      if (!(Number.isFinite(min) && min >= 0 && min < 1440)) return texto('Os minutos vão de 1 a 1.439.', true);
      const e = doDia[0];
      if (e) {
        const km = r2(Number(e.amount) + q), mins = r2((Number(e.note) || 0) + min);
        const { error } = await c.db.from('goal_entries').update({ amount: km, note: mins ? String(mins) : null }).eq('id', e.id);
        if (error) return texto('O Homya recusou anotar.', true);
        return await feito(`Corrida em "${g.title}": +${q} km (${km} km em ${dm(dia)})`, e.id, [{ op: 'upd', t: 'goal_entries', id: e.id, linha: { amount: e.amount, note: e.note } }]);
      }
      const nid = await inserir(q, min ? String(r2(min)) : null);
      return nid ? await feito(`Corrida em "${g.title}": ${q} km${min ? ` em ${r2(min)} min` : ''} (${dm(dia)})`, nid, [{ op: 'del', t: 'goal_entries', id: nid }]) : texto('O Homya recusou anotar.', true);
    }
    case 'read': {
      if (q === null || q > 2000) return texto('Mande quantas páginas leu (quantidade), de 1 a 2.000.', true);
      const n = Math.round(q);
      const books = (Array.isArray(g.cfg?.books) ? g.cfg!.books : []) as Livro[];
      let b = livroAtual(g.cfg);
      if (typeof a.livro === 'string' && a.livro.trim()) {
        const alvo = normalizar(a.livro);
        const achados = books.filter(x => !x.done && normalizar(String(x.t)).includes(alvo));
        if (achados.length !== 1) return texto(achados.length ? `Achei ${achados.length} livros parecidos: ${achados.map(x => `"${x.t}"`).join(', ')}. Pergunte qual.` : `Não achei "${a.livro}" entre os livros que a pessoa está lendo.`, true);
        b = achados[0];
      }
      const passos: PassoDeVolta[] = [];
      const e = doDia.find(x => (x.note || null) === (b?.id ?? null));
      let eid: string | null;
      if (e) {
        const { error } = await c.db.from('goal_entries').update({ amount: Number(e.amount) + n }).eq('id', e.id);
        if (error) return texto('O Homya recusou anotar.', true);
        eid = e.id;
        passos.push({ op: 'upd', t: 'goal_entries', id: e.id, linha: { amount: e.amount } });
      } else {
        eid = await inserir(n, b?.id ?? null);
        if (!eid) return texto('O Homya recusou anotar.', true);
        passos.push({ op: 'del', t: 'goal_entries', id: eid });
      }
      let fim = false;
      if (b) {
        const dep = livrosDepoisDe(books, b.id, n, dia);
        fim = dep.fim;
        const { error } = await c.db.from('goals').update({ cfg: cfgDosLivros(g.cfg, dep.books, (g.cfg?.cur as string) ?? null) }).eq('id', id);
        if (!error) passos.push({ op: 'upd', t: 'goals', id, linha: { cfg: g.cfg } });
      }
      return await feito(`Leitura em "${g.title}": ${n} página${n === 1 ? '' : 's'}${b ? ` em "${b.t}"${fim ? ' (terminou o livro!)' : ''}` : ''} (${dm(dia)})`, eid, passos);
    }
    case 'sleep': {
      const temHoras = typeof a.deitou === 'string' && typeof a.acordou === 'string';
      const h = temHoras ? horasDeSono(String(a.deitou), String(a.acordou)) : q === null ? null : Math.round(q * 12) / 12;
      if (h === null) return texto('Mande as horas (quantidade) ou deitou e acordou (HH:MM).', true);
      if (!(h >= 1 && h <= 16)) return texto('A noite precisa ter de 1 a 16 horas.', true);
      const passos: PassoDeVolta[] = [];
      const velha = doDia[0];
      if (velha) {
        const { error } = await c.db.from('goal_entries').delete().eq('id', velha.id);
        if (error) return texto('O Homya recusou anotar.', true);
        passos.push({ op: 'ins', t: 'goal_entries', linha: { id: velha.id, goal_id: id, user_id: c.eu, amount: velha.amount, note: velha.note, on_day: dia, info: velha.info, created_at: velha.created_at } });
      }
      const nid = await inserir(h, temHoras ? `${a.deitou}|${a.acordou}` : null);
      if (!nid) return texto('O Homya recusou anotar.', true);
      passos.unshift({ op: 'del', t: 'goal_entries', id: nid });
      const hh = `${Math.floor(h)}h${String(Math.round((h % 1) * 60)).padStart(2, '0')}`;
      return await feito(`Sono em "${g.title}": noite de ${hh}${temHoras ? ` (${a.deitou} às ${a.acordou})` : ''} em ${dm(dia)}${velha ? ', no lugar da que estava' : ''}`, nid, passos);
    }
    case 'study': {
      if (q === null || q > 600) return texto('Mande os minutos (quantidade), de 1 a 600.', true);
      const subj = (Array.isArray(g.cfg?.subj) ? g.cfg!.subj : []) as { id: string; n: string }[];
      let sid: string | null = subj[0]?.id ?? null, sn = subj[0]?.n ?? null;
      if (typeof a.materia === 'string' && a.materia.trim()) {
        const m = subj.filter(s => normalizar(String(s.n)).includes(normalizar(String(a.materia))));
        if (m.length !== 1) return texto(m.length ? `Achei ${m.length} matérias parecidas: ${m.map(x => `"${x.n}"`).join(', ')}. Pergunte qual.` : `Não achei a matéria "${a.materia}"${subj.length ? `; as matérias são: ${subj.map(x => x.n).join(', ')}` : ''}.`, true);
        sid = m[0].id; sn = m[0].n;
      }
      const nid = await inserir(Math.round(q), sid);
      return nid ? await feito(`Estudo em "${g.title}": ${Math.round(q)} min${sn ? ` de ${sn}` : ''} (${dm(dia)})`, nid, [{ op: 'del', t: 'goal_entries', id: nid }]) : texto('O Homya recusou anotar.', true);
    }
    case 'fast': {
      const on = typeof g.cfg?.on === 'string' ? (g.cfg!.on as string) : null;
      if (a.jejum === 'comecar') {
        if (on) return texto(`O jejum de "${g.title}" já começou (${on.slice(11, 16)} UTC).`, true);
        const { error } = await c.db.from('goals').update({ cfg: { ...(g.cfg || {}), on: new Date().toISOString() } }).eq('id', id);
        if (error) return texto('O Homya recusou começar.', true);
        return await feito(`Começou o jejum de "${g.title}"`, null, [{ op: 'upd', t: 'goals', id, linha: { cfg: g.cfg } }]);
      }
      if (a.jejum !== 'terminar') return texto('No jejum, mande jejum=comecar ou jejum=terminar.', true);
      if (!on || !Number.isFinite(Date.parse(on))) return texto(`O jejum de "${g.title}" não está correndo.`, true);
      const fimIso = new Date().toISOString();
      const horas = Math.round(((Date.now() - Date.parse(on)) / 36e5) * 10) / 10;
      const dHoje = c.hoje;
      const { data, error } = await c.db.from('goal_entries').insert({ goal_id: id, household_id: c.casa, user_id: c.eu, amount: horas, on_day: dHoje, note: null, info: { s: on, e: fimIso } }).select('id').single();
      if (error) return texto('O Homya recusou terminar.', true);
      await c.db.from('goals').update({ cfg: { ...(g.cfg || {}), on: null } }).eq('id', id);
      return await feito(`Terminou o jejum de "${g.title}": ${horas} h`, String(data.id), [{ op: 'del', t: 'goal_entries', id: String(data.id) }, { op: 'upd', t: 'goals', id, linha: { cfg: g.cfg } }]);
    }
    case 'quit': {
      if (a.recaida !== true) return texto('Em "parar de…", só se anota a recaída: mande recaida=true (a contagem volta a zero naquele dia).', true);
      const nid = await inserir(1, null);
      return nid ? await feito(`Recaída anotada em "${g.title}" (${dm(dia)})`, nid, [{ op: 'del', t: 'goal_entries', id: nid }]) : texto('O Homya recusou anotar.', true);
    }
  }
  return texto('Esse hábito se anota no app.', true);
}
/** chaveTarefa do app (habitos/base.ts): o mesmo nome de tarefa sem acento, maiúscula e espaço a mais. */
const chaveTarefa = (t: string) => String(t || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/\s+/g, ' ').trim();
/** O dia (AAAA-MM-DD) de um instante no fuso da casa (diaLocal do app). */
const diaNoFuso = (iso: string, tz: string) => new Date(new Date(iso).getTime() + fusoMs(tz)).toISOString().slice(0, 10);
/** A diferença do fuso da casa em ms (para o minuto do copo de água); sem fuso conhecido, o de São Paulo. */
function fusoMs(tz: string): number {
  try {
    const agora = new Date();
    const local = new Date(agora.toLocaleString('en-US', { timeZone: tz || 'America/Sao_Paulo' }));
    const utc = new Date(agora.toLocaleString('en-US', { timeZone: 'UTC' }));
    return local.getTime() - utc.getTime();
  } catch { return -3 * 36e5; }
}

/* ---------------- projetos ---------------- */
type Etapa = { id: string; t: string; d?: string | null; u?: string | null; s?: 'doing' | null; link?: unknown };
type Projeto = { id: string; title: string; private: boolean; created_by: string; status: string; steps: Etapa[] | null; cfg: Json | null };
/** lerProjeto do app: o nome e de 2 a 30 etapas de até 80 letras; a etapa de mesmo texto guarda o id (e o que já foi feito nela). */
export function lerProjeto(titulo: string, linhas: string[], antes: Etapa[] = [], gerar: () => string = novoId): { nome: string; steps: Etapa[] } | { erro: string } {
  const nome = titulo.trim().slice(0, 60);
  if (!nome) return { erro: 'Escreva o nome do projeto, como "Reformar o banheiro".' };
  const ls = linhas.map(s => String(s).trim().slice(0, 80)).filter(Boolean).slice(0, 30);
  if (ls.length < 2) return { erro: 'Mande pelo menos 2 etapas.' };
  const vistos = new Set<string>();
  const steps = ls.map(t => {
    const o = antes.find(x => x.t === t && !vistos.has(x.id));
    const id = o ? o.id : gerar().replace(/-/g, '').slice(0, 8);
    vistos.add(id);
    return o ? { ...o, id, t } : { id, t };
  });
  return { nome, steps };
}
const etapasDe = (p: Projeto): Etapa[] => (Array.isArray(p.steps) ? p.steps.filter(x => x && typeof x.t === 'string') : []);
const acharEtapa = (p: Projeto, v: unknown): Etapa | { erro: string } => {
  const s = typeof v === 'string' ? v.trim() : '';
  if (!s) return { erro: 'Diga a etapa (o texto ou o id).' };
  const xs = etapasDe(p);
  const porId = xs.find(x => x.id === s);
  if (porId) return porId;
  const iguais = xs.filter(x => normalizar(x.t) === normalizar(s));
  if (iguais.length === 1) return iguais[0];
  const parecidas = xs.filter(x => normalizar(x.t).includes(normalizar(s)));
  if (parecidas.length === 1) return parecidas[0];
  return { erro: parecidas.length ? `Achei ${parecidas.length} etapas parecidas: ${parecidas.map(x => `"${x.t}" (id ${x.id})`).join('; ')}. Pergunte qual.` : `Não achei a etapa "${s}" em "${p.title}".` };
};

async function verProjetos(c: Ctx, a: Json): Promise<Resultado> {
  const id = a.projeto_id === undefined ? null : lerId(a.projeto_id);
  if (a.projeto_id !== undefined && !id) return texto('projeto_id inválido.', true);
  let qy = c.db.from('goals').select('id,title,private,created_by,status,steps,cfg').eq('household_id', c.casa).eq('kind', 'steps');
  if (id) qy = qy.eq('id', id); else if (a.fechados !== true) qy = qy.eq('status', 'active');
  const { data: ps, error } = await qy.order('created_at', { ascending: false }).limit(30);
  if (error) return texto('Não deu para ler os projetos agora.', true);
  const vis = ((ps ?? []) as unknown as Projeto[]).filter(p => !p.private || p.created_by === c.eu);
  const ids = vis.map(p => p.id);
  // a etapa ligada a uma tarefa fica feita sozinha quando a tarefa é concluída depois da ligação (estadoDaEtapa do app)
  const ligadas = vis.some(p => etapasDe(p).some(x => (x.link as { k?: string } | null)?.k === 'task'));
  const [{ data: es }, qm, { data: cs }] = await Promise.all([
    ids.length ? c.db.from('goal_entries').select('goal_id,note,user_id,on_day').in('goal_id', ids).limit(2000) : Promise.resolve({ data: [] as unknown[] }),
    quemDaCasa(c),
    ligadas ? c.db.from('completions').select('title,user_id,completed_at').eq('household_id', c.casa).order('completed_at', { ascending: true }).limit(2000) : Promise.resolve({ data: [] as unknown[] }),
  ]);
  const ents = (es ?? []) as { goal_id: string; note: string | null; user_id: string; on_day: string }[];
  const concl = (cs ?? []) as { title: string; user_id: string; completed_at: string }[];
  const nomeDe = (u: string | null | undefined) => (u ? qm.nomes.get(u) ?? 'alguém que saiu da casa' : null);
  const projetos = vis.map(p => {
    const etapas = etapasDe(p).map(x => {
      const e0 = ents.find(y => y.goal_id === p.id && y.note === x.id);
      const L = x.link as { k?: string; title?: string; at?: string } | null | undefined;
      const cAuto = !e0 && L?.k === 'task' && L.title ? concl.find(k => chaveTarefa(k.title) === chaveTarefa(L.title!) && (!L.at || k.completed_at >= L.at)) : undefined;
      const e = e0 ?? (cAuto ? { user_id: cAuto.user_id, on_day: diaNoFuso(cAuto.completed_at, c.tz) } : undefined);
      return { id: x.id, texto: x.t, feita: !!e, quem_fez: e ? nomeDe(e.user_id) : null, dia: e?.on_day ?? null, prazo: x.d ?? null, quem_faz: nomeDe(x.u), fazendo: !e && x.s === 'doing', ...(cAuto ? { pela_tarefa: true } : {}) };
    });
    return { id: p.id, nome: p.title, so_meu: !!p.private, aberto: p.status === 'active', feitas: etapas.filter(x => x.feita).length, total: etapas.length, nota: typeof p.cfg?.nota === 'string' && p.cfg.nota ? String(p.cfg.nota).slice(0, 1500) : null, etapas };
  });
  if (!projetos.length) return dados(id ? 'Projeto não encontrado.' : 'Nenhum projeto aberto. Para criar: mudar_projeto com acao criar.', { projetos });
  return dados(projetos.map(p => `${p.nome} (id ${p.id}) · ${p.feitas} de ${p.total} etapas${p.aberto ? '' : ' · terminado'}${p.so_meu ? ' · só seu' : ''}\n${p.etapas.map(x => `  ${x.feita ? '[x]' : x.fazendo ? '[~]' : '[ ]'} ${x.texto}${x.prazo ? ` · até ${dm(x.prazo)}` : ''}${x.quem_faz ? ` · ${x.quem_faz}` : ''}${x.feita ? ` · feita por ${x.quem_fez} em ${dm(x.dia!)}` : ''}`).join('\n')}${p.nota ? `\n  Notas: ${p.nota.slice(0, 300)}` : ''}`).join('\n'), { projetos });
}

async function mudarProjeto(c: Ctx, a: Json): Promise<Resultado> {
  const acao = String(a.acao);
  if (acao === 'criar') {
    if (a.projeto_id !== undefined) return texto('Para criar, não mande projeto_id.', true);
    const lido = lerProjeto(typeof a.titulo === 'string' ? a.titulo : '', Array.isArray(a.etapas) ? a.etapas as string[] : []);
    if ('erro' in lido) return texto(lido.erro, true);
    const priv = a.so_meu === true;
    const { data, error } = await c.db.from('goals').insert({ household_id: c.casa, created_by: c.eu, kind: 'steps', title: lido.nome, emoji: '📋', steps: lido.steps, private: priv, contrib: priv ? 'me' : 'all', contributors: [], status: 'active' }).select('id').single();
    if (error) return texto('O Homya recusou o projeto.', true);
    await registrar(c, 'mudar_projeto', `Criou o projeto "${lido.nome}" (${lido.steps.length} etapas)`, 'goals', data.id);
    volta(c, [{ op: 'del', t: 'goals', id: String(data.id) }]);
    return texto(`Projeto criado: "${lido.nome}" com ${lido.steps.length} etapas${priv ? ' (só seu)' : ''}. id ${data.id}`);
  }
  const id = lerId(a.projeto_id);
  if (!id) return texto('projeto_id inválido: veja em ver_projetos.', true);
  const { data: p0 } = await c.db.from('goals').select('id,title,private,created_by,status,steps,cfg').eq('id', id).eq('household_id', c.casa).eq('kind', 'steps').maybeSingle();
  if (!p0) return texto('Projeto não encontrado: veja em ver_projetos.', true);
  const p = p0 as unknown as Projeto;
  if (p.private && p.created_by !== c.eu) return texto('Projeto não encontrado: veja em ver_projetos.', true);
  const fortes = ['editar', 'apagar', 'terminar'];
  if (fortes.includes(acao) && a.confirmado !== true) return texto('Confirme com a pessoa antes e mande confirmado=true.', true);
  if (['editar', 'apagar'].includes(acao) && p.created_by !== c.eu) return texto(`Só quem criou "${p.title}" muda as etapas ou apaga.`, true);
  const antes = { title: p.title, steps: p.steps, cfg: p.cfg, status: p.status };
  const salvar = async (patch: Json, resumo: string) => {
    const { data, error } = await c.db.from('goals').update({ ...patch, updated_at: new Date().toISOString() }).eq('id', id).select('id');
    if (error || !data?.length) return texto('O Homya recusou a mudança.', true);
    await registrar(c, 'mudar_projeto', resumo, 'goals', id);
    volta(c, [{ op: 'upd', t: 'goals', id, linha: antes }]);
    return texto(`${resumo}.`);
  };
  switch (acao) {
    case 'editar': {
      const lido = lerProjeto(typeof a.titulo === 'string' ? a.titulo : p.title, Array.isArray(a.etapas) ? a.etapas as string[] : etapasDe(p).map(x => x.t), etapasDe(p));
      if ('erro' in lido) return texto(lido.erro, true);
      return await salvar({ title: lido.nome, steps: lido.steps }, `Mudou o projeto "${lido.nome}" (${lido.steps.length} etapas)`);
    }
    case 'etapa_feita': case 'etapa_reabrir': {
      const x = acharEtapa(p, a.etapa);
      if ('erro' in x) return texto(x.erro, true);
      const { data: es } = await c.db.from('goal_entries').select('id,user_id,amount,on_day,created_at').eq('goal_id', id).eq('note', x.id).limit(5);
      const e = (es ?? [])[0] as { id: string; user_id: string; amount: number; on_day: string; created_at: string } | undefined;
      if (acao === 'etapa_feita') {
        if (e) return texto(`"${x.t}" já estava feita.`);
        const { data, error } = await c.db.from('goal_entries').insert({ goal_id: id, household_id: c.casa, user_id: c.eu, amount: 1, on_day: c.hoje, note: x.id }).select('id').single();
        if (error) return texto('O Homya recusou marcar a etapa.', true);
        await registrar(c, 'mudar_projeto', `Etapa feita em "${p.title}": ${x.t}`, 'goal_entries', data.id);
        volta(c, [{ op: 'del', t: 'goal_entries', id: String(data.id) }]);
        return texto(`Etapa feita: "${x.t}" em "${p.title}".`);
      }
      if (!e) return texto(`"${x.t}" ainda não estava feita.`);
      if (e.user_id !== c.eu) return texto(`"${x.t}" foi marcada por outra pessoa da casa: só ela desmarca.`, true);
      const { error } = await c.db.from('goal_entries').delete().eq('id', e.id);
      if (error) return texto('O Homya recusou desmarcar.', true);
      await registrar(c, 'mudar_projeto', `Reabriu a etapa "${x.t}" em "${p.title}"`, 'goals', id);
      volta(c, [{ op: 'ins', t: 'goal_entries', linha: { id: e.id, goal_id: id, user_id: c.eu, amount: e.amount, on_day: e.on_day, note: x.id, created_at: e.created_at } }]);
      return texto(`Etapa reaberta: "${x.t}".`);
    }
    case 'etapa_comecar': case 'etapa': {
      const x = acharEtapa(p, a.etapa);
      if ('erro' in x) return texto(x.erro, true);
      const patch: Partial<Etapa> = {};
      const partes: string[] = [];
      if (acao === 'etapa_comecar') { patch.s = 'doing'; partes.push('começou'); }
      if (a.prazo !== undefined) {
        if (a.prazo !== null && !/^\d{4}-\d{2}-\d{2}$/.test(String(a.prazo))) return texto('O prazo é AAAA-MM-DD (ou null para tirar).', true);
        patch.d = a.prazo as string | null; partes.push(a.prazo ? `prazo ${dm(String(a.prazo))}` : 'sem prazo');
      }
      if (a.quem_faz !== undefined) {
        if (a.quem_faz === null) { patch.u = null; partes.push('qualquer um faz'); }
        else {
          const qm = await quemDaCasa(c);
          const alvo = normalizar(String(a.quem_faz));
          const m = qm.moradores.filter(x => normalizar(x.nome) === alvo || (alvo === 'eu' && x.user_id === c.eu));
          const ms = m.length ? m : qm.moradores.filter(x => normalizar(x.nome).startsWith(alvo));
          if (ms.length !== 1) return texto(ms.length ? 'Mais de uma pessoa com esse nome: pergunte qual.' : `Ninguém na casa se chama "${a.quem_faz}".`, true);
          patch.u = ms[0].user_id; partes.push(`quem faz: ${ms[0].user_id === c.eu ? 'você' : ms[0].nome}`);
        }
      }
      if (!partes.length) return texto('Mande prazo ou quem_faz.', true);
      const steps = etapasDe(p).map(y => {
        if (y.id !== x.id) return y;
        const z: Etapa = { ...y, ...patch };
        (['d', 'u', 's'] as const).forEach(k => z[k] == null && delete z[k]);
        return z;
      });
      return await salvar({ steps }, `Etapa "${x.t}" em "${p.title}": ${partes.join(', ')}`);
    }
    case 'nota': {
      const nota = typeof a.nota === 'string' ? a.nota.slice(0, 1500) : null;
      if (nota === null) return texto('Mande a nota (o texto inteiro das notas do projeto).', true);
      return await salvar({ cfg: { ...(p.cfg || {}), nota } }, `Mudou as notas de "${p.title}"`);
    }
    case 'terminar': case 'reabrir': {
      const status = acao === 'terminar' ? 'done' : 'active';
      if (p.status === status) return texto(`"${p.title}" já estava ${acao === 'terminar' ? 'terminado' : 'aberto'}.`);
      return await salvar({ status }, `${acao === 'terminar' ? 'Terminou' : 'Reabriu'} o projeto "${p.title}"`);
    }
    case 'apagar': {
      const { count } = await c.db.from('goal_entries').select('id', { count: 'exact', head: true }).eq('goal_id', id);
      if (count) return texto(`"${p.title}" já tem etapas feitas: para não perder o histórico, termine (acao terminar) ou apague no app.`, true);
      const { data, error } = await c.db.from('goals').delete().eq('id', id).eq('created_by', c.eu).select('id');
      if (error || !data?.length) return texto('O Homya recusou apagar.', true);
      await registrar(c, 'mudar_projeto', `Apagou o projeto "${p.title}"`, 'goals', id);
      volta(c, [{ op: 'ins', t: 'goals', linha: { id, created_by: c.eu, kind: 'steps', title: p.title, emoji: '📋', steps: p.steps, private: p.private, contrib: p.private ? 'me' : 'all', contributors: [], status: p.status, cfg: p.cfg } }]);
      return texto(`Projeto "${p.title}" apagado.`);
    }
  }
  return texto('acao: criar, editar, etapa_feita, etapa_reabrir, etapa_comecar, etapa, nota, terminar, reabrir ou apagar.', true);
}

/* ---------------- tarefas: adiar e tempo ---------------- */
async function adiarTarefa(c: Ctx, a: Json): Promise<Resultado> {
  const id = lerId(a.tarefa_id);
  if (!id) return texto('tarefa_id inválido: pegue o id em ver_dia.', true);
  const { data: t } = await c.db.from('tasks').select('id,title,due_date,status,recurrence_days').eq('id', id).eq('household_id', c.casa).maybeSingle();
  if (!t) return texto('Tarefa não encontrada.', true);
  if (t.status !== 'open') return texto(`"${t.title}" já foi feita.`, true);
  if (a.pular === true && !t.recurrence_days) return texto(`"${t.title}" não repete: para mudar o dia, use editar_tarefa ou adiar sem pular.`, true);
  const { data: novo, error } = await c.db.rpc('postpone_task', { p_task_id: id, p_skip: a.pular === true, p_op: novoId() });
  if (error) return texto('O Homya recusou adiar.', true);
  const dia = String(novo ?? '').slice(0, 10);
  const resumo = `${a.pular === true ? 'Pulou esta vez de' : 'Adiou'} "${t.title}" para ${/^\d{4}-\d{2}-\d{2}$/.test(dia) ? dm(dia) : 'depois'}`;
  await registrar(c, 'adiar_tarefa', resumo, 'tasks', id);
  volta(c, [{ op: 'upd', t: 'tasks', id, linha: { due_date: t.due_date } }]);
  return texto(`${resumo}.`);
}
async function tempoDaTarefa(c: Ctx, a: Json): Promise<Resultado> {
  const id = lerId(a.tarefa_id);
  if (!id) return texto('tarefa_id inválido.', true);
  const min = Number(a.minutos);
  if (!(Number.isInteger(min) && min >= 1 && min <= 600)) return texto('Os minutos vão de 1 a 600.', true);
  const { data: cs } = await c.db.from('completions').select('id,title,minutes,completed_at').eq('task_id', id).eq('household_id', c.casa).eq('user_id', c.eu).order('completed_at', { ascending: false }).limit(1);
  const feita = (cs ?? [])[0] as { id: string; title: string; minutes: number | null } | undefined;
  if (!feita) return texto('A pessoa ainda não concluiu essa tarefa: conclua antes (concluir_tarefa).', true);
  const { error } = await c.db.rpc('set_completion_minutes', { p_completion_id: feita.id, p_minutes: min });
  if (error) return texto('O Homya recusou anotar o tempo.', true);
  await registrar(c, 'tempo_da_tarefa', `"${feita.title}" levou ${min} min`, 'tasks', id);
  return texto(`Anotado: "${feita.title}" levou ${min} min.`);
}

/* ---------------- dívidas (regras/dividas.ts do app) ---------------- */
export type Divida = { id: string; nome: string; saldo: number; juros: number; minimo: number };
export type Ordem = 'juros' | 'menor';
export function ordenar(ds: Divida[], ordem: Ordem): Divida[] {
  return [...ds].sort((a, b) => (ordem === 'juros' ? b.juros - a.juros || a.saldo - b.saldo : a.saldo - b.saldo || b.juros - a.juros) || a.nome.localeCompare(b.nome));
}
export const minimaDe = (d: Divida) => centavos(Math.min(d.saldo, d.minimo > 0 ? d.minimo : Math.max(20, d.saldo * 0.03)));
export const somaDasMinimas = (ds: Divida[]) => centavos(ds.reduce((s, d) => s + minimaDe(d), 0));
export function simular(ds0: Divida[], porMes: number, ordem: Ordem) {
  const ordemIds = ordenar(ds0, ordem).map(d => d.id);
  const ds = ordenar(ds0, ordem).map(d => ({ ...d, s: d.saldo, min: minimaDe(d) }));
  const fim: { id: string; nome: string; mes: number }[] = [];
  const primeiro: Record<string, number> = {};
  let juros = 0, m = 0;
  while (ds.some(d => d.s > 0.005) && m < 600) {
    m++;
    for (const d of ds) if (d.s > 0) { const j = centavos((d.s * d.juros) / 100); d.s = centavos(d.s + j); juros += j; }
    let caixa = Math.max(porMes, ds.filter(d => d.s > 0).reduce((s, d) => s + Math.min(d.s, d.min), 0));
    const pago: Record<string, number> = {};
    for (const d of ds) if (d.s > 0) { const p = Math.min(d.s, d.min, caixa); d.s = centavos(d.s - p); caixa = centavos(caixa - p); pago[d.id] = p; }
    for (const d of ds) if (d.s > 0 && caixa > 0) { const p = Math.min(d.s, caixa); d.s = centavos(d.s - p); caixa = centavos(caixa - p); pago[d.id] = centavos((pago[d.id] || 0) + p); }
    if (m === 1) Object.assign(primeiro, pago);
    for (const d of ds) if (d.s <= 0.005 && !fim.some(f => f.id === d.id)) fim.push({ id: d.id, nome: d.nome, mes: m });
  }
  const acabou = !ds.some(d => d.s > 0.005);
  return { meses: acabou ? m : null, juros: centavos(juros), fim, ordem: ordemIds, primeiro };
}
export function faixaDoDeslizar(ds: Divida[]) {
  const min = Math.ceil(somaDasMinimas(ds));
  const total = ds.reduce((s, d) => s + d.saldo, 0);
  const max = Math.max(min + 50, Math.ceil(Math.min(Math.max(min * 3, 300), total / 3 + min)));
  const passo = max - min > 2000 ? 50 : max - min > 500 ? 10 : 5;
  return { min, max: Math.ceil(max / passo) * passo, passo };
}
export function porMesDaRota(ds: Divida[], salvo: unknown): number {
  const f = faixaDoDeslizar(ds);
  const v = Number(salvo) || 0;
  if (v > 0) return Math.max(f.min, v);
  return Math.min(f.max, Math.ceil((f.min * 1.3) / f.passo) * f.passo);
}
export function cfgDaDivida(cfg: Json | null | undefined) {
  const num = (x: unknown) => (Number.isFinite(Number(x)) && Number(x) > 0 ? Number(x) : 0);
  return { juros: num(cfg?.juros), minimo: num(cfg?.minimo) };
}
const MESES = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];
/** O mês em que fica livre ("outubro de 2027"), contando o mês que vem como o primeiro pago (como a página Dívidas). */
export function livreEm(hoje: string, meses: number): string {
  const [y, mo] = hoje.split('-').map(Number);
  const k = y * 12 + (mo - 1) + meses; // o 1º pago é o mês que vem: mês atual + meses
  return `${MESES[k % 12]} de ${Math.floor(k / 12)}`;
}

async function verDividas(c: Ctx, a: Json): Promise<Resultado> {
  const { data: gs, error } = await c.db.from('goals').select('id,title,target,start_value,cfg,private,created_by,bill_id').eq('household_id', c.casa).eq('kind', 'debt').eq('status', 'active').limit(50);
  if (error) return texto('Não deu para ler as dívidas agora.', true);
  const vis = (gs ?? []).filter(g => !g.private || g.created_by === c.eu);
  if (!vis.length) return dados('Nenhuma dívida anotada. Para anotar: criar_meta com tipo divida.', { dividas: [] });
  const ids = vis.map(g => g.id as string);
  const contas = vis.map(g => g.bill_id).filter(Boolean) as string[];
  const [{ data: es }, { data: ps }, { data: bs }, { data: plano }] = await Promise.all([
    c.db.from('goal_entries').select('goal_id,amount').in('goal_id', ids).limit(5000),
    contas.length ? c.db.from('bill_payments').select('bill_id,amount,paid').in('bill_id', contas).limit(5000) : Promise.resolve({ data: [] as unknown[] }),
    contas.length ? c.db.from('bills').select('id,amount').in('id', contas).limit(50) : Promise.resolve({ data: [] as unknown[] }),
    c.db.from('money_coach').select('data').eq('household_id', c.casa).eq('user_id', c.eu).maybeSingle(),
  ]);
  // o que falta: o alvo menos o que já foi pago (os registros e, na dívida ligada a uma conta, os pagamentos dela), como o app (prog.resta);
  // sem mínima escrita, a parcela da conta ligada (useDividas)
  const ds: Divida[] = vis.map(g => {
    const tem = feitoDaMeta({ id: g.id as string, kind: 'debt', bill_id: (g.bill_id as string | null) ?? null }, (es ?? []) as { goal_id: string; amount: number | null }[], (ps ?? []) as { bill_id: string; amount: number | null; paid: boolean | null }[]) ?? 0;
    const cfg = cfgDaDivida(g.cfg as Json);
    const parcela = Number(((bs ?? []) as { id: string; amount: number | null }[]).find(b => b.id === g.bill_id)?.amount) || 0;
    return { id: g.id as string, nome: String(g.title), saldo: Math.max(0, centavos(Number(g.target) - tem)), juros: cfg.juros, minimo: cfg.minimo || parcela };
  }).filter(d => d.saldo > 0);
  if (!ds.length) return dados('Todas as dívidas estão pagas.', { dividas: [] });
  // o valor por mês e a ordem que a pessoa escolheu na página Dívidas (money_coach, só dela)
  const coach = ((plano as { data?: Json } | null)?.data ?? {}) as Json;
  const ordem: Ordem = a.ordem === 'menor' || (a.ordem === undefined && coach.ordem === 'menor') ? 'menor' : 'juros';
  const salvo = coach.porMes;
  const porMes = a.por_mes !== undefined ? Math.max(somaDasMinimas(ds), Number(a.por_mes)) : porMesDaRota(ds, salvo);
  const r = simular(ds, porMes, ordem);
  const proximo = r.ordem.map(i => ({ nome: ds.find(d => d.id === i)!.nome, valor: r.primeiro[i] ?? 0 })).filter(x => x.valor > 0);
  const livre = r.meses ? livreEm(c.hoje, r.meses) : null;
  return dados(
    `Dívidas (${ds.length}), na ordem ${ordem === 'juros' ? 'dos juros mais altos' : 'da menor primeiro'}:\n${r.ordem.map(i => ds.find(d => d.id === i)!).map(d => `- ${d.nome}: falta ${moeda(d.saldo, null)}${d.juros ? `, ${d.juros}% ao mês` : ', sem juros anotados'}, mínima ${moeda(minimaDe(d), null)} (id ${d.id})`).join('\n')}\nCom ${moeda(porMes, null)} por mês: ${livre ? `livre em ${livre} (${r.meses} meses), ${moeda(r.juros, null)} de juros no caminho` : 'não acaba (os juros comem a parcela): aumente o valor por mês'}.\nNo mês que vem: ${proximo.map(x => `${x.nome} ${moeda(x.valor, null)}`).join(', ')}.`,
    { dividas: ds.map(d => ({ id: d.id, nome: d.nome, falta: d.saldo, juros_ao_mes: d.juros, minima: minimaDe(d) })), por_mes: porMes, ordem, meses: r.meses, livre_em: livre, juros_no_caminho: r.juros, proximo_mes: proximo },
  );
}
async function mudarDivida(c: Ctx, a: Json): Promise<Resultado> {
  if (a.confirmado !== true) return texto('Confirme com a pessoa antes e mande confirmado=true.', true);
  const id = lerId(a.divida_id);
  if (!id) return texto('divida_id inválido: veja em ver_dividas.', true);
  if (a.juros === undefined && a.minimo === undefined) return texto('Mande juros (% ao mês) ou minimo (R$ por mês).', true);
  const juros = a.juros === undefined ? undefined : Number(a.juros), minimo = a.minimo === undefined ? undefined : Number(a.minimo);
  if (juros !== undefined && !(Number.isFinite(juros) && juros >= 0 && juros <= 30)) return texto('Os juros vão de 0 a 30% ao mês.', true);
  if (minimo !== undefined && !(Number.isFinite(minimo) && minimo >= 0 && minimo < 1e7)) return texto('A mínima é um valor em reais.', true);
  const { data: g } = await c.db.from('goals').select('id,title,cfg,created_by').eq('id', id).eq('household_id', c.casa).eq('kind', 'debt').maybeSingle();
  if (!g) return texto('Dívida não encontrada: veja em ver_dividas.', true);
  if (g.created_by !== c.eu) return texto('Só quem criou muda esta dívida.', true);
  const cfg = { ...((g.cfg as Json) || {}), ...(juros !== undefined ? { juros: r2(juros) } : {}), ...(minimo !== undefined ? { minimo: centavos(minimo) } : {}) };
  const { data, error } = await c.db.from('goals').update({ cfg, updated_at: new Date().toISOString() }).eq('id', id).select('id');
  if (error || !data?.length) return texto('O Homya recusou a mudança.', true);
  const partes = [juros !== undefined ? `juros ${r2(juros)}% ao mês` : '', minimo !== undefined ? `mínima ${moeda(minimo, null)}` : ''].filter(Boolean).join(', ');
  await registrar(c, 'mudar_divida', `Dívida "${g.title}": ${partes}`, 'goals', id);
  volta(c, [{ op: 'upd', t: 'goals', id, linha: { cfg: g.cfg } }]);
  return texto(`Dívida "${g.title}": ${partes}. O caminho em ver_dividas já usa isso.`);
}

/* ---------------- fechar o dia (VoltarTodoDia do app) ---------------- */
async function fecharODia(c: Ctx, a: Json): Promise<Resultado> {
  if (a.confirmado !== true) return texto('Confirme com a pessoa antes e mande confirmado=true.', true);
  const [{ data: abertas }, { count: feitas }] = await Promise.all([
    c.db.from('tasks').select('id,title,due_date,assigned_to').eq('household_id', c.casa).eq('status', 'open').lte('due_date', c.hoje).limit(200),
    c.db.from('completions').select('id', { count: 'exact', head: true }).eq('household_id', c.casa).eq('user_id', c.eu).gte('completed_at', new Date(Date.now() - 864e5).toISOString()),
  ]);
  // o que sobrou do dia e é seu (ou de ninguém) vai para amanhã pelo mesmo "Amanhã" do app (postpone_task); a de outra pessoa fica com ela
  const minhas = (abertas ?? []).filter(t => !t.assigned_to || t.assigned_to === c.eu);
  const passos: PassoDeVolta[] = [];
  let n = 0;
  if (a.mover !== false) {
    for (const t of minhas.slice(0, 50)) {
      const antes = t.due_date;
      const { error } = await c.db.rpc('postpone_task', { p_task_id: t.id, p_skip: false, p_op: novoId() });
      if (!error) { n++; passos.push({ op: 'upd', t: 'tasks', id: t.id as string, linha: { due_date: antes } }); }
    }
  }
  const { error } = await c.db.rpc('close_day', { p_day: c.hoje, p_done: feitas ?? 0, p_moved: n });
  if (error && !n) return texto('O Homya recusou fechar o dia.', true);
  await registrar(c, 'fechar_o_dia', `Fechou o dia ${dm(c.hoje)}${n ? `: ${n} tarefa${n === 1 ? '' : 's'} para amanhã` : ''}`);
  if (passos.length) volta(c, passos);
  return texto(`Dia fechado.${n ? ` ${n} tarefa${n === 1 ? '' : 's'} passou para amanhã.` : ' Nada ficou para amanhã.'}`);
}

/* ---------------- aprovar e moradores ---------------- */
async function aprovarTarefa(c: Ctx, a: Json): Promise<Resultado> {
  if (a.conclusao_id === undefined) {
    const { data, error } = await c.db.from('completions').select('id,title,user_id,held,completed_at').eq('household_id', c.casa).not('held', 'is', null).order('completed_at', { ascending: false }).limit(30);
    if (error) return texto('Não deu para ler agora.', true);
    const q = await quemDaCasa(c);
    const xs = (data ?? []).map(x => ({ id: String(x.id), tarefa: String(x.title), quem: q.nomes.get(String(x.user_id)) ?? 'alguém', pontos: Number(x.held), quando: String(x.completed_at).slice(0, 10) }));
    return dados(xs.length ? `Esperando aprovação:\n${xs.map(x => `- ${x.tarefa}, por ${x.quem} em ${dm(x.quando)} (${x.pontos} pontos) · conclusao_id ${x.id}`).join('\n')}` : 'Nada esperando aprovação.', { esperando: xs });
  }
  if (a.confirmado !== true) return texto('Confirme com a pessoa antes e mande confirmado=true.', true);
  const id = lerId(a.conclusao_id);
  if (!id) return texto('conclusao_id inválido: veja a lista em aprovar_tarefa sem nada.', true);
  const { data, error } = await c.db.rpc('approve_completion', { p_id: id, p_ok: a.ok !== false });
  if (error) return texto(/respons/.test(error.message) ? 'Só um responsável da casa aprova.' : 'Nada esperando aprovação com esse id.', true);
  const t = String((data as { title?: string } | null)?.title ?? 'a tarefa');
  await registrar(c, 'aprovar_tarefa', `${a.ok === false ? 'Recusou' : 'Aprovou'} "${t}"`);
  return texto(`${a.ok === false ? 'Recusada (sem pontos)' : 'Aprovada'}: "${t}".`);
}
async function verMoradores(c: Ctx): Promise<Resultado> {
  const q = await quemDaCasa(c);
  const moradores = q.moradores.map(m => ({ nome: m.user_id === c.eu ? `${m.nome} (você)` : m.nome, papel: m.papel, voce: m.user_id === c.eu }));
  return dados(`Moram na casa (${moradores.length}): ${moradores.map(m => `${m.nome}, ${m.papel}`).join('; ')}.`, { moradores });
}

/** Os blocos daqui; null quando o nome não é daqui (o nucleo segue para os outros). */
export async function chamarMais(c: Ctx, nome: string, a: Json): Promise<Resultado | null> {
  const rec = await chamarReceitas(c, nome, a);
  if (rec) return rec;
  if (nome === 'ver_receita') {
    const r0 = await chamarCasa(c, nome, a) as Resultado | null;
    if (!r0) return null;
    const q = await quemDaCasa(c);
    return await completarVerReceita(c, a, r0, q.nomes);
  }
  if (!NOMES_MAIS.has(nome)) return null;
  switch (nome) {
    case 'ver_detalhe': return await verDetalhe(c, a);
    case 'anotar_habito': return await anotarHabito(c, a);
    case 'ver_projetos': return await verProjetos(c, a);
    case 'mudar_projeto': return await mudarProjeto(c, a);
    case 'adiar_tarefa': return await adiarTarefa(c, a);
    case 'tempo_da_tarefa': return await tempoDaTarefa(c, a);
    case 'ver_dividas': return await verDividas(c, a);
    case 'mudar_divida': return await mudarDivida(c, a);
    case 'fechar_o_dia': return await fecharODia(c, a);
    case 'aprovar_tarefa': return await aprovarTarefa(c, a);
    case 'ver_moradores': return await verMoradores(c);
  }
  return null;
}
