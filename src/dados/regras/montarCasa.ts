/* "Montar a casa" (Gus, 31/10): a Casa configurada em etapas, na primeira vez, como o Montar o seu mês. Cômodos (fichas) →
   tarefas de cada cômodo (as Ideias para a casa, as comuns já marcadas) → quem faz (só morando junto) → prêmio da semana (só com
   pontos) → pronto, com o resumo. Sem tela e sem rede (testado em __tests__/montar-casa.test.ts); quem grava é a tela, pelas funções
   de sempre (salvarComodos, criarLinhas, salvarMeta). */
import type { Comodo } from './casa';
import type { Tarefa } from './hoje';
import { IDEIAS, comodoDaIdeia, tarefaDaIdeia, temIdeia, type Ideia } from './tarefas';

export const ETAPAS_DA_CASA = ['comodos', 'tarefas', 'quem', 'premio', 'pronto'] as const;
export type EtapaDaCasa = (typeof ETAPAS_DA_CASA)[number];

/* as etapas desta casa: "quem faz" só morando junto, "prêmio" só com os pontos ligados. Decididas ao abrir, para a barra
   não mudar de tamanho no meio do caminho */
export const etapasDaCasa = (varias: boolean, jogo: boolean): EtapaDaCasa[] =>
  ETAPAS_DA_CASA.filter(e => (e !== 'quem' || varias) && (e !== 'premio' || jogo));

/* prêmios de um toque */
export const PREMIOS_SUGERIDOS = ['Pizza no sábado', 'Quem escolhe o filme', 'Um dia sem louça', 'Sorvete'];

/* a ideia é das comuns (até uma vez por semana): já vem marcada */
export const ideiaComum = (x: Ideia) => x.dias <= 7;

/* as ideias de um cômodo escolhido (o padrão ou o com nome parecido, "Quarto da Ana" → quartos); cômodo novo não tem */
export function ideiasDoComodo(c: Comodo, escolhidos: Comodo[]) {
  return IDEIAS.filter(x => comodoDaIdeia(x.comodo, escolhidos)?.id === c.id);
}

/* o que já vem marcado: as comuns dos cômodos escolhidos que a casa ainda não tem */
export function ideiasIniciais(escolhidos: Comodo[], tarefas: Tarefa[]) {
  return escolhidos.flatMap(c => ideiasDoComodo(c, escolhidos).filter(x => ideiaComum(x) && !temIdeia(x, tarefas, c.id)).map(x => chaveDaIdeia(x, c)));
}
export const chaveDaIdeia = (x: Ideia, c: Comodo) => `${c.id}:${x.id}`;

/* o cômodo escrito em "Outro": o nome limpo e um id curto; repetido (com o nome de outro) volta null */
export function comodoNovo(nome: string, lista: Comodo[], id: string): Comodo | null {
  const n = nome.trim().slice(0, 30);
  if (!n || lista.some(x => x.n.toLowerCase() === n.toLowerCase())) return null;
  return { id: id.replace(/[^a-z0-9]/g, '').slice(0, 8) || 'comodo', n };
}

/* as tarefas toda semana se espalham pelos dias, a partir de hoje (todas no mesmo dia pesariam um dia só) */
export function diasDaSemana(n: number, hoje: string) {
  const wd = new Date(`${hoje}T12:00:00`).getDay();
  return Array.from({ length: n }, (_, i) => (wd + i) % 7);
}

/* as linhas a criar: uma por ideia marcada, no cômodo dela; no rodízio, cada tarefa começa com uma pessoa diferente */
export function tarefasDaCasa(marcadas: string[], escolhidos: Comodo[], hoje: string, quem: 'r' | 'q' | 'v', membros: string[], eu: string) {
  const itens = marcadas
    .map(k => {
      const [cid, xid] = k.split(':');
      const c = escolhidos.find(r => r.id === cid);
      const x = IDEIAS.find(i => i.id === xid);
      return c && x ? { c, x } : null;
    })
    .filter((v): v is { c: Comodo; x: Ideia } => !!v);
  const semana = diasDaSemana(itens.filter(v => v.x.dias === 7).length, hoje);
  let s = 0;
  const rot = quem === 'r' && membros.length > 1 ? membros : null;
  return itens.map(({ c, x }, i) =>
    tarefaDaIdeia(x, c.id, hoje, {
      wd: x.dias === 7 ? semana[s++] : undefined,
      rot: rot ? [...rot.slice(i % rot.length), ...rot.slice(0, i % rot.length)] : null,
      quem: quem === 'v' ? eu : null,
    }),
  );
}

/* quantas cabem no plano (no Grátis, 30 por fazer); sem limite, Infinity */
export const cabemTarefas = (limite: number, usadas: number) => Math.max(0, limite - usadas);

/* a próxima etapa (dir 1) ou a anterior (dir -1) desta casa */
export const outraEtapaDaCasa = (i: number, dir: 1 | -1, n: number) => Math.min(n - 1, Math.max(0, i + dir));
