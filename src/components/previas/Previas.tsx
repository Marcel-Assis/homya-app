/* As prévias de cada seção (a peça Previa, em components/ui): três páginas com a tela de exemplo, feita das peças de verdade
   e com dados de mentira, um título e uma frase. Seção nova: uma entrada em PREVIAS, com a chave curta (até 20 letras
   minúsculas: fica na conta, em perfil.guias) e o primeiro passo da seção na última página. */
import type { ReactNode } from 'react';
import { View } from 'react-native';
import {
  ArrowLeftRight,
  Bath,
  Briefcase,
  Sun,
  BookOpen,
  Car,
  ChefHat,
  Droplet,
  Dumbbell,
  Footprints,
  Moon,
  PiggyBank,
  Plus,
  Receipt,
  ShoppingBasket,
  ShoppingCart,
  Sofa,
  Wallet,
} from 'lucide-react-native';

import { Anel, Barra, Capa, Cartao, Cartoes, corDoCartao, Grupo, Linha, LinhaItem, Previa, Texto, usePrevia, type PaginaDaPrevia } from '@/components/ui';

export type SecaoDaPrevia = 'eu' | 'casa' | 'dinheiro' | 'compras' | 'rotina';

/* a capa de exemplo: o rótulo, o número grande e a frase, como nas telas */
function CapaExemplo({ rotulo, numero, frase, children }: { rotulo: string; numero: string; frase: string; children?: ReactNode }) {
  return (
    <Capa rotulo={rotulo} className="mb-2.5">
      <Texto estilo="tituloGrande" className="-mt-1 text-capa-texto">
        {numero}
      </Texto>
      <Texto estilo="detalhe" className="mt-1 text-capa-texto opacity-80">
        {frase}
      </Texto>
      {children}
    </Capa>
  );
}

const nada = () => {};

export const PREVIAS: Record<SecaoDaPrevia, { chave: string; nome: string; acao: string; paginas: PaginaDaPrevia[] }> = {
  eu: {
    chave: 'pveu',
    nome: 'Pessoal',
    acao: 'Criar o primeiro hábito',
    paginas: [
      {
        titulo: 'Seus hábitos num olhar',
        texto: 'Cada hábito ganha um cartão com o número do dia e quanto falta para o alvo. Só você vê o que é só seu.',
        exemplo: (
          <Cartoes className="mb-0">
            <Cartao nome="Beber água" icone={Droplet} cor={corDoCartao(0)} numero="1.250" unidade="ml" detalhe="de 2.000 hoje" pct={0.62} acao={{ icone: Plus, rot: '+ copo', fn: nada }} />
            <Cartao nome="Leitura" icone={BookOpen} cor={corDoCartao(1)} numero="12" unidade="páginas" detalhe="de 20 hoje" pct={0.6} />
            <Cartao nome="Corrida" icone={Footprints} cor={corDoCartao(2)} numero="8" unidade="km" detalhe="de 15 na semana" pct={0.53} />
            <Cartao nome="Treino" icone={Dumbbell} cor={corDoCartao(3)} numero="2" unidade="treinos" detalhe="de 3 na semana" pct={0.66} />
          </Cartoes>
        ),
      },
      {
        titulo: 'Um toque por dia',
        texto: 'O que pede algo hoje aparece no Hoje, com o toque na própria linha: + copo, Fiz hoje. Sem abrir nada.',
        exemplo: (
          <Grupo rotulo="Para hoje" className="mb-0">
            <LinhaItem titulo="Beber água" detalhe={['1.250 de 2.000 ml']} direita="+ copo" aoConcluir={nada} />
            <LinhaItem titulo="Ler 20 páginas" detalhe={['Torto arado']} aoConcluir={nada} />
            <LinhaItem titulo="Dormir às 23h" detalhe={['Lembrete às 22h30']} estado="hoje" aoConcluir={nada} />
          </Grupo>
        ),
      },
      {
        titulo: 'Comece por um pronto',
        texto: 'Os prontos já sabem medir: copos de água, páginas, km, séries do treino. Você só ajusta o alvo.',
        exemplo: (
          <Grupo className="mb-0">
            <Linha titulo="Beber água" icone={Droplet} valor="2 litros" />
            <Linha titulo="Ler" icone={BookOpen} valor="20 páginas" />
            <Linha titulo="Treino" icone={Dumbbell} valor="3 por semana" />
            <Linha titulo="Dormir melhor" icone={Moon} valor="8 h" />
          </Grupo>
        ),
      },
    ],
  },

  casa: {
    chave: 'pvcasa',
    nome: 'Casa',
    acao: 'Convidar quem mora com você',
    paginas: [
      {
        titulo: 'A casa toda num lugar',
        texto: 'Cada tarefa feita dá pontos. Vencendo o desafio da semana, sai o prêmio que vocês combinaram.',
        exemplo: (
          <Capa rotulo="Desafio da semana">
            <View className="flex-row items-center gap-4">
              <Anel pct={0.72} meio="72%" rotulo="Desafio da semana: 72%" sobreCapa />
              <View className="flex-1">
                <Texto estilo="numero" className="text-capa-texto">
                  180 de 250 pts
                </Texto>
                <Texto estilo="detalhe" className="text-capa-texto opacity-80">
                  Prêmio: pizza na sexta
                </Texto>
              </View>
            </View>
          </Capa>
        ),
      },
      {
        titulo: 'Por cômodo',
        texto: 'As tarefas ficam no cômodo delas. Num olhar, você vê o que está atrasado e quem fez da última vez.',
        exemplo: (
          <Cartoes className="mb-0">
            <Cartao nome="Cozinha" icone={ChefHat} cor={corDoCartao(0)} numero="2" unidade="por fazer" detalhe="1 atrasada" tomDetalhe="atrasado" />
            <Cartao nome="Banheiro" icone={Bath} cor={corDoCartao(1)} numero="1" unidade="por fazer" detalhe="Lavar o box, sábado" />
            <Cartao nome="Sala" icone={Sofa} cor={corDoCartao(2)} numero="0" unidade="por fazer" detalhe="Tudo em dia" tomDetalhe="feito" largo />
          </Cartoes>
        ),
      },
      {
        titulo: 'Juntos, sem cobrança',
        texto: 'A lista de compras, as tarefas e as contas ficam juntas. Quem fez o quê aparece sozinho, sem ninguém precisar avisar.',
        exemplo: (
          <Grupo rotulo="Na casa" className="mb-0">
            <LinhaItem titulo="Léo lavou a louça" detalhe={['há 40 min · +10 pts']} feito />
            <LinhaItem titulo="Ana pôs 3 itens na lista" detalhe={['Leite, pão, café']} icone={ShoppingCart} />
            <LinhaItem titulo="Bia pagou a internet" detalhe={['R$ 99,90']} feito />
          </Grupo>
        ),
      },
    ],
  },

  dinheiro: {
    chave: 'pvdin',
    nome: 'Dinheiro',
    acao: 'Montar o seu mês',
    paginas: [
      {
        titulo: 'Quanto falta pagar',
        texto: 'No alto, o número que decide o mês: o que falta pagar e quanto sobra da renda.',
        exemplo: (
          <CapaExemplo rotulo="Falta pagar em novembro" numero="R$ 1.230" frase="Sobram R$ 2.140 da renda até o fim do mês">
            <View className="mt-4">
              <Barra pct={0.58} rotulo="Pago: 58%" sobreCapa />
            </View>
          </CapaExemplo>
        ),
      },
      {
        titulo: 'Contas que pagam num toque',
        texto: 'A conta que vence aparece no Hoje. O círculo paga; a que varia, como a luz, pede o valor antes.',
        exemplo: (
          <Grupo rotulo="A pagar" className="mb-0">
            <LinhaItem titulo="Internet" detalhe={['vence hoje']} estado="hoje" direita="R$ 99,90" aoConcluir={nada} />
            <LinhaItem titulo="Luz" detalhe={['dia 24 · varia']} direita="R$ 180" aoConcluir={nada} />
            <LinhaItem titulo="Aluguel" detalhe={['Pago por Léo']} feito direita="R$ 2.400" />
          </Grupo>
        ),
      },
      {
        titulo: 'Para onde vai cada real',
        texto: 'Gastos do dia a dia, mercado e carro em cartões. E o que você guarda para a viagem ou a reserva.',
        exemplo: (
          <Cartoes className="mb-0">
            <Cartao nome="Contas" icone={Receipt} cor={corDoCartao(0)} numero="R$ 3.520" detalhe="7 no mês" pct={0.65} />
            <Cartao nome="Dia a dia" icone={Wallet} cor={corDoCartao(1)} numero="R$ 640" detalhe="R$ 21 por dia" pct={0.4} />
            <Cartao nome="Carro" icone={Car} cor={corDoCartao(2)} numero="R$ 420" detalhe="11,8 km/l" pct={0.7} />
            <Cartao nome="Viagem" icone={PiggyBank} cor={corDoCartao(3)} numero="R$ 1.300" detalhe="de R$ 8.000" pct={0.16} />
          </Cartoes>
        ),
      },
    ],
  },

  compras: {
    chave: 'pvcompras',
    nome: 'Compras',
    acao: 'Anotar o primeiro item',
    paginas: [
      {
        titulo: 'A lista da casa',
        texto: 'Todo mundo anota na mesma lista. No alto, quanto deve dar pelo último preço e quanto sobra da verba.',
        exemplo: (
          <CapaExemplo rotulo="Na lista" numero="12 itens" frase="Deve dar R$ 287 · sobram R$ 513 da verba do mês" />
        ),
      },
      {
        titulo: 'Na ordem do mercado',
        texto: 'A lista se divide pelas seções do mercado. "Costuma acabar" lembra o que vocês compram sempre.',
        exemplo: (
          <Grupo rotulo="Hortifruti" className="mb-0">
            <LinhaItem titulo="Banana" detalhe={['1 kg · R$ 6,99']} aoConcluir={nada} />
            <LinhaItem titulo="Tomate" detalhe={['6 un']} aoConcluir={nada} />
            <LinhaItem titulo="Alface" detalhe={['Costuma acabar a cada 7 dias']} icone={ShoppingBasket} />
          </Grupo>
        ),
      },
      {
        titulo: 'No mercado, o total na hora',
        texto: 'O círculo põe no carrinho e o total acompanha. Ao finalizar, o Homya guarda os preços para a próxima.',
        exemplo: (
          <Capa rotulo="No carrinho">
            <Texto estilo="tituloGrande" className="-mt-1 text-capa-texto">
              R$ 112,79
            </Texto>
            <Texto estilo="detalhe" className="mt-1 text-capa-texto opacity-80">
              8 de 12 itens · R$ 687 da verba ainda livres
            </Texto>
            <View className="mt-4">
              <Barra pct={0.66} rotulo="8 de 12 itens" sobreCapa />
            </View>
          </Capa>
        ),
      },
    ],
  },

  rotina: {
    chave: 'pvrotina',
    nome: 'Rotina',
    acao: 'Montar a rotina',
    paginas: [
      {
        titulo: 'Um modelo para cada tipo de dia',
        texto: 'Trabalho, folga ou o que você criar, cada um com os horários e o que fazer. A escala diz qual é cada dia.',
        exemplo: (
          <Cartoes className="mb-0">
            <Cartao nome="Trabalho" icone={Briefcase} cor={corDoCartao(0)} numero="7h" unidade=" às 19h" detalhe="5 coisas · dormir 22h30" />
            <Cartao nome="Folga" icone={Sun} cor={corDoCartao(0)} numero="8h" unidade=" acordar" detalhe="4 coisas · dormir 0h" />
          </Cartoes>
        ),
      },
      {
        titulo: 'O Hoje mostra o dia inteiro',
        texto: 'O que é agora, o que vem depois e, à noite, a hora de dormir com o que fazer antes.',
        exemplo: (
          <Grupo rotulo="No trabalho · 7h às 19h" className="mb-0">
            <LinhaItem titulo="Conferir a escala da equipe" direita="7h30" aoConcluir={nada} />
            <LinhaItem titulo="Relatório do turno" direita="18h30" aoConcluir={nada} />
            <Linha titulo="Dormir" icone={Moon} valor="22h30" />
          </Grupo>
        ),
      },
      {
        titulo: 'Imprevisto muda só o dia',
        texto: 'Trocou o plantão, atrasou, virou dia livre: toque no tipo do dia no Hoje. A escala segue igual depois.',
        exemplo: (
          <Grupo className="mb-0">
            <Linha titulo="Hoje é" icone={Briefcase} valor="Folga" />
            <Linha titulo="Trocar com outro dia" icone={ArrowLeftRight} valor="sex 14/11" />
          </Grupo>
        ),
      },
    ],
  },
};

/* o controle da prévia da seção (antes de qualquer return da tela): `abrir` vai no ? do alto (Tela ajuda) */
export const useComoFunciona = (secao: SecaoDaPrevia) => usePrevia(PREVIAS[secao].chave);

/* a prévia da seção: abre sozinha na primeira vez; `acao` é o primeiro passo dela */
export function PreviaDaSecao({ secao, controle, acao, acaoTitulo }: { secao: SecaoDaPrevia; controle: ReturnType<typeof useComoFunciona>; acao?: () => void; acaoTitulo?: string }) {
  const P = PREVIAS[secao];
  return <Previa aberta={controle.aberta} secao={P.nome} paginas={P.paginas} acao={acao ? { titulo: acaoTitulo ?? P.acao, fn: acao } : undefined} aoFechar={controle.fechar} />;
}
