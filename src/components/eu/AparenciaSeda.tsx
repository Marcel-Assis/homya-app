/* Seu perfil › Aparência na Seda (Gus, 10/12/2026, redesenho etapa 2, print 18-aparencia-avisos): Sua Mya no alto, o tema em pílulas
   numa linha só (no lugar da lista com ✓), a cor da casa em bolinhas num cartão, o fundo e o ícone do app. As escolhas e onde valem
   não mudaram: tudo fica só neste aparelho (TemaProvider), Curva e Dobra só no escuro. */
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { CartaoVidro } from '@/components/ui/Seda';
import { FichasSeda, SecaoSeda } from '@/components/ui/SedaLista';
import { useSeda, useTema, type PrefModo } from '@/tema/TemaProvider';
import { CORES_DA_CASA, ESPACO_SEDA } from '@/tema/seda';
import { tam } from '@/tema/escala';
import { FONTE } from '@/tema/tokens';
import { EscolherFundo } from './EscolherFundo';
import { IconeDoApp } from './IconeDoApp';

const MODOS: [PrefModo, string][] = [
  ['auto', 'Automático'],
  ['escuro', 'Escuro'],
  ['claro', 'Claro'],
];

function Nota({ children }: { children: string }) {
  const { cores } = useSeda();
  return <Text style={[s.nota, { color: cores['texto-suave'] }]}>{children}</Text>;
}

/* a cor da casa: a bolinha na cor do ponto do "homya." (o acento), com o nome embaixo; a escolhida ganha o anel e o nome em negrito */
export function CorDaCasa({ semCartao }: { semCartao?: boolean } = {}) {
  const { cores, modo } = useSeda();
  const { corDaCasa, setCorDaCasa } = useTema();
  const bolinhas = (
      <View accessibilityRole="radiogroup" accessibilityLabel="Cor da casa" style={s.cores}>
        {CORES_DA_CASA.map(c => {
          const sel = c.id === corDaCasa;
          return (
            <Pressable
              key={c.id}
              accessibilityRole="radio"
              accessibilityState={{ selected: sel }}
              accessibilityLabel={c.nome}
              onPress={() => setCorDaCasa(c.id)}
              style={s.cor}>
              <View style={[s.anel, { borderColor: sel ? cores.texto : 'transparent' }]}>
                <View style={[s.bolinha, { backgroundColor: c.acento[modo] }]} />
              </View>
              <Text style={[s.corNome, { color: sel ? cores.texto : cores['texto-suave'], fontFamily: sel ? FONTE.semi : FONTE.regular }]} numberOfLines={1}>
                {c.nome}
              </Text>
            </Pressable>
          );
        })}
      </View>
  );
  return semCartao ? bolinhas : <CartaoVidro>{bolinhas}</CartaoVidro>;
}

export function AparenciaSeda({ mya }: { mya?: React.ReactNode }) {
  const { prefModo, setPrefModo } = useTema();
  return (
    <View style={s.pagina}>
      {mya}
      <SecaoSeda titulo="Tema">
        <FichasSeda rotulo="Tema" opcoes={MODOS} valor={prefModo} aoMudar={setPrefModo} />
        <Nota>Automático segue o celular. Vale só neste aparelho.</Nota>
      </SecaoSeda>
      <SecaoSeda titulo="Cor da casa">
        <CorDaCasa />
        <Nota>Muda a luz do fundo e o ponto do homya. Atrasado e pago continuam com as cores de sempre.</Nota>
      </SecaoSeda>
      {/* o desenho do fundo (Gus 06/12/2026): a Luz ou os papéis de parede "dobras", Curva e Dobra, na cor da casa */}
      <SecaoSeda titulo="Fundo">
        <EscolherFundo />
        <Nota>Curva e Dobra só aparecem no escuro.</Nota>
      </SecaoSeda>
      <IconeDoApp />
    </View>
  );
}

const s = StyleSheet.create({
  pagina: { gap: ESPACO_SEDA[6] },
  nota: { fontFamily: FONTE.regular, fontSize: tam(14), lineHeight: tam(20), marginTop: ESPACO_SEDA[2], paddingHorizontal: 2 },
  cores: { flexDirection: 'row', justifyContent: 'space-between' },
  cor: { alignItems: 'center', gap: ESPACO_SEDA[2], minWidth: 60, minHeight: 44 },
  anel: { borderWidth: 2, borderRadius: 26, padding: 3 },
  bolinha: { width: 40, height: 40, borderRadius: 20 },
  corNome: { fontSize: tam(13) },
});
