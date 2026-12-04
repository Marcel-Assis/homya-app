/* O Hoje na Homya Seda (Gus, 04/12/2026, DEC-M-020, prints v13): só o dia. Sem tela e sem rede, para o teste conferir cada caso
   (__tests__/hoje-seda.test.ts). A tela (src/app/(abas)/index.tsx) monta com estas peças:
   - o cartão "Seu dia" (Gus 04/12, opção A): quantas de hoje já foram feitas (a barra em segmentos), o resumo do dia numa frase
     (o que vence, o que vem a seguir, o mercado; por enquanto montado aqui, sem chamar a IA) e até 3 coisas para fazer primeiro,
     cada uma dizendo se é da casa ou pessoal, mais o mercado; o que não existe não aparece;
   - a agenda de hoje, com a hora à esquerda ("08h", ou "TODO" e "dia" sem hora), e a de amanhã;
   - as sugestões do campo da IA, as do dia. */
import { hora, minutosDe } from '@/lib/datas';
import type { ItemHoje } from './hoje';
import { MOEDAS } from './partes';

export type CategoriaSeda = 'cat-casa' | 'cat-limpeza' | 'cat-compras' | 'cat-servicos';
export type TomSeda = 'ok' | 'alerta' | 'erro';

/* a coluna da esquerda: a hora ("08h", "19h30"); sem hora, "TODO" e "dia"; a que venceu, o dia da semana e o número do dia */
const SIGLAS = ['DOM', 'SEG', 'TER', 'QUA', 'QUI', 'SEX', 'SÁB'];
export function colunaDaHora(hm: string | null, venceuEm?: string | null): { semana: string; dia: string } {
  if (venceuEm) {
    const [a, m, d] = venceuEm.slice(0, 10).split('-').map(Number);
    return { semana: SIGLAS[new Date(a, m - 1, d).getDay()], dia: String(d) };
  }
  if (!hm) return { semana: 'TODO', dia: 'dia' };
  const [h, m] = hm.slice(0, 5).split(':').map(Number);
  return { semana: '', dia: m ? `${String(h).padStart(2, '0')}h${String(m).padStart(2, '0')}` : `${String(h).padStart(2, '0')}h` };
}

/* a faixa da categoria (a cor só diz o que é): conta e gasto do carro na casa (verde), tarefa na limpeza, mercado e compras nas
   compras, compromisso, filme, hábito, etapa e refeição nos serviços */
export function categoriaDoItem(i: Pick<ItemHoje, 'tipo'>): CategoriaSeda {
  switch (i.tipo) {
    case 'conta':
    case 'atrasadas':
    case 'carro':
      return 'cat-casa';
    case 'tarefa':
    case 'bloco':
    case 'feito':
      return 'cat-limpeza';
    default:
      return 'cat-servicos';
  }
}

/* a agenda de hoje: o que venceu primeiro; depois o que tem hora, em ordem, com o que não tem hora no lugar do agora
   (entre o que já passou e o que ainda vem: dá para fazer já). O que você já fez fica riscado no lugar dele */
export function ordemDaAgenda<T extends Pick<ItemHoje, 'hora' | 'estado'>>(itens: T[], agoraMin: number): T[] {
  const venceu = itens.filter(i => i.estado === 'atrasado');
  const resto = itens.filter(i => i.estado !== 'atrasado');
  const comHora = resto.filter(i => i.hora).sort((a, b) => minutosDe(a.hora!) - minutosDe(b.hora!));
  const semHora = resto.filter(i => !i.hora);
  const antes = comHora.filter(i => minutosDe(i.hora!) < agoraMin);
  const depois = comHora.filter(i => minutosDe(i.hora!) >= agoraMin);
  return [...venceu, ...antes, ...semHora, ...depois];
}

/* a barra do cartão: um segmento por coisa do dia até 8; mais que isso, 8 segmentos proporcionais */
export function segmentos(feitas: number, total: number, max = 8): boolean[] {
  if (total <= 0) return [];
  const n = Math.min(total, max);
  const cheios = total <= max ? Math.min(feitas, n) : Math.round((Math.min(feitas, total) / total) * n);
  return Array.from({ length: n }, (_, k) => k < cheios);
}

type ContaDoDia = Extract<ItemHoje, { tipo: 'conta' }>;

/* de quem é a coisa (Gus 04/12: o cartão do alto mistura o pessoal e a casa, então cada linha diz qual é). Quem mora sozinho não vê
   o rótulo. A conta, a tarefa e o compromisso seguem o "só eu" (private); hábito, refeição e etapa são da pessoa; o filme é da casa */
export type DonoSeda = 'Casa' | 'Pessoal';
export function donoDoItem(i: ItemHoje, comCasa: boolean): DonoSeda | null {
  if (!comCasa) return null;
  switch (i.tipo) {
    case 'conta':
      return i.c.private ? 'Pessoal' : 'Casa';
    case 'tarefa':
    case 'bloco':
      return i.t.private ? 'Pessoal' : 'Casa';
    case 'compromisso':
      return i.e.private ? 'Pessoal' : 'Casa';
    case 'habito':
    case 'refeicao':
    case 'etapa':
      return 'Pessoal';
    case 'filme':
      return 'Casa';
    default:
      return null;
  }
}

/* o valor curto, sem ",00" ("R$ 218"), com "~" quando é estimativa */
/* a conta em dólar ou euro mantém a moeda dela (US$, €), como na agenda */
const reais = (v: number, moeda?: string | null) =>
  `${(moeda && MOEDAS[moeda]) || 'R$'} ${v.toLocaleString('pt-BR', { minimumFractionDigits: v % 1 ? 2 : 0, maximumFractionDigits: 2 })}`;

/* o fim da linha da conta: o valor e a pílula (vence hoje ou atrasada) */
export function valorDaContaSeda(c: ContaDoDia): { valor: string | null; pilula: string; tom: TomSeda } {
  return {
    valor: c.valor != null ? (c.est ? '~' : '') + reais(c.valor, c.moeda) : null,
    pilula: c.estado === 'atrasado' ? 'atrasada' : 'vence hoje',
    tom: c.estado === 'atrasado' ? 'erro' : 'alerta',
  };
}

export type CartaoSeuDia = {
  feitas: number;
  total: number;
  /* "2 de 5 feitas", "0 de 1 feita", "Tudo feito" ou "Nada para hoje" */
  rotulo: string;
  /* até 3 coisas, na ordem do que fazer primeiro: o que venceu, a conta de hoje, depois a agenda (o que não tem hora no lugar do agora) */
  linhas: ItemHoje[];
  /* a primeira conta do dia (para as sugestões do campo da IA) */
  conta: string | null;
};

/* o cartão Seu dia (Gus 04/12, opção A no lugar do "Hoje na casa"): o progresso, a frase e o que fazer primeiro; nada de linha vazia */
export function cartaoSeuDia(itens: ItemHoje[], feitas: number, total: number, agoraMin: number, max = 3): CartaoSeuDia {
  const ordem = ordemDaAgenda(itens.filter(i => i.tipo !== 'feito'), agoraMin);
  const primeiro = (i: ItemHoje) => (i.estado === 'atrasado' ? 0 : i.tipo === 'conta' ? 1 : 2);
  const linhas = ordem
    .map((i, k) => ({ i, k }))
    .sort((a, b) => primeiro(a.i) - primeiro(b.i) || a.k - b.k)
    .slice(0, max)
    .map(x => x.i);
  return {
    feitas,
    total,
    rotulo: !total ? 'Nada para hoje' : feitas >= total ? 'Tudo feito' : `${feitas} de ${total} ${total === 1 ? 'feita' : 'feitas'}`,
    linhas,
    conta: itens.find(i => i.tipo === 'conta')?.titulo ?? null,
  };
}

/* o resumo do dia numa frase curta (no lugar da IA enquanto o resumo dela não chega ao app): o que venceu, o que vem a seguir
   e o mercado. Sem nada, uma frase calma. Nunca mais que duas frases */
export function resumoDaFrase(o: {
  itens: Pick<ItemHoje, 'titulo' | 'hora' | 'estado' | 'tipo'>[];
  feitas: number;
  total: number;
  agoraMin: number;
  mercado?: { titulo: string; detalhe: string[] } | null;
  amanha?: number;
}): string {
  const frases: string[] = [];
  const venceu = o.itens.filter(i => i.estado === 'atrasado').length;
  const prox = o.itens.find(i => i.hora && i.estado !== 'atrasado' && minutosDe(i.hora) >= o.agoraMin);
  if (venceu) frases.push(venceu === 1 ? 'Tem 1 coisa que já venceu: vale resolver primeiro.' : `Tem ${venceu} coisas que já venceram: vale resolver primeiro.`);
  else if (prox) frases.push(`A próxima é ${prox.titulo.charAt(0).toLowerCase()}${prox.titulo.slice(1)}, às ${hora(prox.hora!.slice(0, 5))}.`);
  if (o.mercado) frases.push(`${o.mercado.titulo}: ${o.mercado.detalhe.join(' · ')}.`);
  if (!frases.length) {
    if (o.total && o.feitas >= o.total) frases.push(o.amanha ? `Tudo feito por hoje. Amanhã tem ${o.amanha === 1 ? '1 coisa' : `${o.amanha} coisas`}.` : 'Tudo feito por hoje. Bom descanso.');
    else if (!o.total) frases.push(o.amanha ? `Hoje está livre. Amanhã tem ${o.amanha === 1 ? '1 coisa' : `${o.amanha} coisas`}.` : 'Hoje está livre na casa.');
    else {
      const falta = o.total - o.feitas;
      frases.push(falta === 1 ? 'Falta 1 coisa para fechar o dia.' : `Faltam ${falta} coisas para fechar o dia.`);
    }
  }
  return frases.slice(0, 2).join(' ');
}

/* as sugestões do campo da IA no Hoje: o que dá para pedir sobre o dia */
export function sugestoesDoHoje(o: { conta?: string | null; mercado?: boolean }): string[] {
  const L = ['O que falta hoje?'];
  if (o.conta) L.push(`Como está a conta de ${o.conta.toLowerCase()}?`);
  L.push('Lembrar de tirar o lixo às 20h');
  if (o.mercado) L.push('O que falta no mercado?');
  L.push('Passar a faxina para amanhã');
  return L;
}
