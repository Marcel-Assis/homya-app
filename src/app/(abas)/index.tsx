/* Hoje: o que eu faço hoje? O bom-dia grande e fino, com o nome em negrito; logo abaixo, o cartão Agora (a capa preta
   com o sol), que na fase 1 mostra a próxima coisa com o botão que resolve; depois, a lista do dia. */
import { Linking } from 'react-native';

import { IconeHomya } from '@/components/IconesHomya';
import { Capa, Grupo, Tela, Texto, Vazio } from '@/components/ui';
import { useSessao } from '@/dados/sessao';
import { useTema } from '@/tema/TemaProvider';
import { diaPorExtenso, saudacao } from '@/lib/datas';

export default function Hoje() {
  const { casa } = useSessao();
  const { cores } = useTema();
  const nome = casa?.display_name ?? 'você';
  const dia = diaPorExtenso();
  return (
    <Tela
      titulo="Hoje"
      contexto={dia[0].toUpperCase() + dia.slice(1)}
      cabecalho={
        <Texto estilo="chamada" accessibilityRole="header">
          {saudacao()},{'\n'}
          <Texto estilo="chamada" className="font-semi">
            {nome}.
          </Texto>
        </Texto>
      }>
      <Capa className="mb-6">
        <Texto estilo="rotulo" className="text-capa-texto opacity-75">
          Agora
        </Texto>
        <Texto estilo="titulo" className="mt-2 font-regular text-capa-texto">
          Nada vence agora
        </Texto>
        <Texto estilo="detalhe" className="mt-1 text-capa-texto opacity-80">
          Na próxima fase, a próxima coisa do dia aparece aqui, com o botão para resolver.
        </Texto>
      </Capa>
      <Grupo rotulo="Depois">
        <Vazio
          desenho={<IconeHomya nome="hoje" tamanho={26} cor={cores.foreground} />}
          titulo="Seu dia aparece aqui"
          texto="A lista do dia, com a hora de cada coisa, chega na próxima fase. Até lá, suas tarefas continuam no homya.app."
          botao={{ titulo: 'Abrir o homya.app', aoTocar: () => Linking.openURL('https://homya.app') }}
        />
      </Grupo>
    </Tela>
  );
}
