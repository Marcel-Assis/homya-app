/* Para você responder: o que espera a sua resposta, de todas as áreas, como o HOJE_PEDIDOS do PWA (js/ui.js). O sino conta e
   mostra todos; o Hoje mostra inteiro um que vence hoje, acima da lista, e os outros na linha "Para você responder (N)".
   ord: 1 trava alguém (votar, topar a dupla), 2 vence (anotação, carro), 3 só avisa (filme). lista: já é uma linha
   de "Para hoje" e não conta de novo no Hoje (a sessão de filme de hoje, filmesNoHoje em hoje-mais.ts). A tarefa que alguém passou para você fica só no sino,
   e conta no número até você abrir o sino. */
import { curto, deYmd, diaLocal, diasEntre } from '@/lib/datas';
import { ehResponsavel } from './acesso';
import { carroDe, detalheDoItem, itensDo, proximaVez, veiculo, type Abastecimento, type Carro, type ItemCarro } from './carro';
import { pedidoParado, pedidosDaCasa, type CtxCasa, type Voto } from './casa';
import { minhaParte, proximas, quando, semMinhaNota, type Filme, type ParteDoFilme } from './filmes';
import { textoVenceu, venceu } from './hoje';
import { textoDoVence, tituloDa, venceEm, type Nota } from './notas';
import { textoDaMissao, DUO_BONUS, type Missao } from './pontos';
import { pedidoDaLiga, type Ranking } from './ligas';
import type { PedidoRev, TipoRev } from './revisao';

export type TipoDePedido = 'pontos' | 'liga' | 'parado' | 'voto' | 'dupla' | 'sequencia' | 'nota' | 'carro' | 'filme' | 'tarefa' | 'revisao' | 'semana';
export type Pedido = {
  id: string;
  k: TipoDePedido;
  texto: string;
  sub?: string;
  /* o tom do sub: atenção para o que fecha ou vence hoje, atrasado para o que já venceu */
  tom?: 'atencao' | 'atrasado';
  quem?: string;
  /* o id do que abre: a tarefa, a anotação, o filme, o item do carro */
  ref?: string;
  v?: Voto;
  m?: Missao;
  /* o gasto ou a conta que pediram para você ver (ou a resposta ao seu pedido) */
  rev?: { t: TipoRev; id: string; responder: boolean };
  hoje: boolean;
  ord: 1 | 2 | 3;
  lista?: boolean;
  /* só no sino, não no Hoje (a liga no sábado: no Hoje só no domingo, quando fecha) */
  soSino?: boolean;
  /* a tarefa passada: nova desde a última vez que você abriu o sino */
  novo?: boolean;
};

export type Entrada = {
  ctx: CtxCasa;
  jogo: boolean;
  /* o placar na tela (DEC-M-035): votação do desafio, pontos para aprovar, missão em dupla e sequência; sem ele, vale o jogo */
  placar?: boolean;
  solo: boolean;
  /* sem a parte Finanças (Ajustes › O que você usa), o carro não pede nada */
  dinheiro: boolean;
  missoes: Missao[];
  seq?: { n: number; falta: number } | null;
  notas: Nota[];
  carros: Carro[];
  abastecimentos: Abastecimento[];
  itensCarro: ItemCarro[];
  filmes: Filme[];
  pessoasFilmes: ParteDoFilme[];
  /* Finanças: os pedidos para ver um gasto ou uma conta */
  revs?: PedidoRev[];
  /* "Como foi sua semana?" no dia de marcar e no seguinte, até marcar (pedidoDaSemana em habitos/mes.ts) */
  semana?: { w: string; desde?: string; texto: string; sub: string } | null;
  /* quando você abriu o sino pela última vez (ISO) */
  visto: string;
  /* quem da casa não abre o app há 2 dias (house_parados) e se você já respondeu ao pedido (Editar Hoje: focovisto, o mesmo do PWA) */
  parados?: string[];
  paradoVisto?: boolean;
  /* o ranking da semana (house_ranking, v236), lido só nos 3 últimos dias da semana e com a liga ligada */
  ranking?: Ranking | null;
  /* a semana (ranking.ws) em que a pessoa já abriu a Liga: o pedido da liga fica no sino, mas sai do número e do Hoje */
  ligaVista?: string | null;
  agora?: number;
};

const NOTA_HOJE = 7,
  DIAS_DO_SINO = 7;
const dias = (n: number) => `${n} dia${n === 1 ? '' : 's'}`;

export function pedidos(e: Entrada): Pedido[] {
  const { ctx: c } = e,
    hoje = c.hoje,
    agora = e.agora ?? c.agora.getTime(),
    out: Pedido[] = [];
  const nome = (id: string) => c.membros.find(m => m.user_id === id)?.display_name ?? 'Alguém';

  /* a casa que só você usa: chamar quem parou de abrir o app (uma vez; "Agora não" ou "Chamar" guardam a resposta) */
  const pa = e.paradoVisto ? null : pedidoParado(c, e.parados);
  if (pa) out.push({ id: 'parado', k: 'parado', texto: pa.texto, sub: 'O recado vai pelo WhatsApp.', quem: pa.quem, hoje: true, ord: 1 });

  /* a liga no fim da semana: perto da próxima liga antes de a temporada fechar (só avisa; abre Pontos e prêmios) */
  const placar = e.placar ?? e.jogo;
  const lg = e.jogo ? pedidoDaLiga(e.ranking ?? null, new Date(agora)) : null;
  /* aberta a Liga nesta semana, o pedido para de contar no sino e sai do Hoje (o número não ficava preso, Gus 25/12/2026) */
  const ligaVista = !!e.ranking && e.ligaVista === e.ranking.ws;
  if (lg)
    out.push({ id: 'liga', k: 'liga', texto: lg.texto, sub: lg.sub, tom: lg.hoje ? 'atencao' : undefined, hoje: lg.hoje && !ligaVista, soSino: !lg.hoje || ligaVista, novo: !ligaVista, ord: 3 });

  /* votações em que é a sua vez */
  for (const p of pedidosDaCasa(c, placar))
    out.push({ id: 'v' + p.id, k: 'voto', texto: p.texto, sub: p.fecha, tom: p.hoje ? 'atencao' : undefined, quem: p.quem, v: p.v, hoje: p.hoje, ord: 1 });

  /* os pontos de um dependente que esperam o seu ok (só um responsável aprova; heldLineHtml do PWA): os 3 mais antigos */
  if (placar && ehResponsavel(c.membros.find(m => m.user_id === c.eu)))
    c.conclusoes
      .filter(x => x.held)
      .sort((a, b) => a.completed_at.localeCompare(b.completed_at))
      .slice(0, 3)
      .forEach(x => out.push({ id: 'p' + x.id, k: 'pontos', texto: `${nome(x.user_id)} fez “${x.title}”`, sub: `${x.held} pts esperando o seu ok`, quem: x.user_id, ref: x.id, hoje: false, ord: 1 }));

  /* o convite para a missão em dupla, só para quem foi chamado */
  if (placar && !e.solo) {
    const m = e.missoes.find(x => x.status === 'open' && x.partner === c.eu && x.ws <= hoje && c.membros.some(y => y.user_id === x.created_by));
    if (m)
      out.push({
        id: 'd' + m.id,
        k: 'dupla',
        texto: `${nome(m.created_by)} chamou você para uma missão em dupla`,
        sub: `${textoDaMissao(m)} · +${DUO_BONUS} pts`,
        quem: m.created_by,
        m,
        hoje: false,
        ord: 1,
      });
  }

  /* a sequência que ainda dá para recuperar hoje */
  if (placar && e.seq && e.seq.falta > 0)
    out.push({
      id: 'seq',
      k: 'sequencia',
      texto: `Faça mais ${e.seq.falta === 1 ? '1 tarefa' : '2 tarefas'} hoje`,
      sub: `para manter a sequência de ${dias(e.seq.n)}`,
      hoje: true,
      ord: 2,
    });

  /* as suas anotações que vencem em 7 dias ou menos (ou venceram há até 7), as 2 mais perto */
  e.notas
    .filter(n => n.created_by === c.eu && !n.archived && (k => k != null && k <= NOTA_HOJE && k >= -7)(venceEm(n, hoje)))
    .sort((a, b) => (venceEm(a, hoje) as number) - (venceEm(b, hoje) as number))
    .slice(0, 2)
    .forEach(n => {
      const k = venceEm(n, hoje) as number;
      out.push({
        id: 'n' + n.id,
        k: 'nota',
        texto: tituloDa(n),
        sub: textoDoVence(n, hoje),
        tom: k < 0 ? 'atrasado' : k <= 1 ? 'atencao' : undefined,
        ref: n.id,
        hoje: false,
        ord: 2,
      });
    });

  /* o carro: o que vence dentro do aviso do item (o que já venceu é uma linha de "Para hoje" em Finanças) */
  const car = carroDe(e.carros);
  if (car && e.dinheiro && (!car.private || car.created_by === c.eu))
    for (const it of itensDo(car, e.itensCarro)) {
      const n = proximaVez(it, car, e.abastecimentos, e.itensCarro, hoje);
      if (!n?.vence || n.dias == null || n.dias <= 0 || n.dias > Math.max(Number(it.warn_days ?? 7), 0)) continue;
      out.push({ id: 'c' + it.id, k: 'carro', texto: it.title, sub: `${veiculo(car).nome} · ${detalheDoItem(it, n)[0]}`, ref: it.id, hoje: false, ord: 2 });
    }

  /* pediram para você ver um gasto ou uma conta (trava quem pediu); a resposta ao seu pedido só avisa */
  if (e.dinheiro && !e.solo)
    for (const r of e.revs ?? [])
      out.push({ id: 'r' + r.t + r.id, k: 'revisao', texto: r.texto, sub: r.sub, quem: r.quem, rev: { t: r.t, id: r.id, responder: r.responder }, hoje: false, ord: r.responder ? 1 : 3 });

  /* filmes: responder se vai à sessão de hoje; senão, dar nota ao que viram ontem ou hoje */
  const sessao = proximas(e.filmes, agora).find(m => diaLocal(m.session_at as string) === hoje && minhaParte(m, e.pessoasFilmes, c.eu)?.going == null);
  if (sessao)
    out.push({
      id: 'f' + sessao.id,
      k: 'filme',
      texto: `Sessão ${quando(sessao.session_at as string, hoje)}: ${sessao.title}`,
      sub: 'Você vai?',
      ref: sessao.id,
      hoje: false,
      ord: 3,
      lista: true,
    });
  else {
    const r = semMinhaNota(e.filmes, e.pessoasFilmes, c.eu, hoje).find(m => diasEntre(String(m.watched_on).slice(0, 10), hoje) <= 1);
    if (r) out.push({ id: 'f' + r.id, k: 'filme', texto: `Sua nota para ${r.title}`, ref: r.id, hoje: false, ord: 3 });
  }

  /* a nota da semana: só avisa (semPedido do PWA) */
  /* conta no número do sino só até você abrir o sino depois que ele apareceu (Gus, 02/11); continua na lista até marcar */
  if (e.semana) {
    const { desde } = e.semana;
    out.push({ id: 'sem' + e.semana.w, k: 'semana', texto: e.semana.texto, sub: e.semana.sub, hoje: false, ord: 3, novo: !e.visto || !desde || new Date(e.visto).getTime() < deYmd(desde).getTime() });
  }

  /* a tarefa que alguém da casa passou para você nos últimos 7 dias (só no sino) */
  const desde = agora - DIAS_DO_SINO * 864e5;
  c.tarefas
    .filter(t => t.status === 'open' && t.assigned_to === c.eu && t.created_by && t.created_by !== c.eu && t.created_at && new Date(t.created_at).getTime() >= desde)
    .sort((a, b) => String(b.created_at).localeCompare(String(a.created_at)))
    .forEach(t => {
      const d = diasEntre(hoje, t.due_date);
      out.push({
        id: 't' + t.id,
        k: 'tarefa',
        texto: `${nome(t.created_by as string)} passou “${t.title}” para você`,
        sub: venceu(t, hoje) ? textoVenceu(t.due_date, hoje) : d <= 0 ? 'para hoje' : d === 1 ? 'para amanhã' : `para ${curto(t.due_date)}`,
        quem: t.created_by as string,
        ref: t.id,
        hoje: false,
        ord: 3,
        novo: String(t.created_at) > e.visto,
      });
    });

  return out.sort((a, b) => a.ord - b.ord);
}

/* o número do sino: os pedidos, e as tarefas passadas, a nota da semana e a liga que você ainda não viu */
export const numeroDoSino = (ps: Pedido[]) => ps.filter(p => (p.k !== 'tarefa' && p.k !== 'semana' && p.k !== 'liga') || p.novo).length;
/* o Hoje: o que vence hoje vai inteiro no alto (um só); a linha "Para você responder" aparece quando há outro fora da vista */
export function pedidosDoHoje(ps: Pedido[]) {
  const xs = ps.filter(p => p.k !== 'tarefa' && !p.soSino),
    alto = xs.find(p => p.hoje) ?? null;
  return { alto, resto: xs.filter(p => p !== alto && !p.lista), n: xs.length };
}
