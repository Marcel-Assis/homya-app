/* Avisos depois do 1º "pagou" (Gus 12/12/2026, P0 da avaliação, print a1, na Homya Seda): a primeira conta marcada como paga abre
   esta janela, com o aviso que a casa recebe ("Gus pagou a luz"). "Ligar os avisos" pede a permissão do celular ou do navegador;
   "Agora não" fecha. Uma vez por aparelho (dados/pedirAvisos.ts). Com os avisos já ligados, ou sem como avisar aqui, não abre. */
import { useEffect, useState } from 'react';
import { View } from 'react-native';

import { Texto } from '@/components/ui';
import { BotaoSeda, CartaoVidro } from '@/components/ui/Seda';
import { JanelaSeda } from '@/components/ui/JanelaSeda';
import { useAvisos } from '@/dados/avisos';
import { useDados } from '@/dados/dados';
import { marcarAvisosPedidos, usePedirAvisos } from '@/dados/pedirAvisos';
import { comArtigo } from '@/dados/regras/boasvindas';
import { brl } from '@/lib/datas';

export function JanelaPedirAvisos() {
  const { pedido, fechar } = usePedirAvisos();
  const avisos = useAvisos();
  const { dados, eu } = useDados();
  const [ligando, setLigando] = useState(false);
  const podePedir = avisos.estado === 'desligado' && !avisos.escolheuDesligar;
  /* já ligados (ou sem como ligar aqui): não pergunta e não pergunta mais */
  useEffect(() => {
    if (pedido && avisos.estado !== 'carregando' && !podePedir) {
      void marcarAvisosPedidos();
      fechar();
    }
  }, [pedido, avisos.estado, podePedir, fechar]);
  if (!pedido || !podePedir) return null;
  const conta = comArtigo(pedido.titulo);
  const paga = conta.startsWith('a ') ? 'paga' : 'pago';
  const eu1 = dados.membros.find(m => m.user_id === eu)?.display_name || 'Você';
  const outro = dados.membros.find(m => m.user_id !== eu)?.display_name;
  const sozinho = dados.casa.sozinho;
  const exemplo = sozinho ? `${conta.charAt(0).toUpperCase()}${conta.slice(1)} vence amanhã` : `${eu1} pagou ${conta}${pedido.valor != null ? ` (${brl(pedido.valor)})` : ''}`;
  const ligar = async () => {
    setLigando(true);
    await avisos.mudar(true).catch(() => null);
    setLigando(false);
    fechar();
  };
  return (
    <JanelaSeda aberta titulo={`Pronto: ${conta} está ${paga}`} aoFechar={fechar}>
      <Texto tom="suave">
        {sozinho
          ? 'Quer um lembrete antes de cada conta vencer? Assim nada passa da data.'
          : `Quer que ${outro ?? 'quem mora com você'} receba “${eu1} pagou ${conta}” na hora? E você fica sabendo quando ${outro ?? 'alguém'} pagar uma conta.`}
      </Texto>
      <CartaoVidro solido>
        <Texto className="font-semi">Homya</Texto>
        <Texto>{exemplo}</Texto>
      </CartaoVidro>
      <View className="gap-3">
        <BotaoSeda titulo="Ligar os avisos" onPress={() => void ligar()} enviando={ligando} />
        <BotaoSeda titulo="Agora não" contorno onPress={fechar} />
      </View>
      <Texto estilo="detalhe" tom="suave" className="text-center">
        Dá para mudar quando quiser em Seu perfil › Avisos.
      </Texto>
    </JanelaSeda>
  );
}
