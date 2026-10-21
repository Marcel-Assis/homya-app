/* Agora: o que eu faço agora? A linha do tempo (tarefas, contas, hábitos e compromissos de hoje) chega na fase 1. */
import { Linking } from 'react-native';
import { CalendarClock } from 'lucide-react-native';

import { Tela, Vazio } from '@/components/ui';
import { useSessao } from '@/dados/sessao';
import { diaPorExtenso } from '@/lib/datas';

export default function Agora() {
  const { casa } = useSessao();
  return (
    <Tela titulo="Agora" subtitulo={diaPorExtenso()}>
      <Vazio
        icone={CalendarClock}
        titulo={`Oi, ${casa?.display_name ?? 'você'}`}
        texto="A linha do tempo do seu dia chega na próxima fase. Até lá, suas tarefas continuam no homya.app."
        botao={{ titulo: 'Abrir o homya.app', aoTocar: () => Linking.openURL('https://homya.app') }}
      />
    </Tela>
  );
}
