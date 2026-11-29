import { useState } from 'react';
import { ScrollView, View, useWindowDimensions } from 'react-native';
import { BotaoLab, CartaoLab, TextoLab } from '../componentes/pecas';
import { modulosLab } from '../lab/modulos';
import { espacoLab, temasLab, type ModoLab } from '../tema/tokens';

/** Protótipo de apresentação. Não exportar como rota até existir autorização remota. */
export function PainelLab({ aoVoltar, modoInicial = 'claro' }: { aoVoltar: () => void; modoInicial?: ModoLab }) {
  const [modo, definirModo] = useState<ModoLab>(modoInicial);
  const cores = temasLab[modo];
  const { width, fontScale } = useWindowDimensions();
  const duasColunas = width >= 360 && fontScale <= 1.25;
  return <ScrollView style={{ flex: 1, backgroundColor: cores.fundo }} contentContainerStyle={{ padding: espacoLab.xl, gap: espacoLab.xl, maxWidth: 720, width: '100%', alignSelf: 'center' }}>
    <BotaoLab cores={cores} titulo="Voltar ao Homya atual" aoTocar={aoVoltar} />
    <View style={{ gap: espacoLab.sm }}>
      <TextoLab cores={cores} papel="titulo">Homya Lab</TextoLab>
      <TextoLab cores={cores}>Seu espaço para experimentar o futuro.</TextoLab>
      <TextoLab cores={cores} papel="legenda">Protótipo · sem dados reais</TextoLab>
    </View>
    <CartaoLab cores={cores}>
      <TextoLab cores={cores} papel="legenda">Versão experimental</TextoLab>
      <TextoLab cores={cores} papel="subtitulo">0.1.0</TextoLab>
      <TextoLab cores={cores}>Fundação da nova arquitetura</TextoLab>
    </CartaoLab>
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: espacoLab.md }}>
      {modulosLab.map(modulo => <View key={modulo.id} style={{ flexBasis: duasColunas ? '46%' : '100%', flexGrow: 1 }}><CartaoLab cores={cores}>
        <TextoLab cores={cores} papel="subtitulo">{modulo.nome}</TextoLab>
        <TextoLab cores={cores} papel="legenda">{modulo.estado}</TextoLab>
      </CartaoLab></View>)}
    </View>
    <BotaoLab cores={cores} titulo={modo === 'claro' ? 'Experimentar tema escuro' : 'Experimentar tema claro'} aoTocar={() => definirModo(m => m === 'claro' ? 'escuro' : 'claro')} />
    <TextoLab cores={cores} papel="legenda">Os módulos ainda não são navegáveis. A autorização do Lab será integrada separadamente.</TextoLab>
  </ScrollView>;
}
