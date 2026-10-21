/* Agora: o que eu faço agora? A chamada fina do alto ("Bom dia, Gus.") com os círculos da marca atrás.
   A linha do tempo (tarefas, contas, hábitos e compromissos de hoje) chega na fase 1. */
import { Linking } from 'react-native';
import { CalendarClock } from 'lucide-react-native';

import { Tela, Texto, Vazio } from '@/components/ui';
import { useSessao } from '@/dados/sessao';
import { diaPorExtenso, saudacao } from '@/lib/datas';

export default function Agora() {
  const { casa } = useSessao();
  const nome = casa?.display_name ?? 'você';
  return (
    <Tela
      titulo="Agora"
      brilho
      cabecalho={
        <>
          <Texto estilo="detalhe" tom="suave" className="mb-2">
            {diaPorExtenso()}
          </Texto>
          <Texto estilo="chamada" accessibilityRole="header">
            {saudacao()}, <Texto estilo="chamada" className="font-semi">{nome}</Texto>.
          </Texto>
        </>
      }>
      <Vazio
        icone={CalendarClock}
        titulo="Seu dia aparece aqui"
        texto="A linha do tempo do seu dia chega na próxima fase. Até lá, suas tarefas continuam no homya.app."
        botao={{ titulo: 'Abrir o homya.app', aoTocar: () => Linking.openURL('https://homya.app') }}
      />
    </Tela>
  );
}
