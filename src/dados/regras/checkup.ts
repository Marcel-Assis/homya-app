/* O check-up do dinheiro (Finanças completa, lote 2; telas v2-1, v2-2 e v3-2 aprovadas pelo Gus em 12/12/2026). Só no Plus (Gus 10:43Z:
   "apenas quando tiver o plus habilitado"). 5 perguntas de um toque, a primeira é o objetivo; o resultado diz como a pessoa está
   (no vermelho, apertado ou no controle) e os 3 próximos passos, por regra (sem a Mya). As respostas ficam no plano pessoal
   (money_coach.data.checkup, só a pessoa lê) e podem ser refeitas quando quiser. Testado em __tests__/checkup.test.ts. */

export type Pergunta = { id: Chave; titulo: string; opcoes: { v: string; titulo: string }[] };
export type Chave = 'objetivo' | 'fim' | 'dividas' | 'imprevisto' | 'anota';
export type Respostas = Partial<Record<Chave, string>>;
export type Checkup = { r: Respostas; em: string };

export const PERGUNTAS: Pergunta[] = [
  {
    id: 'objetivo',
    titulo: 'O que você mais quer agora?',
    opcoes: [
      { v: 'dividas', titulo: 'Sair das dívidas' },
      { v: 'reserva', titulo: 'Ter uma reserva para imprevistos' },
      { v: 'mes', titulo: 'Fechar o mês sem aperto' },
      { v: 'sonho', titulo: 'Juntar para um sonho' },
    ],
  },
  {
    id: 'fim',
    titulo: 'No fim do mês, o que costuma acontecer?',
    opcoes: [
      { v: 'sobra', titulo: 'Sobra um pouco' },
      { v: 'zero', titulo: 'Fica no zero a zero' },
      { v: 'cartao', titulo: 'Uso o cartão ou o cheque especial' },
      { v: 'nsei', titulo: 'Não sei dizer' },
    ],
  },
  {
    id: 'dividas',
    titulo: 'Você tem dívida com juros?',
    opcoes: [
      { v: 'cartao', titulo: 'Sim, cartão ou cheque especial' },
      { v: 'emprestimo', titulo: 'Sim, empréstimo ou crediário' },
      { v: 'nao', titulo: 'Não tenho' },
    ],
  },
  {
    id: 'imprevisto',
    titulo: 'Se surgir um gasto do tamanho das contas de um mês, o que acontece?',
    opcoes: [
      { v: 'guardado', titulo: 'Pago com o que guardei' },
      { v: 'parcelo', titulo: 'Só parcelando' },
      { v: 'nao', titulo: 'Não daria para pagar' },
    ],
  },
  {
    id: 'anota',
    titulo: 'Você anota os seus gastos?',
    opcoes: [
      { v: 'sempre', titulo: 'Quase todo dia' },
      { v: 'as-vezes', titulo: 'De vez em quando' },
      { v: 'nunca', titulo: 'Quase nunca' },
    ],
  },
];

export function lerCheckup(x: unknown): Checkup | null {
  if (!x || typeof x !== 'object') return null;
  const c = x as Record<string, unknown>;
  if (!c.r || typeof c.r !== 'object' || typeof c.em !== 'string') return null;
  const r: Respostas = {};
  for (const p of PERGUNTAS) {
    const v = (c.r as Record<string, unknown>)[p.id];
    if (typeof v === 'string' && p.opcoes.some(o => o.v === v)) r[p.id] = v;
  }
  return { r, em: c.em };
}

export const completo = (r: Respostas) => PERGUNTAS.every(p => !!r[p.id]);

export type Estado = 'vermelho' | 'apertado' | 'controle';
export const ESTADOS: Record<Estado, { titulo: string; sub: string; tom: 'erro' | 'alerta' | 'ok'; parte: number }> = {
  vermelho: { titulo: 'No vermelho', sub: 'mas tem saída', tom: 'erro', parte: 0.35 },
  apertado: { titulo: 'Apertado', sub: 'mas tem saída', tom: 'alerta', parte: 0.65 },
  controle: { titulo: 'No controle', sub: 'sobra um pouco', tom: 'ok', parte: 0.85 },
};

/* como a pessoa está: o que ela respondeu e o que já está anotado (dívida com saldo pesa como "tem dívida") */
export function estadoDe(r: Respostas, temDivida: boolean): Estado {
  const divida = temDivida || (!!r.dividas && r.dividas !== 'nao');
  if (r.fim === 'cartao' || (divida && r.imprevisto === 'nao')) return 'vermelho';
  if (divida || r.fim === 'zero' || r.fim === 'nsei' || r.imprevisto !== 'guardado') return 'apertado';
  return 'controle';
}

export type Passo = { titulo: string; selo?: string; ir: 'dividas' | 'anotar-dividas' | 'objetivos' | 'plano' | 'gasto' | 'parcelas' };

/* os 3 próximos passos, na ordem que mais ajuda: dívida primeiro, depois a reserva, os limites e o hábito de anotar */
export function passosDe(r: Respostas, o: { dividas: number; temReserva: boolean; temPlano: boolean; temParcelas: boolean }): Passo[] {
  const l: Passo[] = [];
  const disse = !!r.dividas && r.dividas !== 'nao';
  if (o.dividas) l.push({ titulo: 'Montar o plano das dívidas', selo: '2 min', ir: 'dividas' });
  else if (disse) l.push({ titulo: 'Anotar as suas dívidas', selo: '2 min', ir: 'anotar-dividas' });
  if ((r.fim === 'cartao' || r.imprevisto === 'parcelo') && o.temParcelas) l.push({ titulo: 'Ver as parcelas dos próximos meses', ir: 'parcelas' });
  if (r.anota !== 'sempre') l.push({ titulo: 'Anotar todo gasto por 7 dias', selo: '7 dias', ir: 'gasto' });
  if (!o.temReserva && !o.dividas && !disse) l.push({ titulo: 'Começar a reserva para imprevistos', ir: 'objetivos' });
  if (!o.temPlano) l.push({ titulo: 'Pôr um limite em cada tipo de gasto', ir: 'plano' });
  if (r.objetivo === 'sonho') l.push({ titulo: 'Criar o objetivo do seu sonho', ir: 'objetivos' });
  if (!o.temReserva && (o.dividas || disse)) l.push({ titulo: 'Depois das dívidas, a reserva', ir: 'objetivos' });
  return l.slice(0, 3);
}

/* a frase grande do resultado */
export function fraseDoResultado(e: Estado, o: { porMes: number; meses: number | null; dividas: number; reservaFalta: number | null }): string {
  if (o.dividas && o.meses != null && o.porMes > 0) return `Com ${brlInteiro(o.porMes)} por mês, você sai das dívidas em ${o.meses === 1 ? '1 mês' : `${o.meses} meses`}`;
  if (o.dividas) return 'Primeiro, um plano para as dívidas acabarem';
  if (e === 'controle') return o.reservaFalta ? 'Sem dívidas. Agora é proteger o que sobra.' : 'Tudo em dia. Hora de juntar para o que você quer.';
  return 'Sem dívidas com juros. Agora é sobrar todo mês.';
}

const brlInteiro = (v: number) => `R$ ${Math.round(v).toLocaleString('pt-BR')}`;

/* quanto tempo até a reserva ficar pronta guardando v por mês: "2 anos e 3 meses" */
export function tempoAte(falta: number, porMes: number): string | null {
  if (!(falta > 0) || !(porMes > 0)) return null;
  const m = Math.ceil(falta / porMes);
  const a = Math.floor(m / 12),
    r = m % 12;
  const ms = r ? `${r} ${r === 1 ? 'mês' : 'meses'}` : '';
  return a ? `${a} ${a === 1 ? 'ano' : 'anos'}${ms ? ` e ${ms}` : ''}` : ms;
}
