/* As ligas entre casas, sem tela e sem rede (testado em __tests__/pontos-pwa.test.ts), como js/ranking.js do PWA. O banco monta o
   grupo da semana e as posições (house_ranking); aqui ficam só as contas de leitura: a zona de cada casa, quanto falta para subir
   ou sair da queda, a frase do cartão e a dica da página da liga. */
import { LIGAS, nomeDaLiga } from './casa';

/* as 10 ligas, da mais baixa para a mais alta (LIGAS em regras/casa.ts; o número salvo no banco é o índice) */
export const LIGA_TOPO = LIGAS.length - 1;
export { LIGAS, nomeDaLiga };

/* a cor do brasão (Gus, 01/11: "a cor do nome"): Bronze cor de bronze, Ouro dourado, Esmeralda verde… liga-0 a liga-9 nos tokens,
   iguais em todas as paletas */
export const corDaLiga = (i: number) => `liga-${Math.max(0, Math.min(LIGAS.length - 1, i))}` as `liga-${0 | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9}`;

/* uma casa no grupo (house_ranking.rows) */
export type CasaNaLiga = {
  pos: number;
  id: string;
  name: string;
  avatar: string | null;
  frame: string | null;
  title: string | null;
  harmony: number | null;
  lg: number | null;
  pts: number;
  active: number;
  members: number;
  me: boolean;
};
/* o que house_ranking devolve */
export type Ranking = {
  ws: string;
  ends_at: string;
  league: number;
  best: number;
  public: boolean;
  up: number;
  down: number;
  /* grupo misto: as ligas vizinhas que jogam juntas nesta semana (poucas casas por liga) */
  mix: number[] | null;
  reached: Record<string, string> | null;
  rows: CasaNaLiga[];
  houses: number;
};

/* a liga aparece com o placar ligado, depois da primeira tarefa feita e para quem mora junto (quem mora sozinho não entra: P3) */
export const ligaLigada = (o: { jogo: boolean; flagRanking: boolean; feitas: number; sozinho: boolean }) => o.flagRanking && o.jogo && o.feitas > 0 && !o.sozinho;

export const minhaCasa = (D: Ranking | null) => D?.rows.find(r => r.me) ?? null;

/* pontos que faltam para a zona de subida (ou para sair da de queda) */
export function quantoFalta(D: Ranking, me: CasaNaLiga | null) {
  const rows = D.rows || [],
    n = rows.length,
    up = D.up || 0,
    down = D.down || 0;
  if (!me) return null;
  const naQueda = !!down && me.pos > n - down,
    naSubida = !!up && me.pos <= up;
  const corte = naQueda ? rows.filter(r => r.pos <= n - down).map(r => r.pts) : rows.filter(r => r.pos <= up).map(r => r.pts);
  return { naSubida, naQueda, falta: naSubida ? 0 : Math.max(1, (corte.length ? Math.min(...corte) : 0) - me.pts + 1) };
}

/* o pedido do fim de semana (HOJE_PEDIDOS de js/ranking.js): na zona de queda, ou perto (até 60 pts) de subir; o sino mostra no
   sábado e no domingo, o Hoje mostra inteiro só no domingo, quando a liga fecha à noite */
export function pedidoDaLiga(D: Ranking | null, agora = new Date()): { texto: string; sub: string; hoje: boolean } | null {
  const wd = agora.getDay();
  if (!(wd === 0 || wd === 6) || !D?.public || (D.rows || []).length < 3) return null;
  const me = minhaCasa(D),
    z = me ? quantoFalta(D, me) : null;
  if (!me || !z) return null;
  const quando = wd === 6 ? 'a liga fecha amanhã' : 'a liga fecha hoje à noite',
    cur = D.league || 0;
  if (z.naQueda) return { texto: 'A casa está na zona de queda', sub: `Faltam ${z.falta} pts · ${quando.replace('a liga ', '')}`, hoje: wd === 0 };
  if (!z.naSubida && cur < LIGA_TOPO && D.up && z.falta <= 60)
    return { texto: `Mais ${z.falta} pts e a casa sobe para a Liga ${nomeDaLiga(cur + 1)}`, sub: quando[0].toUpperCase() + quando.slice(1), hoje: wd === 0 };
  return null;
}

/* quanto falta para a liga fechar (segunda às 0h): "2d 05h" ou "3h 20min" */
export function contagem(iso: string, agora = new Date()) {
  const ms = Math.max(0, new Date(iso).getTime() - agora.getTime()),
    d = Math.floor(ms / 864e5),
    h = Math.floor((ms % 864e5) / 36e5),
    m = Math.floor((ms % 36e5) / 6e4);
  return d ? `${d}d ${String(h).padStart(2, '0')}h` : `${h}h ${String(m).padStart(2, '0')}min`;
}

/* a linha da liga (o cartão da Casa no PWA): o nome, a frase curta e se vale a contagem. estado colore a frase */
export type FraseDaLiga = { nome: string; texto: string; estado: 'normal' | 'feito' | 'atrasado'; termina: boolean; fora?: boolean };
export function fraseDaLiga(D: Ranking | null, ligaDaCasa = 0): FraseDaLiga {
  const cur = D?.league ?? ligaDaCasa;
  if (!D) return { nome: nomeDaLiga(cur), texto: 'Carregando a liga…', estado: 'normal', termina: false };
  if (!D.public) return { nome: 'Ligas entre casas', texto: 'A casa não está nas ligas', estado: 'normal', termina: false, fora: true };
  const rows = D.rows || [];
  if (rows.length < 3) return { nome: nomeDaLiga(cur), texto: 'Esperando mais casas para começar', estado: 'normal', termina: false };
  const me = minhaCasa(D);
  /* sem zona antes de a casa pontuar na semana (às 00:05 de segunda todos têm 0) */
  if (!me || !me.pts) return { nome: nomeDaLiga(cur), texto: 'Semana nova: conclua uma tarefa para pontuar', estado: 'normal', termina: true };
  const z = quantoFalta(D, me)!;
  if (z.naSubida) return { nome: nomeDaLiga(cur), texto: `${me.pos}º · zona de subida`, estado: 'feito', termina: true };
  if (z.naQueda) return { nome: nomeDaLiga(cur), texto: `${me.pos}º · zona de queda`, estado: 'atrasado', termina: true };
  return { nome: nomeDaLiga(cur), texto: `${me.pos}º · ${cur === LIGA_TOPO ? 'fora da zona de queda' : `+${z.falta} para subir`}`, estado: 'normal', termina: true };
}

/* a dica embaixo da trilha das ligas (leagueCardHtml do PWA), sem o HTML */
export function dicaDaLiga(D: Ranking) {
  const cur = D.league || 0,
    rows = D.rows || [],
    me = minhaCasa(D),
    up = D.up || 0,
    prox = nomeDaLiga(cur + 1);
  if (cur === LIGA_TOPO && me) return 'A sua casa está na Lenda, o topo. Fique fora da zona de queda para continuar aqui.';
  if (!up) return 'Poucas casas no grupo por enquanto: ninguém sobe nem cai nesta semana.';
  if (D.mix && me) return `Poucas casas por liga ainda: nesta semana ${D.mix.map(nomeDaLiga).join(' e ')} jogam no mesmo grupo. Os ${up} primeiros sobem uma liga, cada casa a partir da sua.`;
  if (!me || !me.pts) return `Conclua tarefas para pontuar. Os ${up} primeiros sobem para a ${prox}.`;
  if (me.pos <= up) return `A sua casa está na zona de subida. Termine entre os ${up} primeiros para chegar à ${prox}.`;
  const z = quantoFalta(D, me)!;
  if (z.naQueda) return `A sua casa está em ${me.pos}º, na zona de queda. Mais ${z.falta} pts e a sua casa sai dela.`;
  const corte = rows.filter(r => r.pos <= up).map(r => r.pts),
    falta = Math.max(1, (corte.length ? Math.min(...corte) : 0) - me.pts + 1);
  return `A sua casa está em ${me.pos}º. Mais ${falta} pts e a sua casa entra na zona de subida para a ${prox}.`;
}

/* a lista dividida em zonas: subida, segura e queda, cada uma com a sua frase. perto: só a vizinhança (2 acima e 2 abaixo) */
export type Zona = { k: 'subida' | 'segura' | 'queda'; texto: string; casas: CasaNaLiga[] };
export function zonas(D: Ranking, perto = false): Zona[] {
  const rows = D.rows || [],
    n = rows.length,
    up = D.up || 0,
    down = D.down || 0,
    cur = D.league || 0,
    me = minhaCasa(D);
  const ve = (r: CasaNaLiga) => !perto || !me || n <= 7 || Math.abs(r.pos - me.pos) <= 2;
  const zUp = rows.filter(r => up && r.pos <= up),
    zDown = rows.filter(r => down && r.pos > n - down && !zUp.includes(r)),
    zSafe = rows.filter(r => !zUp.includes(r) && !zDown.includes(r));
  const out: Zona[] = [];
  if (zUp.length)
    out.push({ k: 'subida', texto: `Zona de subida · ${up === 1 ? 'o 1º sobe' : `1º ao ${up}º sobem`} ${D.mix ? 'uma liga' : 'para ' + nomeDaLiga(cur + 1)}`, casas: zUp.filter(ve) });
  if (zSafe.some(ve))
    out.push({ k: 'segura', texto: zUp.length || zDown.length ? `Zona segura · ${D.mix ? 'cada casa fica na sua liga' : 'continuam na ' + nomeDaLiga(cur)}` : '', casas: zSafe.filter(ve) });
  if (zDown.some(ve))
    out.push({ k: 'queda', texto: `Zona de queda · ${down === 1 ? 'o último volta' : `os ${down} últimos voltam`} ${D.mix ? 'uma liga' : 'para ' + nomeDaLiga(cur - 1)}`, casas: zDown.filter(ve) });
  return out;
}
/* a lista abre na vizinhança quando o grupo tem mais de 7 casas */
export const listaCurta = (D: Ranking) => !!minhaCasa(D) && (D.rows || []).length > 7;

/* a janela Ligas: cada liga, da Lenda ao Bronze, com o estado e a frase */
export function trilha(D: Pick<Ranking, 'league' | 'best' | 'reached'> & { since?: string | null }, curto: (d: string) => string) {
  const cur = D.league || 0,
    best = Math.max(cur, D.best || 0),
    reached = D.reached || {};
  return LIGAS.map((nome, i) => {
    const estado: 'feita' | 'atual' | 'bloqueada' = i < cur || (i <= best && i > cur) ? 'feita' : i === cur ? 'atual' : 'bloqueada';
    const sub =
      i === LIGA_TOPO && i !== cur
        ? i <= best
          ? 'Você já esteve aqui'
          : 'O topo, para quem é constante toda semana'
        : i < cur
          ? reached[i]
            ? `Conquistada em ${curto(String(reached[i]).slice(0, 10))}`
            : 'Conquistada'
          : i === cur
            ? D.since
              ? `Desde ${curto(D.since)}`
              : 'É onde a sua casa está agora'
            : i <= best
              ? 'Você já esteve aqui'
              : i === cur + 1
                ? 'Próxima: termine na zona de subida'
                : 'Bloqueada';
    return { i, nome, estado, sub, aqui: i === cur };
  }).reverse();
}

/* o fechamento da semana na liga (weekResSheetHtml do PWA), em linhas: o lugar, a média, se subiu, ficou ou desceu e o destaque */
export type ResultadoDaLiga = { league: number; pos: number; houses: number; pts: number; hit: boolean; moved: number | null; mvp: string | null; mvp_pts: number | null };
export function linhasDoResultado(t: ResultadoDaLiga, nomeDe: (id: string) => string | null) {
  const out: { titulo: string; valor?: string; detalhe?: string }[] = [
    { titulo: `${t.pos}º lugar na Liga ${nomeDaLiga(t.league)}`, valor: `entre ${t.houses} ${t.houses === 1 ? 'casa' : 'casas'}` },
    { titulo: 'Média por morador', valor: `${t.pts} pts`, detalhe: t.hit ? 'e a casa cumpriu o desafio' : undefined },
  ];
  const mv = t.moved || 0;
  if (mv > 0) out.push({ titulo: `Subiu para a Liga ${nomeDaLiga(t.league + mv)}`, detalhe: 'terminou na zona de subida' });
  else if (mv < 0) out.push({ titulo: `Desceu para a Liga ${nomeDaLiga(t.league + mv)}`, detalhe: 'terminou na zona de queda' });
  else out.push({ titulo: `Ficou na Liga ${nomeDaLiga(t.league)}`, detalhe: t.houses >= 3 ? 'terminou na zona segura' : 'poucas casas: ninguém sobe nem cai' });
  const quem = t.mvp ? nomeDe(t.mvp) : null;
  if (quem) out.push({ titulo: `Destaque da casa: ${quem}`, valor: `+${t.mvp_pts ?? 0} pts` });
  return out;
}

/* (Gus, 01/11) a casa logo acima da sua, para a meta ficar concreta ("Mais 12 pts e vocês passam a Casa Silva"). Na zona de
   queda, a de cima também é a que tira vocês da queda. Sem casa acima (1º lugar), null */
export function rival(D: Ranking | null): { casa: CasaNaLiga; falta: number } | null {
  const me = minhaCasa(D);
  if (!D || !me || me.pos <= 1) return null;
  const acima = D.rows.find(r => r.pos === me.pos - 1);
  return acima ? { casa: acima, falta: Math.max(1, acima.pts - me.pts + 1) } : null;
}

/* (Gus, 01/11) o resultado da semana que fechou, mostrado uma vez (a "cerimônia"). A liga de antes vem do aparelho
   (useResultadoDaLiga em dados/liga.ts). */
export type Resultado = { tipo: 'subiu' | 'caiu' | 'ficou'; de: number; para: number; pos: number | null };
export function resultadoDaSemana(anterior: number | null, atual: number, pos: number | null): Resultado | null {
  if (anterior == null) return null;
  return { tipo: atual > anterior ? 'subiu' : atual < anterior ? 'caiu' : 'ficou', de: anterior, para: atual, pos };
}

/* (Gus, 01/11) a linha do cartão da casa, no alto da Casa, como o nível no cartão do perfil: a liga, a posição e os pts da semana;
   sem liga (desligada, casa fora das ligas ou poucas casas), o título da casa ou quantas pessoas moram */
export function resumoDaCasa(D: Ranking | null, o: { liga: boolean; titulo: string; pessoas: number }): string {
  const me = o.liga && D?.public && (D.rows || []).length >= 3 ? minhaCasa(D) : null;
  if (me) return `Liga ${nomeDaLiga(D!.league)} · ${me.pos}º · ${me.pts} pts`;
  return o.titulo || (o.pessoas === 1 ? '1 pessoa' : `${o.pessoas} pessoas`);
}
