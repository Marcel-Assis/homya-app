/* Parar de… (como o QuitNow e os hábitos ao contrário do Streaks): fumar, refrigerante, delivery. target = os dias sem que a
   pessoa quer alcançar; cfg.since = o dia em que parou; cfg.cost = quanto gastava por dia com isso (opcional). Cada registro
   (goal_entries, amount 1) é uma recaída: a contagem volta a zero naquele dia, sem sumir com o histórico. O que deixou de
   gastar pode ir para um objetivo de juntar dinheiro, em Finanças (a ligação entre Hábitos e Finanças). Sempre só seu. */
import { brl, diasEntre, somarDias } from '@/lib/datas';
import { cfgDe, entradasDe, fmt, nasceu, num, type Ctx, type Habito } from './base';
import { KIT } from './progresso';

export const PARAR = { since: '', cost: 0, saved: 0 };
export const cfgParar = (g: Habito) => cfgDe(g, PARAR);
export const inicioParar = (g: Habito, c: Ctx) => cfgParar(g).since || nasceu(g, c.hoje);

/* as recaídas, da mais nova para a mais velha */
export const recaidas = (g: Habito, c: Ctx) =>
  entradasDe(g, c)
    .filter(e => e.user_id === c.eu)
    .sort((a, b) => b.on_day.localeCompare(a.on_day));

/* as recaídas desde o dia em que parou (mudar a data para depois de uma recaída deixa ela de fora da contagem) */
const recaidasDesde = (g: Habito, c: Ctx) => {
  const ini = inicioParar(g, c);
  return recaidas(g, c).filter(e => e.on_day >= ini);
};

/* dias sem: desde o começo ou desde a última recaída (o dia da recaída não conta) */
export function diasSem(g: Habito, c: Ctx) {
  const r = recaidasDesde(g, c)[0];
  const de = r ? somarDias(r.on_day, 1) : inicioParar(g, c);
  return Math.max(0, diasEntre(de, c.hoje));
}
/* o maior trecho sem recaída */
export function recorde(g: Habito, c: Ctx) {
  const rs = recaidasDesde(g, c)
    .map(e => e.on_day)
    .reverse();
  let de = inicioParar(g, c),
    max = 0;
  for (const d of rs) {
    max = Math.max(max, diasEntre(de, d));
    de = somarDias(d, 1);
  }
  return Math.max(max, diasEntre(de, c.hoje));
}
/* o que deixou de gastar: os dias sem desde o começo (os dias de recaída não contam), menos o que já foi para o objetivo */
export function economia(g: Habito, c: Ctx) {
  const k = cfgParar(g);
  if (!k.cost) return null;
  const total = Math.max(0, diasEntre(inicioParar(g, c), c.hoje) - recaidasDesde(g, c).length) * num(k.cost);
  return { total, livre: Math.max(0, total - num(k.saved)) };
}

/* os marcos do caminho (Gus 21/12/2026, print 5-parar-de aprovado, DEC-M-212): 1, 3, 7, 15, 30, 60 e 90 dias, 6 meses e 1 ano.
   O que falta mostra sempre o próximo marco; no dia de um marco, a página e o Hoje mostram o cartão com Compartilhar */
export const MARCOS = [1, 3, 7, 15, 30, 60, 90, 182, 365] as const;
export const rotuloDoMarco = (m: number) => (m === 182 ? '6 meses' : m === 365 ? '1 ano' : `${fmt(m)} ${m === 1 ? 'dia' : 'dias'}`);
/* o próximo marco depois de n dias (passou de 1 ano, cada ano a mais) */
export const proximoMarco = (n: number) => MARCOS.find(m => m > n) ?? (Math.floor(n / 365) + 1) * 365;
/* o marco a que a pessoa chegou hoje, ou null (1 ano, 2 anos… também contam) */
export function marcoDeHoje(g: Habito, c: Ctx) {
  const n = diasSem(g, c);
  return n > 0 && ((MARCOS as readonly number[]).includes(n) || n % 365 === 0) ? n : null;
}
/* "fumar" de "Parar de fumar": o assunto, para "15 dias sem fumar!" */
export const assuntoDoParar = (titulo: string) => titulo.replace(/^\s*(parar|deixar)\s+de\s+/i, '').trim() || titulo.trim();
const rotuloLongo = (m: number) => (m % 365 === 0 && m > 365 ? `${m / 365} anos` : rotuloDoMarco(m));
/* o cartão do marco: o título, a frase de baixo e o texto que sai ao compartilhar (o valor só se a pessoa deixar) */
export function cartaoDoMarco(g: Habito, c: Ctx, m: number, comValor = true) {
  const E = economia(g, c);
  const prox = proximoMarco(m);
  const titulo = `${rotuloLongo(m)} sem ${assuntoDoParar(g.title)}!`;
  const metade = prox === m * 2 || (m === 15 && prox === 30) ? `Metade do caminho até ${rotuloLongo(prox)}.` : `Próximo marco: ${rotuloLongo(prox)}.`;
  const valor = E && E.total > 0 ? `${brl(E.total)} a mais no bolso.` : '';
  return {
    titulo,
    frase: [metade, valor].filter(Boolean).join(' '),
    texto: [titulo, comValor ? valor : '', 'Contando no Homya: homya.app'].filter(Boolean).join('\n'),
    valor,
    temValor: !!valor,
  };
}

KIT.quit = {
  prog: (g, c) => {
    const T = num(g.target) || 30,
      n = diasSem(g, c),
      E = economia(g, c);
    return {
      cur: n,
      alvo: T,
      pct: Math.min(1, n / T),
      val: `${fmt(n)} ${n === 1 ? 'dia' : 'dias'}`,
      de: `${fmt(T)} dias`,
      log: recaidas(g, c).map(e => ({ id: e.id, uid: e.user_id, v: 1, dia: e.on_day, em: e.created_at, entrada: true })),
      /* o que falta aponta o próximo marco (1, 3, 7, 15, 30…), não só o alvo (DEC-M-212) */
      falta: `faltam ${fmt(proximoMarco(n) - n)} para ${rotuloLongo(proximoMarco(n))}${E ? ` · ${brl(E.total)} a mais no bolso` : ''}`,
    };
  },
  hoje: () => false,
};
