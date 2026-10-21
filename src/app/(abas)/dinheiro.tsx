/* Dinheiro: quanto falta pagar? A capa com o número grande do mês, entrou e sobra ao lado, e as contas embaixo.
   Os valores chegam na fase 3; até lá, a tela já tem o desenho e diz onde ver hoje. */
import { Linking } from 'react-native';

import { Bloco, Blocos, Botao, Capa, Tela, Texto } from '@/components/ui';

const MESES = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];

export default function Dinheiro() {
  const mes = MESES[new Date().getMonth()];
  return (
    <Tela titulo="Dinheiro" contexto="Seu e da casa">
      <Capa className="mb-2.5">
        <Texto estilo="rotulo" className="text-capa-texto opacity-75">
          Falta pagar em {mes}
        </Texto>
        <Texto estilo="titulo" className="mt-2 font-regular text-capa-texto">
          As contas chegam na fase 3
        </Texto>
        <Texto estilo="detalhe" className="mt-1 text-capa-texto opacity-80">
          Aqui vai ficar quanto falta pagar no mês, com a próxima conta e o botão de pagar.
        </Texto>
      </Capa>
      <Blocos>
        <Bloco className="w-[48.5%]" rotulo="Entrou" valor="Em breve" detalhe="Renda e extras" />
        <Bloco className="w-[48.5%]" quente rotulo="Sobra" valor="Em breve" detalhe="O que fica livre" />
      </Blocos>
      <Botao titulo="Ver no homya.app" tipo="contorno" onPress={() => Linking.openURL('https://homya.app')} />
    </Tela>
  );
}
