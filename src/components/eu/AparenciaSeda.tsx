/* Ajustes › Aparência na Seda (Gus, 10/12/2026, redesenho etapa 2, print 18-aparencia-avisos): Sua Mya no alto, o tema em pílulas
   numa linha só (no lugar da lista com ✓), a cor da casa em bolinhas num cartão, o fundo e o ícone do app. As escolhas e onde valem
   não mudaram: tudo fica só neste aparelho (TemaProvider), o Vidro no escuro e no claro. */
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Check, ChevronRight } from 'lucide-react-native';
import { useRouter } from 'expo-router';

import { CartaoVidro, Realce } from '@/components/ui/Seda';
import { Mya, PARTES_MYA, useAparenciaMya } from '@/components/ui/mya';
import { FichasSeda, SecaoSeda } from '@/components/ui/SedaLista';
import { useSeda, useTema, type PrefModo } from '@/tema/TemaProvider';
import { CORES_DA_CASA, ESPACO_SEDA, ESTILOS } from '@/tema/seda';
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

/* o estilo da tela (Gus 25/12/2026, DEC-M-243, print 2-aparencia de project-files/tema-caderno): Caderno ou Seda, cada um numa linha com
   o que ele é em poucas palavras; o escolhido em negrito, com o marca-texto e o check */
function EscolherEstilo() {
  const { cores } = useSeda();
  const { estiloVisual, setEstilo } = useTema();
  return (
    <View accessibilityRole="radiogroup" accessibilityLabel="Estilo">
      {ESTILOS.map(e => {
        const sel = e.id === estiloVisual;
        return (
          <Pressable
            key={e.id}
            accessibilityRole="radio"
            accessibilityState={{ selected: sel }}
            accessibilityLabel={`${e.nome}: ${e.descricao}`}
            onPress={() => setEstilo(e.id)}
            style={s.estilo}>
            <View style={s.flex}>
              <Realce ativo={sel} estilo={[s.estiloNome, { color: sel ? cores.texto : cores['texto-suave'], fontFamily: sel ? FONTE.forte : FONTE.regular }]}>
                {e.nome}
              </Realce>
              <Text style={[s.nota, s.semMargem, { color: cores['texto-suave'] }]}>{e.descricao}</Text>
            </View>
            {sel ? <Check color={cores.texto} size={tam(20)} strokeWidth={2.4} /> : null}
          </Pressable>
        );
      })}
    </View>
  );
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

/* Sua Mya no alto (print 18): a Mya como a pessoa escolheu, o nome da forma e o que dá para mudar; toque abre Sua Mya (/eu/mya) */
function SuaMya() {
  const { cores } = useSeda();
  const router = useRouter();
  const a = useAparenciaMya();
  const forma = PARTES_MYA.forma.partes.find(p => p.id === a.forma)?.nome ?? 'Seixo';
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={`Sua Mya: ${forma}. Mudar forma, brilho, cor, olhos e enfeite`} onPress={() => router.push('/eu/mya')}>
      <CartaoVidro>
        <View style={s.mya}>
          <Mya tamanho={tam(66)} />
          <View style={s.flex}>
            <Text style={[s.myaTitulo, { color: cores.texto }]}>{`Sua Mya · ${forma}`}</Text>
            <Text style={[s.nota, s.semMargem, { color: cores['texto-suave'] }]}>Forma, brilho, cor, olhos e enfeite</Text>
          </View>
          <ChevronRight color={cores['texto-suave']} size={tam(20)} strokeWidth={2} />
        </View>
      </CartaoVidro>
    </Pressable>
  );
}

export function AparenciaSeda() {
  const { prefModo, setPrefModo, estiloVisual } = useTema();
  const caderno = estiloVisual === 'caderno';
  return (
    <View style={s.pagina}>
      <SuaMya />
      <SecaoSeda titulo="Estilo">
        <EscolherEstilo />
      </SecaoSeda>
      <SecaoSeda titulo="Tema">
        <FichasSeda rotulo="Tema" opcoes={MODOS} valor={prefModo} aoMudar={setPrefModo} />
        <Nota>Automático segue o celular. Vale só neste aparelho.</Nota>
      </SecaoSeda>
      {/* a cor da casa e o fundo são do Seda: no Caderno saem da tela e ficam guardados para a volta */}
      {caderno ? (
        <Nota>A cor da casa e o fundo Vidro são do Seda. Ficam guardados e voltam como estavam se você escolher o Seda de novo.</Nota>
      ) : (
        <>
      <SecaoSeda titulo="Cor da casa">
        <CorDaCasa />
        <Nota>Muda a luz do fundo e o ponto do homya. Atrasado e pago continuam com as cores de sempre.</Nota>
      </SecaoSeda>
      {/* o desenho do fundo (Gus 13/12/2026, DEC-M-176 e DEC-M-195): o papel de parede Vidro, na cor da casa e no tema, ou a Luz */}
      <SecaoSeda titulo="Fundo">
        <EscolherFundo />
        <Nota>O Vidro tem um jeito escuro e um claro, e muda junto com a cor da casa.</Nota>
      </SecaoSeda>
        </>
      )}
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
  mya: { flexDirection: 'row', alignItems: 'center', gap: ESPACO_SEDA[3] },
  flex: { flex: 1 },
  myaTitulo: { fontFamily: FONTE.media, fontSize: tam(17) },
  estilo: { flexDirection: 'row', alignItems: 'center', gap: ESPACO_SEDA[3], minHeight: 56, paddingVertical: ESPACO_SEDA[1] },
  estiloNome: { fontSize: tam(18) },
  semMargem: { marginTop: 2, paddingHorizontal: 0 },
});
