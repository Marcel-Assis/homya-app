/* Os textos e os pontos do passeio de cada aba, sem tela (a peça é ui/Passeio.tsx, a ligação com as abas é components/previas/GuiasSeda.tsx). */
import { CHAVES_DOS_GUIAS as K } from './guias';

export type AbaDoPasseio = 'hoje' | 'eu' | 'casa' | 'compras' | 'dinheiro';
/* alvo: o nome do ponto, ou uma lista (vale o primeiro à vista); exemplo: o desenho que vai no balão */
export type PassoSemTela = { alvo: string | string[]; titulo: string; texto: string; exemplo?: 'feito' | 'item' };

/* O passeio de cada aba (Gus 12/12/2026, prints ambientar-abas, aprovados 10:56Z): 2 ou 3 passos que acendem o ponto de verdade
   da tela e dizem onde tocar e o que acontece. A Casa é a central das tarefas e de quem mora junto; de dinheiro ela só mostra os
   custos da casa, que vêm de Finanças (Gus 12/12/2026 10:54Z). Os nomes dos pontos ficam nas telas, em <AlvoPasseio nome="…">; o exemplo desenhado de cada passo fica em components/previas/GuiasSeda.tsx. */
export const PASSEIOS: Record<AbaDoPasseio, { chave: string; nome: string; passos: PassoSemTela[] }> = {
  hoje: {
    chave: K.hoje,
    nome: 'Hoje',
    passos: [
      { alvo: 'plus', titulo: 'Para criar, toque no +', texto: 'Tarefa, conta, compra ou compromisso: tudo começa no +. Ele fica sempre aqui embaixo, em todas as abas.' },
      {
        alvo: 'hoje.mya',
        titulo: 'Ou peça para a Mya',
        texto: 'Toque aqui e escreva do jeito que você fala: “luz dia 10, metade cada”. A Mya cria para você. Lá no alto, a Mya mostra como ela está.',
      },
      {
        alvo: 'hoje.lista',
        titulo: 'Fez? Toque na bolinha',
        texto: 'O que você criar aparece aqui, no dia certo. Terminou ou pagou? Toque na bolinha. Tocou sem querer? Toque em Desfazer.',
        exemplo: 'feito',
      },
    ],
  },
  casa: {
    chave: K.casa,
    nome: 'Casa',
    passos: [
      {
        alvo: 'casa.tarefas',
        titulo: 'As tarefas da casa',
        texto: 'Aqui fica o que precisa ser feito na semana e quem faz. As tarefas podem revezar sozinhas: quando um faz, a próxima vez já é do outro.',
      },
      {
        alvo: 'casa.quemmora',
        titulo: 'Chame quem mora com você',
        texto: 'Toque em Quem mora (ou nos rostos do alto) e mande o convite pelo WhatsApp. Quem entrar vê as mesmas tarefas e recebe aviso quando chegar a vez de cada um.',
      },
      { alvo: 'casa.custos', titulo: 'Quanto custa a casa', texto: 'Aluguel, luz, mercado: o total do mês vem sozinho de Finanças. Toque para ver as contas lá.' },
    ],
  },
  compras: {
    chave: K.compras,
    nome: 'Compras',
    passos: [
      /* as abas organizam, o Hoje executa (DEC-M-240): a lista abre pelo bloco; a compra começa no Hoje */
      { alvo: 'compras.lista', titulo: 'A lista do mercado', texto: 'Toque em + Item para anotar o que falta, ou em Ver lista para ver tudo. Quem mora com você vê na hora no celular.' },
      { alvo: 'compras.lista', titulo: 'Na hora de ir ao mercado', texto: 'Com itens na lista, o Hoje mostra "Ir ao mercado". Toque em Começar e, no mercado, na bolinha de cada item que pegar.', exemplo: 'item' },
      { alvo: 'compras.abas', titulo: 'Uma lista para cada lugar', texto: 'Mercado, farmácia, pet: toque no nome lá em cima para trocar de lista. O + do lado cria outra.' },
    ],
  },
  dinheiro: {
    chave: K.dinheiro,
    nome: 'Finanças',
    passos: [
      {
        alvo: ['financas.montar', 'financas.principal'],
        titulo: 'Comece montando o mês',
        texto: 'São poucos passos: a sua renda e as contas que se repetem. Depois disso, o Homya mostra quanto falta pagar e quanto vai sobrar.',
      },
      { alvo: 'financas.abas', titulo: 'Da casa ou só sua', texto: 'Em Casa ficam as contas que vocês dividem. Em Pessoal, as que só você vê. Tudo junta as duas.' },
      { alvo: 'financas.setas', titulo: 'Outros meses', texto: 'Toque nas setas para ver o mês passado ou já olhar o próximo.' },
    ],
  },
  eu: {
    chave: K.eu,
    nome: 'Pessoal',
    passos: [
      { alvo: 'eu.sovoce', titulo: 'Aqui nasce só seu', texto: 'O que você cria aqui nasce em Só eu: ninguém da casa vê. Para mostrar algo à casa, mude em Quem vê.' },
      {
        alvo: ['eu.criar', 'eu.outra'],
        titulo: 'Comece com um hábito',
        texto: 'Toque em Criar um hábito e escolha um fácil, como beber água. Depois, o + do lado dele anota o dia.',
      },
    ],
  },
};
