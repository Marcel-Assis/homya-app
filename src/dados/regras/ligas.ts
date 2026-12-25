/* As ligas entre casas, sem tela e sem rede (testado em __tests__/liga-mensal.test.ts). A temporada é a SEMANA desde 21/12/2026
   (retenção, print C, DEC-M-207: grupos de até 5 casas do mesmo tamanho, tudo pontua, fecha na segunda às 0h; v236). Antes era o mês (Gus, 01/11): a liga
   da casa sai da média de pontos por morador que pontuou no mês e sobe na hora em que passa da marca; ninguém cai durante o mês e,
   no dia 1, todas as casas voltam para o Bronze (close_house_month, v169). O banco calcula a média e as posições num ranking só, com todas as casas (house_ranking, v175);
   aqui ficam só as contas de leitura: quanto falta para a próxima liga, a frase do cartão, a dica e a trilha. */
import { LIGAS, nomeDaLiga } from './casa';

/* as 10 ligas, da mais baixa para a mais alta (LIGAS em regras/casa.ts; o número salvo no banco é o índice) */
export const LIGA_TOPO = LIGAS.length - 1;
export { LIGAS, nomeDaLiga };
/* a marca de cada liga, em pontos por morador no mês (league_marks no banco, v169). A Lenda pede uns 33 pts por dia (umas 3
   tarefas por pessoa); com o máximo do dia (60 pts), dá para chegar em uns 17 dias */
export const MARCAS = [0, 10, 25, 45, 70, 100, 135, 175, 215, 250]; // por semana desde a v236 (private.liga_marcas_semana)

/* a cor do brasão (Gus, 01/11: "a cor do nome"): Bronze cor de bronze, Ouro dourado, Esmeralda verde… liga-0 a liga-9 nos tokens,
   iguais em todas as paletas */
export const corDaLiga = (i: number) => `liga-${Math.max(0, Math.min(LIGAS.length - 1, i))}` as `liga-${0 | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9}`;

/* uma casa do ranking do mês (house_ranking.rows), com a liga dela em lg */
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
/* o que house_ranking devolve (v169): ws é o dia 1 do mês, ends_at o dia 1 do mês seguinte; up, down e mix ficam 0 e null */
export type Ranking = {
  ws: string;
  ends_at: string;
  league: number;
  best: number;
  public: boolean;
  up: number;
  down: number;
  mix: number[] | null;
  /* o dia em que a casa chegou a cada liga neste mês */
  reached: Record<string, string> | null;
  rows: CasaNaLiga[];
  houses: number;
  /* a média de pontos por morador da casa no mês e as marcas (iguais a MARCAS) */
  pts?: number;
  marks?: number[];
  since?: string | null;
  /* v212 (DEC-M-084): a liga em grupos (desde a v238, de até 5 casas de todas as ligas); up e down = quantas sobem e descem no fim do mês */
  grupos?: boolean;
  /* v236 (DEC-M-207): a temporada é a semana */
  semana?: boolean;
};

/* o que dá ponto na Liga (v236): dito igual em todo lugar */
export const O_QUE_PONTUA = 'Tarefa, conta paga e compra dão pontos.';

/* a liga aparece desde o primeiro dia, com o placar ligado (Gus, 01/11): mesmo sem outras casas e para quem mora sozinho(a) */
export const ligaLigada = (o: { jogo: boolean; flagRanking: boolean }) => o.flagRanking && o.jogo;

export const minhaCasa = (D: Ranking | null) => D?.rows.find(r => r.me) ?? null;
/* a sua casa no ranking com o que está no aparelho agora (Gus 16/11: "mudei o nome da casa e não atualizou na liga"): o ranking lido
   fica guardado até 1 minuto e no aparelho, então o nome, o emoji, a borda e o título vêm de Editar casa na hora, mesmo sem internet */
export function comMinhaCasa(D: Ranking | null, c: { nome: string; avatar: string | null; moldura: string | null; titulo: string | null }): Ranking | null {
  if (!D?.rows?.some(r => r.me)) return D;
  return { ...D, rows: D.rows.map(r => (r.me ? { ...r, name: c.nome || r.name, avatar: c.avatar ?? r.avatar, frame: c.moldura, title: c.titulo } : r)) };
}
const marcasDe = (D: Pick<Ranking, 'marks'> | null) => (D?.marks?.length === LIGAS.length ? D.marks : MARCAS);
/* a média da casa no mês */
export const ptsDoMes = (D: Ranking | null) => D?.pts ?? minhaCasa(D)?.pts ?? 0;

/* (Gus 08/12) o ranking aparece quando há outra casa e alguém pontuou no mês, mesmo que a sua casa ainda esteja com 0 pts:
   antes dependia só dos pontos da sua casa, e a página dizia "só a sua casa pontuou" enquanto o cartão da Casa listava as outras */
export const rankingAVista = (D: Ranking | null) => !!D && (D.rows || []).length >= 2 && (D.rows || []).some(r => r.pts > 0);

/* (Gus 11/12/2026, DEC-M-084; desde 25/12/2026, DEC-M-243, um ranking só com todas as casas: grupos=true marca as zonas) a liga em grupos: no fim do mês as `up` primeiras do grupo sobem (com ponto) e as `down` últimas descem.
   null fora dos grupos (antes da v212, ou grupo com menos de 5 casas, onde vale a marca da próxima liga). falta: pts para entrar na zona
   de subida (0 = dentro); sair: pts para sair da zona de descida (0 = fora dela) */
export type NoGrupo = { prox: number; ant: number; dentro: boolean; falta: number; desce: boolean; sair: number };
export function noGrupo(D: Ranking | null): NoGrupo | null {
  const me = minhaCasa(D);
  if (!D?.grupos || !me || !(D.up > 0)) return null;
  const n = D.houses || D.rows.length,
    cur = D.league || 0,
    pts = me.pts;
  const alvo = D.rows.find(r => r.pos === D.up);
  const dentro = me.pos <= D.up && pts > 0;
  /* (DEC-M-243) o quarto de baixo desce, menos quem está no Bronze, que fica */
  const desce = D.down > 0 && me.pos > n - D.down && cur > 0;
  const limite = D.rows.find(r => r.pos === n - D.down);
  return {
    prox: Math.min(LIGA_TOPO, cur + 1),
    ant: Math.max(0, cur - 1),
    dentro,
    falta: dentro ? 0 : Math.max(1, (alvo?.pts ?? 0) - pts + 1),
    desce,
    sair: desce ? Math.max(1, (limite?.pts ?? 0) - pts + 1) : 0,
  };
}

/* quanto falta para a próxima liga (null na Lenda) */
export function paraSubir(D: Ranking): { prox: number; marca: number; falta: number } | null {
  const cur = D.league || 0;
  if (cur >= LIGA_TOPO) return null;
  const marca = marcasDe(D)[cur + 1];
  return { prox: cur + 1, marca, falta: Math.max(1, marca - ptsDoMes(D)) };
}

/* quantos dias faltam para a temporada fechar (o último dia do mês conta 0) */
export function diasAteFechar(D: Pick<Ranking, 'ends_at'>, agora = new Date()) {
  return Math.max(0, Math.ceil((new Date(D.ends_at).getTime() - agora.getTime()) / 864e5) - 1);
}

/* o pedido do fim do mês: nos 3 últimos dias, quando faltam até 60 pts por morador para a próxima liga. O sino mostra nos 3 dias;
   o Hoje mostra inteiro só no último, quando a temporada fecha à noite */
export function pedidoDaLiga(D: Ranking | null, agora = new Date()): { texto: string; sub: string; hoje: boolean } | null {
  if (!D || !ptsDoMes(D)) return null;
  const d = diasAteFechar(D, agora),
    g = noGrupo(D);
  if (g) {
    if (d > 2 || D.league >= LIGA_TOPO || g.dentro || g.falta > 60) return null;
    const sub = d === 0 ? 'A semana fecha hoje à noite' : d === 1 ? 'A semana fecha amanhã à noite' : `A semana fecha em ${d} dias`;
    return { texto: `Mais ${g.falta} pts e a casa entra entre as que sobem para a ${nomeDaLiga(g.prox)}`, sub, hoje: d === 0 };
  }
  const z = paraSubir(D);
  if (d > 2 || !z || z.falta > 60) return null;
  const sub = d === 0 ? 'A semana fecha hoje à noite' : d === 1 ? 'A semana fecha amanhã à noite' : `A semana fecha em ${d} dias`;
  return { texto: `Mais ${z.falta} pts e a casa chega à Liga ${nomeDaLiga(z.prox)}`, sub, hoje: d === 0 };
}

/* quanto falta para a temporada fechar (dia 1 às 0h): "2d 05h" ou "3h 20min" */
export function contagem(iso: string, agora = new Date()) {
  const ms = Math.max(0, new Date(iso).getTime() - agora.getTime()),
    d = Math.floor(ms / 864e5),
    h = Math.floor((ms % 864e5) / 36e5),
    m = Math.floor((ms % 36e5) / 6e4);
  return d ? `${d}d ${String(h).padStart(2, '0')}h` : `${h}h ${String(m).padStart(2, '0')}min`;
}

/* a linha da liga: o nome, a frase curta e se vale a contagem. estado colore a frase */
export type FraseDaLiga = { nome: string; texto: string; estado: 'normal' | 'feito' | 'atrasado'; termina: boolean };
export function fraseDaLiga(D: Ranking | null, ligaDaCasa = 0): FraseDaLiga {
  const cur = D?.league ?? ligaDaCasa;
  if (!D) return { nome: nomeDaLiga(cur), texto: 'Carregando a liga…', estado: 'normal', termina: false };
  const me = minhaCasa(D),
    pos = D.public && me && (D.rows || []).length >= 2 && ptsDoMes(D) ? `${me.pos}º · ` : '';
  if (!ptsDoMes(D)) return { nome: nomeDaLiga(cur), texto: 'Faça uma tarefa ou pague uma conta para pontuar', estado: 'normal', termina: true };
  const g = noGrupo(D);
  if (g) {
    if (g.desce) return { nome: nomeDaLiga(cur), texto: `${pos}+${g.sair} pts para sair da zona de descida`, estado: 'atrasado', termina: true };
    if (cur >= LIGA_TOPO) return { nome: nomeDaLiga(cur), texto: `${pos}no topo das ligas`, estado: 'feito', termina: true };
    if (g.dentro) return { nome: nomeDaLiga(cur), texto: `${pos}sobe para a ${nomeDaLiga(g.prox)}`, estado: 'feito', termina: true };
    return { nome: nomeDaLiga(cur), texto: `${pos}+${g.falta} pts para subir à ${nomeDaLiga(g.prox)}`, estado: 'normal', termina: true };
  }
  const z = paraSubir(D);
  if (!z) return { nome: nomeDaLiga(cur), texto: `${pos}o topo da temporada`, estado: 'feito', termina: true };
  return { nome: nomeDaLiga(cur), texto: `${pos}+${z.falta} pts para a ${nomeDaLiga(z.prox)}`, estado: 'normal', termina: true };
}

/* a dica embaixo da liga, em uma frase */
export function dicaDaLiga(D: Ranking) {
  const g = noGrupo(D);
  if (g) {
    const sobe = `${D.up === 1 ? 'a primeira' : `as ${D.up} primeiras`} ${D.up === 1 ? 'sobe' : 'sobem'} uma liga`;
    const desce = D.down > 0 ? `${D.down === 1 ? 'a última desce' : `as ${D.down} últimas descem`} uma` : '';
    const regra = [sobe, desce].filter(Boolean).join(' e ');
    return `${regra ? `No domingo à noite, ${regra}. ` : ''}${O_QUE_PONTUA}`;
  }
  const z = paraSubir(D),
    pts = ptsDoMes(D);
  if (!z) return 'A sua casa chegou à Lenda, o topo.';
  if (!pts) return `${O_QUE_PONTUA} Com ${z.marca} pts por morador nesta semana, a casa chega à ${nomeDaLiga(z.prox)}.`;
  return `A casa tem ${pts} pts por morador nesta semana. Mais ${z.falta} e ela chega à ${nomeDaLiga(z.prox)}.`;
}

/* (Gus, 02/11) um ranking só, com todas as casas do mês, cada uma com a liga (o elo) a que chegou pelos pontos: o ranking aparece
   sempre, sem depender de outra casa estar na mesma liga. perto: com mais de 7 casas e a sua abaixo do 5º lugar, o topo (os 3
   primeiros) e a vizinhança (2 acima e 2 abaixo), em dois grupos */
export type Zona = { k: 'topo' | 'perto' | 'todas' | 'sobe' | 'fica' | 'desce'; texto: string; casas: CasaNaLiga[] };
export function zonas(D: Ranking, perto = false): Zona[] {
  const rows = D.rows || [],
    me = minhaCasa(D),
    n = D.houses || rows.length;
  if (!rows.length) return [];
  if (noGrupo(D)) {
    const cur = D.league || 0,
      zs: Zona[] = [];
    const sobe = rows.filter(r => r.pos <= D.up),
      desce = D.down > 0 ? rows.filter(r => r.pos > n - D.down && (r.lg ?? cur) > 0) : [],
      fica = rows.filter(r => !sobe.includes(r) && !desce.includes(r));
    /* (Marcel 21/12, v238) o grupo junta todas as ligas: cada casa sobe ou desce a partir da própria liga */
    if (sobe.length) zs.push({ k: 'sobe', texto: cur >= LIGA_TOPO && sobe.every(r => (r.lg ?? cur) >= LIGA_TOPO) ? 'O topo do ranking' : 'Sobem uma liga', casas: sobe });
    if (fica.length) zs.push({ k: 'fica', texto: 'Ficam na mesma liga', casas: fica });
    if (desce.length) zs.push({ k: 'desce', texto: 'Descem uma liga', casas: desce });
    return zs;
  }
  const titulo = `Ranking da semana · ${n} ${n === 1 ? 'casa' : 'casas'}`;
  if (!perto || !me || rows.length <= 7 || me.pos <= 5) {
    const casas = perto && me && me.pos <= 5 ? rows.filter(r => r.pos <= Math.max(7, me.pos + 2)) : rows;
    return [{ k: 'todas', texto: titulo, casas }];
  }
  return [
    { k: 'topo', texto: titulo, casas: rows.filter(r => r.pos <= 3) },
    { k: 'perto', texto: 'Perto da sua casa', casas: rows.filter(r => r.pos > 3 && Math.abs(r.pos - me.pos) <= 2) },
  ];
}
/* a lista abre no topo e na vizinhança quando o ranking tem mais de 7 casas */
export const listaCurta = (D: Ranking) => !noGrupo(D) && !!minhaCasa(D) && (D.rows || []).length > 7;

/* a janela Ligas: cada liga, da Lenda ao Bronze, com a marca e o estado no mês */
export function trilha(D: Pick<Ranking, 'league' | 'best' | 'reached'> & { since?: string | null; marks?: number[]; grupos?: boolean; up?: number }, curto: (d: string) => string) {
  const cur = D.league || 0,
    grupos = !!D.grupos && (D.up ?? 0) > 0,
    best = Math.max(cur, D.best || 0),
    reached = D.reached || {},
    marcas = marcasDe(D);
  return LIGAS.map((nome, i) => {
    const estado: 'feita' | 'atual' | 'bloqueada' = i < cur ? 'feita' : i === cur ? 'atual' : 'bloqueada';
    const marca = grupos ? (i === cur + 1 ? `fique entre as ${D.up} primeiras no domingo` : '') : `${marcas[i]} pts por morador`;
    const sub =
      i < cur
        ? reached[i]
          ? `Conquistada em ${curto(String(reached[i]).slice(0, 10))}`
          : 'Conquistada nesta semana'
        : i === cur
          ? D.since && i > 0
            ? `Desde ${curto(D.since)}`
            : 'É onde a sua casa está agora'
          : i === cur + 1
            ? `Próxima: ${marca}`
            : i === LIGA_TOPO
              ? grupos
                ? 'O topo das ligas'
                : `${marca}: o topo da semana`
              : i <= best
                ? grupos
                  ? 'A casa já chegou aqui'
                  : `${marca} · a casa já chegou aqui`
                : marca;
    return { i, nome, estado, sub, aqui: i === cur };
  }).reverse();
}

/* (Gus, 01/11) a casa logo acima da sua, para a meta ficar concreta ("Mais 12 pts e vocês passam a Casa Silva"). Na zona de
   queda, a de cima também é a que tira vocês da queda. Sem casa acima (1º lugar), null */
export function rival(D: Ranking | null): { casa: CasaNaLiga; falta: number } | null {
  const me = minhaCasa(D);
  if (!D || !me || me.pos <= 1) return null;
  const acima = D.rows.find(r => r.pos === me.pos - 1);
  return acima ? { casa: acima, falta: Math.max(1, acima.pts - me.pts + 1) } : null;
}

/* (Gus, 01/11) o fechamento do mês, mostrado uma vez nos primeiros dias do mês seguinte (house_seasons; useResultadoDaLiga em
   dados/liga.ts) */
/* a segunda-feira da semana passada (a chave da temporada em house_seasons.month desde a v236) */
export function semanaPassada(hoje = new Date()): string {
  const d = new Date(hoje.getFullYear(), hoje.getMonth(), hoje.getDate() - ((hoje.getDay() + 6) % 7) - 7);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}
export type ResultadoDoMes = { month: string; league: number; pos: number | null; houses: number | null; pts: number };
export function textoDoMes(r: ResultadoDoMes, nomeDoMes: string): [string, string] {
  const nome = r.league >= LIGA_TOPO ? 'Lenda' : `Liga ${nomeDaLiga(r.league)}`;
  const lugar = r.pos && (r.houses ?? 0) >= 2 ? `Terminou em ${r.pos}º entre ${r.houses} casas, com ${r.pts} pts por morador.` : `Foram ${r.pts} pts por morador.`;
  if (r.pos && (r.houses ?? 0) >= 3)
    return [`${nomeDoMes}, a casa terminou em ${r.pos}º entre ${r.houses} casas`, `Foram ${r.pts} pts por morador na ${nome}. O quarto de cima subiu e o de baixo desceu.`];
  return [`${nomeDoMes}, a casa chegou à ${nome}`, `${lugar} Começou uma semana nova.`];
}

/* (Gus, 01/11) a linha do cartão da casa, no alto da Casa, como o nível no cartão do perfil: a liga e os pts por morador no mês, com
   a posição quando há outras casas na liga; sem liga (desligada ou sem o ranking), o título da casa ou quantas pessoas moram */
export function resumoDaCasa(D: Ranking | null, o: { liga: boolean; titulo: string; pessoas: number }): string {
  if (o.liga && D) {
    const me = minhaCasa(D),
      pts = ptsDoMes(D),
      pos = D.public && me && pts && (D.rows || []).length >= 2 ? ` · ${me.pos}º` : '';
    return `Liga ${nomeDaLiga(D.league)}${pos} · ${pts} pts`;
  }
  return o.titulo || (o.pessoas === 1 ? '1 pessoa' : `${o.pessoas} pessoas`);
}

/* o cartão da liga na Casa (Gus 04/12/2026: "quero que a liga fique bastante presente em casa"): a liga do mês, o lugar, a barra até a
   próxima liga, quem passar e as casas em volta da sua (a de cima, a sua e a de baixo) */
export type CartaoDaLiga = {
  liga: number;
  nome: string;
  lugar: string;
  pts: number;
  subir: { texto: string; fracao: number } | null;
  frase: string;
  vizinhas: CasaNaLiga[];
};
/* passaram: as casas que estavam abaixo da sua na última vez que a pessoa viu e agora estão acima (aviso "passou vocês") */
export function quemPassou(D: Ranking | null, abaixoAntes: string[]): CasaNaLiga[] {
  const me = minhaCasa(D);
  if (!D || !me || !abaixoAntes.length) return [];
  return D.rows.filter(r => !r.me && r.pos < me.pos && abaixoAntes.includes(r.id));
}
export const abaixoDaMinha = (D: Ranking | null) => {
  const me = minhaCasa(D);
  return D && me ? D.rows.filter(r => r.pos > me.pos).map(r => r.id) : [];
};
export function cartaoDaLiga(D: Ranking, agora = new Date(), abaixoAntes: string[] = []): CartaoDaLiga {
  const me = minhaCasa(D);
  const pts = ptsDoMes(D);
  const z = paraSubir(D);
  const casas = D.houses || D.rows.length;
  const r = rival(D);
  const d = diasAteFechar(D, agora);
  const fecha = d === 0 ? 'Fecha hoje à noite.' : d === 1 ? 'Fecha amanhã à noite.' : `Fecha domingo à noite.`;
  const passou = quemPassou(D, abaixoAntes)[0];
  const disputa = passou
    ? `${passou.name} passou vocês. Faltam ${Math.max(1, passou.pts - (me?.pts ?? 0) + 1)} pts para passar de volta.`
    : r
      ? `Faltam ${r.falta} pts para passar a ${r.casa.name}.`
      : me?.pos === 1 && casas > 1
        ? D.grupos
          ? 'A sua casa lidera o ranking.'
          : 'A sua casa lidera a liga.'
        : '';
  const g = noGrupo(D);
  const i = me ? D.rows.indexOf(me) : -1;
  const vizinhas = i < 0 || D.rows.length < 2 ? [] : D.rows.slice(Math.max(0, Math.min(i - 1, D.rows.length - 3)), Math.max(0, Math.min(i - 1, D.rows.length - 3)) + 3);
  return {
    liga: D.league || 0,
    nome: `Liga ${nomeDaLiga(D.league)}`,
    lugar: me && casas > 1 ? `${me.pos}º lugar entre ${casas} casas` : 'A casa entra no ranking ao fazer uma tarefa ou pagar uma conta',
    pts,
    subir: g
      ? D.league >= LIGA_TOPO
        ? null
        : g.dentro
          ? { texto: `Sobe para a ${nomeDaLiga(g.prox)}`, fracao: 1 }
          : { texto: `${g.falta} pts para subir à ${nomeDaLiga(g.prox)}`, fracao: Math.max(0, Math.min(1, pts / Math.max(1, pts + g.falta))) }
      : z
        ? { texto: `${z.marca} para subir à ${nomeDaLiga(z.prox)}`, fracao: Math.max(0, Math.min(1, pts / z.marca)) }
        : null,
    frase: [disputa, fecha].filter(Boolean).join(' '),
    vizinhas,
  };
}
