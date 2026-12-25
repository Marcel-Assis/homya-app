/* Começar sem preguiça (Gus 25/12/2026, prints em project-files/comecar-sem-preguica, aprovados 04:48Z): cada área se monta na primeira
   vez que a pessoa abre, com um pacote pronto que ela só ajusta (e pode pular), e quem volta depois de um tempo põe cada área em dia
   numa folha só. Os valores do pacote são só um ponto de partida: a pessoa troca qualquer um e põe qualquer conta ou tarefa a mais.
   Sem tela e sem rede (testado em __tests__/comecar.test.ts); quem grava são as folhas, pelas funções de sempre. */
import type { TudoDaCasa as Dados } from '../dados';
import { dobrar } from './anotar';
import { colunasDaTarefaPronta, TAREFAS_PRONTAS, TODO_DIA, type TarefaPronta } from './boasvindas';
import { contaNoMes, deixada, vencimento } from './hoje';
import { lerReais } from './montarMes';
import { colunasDe, formDe, regraDe } from './tarefas';
import { deYmd, diasEntre, mesChave, nomeMes, somarDias, somarMeses } from '@/lib/datas';

export type Area = 'casa' | 'compras' | 'financas';
/* as chaves de "já vi a folha de montar" (perfil.guias, até 20 letras minúsculas) */
export const CHAVE_MONTAR: Record<Area, string> = { casa: 'mtcasa', compras: 'mtcompras', financas: 'mtfinancas' };
export const NOME_DA_AREA: Record<Area, string> = { casa: 'Casa', compras: 'Compras', financas: 'Finanças' };

/* ---------- Finanças: as contas do pacote ----------
   [nome, valor de costume, dia, varia todo mês, já vem marcada]. Os valores são de uma casa comum e a pessoa troca com um toque */
export type ContaPronta = { titulo: string; valor: string; dia: string; varia: boolean; marcada: boolean };
export const CONTAS_DO_PACOTE: ContaPronta[] = [
  { titulo: 'Aluguel', valor: '1800', dia: '5', varia: false, marcada: true },
  { titulo: 'Luz', valor: '180', dia: '10', varia: true, marcada: true },
  { titulo: 'Água', valor: '90', dia: '15', varia: true, marcada: true },
  { titulo: 'Internet', valor: '120', dia: '20', varia: false, marcada: true },
  { titulo: 'Condomínio', valor: '450', dia: '10', varia: false, marcada: false },
];
/* as fichas "Mais contas comuns": tocar põe a conta na lista, já marcada */
export const MAIS_CONTAS: ContaPronta[] = [
  { titulo: 'Gás', valor: '120', dia: '10', varia: true, marcada: true },
  { titulo: 'Celular', valor: '60', dia: '15', varia: false, marcada: true },
  { titulo: 'Plano de saúde', valor: '400', dia: '10', varia: false, marcada: true },
  { titulo: 'Streaming', valor: '45', dia: '15', varia: false, marcada: true },
  { titulo: 'Escola', valor: '900', dia: '8', varia: false, marcada: true },
  { titulo: 'Faxina', valor: '200', dia: '5', varia: false, marcada: true },
  { titulo: 'Cartão de crédito', valor: '', dia: '10', varia: true, marcada: true },
];
/* a conta escrita pela pessoa ("+ Outra conta"): começa sem valor, no dia 10 */
export const contaEscrita = (titulo: string): ContaPronta => ({ titulo: titulo.trim().slice(0, 60), valor: '', dia: '10', varia: false, marcada: true });
/* põe uma conta na lista sem repetir o nome; a que já está volta a ficar marcada */
export function comConta(lista: ContaPronta[], c: ContaPronta): ContaPronta[] {
  const i = lista.findIndex(x => dobrar(x.titulo) === dobrar(c.titulo));
  if (i < 0) return [...lista, c];
  return lista.map((x, j) => (j === i ? { ...x, marcada: true } : x));
}
/* a conta colada da planilha: a que já está no pacote fica com o valor, o dia e o "muda todo mês" da pessoa (achado do Codex no #543) */
export function comContaColada(lista: ContaPronta[], c: ContaPronta): ContaPronta[] {
  const i = lista.findIndex(x => dobrar(x.titulo) === dobrar(c.titulo));
  if (i < 0) return [...lista, c];
  return lista.map((x, j) => (j === i ? { ...x, valor: c.valor || x.valor, dia: c.dia, varia: c.varia, marcada: true } : x));
}
/* o total do mês das marcadas (a que varia entra pelo valor de costume; sem valor não entra) */
export function totalDasContas(lista: ContaPronta[]) {
  const t = lista.filter(c => c.marcada).reduce((s, c) => s + (lerReais(c.valor) || 0), 0);
  return Math.round(t * 100) / 100;
}
/* o que falta numa conta marcada: [campo, frase] ou null. A que varia pode ficar sem valor */
export function erroDaContaPronta(c: ContaPronta): ['valor' | 'dia', string] | null {
  if (!c.marcada) return null;
  const v = lerReais(c.valor);
  if (Number.isNaN(v)) return ['valor', 'Escreva só o número, como 120 ou 99,90.'];
  if (v == null && !c.varia) return ['valor', `Quanto vem de ${c.titulo}?`];
  const d = Number(c.dia);
  if (!Number.isInteger(d) || d < 1 || d > 31) return ['dia', 'O dia vai de 1 a 31.'];
  return null;
}

/* ---------- Casa: as tarefas do pacote ----------
   As mais comuns (as mesmas da entrada) e, com bicho em casa, o cuidado dele já marcado */
export type Bicho = 'nenhum' | 'cachorro' | 'gato';
export const BICHOS: [Bicho, string][] = [
  ['nenhum', 'Sem bicho'],
  ['cachorro', 'Cachorro'],
  ['gato', 'Gato'],
];
const DO_BICHO: Record<Exclude<Bicho, 'nenhum'>, TarefaPronta[]> = {
  cachorro: [{ id: 'passear', titulo: 'Passear com o cachorro', semana: TODO_DIA, hora: '', marcada: true }],
  gato: [{ id: 'caixa', titulo: 'Limpar a caixa do gato', semana: [1, 3, 5], hora: '', marcada: true }],
};
/* o pacote da Casa: sem a tarefa genérica do pet (o bicho escolhido traz a dele) */
export function tarefasDoPacote(bicho: Bicho): TarefaPronta[] {
  const base = TAREFAS_PRONTAS.filter(t => t.id !== 'pet' && (t.marcada || ['varrer', 'plantas'].includes(t.id)));
  return bicho === 'nenhum' ? base : [...base.slice(0, 4), ...DO_BICHO[bicho], ...base.slice(4)];
}
/* as fichas "Mais tarefas comuns" (as do pacote que ainda não estão na lista) */
export const MAIS_TAREFAS: TarefaPronta[] = [
  { id: 'pano', titulo: 'Passar pano', semana: [6], hora: '', marcada: true },
  { id: 'cama', titulo: 'Trocar a roupa de cama', semana: [0], hora: '', marcada: true },
  { id: 'geladeira', titulo: 'Limpar a geladeira', semana: [0], hora: '', marcada: true },
  { id: 'mercado', titulo: 'Fazer o mercado', semana: [6], hora: '', marcada: true },
  { id: 'filtro', titulo: 'Trocar a água do filtro', semana: [1], hora: '', marcada: true },
];
/* a tarefa escrita pela pessoa ("+ Outra tarefa"): toda semana no sábado, que ela troca tocando na linha */
export const tarefaEscrita = (titulo: string, n: number): TarefaPronta => ({ id: `escrita-${n}`, titulo: titulo.trim().slice(0, 80), semana: [6], hora: '', marcada: true });
export function comTarefa(lista: TarefaPronta[], t: TarefaPronta): TarefaPronta[] {
  const i = lista.findIndex(x => dobrar(x.titulo) === dobrar(t.titulo));
  if (i < 0) return [...lista, t];
  return lista.map((x, j) => (j === i ? { ...x, marcada: true } : x));
}
/* troca o bicho sem perder o que a pessoa já mexeu: sai a tarefa do bicho de antes e entra a do novo */
export function trocarBicho(lista: TarefaPronta[], de: Bicho, para: Bicho): TarefaPronta[] {
  const sai = de === 'nenhum' ? [] : DO_BICHO[de].map(t => t.id);
  const fica = lista.filter(t => !sai.includes(t.id));
  return para === 'nenhum' ? fica : [...fica.slice(0, 4), ...DO_BICHO[para], ...fica.slice(4)];
}

/* ---------- Compras: os itens e o mercado do mês ---------- */
export const ITENS_DO_PACOTE: [string, boolean][] = [
  ['Leite', true],
  ['Pão', true],
  ['Café', true],
  ['Arroz', false],
  ['Feijão', false],
  ['Ovos', false],
  ['Papel higiênico', false],
  ['Sabão', false],
];
export const MERCADO_DO_MES = [1000, 600, 1500];

/* ---------- a área está vazia? (a folha de montar só abre aí) ---------- */
export function areaVazia(a: Area, d: Pick<Dados, 'tarefas' | 'contas' | 'compras' | 'idas'>): boolean {
  if (a === 'casa') return !d.tarefas.length;
  if (a === 'financas') return !d.contas.length;
  return !d.compras.length && !d.idas.length;
}

/* ---------- quem volta: o que ficou velho em cada área ----------
   Contas: os meses de antes deste que venceram e não foram pagos nem deixados (até 12 meses, como o Hoje). Tarefas: as abertas que
   passaram do dia há 7 dias ou mais (a mãe das de dentro fica de fora). Compras: a lista com item esquecido há 30 dias ou mais. */
export const DIAS_PARADA = 7;
export const DIAS_LISTA_VELHA = 30;
export const DIAS_FORA = 14;
export type ContaQuePassou = { id: string; c: Dados['contas'][number]; meses: string[]; valor: number | null; varia: boolean };
export function contasQuePassaram(d: Pick<Dados, 'contas' | 'pagamentos' | 'membros'>, eu: string, hoje: string): ContaQuePassou[] {
  const agora = mesChave(deYmd(hoje));
  const meses = Array.from({ length: 12 }, (_, i) => somarMeses(agora, i - 12));
  const out: ContaQuePassou[] = [];
  for (const c of d.contas) {
    if (c.active === false) continue;
    if (c.private && c.created_by && c.created_by !== eu) continue;
    if (c.assigned_to && c.assigned_to !== eu && d.membros.some(m => m.user_id === c.assigned_to)) continue; // outra pessoa paga
    const criada = c.created_at ? String(c.created_at).slice(0, 10) : null;
    const devidos = meses.filter(k => {
      if (!contaNoMes(c, k, d.pagamentos)) return false;
      const pg = d.pagamentos.find(p => p.bill_id === c.id && String(p.month).slice(0, 10) === k);
      if ((pg && pg.paid !== false) || deixada(pg)) return false;
      const venc = vencimento(c, k);
      return !(criada && venc < criada); // venceu antes de existir no Homya
    });
    if (!devidos.length) continue;
    const valor = c.amount != null ? Math.round(Number(c.amount) * devidos.length * 100) / 100 : null;
    out.push({ id: c.id, c, meses: devidos, valor, varia: !!c.variable });
  }
  return out;
}
/* "novembro e dezembro", "outubro, novembro e dezembro" */
export function nomeDosMeses(ks: string[]) {
  const n = ks.map(k => nomeMes(k));
  return n.length < 2 ? (n[0] ?? '') : `${n.slice(0, -1).join(', ')} e ${n[n.length - 1]}`;
}
type TarefaV = Dados['tarefas'][number];
export function tarefasParadas(ts: TarefaV[], hoje: string, eu: string, membros: { user_id: string }[]): TarefaV[] {
  const limite = somarDias(hoje, -DIAS_PARADA);
  return ts.filter(
    t =>
      t.status === 'open' &&
      !!t.due_date &&
      t.due_date.slice(0, 10) <= limite &&
      !regraDe(t).b &&
      (!t.assigned_to || t.assigned_to === eu || !membros.some(m => m.user_id === t.assigned_to)),
  );
}
type ItemV = Dados['compras'][number];
export function listaVelha(itens: ItemV[], hoje: string): { velhos: ItemV[]; desde: string | null } {
  const abertos = itens.filter(i => !i.checked);
  const velhos = abertos.filter(i => i.created_at && diasEntre(String(i.created_at).slice(0, 10), hoje) >= DIAS_LISTA_VELHA);
  if (!velhos.length) return { velhos: [], desde: null };
  const desde = velhos.map(i => String(i.created_at).slice(0, 10)).sort()[0];
  return { velhos: abertos, desde };
}
export type CoisaVelha = { contas: ContaQuePassou[]; tarefas: TarefaV[]; compras: ItemV[]; desde: string | null };
export function coisaVelha(d: Pick<Dados, 'contas' | 'pagamentos' | 'membros' | 'tarefas' | 'compras'>, eu: string, hoje: string): CoisaVelha {
  const l = listaVelha(d.compras, hoje);
  return { contas: contasQuePassaram(d, eu, hoje), tarefas: tarefasParadas(d.tarefas, hoje, eu, d.membros), compras: l.velhos, desde: l.desde };
}
export const temVelha = (v: CoisaVelha) => !!(v.contas.length || v.tarefas.length || v.compras.length);
export const velhaDaArea = (v: CoisaVelha, a: Area) => (a === 'financas' ? v.contas.length > 0 : a === 'casa' ? v.tarefas.length > 0 : v.compras.length > 0);
/* a linha de cada área no cartão "Que bom te ver de volta" */
export function linhasDeVolta(v: CoisaVelha): [Area, string][] {
  const out: [Area, string][] = [];
  if (v.contas.length) out.push(['financas', v.contas.length === 1 ? '1 conta que passou' : `${v.contas.length} contas que passaram`]);
  if (v.tarefas.length) out.push(['casa', v.tarefas.length === 1 ? '1 tarefa parada' : `${v.tarefas.length} tarefas paradas`]);
  if (v.compras.length && v.desde) out.push(['compras', `lista de ${nomeMes(mesChave(deYmd(v.desde)))}`]);
  return out;
}

/* a tarefa parada que recomeça de hoje: a que repete vai para a próxima vez a partir de hoje (hoje mesmo, se cair hoje), sem
   contar atraso; a de uma vez vem para hoje */
export function dataAoRecomecar(t: Pick<TarefaV, 'due_date' | 'recurrence_days' | 'opts'>, hoje: string, proxima: (due: string, base: string, dias: number, o: ReturnType<typeof regraDe>) => string): string {
  if (!t.recurrence_days) return hoje;
  return proxima(t.due_date, somarDias(hoje, -1), t.recurrence_days, regraDe(t));
}

/* o pedido para a Mya de quem volta (Plus): a pessoa conta o que mudou e a Mya propõe num cartão só o que criar, mudar e tirar.
   Convite fica fora da Mya (DEC-M-202) e o revezamento só vale entre quem já mora na casa: o pedido diz isso (Gus 25/12, 05:10Z) */
export function pedidoDeVolta(texto: string, dias: number | null, v: CoisaVelha) {
  const fora = dias != null && dias >= DIAS_FORA ? `Fiquei ${dias} dias sem abrir o Homya. ` : '';
  const velha = linhasDeVolta(v)
    .map(([, t]) => t)
    .join(', ');
  return (
    `${fora}Quero pôr a casa em dia. O que mudou: ${texto.trim()}` +
    `${velha ? ` (O Homya achou: ${velha}.)` : ''} ` +
    'Olhe as contas, as tarefas e a lista e me proponha num cartão só tudo o que criar, mudar e tirar. Conta atrasada que eu disse que paguei fica paga no mês dela. Se eu falar de alguém novo morando comigo, não tente convidar: me diga para tocar em Chamar quem mora comigo, na Casa, e só reveze tarefas com quem já está na casa.'
  ).slice(0, 1900);
}

/* as colunas da tarefa do pacote: a que repete como na entrada (revezando entre quem mora junto); a que passa do limite do Grátis
   entra uma vez só, para hoje, como a Nova tarefa faz (nada se perde) */
export function colunasDoPacote(t: TarefaPronta, sozinho: boolean, hoje: string, eu: string, repete: boolean) {
  if (repete) return colunasDaTarefaPronta(t, 'revezar', sozinho, hoje, eu);
  return colunasDe({ ...formDe(null, hoje), titulo: t.titulo, hora: t.hora });
}

/* enquanto o cartão de volta está à vista, o que ficou velho sai da lista do Hoje e fica só no cartão (print 5-voltar-por-area):
   as contas dos meses de antes e as tarefas paradas. "Agora não" traz de volta */
type ItemDoHoje = { tipo: string; mes?: string; c?: { id: string }; t?: { id: string } };
export function semVelhas<T extends ItemDoHoje>(itens: T[], v: CoisaVelha, hoje: string): T[] {
  const agora = mesChave(deYmd(hoje));
  const contas = new Set(v.contas.map(c => c.id));
  const tarefas = new Set(v.tarefas.map(t => t.id));
  return itens.filter(i => {
    if (i.tipo === 'conta' && i.c && contas.has(i.c.id) && i.mes && i.mes < agora) return false;
    if (i.tipo === 'atrasadas' && contas.size) return false;
    if ((i.tipo === 'tarefa' || i.tipo === 'bloco') && i.t && tarefas.has(i.t.id)) return false;
    return true;
  });
}
