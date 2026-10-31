/* Os widgets da tela inicial do celular (Gus, 31/10): o que cada um mostra, sem tela e sem rede (testado em widgets.test.ts).
   O app monta a "foto" de cada widget com as mesmas regras das abas (o Para hoje, o progresso do hábito, a lista do mercado,
   o que falta pagar) e manda para o celular quando ela muda (Widgets.tsx). O widget roda separado do app e não lê o banco nem
   os tokens: tudo chega pronto aqui, as cores também (as do tema da pessoa, nos dois modos), e o widget só desenha.
   Cada um responde uma pergunta: Hoje (o que eu faço hoje?), Hábito (quanto falta?), Compras (o que comprar?), Dinheiro (quanto falta pagar?). */
import type { Cores } from '@/tema/tokens';
import type { ItemHoje, Resumo } from '@/dados/regras/hoje';
import type { Progresso } from '@/dados/regras/habitos/base';
import { brl, curto, hora } from '@/lib/datas';

/* as cores que o widget usa, tiradas dos tokens (nada de cor fixa): o widget escolhe o modo pelo celular */
export type CoresWidget = {
  fundo: string; texto: string; suave: string; borda: string; trilho: string; destaque: string;
  atrasado: string; atencao: string; feito: string; capa: string; capaTexto: string; b1: string; b2: string; b3: string; b4: string;
};
export type ParDeCores = { claro: CoresWidget; escuro: CoresWidget };
export const coresDoWidget = (c: Cores): CoresWidget => ({
  fundo: c.card, texto: c.foreground, suave: c['muted-foreground'], borda: c.border, trilho: c.muted, destaque: c.primary,
  atrasado: c.destructive, atencao: c.warning, feito: c.success, capa: c.capa, capaTexto: c['capa-texto'],
  b1: c['brilho-1'], b2: c['brilho-2'], b3: c['brilho-3'], b4: c['brilho-4'],
});

/* o endereço que o toque abre (o esquema homya:// do app.json, as rotas do expo-router) */
export const URL = {
  hoje: 'homya:///',
  habito: (id: string) => `homya:///habito/${id}?de=hoje`,
  eu: 'homya:///eu',
  compras: 'homya:///compras',
  dinheiro: 'homya:///dinheiro',
};

export type Estado = 'atrasado' | 'hoje' | 'normal' | 'feito';
export type LinhaW = { t: string; d: string; e: Estado };

/* ---------- Hoje ---------- */
export type FotoHoje = {
  cores: ParDeCores; dia: string; falta: number; feitas: number; total: number; titulo: string; linha: string; venceu: string; proximo: string;
  linhas: LinhaW[]; mais: number; mercado: string; url: string; urlMercado: string;
};
const LINHAS_HOJE = 6;
/* "sex, 31/out": o dia curto no alto do widget */
const SEM = ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sáb'],
  MES = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];
export const diaCurto = (d: Date) => `${SEM[d.getDay()]}, ${d.getDate()}/${MES[d.getMonth()]}`;

/* a linha do widget: o nome e uma informação só (a hora, ou o detalhe da linha do Hoje), com a cor do estado */
function linhaDe(i: ItemHoje): LinhaW {
  const d = i.hora && i.estado !== 'atrasado' ? hora(i.hora) : (i.detalhe[0] ?? '');
  return { t: i.titulo, d, e: i.estado };
}
/* o que ainda pede você (o Para hoje sem o compromisso e o filme, que só lembram) primeiro; os feitos de hoje não entram */
export function fotoHoje(x: { itens: ItemHoje[]; resumo: Resumo; titulo: string; linha: string; mercado: string | null; cores: ParDeCores; agora: Date }): FotoHoje {
  const { itens, resumo: R } = x;
  const linhas = itens.slice(0, LINHAS_HOJE).map(linhaDe);
  return {
    cores: x.cores,
    dia: diaCurto(x.agora),
    falta: Math.max(0, R.total - R.feitas),
    feitas: R.feitas,
    total: R.total,
    titulo: x.titulo,
    linha: x.linha,
    venceu: R.venceu ? `${R.venceu} ${R.venceu === 1 ? 'venceu' : 'venceram'}` : '',
    proximo: R.proxima ? `${R.proxima.titulo}, ${hora(R.proxima.hora!)}` : '',
    linhas,
    mais: Math.max(0, itens.length - linhas.length),
    mercado: x.mercado ?? '',
    url: URL.hoje,
    urlMercado: URL.compras,
  };
}

/* ---------- Hábito ---------- */
export type HabitoW = { id: string; nome: string; texto: string; pct: number; feito: boolean; url: string };
export type FotoHabito = { cores: ParDeCores; principal: HabitoW | null; outros: HabitoW[]; url: string };
/* o widget mostra o progresso; o toque abre a página do hábito, onde está o toque do dia (+ copo, Fiz hoje). Marcar no próprio
   widget fica para depois: quem grava no banco é o app, e o widget roda sem ele */
export function habitoW(g: { id: string; title: string }, P: Pick<Progresso, 'pct' | 'val' | 'de' | 'falta'>): HabitoW {
  const feito = P.pct >= 1;
  return {
    id: g.id,
    nome: g.title,
    texto: feito ? 'feito' : P.de ? `${P.val} de ${P.de}` : P.falta || P.val,
    pct: Math.max(0, Math.min(1, P.pct || 0)),
    feito,
    url: URL.habito(g.id),
  };
}
/* o principal é o primeiro que ainda pede algo hoje (a ordem do Hoje); os outros, até 3, para o widget médio e o do Android */
export function fotoHabito(hs: HabitoW[], cores: ParDeCores): FotoHabito {
  const principal = hs.find(h => !h.feito) ?? hs[0] ?? null;
  return { cores, principal, outros: hs.slice(0, 3), url: principal ? principal.url : URL.eu };
}

/* ---------- Compras ---------- */
export type FotoCompras = { cores: ParDeCores; n: number; itens: string[]; mais: number; url: string };
const ITENS_COMPRAS = 6;
export function fotoCompras(lista: { title: string; checked: boolean }[], cores: ParDeCores): FotoCompras {
  const falta = lista.filter(i => !i.checked);
  const itens = falta.slice(0, ITENS_COMPRAS).map(i => i.title);
  return { cores, n: falta.length, itens, mais: falta.length - itens.length, url: URL.compras };
}
export const itensTexto = (n: number) => `${n} ${n === 1 ? 'item' : 'itens'}`;

/* ---------- Dinheiro ---------- */
export type FotoDinheiro = { cores: ParDeCores; valor: string; contas: string; urgente: string; atrasada: boolean; tudoPago: boolean; url: string };
/* a tela inicial fica à vista de quem pega o celular: sem a chave "Mostrar valores no widget" (Ajustes), o valor vai escondido */
export const ESCONDIDO = 'R$ •••';
export function fotoDinheiro(
  x: { falta: number; n: number; velhas: { titulo: string; venc: string }[]; abertas: { titulo: string; venc: string }[]; mostrar: boolean; hoje: string },
  cores: ParDeCores,
): FotoDinheiro {
  const v = x.velhas[0],
    a = x.abertas[0];
  /* a conta que mais pede atenção: a que venceu, senão a próxima a vencer */
  const urgente = v
    ? `${v.titulo} venceu ${curto(v.venc)}`
    : a
      ? `${a.titulo} ${a.venc === x.hoje ? 'vence hoje' : `vence ${curto(a.venc)}`}`
      : '';
  return {
    cores,
    valor: x.mostrar ? brl(x.falta).replace(/,00$/, '') : ESCONDIDO,
    contas: x.n ? `${x.n} ${x.n === 1 ? 'conta' : 'contas'} no mês` : 'Tudo pago no mês',
    urgente,
    atrasada: !!v || (!!a && a.venc < x.hoje),
    tudoPago: !x.n,
    url: URL.dinheiro,
  };
}
