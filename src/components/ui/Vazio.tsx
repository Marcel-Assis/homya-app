/* Lista vazia que ensina: o ícone num quadrado de borda fina (como o símbolo), título fino, uma frase com verbo e o toque
   que resolve. Nunca só "Nada aqui". */
import { View } from 'react-native';
import type { LucideIcon } from 'lucide-react-native';

import { Botao } from './Botao';
import { Icone } from './Icone';
import { Texto } from './Texto';

export function Vazio({ icone, titulo, texto, botao }: { icone: LucideIcon; titulo: string; texto: string; botao?: { titulo: string; aoTocar: () => void } }) {
  return (
    <View className="items-center px-6 py-10">
      <View className="mb-4 h-14 w-14 items-center justify-center rounded-md border border-border">
        <Icone icone={icone} cor="destaque" tamanho={26} />
      </View>
      <Texto estilo="titulo" className="mb-1 text-center font-regular">
        {titulo}
      </Texto>
      <Texto estilo="detalhe" tom="suave" className="mb-4 text-center">
        {texto}
      </Texto>
      {botao ? <Botao titulo={botao.titulo} onPress={botao.aoTocar} /> : null}
    </View>
  );
}
