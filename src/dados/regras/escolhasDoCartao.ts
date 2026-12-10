/* As escolhas em pílulas dentro do cartão da IA (Gus 10/12/2026: "essa tela de parâmetros editáveis na IA ficou perfeito, pode aplicar
   em tudo o que for pertinente"; print em project-files/estrategia/prints-gpt-seda/8-ia-proposta.png). A IA propõe; a pessoa troca
   "quando", "quem faz", "quem paga" ou "quem vê" com um toque, sem abrir campo nenhum, e o Aplicar manda o que ficou. Num pacote de
   propostas do mesmo tipo, a pílula vale para todas de uma vez (a rotina inteira passa a "Toda semana"). Sem tela e sem rede: conferido
   em __tests__/escolhas-do-cartao.test.ts. Os nomes que vão nos args são os de quem mora na casa: o servidor confere cada um ao aplicar. */
type Args = Record<string, unknown>;
export type CasaDoCartao = { eu: string; outros: string[] };
export type Escolha = { chave: string; rotulo: string; opcoes: [string, string][]; valor: (a: Args) => string | null; aplicar: (a: Args, v: string) => Args };

const sem = (a: Args, ...ks: string[]) => {
  const r = { ...a };
  for (const k of ks) delete r[k];
  return r;
};
const nome = (v: unknown) => (typeof v === 'string' ? v.trim() : '');
const mesmo = (a: string, b: string) => a.localeCompare(b, 'pt-BR', { sensitivity: 'base' }) === 0;
const repete = (a: Args) => typeof a.repetir_a_cada_dias === 'number' && a.repetir_a_cada_dias > 0;

/* o ritmo da tarefa: os de costume e, se a IA mandou outro (a cada 3 dias), ele também, no começo */
const RITMOS: [number, string][] = [
  [1, 'Todo dia'],
  [2, 'A cada 2 dias'],
  [7, 'Toda semana'],
  [15, 'A cada 15 dias'],
  [30, 'Todo mês'],
];
const rotuloDoRitmo = (n: number) => RITMOS.find(([d]) => d === n)?.[1] ?? `A cada ${n} dias`;

function quando(propostas: Args[]): Escolha {
  const daIA = [...new Set(propostas.map(a => (repete(a) ? Number(a.repetir_a_cada_dias) : 0)).filter(n => n && !RITMOS.some(([d]) => d === n)))];
  return {
    chave: 'quando',
    rotulo: 'Quando',
    opcoes: [...daIA.map(n => [String(n), rotuloDoRitmo(n)] as [string, string]), ...RITMOS.map(([d, r]) => [String(d), r] as [string, string]), ['uma', 'Só uma vez']],
    valor: a => (repete(a) ? String(a.repetir_a_cada_dias) : 'uma'),
    /* sem repetir não dá para revezar: a tarefa fica da casa, sem dono */
    aplicar: (a, v) => (v === 'uma' ? (Array.isArray(a.revezar) && a.revezar.length ? { ...sem(a, 'repetir_a_cada_dias', 'revezar'), so_minha: false } : sem(a, 'repetir_a_cada_dias')) : { ...a, repetir_a_cada_dias: Number(v) }),
  };
}

/* quem faz a tarefa: revezar entre todos, eu, cada morador, qualquer um (da casa, sem dono) ou só minha (só eu vejo) */
function quemFaz(casa: CasaDoCartao, propostas: Args[]): Escolha {
  const todas = propostas.every(repete);
  return {
    chave: 'quem',
    rotulo: 'Quem faz',
    opcoes: [
      ...(todas ? [['revezar', 'Revezar'] as [string, string]] : []),
      ['eu', 'Eu'],
      ...casa.outros.map(n => [`n:${n}`, n] as [string, string]),
      ['ninguem', 'Qualquer um'],
      ['so', 'Só minha'],
    ],
    valor: a => {
      if (Array.isArray(a.revezar) && a.revezar.length >= 2) return 'revezar';
      const q = nome(a.quem_faz);
      if (q) return mesmo(q, 'eu') || mesmo(q, casa.eu) ? 'eu' : `n:${casa.outros.find(n => mesmo(n, q)) ?? q}`;
      return a.so_minha === false ? 'ninguem' : 'so';
    },
    aplicar: (a, v) => {
      const b = sem(a, 'quem_faz', 'revezar');
      if (v === 'revezar') return repete(a) ? { ...b, so_minha: false, revezar: [casa.eu, ...casa.outros].slice(0, 6) } : a;
      if (v === 'eu') return { ...b, so_minha: false, quem_faz: 'eu' };
      if (v.startsWith('n:')) return { ...b, so_minha: false, quem_faz: v.slice(2) };
      return { ...b, so_minha: v !== 'ninguem' };
    },
  };
}

/* quem paga a conta: só minha, da casa (sem quem paga) ou o nome de quem paga */
function quemPaga(casa: CasaDoCartao): Escolha {
  return {
    chave: 'paga',
    rotulo: 'Quem paga',
    opcoes: [['so', 'Só minha'], ['casa', 'A casa'], ['eu', 'Eu pago'], ...casa.outros.map(n => [`n:${n}`, n] as [string, string])],
    valor: a => {
      if (a.so_minha !== false) return 'so';
      const q = nome(a.quem_paga);
      if (!q) return 'casa';
      return mesmo(q, 'eu') || mesmo(q, casa.eu) ? 'eu' : `n:${casa.outros.find(n => mesmo(n, q)) ?? q}`;
    },
    aplicar: (a, v) => {
      const b = sem(a, 'quem_paga');
      if (v === 'so') return { ...b, so_minha: true };
      if (v === 'casa') return { ...b, so_minha: false };
      return { ...b, so_minha: false, quem_paga: v === 'eu' ? 'eu' : v.slice(2) };
    },
  };
}

const repeteConta: Escolha = {
  chave: 'repete',
  rotulo: 'Repete',
  opcoes: [['mes', 'Todo mês'], ['uma', 'Só uma vez']],
  valor: a => (a.repete === 'uma_vez' ? 'uma' : 'mes'),
  aplicar: (a, v) => ({ ...a, repete: v === 'uma' ? 'uma_vez' : 'todo_mes' }),
};

/* de quem é: o gasto (da_casa) e a meta, o compromisso (so_minha) */
const deQuem = (chave: 'da_casa' | 'so_minha', rotulo: string, minha: string, daCasa: string): Escolha => ({
  chave,
  rotulo,
  opcoes: [['minha', minha], ['casa', daCasa]],
  valor: a => (chave === 'da_casa' ? (a.da_casa ? 'casa' : 'minha') : a.so_minha === false ? 'casa' : 'minha'),
  aplicar: (a, v) => (chave === 'da_casa' ? { ...a, da_casa: v === 'casa' } : { ...a, so_minha: v !== 'casa' }),
});

/** As escolhas que um tipo de proposta mostra. Sem ninguém mais na casa, só o "quando" e o "repete" (o resto não muda nada). */
export function escolhasDe(bloco: string, casa: CasaDoCartao, propostas: Args[]): Escolha[] {
  const comCasa = casa.outros.length > 0;
  switch (bloco) {
    case 'criar_tarefa':
      return [quando(propostas), ...(comCasa ? [quemFaz(casa, propostas)] : [])];
    case 'criar_conta':
      return [repeteConta, ...(comCasa ? [quemPaga(casa)] : [])];
    case 'anotar_gasto':
      return comCasa ? [deQuem('da_casa', 'De quem', 'Meu', 'Da casa')] : [];
    case 'criar_compromisso':
      return comCasa ? [deQuem('so_minha', 'Quem vê', 'Só eu', 'A casa')] : [];
    case 'criar_meta':
      return comCasa ? [deQuem('so_minha', 'De quem', 'Só minha', 'Da casa')] : [];
    default:
      return [];
  }
}

/** O valor que aparece marcado: o de todas as propostas, se for o mesmo; senão nenhum (a pessoa escolhe e vale para todas). */
export function valorComum(e: Escolha, propostas: Args[]): string | null {
  const vs = [...new Set(propostas.map(e.valor))];
  return vs.length === 1 ? vs[0] : null;
}

/* ---- os minutos da tarefa (a IA estima; o cartão mostra cada um e o total) ---- */
export const minutosDe = (a: Args) => (typeof a.minutos === 'number' && a.minutos > 0 && a.minutos <= 240 ? Math.round(a.minutos) : null);

/** "5 tarefas · ~55 min por vez" e, revezando, "~28 min cada" (o tempo de cada um, dividido por quem reveza). */
export function totalDoPacote(propostas: Args[]): { texto: string; cada: string | null } | null {
  if (!propostas.length) return null;
  const tarefas = propostas.length;
  const ms = propostas.map(minutosDe);
  const soma = ms.reduce<number>((s, m) => s + (m ?? 0), 0);
  const quantas = `${tarefas} tarefa${tarefas === 1 ? '' : 's'}`;
  if (!soma) return { texto: quantas, cada: null };
  const r = propostas.map(a => (Array.isArray(a.revezar) ? a.revezar.length : 0));
  const pessoas = r.every(n => n >= 2 && n === r[0]) ? r[0] : 0;
  return { texto: `${quantas} · ~${tempo(soma)} por vez`, cada: pessoas ? `~${tempo(Math.round(soma / pessoas))} cada` : null };
}
export const tempo = (min: number) => (min < 60 ? `${min} min` : `${Math.floor(min / 60)}h${min % 60 ? String(min % 60).padStart(2, '0') : ''}`);

/* ---- a lista de compras do cartão: cada item com a marca para tirar ou voltar ---- */
export type ItemDaLista = { nome: string; quantidade?: string };
export function itensDaLista(a: Args): ItemDaLista[] {
  const xs = Array.isArray(a.itens) ? a.itens : [];
  return xs
    .map(i => (typeof i === 'string' ? { nome: i } : typeof i === 'object' && i && typeof (i as Args).nome === 'string' ? (i as ItemDaLista) : null))
    .filter((x): x is ItemDaLista => !!x && !!x.nome.trim());
}
/** Tira ou volta o item: o tirado fica guardado em "_fora" (só no aparelho; não vai ao servidor) para a marca poder voltar. */
export function marcarItem(a: Args, nomeDoItem: string): Args {
  const dentro = itensDaLista(a), fora = Array.isArray(a._fora) ? (a._fora as ItemDaLista[]) : [];
  const _ordem = Array.isArray(a._ordem) ? a._ordem : dentro.map(x => x.nome);
  const i = dentro.find(x => x.nome === nomeDoItem);
  if (i) return { ...a, itens: dentro.filter(x => x !== i), _fora: [...fora, i], _ordem };
  const j = fora.find(x => x.nome === nomeDoItem);
  if (!j) return a;
  return { ...a, itens: [...dentro, j], _fora: fora.filter(x => x !== j), _ordem };
}
/** Todos os itens, na ordem que a IA mandou, com a marca. */
export function itensComMarca(a: Args): { nome: string; quantidade?: string; dentro: boolean }[] {
  const dentro = itensDaLista(a), fora = Array.isArray(a._fora) ? (a._fora as ItemDaLista[]) : [];
  const ordem = Array.isArray(a._ordem) ? (a._ordem as string[]) : dentro.map(x => x.nome);
  const todos = [...dentro.map(x => ({ ...x, dentro: true })), ...fora.map(x => ({ ...x, dentro: false }))];
  return todos.sort((x, y) => ordem.indexOf(x.nome) - ordem.indexOf(y.nome));
}
/** O que vai ao servidor: sem as chaves que só o aparelho usa (começam com _). */
/* só as chaves do cartão no aparelho (a seleção da lista de compras): as outras com _ são do servidor, como o _sr_exato do Desfazer do treino */
const DO_CARTAO = new Set(['_fora', '_ordem']);
export const semInternos = (a: Args): Args => Object.fromEntries(Object.entries(a).filter(([k]) => !DO_CARTAO.has(k)));
