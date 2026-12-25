/* "Que bom te ver de volta!" no alto do Hoje (Gus 25/12/2026, prints 5-voltar-por-area e 6-mya-reformula, aprovados 04:48Z): quem
   ficou um tempo sem abrir encontra o que ficou velho numa linha por área (contas que passaram, tarefas paradas, a lista esquecida);
   o toque leva à área, onde a folha "Pôr em dia" abre sozinha. Enquanto o cartão está à vista, essas coisas velhas saem da lista do
   Hoje e ficam só aqui (semVelhas). No Plus, a pessoa conta à Mya o que mudou e a Mya propõe num cartão só tudo o que criar, mudar e
   tirar (o cartão em pacote do chat, com Aplicar e Desfazer). No Grátis, a prévia do Plus mostra o que a Mya faria, com os números
   reais da casa. "Agora não" esconde o cartão até amanhã. */
import { useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { useRouter } from 'expo-router';
import { ArrowUp, ChevronRight } from 'lucide-react-native';

import { useJanelaPlanos, useTravas } from '@/components/eu/Plus';
import { CartaoVidro, Mya } from '@/components/ui';
import { useDados } from '@/dados/dados';
import { coisaVelha, DIAS_FORA, linhasDeVolta, NOME_DA_AREA, pedidoDeVolta, temVelha, type Area } from '@/dados/regras/comecar';
import { useVoltou } from '@/dados/voltou';
import { hojeStr } from '@/lib/datas';
import { useSeda } from '@/tema/TemaProvider';
import { ESPACO_SEDA } from '@/tema/seda';
import { FONTE } from '@/tema/tokens';
import { tam } from '@/tema/escala';

import { Link } from './Pecas';

const ROTA: Record<Area, '/casa' | '/compras' | '/financas'> = { casa: '/casa', compras: '/compras', financas: '/financas' };
const MOTIVO = 'Contar à Mya o que mudou e ela pôr a casa em dia é do Homya Plus. Pôr em dia área por área continua no Grátis.';

/* o cartão está à vista? (o Hoje usa para tirar o que ficou velho da lista) */
export function useDeVolta() {
  const { dados, eu, carregando, doBanco } = useDados();
  const volta = useVoltou(eu);
  const hoje = hojeStr();
  const velha = coisaVelha(dados, eu ?? '', hoje);
  const visivel = !!eu && !carregando && doBanco && volta.lido && !volta.escondido && temVelha(velha);
  return { visivel, velha, volta };
}

export function DeVolta({ controle }: { controle: ReturnType<typeof useDeVolta> }) {
  const { cores } = useSeda();
  const router = useRouter();
  const { gratis } = useTravas();
  const planos = useJanelaPlanos();
  const [texto, setTexto] = useState('');
  const { visivel, velha, volta } = controle;
  if (!visivel) return planos.janela;
  const linhas = linhasDeVolta(velha);
  const fora = volta.dias != null && volta.dias >= DIAS_FORA;
  const ir = (a: Area) => {
    volta.pedir(a);
    router.navigate(ROTA[a]);
  };
  const contar = () => {
    if (!texto.trim()) return;
    router.push({ pathname: '/pedir', params: { pedido: pedidoDeVolta(texto, volta.dias, velha), vez: String(Date.now()) } });
    setTexto('');
  };
  const resumo = linhas.map(([, t]) => t).join(' e ');
  return (
    <>
      <CartaoVidro>
        <Text style={[s.titulo, { color: cores.texto }]} accessibilityRole="header">
          {fora ? 'Que bom te ver de volta!' : 'Tem coisa velha aqui'}
        </Text>
        <Text style={[s.frase, { color: cores['texto-suave'] }]}>{fora ? `Faz ${volta.dias} dias. Vamos pôr a casa em dia? Tem coisa velha em:` : 'Vamos pôr a casa em dia? Leva 1 minuto:'}</Text>
        {linhas.map(([a, t]) => (
          <Pressable key={a} onPress={() => ir(a)} accessibilityRole="button" accessibilityLabel={`Pôr em dia ${NOME_DA_AREA[a]}: ${t}`} style={[s.linha, { borderTopColor: cores.linha }]}>
            <View style={s.linhaTexto}>
              <Text style={[s.area, { color: cores.texto }]}>{NOME_DA_AREA[a]}</Text>
              <Text style={[s.detalhe, { color: cores['texto-suave'] }]}>{t}</Text>
            </View>
            <ChevronRight size={tam(18)} color={cores['texto-suave']} strokeWidth={2} />
          </Pressable>
        ))}
        {gratis ? (
          /* a prévia do Plus (o que a pessoa perde), com os números reais da casa */
          <Pressable onPress={() => planos.abrir(MOTIVO)} accessibilityRole="button" accessibilityLabel="Ver o Homya Plus" style={[s.plus, { borderColor: cores.alerta }]}>
            <Mya tamanho={22} />
            <Text style={[s.plusTexto, { color: cores['texto-suave'] }]}>
              <Text style={{ color: cores.texto, fontFamily: FONTE.media }}>Com o Plus, era só contar o que mudou. </Text>
              {`A Mya acharia ${resumo} e arrumaria tudo num cartão só. Ver como`}
            </Text>
          </Pressable>
        ) : (
          <View style={[s.campo, { borderColor: cores.borda }]}>
            <Mya tamanho={22} />
            <TextInput
              value={texto}
              onChangeText={setTexto}
              placeholder="Conte para a Mya o que mudou…"
              placeholderTextColor={cores['texto-suave']}
              accessibilityLabel="Conte para a Mya o que mudou na casa"
              returnKeyType="send"
              onSubmitEditing={contar}
              style={[s.campoTexto, { color: cores.texto }]}
            />
            <Pressable onPress={contar} disabled={!texto.trim()} accessibilityRole="button" accessibilityLabel="Mandar para a Mya" style={[s.enviar, { backgroundColor: texto.trim() ? cores.acao : cores.barra }]}>
              <ArrowUp size={tam(18)} color={cores['acao-texto']} strokeWidth={2.5} />
            </Pressable>
          </View>
        )}
        <Link titulo="Agora não" aoTocar={volta.agoraNao} rotulo="Agora não: o cartão volta amanhã" />
      </CartaoVidro>
      {planos.janela}
    </>
  );
}

const s = StyleSheet.create({
  titulo: { fontFamily: FONTE.media, fontSize: tam(20), letterSpacing: -0.2, marginBottom: ESPACO_SEDA[1] },
  frase: { fontFamily: FONTE.regular, fontSize: tam(15), marginBottom: ESPACO_SEDA[2] },
  linha: { flexDirection: 'row', alignItems: 'center', minHeight: 48, borderTopWidth: StyleSheet.hairlineWidth, gap: ESPACO_SEDA[2] },
  linhaTexto: { flex: 1, paddingVertical: ESPACO_SEDA[2] },
  area: { fontFamily: FONTE.media, fontSize: tam(16) },
  detalhe: { fontFamily: FONTE.regular, fontSize: tam(13) },
  plus: { flexDirection: 'row', gap: ESPACO_SEDA[2], alignItems: 'flex-start', borderWidth: 1, borderStyle: 'dashed', borderRadius: 16, padding: ESPACO_SEDA[3], marginTop: ESPACO_SEDA[3] },
  plusTexto: { flex: 1, fontFamily: FONTE.regular, fontSize: tam(14) },
  campo: { flexDirection: 'row', alignItems: 'center', gap: ESPACO_SEDA[2], borderWidth: 1, borderRadius: 999, paddingLeft: ESPACO_SEDA[3], paddingRight: 4, minHeight: 48, marginTop: ESPACO_SEDA[3] },
  campoTexto: { flex: 1, fontFamily: FONTE.regular, fontSize: 17, paddingVertical: ESPACO_SEDA[2] },
  enviar: { width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center' },
});
