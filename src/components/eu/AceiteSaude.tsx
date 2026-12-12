/* Antes de anotar o ciclo, o humor ou um remédio (Gus 12/12/2026, P0 da avaliação, F-011, print s1, na Homya Seda, DEC-M-104):
   os três pontos em linguagem simples (fica só com você; só para mostrar e lembrar; dá para tirar e apagar) e o aceite.
   "Agora não" fecha sem guardar nada. As regras e a gravação moram em dados/aceiteSaude.ts. */
import { View } from 'react-native';

import { Texto } from '@/components/ui';
import { BotaoSeda } from '@/components/ui/Seda';
import { JanelaSeda } from '@/components/ui/JanelaSeda';
import { abrirPrivacidade } from '@/components/eu/Conta';
import { usePedidoDeAceite, type AssuntoSaude } from '@/dados/aceiteSaude';
import { useSeda } from '@/tema/TemaProvider';

const DO: Record<AssuntoSaude, string> = { ciclo: 'o ciclo', humor: 'o humor', remedios: 'os remédios' };
const PONTOS = [
  'Ficam só com você: a casa só vê se você escolher mostrar.',
  'Servem só para o Homya mostrar e lembrar o que você anotou. Nada de propaganda.',
  'Você pode tirar o aceite e apagar tudo quando quiser, em Seu perfil › Sua conta.',
];

export function JanelaAceiteSaude() {
  const { pedido, responder } = usePedidoDeAceite();
  const { cores } = useSeda();
  return (
    <JanelaSeda aberta={!!pedido} titulo={`Antes de anotar ${pedido ? DO[pedido.assunto] : ''}`} aoFechar={() => responder(false)}>
      <Texto tom="suave">Ciclo, humor e remédios são dados de saúde. A lei pede o seu aceite antes de guardá-los.</Texto>
      {PONTOS.map((t, k) => (
        <View key={t} className="flex-row items-center gap-3">
          <View style={{ width: 40, height: 40, borderRadius: 12, alignItems: 'center', justifyContent: 'center', backgroundColor: cores.superficie }}>
            <Texto className="font-semi">{String(k + 1)}</Texto>
          </View>
          <Texto className="flex-1">{t}</Texto>
        </View>
      ))}
      <View className="gap-3">
        <BotaoSeda titulo="Concordo e continuar" onPress={() => responder(true)} />
        <BotaoSeda titulo="Agora não" contorno onPress={() => responder(false)} />
      </View>
      <Texto estilo="detalhe" className="text-center font-media" accessibilityRole="link" onPress={abrirPrivacidade}>
        Ler a política de privacidade
      </Texto>
    </JanelaSeda>
  );
}
