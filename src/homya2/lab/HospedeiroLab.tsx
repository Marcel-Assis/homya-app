import { useEffect, useState } from 'react';
import { AppState, View } from 'react-native';
import { type AutorizacaoLab, type EstadoLab, podeAbrirLab } from '../core/acesso';
import { Homya2 } from '../telas/Homya2';
import { BotaoLab, TextoLab } from '../componentes/pecas';
import { espacoLab, temasLab } from '../tema/tokens';
import { criarPortaoLab } from './portao';

type Consulta = () => Promise<AutorizacaoLab | null>;
/** O hospedeiro recebe uma consulta estável vinculada à sessão atual; ao mudar a
 * conta ou a consulta, descarta o produto montado imediatamente, antes do efeito.
 */
export function HospedeiroLab({ conta, consultar, aoVoltar }: { conta: string | null; consultar: Consulta; aoVoltar: () => void }) {
  const [registro, definirRegistro] = useState<{ consulta: Consulta; conta: string; estado: EstadoLab } | null>(null);
  const [tentativa, tentar] = useState(0);
  useEffect(() => {
    if (!conta) return;
    let vivo = true;
    const portao = criarPortaoLab(conta, consultar, estado => {
      if (vivo) definirRegistro({ consulta: consultar, conta, estado });
    });
    const assinatura = AppState.addEventListener('change', atual => {
      if (atual === 'active') portao.iniciar();
      else portao.suspender();
    });
    if (AppState.currentState === 'active') portao.iniciar();
    return () => {
      vivo = false;
      assinatura.remove();
      portao.suspender();
    };
  }, [conta, consultar, tentativa]);
  const estado = registro?.consulta === consultar && registro.conta === conta ? registro.estado : null;
  if (estado && AppState.currentState === 'active' && podeAbrirLab(estado, conta, Date.now())) {
    return <Homya2 aoSair={aoVoltar} />;
  }
  const cores = temasLab.claro;
  return <View style={{ flex: 1, padding: espacoLab.xl, gap: espacoLab.md, justifyContent: 'center', backgroundColor: cores.fundo }}>
    <TextoLab cores={cores} papel="titulo">Homya Lab</TextoLab>
    <TextoLab cores={cores}>{estado?.estado === 'verificando' ? 'Verificando acesso…' : 'Acesso experimental indisponível.'}</TextoLab>
    {conta && estado?.estado !== 'verificando' && <BotaoLab cores={cores} titulo="Tentar novamente" aoTocar={() => tentar(n => n + 1)} />}
    <BotaoLab cores={cores} titulo="Voltar ao Homya atual" aoTocar={aoVoltar} />
  </View>;
}
