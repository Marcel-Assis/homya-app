/* O guia de uso de cada aba da Homya Seda (Gus 06/12/2026: "precisa explicar bem pra quem é leigo"). Linguagem simples: frases
   curtas, sem termo técnico, dizendo onde tocar e o que acontece. Abre sozinho uma vez na primeira visita à aba, só para quem chegou
   depois da Seda; quem já usava o app vê uma vez a novidade "O Homya mudou de cara" no Hoje, e os guias ficam no ? do alto.
   As chaves (até 20 letras minúsculas) ficam na conta, em perfil.guias, como as do Como funciona antigo (Previas.tsx).
   Nos exemplos, só nomes de mentira (Bia e Léo). */
import { useEffect, useState } from 'react';
import { Text, View } from 'react-native';

import { CampoIA, GuiaSeda, LinhaAgenda, type PaginaDoGuia } from '@/components/ui';
import { useDicas } from '@/dados/dicas';
import { CHAVES_DOS_GUIAS as K, jaUsava } from '@/dados/regras/guias';
import { useSessao } from '@/dados/sessao';
import { useSeda } from '@/tema/TemaProvider';
import { tam } from '@/tema/escala';
import { FONTE } from '@/tema/tokens';

export type AbaDoGuia = 'hoje' | 'eu' | 'casa' | 'compras' | 'dinheiro';


const nada = () => {};

/* um número grande com a frase embaixo, como os cartões das abas */
function Numero({ rotulo, valor, frase }: { rotulo: string; valor: string; frase: string }) {
  const { cores } = useSeda();
  return (
    <View style={{ paddingVertical: tam(10) }}>
      <Text style={{ fontSize: tam(12), letterSpacing: tam(1.8), color: cores['texto-suave'], fontFamily: FONTE.regular }}>{rotulo.toUpperCase()}</Text>
      <Text style={{ fontSize: tam(30), color: cores.texto, fontFamily: FONTE.leve, marginTop: tam(4) }}>{valor}</Text>
      <Text style={{ fontSize: tam(14), color: cores['texto-suave'], fontFamily: FONTE.regular, marginTop: tam(2) }}>{frase}</Text>
    </View>
  );
}

const campo = (frase: string) => <CampoIA sugestoes={[frase]} aoTocar={nada} compacto solido />;

export const GUIAS: Record<AbaDoGuia, { chave: string; nome: string; paginas: PaginaDoGuia[] }> = {
  hoje: {
    chave: K.hoje,
    nome: 'Hoje',
    paginas: [
      {
        titulo: 'Aqui fica o seu dia',
        texto: 'Esta tela mostra o que tem para hoje e amanhã: as tarefas da casa, as contas que vencem e os compromissos. O que tem horário aparece na ordem do relógio. Para ver a semana ou o mês inteiro, toque no calendário lá em cima.',
        exemplo: (
          <>
            <LinhaAgenda semana="" dia="19h" categoria="cat-limpeza" nome="Tirar o lixo" detalhe="sua vez" feito={false} aoMarcar={nada} />
            <LinhaAgenda semana="" dia="10" categoria="cat-servicos" nome="Internet" detalhe="R$ 119,90 · vence hoje" feito={false} aoMarcar={nada} />
          </>
        ),
      },
      {
        titulo: 'Fez? Toque na bolinha',
        texto: 'Terminou uma tarefa ou pagou uma conta? Toque na bolinha do lado direito. Ela fica marcada e o nome fica riscado. Tocou sem querer? Toque em Desfazer, no aviso que aparece embaixo.',
        exemplo: (
          <>
            <LinhaAgenda semana="" dia="8h" categoria="cat-limpeza" nome="Dar comida ao gato" detalhe="feito por você" feito aoMarcar={nada} />
            <LinhaAgenda semana="" dia="21h" categoria="cat-limpeza" nome="Lavar a louça" detalhe="vez do Léo" feito={false} aoMarcar={nada} />
          </>
        ),
      },
      {
        titulo: 'A cor mostra o que é',
        texto: 'O risquinho colorido à esquerda ajuda a achar as coisas. Lilás é tarefa da casa. Nas contas, cada tipo tem a sua cor: verde é aluguel e condomínio, laranja é luz, água e internet.',
        exemplo: (
          <>
            <LinhaAgenda semana="" dia="5" categoria="cat-casa" nome="Aluguel" detalhe="R$ 2.400 · vence dia 5" feito={false} aoMarcar={nada} />
            <LinhaAgenda semana="" dia="24" categoria="cat-servicos" nome="Luz" detalhe="mais ou menos R$ 180" feito={false} aoMarcar={nada} />
            <LinhaAgenda semana="" dia="21h" categoria="cat-limpeza" nome="Lavar a louça" detalhe="vez do Léo" feito={false} aoMarcar={nada} />
          </>
        ),
      },
      {
        titulo: 'Escreva o que precisa',
        texto: 'Embaixo da tela tem um campo para escrever do jeito que você falaria. Por exemplo: "Luz dia 10, metade cada". O Homya cria a conta para você. Para ver este guia de novo, toque no ponto de interrogação lá em cima.',
        exemplo: campo('Lembrar de tirar o lixo às 20h'),
      },
    ],
  },
  eu: {
    chave: K.eu,
    nome: 'Pessoal',
    paginas: [
      {
        titulo: 'O que é só seu',
        texto: 'Aqui ficam as coisas só suas. Ninguém da casa vê. Por exemplo: beber água, ler, treinar, tomar remédio e as suas anotações.',
      },
      {
        titulo: 'Anote o que fez no dia',
        texto: 'Toque no botão de mais (+) do lado do hábito para anotar quanto fez hoje. A barrinha enche até chegar no que você quer por dia.',
      },
      {
        titulo: 'Comece com um',
        texto: 'Toque em Novo, ao lado de "Seus hábitos", para criar um hábito. Comece com um só, o mais fácil.',
      },
    ],
  },
  casa: {
    chave: K.casa,
    nome: 'Casa',
    paginas: [
      {
        titulo: 'A semana da casa',
        texto: 'Aqui você vê as tarefas da semana, quem fez cada uma e os recados de quem mora junto.',
        exemplo: (
          <>
            <LinhaAgenda semana="TER" dia="19h" categoria="cat-limpeza" nome="Tirar o lixo" detalhe="vez da Bia" morador={{ iniciais: 'B', n: 1 }} feito={false} aoMarcar={nada} />
            <LinhaAgenda semana="SÁB" dia="10h" categoria="cat-limpeza" nome="Limpar o banheiro" detalhe="vez do Léo" morador={{ iniciais: 'L', n: 2 }} feito={false} aoMarcar={nada} />
          </>
        ),
      },
      {
        titulo: 'Cada vez é de alguém',
        texto: 'As tarefas podem revezar sozinhas: quando um faz, a próxima vez já fica com o outro. O Homya avisa no celular de quem é a vez.',
      },
      {
        titulo: 'Chame quem mora com você',
        texto: 'Mais embaixo, em "Mais da casa", toque em Moradores e mande o convite pelo WhatsApp. Quem entrar vê a mesma casa: as mesmas tarefas, contas e compras.',
      },
    ],
  },
  compras: {
    chave: K.compras,
    nome: 'Compras',
    paginas: [
      {
        titulo: 'Uma lista só para a casa',
        texto: 'Todo mundo da casa vê e mexe na mesma lista. Se alguém põe um item, ele aparece na hora no celular dos outros.',
      },
      {
        titulo: 'Para pôr um item',
        texto: 'Escreva no campo "Anotar" e toque no botão de mais (+). Por exemplo: leite, arroz, sabão em pó.',
      },
      {
        titulo: 'No mercado',
        texto: 'Pegou o item? Toque na bolinha do lado dele. Ele sai da lista. Outras listas, como farmácia e pet, ficam nas abas de cima.',
      },
    ],
  },
  dinheiro: {
    chave: K.dinheiro,
    nome: 'Finanças',
    paginas: [
      {
        titulo: 'As contas do mês',
        texto: 'Aqui você vê o que falta pagar no mês, o que já foi pago e quanto deve sobrar. Use as setas do alto para ver outro mês.',
        exemplo: <Numero rotulo="Falta pagar" valor="R$ 1.849,40" frase="1 de 8 contas pagas" />,
      },
      {
        titulo: 'Pagou? Toque na bolinha',
        texto: 'Quando pagar uma conta, toque na bolinha do lado dela. Quem mora com você fica sabendo que já foi paga.',
        exemplo: <LinhaAgenda semana="SEX" dia="10" categoria="cat-servicos" nome="Internet" detalhe="R$ 119,90 · paga pela Bia" morador={{ iniciais: 'B', n: 1 }} feito aoMarcar={nada} />,
      },
      {
        titulo: 'Quem deve para quem',
        texto: 'Se vocês dividem as contas, o Homya faz a conta de quem deve quanto para quem. Isso aparece em "Acerto do mês". Depois de acertar, toque em Recebi.',
      },
      {
        titulo: 'Para onde foi o dinheiro',
        texto: 'Mostra em que o dinheiro foi gasto: moradia, mercado, transporte… Cada tipo tem a sua cor, a mesma das listas.',
      },
    ],
  },
};

/* a novidade para quem já usava o app, uma vez, no Hoje */
const O_QUE_MUDOU: { chave: string; paginas: PaginaDoGuia[] } = {
  chave: K.mudou,
  paginas: [
    {
      titulo: 'O Homya mudou de cara',
      texto:
        'Está tudo aqui, só mudou de lugar.\n\n• O Hoje agora fica no meio do menu de baixo. As outras abas são Pessoal, Casa, Compras e Finanças.\n\n• Cada aba mostra só o que é dela. O mês e o acerto estão em Finanças. A semana da casa está na Casa.\n\n• Embaixo da tela tem um campo para escrever o que precisa, do jeito que você falaria.\n\n• As cores agora querem dizer algo: cada tipo de conta tem a sua.\n\nPara entender uma tela, toque no ponto de interrogação lá em cima.',
    },
  ],
};

/* abre sozinho uma vez (marca como visto ao abrir, na conta e no aparelho); `abrir` é o ? do alto */
function useUmaVez(chave: string, pode: boolean) {
  const { mostra, marcar } = useDicas();
  const [manual, setManual] = useState(false);
  const primeira = pode && mostra(chave);
  useEffect(() => {
    if (!primeira) return;
    setManual(true);
    marcar(chave);
  }, [primeira, chave, marcar]);
  return { aberta: manual || primeira, abrir: () => setManual(true), fechar: () => setManual(false) };
}

/* o controle do guia da aba (antes de qualquer return da tela): abre sozinho só para quem chegou depois da Seda */
export function useGuiaDaAba(aba: AbaDoGuia) {
  const { sessao } = useSessao();
  return useUmaVez(GUIAS[aba].chave, !!sessao && !jaUsava(sessao.user.created_at));
}

export function GuiaDaAba({ aba, controle }: { aba: AbaDoGuia; controle: ReturnType<typeof useGuiaDaAba> }) {
  const G = GUIAS[aba];
  return <GuiaSeda aberta={controle.aberta} secao={G.nome} paginas={G.paginas} aoFechar={controle.fechar} />;
}

/* a novidade "O Homya mudou de cara": uma vez, só para quem já usava; no Hoje, depois do guia (que ele não vê) */
export function OQueMudou() {
  const { sessao } = useSessao();
  const c = useUmaVez(O_QUE_MUDOU.chave, !!sessao && jaUsava(sessao.user.created_at));
  return <GuiaSeda aberta={c.aberta} secao="Novidade" paginas={O_QUE_MUDOU.paginas} fim="Entendi" aoFechar={c.fechar} />;
}
