/* Homya — paridade do conector com o app (Gus 14/12/2026, DEC-M-202 e DEC-M-203): os blocos novos (modulos-mais.ts e
   modulos-receitas.ts), a saída fixa das mudanças, o Desfazer pelo conector e os blocos sob demanda da Mya. Roda com o Supabase falso
   (filtra a casa e a dona de verdade). As contas copiadas (dívidas, sono, livros, projetos, receita completa) são conferidas com as do app. */
import { bancoFalso, EU, type Linha } from './apoio/bancoFalso';
import { lerProjeto as lerProjetoApp } from '../src/dados/regras/projetos';
import { infoCasada as infoApp, comFavorita as favApp } from '../src/dados/regras/receitaCompleta';

const N = require('../supabase/functions/homya-mcp/nucleo');
const M = require('../supabase/functions/homya-mcp/modulos-mais');
const R = require('../supabase/functions/homya-mcp/modulos-receitas');
const RC = require('../supabase/functions/homya-mcp/receita-completa');
const CH = require('../supabase/functions/homya-mcp/chat');

const CASA = '11111111-1111-4111-8111-111111111111';
const ANA = '33333333-3333-4333-8333-333333333333', SAIU = '44444444-4444-4444-8444-444444444444';
const HOJE = '2026-12-14';
const G = (n: number) => `cccccccc-0000-4000-8000-${String(n).padStart(12, '0')}`;
const ctx = (b: ReturnType<typeof bancoFalso>, eu = EU) => ({ db: b.db, eu, casa: CASA, casas: [{ id: CASA, name: 'Casa' }], hoje: HOJE, tz: 'America/Sao_Paulo', cliente: 'cliente-oauth' });
const base = (mais: Record<string, Linha[]> = {}) => ({
  members: [{ household_id: CASA, user_id: EU, display_name: 'Eu', role: 'owner' }, { household_id: CASA, user_id: ANA, display_name: 'Ana', role: 'admin' }],
  h2_registro: [], ...mais,
});
const meta = (id: string, kind: string, mais: Linha = {}) => ({ id, household_id: CASA, title: kind, kind, created_by: EU, private: false, cfg: null, status: 'active', ...mais });
const textoDe = (r: { content: { text: string }[] }) => r.content[0].text;

describe('catálogo: blocos novos e anotações', () => {
  const FM = N.FERRAMENTAS_MCP as { name: string; annotations: Linha; outputSchema?: Linha; inputSchema: Linha }[];
  const f = (n: string) => FM.find(x => x.name === n)!;
  test('os blocos de paridade estão no conector', () => {
    for (const n of ['ver_detalhe', 'ver_projetos', 'mudar_projeto', 'adiar_tarefa', 'tempo_da_tarefa', 'fechar_o_dia', 'aprovar_tarefa', 'ver_moradores', 'mudar_receita', 'ver_capacidades'])
      expect(N.NOMES_MCP.has(n)).toBe(true);
  });
  test('leitura é idempotente e não destrutiva; anotar não é destrutivo; apagar é', () => {
    expect(f('ver_detalhe').annotations).toMatchObject({ readOnlyHint: true, destructiveHint: false, idempotentHint: true });
    expect(f('criar_tarefa').annotations.destructiveHint).toBe(false);
    expect(f('apagar_tarefa').annotations.destructiveHint).toBe(true);
    expect(f('mudar_receita').annotations.destructiveHint).toBe(true);
  });
  test('a saída fixa das mudanças não se repete em cada bloco (economia de tokens): vai no structuredContent', () => {
    for (const x of FM) if (x.annotations.readOnlyHint === false) expect(x.outputSchema).not.toBe(N.SAIDA_DA_MUDANCA);
    // a lista inteira (126 blocos) fica perto de 36 mil tokens; a main tinha 113 blocos e ~30 mil. Os conjuntos leve e essencial custam bem menos
    expect(Math.round(JSON.stringify(FM).length / 4)).toBeLessThan(37000);
  });
  test('conjunto cozinha e leve', () => {
    const coz = N.ferramentasDoConjunto('cozinha').map((x: { name: string }) => x.name);
    expect(coz).toEqual(expect.arrayContaining(['ver_receita', 'mudar_receita', 'salvar_receita', 'ver_capacidades', 'ver_detalhe']));
    expect(coz).not.toContain('pagar_conta');
    const leve = N.ferramentasDoConjunto('leve').map((x: { name: string }) => x.name);
    expect(leve.length).toBeLessThan(15);
    expect(leve).toContain('ver_capacidades');
  });
  test('salvar_receita e ver_receitas ganham os detalhes e os filtros', () => {
    expect((f('salvar_receita').inputSchema.properties as Linha).categorias).toBeDefined();
    expect((f('ver_receitas').inputSchema.properties as Linha).favoritas).toBeDefined();
  });
});

/* hábitos e dívidas saíram do Homya (Gus 22/12/2026, DEC-M-228: no Homya tudo é da casa; o pessoal vai para o Nivo): o conector recusa */
describe('o que é só da pessoa fica fora do conector', () => {
  test('anotar_habito, ver_dividas e mudar_bolso respondem que foi para o Nivo, sem tocar no banco', async () => {
    for (const nome of ['anotar_habito', 'ver_dividas', 'mudar_bolso', 'criar_habito']) {
      const b = bancoFalso(base({ goals: [] }));
      const r = await N.executar(ctx(b), nome, { habito_id: G(1) });
      expect(r.isError).toBe(true);
      expect(JSON.stringify(r.content)).toContain('Nivo');
      expect(N.NOMES_MCP.has(nome)).toBe(false);
    }
  });
});

describe('projetos', () => {
  test('lerProjeto igual ao do app (guarda o id da etapa de mesmo texto)', () => {
    const antes = [{ id: 'aaaa1111', t: 'Comprar tinta' }];
    const app = lerProjetoApp('Pintar', ['Comprar tinta', 'Pintar a sala'], antes, () => 'bbbb2222-x');
    const mcp = M.lerProjeto('Pintar', ['Comprar tinta', 'Pintar a sala'], antes, () => 'bbbb2222-x');
    expect(mcp.steps[0]).toEqual(app.steps![0]);
    expect(mcp.steps).toHaveLength(2);
  });
  test('criar, marcar etapa, prazo e quem faz; ver mostra feita por quem', async () => {
    const b = bancoFalso(base({ goals: [], goal_entries: [] }));
    const c = ctx(b);
    const r = await N.executar(c, 'mudar_projeto', { acao: 'criar', titulo: 'Reforma', etapas: ['Orçamento', 'Comprar piso', 'Instalar'] });
    expect(r.isError).toBe(false);
    const id = b.tabelas.goals[0].id as string;
    await N.executar(c, 'mudar_projeto', { acao: 'etapa_feita', projeto_id: id, etapa: 'orçamento' });
    await N.executar(c, 'mudar_projeto', { acao: 'etapa', projeto_id: id, etapa: 'piso', prazo: '2026-12-20', quem_faz: 'Ana' });
    const v = await N.executar(c, 'ver_projetos', {});
    const p = (v.structuredContent as { projetos: Linha[] }).projetos[0] as { feitas: number; etapas: Linha[] };
    expect(p.feitas).toBe(1);
    expect(p.etapas[0]).toMatchObject({ feita: true, quem_fez: 'você' });
    expect(p.etapas[1]).toMatchObject({ prazo: '2026-12-20', quem_faz: 'Ana' });
    expect(JSON.stringify(v.structuredContent)).not.toContain(ANA);
  });
  test('etapa marcada por outra pessoa não se desmarca; projeto com etapa feita não se apaga', async () => {
    const steps = [{ id: 'e1', t: 'A' }, { id: 'e2', t: 'B' }];
    const b = bancoFalso(base({ goals: [meta(G(1), 'steps', { title: 'P', steps })], goal_entries: [{ id: G(9), goal_id: G(1), household_id: CASA, user_id: ANA, amount: 1, note: 'e1', on_day: HOJE }] }));
    expect((await N.executar(ctx(b), 'mudar_projeto', { acao: 'etapa_reabrir', projeto_id: G(1), etapa: 'e1' })).isError).toBe(true);
    expect((await N.executar(ctx(b), 'mudar_projeto', { acao: 'apagar', projeto_id: G(1), confirmado: true })).isError).toBe(true);
    expect(b.tabelas.goals).toHaveLength(1);
  });
});

describe('tarefas: adiar, tempo, fechar o dia e aprovar', () => {
  test('adiar pelo postpone_task e o Desfazer volta o dia', async () => {
    const b = bancoFalso(base({ tasks: [{ id: G(1), household_id: CASA, title: 'Lixo', due_date: HOJE, status: 'open', recurrence_days: null }] }), {
      postpone_task: () => ({ data: '2026-12-15', error: null }),
    });
    const c = ctx(b);
    const r = await N.executar(c, 'adiar_tarefa', { tarefa_id: G(1) });
    expect(textoDe(r)).toContain('15/12');
    b.tabelas.tasks[0].due_date = '2026-12-15';
    await N.executar(c, 'desfazer', { confirmado: true });
    expect(b.tabelas.tasks[0].due_date).toBe(HOJE);
    expect((await N.executar(c, 'adiar_tarefa', { tarefa_id: G(1), pular: true })).isError).toBe(true);
  });
  test('tempo: na última conclusão da pessoa', async () => {
    let args: Linha = {};
    const b = bancoFalso(base({ completions: [{ id: G(7), task_id: G(1), household_id: CASA, user_id: EU, title: 'Louça', completed_at: '2026-12-14T10:00:00Z' }] }), {
      set_completion_minutes: a => ((args = a), { data: null, error: null }),
    });
    expect((await N.executar(ctx(b), 'tempo_da_tarefa', { tarefa_id: G(1), minutos: 25 })).isError).toBe(false);
    expect(args).toEqual({ p_completion_id: G(7), p_minutes: 25 });
  });
  test('fechar o dia passa para amanhã só o que é seu ou de ninguém', async () => {
    const adiadas: unknown[] = [];
    const b = bancoFalso(base({
      tasks: [
        { id: G(1), household_id: CASA, title: 'Minha', due_date: HOJE, status: 'open', assigned_to: EU },
        { id: G(2), household_id: CASA, title: 'Da Ana', due_date: HOJE, status: 'open', assigned_to: ANA },
        { id: G(3), household_id: CASA, title: 'De ninguém', due_date: '2026-12-13', status: 'open', assigned_to: null },
      ], completions: [],
    }), { postpone_task: a => (adiadas.push(a.p_task_id), { data: '2026-12-15', error: null }), close_day: () => ({ data: null, error: null }) });
    expect((await N.executar(ctx(b), 'fechar_o_dia', {})).isError).toBe(true); // sem confirmar
    const r = await N.executar(ctx(b), 'fechar_o_dia', { confirmado: true });
    expect(textoDe(r)).toContain('2 tarefas');
    expect(adiadas).toEqual([G(1), G(3)]);
  });
  test('aprovar: lista e aprova; moradores sem e-mail nem id', async () => {
    const b = bancoFalso(base({ completions: [{ id: G(7), household_id: CASA, user_id: ANA, title: 'Arrumar quarto', held: 10, completed_at: '2026-12-14T10:00:00Z' }] }), {
      approve_completion: () => ({ data: { title: 'Arrumar quarto' }, error: null }),
    });
    const l = await N.executar(ctx(b), 'aprovar_tarefa', {});
    expect(textoDe(l)).toContain('Arrumar quarto, por Ana');
    expect((await N.executar(ctx(b), 'aprovar_tarefa', { conclusao_id: G(7), confirmado: true })).isError).toBe(false);
    const m = await N.executar(ctx(b), 'ver_moradores', {});
    expect(JSON.stringify(m)).not.toMatch(/[0-9a-f]{8}-[0-9a-f]{4}-/);
  });
});

describe('ver_detalhe', () => {
  test('a tarefa inteira com o histórico, sem id de pessoa (nem de quem saiu) e sem a casa', async () => {
    const b = bancoFalso(base({
      tasks: [{ id: G(1), household_id: CASA, title: 'Regar', created_by: EU, assigned_to: SAIU, private: false, subtasks: [{ id: 'p1', t: 'Pegar o regador', done: false }] }],
      completions: [{ task_id: G(1), user_id: ANA, completed_at: '2026-12-10T10:00:00Z', minutes: 5 }],
    }));
    const r = await N.executar(ctx(b), 'ver_detalhe', { tarefa_id: 'regar' });
    const s = r.structuredContent as { campos: Linha; historico: Linha[] };
    expect(s.campos.assigned_to).toBe('alguém que saiu da casa');
    expect(s.campos.created_by).toBe('você');
    expect(s.campos.household_id).toBeUndefined();
    expect(s.historico[0].user_id).toBe('Ana');
    expect(JSON.stringify(r)).not.toContain(ANA);
    expect(JSON.stringify(r)).not.toContain(SAIU);
  });
  test('o só meu de outra pessoa não aparece; um id só', async () => {
    const b = bancoFalso(base({ notes: [{ id: G(1), household_id: CASA, body: 'segredo', created_by: ANA, private: true }] }));
    expect((await N.executar(ctx(b), 'ver_detalhe', { anotacao_id: G(1) })).isError).toBe(true);
    expect((await N.executar(ctx(b), 'ver_detalhe', { anotacao_id: G(1), tarefa_id: G(2) })).isError).toBe(true);
  });
});

describe('Desfazer pelo conector: só as tabelas da lista', () => {
  test('restaurar_linhas recusa tabela fora da lista e não é bloco da IA', async () => {
    const b = bancoFalso(base({ bills: [{ id: G(1), household_id: CASA }] }));
    const r = await M.restaurarLinhas(ctx(b), { passos: [{ op: 'del', t: 'bills', id: G(1) }] });
    expect(r.isError).toBe(true);
    expect(b.tabelas.bills).toHaveLength(1);
    expect(N.NOMES_MCP.has('restaurar_linhas')).toBe(false);
    expect((await N.executar(ctx(b), 'restaurar_linhas', { passos: [] })).isError).toBe(true);
  });
  test('erro com código fixo', async () => {
    const r = await N.executar(ctx(bancoFalso(base({ tasks: [] }))), 'apagar_tarefa', { tarefa_id: G(1), confirmado: true });
    expect(r.structuredContent).toMatchObject({ ok: false, codigo: 'nao_achei' });
  });
});

describe('receita completa', () => {
  const gera = (() => { let i = 0; return () => `id${String(++i).padStart(6, '0')}-x`; });
  test('infoCasada do conector igual à do app (o id fica na linha de mesmo texto)', () => {
    const r = { items: ['200 g de farinha', '2 ovos'], steps: '1. Misture\n2. Asse por 30 min', info: { cat: ['bolo'], ing: [{ id: 'ovo00001', l: '2 ovos', nota: 'em temperatura ambiente' }], pas: [{ id: 'pas00001', t: 'Asse por 30 min', temp: '180 °C' }] } };
    expect(RC.infoCasada(r, gera())).toEqual(infoApp(r, gera()));
    const i = RC.infoCasada(r, gera());
    expect(i.ing[1]).toEqual({ id: 'ovo00001', l: '2 ovos', nota: 'em temperatura ambiente' });
    expect(i.pas[1]).toMatchObject({ id: 'pas00001', temp: '180 °C' });
    expect(RC.comFavorita({ fav: [ANA] }, EU, true)).toEqual(favApp({ fav: [ANA] }, EU, true));
  });
  const receita = (mais: Linha = {}) => ({ id: G(1), household_id: CASA, title: 'Bolo', items: ['200 g de farinha', '2 ovos', '1 xícara de leite'], servings: 4, minutes: 50, kcal: 300, steps: 'Misture tudo\nAsse por 30 min', private: false, created_by: EU, info: {}, ...mais });
  test('ingrediente um a um: pôr, mover, mudar com nota e tirar; o Desfazer volta tudo', async () => {
    const b = bancoFalso(base({ recipes: [receita()] }));
    const c = ctx(b);
    await N.executar(c, 'mudar_receita', { receita_id: G(1), acao: 'ingrediente', op: 'add', linha: '1 colher de fermento', posicao: 2 });
    expect(b.tabelas.recipes[0].items).toEqual(['200 g de farinha', '1 colher de fermento', '2 ovos', '1 xícara de leite']);
    await N.executar(c, 'mudar_receita', { receita_id: G(1), acao: 'ingrediente', op: 'mover', ingrediente: 'leite', posicao: 1 });
    expect((b.tabelas.recipes[0].items as string[])[0]).toBe('1 xícara de leite');
    await N.executar(c, 'mudar_receita', { receita_id: G(1), acao: 'ingrediente', op: 'mudar', ingrediente: 'ovos', linha: '3 ovos', nota: 'grandes' });
    const ing = ((b.tabelas.recipes[0].info as Linha).ing as Linha[]);
    expect(ing.find(x => x.l === '3 ovos')).toMatchObject({ nota: 'grandes' });
    const idOvo = ing.find(x => x.l === '3 ovos')!.id;
    await N.executar(c, 'mudar_receita', { receita_id: G(1), acao: 'ingrediente', op: 'tirar', ingrediente: idOvo });
    expect(b.tabelas.recipes[0].items).not.toContain('3 ovos');
    await N.executar(c, 'desfazer', { confirmado: true });
    expect(b.tabelas.recipes[0].items).toContain('3 ovos');
  });
  test('passo com tempo, fogo e temperatura; pelo número', async () => {
    const b = bancoFalso(base({ recipes: [receita()] }));
    const r = await N.executar(ctx(b), 'mudar_receita', { receita_id: G(1), acao: 'passo', op: 'mudar', passo: '2', minutos: 35, temperatura: '180 °C', fogo: 'medio', ponto: 'palito sai limpo' });
    expect(r.isError).toBe(false);
    const p = ((b.tabelas.recipes[0].info as Linha).pas as Linha[])[1];
    expect(p).toMatchObject({ t: 'Asse por 30 min', min: 35, temp: '180 °C', fogo: 'medio', ponto: 'palito sai limpo' });
    expect(RC.detalheDoPasso(p)).toBe('35 min · fogo médio · 180 °C');
  });
  test('detalhes conferidos (link só https), favorita só a sua, escalar e duplicar', async () => {
    const b = bancoFalso(base({ recipes: [receita({ info: { fav: [ANA] } })] }));
    const c = ctx(b);
    expect((await N.executar(c, 'mudar_receita', { receita_id: G(1), acao: 'detalhes', links: ['http://x.com'] })).isError).toBe(true);
    await N.executar(c, 'mudar_receita', { receita_id: G(1), acao: 'detalhes', categorias: ['Bolo', 'Doce'], dificuldade: 'facil', molho: false, links: ['https://youtu.be/x'] });
    await N.executar(c, 'mudar_receita', { receita_id: G(1), acao: 'favorita', sim: true });
    const i = b.tabelas.recipes[0].info as Linha;
    expect(i).toMatchObject({ cat: ['bolo', 'doce'], dif: 1, links: ['https://youtu.be/x'], fav: [ANA, EU] });
    await N.executar(c, 'mudar_receita', { receita_id: G(1), acao: 'escalar', porcoes: 8 });
    expect(b.tabelas.recipes[0]).toMatchObject({ servings: 8 });
    expect((b.tabelas.recipes[0].items as string[])[0]).toBe('400 g de farinha');
    await N.executar(c, 'mudar_receita', { receita_id: G(1), acao: 'duplicar' });
    expect(b.tabelas.recipes).toHaveLength(2);
    expect((b.tabelas.recipes[1].info as Linha).fav).toEqual([]);
  });
  test('ver_receitas filtra (categoria, favoritas, molhos, tempo) e ver_receita traz os ids e o detalhe', async () => {
    const b = bancoFalso(base({ recipes: [
      receita({ info: { cat: ['bolo'], fav: [EU] } }),
      receita({ id: G(2), title: 'Molho branco', items: ['1 L de leite'], minutes: 15, info: { molho: true } }),
    ], meals: [] }));
    const nomes = async (a: Linha) => ((await N.executar(ctx(b), 'ver_receitas', a)).structuredContent as { receitas: { nome: string }[] }).receitas.map(x => x.nome);
    expect(await nomes({ categoria: 'bolo' })).toEqual(['Bolo']);
    expect(await nomes({ favoritas: true })).toEqual(['Bolo']);
    expect(await nomes({ molhos: true })).toEqual(['Molho branco']);
    expect(await nomes({ ate_minutos: 20 })).toEqual(['Molho branco']);
    await N.executar(ctx(b), 'mudar_receita', { receita_id: G(1), acao: 'ingrediente', op: 'add', linha: '1 porção de molho branco', molho_id: 'molho branco' });
    const v = await N.executar(ctx(b), 'ver_receita', { receita_id: G(1) });
    const s = v.structuredContent as { receita: { favorita: boolean; ingredientes_com_id: Linha[]; passos_com_id: Linha[] } };
    expect(s.receita.favorita).toBe(true);
    expect(s.receita.ingredientes_com_id.at(-1)).toMatchObject({ molho: { receita_id: G(2), nome: 'Molho branco' } });
    expect(s.receita.passos_com_id).toHaveLength(2);
    expect(JSON.stringify(v)).not.toContain(EU);
  });
  test('só de outra pessoa não se muda', async () => {
    const b = bancoFalso(base({ recipes: [receita({ private: true, created_by: ANA })] }));
    expect((await N.executar(ctx(b), 'mudar_receita', { receita_id: G(1), acao: 'favorita' })).isError).toBe(true);
  });
  test('detalhesComoArgs devolve o que lerDetalhes lê (o Desfazer de apagar recria com eles)', () => {
    const i = { cat: ['massa'], dif: 2, prep: 10, dicas: 'sal no fim', links: ['https://a.b'], molho: true, mac: { p: 20 } };
    expect(R.lerDetalhes(R.detalhesComoArgs(i), {})).toEqual(i);
  });
});

describe('Mya: blocos sob demanda (tool search)', () => {
  test('só os do dia a dia à vista; o resto com defer_loading', () => {
    const fs = CH.ferramentasDaIa(true) as { name: string; defer_loading?: boolean }[];
    const vista = fs.filter(f => !f.defer_loading).map(f => f.name);
    expect(vista.length).toBeGreaterThan(5);
    expect(vista.length).toBeLessThanOrEqual(CH.SEMPRE_A_VISTA.size);
    expect(fs.find(f => f.name === 'salvar_receita')?.defer_loading).toBe(true);
    expect(CH.ferramentasDaIa().every((f: { defer_loading?: boolean }) => !f.defer_loading)).toBe(true);
  });
  test('a conversa manda a busca de blocos primeiro e corta a maior parte dos esquemas', async () => {
    let tools: Linha[] = [];
    const ia = async (p: { tools: unknown[] }) => ((tools = p.tools as Linha[]), { content: [{ type: 'text', text: 'oi' }], stop_reason: 'end_turn', usage: { input_tokens: 1, output_tokens: 1 } });
    await CH.conversar({ ia, executar: async () => ({ text: '', isError: false }), mensagens: [{ papel: 'pessoa', texto: 'oi' }], contexto: 'c' });
    expect(tools[0]).toEqual({ type: 'tool_search_tool_bm25_20251119', name: 'tool_search_tool_bm25' });
    const tam = (xs: Linha[]) => JSON.stringify(xs).length;
    const vistos = tools.filter(t => !t.defer_loading), todos = tools;
    // o que entra no contexto de cara: menos de 1/3 dos esquemas
    expect(tam(vistos)).toBeLessThan(tam(todos) / 3);
  });
});

describe('achados da revisão do PR #511', () => {
  const rec = (mais: Linha = {}) => ({ id: G(1), household_id: CASA, title: 'Bolo', items: ['200 g de farinha', '2 ovos'], servings: 4, minutes: 50, kcal: 300, steps: 'Misture tudo\nAsse por 30 min', private: false, created_by: EU, info: {}, ...mais });
  test('o id que ver_receita mostra numa receita antiga é o que mudar_receita acha', async () => {
    const b = bancoFalso(base({ recipes: [rec()], meals: [], shopping_items: [] }));
    const v = await N.executar(ctx(b), 'ver_receita', { receita_id: G(1) });
    const s = v.structuredContent as { receita: { ingredientes_com_id: Linha[]; passos_com_id: Linha[] } };
    const ovo = s.receita.ingredientes_com_id.find(x => String(x.linha ?? x.l ?? x.texto).includes('ovos'))!;
    const r = await N.executar(ctx(b), 'mudar_receita', { receita_id: G(1), acao: 'ingrediente', op: 'mudar', ingrediente: ovo.id, linha: '3 ovos' });
    expect(r.isError).toBe(false);
    const passo = s.receita.passos_com_id[1]!;
    const p = await N.executar(ctx(b), 'mudar_receita', { receita_id: G(1), acao: 'passo', op: 'mudar', passo: passo.id, temperatura: '180 °C' });
    expect(p.isError).toBe(false);
  });
  test('desfazer o apagar da receita volta o info inteiro (ingredientes, passos e favoritas)', async () => {
    const info = { ing: [{ id: 'a1', l: '200 g de farinha', nota: 'peneirada' }, { id: 'a2', l: '2 ovos' }], pas: [{ id: 'p1', t: 'Misture tudo' }, { id: 'p2', t: 'Asse por 30 min', temp: '180 °C' }], fav: [ANA] };
    const b = bancoFalso(base({ recipes: [rec({ info })], meals: [] }));
    const c = ctx(b);
    // o index.ts liga o caminho de volta dos blocos antigos; aqui, o da receita (o mesmo que ele usa)
    N.usarDesfazer((cc: unknown, nome: string, a: Linha) => (nome === 'apagar_receita' ? R.voltaDaReceita(cc, nome, a) : null));
    await N.executar(c, 'apagar_receita', { receita_id: G(1), confirmado: true });
    expect(b.tabelas.recipes).toHaveLength(0);
    await N.executar(c, 'desfazer', { confirmado: true });
    expect(b.tabelas.recipes[0]).toMatchObject({ id: G(1), title: 'Bolo', info });
    N.usarDesfazer(null);
  });
  test('etapa ligada a uma tarefa fica feita quando a tarefa é concluída depois da ligação (como no app)', async () => {
    const steps = [{ id: 'e1', t: 'Pintar', link: { k: 'task', title: 'Pintar a sala', at: '2026-12-10T00:00:00Z' } }, { id: 'e2', t: 'Limpar' }];
    const b = bancoFalso(base({ goals: [meta(G(1), 'steps', { title: 'Reforma', steps })], goal_entries: [], completions: [{ id: G(5), household_id: CASA, title: 'pintar a  Sala', user_id: ANA, completed_at: '2026-12-12T15:00:00Z' }] }));
    const v = await N.executar(ctx(b), 'ver_projetos', {});
    const p = (v.structuredContent as { projetos: { feitas: number; etapas: Linha[] }[] }).projetos[0]!;
    expect(p.feitas).toBe(1);
    expect(p.etapas[0]).toMatchObject({ feita: true, quem_fez: 'Ana', dia: '2026-12-12', pela_tarefa: true });
  });
  test('desfazer o fechar o dia volta todas as tarefas adiadas, mesmo com mais de 10', async () => {
    const tasks = Array.from({ length: 11 }, (_, i) => ({ id: G(i + 1), household_id: CASA, title: `T${i}`, due_date: HOJE, status: 'open', assigned_to: EU }));
    const b = bancoFalso(base({ tasks, completions: [] }), {
      postpone_task: a => { const t = b.tabelas.tasks.find(x => x.id === a.p_task_id)!; t.due_date = '2026-12-15'; return { data: '2026-12-15', error: null }; },
      close_day: () => ({ data: null, error: null }),
    });
    const c = ctx(b);
    await N.executar(c, 'fechar_o_dia', { confirmado: true });
    expect(b.tabelas.tasks.every(t => t.due_date === '2026-12-15')).toBe(true);
    await N.executar(c, 'desfazer', { confirmado: true });
    expect(b.tabelas.tasks.filter(t => t.due_date !== HOJE)).toHaveLength(0);
  });
});
