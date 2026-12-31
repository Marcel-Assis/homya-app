/* O Hoje na Homya Seda (Gus, 04/12/2026, DEC-M-020, prints v13): só o dia. Sem tela e sem rede, para o teste conferir cada caso
   (__tests__/hoje-seda.test.ts). A tela (src/app/(abas)/index.tsx) monta com estas peças:
   - o cartão "Seu dia" (Gus 04/12): quantas de hoje já foram feitas (a barra em segmentos) e o resumo do dia numa frase
     (o que vence, o que vem a seguir, o mercado; por enquanto montado aqui, sem chamar a IA);
   - a agenda de hoje, com a hora à esquerda ("08h", ou "TODO" e "dia" sem hora), e a de amanhã;
   - as sugestões do campo da IA, as do dia. */
import { hora, minutosDe } from '@/lib/datas';
import type { ItemHoje } from './hoje';

export type CategoriaSeda = 'cat-casa' | 'cat-limpeza' | 'cat-compras' | 'cat-servicos' | 'cat-transporte' | 'cat-saude' | 'cat-lazer' | 'cat-outros';

/* a cor de cada tipo de conta ou gasto, a mesma na faixa da lista e na barra de "Para onde foi" (Gus 06/12/2026): por família,
   para que a cor diga o que é e as cores continuem fáceis de separar. A tarefa fica na ametista (cat-limpeza), que nenhum gasto usa */
const FAMILIAS: [CategoriaSeda, string[]][] = [
  ['cat-casa', ['Moradia', 'Casa', 'Sua parte da casa', 'Pet', 'Condomínio', 'Aluguel']],
  ['cat-servicos', ['Energia', 'Água', 'Internet', 'Celular', 'Streaming', 'Gás']],
  ['cat-compras', ['Mercado', 'Compras', 'Farmácia']],
  ['cat-transporte', ['Transporte', 'Carro']],
  ['cat-saude', ['Saúde']],
  ['cat-lazer', ['Lazer', 'Comer fora', 'Educação', 'Viagem']],
];
const COR_DO_TIPO = new Map(FAMILIAS.flatMap(([cor, tipos]) => tipos.map(t => [t, cor] as const)));
/* o tipo pode vir com emoji na frente ("🏠 Casa"); Cartão, Impostos, Guardar, Outros e o tipo que a pessoa criou ficam no cinza */
export const corDoTipo = (tipo: string | null | undefined): CategoriaSeda =>
  COR_DO_TIPO.get((tipo ?? '').replace(/^[^\p{L}]+/u, '').trim()) ?? 'cat-outros';
export type TomSeda = 'ok' | 'alerta' | 'erro';

/* a coluna da esquerda: a hora ("08h", "19h30"); sem hora, "SEM HORA" pequeno (era "TODO DIA", que parecia "todos os dias": DEC-M-258), em duas linhas e sem o número grande (a varredura de
   04/12/2026 achou "TODO" pequeno com "dia" grande estranho); a que venceu, o dia da semana e o número do dia */
const SIGLAS = ['DOM', 'SEG', 'TER', 'QUA', 'QUI', 'SEX', 'SÁB'];
export function colunaDaHora(hm: string | null, venceuEm?: string | null): { semana: string; dia: string } {
  if (venceuEm) {
    const [a, m, d] = venceuEm.slice(0, 10).split('-').map(Number);
    return { semana: SIGLAS[new Date(a, m - 1, d).getDay()], dia: String(d) };
  }
  if (!hm) return { semana: 'SEM\nHORA', dia: '' };
  const [h, m] = hm.slice(0, 5).split(':').map(Number);
  return { semana: '', dia: m ? `${String(h).padStart(2, '0')}h${String(m).padStart(2, '0')}` : `${String(h).padStart(2, '0')}h` };
}

/* a faixa da categoria (a cor só diz o que é): a conta na cor do tipo dela (corDoTipo, a mesma de "Para onde foi"), o gasto do
   carro no transporte, as atrasadas juntas na casa, tarefa na ametista (cat-limpeza), compromisso, filme, hábito, etapa e refeição
   nos serviços */
export function categoriaDoItem(i: { tipo: ItemHoje['tipo']; c?: object }): CategoriaSeda {
  switch (i.tipo) {
    case 'conta':
      return corDoTipo((i.c as { category?: string | null } | undefined)?.category);
    case 'carro':
      return 'cat-transporte';
    case 'atrasadas':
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


export type CartaoSeuDia = {
  feitas: number;
  total: number;
  /* "2 de 5 feitas", "0 de 1 feita", "Tudo feito" ou "Nada para hoje" */
  rotulo: string;
  /* a primeira conta do dia (para as sugestões do campo da IA) */
  conta: string | null;
};

/* o cartão Seu dia (Gus 04/12): simples, o progresso e a frase do dia; as coisas para marcar ficam só na agenda logo abaixo */
export function cartaoSeuDia(itens: Pick<ItemHoje, 'tipo' | 'titulo'>[], feitas: number, total: number): CartaoSeuDia {
  return {
    feitas,
    total,
    rotulo: !total ? 'Nada para hoje' : feitas >= total ? 'Tudo feito' : `${feitas} de ${total} ${total === 1 ? 'feita' : 'feitas'}`,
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
/* as frases seguem o que a casa já tem (Gus 10/12/2026: "mesmo que eu já tenha feito algo ela continua aparecendo?"): o que já existe sai e vira uma pergunta sobre ele */
/* as frases do campo da Mya são convites (Gus 28/12/2026): o que levaria vários passos à mão ou uma conclusão tirada dos dados;
   nunca o que a tela já mostra ("O que falta hoje?") nem o que se faz num toque (atribuir uma tarefa, marcar que pagou) */
export function sugestoesDoHoje(o: { conta?: string | null; mercado?: boolean; lixo?: boolean; faxinaHoje?: boolean }): string[] {
  const L = [o.faxinaHoje ? 'Divide a faxina de hoje entre a casa' : 'Reveza a louça da semana entre nós'];
  L.push(o.lixo ? 'Monta o rodízio do lixo da semana' : 'Divide as tarefas de hoje entre a casa');
  if (o.mercado) L.push('O que dá para jantar com o que tem em casa?');
  if (o.conta) L.push(`A ${o.conta.toLowerCase()} subiu nos últimos meses?`);
  L.push('Organiza a semana da casa para mim');
  return L;
}

/* ---------- a ordem comum das abas (redesenho aprovado pelo Gus em 10/12/2026, etapa 1) ----------
   "Precisa da sua atenção": o que venceu (tarefa, etapa, gasto do carro, conta) e a conta que vence hoje, cada um com a ação na
   própria linha. Só aparece quando há algo. O resto vai para a lista do dia; o que já foi feito fica recolhido numa linha que abre. */
export const pedeAtencao = (i: Pick<ItemHoje, 'tipo' | 'estado'>) =>
  i.tipo === 'atrasadas' || (i.tipo === 'conta' && i.estado !== 'normal') || (i.estado === 'atrasado' && i.tipo !== 'feito' && i.tipo !== 'compromisso' && i.tipo !== 'filme');

export function separarDoDia<T extends Pick<ItemHoje, 'tipo' | 'estado'>>(lista: T[]): { atencao: T[]; agenda: T[]; feitos: T[] } {
  const atencao: T[] = [];
  const agenda: T[] = [];
  const feitos: T[] = [];
  for (const i of lista) (i.tipo === 'feito' ? feitos : pedeAtencao(i) ? atencao : agenda).push(i);
  return { atencao, agenda, feitos };
}

/* a linha recolhida: "Regar as plantas, Lavar a louça" (até 3 nomes; depois "e mais 2") */
export function nomesJuntos(nomes: string[], max = 3): string {
  if (nomes.length <= max) return nomes.join(', ');
  const resto = nomes.length - max;
  return `${nomes.slice(0, max).join(', ')} e mais ${resto}`;
}

/* "1 feita", "3 feitas" */
export const rotuloDasFeitas = (n: number) => `${n} ${n === 1 ? 'feita' : 'feitas'}`;
