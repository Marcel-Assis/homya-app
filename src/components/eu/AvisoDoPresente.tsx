/* O aviso honesto antes do fim do presente (Gus 11/12/2026, C-03 da estratégia comercial, DEC-M-080, print 3): nos 2 últimos dias,
   no Hoje, logo abaixo do cartão principal. Diz a data, que nada é cobrado e o que deixa de ser automático, com os números da casa.
   "Deixar acabar" esconde até o fim (guardado no aparelho). A regra está em regras/planos.ts: presenteAcabando e oQueParaNoGratis */
import { useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Gift } from 'lucide-react-native';

import { BotaoSeda, CartaoVidro } from '@/components/ui/Seda';
import { JanelaPlanos } from '@/components/eu/Planos';
import { useDados } from '@/dados/dados';
import { usePerfil } from '@/dados/perfil';
import { oQueParaNoGratis, presenteAcabando } from '@/dados/regras/planos';
import { gravar, ler } from '@/lib/guardado';
import { useSeda } from '@/tema/TemaProvider';
import { ESPACO_SEDA } from '@/tema/seda';
import { tam } from '@/tema/escala';
import { FONTE } from '@/tema/tokens';

const dm = (ymd: string) => `${ymd.slice(8, 10)}/${ymd.slice(5, 7)}`;

export function AvisoDoPresente() {
  const { cores } = useSeda();
  const { dados, eu } = useDados();
  const { ligados } = usePerfil();
  const fim = ligados && eu ? presenteAcabando(eu, dados.perfil.planos) : null;
  const chave = fim && eu ? `homya-aviso-presente-${eu}-${fim.ate}` : '';
  const [visto, setVisto] = useState(true);
  const [planos, setPlanos] = useState(false);
  useEffect(() => {
    if (chave) void ler<boolean>(chave, false).then(setVisto);
  }, [chave]);
  if (!fim || visto) return null;
  const linhas = oQueParaNoGratis(dados);
  return (
    <CartaoVidro>
      <View style={s.rotuloLinha}>
        <Gift color={cores.alerta} size={tam(16)} strokeWidth={2} />
        <Text style={[s.rotulo, { color: cores['texto-suave'] }]}>{fim.dias === 1 ? 'PRESENTE DO PLUS · ACABA AMANHÃ' : `PRESENTE DO PLUS · FALTAM ${fim.dias} DIAS`}</Text>
      </View>
      <Text style={[s.chamada, { color: cores.texto }]}>{`Em ${dm(fim.ate)}, o Homya volta ao Grátis sozinho. Nada é cobrado.`}</Text>
      <Text style={[s.sub, { color: cores['texto-suave'] }]}>O que deixa de ser automático:</Text>
      <View style={s.lista}>
        {linhas.map(l => (
          <View key={l} style={s.linha}>
            <View style={[s.faixa, { backgroundColor: cores.marca }]} />
            <Text style={[s.texto, { color: cores.texto }]}>{l}</Text>
          </View>
        ))}
      </View>
      <View style={s.botoes}>
        <BotaoSeda titulo="Escolher um plano" onPress={() => setPlanos(true)} />
        <BotaoSeda titulo="Deixar acabar" contorno onPress={() => (setVisto(true), void gravar(chave, true))} />
      </View>
      <JanelaPlanos aberta={planos} motivo="O presente do Plus está acabando." aoFechar={() => setPlanos(false)} />
    </CartaoVidro>
  );
}

const s = StyleSheet.create({
  rotuloLinha: { flexDirection: 'row', alignItems: 'center', gap: ESPACO_SEDA[2] },
  rotulo: { fontSize: tam(12), letterSpacing: tam(1.2), fontFamily: FONTE.semi },
  chamada: { fontSize: tam(17), lineHeight: tam(23), fontFamily: FONTE.media, marginTop: ESPACO_SEDA[3] },
  sub: { fontSize: tam(15), lineHeight: tam(21), fontFamily: FONTE.regular, marginTop: ESPACO_SEDA[3] },
  lista: { gap: ESPACO_SEDA[2], marginTop: ESPACO_SEDA[2] },
  linha: { flexDirection: 'row', gap: ESPACO_SEDA[3], alignItems: 'stretch' },
  faixa: { width: 4, borderRadius: 2 },
  texto: { flex: 1, fontSize: tam(15), lineHeight: tam(21), fontFamily: FONTE.regular },
  botoes: { gap: ESPACO_SEDA[2], marginTop: ESPACO_SEDA[4] },
});
