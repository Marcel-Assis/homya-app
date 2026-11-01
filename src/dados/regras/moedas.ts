/* Moedas do Plus (Gus, 01/11: "pode ser moedas", sem Pix, sem mês de Plus grátis, a liga não dá moedas, o vale-presente entra;
   doc "Homya Plus: programa de prêmios reais"). As moedas são da pessoa e só de quem paga o Plus. Quem dá é o banco (v170: a
   contagem de madrugada, private.coin_award) e quem gasta é a troca (coin_redeem): o app só mostra. Aqui ficam as regras como a
   pessoa lê (Como ganhar moedas, com os mesmos números do banco) e as contas da tela, sem React. */

export const TETO_DO_MES = 400;
export const DIAS_A_LIBERAR = 7;
export const MESES_DE_VALIDADE = 12;
export const DESAFIO_DO_MES = 1000;
export const MARCOS_DA_SEQUENCIA: [number, number][] = [
  [30, 100],
  [100, 300],
  [365, 1000],
];

export type ChaveDaRegra = 'dia' | 'semana' | 'desafio' | 'mes' | 'sequencia';
export type RegraDasMoedas = { k: ChaveDaRegra; curto: string; nome: string; moedas: number; por: string; como: string };

/* a indicação entra quando o convite pago existir (fica fora do teto do mês) */
export const REGRAS_DAS_MOEDAS: RegraDasMoedas[] = [
  { k: 'dia', curto: 'Dia ativo', nome: 'Dia ativo', moedas: 5, por: 'por dia', como: 'Conclua uma tarefa ou marque um hábito.' },
  { k: 'semana', curto: 'Semana', nome: 'Semana completa', moedas: 15, por: 'por semana', como: '5 dos 7 dias ativos, de segunda a domingo.' },
  { k: 'desafio', curto: 'Desafio', nome: 'Desafio da semana', moedas: 20, por: 'por semana', como: 'A casa bate o Desafio da semana (a meta conta como pelo menos 100 pts).' },
  { k: 'mes', curto: 'Mês da casa', nome: 'Desafio do mês', moedas: 50, por: 'por mês', como: `A casa faz ${DESAFIO_DO_MES.toLocaleString('pt-BR')} pts no mês.` },
  { k: 'sequencia', curto: 'Sequência', nome: 'Sequência', moedas: 100, por: 'aos 30 dias', como: 'Dias ativos seguidos: 100 aos 30, 300 aos 100 e 1.000 aos 365.' },
];

/* o que não conta, à vista (Gus 01/11: "os detalhes de ganho/limite de moedas devem estar claros pro usuário") */
export const NAO_CONTA = [
  'Tarefa criada e concluída em poucos minutos não conta para os desafios.',
  'Vídeo e anúncio não dão moedas.',
  'O teste grátis do Plus não junta moedas.',
  'Moedas não se compram nem passam para outra pessoa.',
];

export type TipoDoItem = 'cupom' | 'enfeite' | 'doacao' | 'vale';
export type ItemDoCatalogo = { id: string; name: string; coins: number; kind: TipoDoItem; restam: number | null; estoque: number | null };
export type LinhaDoExtrato = { rule: string; amount: number; on_day: string; release_on: string; item_id: string | null };

/* o que coin_state devolve */
export type EstadoDasMoedas = {
  junta: boolean;
  saldo: number;
  aLiberar: number;
  liberaEm: string | null;
  noMes: number;
  porMes: number;
  vencem: [number, string] | null;
  objetivo: string | null;
  diasSemana: number;
  sequencia: number;
  casaSemana: [number, number] | null;
  casaMes: number | null;
  extrato: LinhaDoExtrato[];
  catalogo: ItemDoCatalogo[];
  trocas: { item_id: string; code: string | null; created_at: string }[];
};

export const milhar = (n: number) => n.toLocaleString('pt-BR');
export const diaMes = (ymd: string) => `${ymd.slice(8, 10)}/${ymd.slice(5, 7)}`;

/* o ritmo até o objetivo, pela média da pessoa (como nas Metas): "umas 13 semanas" */
export function ritmoAte(falta: number, porMes: number): string {
  if (falta <= 0) return 'Pronto para trocar.';
  if (porMes <= 0) return `Faltam ${milhar(falta)} moedas.`;
  const semanas = Math.ceil((falta / porMes) * 4.3);
  return `Faltam ${milhar(falta)}, ${semanas <= 1 ? 'menos de uma semana' : semanas < 9 ? `umas ${semanas} semanas` : `uns ${Math.round(semanas / 4.3)} meses`} no seu ritmo.`;
}

/* a frase do teto, embaixo da barra do mês */
export function fraseDoTeto(noMes: number): string {
  const falta = TETO_DO_MES - noMes;
  return falta > 0 ? `Ainda dá para ganhar ${falta} este mês. O máximo é ${TETO_DO_MES} e volta no dia 1.` : 'Você chegou ao máximo do mês. Volta no dia 1.';
}

/* o andamento de cada regra no cartão: a frase e a barra (0 a 1) */
export function andamento(k: ChaveDaRegra, e: EstadoDasMoedas): { texto: string; pct: number } {
  switch (k) {
    case 'dia':
      return { texto: 'Conta amanhã cedo, pelo que ficou feito hoje', pct: 0 };
    case 'semana': {
      const d = Math.min(5, e.diasSemana);
      return { texto: d >= 5 ? 'Semana completa' : `${d} de 5 dias nesta semana`, pct: d / 5 };
    }
    case 'desafio': {
      if (!e.casaSemana) return { texto: 'Entre numa casa para contar', pct: 0 };
      const [p, m] = e.casaSemana;
      return { texto: p >= m ? 'Batido nesta semana' : `A casa está em ${milhar(p)} de ${milhar(m)} pts`, pct: p / m };
    }
    case 'mes': {
      const p = e.casaMes ?? 0;
      return { texto: p >= DESAFIO_DO_MES ? 'Batido neste mês' : `${milhar(p)} de ${milhar(DESAFIO_DO_MES)} pts no mês`, pct: p / DESAFIO_DO_MES };
    }
    case 'sequencia': {
      const prox = MARCOS_DA_SEQUENCIA.find(([d]) => d > e.sequencia);
      if (!prox) return { texto: `${e.sequencia} dias seguidos`, pct: 1 };
      return { texto: `${e.sequencia} ${e.sequencia === 1 ? 'dia seguido' : 'dias seguidos'}. Aos ${prox[0]}, +${milhar(prox[1])}`, pct: e.sequencia / prox[0] };
    }
  }
}

const NOME_DA_REGRA: Record<string, string> = {
  dia: 'Dia ativo',
  semana: 'Semana completa',
  desafio: 'Desafio da semana',
  mes: 'Desafio do mês',
  sequencia: 'Sequência',
  indicacao: 'Indicação',
  ajuste: 'Ajuste da equipe',
};

/* a linha do extrato: o motivo, o dia e o valor (a troca mostra o item) */
export function linhaDoExtrato(l: LinhaDoExtrato, catalogo: ItemDoCatalogo[], hoje: string) {
  const nome = l.rule === 'troca' ? (catalogo.find(i => i.id === l.item_id)?.name ?? 'Troca') : (NOME_DA_REGRA[l.rule] ?? l.rule);
  const espera = l.amount > 0 && l.release_on > hoje;
  return { nome, detalhe: espera ? `${diaMes(l.on_day)} · libera em ${diaMes(l.release_on)}` : diaMes(l.on_day), valor: l.amount > 0 ? `+${milhar(l.amount)}` : milhar(l.amount), ganho: l.amount > 0 };
}

/* o detalhe do item no catálogo: o estoque dos vales e quanto falta */
export function detalheDoItem(i: ItemDoCatalogo, saldo: number): string | undefined {
  if (i.restam === 0) return 'Esgotou neste mês. Volta no dia 1';
  const partes: string[] = [];
  if (i.restam !== null && i.estoque !== null) partes.push(`Restam ${i.restam} de ${i.estoque} neste mês`);
  if (saldo < i.coins) partes.push(`faltam ${milhar(i.coins - saldo)}`);
  return partes.length ? partes.join(' · ').replace(/^f/, 'F') : undefined;
}

/* o exemplo dos prints (homya-moedas-exemplo no aparelho): nada vai ao banco */
export function estadoDoExemplo(): EstadoDasMoedas {
  return {
    junta: true,
    saldo: 1840,
    aLiberar: 65,
    liberaEm: '2026-11-08',
    noMes: 230,
    porMes: 340,
    vencem: null,
    objetivo: 'vale10',
    diasSemana: 3,
    sequencia: 22,
    casaSemana: [120, 200],
    casaMes: 640,
    extrato: [
      { rule: 'dia', amount: 5, on_day: '2026-10-31', release_on: '2026-11-07', item_id: null },
      { rule: 'dia', amount: 5, on_day: '2026-10-30', release_on: '2026-11-06', item_id: null },
      { rule: 'desafio', amount: 20, on_day: '2026-10-26', release_on: '2026-11-02', item_id: null },
      { rule: 'semana', amount: 15, on_day: '2026-10-26', release_on: '2026-11-02', item_id: null },
      { rule: 'troca', amount: -150, on_day: '2026-10-25', release_on: '2026-10-25', item_id: 'cupom15' },
    ],
    catalogo: [
      { id: 'cupom15', name: 'Cupom de R$ 15 no mercado', coins: 150, kind: 'cupom', restam: null, estoque: null },
      { id: 'doacao3', name: 'Doar R$ 3 para uma ONG', coins: 1000, kind: 'doacao', restam: null, estoque: null },
      { id: 'vale10', name: 'Vale de R$ 10 no delivery', coins: 3000, kind: 'vale', restam: 12, estoque: 20 },
      { id: 'vale25', name: 'Vale de R$ 25 no mercado', coins: 7000, kind: 'vale', restam: 3, estoque: 4 },
    ],
    trocas: [],
  };
}
