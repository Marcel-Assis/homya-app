/* A Mya básica do Grátis (Gus, 11/12/2026, C-01 da estratégia comercial, DEC-M-078), sem tela, sem rede e sem IA (testada em
   __tests__/mya-basica.test.ts). No Grátis, a Mya responde sem chamar a IA: o que o Anotar já entende (compras, contas, tarefas,
   compromissos, gastos, anotações) ela anota de graça; o pedido que pede pensamento (montar, organizar, dividir, perguntar) vira o
   exemplo de como ela faria no Plus, com o convite. Os exemplos são modelos fixos por assunto: não inventam números da casa. */
import { dobrar, lerTexto, MAX_PARTES, type Contexto, type Parte } from './anotar';

/* o pedido pede pensamento: pergunta, verbo de montar/organizar ou assunto que a Mya completa monta (escala, cardápio, orçamento) */
const PENSAR =
  /\?|^(?:monta|montar|monte|organiz|planej|divid|revez|compar|sugir|sugere|sugest|me ajud|ajuda|cria uma|crie|criar uma|faz um|faca|faça|quanto|quantos|quantas|como|por que|porque|qual|quais|quem|resum|analis|explic|calcul|o que)/;
const ASSUNTO = /\b(?:escala|rotina de|cardapio|orcamento|planilha|metade cada|revezando|dividir|divisao|economizar|plano de)\b/;
/* uma parte comprida demais não é uma anotação, é um pedido */
const PARTE_LONGA = 60;

export type ModeloDoPlus = { tema: 'tarefas' | 'cardapio' | 'dinheiro' | 'geral'; linhas: [string, string][] };
export type RespostaBasica = { tipo: 'anotar'; partes: Parte[] } | { tipo: 'plus'; modelo: ModeloDoPlus };

export function pedeOPlus(texto: string, partes?: Parte[]) {
  const f = dobrar(texto.trim());
  if (!f) return false;
  if (PENSAR.test(f) || ASSUNTO.test(f)) return true;
  const ps = partes ?? [];
  return ps.length > MAX_PARTES || ps.some(p => p.bruto.trim().length > PARTE_LONGA);
}

/* o modelo do Plus pelo assunto do pedido */
export function modeloDoPedido(texto: string): ModeloDoPlus {
  const f = dobrar(texto);
  if (/cardapio|jantar|almoco|refeic|receita|comida|marmita/.test(f))
    return {
      tema: 'cardapio',
      linhas: [
        ['Jantares da semana', 'De segunda a sexta, sem repetir'],
        ['Lista do Mercado', 'O que falta vai sozinho para a lista'],
        ['Lembrete', 'Na véspera, tirar do congelador'],
      ],
    };
  if (/conta|gasto|dinheiro|orcamento|pagar|metade|divid.*(?:conta|despesa)|economiz|sobra|renda|salario/.test(f))
    return {
      tema: 'dinheiro',
      linhas: [
        ['Contas do mês', 'Cada uma com quem paga e o dia'],
        ['Divisão da casa', 'Metade cada ou pela renda de cada um'],
        ['Aviso de pago', 'Todos ficam sabendo quando alguém paga'],
      ],
    };
  if (/limp|faxina|escala|rotina|tarefa|revez|lixo|banheiro|louca|roupa|casa/.test(f))
    return {
      tema: 'tarefas',
      linhas: [
        ['Banheiro · sábado', 'Revezando entre os moradores'],
        ['Cozinha · todo dia', 'Quem não cozinhou lava'],
        ['Lixo · ter, qui e sáb', 'Aviso no dia para quem é a vez'],
      ],
    };
  return {
    tema: 'geral',
    linhas: [
      ['Entendo o seu jeito de pedir', 'Uma frase, como falaria com alguém da casa'],
      ['Monto tudo de uma vez', 'Tarefas, contas e listas juntas'],
      ['Você confere antes', 'Nada muda sem você tocar em Aplicar'],
    ],
  };
}

/* o que a Mya básica faz com o texto. Sem hábitos nem carro no Contexto: esses registros são das telas deles */
export function responderBasica(texto: string, ctx: Contexto, hoje?: string): RespostaBasica {
  const partes = lerTexto(texto, { ...ctx, habito: undefined, carro: null }, hoje);
  if (!partes.length || pedeOPlus(texto, partes)) return { tipo: 'plus', modelo: modeloDoPedido(texto) };
  return { tipo: 'anotar', partes };
}

const ONDE: Record<Parte['tipo'], string> = {
  compra: 'Pus na lista do Mercado',
  conta: 'Anotei a conta',
  tarefa: 'Criei a tarefa',
  compromisso: 'Pus na agenda',
  gasto: 'Anotei o gasto',
  nota: 'Guardei nas suas anotações',
  abastecer: 'Anotei o abastecimento',
  habito: 'Anotei no hábito',
};
/* a resposta da Mya ao que ela anotou, um grupo por tipo: "Pus na lista do Mercado: Leite, Pão." */
export function textoDoAnotado(ps: Parte[]) {
  const grupos = new Map<Parte['tipo'], string[]>();
  for (const p of ps) grupos.set(p.tipo, [...(grupos.get(p.tipo) ?? []), p.titulo]);
  return [...grupos].map(([t, nomes]) => `${ONDE[t]}: ${nomes.join(', ')}.`).join(' ');
}
/* o que ficou de fora pelo limite do Grátis */
export const textoDoForaDoLimite = (n: number) =>
  n === 1 ? '1 coisa ficou de fora: chegou ao limite do Grátis.' : `${n} coisas ficaram de fora: chegaram ao limite do Grátis.`;
