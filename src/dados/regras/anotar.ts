/* O Anotar (o + do menu), sem tela e sem rede (testado em __tests__/anotar.test.ts). Como o campo Anotar do PWA (js/anotar.js):
   separa o texto em partes (vírgula, ";", quebra de linha e " e "), adivinha o tipo de cada uma (conta, compromisso, compra
   ou tarefa) e tira do texto o que entendeu (dia, hora, valor, quantidade). A pessoa vê o que foi entendido e troca o tipo
   num toque antes de gravar: tarefa, compra, conta, compromisso, gasto do dia a dia, abastecimento (só com carro) e registro num
   dos seus hábitos ("comi uma coxinha", "corri 5 km": a leitura mora em habitos/anotar.ts e chega pelo Contexto) e anotação
   ("ideia: festa surpresa", "nota: …": só sua, em Anotações; o prefixo no começo guarda o texto inteiro, como no PWA). */
import type { Ajuste, LeituraHabito } from './habitos/anotar';
import { NOTA_MAX } from './notas';
import { brl, curto, deYmd, diaFalado, diasNoMes, hojeStr, hora, mesChave, somarDias, somarMeses } from '@/lib/datas';

export type TipoParte = 'tarefa' | 'compra' | 'conta' | 'compromisso' | 'gasto' | 'abastecer' | 'habito' | 'nota';
export const TIPOS: [TipoParte, string][] = [
  ['tarefa', 'Tarefa'],
  ['compra', 'Compra'],
  ['conta', 'Conta'],
  ['compromisso', 'Compromisso'],
  ['gasto', 'Gasto'],
  ['abastecer', 'Abastecer'],
  ['habito', 'Hábito'],
  ['nota', 'Anotação'],
];
/* os tipos que a pessoa pode trocar: Abastecer só com carro cadastrado; Hábito só quando a parte entra num dos seus hábitos */
export const tiposDe = (ctx: Contexto, bruto?: string) =>
  TIPOS.filter(t => (t[0] !== 'abastecer' || !!ctx.carro) && (t[0] !== 'habito' || (bruto != null && !!ctx.habito?.(bruto))));
export const MAX_PARTES = 12;

export type Parte =
  | { tipo: 'tarefa'; bruto: string; titulo: string; dia: string; hora: string | null; repete: number | null; detalhe: string }
  | { tipo: 'compra'; bruto: string; titulo: string; qtd: string; detalhe: string; ja: boolean }
  | { tipo: 'conta'; bruto: string; titulo: string; valor: number | null; diaVence: number; inicio: string; detalhe: string; ja: boolean; umaVez?: boolean }
  | { tipo: 'compromisso'; bruto: string; titulo: string; dia: string; hora: string | null; detalhe: string }
  | { tipo: 'gasto'; bruto: string; titulo: string; valor: number | null; dia: string; detalhe: string }
  /* combustivel: g gasolina · e etanol · d diesel; preco: o do litro (dos litros escritos ou do último abastecimento) */
  | { tipo: 'abastecer'; bruto: string; titulo: string; combustivel: string; valor: number | null; litros: number | null; preco: number | null; detalhe: string }
  /* h: em qual hábito entra e o quê (habitos/anotar.ts); ja: o hábito já marcado hoje, ou a noite já anotada */
  | { tipo: 'habito'; bruto: string; titulo: string; detalhe: string; ja: boolean; h: LeituraHabito }
  /* titulo: a primeira linha da anotação; texto: o que ela guarda (sem o "ideia:") */
  | { tipo: 'nota'; bruto: string; titulo: string; texto: string; detalhe: string };

/* o que a casa já tem, para não repetir e para reconhecer produtos */
/* carro: o carro da casa, com o combustível mais usado e o preço do litro de cada um no último abastecimento */
/* habito: a leitura da parte nos seus hábitos ativos (lerHabito com o Ctx dos hábitos), ou null */
export type Contexto = {
  lista: string[];
  frequentes: string[];
  contas?: string[];
  carro?: { combustivel: string; preco: (f: string) => number } | null;
  habito?: (bruto: string, aj?: Ajuste) => LeituraHabito | null;
};

/* sem acento e em minúsculas, do mesmo tamanho (as posições valem no texto original) */
export const dobrar = (s: string) => s.split('').map(c => c.normalize('NFD')[0] || c).join('').toLowerCase();
/* chave do produto (pkey do PWA): "Ovos" = "ovo", "Molho de tomate" = "molho tomate" */
const sing = (w: string) =>
  w.length < 4 ? w : /(oes|aes|aos)$/.test(w) ? w.slice(0, -3) + 'ao' : /[aeo]is$/.test(w) && w.length > 4 ? w.slice(0, -2) + 'l' : /[rz]es$/.test(w) ? w.slice(0, -2) : /[aeiou]s$/.test(w) ? w.slice(0, -1) : w;
export const chaveProduto = (t: string) =>
  dobrar(String(t).trim()).replace(/\s+/g, ' ').replace(/[-–]/g, ' ').split(' ').filter(w => w && !['de', 'da', 'do', 'das', 'dos', 'e'].includes(w)).map(sing).join(' ');
const maiuscula = (s: string) => (s ? s[0].toUpperCase() + s.slice(1) : s);

/* o dicionário das seções do mercado do PWA (AISLES em js/shop.js), só para saber se é produto */
const PRODUTOS = new Set(
  [
    'fruta, legume, verdura, banana, maçã, laranja, limão, mamão, melão, melancia, abacaxi, uva, morango, manga, pera, abacate, goiaba, maracujá, kiwi, tangerina, mexerica, coco, tomate, cebola, alho, batata, batata doce, cenoura, beterraba, abóbora, abobrinha, chuchu, pepino, pimentão, berinjela, quiabo, mandioca, aipim, inhame, alface, rúcula, agrião, couve, repolho, brócolis, couve-flor, espinafre, salsinha, cebolinha, coentro, cheiro verde, hortelã, manjericão, gengibre, milho verde',
    'pão, pão francês, pão de forma, bisnaguinha, torrada, bolo, rosca, croissant, broa',
    'carne, carne moída, frango, peito de frango, coxa, sobrecoxa, filé, peixe, tilápia, salmão, camarão, bacalhau, linguiça, calabresa, salsicha, bacon, costela, picanha, alcatra, patinho, acém, músculo, contrafilé, maminha, fraldinha, lombo, pernil, bisteca, carne seca',
    'leite, leite em pó, iogurte, queijo, queijo ralado, mussarela, muçarela, parmesão, requeijão, manteiga, margarina, presunto, mortadela, salame, peito de peru, ovo',
    'arroz, feijão, macarrão, massa, espaguete, farinha, farinha de trigo, farinha de mandioca, farofa, fubá, tapioca, aveia, granola, cereal, açúcar, adoçante, sal, óleo, azeite, vinagre, café, chá, achocolatado, chocolate, leite condensado, creme de leite, molho de tomate, extrato de tomate, ketchup, maionese, mostarda, tempero, caldo, orégano, fermento, gelatina, biscoito, bolacha, pipoca, amendoim, atum, sardinha, milho, ervilha, azeitona, miojo, lentilha, grão de bico, geleia, mel',
    'água, água de coco, refrigerante, coca-cola, guaraná, suco, cerveja, vinho, energético',
    'sorvete, pizza, lasanha, nuggets, pão de queijo, açaí, hambúrguer, gelo',
    'detergente, sabão, sabão em pó, sabão líquido, amaciante, alvejante, água sanitária, desinfetante, multiuso, esponja, saco de lixo, papel toalha, guardanapo, papel alumínio, vassoura, rodo, álcool',
    'papel higiênico, sabonete, shampoo, xampu, condicionador, creme dental, pasta de dente, escova de dente, fio dental, desodorante, absorvente, fralda, lenço umedecido, algodão, cotonete, protetor solar, hidratante',
    'ração, areia de gato, petisco',
  ]
    .join(',')
    .split(',')
    .map(chaveProduto),
);
const ehProduto = (titulo: string, ctx: Contexto) => {
  const k = chaveProduto(titulo);
  if (!k) return false;
  if (PRODUTOS.has(k) || [...PRODUTOS].some(p => k.startsWith(p + ' '))) return true;
  return ctx.frequentes.some(f => chaveProduto(f) === k);
};

/* ---------- separar ---------- */
const DS = '(?:domingo|segunda|terca|quarta|quinta|sexta|sabado|dom|seg|ter|qua|qui|sex|sab)(?:-feira)?s?';
const SO_DIAS = new RegExp(`^${DS}(?:\\s*(?:,|\\se)\\s*${DS})*$`);
/* "ideia: …", "nota: …", "anotação: …" (o travessão longo também: o iPhone troca "--" por "—"); sem nada depois, não é anotação */
export const PREFIXO_NOTA = /^\s*(?:ideia|nota|anota(?:r|[cç][aã]o))\s*[:\-–—]\s*/i;
export const ehNota = (bruto: string) => PREFIXO_NOTA.test(bruto) && !!bruto.replace(PREFIXO_NOTA, '').trim();

export function separar(texto: string) {
  /* com o prefixo no começo, o texto inteiro é uma anotação só ("ideia: festa, balões e bolo"); "ideia:" sozinho não grava nada */
  if (ehNota(texto)) return [String(texto).trim()];
  if (PREFIXO_NOTA.test(texto)) return [];
  const xs = String(texto || '').split(/(,(?!\d)|;|\n|\s+e\s+)/i);
  const out: string[] = [];
  for (let i = 0; i < xs.length; i += 2) {
    const p = xs[i].trim(), sep = xs[i - 1] || '';
    if (!p) continue;
    if (out.length && /\se\s/i.test(sep) && /^meia(?![a-z])/i.test(dobrar(p))) {
      out[out.length - 1] += ` e ${p}`; // "1 hora e meia" continua junto
      continue;
    }
    if (out.length && SO_DIAS.test(dobrar(p))) {
      out[out.length - 1] += `${/,/.test(sep) ? ',' : ' e'} ${p}`; // "seg, qua e sex" continua junto
      continue;
    }
    out.push(p);
  }
  return out.slice(0, MAX_PARTES);
}

/* ---------- quando: dia, hora e repetição escritos no texto ---------- */
const WD: Record<string, number> = { domingo: 0, segunda: 1, terca: 2, quarta: 3, quinta: 4, sexta: 5, sabado: 6 };
const B = '(?<![a-z0-9])', E = '(?![a-z0-9])';
type Quando = { titulo: string; dia: string | null; hora: string | null; repete: number | null; partes: string[] };
export function lerQuando(texto: string, hoje = hojeStr()): Quando {
  let q = dobrar(texto);
  const cortes: [number, number][] = [];
  const pegar = (re: RegExp, fn: (m: RegExpMatchArray) => boolean) => {
    const m = q.match(re);
    if (!m || m.index == null || !fn(m)) return;
    cortes.push([m.index, m.index + m[0].length]);
    q = q.slice(0, m.index) + ' '.repeat(m[0].length) + q.slice(m.index + m[0].length);
  };
  let dia: string | null = null, hr: string | null = null, repete: number | null = null;
  const partes: string[] = [];
  // "2h" sozinho é duração ("Estudar 2h"): sem "às" nem minutos, só vira horário a partir das 5h
  pegar(new RegExp(`${B}(as\\s+)?(\\d{1,2})(?:h(\\d{2})?|:(\\d{2})h?)${E}`), m => {
    const h = +m[2], mi = +(m[3] || m[4] || 0);
    if (h > 23 || mi > 59 || (!m[1] && !m[3] && !m[4] && h < 5)) return false;
    hr = `${String(h).padStart(2, '0')}:${String(mi).padStart(2, '0')}`;
    return true;
  });
  pegar(new RegExp(`${B}(?:todos\\s+os\\s+dias|todo\\s+dia|diariamente)${E}`), () => ((repete = 1), true));
  pegar(new RegExp(`${B}(?:toda\\s+semana|todas\\s+as\\s+semanas|semanalmente)${E}`), () => ((repete = 7), true));
  pegar(new RegExp(`${B}toda\\s+(domingo|segunda|terca|quarta|quinta|sexta|sabado)(?:-feira)?${E}`), m => {
    repete = 7;
    dia = somarDias(hoje, (WD[m[1]] - deYmd(hoje).getDay() + 7) % 7);
    return true;
  });
  pegar(new RegExp(`${B}depois\\s+de\\s+amanha${E}`), () => ((dia = somarDias(hoje, 2)), true));
  pegar(new RegExp(`${B}amanha${E}`), () => ((dia = somarDias(hoje, 1)), true));
  pegar(new RegExp(`${B}hoje${E}`), () => ((dia = hoje), true));
  // "Faxina do sábado" é nome, não data
  pegar(new RegExp(`${B}(?<!(?:^|\\s)(?:do|da|de)\\s+)(?:na\\s+|no\\s+|nesta\\s+|neste\\s+|proxim[ao]\\s+)?(domingo|segunda|terca|quarta|quinta|sexta|sabado)(?:-feira)?${E}`), m => {
    if (dia) return false;
    dia = somarDias(hoje, (WD[m[1]] - deYmd(hoje).getDay() + 7) % 7);
    return true;
  });
  pegar(new RegExp(`${B}(?:no\\s+|ate\\s+o\\s+|ate\\s+)?dia\\s+(\\d{1,2})(?:\\/(\\d{1,2}))?${E}|${B}(\\d{1,2})\\/(\\d{1,2})${E}`), m => {
    if (dia) return false;
    const d = +(m[1] || m[3]), mo = +(m[2] || m[4] || 0), agora = deYmd(hoje);
    if (!(d >= 1 && d <= 31) || mo > 12) return false;
    let x: Date;
    if (mo) {
      x = new Date(agora.getFullYear(), mo - 1, d);
      if (x.getDate() !== d) return false;
      if (x < agora) x = new Date(agora.getFullYear() + 1, mo - 1, d);
    } else {
      const k = mesChave(agora), k2 = d < agora.getDate() ? somarMeses(k, 1) : k;
      x = new Date(deYmd(k2).getFullYear(), deYmd(k2).getMonth(), Math.min(d, diasNoMes(k2)));
    }
    dia = `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, '0')}-${String(x.getDate()).padStart(2, '0')}`;
    return true;
  });
  // o título é o texto original sem os pedaços entendidos (e sem preposição solta no fim)
  let t = texto;
  for (const [a, b] of [...cortes].sort((x, y) => y[0] - x[0])) t = t.slice(0, a) + ' ' + t.slice(b);
  t = t.replace(/\s{2,}/g, ' ').replace(/\s+(?:na|no|em|as|às|para|pra|de)\s*$/i, '').trim();
  if (dia) partes.push(maiuscula(diaFalado(dia, hoje)));
  if (hr) partes.push(hora(hr));
  if (repete) partes.push(repete === 1 ? 'todo dia' : 'toda semana');
  return { titulo: maiuscula(t), dia, hora: hr, repete, partes };
}

/* ---------- conta: o valor e o dia ---------- */
const RS = /(?:r\$\s*(\d[\d.]*(?:,\d{1,2})?)|(\d[\d.]*,\d{2})(?!\d)|(\d+(?:[.,]\d+)?)\s*reais)/i;
const SOLTO = /(?:^|\s)(\d+(?:[.,]\d{1,2})?)(?=\s|$)/;
const dinheiro = (s: string) => {
  const v = Number(s.includes(',') ? s.replace(/\./g, '').replace(',', '.') : s);
  return Number.isFinite(v) ? v : null;
};
const CONTA = /\b(luz|energia|enel|light|cemig|copel|cpfl|agua|água|sabesp|cedae|esgoto|internet|net|fibra|wi-?fi|aluguel|condom[ií]nio|financiamento|netflix|spotify|disney|prime|globoplay|youtube|cart[ãa]o|fatura|nubank|celular|tim|vivo|claro|plano de sa[úu]de|unimed|amil|escola|faculdade|curso|mensalidade|iptu|ipva|imposto|darf|boleto|g[áa]s)\b/i;
export function lerConta(bruto: string, hoje = hojeStr()) {
  let t = String(bruto), valor: number | null = null, dia: number | null = null;
  const mv = RS.exec(t);
  if (mv) {
    valor = dinheiro(mv.slice(1).find(Boolean) ?? '');
    t = t.replace(mv[0], ' ');
  }
  const md = /(?:^|\s)(?:tod[oa]\s+)?(?:dia|vence(?:\s+dia)?|vencimento(?:\s+dia)?)\s+(\d{1,2})(?!\d)/i.exec(t);
  if (md && +md[1] >= 1 && +md[1] <= 31) {
    dia = +md[1];
    t = t.replace(md[0], ' ');
  }
  if (valor == null) {
    const n = SOLTO.exec(t);
    if (n) {
      valor = dinheiro(n[1]);
      t = t.replace(n[0], ' ');
    }
  }
  t = t.replace(/^\s*(?:pagar|paga|pago)\s+/i, '').replace(/^\s*(?:a\s+|o\s+)?conta\s+(?:de\s+|da\s+|do\s+)/i, '').replace(/\s+(?:todo\s+m[eê]s|mensal)\s*$/i, '').replace(/\s{2,}/g, ' ').trim();
  // o dia que já passou neste mês é o do mês que vem ("luz dia 10" no dia 18: a próxima é 10/11)
  const h = deYmd(hoje), d = dia ?? h.getDate(), k = mesChave(h), inicio = d < h.getDate() ? somarMeses(k, 1) : k;
  return { titulo: maiuscula(t || bruto.trim()), valor, diaVence: d, inicio };
}

/* ---------- compra: a quantidade ---------- */
const UNID: Record<string, string> = { kg: 'kg', quilo: 'kg', quilos: 'kg', g: 'g', gramas: 'g', l: 'L', litro: 'L', litros: 'L', ml: 'ml', un: 'un', unidade: 'un', unidades: 'un', pacote: 'pct', pacotes: 'pct', pct: 'pct', caixa: 'cx', caixas: 'cx', cx: 'cx', duzia: 'dz', dz: 'dz', lata: 'lata', latas: 'lata' };
export function lerQtd(texto: string) {
  const t = String(texto).replace(/^\s*(?:comprar|compra|pegar|falta|acabou(?:\s+o|\s+a)?)\s+/i, '').trim().replace(/\s+/g, ' ');
  const limpo = (s: string) => maiuscula(s.replace(/^(?:de|da|do|das|dos)\s+/i, '').trim());
  const un = (n: string, w: string) => {
    const u = UNID[dobrar(w).replace(/\.$/, '')];
    if (!u) return null;
    const v = Number(n.replace(',', '.'));
    return u === 'dz' ? `${v * 12} un` : `${n.replace('.', ',')} ${u}`;
  };
  let m = t.match(/^(\d+(?:[.,]\d+)?)\s*([a-zà-ú]+\.?)\s+(.+)$/i); // "2 kg de batata"
  if (m) { const q = un(m[1], m[2]); if (q) return { titulo: limpo(m[3]), qtd: q }; }
  m = t.match(/^(.+?)\s+(\d+(?:[.,]\d+)?)\s*([a-zà-ú]+\.?)$/i); // "arroz 5 kg"
  if (m) { const q = un(m[2], m[3]); if (q) return { titulo: limpo(m[1]), qtd: q }; }
  m = t.match(/^(\d{1,2})(?:\s*[x×])?\s+(\D.*)$/i); // "2 limões"
  if (m && +m[1] > 0) return { titulo: limpo(m[2]), qtd: `${+m[1]} un` };
  m = t.match(/^(.+?)\s+(\d{1,2})$/); // "ovos 30"; "tipo 1" e "fase 2" são nome
  if (m && !/(?:tipo|fase|n|nº|numero|tam|tamanho|modelo|volume)$/i.test(m[1]) && +m[2] > 0) return { titulo: limpo(m[1]), qtd: `${+m[2]} un` };
  return { titulo: limpo(t), qtd: '' };
}

/* ---------- gasto: o valor e o nome ("padaria 12,50", "gastei 30 no uber", "farmácia 47,80 ontem"; anotGasto do PWA) ---------- */
export function lerGasto(bruto: string, hoje = hojeStr()) {
  let t = String(bruto), dia = hoje;
  const mv = RS.exec(t) ?? SOLTO.exec(t);
  const valor = mv ? dinheiro(mv.slice(1).find(Boolean) ?? '') : null;
  if (mv) t = t.replace(mv[0], ' ');
  if (/(?:^|\s)ontem(?![a-zà-ú])/i.test(t)) {
    dia = somarDias(hoje, -1);
    t = t.replace(/(?:^|\s)ontem(?![a-zà-ú])/i, ' ');
  }
  t = t.replace(/^\s*(?:gastei|paguei|gasto)\s+/i, '').replace(/^\s*(?:na|no|em|com|de)\s+/i, '').replace(/\s+(?:na|no|em|com|de)\s*$/i, '').replace(/\s{2,}/g, ' ').trim();
  return { titulo: maiuscula(t) || 'Gasto', valor, dia };
}
/* o que costuma ser gasto do dia a dia (GASTO_CATS do PWA): com um número solto, "uber 25" é gasto, não tarefa */
const GASTO = /(?:^|\s)(?:ifood|restaurante|lanche|padaria|almoco|jantar|pizza|cafe|bar|delivery|rappi|sorvete|acai|uber|99|onibus|metro|estacionamento|pedagio|taxi|passagem|farmacia|remedio|drogaria|cinema|show|ingresso|passeio|roupa|sapato|tenis|presente|loja|shopping|amazon|shopee|gastei|paguei)(?![a-z])/;

/* ---------- abastecer: o valor, o combustível e os litros ("gasolina 200", "abasteci 40 l 240"; anotFuel do PWA) ---------- */
const COMBUSTIVEL = /^(?:abasteci|abastecer|abastecimento|gasolina|etanol|alcool|diesel|posto)(?![a-z])/;
const NOME_COMB: Record<string, string> = { g: 'Gasolina', e: 'Etanol', d: 'Diesel' };
export function lerAbastecer(bruto: string, ctx: Contexto) {
  let t = String(bruto);
  const f = dobrar(t);
  const combustivel = /etanol|alcool/.test(f) ? 'e' : /diesel/.test(f) ? 'd' : /gasolina/.test(f) ? 'g' : (ctx.carro?.combustivel ?? 'g');
  const ml = /(\d+(?:[.,]\d+)?)\s*(?:l|litros?)(?![a-z])/i.exec(t),
    litros = ml ? Number(ml[1].replace(',', '.')) : null;
  if (ml) t = t.replace(ml[0], ' ');
  const mv = RS.exec(t) ?? SOLTO.exec(t),
    valor = mv ? dinheiro(mv.slice(1).find(Boolean) ?? '') : null;
  const doCarro = ctx.carro?.preco(combustivel) || 0;
  const preco = litros && valor ? Math.round((valor / litros) * 1000) / 1000 : doCarro > 0 ? doCarro : null;
  return { titulo: NOME_COMB[combustivel], combustivel, valor, litros: litros || null, preco };
}

/* ---------- o tipo de cada parte ---------- */
const EV = /(?:^|\s)(?:consulta|dentista|medic[oa]|exame|reuniao|aniversario|vacina|entrevista|viagem|visita|casamento|formatura|batizado|terapia|festa)(?![a-z])/;
export function adivinhar(bruto: string, ctx: Contexto, hoje = hojeStr()): TipoParte {
  if (ehNota(bruto)) return 'nota'; // "leite, ideia: festa surpresa": a parte com o prefixo é anotação
  const f = dobrar(bruto);
  const valor = /r\$\s*\d|\d,\d{2}(?!\d)|\d\s*reais/.test(f), num = valor || SOLTO.test(f);
  const diaConta = /(?:^|\s)(?:dia|vence)\s+\d{1,2}(?!\d|\/)/.test(f), pagar = /^(?:pagar|paga|boleto|fatura|conta\s+d[aeo])\s/.test(f);
  const nomeConta = CONTA.test(lerConta(bruto, hoje).titulo);
  const Q = lerQuando(bruto, hoje), quando = !!(Q.dia || Q.hora || Q.repete), mes = /tod[oa]\s+m[eê]s|mensal/.test(f);
  if (ctx.carro && COMBUSTIVEL.test(f) && num && !diaConta && !mes) return 'abastecer';
  if (pagar || (diaConta && (valor || nomeConta)) || (nomeConta && num)) return 'conta';
  if (ctx.habito?.(bruto)) return 'habito'; // "comi uma coxinha", "corri 5 km", "li 20 páginas": verbo de registro, sem reais
  if (!Q.repete && (Q.dia || Q.hora) && EV.test(f)) return 'compromisso';
  // "padaria 12,50": valor sem dia de vencimento nem nome de conta; "uber 25": número solto com palavra de gasto
  if (!diaConta && !mes && (valor || (num && (GASTO.test(f) || COMBUSTIVEL.test(f))))) return 'gasto';
  if (!quando && ehProduto(lerQtd(bruto).titulo, ctx)) return 'compra';
  return 'tarefa';
}

/* ---------- o que cada parte vira ---------- */
/* aj: o que a pessoa mudou na linha do hábito (o hábito, o livro, os números) */
export function parte(bruto: string, tipo: TipoParte, ctx: Contexto, hoje = hojeStr(), aj?: Ajuste): Parte {
  const h = tipo === 'habito' ? ctx.habito?.(bruto, aj) : null;
  if (h) return { tipo: 'habito', bruto, titulo: h.titulo, detalhe: h.detalhe, ja: h.ja, h };
  if (tipo === 'habito') tipo = 'tarefa';
  if (tipo === 'nota') {
    const texto = maiuscula(bruto.replace(PREFIXO_NOTA, '').trim()).slice(0, NOTA_MAX);
    return { tipo, bruto, titulo: texto.split('\n')[0].slice(0, 80), texto, detalhe: 'só você vê, em Anotações' };
  }
  if (tipo === 'compra') {
    const { titulo, qtd } = lerQtd(bruto), ja = ctx.lista.some(x => chaveProduto(x) === chaveProduto(titulo));
    return { tipo, bruto, titulo, qtd, ja, detalhe: ja ? 'já está na lista' : qtd ? `${qtd} na lista` : 'na lista de compras' };
  }
  if (tipo === 'conta') {
    const c = lerConta(bruto, hoje);
    const venc = `${c.inicio.slice(0, 8)}${String(Math.min(c.diaVence, diasNoMes(c.inicio))).padStart(2, '0')}`;
    const ja = (ctx.contas ?? []).some(x => chaveProduto(x) === chaveProduto(c.titulo)); // a "Luz" que já está em Dinheiro não vira outra
    if (ja) return { tipo, bruto, ...c, ja, detalhe: 'já está em Dinheiro' };
    return { tipo, bruto, ...c, ja, detalhe: [c.valor != null ? brl(c.valor) : 'valor a anotar', `vence ${venc === hoje ? 'hoje' : curto(venc)}`].join(' · ') };
  }
  if (tipo === 'gasto') {
    const g = lerGasto(bruto, hoje);
    return { tipo, bruto, ...g, detalhe: [g.valor != null ? brl(g.valor) : 'valor a anotar', g.dia === hoje ? 'hoje' : 'ontem'].join(' · ') };
  }
  if (tipo === 'abastecer') {
    const a = lerAbastecer(bruto, ctx), L = a.valor && a.preco ? a.valor / a.preco : 0;
    const litros = `${L.toLocaleString('pt-BR', { maximumFractionDigits: L < 100 ? 1 : 0 })} L`;
    return { tipo, bruto, ...a, detalhe: [a.valor != null ? brl(a.valor) : 'valor a anotar', L ? litros : 'falta o preço do litro'].join(' · ') };
  }
  const Q = lerQuando(bruto, hoje);
  if (tipo === 'compromisso') {
    const dia = Q.dia ?? hoje;
    return { tipo, bruto, titulo: Q.titulo || maiuscula(bruto.trim()), dia, hora: Q.hora, detalhe: `${diaFalado(dia, hoje)} · ${Q.hora ? hora(Q.hora) : 'o dia todo'}` };
  }
  return {
    tipo, bruto, titulo: Q.titulo || maiuscula(bruto.trim()), dia: Q.dia ?? hoje, hora: Q.hora, repete: Q.repete,
    detalhe: Q.partes.length ? Q.partes.join(' · ') : 'hoje',
  };
}

/* o que falta para gravar a parte, numa frase que diz como escrever (o erro fica embaixo do campo); null: pode gravar */
export function faltaNaParte(p: Parte): string | null {
  if (p.tipo === 'habito') return p.h.falta;
  if (p.tipo === 'gasto' && !(p.valor && p.valor > 0)) return `Escreva quanto foi o gasto, como "${p.titulo.toLowerCase()} 25".`;
  if (p.tipo === 'abastecer' && !(p.valor && p.valor > 0)) return 'Escreva quanto foi o abastecimento, como "gasolina 200".';
  if (p.tipo === 'abastecer' && !(p.preco && p.preco > 0)) return 'Escreva os litros também, como "gasolina 40 l 240": é o primeiro abastecimento.';
  return null;
}

export const lerTexto = (texto: string, ctx: Contexto, hoje = hojeStr()) => separar(texto).map(b => parte(b, adivinhar(b, ctx, hoje), ctx, hoje));

/* o limite do Grátis no Anotar (planFull no anotSave do PWA; Gus, 25/10): a tarefa conta nas tarefas por fazer e o gasto nos
   gastos do mês. folga(k): quantas ainda cabem. Devolve as posições das partes que passam do limite, que ficam de fora
   (o que já existe não conta, porque não é anotado de novo) */
export const LIMITE_DA_PARTE: Partial<Record<TipoParte, string>> = { tarefa: 'tasks', gasto: 'gastos' };
export function foraDoLimite(ps: Parte[], folga: (k: string) => number) {
  const resta = new Map<string, number>(),
    fora = new Set<number>();
  ps.forEach((p, i) => {
    const k = LIMITE_DA_PARTE[p.tipo];
    if (!k || ('ja' in p && p.ja)) return;
    const r = resta.get(k) ?? folga(k);
    if (r <= 0) fora.add(i);
    else resta.set(k, r - 1);
  });
  return fora;
}

/* o que se repete no Grátis (Gus, 02/11: até 3 contas e 3 tarefas que se repetem): a conta e a tarefa com repetição que passam do
   limite entram assim mesmo, só que de uma vez (a conta no mês dela, a tarefa no dia). Devolve as posições dessas partes */
export function deUmaVez(ps: Parte[], folga: (k: string) => number) {
  const resta = new Map<string, number>(),
    uma = new Set<number>();
  ps.forEach((p, i) => {
    const k = p.tipo === 'conta' && !p.ja ? 'bills' : p.tipo === 'tarefa' && p.repete ? 'rotinas' : null;
    if (!k) return;
    const r = resta.get(k) ?? folga(k);
    if (r <= 0) uma.add(i);
    else resta.set(k, r - 1);
  });
  return uma;
}
/* a parte como entra: a de uma vez perde a repetição */
export const semRepetir = (p: Parte): Parte => (p.tipo === 'conta' ? { ...p, umaVez: true } : p.tipo === 'tarefa' ? { ...p, repete: null } : p);
