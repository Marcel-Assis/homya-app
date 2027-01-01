/* Avisos depois da 1ª coisa feita (Gus 12/12/2026, P0 da avaliação, print a1, na Homya Seda; retenção 21/12, print A): a primeira
   conta marcada como paga abre esta janela, com o aviso que a casa recebe ("Gus pagou a luz"); a primeira tarefa feita abre a versão
   do lembrete da manhã, com as tarefas de verdade da pessoa. "Ligar os avisos" pede a permissão do celular ou do navegador;
   "Agora não" fecha. Uma vez por aparelho (dados/pedirAvisos.ts). Com os avisos já ligados, ou sem como avisar aqui, não abre.
   Quando alguém entra na casa de quem estava sozinho(a), abre com o aviso que essa pessoa vai gerar (DEC-M-268). */
import { useEffect, useState } from 'react';
import { View } from 'react-native';

import { Texto } from '@/components/ui';
import { BotaoSeda, CartaoVidro } from '@/components/ui/Seda';
import { JanelaSeda } from '@/components/ui/JanelaSeda';
import { useAvisos } from '@/dados/avisos';
import { useDados } from '@/dados/dados';
import { marcarAvisosPedidos, useAlguemChegou, usePedirAvisos } from '@/dados/pedirAvisos';
import { comArtigo } from '@/dados/regras/boasvindas';
import { exemploDaManha } from '@/dados/regras/avisos';
import { brl } from '@/lib/datas';

export function JanelaPedirAvisos() {
  const { pedido, fechar } = usePedirAvisos();
  const avisos = useAvisos();
  const { dados, eu, casaId } = useDados();
  const [ligando, setLigando] = useState(false);
  const daCasa = dados.contas.find(c => c.active && !c.private);
  useAlguemChegou(
    dados.membros.length ? casaId : null,
    dados.membros.filter(m => m.user_id !== eu).length,
    daCasa ? { titulo: daCasa.title, valor: daCasa.amount == null ? null : Number(daCasa.amount) } : null,
  );
  const podePedir = avisos.estado === 'desligado' && !avisos.escolheuDesligar;
  /* já ligados (ou sem como ligar aqui): não pergunta e não pergunta mais */
  useEffect(() => {
    if (pedido && avisos.estado !== 'carregando' && !podePedir) {
      void marcarAvisosPedidos();
      fechar();
    }
  }, [pedido, avisos.estado, podePedir, fechar]);
  if (!pedido || !podePedir) return null;
  const ligar = async () => {
    setLigando(true);
    await avisos.mudar(true).catch(() => null);
    setLigando(false);
    fechar();
  };
  if (pedido.tipo === 'tarefa') {
    const nome = dados.membros.find(m => m.user_id === eu)?.display_name?.split(' ')[0];
    return (
      <JanelaSeda aberta titulo="Quer um lembrete?" aoFechar={fechar}>
        <Texto tom="suave">Você marcou sua primeira tarefa. O Homya pode te lembrar só do que importa, assim:</Texto>
        <CartaoVidro solido>
          <Texto className="font-semi">{nome ? `Bom dia, ${nome}` : 'Bom dia'}</Texto>
          <Texto>{exemploDaManha(dados.tarefas, eu, pedido.titulo)}</Texto>
        </CartaoVidro>
        <Texto estilo="detalhe" tom="suave">
          No máximo 1 por manhã. Dá para desligar quando quiser.
        </Texto>
        <View className="gap-3">
          <BotaoSeda titulo="Ligar os lembretes" onPress={() => void ligar()} enviando={ligando} />
          <BotaoSeda titulo="Agora não" contorno onPress={fechar} />
        </View>
      </JanelaSeda>
    );
  }
  if (pedido.tipo === 'chegou') {
    const quem = dados.membros.find(m => m.user_id !== eu)?.display_name?.split(' ')[0] ?? 'Alguém';
    return (
      <JanelaSeda aberta titulo={`${quem} entrou na casa`} aoFechar={fechar}>
        <Texto tom="suave">{`Agora vocês veem as mesmas contas, tarefas e compras. Quer saber na hora quando ${quem} pagar uma conta ou fizer uma tarefa?`}</Texto>
        <Texto estilo="detalhe" tom="suave">
          O aviso chega assim, por exemplo:
        </Texto>
        <CartaoVidro solido>
          <Texto className="font-semi">Homya</Texto>
          <Texto>{pedido.titulo ? `${quem} pagou ${comArtigo(pedido.titulo)}${pedido.valor != null ? ` (${brl(pedido.valor)})` : ''}` : `${quem} fez uma tarefa da casa`}</Texto>
        </CartaoVidro>
        <View className="gap-3">
          <BotaoSeda titulo="Ligar os avisos" onPress={() => void ligar()} enviando={ligando} />
          <BotaoSeda titulo="Agora não" contorno onPress={fechar} />
        </View>
        <Texto estilo="detalhe" tom="suave" className="text-center">
          Dá para mudar quando quiser em Ajustes › Avisos.
        </Texto>
      </JanelaSeda>
    );
  }
  const conta = comArtigo(pedido.titulo);
  const paga = conta.startsWith('a ') ? 'paga' : 'pago';
  const eu1 = dados.membros.find(m => m.user_id === eu)?.display_name || 'Você';
  const outro = dados.membros.find(m => m.user_id !== eu)?.display_name;
  const sozinho = dados.casa.sozinho;
  const exemplo = sozinho ? `${conta.charAt(0).toUpperCase()}${conta.slice(1)} vence amanhã` : `${eu1} pagou ${conta}${pedido.valor != null ? ` (${brl(pedido.valor)})` : ''}`;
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
        Dá para mudar quando quiser em Ajustes › Avisos.
      </Texto>
    </JanelaSeda>
  );
}
