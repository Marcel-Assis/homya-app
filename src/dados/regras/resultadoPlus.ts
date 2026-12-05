/* O cartão do resultado (estratégia do Plus, Gus 05/12/2026: "o Plus vende o resultado, não a lista de recursos"). Em cada aba, no
   Grátis, um cartão mostra o que o Plus faria com os dados da própria pessoa, com os números escondidos (nunca inventados: o
   valor não sai daqui, só o lugar dele). A promessa e a ordem das linhas do Dinheiro são as mesmas da tela do Plus.
   Regras puras: a tela passa os nomes que já tem (mês, quem mora junto, mercado, hábito) e recebe o texto. */
import { PLAN_IA, PLAN_LIMITS } from './planos';

export type AbaDoResultado = 'dinheiro' | 'casa' | 'compras' | 'pessoal';
/* uma linha: o texto antes e depois do valor escondido (sem `depois` e sem `oculto`, a linha não tem valor) */
export type LinhaDoResultado = { antes: string; oculto?: boolean; depois?: string; detalhe: string };
export type CartaoDoResultado = { aba: AbaDoResultado; rotulo: string; titulo: string; linhas: LinhaDoResultado[]; motivo: string };

const gratis = (k: string) => PLAN_LIMITS.find(x => x[0] === k)?.[3] ?? 0;
/* a linha da IA, com um pedido de exemplo da própria aba */
const EXEMPLO_DA_IA: Record<AbaDoResultado, string> = {
  dinheiro: 'Divide o aluguel meio a meio e me avisa no dia 5',
  casa: 'Faz um revezamento da louça entre a gente',
  compras: 'Monta a lista do mês com o que a gente sempre compra',
  pessoal: 'Me ajuda a criar o hábito de ler 10 minutos por dia',
};
const linhaIA = (aba: AbaDoResultado): LinhaDoResultado => ({ antes: `${PLAN_IA.plus} pedidos à IA por mês`, detalhe: `“${EXEMPLO_DA_IA[aba]}”` });

/* a promessa do Plus, a mesma no cartão do Dinheiro e no alto da tela do Plus */
export const PROMESSA_DO_PLUS = 'Troque a planilha: o Homya fecha o mês por vocês';

export type DadosDoResultado = {
  /* "Dezembro" */
  mes: string;
  /* o primeiro nome de quem mora junto (null se mora sozinho) */
  outro: string | null;
  /* a verba do mercado combinada, já em texto ("R$ 800"), ou null */
  verbaDoMercado?: string | null;
  /* um produto comprado em dois mercados ou mais (o mercado mais barato fica escondido) */
  produto?: string | null;
  /* o primeiro hábito ativo */
  habito?: string | null;
};

export function cartaoDoResultado(aba: AbaDoResultado, d: DadosDoResultado): CartaoDoResultado {
  if (aba === 'dinheiro') {
    const linhas: LinhaDoResultado[] = [{ antes: `${d.mes} custou`, oculto: true, depois: d.outro ? 'para a casa' : 'para você', detalhe: d.outro ? 'Para onde foi cada real, por categoria e por pessoa' : 'Para onde foi cada real, por categoria' }];
    if (d.outro) linhas.push({ antes: `O acerto com ${d.outro}:`, oculto: true, detalhe: 'Quem deve para quem, calculado sozinho e pago num toque com Pix' });
    linhas.push(
      d.verbaDoMercado
        ? { antes: 'Mercado:', oculto: true, depois: `de ${d.verbaDoMercado} combinados`, detalhe: 'Limites do mês que avisam antes de estourar' }
        : { antes: 'Limites do mês:', oculto: true, detalhe: 'O mercado e o lazer com um teto, e o aviso antes de estourar' },
      { antes: 'Todas as contas fixas se repetem', detalhe: `No Grátis são ${gratis('bills')}; com o Plus, o mês se monta sozinho` },
      linhaIA(aba),
    );
    return { aba, rotulo: d.outro ? 'O MÊS DA CASA' : 'O SEU MÊS', titulo: PROMESSA_DO_PLUS, linhas, motivo: 'O mês fechado, o acerto e os limites ficam no Homya Plus.' };
  }
  if (aba === 'casa') {
    return {
      aba,
      rotulo: 'A SEMANA DA CASA',
      titulo: 'A casa dividida de um jeito justo',
      linhas: [
        { antes: 'Esta semana: você', oculto: true, depois: d.outro ? `e ${d.outro}` : undefined, detalhe: 'Quem fez o quê, tarefa por tarefa e cômodo por cômodo' },
        { antes: 'As semanas anteriores, lado a lado', detalhe: 'Para ver se a divisão está melhorando' },
        { antes: 'Todas as tarefas que voltam se repetem', detalhe: `No Grátis são ${gratis('rotinas')}; com o Plus, a casa se organiza sozinha` },
        linhaIA(aba),
      ],
      motivo: 'Quem fez o quê e as semanas anteriores ficam no Homya Plus.',
    };
  }
  if (aba === 'compras') {
    const linhas: LinhaDoResultado[] = [{ antes: `O mercado custou`, oculto: true, depois: `em ${d.mes.toLowerCase()}`, detalhe: 'Somando todas as compras registradas no mês' }];
    if (d.produto) linhas.push({ antes: `${d.produto} sai mais barato no`, oculto: true, detalhe: 'O preço de cada produto em cada mercado' });
    else linhas.push({ antes: 'Onde cada produto sai mais barato', detalhe: 'O preço de cada produto em cada mercado' });
    linhas.push({ antes: 'As compras dos meses anteriores', detalhe: 'Para comparar o mês com os outros' }, linhaIA(aba));
    return { aba, rotulo: 'O MERCADO DO MÊS', titulo: 'Saiba onde o mercado sai mais barato', linhas, motivo: 'Os preços por mercado e as compras anteriores ficam no Homya Plus.' };
  }
  return {
    aba,
    rotulo: 'O SEU MÊS',
    titulo: 'O seu mês em hábitos',
    linhas: [
      d.habito ? { antes: `Constância em ${d.habito}:`, oculto: true, detalhe: 'O desempenho de cada hábito, dia a dia' } : { antes: 'O desempenho de cada hábito', detalhe: 'A constância, o melhor dia e o recorde' },
      { antes: 'O seu melhor dia da semana:', oculto: true, detalhe: 'E as semanas e os meses anteriores' },
      { antes: 'Hábitos sem limite', detalhe: `No Grátis são ${gratis('goals')}` },
      linhaIA(aba),
    ],
    motivo: 'O desempenho dos hábitos e os meses anteriores ficam no Homya Plus.',
  };
}

/* o "Agora não" esconde o cartão daquela aba por 30 dias */
export const DIAS_SEM_O_CARTAO = 30;
export const cartaoEscondido = (ate: string | null | undefined, hoje: string) => !!ate && ate > hoje;

/* o produto comprado em mais mercados (dois ou mais), para a linha do cartão das Compras */
export function produtoEmVariosMercados(idas: { id: string; store: string | null }[], itens: { purchase_id: string; title: string }[]): string | null {
  const loja = new Map(idas.map(i => [i.id, i.store?.trim() || '']));
  const onde = new Map<string, Set<string>>();
  for (const i of itens) {
    const l = loja.get(i.purchase_id);
    if (!l) continue;
    const k = i.title.trim();
    if (!onde.has(k)) onde.set(k, new Set());
    onde.get(k)!.add(l.toLowerCase());
  }
  let melhor: string | null = null,
    n = 1;
  for (const [k, v] of onde) if (v.size > n) (melhor = k), (n = v.size);
  return melhor;
}

/* as 5 linhas do resultado na tela do Plus, na ordem do cartão do Dinheiro */
export const RESULTADO_DO_PLUS: { titulo: string; detalhe: string }[] = [
  { titulo: 'O mês da casa fechado', detalhe: 'Para onde foi cada real, por categoria e por pessoa' },
  { titulo: 'Quem deve para quem', detalhe: 'O acerto calculado sozinho, pago num toque com Pix' },
  { titulo: 'O mercado contra o combinado', detalhe: 'Limites do mês que avisam antes de estourar' },
  { titulo: 'Todas as contas fixas se repetem', detalhe: `No Grátis são ${gratis('bills')}; com o Plus, o mês se monta sozinho` },
  { titulo: `${PLAN_IA.plus} pedidos à IA por mês`, detalhe: `No Grátis são ${PLAN_IA.gratis}. “Divide o aluguel meio a meio e me avisa no dia 5”` },
];
