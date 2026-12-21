/* Os widgets da tela inicial do celular (Gus, 31/10; na Homya Seda e com o foco na casa, Gus 05/12/2026, prints em
   project-files/homya-widgets-seda/v1): o que cada um mostra, sem tela e sem rede (testado em widgets.test.ts).
   O app monta a "foto" de cada widget com as mesmas regras das abas (a agenda do Hoje, as contas do Dinheiro, a lista do mercado,
   o progresso do hábito) e manda para o celular quando ela muda (Widgets.tsx). O widget roda separado do app e não lê o banco nem
   os tokens: tudo chega pronto aqui, as cores também (as da Seda, na cor da casa, nos dois modos), e o widget só desenha.
   Cada um responde uma pergunta: Hoje (o que eu faço hoje?), Contas da casa (quanto falta pagar e quem paga?), Mercado (o que
   comprar?), Hábitos (quanto falta?). O toque abre o app no lugar. Desde 21/12/2026 (Gus, DEC-M-214) as tarefas do Hoje têm o círculo
   de marcar: o widget risca na hora e guarda a marca (marcadas.ts), e o app grava pela fila quando abrir. Os botões Tarefa, Gasto e
   Compra (e o widget Adicionar) abrem a janela Adicionar no tipo (homya:///adicionar?tipo=..., a janela rápida do + rápido). */
import { COR_DA_CASA_PADRAO, coresSeda, luzDoFundo, type CorDaCasa, type ModoSeda } from '@/tema/seda';
import type { ItemHoje, Resumo } from '@/dados/regras/hoje';
import type { Progresso } from '@/dados/regras/habitos/base';
import { categoriaDoItem, colunaDaHora, segmentos, type CategoriaSeda, type TomSeda } from '@/dados/regras/hojeSeda';
import { brl, hojeStr, hora } from '@/lib/datas';
import type { MarcaW } from './marcadas';

/* as cores que o widget usa, tiradas da Seda (nada de cor fixa): o widget escolhe o modo pelo celular.
   luz e brilho são a luz da cor da casa que vaza de um canto (só no iPhone: o Android não faz degradê no widget): luz é o corpo da
   dobra, brilho é a viva misturada de leve sobre ele, fraca o bastante para o texto suave continuar AA em cima (widgets.test.ts confere) */
export type CoresWidget = {
  fundo: string; texto: string; suave: string; linha: string; barra: string; marca: string; superficie: string;
  ok: string; okFundo: string; alerta: string; alertaFundo: string; erro: string; erroFundo: string;
  casa: string; limpeza: string; compras: string; servicos: string; transporte: string; saude: string; lazer: string; outros: string;
  m1: string; m1Texto: string; m2: string; m2Texto: string; luz: string; brilho: string;
  /* o fundo do widget do Android: a mesma luz, numa imagem pronta (o Android não faz degradê no widget), na cor da casa e no modo
     (assets/widgets/android, gerador em scripts/widgets-android); o widget junta _largo ou _quadrado */
  fundoAndroid: string;
};
export type ParDeCores = { claro: CoresWidget; escuro: CoresWidget };
/* a força do brilho no canto: baixa de propósito, a luz aparece "sem querer" (DEC-M-020) */
/* no claro a dobra vai a um terço: o texto suave e o vermelho, pequenos, precisam de 4,5:1 em cima dela */
export const FORCA_DA_LUZ: Record<ModoSeda, { dobra: number; viva: number }> = { escuro: { dobra: 1, viva: 0.25 }, claro: { dobra: 0.35, viva: 0.1 } };
/* a cor a por cima da b, com a força f (0 a 1), em hex opaco: o widget não sabe pousar cor translúcida sobre o fundo dele */
export function misturar(a: string, b: string, f: number) {
  const rgb = (h: string) => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
  const [x, y] = [rgb(a), rgb(b)];
  return '#' + x.map((v, i) => Math.round(v * f + y[i] * (1 - f)).toString(16).padStart(2, '0')).join('').toUpperCase();
}
export function coresDoWidget(modo: ModoSeda, cor?: CorDaCasa): CoresWidget {
  const c = coresSeda(modo, cor),
    l = luzDoFundo(modo, cor),
    F = FORCA_DA_LUZ[modo],
    dobra = misturar(l.media, c.fundo, F.dobra);
  return {
    fundo: c.fundo, texto: c.texto, suave: c['texto-suave'], linha: c.linha, barra: c.barra, marca: c.marca, superficie: c.superficie,
    ok: c.ok, okFundo: c['ok-fundo'], alerta: c.alerta, alertaFundo: c['alerta-fundo'], erro: c.erro, erroFundo: c['erro-fundo'],
    casa: c['cat-casa'], limpeza: c['cat-limpeza'], compras: c['cat-compras'], servicos: c['cat-servicos'],
    transporte: c['cat-transporte'], saude: c['cat-saude'], lazer: c['cat-lazer'], outros: c['cat-outros'],
    m1: c['morador-1'], m1Texto: c['morador-1-texto'], m2: c['morador-2'], m2Texto: c['morador-2-texto'],
    luz: dobra, brilho: misturar(l.viva, dobra, F.viva),
    fundoAndroid: `widget_fundo_${cor ?? COR_DA_CASA_PADRAO}_${modo}`,
  };
}
export const paresDeCores = (cor?: CorDaCasa): ParDeCores => ({ claro: coresDoWidget('claro', cor), escuro: coresDoWidget('escuro', cor) });

/* a tela inicial fica à vista de quem pega o celular: com "Esconder valores no widget" ligada (Ajustes), os valores vão assim */
export const ESCONDIDO = 'R$ •••';

/* o endereço que o toque abre (o esquema homya:// do app.json, as rotas do expo-router) */
export const URL = {
  hoje: 'homya:///',
  pedir: 'homya:///pedir',
  habito: (id: string) => `homya:///habito/${id}?de=hoje`,
  eu: 'homya:///eu',
  compras: 'homya:///compras',
  dinheiro: 'homya:///dinheiro',
  /* a janela Adicionar já no tipo (src/app/(abas)/adicionar.tsx) */
  adicionar: (tipo: 'tarefa' | 'gasto' | 'compra') => `homya:///adicionar?tipo=${tipo}`,
};
export type UrlsAdicionar = { tarefa: string; gasto: string; compra: string };
export const URLS_ADICIONAR: UrlsAdicionar = { tarefa: URL.adicionar('tarefa'), gasto: URL.adicionar('gasto'), compra: URL.adicionar('compra') };

/* a cor de cada categoria (a faixa da linha), pelo nome da cor do widget */
export type CatW = 'casa' | 'limpeza' | 'compras' | 'servicos' | 'transporte' | 'saude' | 'lazer' | 'outros';
const CAT: Record<CategoriaSeda, CatW> = {
  'cat-casa': 'casa', 'cat-limpeza': 'limpeza', 'cat-compras': 'compras', 'cat-servicos': 'servicos',
  'cat-transporte': 'transporte', 'cat-saude': 'saude', 'cat-lazer': 'lazer', 'cat-outros': 'outros',
};
/* a linha da agenda no widget: a coluna da esquerda (a hora, ou a sigla e o dia), a faixa da categoria, o nome e um detalhe só;
   o detalhe vai em vermelho quando venceu. id: a tarefa que o círculo marca (vazio na conta, no compromisso, na tarefa com tarefas
   dentro e no resto, que não se marcam no widget) */
export type LinhaW = { semana: string; dia: string; cat: CatW; t: string; d: string; venceu: boolean; id: string };

/* "sex, 4 dez": o dia curto no alto do widget; "SEX 4" no pequeno */
const SEM = ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sáb'],
  MES = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];
export const diaCurto = (d: Date) => `${SEM[d.getDay()]}, ${d.getDate()} ${MES[d.getMonth()]}`;
const sigla = (d: Date) => `${SEM[d.getDay()]} ${d.getDate()}`;
const n = (q: number, um: string, varios: string) => `${q} ${q === 1 ? um : varios}`;

/* ---------- Hoje ---------- */
export type FotoHoje = {
  cores: ParDeCores; dia: string; sigla: string; falta: number; feitas: number; total: number; rotulo: string; segs: boolean[];
  titulo: string; linha: string; venceu: string; proximo: string;
  linhas: LinhaW[]; mais: number; amanha: LinhaW[]; url: string; urlPedir: string;
  /* o dia da foto (o toque no círculo guarda esse dia se o widget não souber a data) e as marcas feitas no widget que o app ainda não
     gravou (o app manda vazio, ou as que ainda esperam o banco: o widget junta as novas aqui) */
  data: string; marcadas: MarcaW[]; urlNovo: UrlsAdicionar;
};
const LINHAS_HOJE = 6,
  LINHAS_AMANHA = 2;

/* o detalhe da linha: o valor da conta, "sua vez", senão o primeiro detalhe que não seja a hora (ela já está na coluna) */
/* o valor da conta: na moeda dela quando não é real (como no Hoje do app) e escondido com "Esconder valores no widget" */
const MOEDA: Record<string, string> = { USD: 'US$', EUR: '€' };
function valorDaConta(i: Extract<ItemHoje, { tipo: 'conta' }>, mostrar: boolean) {
  if (i.valor == null) return null;
  if (!mostrar) return ESCONDIDO;
  const v = brl(i.valor);
  return (i.est ? '~' : '') + (i.moeda && MOEDA[i.moeda] ? v.replace('R$', MOEDA[i.moeda]) : v);
}
function linhaDe(i: ItemHoje, eu: string | null, comCasa: boolean, mostrar: boolean): LinhaW {
  const venceuEm = i.estado === 'atrasado' && (i.tipo === 'tarefa' || i.tipo === 'bloco') ? i.t.due_date : null;
  const col = colunaDaHora(i.hora, venceuEm);
  const minha = (i.tipo === 'tarefa' || i.tipo === 'bloco') && !!eu && i.t.assigned_to === eu;
  const valor = i.tipo === 'conta' ? valorDaConta(i, mostrar) : null;
  const resto = i.detalhe.filter(d => !i.hora || (d !== i.hora && d !== hora(i.hora.slice(0, 5))));
  const d = [valor, minha && comCasa ? 'sua vez' : null, ...resto].filter(Boolean).slice(0, 2).join(' · ');
  return { semana: col.semana, dia: col.dia, cat: CAT[categoriaDoItem(i)], t: i.titulo, d, venceu: i.estado === 'atrasado', id: i.tipo === 'tarefa' ? i.t.id : '' };
}
export type AmanhaW = { titulo: string; tipo: 'tarefa' | 'conta' | 'compromisso'; detalhe: string; hora: string | null };
const linhaAmanha = (a: AmanhaW): LinhaW => {
  const col = colunaDaHora(a.hora);
  /* a hora já está na coluna: sai do detalhe */
  const d = a.hora && a.detalhe === hora(a.hora.slice(0, 5)) ? '' : a.detalhe;
  return { semana: col.semana, dia: col.dia, cat: a.tipo === 'conta' ? 'casa' : a.tipo === 'tarefa' ? 'limpeza' : 'servicos', t: a.titulo, d, venceu: false, id: '' };
};

/* o que ainda pede você, na ordem da agenda do Hoje (o que venceu primeiro); os feitos de hoje não entram */
export function fotoHoje(x: {
  itens: ItemHoje[]; resumo: Resumo; titulo: string; linha: string; cores: ParDeCores; agora: Date;
  eu?: string | null; comCasa?: boolean; amanha?: AmanhaW[]; comIA?: boolean;
  /* false com "Esconder valores no widget" ligada: o valor da conta na agenda vai escondido, como no widget das contas */
  mostrar?: boolean;
  /* as marcas do widget que ainda esperam o banco (Widgets.tsx): seguem riscadas até o app gravar */
  marcadas?: MarcaW[];
}): FotoHoje {
  const { itens, resumo: R } = x;
  const linhas = itens.slice(0, LINHAS_HOJE).map(i => linhaDe(i, x.eu ?? null, !!x.comCasa, !!x.mostrar));
  const total = R.total,
    feitas = Math.min(R.feitas, total);
  return {
    cores: x.cores,
    dia: diaCurto(x.agora),
    sigla: sigla(x.agora),
    falta: Math.max(0, total - feitas),
    feitas,
    total,
    rotulo: !total ? '' : feitas >= total ? 'Tudo feito' : `${feitas} de ${total} ${total === 1 ? 'feita' : 'feitas'}`,
    segs: segmentos(feitas, total),
    titulo: x.titulo,
    linha: x.linha,
    venceu: R.venceu ? `${R.venceu} ${R.venceu === 1 ? 'venceu' : 'venceram'}` : '',
    proximo: R.proxima ? `${R.proxima.titulo}, ${hora(R.proxima.hora!)}` : '',
    linhas,
    mais: Math.max(0, itens.length - linhas.length),
    amanha: (x.amanha ?? []).slice(0, LINHAS_AMANHA).map(linhaAmanha),
    url: URL.hoje,
    /* o "Peça ao Homya…" do widget grande: só com a IA liberada para a pessoa (sem ela, a linha não aparece) */
    urlPedir: x.comIA ? URL.pedir : '',
    data: hojeStr(x.agora),
    marcadas: x.marcadas ?? [],
    urlNovo: URLS_ADICIONAR,
  };
}

/* ---------- Adicionar (o widget pequeno só com os três botões) ---------- */
export type FotoAdicionar = { cores: ParDeCores; urls: UrlsAdicionar };
export const fotoAdicionar = (cores: ParDeCores): FotoAdicionar => ({ cores, urls: URLS_ADICIONAR });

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

/* ---------- Mercado ---------- */
export type FotoCompras = { cores: ParDeCores; n: number; itens: string[]; mais: number; estimativa: string; url: string };
const ITENS_COMPRAS = 6;
/* estimativa: o que deve dar, pelos últimos preços (a mesma conta da linha do mercado no Hoje); sem nenhum preço conhecido, vazio */
export function fotoCompras(lista: { title: string; checked: boolean }[], cores: ParDeCores, estimativa?: { total: number; conhecidos: number } | null): FotoCompras {
  const falta = lista.filter(i => !i.checked);
  const itens = falta.slice(0, ITENS_COMPRAS).map(i => i.title);
  const est = estimativa && estimativa.conhecidos && falta.length ? `uns ${brl(Math.round(estimativa.total)).replace(/,00$/, '')}` : '';
  return { cores, n: falta.length, itens, mais: falta.length - itens.length, estimativa: est, url: URL.compras };
}
export const itensTexto = (q: number) => n(q, 'item', 'itens');

/* ---------- Contas da casa (o widget "Dinheiro") ---------- */
export type QuemW = { nome: string; n: 1 | 2 };
export type ContaW = { semana: string; dia: string; t: string; d: string; venceu: boolean; quem: QuemW | null };
export type FotoDinheiro = {
  cores: ParDeCores; mes: string; valor: string; pilula: { tom: TomSeda; texto: string } | null; contagem: string;
  proxima: ContaW | null; urgente: string; pagou: string; acerto: string; tudoPago: boolean; url: string;
};
const SIGLAS = ['DOM', 'SEG', 'TER', 'QUA', 'QUI', 'SEX', 'SÁB'];
const coluna = (venc: string) => {
  const [a, m, d] = venc.slice(0, 10).split('-').map(Number);
  return { semana: SIGLAS[new Date(a, m - 1, d).getDay()], dia: String(d) };
};
const quando = (dia: string, hoje: string) => {
  const dias = Math.round((Date.parse(hoje.slice(0, 10)) - Date.parse(dia.slice(0, 10))) / 864e5);
  return dias <= 0 ? 'hoje' : dias === 1 ? 'ontem' : `há ${dias} dias`;
};
export function fotoDinheiro(
  x: {
    falta: number; n: number; mes: string; pagas: number;
    velhas: { titulo: string; venc: string; quem?: QuemW | null }[];
    abertas: { titulo: string; venc: string; valor?: number | null; quem?: QuemW | null }[];
    /* a última conta paga por outra pessoa da casa nos últimos 7 dias (o aviso que o casal que testou elogiou) */
    pagou?: { nome: string; titulo: string; dia: string } | null;
    /* quem deve a quem, já na frase do seu lado ("Marcel te deve"), e quanto */
    acerto?: { frase: string; v: number } | null;
    mostrar: boolean; hoje: string;
  },
  cores: ParDeCores,
): FotoDinheiro {
  const v = x.velhas[0],
    a = x.abertas[0];
  const vencida = !!v || (!!a && a.venc < x.hoje);
  const total = x.n + x.pagas;
  const atrasadas = x.velhas.length + x.abertas.filter(o => o.venc < x.hoje).length;
  const pilula: FotoDinheiro['pilula'] = !total ? null : atrasadas ? { tom: 'erro', texto: n(atrasadas, 'atrasada', 'atrasadas') } : !x.n ? { tom: 'ok', texto: 'tudo pago' } : { tom: 'ok', texto: 'em dia' };
  const urgente = v ? `${v.titulo} venceu ${quando(v.venc, x.hoje)}` : a ? `${a.titulo} ${a.venc === x.hoje ? 'vence hoje' : a.venc < x.hoje ? `venceu ${quando(a.venc, x.hoje)}` : `vence dia ${Number(a.venc.slice(8, 10))}`}` : '';
  const prox = v ?? a;
  const valor = (q: number) => (x.mostrar ? brl(q).replace(/,00$/, '') : ESCONDIDO);
  return {
    cores,
    mes: x.mes,
    valor: valor(x.falta),
    pilula,
    contagem: !total ? 'Nenhuma conta no mês' : `${x.pagas} de ${n(total, 'conta paga', 'contas pagas')}`,
    proxima: prox
      ? {
          ...coluna(prox.venc),
          t: prox.titulo,
          d: urgente.slice(prox.titulo.length + 1),
          venceu: vencida,
          quem: prox.quem ?? null,
        }
      : null,
    urgente,
    pagou: x.pagou ? `${x.pagou.titulo}: paga por ${x.pagou.nome} · ${quando(x.pagou.dia, x.hoje)}` : '',
    acerto: x.acerto ? `${x.acerto.frase} ${valor(x.acerto.v)}` : '',
    tudoPago: !x.n,
    url: URL.dinheiro,
  };
}
