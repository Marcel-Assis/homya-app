/* Chamar quem mora com você (Gus 12/12/2026, P0 da avaliação, print c1, na Homya Seda): a janela mostra o motivo ("para dividir a
   luz", quando veio de uma conta sem dono), a mensagem exata que a pessoa recebe (sem nada das contas: Gus, "no compartilhar não
   coloque a conta"), "Mandar pelo WhatsApp" e "Copiar o convite". Abre logo depois de criar uma casa nova (Casa criada!) e quando a
   pessoa pede (abrirConvite: o "Me mostre" do Próximo passo, a busca, a Ajuda, a conta sem dono no Hoje). */
import { View } from 'react-native';

import { Texto } from '@/components/ui';
import { BotaoSeda, CartaoVidro } from '@/components/ui/Seda';
import { JanelaSeda } from '@/components/ui/JanelaSeda';
import { useConvidarAgora, useConvite } from '@/dados/convite';

export function JanelaConvidarAgora() {
  const { aberta, criada, fechar, motivo } = useConvidarAgora();
  const { codigo, mensagem, whatsapp, copiar } = useConvite();
  const titulo = motivo ? `Chamar quem mora com você para dividir ${motivo}` : criada ? 'Casa criada! Chame quem mora com você' : 'Chamar quem mora com você';
  return (
    <JanelaSeda aberta={aberta && !!codigo} titulo={titulo} aoFechar={fechar}>
      <Texto tom="suave">
        {`A pessoa recebe esta mensagem, sem nada das contas. Ao entrar, já vê ${motivo ? `${motivo} esperando alguém` : 'as contas, as tarefas e a lista da casa'}:`}
      </Texto>
      <CartaoVidro solido>
        <Texto selectable>{`“${mensagem ?? ''}”`}</Texto>
      </CartaoVidro>
      <View className="gap-3">
        <BotaoSeda titulo="Mandar pelo WhatsApp" onPress={() => void whatsapp().then(fechar)} />
        <BotaoSeda titulo="Copiar o convite" contorno onPress={() => void copiar().then(fechar)} />
      </View>
    </JanelaSeda>
  );
}
