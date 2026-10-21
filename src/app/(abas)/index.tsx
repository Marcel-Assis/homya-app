/* Hoje: o que eu faço hoje? A capa com o bom-dia (e, na fase 1, o que vence agora, com Pagar a um toque) e, embaixo,
   a lista do dia com a hora de cada coisa e o círculo de feito. */
import { Linking } from 'react-native';
import { Sun } from 'lucide-react-native';

import { Capa, Grupo, Tela, Texto, Vazio } from '@/components/ui';
import { useSessao } from '@/dados/sessao';
import { diaPorExtenso, saudacao } from '@/lib/datas';

export default function Hoje() {
  const { casa } = useSessao();
  const nome = casa?.display_name ?? 'você';
  const dia = diaPorExtenso();
  return (
    <Tela
      titulo="Hoje"
      contexto={dia[0].toUpperCase() + dia.slice(1)}
      cabecalho={
        <Capa>
          <Texto estilo="chamada" className="text-capa-texto" accessibilityRole="header">
            {saudacao()},{'\n'}
            <Texto estilo="chamada" className="font-media text-capa-texto">
              {nome}.
            </Texto>
          </Texto>
          <Texto estilo="detalhe" className="mt-10 text-capa-texto opacity-90">
            O que vence agora aparece aqui, com o botão para resolver.
          </Texto>
        </Capa>
      }>
      <Grupo rotulo="Para hoje">
        <Vazio
          icone={Sun}
          titulo="Seu dia aparece aqui"
          texto="A lista do dia, com a hora de cada coisa, chega na próxima fase. Até lá, suas tarefas continuam no homya.app."
          botao={{ titulo: 'Abrir o homya.app', aoTocar: () => Linking.openURL('https://homya.app') }}
        />
      </Grupo>
    </Tela>
  );
}
