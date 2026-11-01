/* Moedas do Plus (proposta de 01/11, Gus: "pode ser moedas", sem Pix, sem mês de Plus grátis, a liga não dá moedas, vale-presente
   entra). As moedas são da pessoa e só de quem paga o Plus; quem dá é o servidor, uma vez por dia, pelo que ficou gravado: o app só
   mostra. Aqui ficam as regras como a pessoa lê (Como ganhar moedas) e o catálogo. PROTÓTIPO: o EXEMPLO alimenta os prints até o
   banco existir; nada daqui grava. */

export type RegraDasMoedas = { k: string; nome: string; curto: string; moedas: number; por: string; limite: string; como: string };

export const TETO_DO_MES = 400;
export const DIAS_A_LIBERAR = 7;
export const MESES_DE_VALIDADE = 12;
export const INDICACOES_POR_ANO = 10;

export const REGRAS_DAS_MOEDAS: RegraDasMoedas[] = [
  { k: 'dia', curto: 'Dia ativo', nome: 'Dia ativo', moedas: 5, por: 'por dia', limite: '1 vez por dia', como: 'Conclua uma tarefa ou marque um hábito.' },
  { k: 'semana', curto: 'Semana', nome: 'Semana completa', moedas: 15, por: 'por semana', limite: '1 vez por semana', como: '5 dos 7 dias ativos na semana.' },
  { k: 'desafio', curto: 'Desafio', nome: 'Desafio da semana', moedas: 20, por: 'por semana', limite: '1 vez por semana', como: 'A casa bate o Desafio da semana.' },
  { k: 'mes', curto: 'Mês da casa', nome: 'Desafio do mês', moedas: 50, por: 'por mês', limite: '1 vez por mês', como: 'A casa faz 1.000 pts no mês.' },
  { k: 'sequencia', curto: 'Sequência', nome: 'Sequência', moedas: 100, por: 'aos 30 dias', limite: '100, 300 e 1.000 aos 30, 100 e 365 dias', como: 'Dias ativos seguidos.' },
  { k: 'indicacao', curto: 'Indicação', nome: 'Indicação', moedas: 100, por: 'por pessoa', limite: `até ${INDICACOES_POR_ANO} por ano`, como: 'Quem você convidou assina o Plus.' },
];

/* o que não conta, à vista (Gus 01/11: "os detalhes de ganho/limite devem estar claros pro usuário") */
export const NAO_CONTA = [
  'Tarefa criada e concluída na hora não conta para o desafio das moedas.',
  'Vídeo e anúncio não dão moedas.',
  'O teste grátis do Plus não junta moedas.',
  'Moedas não se compram nem passam para outra pessoa.',
];

export type ItemDoCatalogo = { id: string; nome: string; moedas: number; tipo: 'cupom' | 'enfeite' | 'doacao' | 'vale'; estoque?: [number, number] };

export const CATALOGO: ItemDoCatalogo[] = [
  { id: 'c1', nome: 'Cupom de R$ 15 no mercado', moedas: 150, tipo: 'cupom' },
  { id: 't1', nome: 'Título "Casa em dia"', moedas: 300, tipo: 'enfeite' },
  { id: 'b1', nome: 'Borda Aurora', moedas: 400, tipo: 'enfeite' },
  { id: 'e1', nome: 'Enfeite da casa: Jardim', moedas: 800, tipo: 'enfeite' },
  { id: 'd1', nome: 'Doar R$ 3 para uma ONG', moedas: 1000, tipo: 'doacao' },
  { id: 'v1', nome: 'Vale de R$ 10 no delivery', moedas: 3000, tipo: 'vale', estoque: [12, 20] },
  { id: 'v2', nome: 'Vale de R$ 25 no mercado', moedas: 7000, tipo: 'vale', estoque: [3, 4] },
];

/* o ritmo até o objetivo, pela média da pessoa (como nas Metas): "umas 13 semanas" */
export function ritmoAte(falta: number, porMes: number): string {
  if (falta <= 0) return 'Pronto para trocar.';
  if (porMes <= 0) return `Faltam ${milhar(falta)} moedas.`;
  const semanas = Math.ceil((falta / porMes) * 4.3);
  return `Faltam ${milhar(falta)}, ${semanas <= 1 ? 'menos de uma semana' : semanas < 9 ? `umas ${semanas} semanas` : `uns ${Math.round(semanas / 4.3)} meses`} no seu ritmo.`;
}

export const milhar = (n: number) => n.toLocaleString('pt-BR');

/* PROTÓTIPO: os números dos prints */
export const EXEMPLO = {
  saldo: 1840,
  aLiberar: 65,
  liberaEm: '08/11',
  noMes: 230,
  porMes: 340,
  vencem: null as null | [number, string],
  objetivo: 'v1',
  progresso: {
    dia: 'Hoje: conta amanhã cedo',
    semana: '3 de 5 dias nesta semana',
    desafio: 'A casa está em 120 de 200 pts',
    mes: '640 de 1.000 pts no mês',
    sequencia: '22 dias seguidos. Aos 30, +100',
    indicacao: '2 de 10 no ano',
  } as Record<string, string>,
  pct: { dia: 1, semana: 0.6, desafio: 0.6, mes: 0.64, sequencia: 22 / 30, indicacao: 0.2 } as Record<string, number>,
  extrato: [
    ['Dia ativo', '31/10', 5],
    ['Dia ativo', '30/10', 5],
    ['Desafio da semana', '27/10', 20],
    ['Semana completa', '27/10', 15],
    ['Borda Aurora', '25/10', -400],
  ] as [string, string, number][],
};
