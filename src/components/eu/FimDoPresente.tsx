/* O fim do presente de 14 dias (print 8 do plano do Plus, ok do Gus 06/12/2026 21:35Z; DEC-M-052): uma vez, no Hoje, para quem ficou
   no Grátis. O que a casa fez no período (só números reais, os zerados somem), o que muda no Grátis sem culpa, e o caminho para o Plus.
   A regra (quando aparece, o que conta) está em regras/planos.ts: presenteQueAcabou e feitoNoPresente */
import { useEffect, useState } from 'react';
import { Platform, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';

import { BotaoSeda, CartaoVidro } from '@/components/ui/Seda';
import { JanelaSeda } from '@/components/ui/JanelaSeda';
import { tentarPresentePendente } from '@/dados/boasvindas';
import { useDados } from '@/dados/dados';
import { usePerfil } from '@/dados/perfil';
import { feitoNoPresente, presenteQueAcabou } from '@/dados/regras/planos';
import { gravar, ler } from '@/lib/guardado';
import { useSeda } from '@/tema/TemaProvider';
import { ESPACO_SEDA } from '@/tema/seda';
import { tam } from '@/tema/escala';
import { FONTE } from '@/tema/tokens';

export function FimDoPresente() {
  const router = useRouter();
  const { cores } = useSeda();
  const { dados, eu, recarregar } = useDados();
  /* o presente que não abriu nas boas-vindas por falta de internet: tenta de novo uma vez ao abrir o Hoje */
  useEffect(() => {
    void tentarPresentePendente(Platform.OS === 'web').then(ok => ok && recarregar());
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const { ligados } = usePerfil();
  const fim = ligados && eu ? presenteQueAcabou(eu, dados.perfil.planos) : null;
  const chave = fim && eu ? `homya-fim-presente-${eu}-${fim.ate}` : '';
  const [aberta, setAberta] = useState(false);
  useEffect(() => {
    if (chave) void ler<boolean>(chave, false).then(visto => setAberta(!visto));
  }, [chave]);
  if (!fim || !aberta) return null;
  const fechar = () => (setAberta(false), void gravar(chave, true));
  const feito = feitoNoPresente(dados, fim.de, fim.ate);
  return (
    <JanelaSeda aberta titulo="O presente acabou" aoFechar={fechar}>
      <Text style={[s.chamada, { color: cores.texto }]}>{feito.length ? 'O que a casa fez nestes 14 dias' : 'Seus 14 dias de Homya Plus acabaram'}</Text>
      {feito.length ? (
        <CartaoVidro>
          {feito.map(([nome, n]) => (
            <View key={nome} style={s.linha}>
              <Text style={[s.texto, { color: cores.texto }]}>{nome}</Text>
              <Text style={[s.numero, { color: cores.texto }]}>{n}</Text>
            </View>
          ))}
        </CartaoVidro>
      ) : null}
      <CartaoVidro>
        <Text style={[s.rotulo, { color: cores['texto-suave'] }]}>NO GRÁTIS, A PARTIR DE AGORA</Text>
        <Text style={[s.texto, { color: cores.texto }]}>
          Finanças fica guardada, sem nada apagado. As tarefas seguem, e só 3 continuam se repetindo sozinhas. A Mya volta quando você assinar.
        </Text>
      </CartaoVidro>
      <View style={s.botoes}>
        <BotaoSeda titulo="Continuar com o Plus" onPress={() => (fechar(), router.push('/eu/plus'))} />
        <BotaoSeda titulo="Agora não, sigo no Grátis" contorno onPress={fechar} />
      </View>
    </JanelaSeda>
  );
}

const s = StyleSheet.create({
  chamada: { fontSize: tam(24), lineHeight: tam(30), fontFamily: FONTE.media, marginBottom: ESPACO_SEDA[4] },
  linha: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: ESPACO_SEDA[2] },
  texto: { fontSize: tam(15), lineHeight: tam(21), fontFamily: FONTE.regular },
  numero: { fontSize: tam(15), fontFamily: FONTE.media },
  rotulo: { fontSize: tam(12), letterSpacing: 0.8, fontFamily: FONTE.media, marginBottom: ESPACO_SEDA[2] },
  botoes: { gap: ESPACO_SEDA[2], marginTop: ESPACO_SEDA[5] },
});
