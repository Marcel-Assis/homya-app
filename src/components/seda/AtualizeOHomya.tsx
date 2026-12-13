/* A tela "Atualize o Homya" (Gus 13/12/2026, DEC-M-175): quem está num build abaixo do mínimo (app_config.versao_minima, mudado no
   painel do admin) vê só esta tela, com ou sem login, e só sai atualizando. O botão abre a loja; no Android, quem ainda não entrou no
   teste fechado tem o link do teste embaixo. Ao voltar da loja já atualizado, o app abre normal. Nunca aparece na web. */
import { Linking, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { RefreshCw } from 'lucide-react-native';

import { BotaoSeda, FundoLuz } from '@/components/ui';
import { LOJA } from '@/dados/regras/atualizar';
import { useSeda } from '@/tema/TemaProvider';
import { ESPACO_SEDA } from '@/tema/seda';
import { FONTE } from '@/tema/tokens';
import { tam } from '@/tema/escala';

export function AtualizeOHomya({ plataforma }: { plataforma: 'android' | 'ios' }) {
  const { cores, modo, cor } = useSeda();
  const android = plataforma === 'android';
  const abrir = (url: string) => Linking.openURL(url).catch(() => {});
  return (
    <View style={[s.tela, { backgroundColor: cores.fundo }]}>
      <FundoLuz modo={modo} cor={cor} />
      <SafeAreaView style={s.meio}>
        <RefreshCw color={cores.texto} size={tam(40)} strokeWidth={2} />
        <Text style={[s.titulo, { color: cores.texto }]} accessibilityRole="header">
          Atualize o Homya
        </Text>
        <Text style={[s.texto, { color: cores['texto-suave'] }]}>
          {`Esta versão do app ficou antiga. Atualize na ${android ? 'Play Store' : 'App Store'} para continuar usando.`}
        </Text>
        <Text style={[s.texto, { color: cores['texto-suave'] }]}>Suas coisas continuam guardadas.</Text>
        <View style={s.botao}>
          <BotaoSeda titulo={android ? 'Atualizar na Play Store' : 'Atualizar na App Store'} onPress={() => abrir(android ? LOJA.android : LOJA.ios)} />
        </View>
        {android ? (
          <Text accessibilityRole="link" onPress={() => abrir(LOJA.androidTeste)} style={[s.link, { color: cores.texto }]}>
            Não aparece o botão Atualizar? Entre no teste por aqui
          </Text>
        ) : null}
      </SafeAreaView>
    </View>
  );
}

const s = StyleSheet.create({
  tela: { flex: 1 },
  meio: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: ESPACO_SEDA[6], gap: ESPACO_SEDA[2] },
  titulo: { fontSize: tam(28), fontFamily: FONTE.semi, textAlign: 'center', marginTop: ESPACO_SEDA[3] },
  texto: { fontSize: tam(17), lineHeight: tam(24), fontFamily: FONTE.regular, textAlign: 'center' },
  botao: { flexDirection: 'row', minWidth: tam(260), marginTop: ESPACO_SEDA[4] },
  link: { fontSize: tam(15), fontFamily: FONTE.media, textAlign: 'center', textDecorationLine: 'underline', paddingVertical: ESPACO_SEDA[3], minHeight: ESPACO_SEDA.toque },
});
