/* Os marcos do "Parar de" (Gus 21/12/2026, print 5-parar-de aprovado, DEC-M-212):
   - MarcosParar: a fileira 1, 3, 7, 15, 30, 60, 90 dias, 6 meses e 1 ano, numa linha que rola (PÍLULAS, Gus 02/11), o que já
     passou cheio e o próximo com contorno.
   - CartaoDoMarco: no dia de um marco, na página do hábito e no Hoje, "15 dias sem fumar!" com Compartilhar. Compartilhar manda
     uma imagem simples na Seda (no celular) ou o texto (na web ou se a imagem falhar). "Mostrar o valor" tira o dinheiro antes de
     mandar. O hábito segue "Só eu": só sai o que a pessoa escolher mandar, e nada vai para a casa nem para a Liga. */
import { useRef, useState, type ComponentRef } from 'react';
import { Platform, ScrollView, Share, StyleSheet, Text, View } from 'react-native';
import { Share2 } from 'lucide-react-native';
import { Botao, CartaoVidro, LinhaChave, Texto } from '@/components/ui';
import { useSeda } from '@/tema/TemaProvider';
import { tam } from '@/tema/escala';
import { FONTE } from '@/tema/tokens';
import { type Ctx, type Habito } from '@/dados/regras/habitos';
import { cartaoDoMarco, diasSem, MARCOS, proximoMarco } from '@/dados/regras/habitos/parar';

const curtoDoMarco = (m: number) => (m === 182 ? '6 meses' : m === 365 ? '1 ano' : String(m));

export function MarcosParar({ g, c }: { g: Habito; c: Ctx }) {
  const { cores } = useSeda();
  const n = diasSem(g, c);
  const prox = proximoMarco(n);
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} accessibilityLabel={`Marcos: ${n} dias sem, o próximo é ${curtoDoMarco(prox)}`} contentContainerStyle={s.fileira} style={{ marginBottom: tam(16) }}>
      {MARCOS.map(m => {
        const passou = n >= m;
        const proximo = m === prox;
        return (
          <View
            key={m}
            style={[
              s.marco,
              { borderColor: passou ? cores.acao : proximo ? cores.texto : cores.borda, backgroundColor: passou ? cores.acao : 'transparent', borderStyle: proximo ? 'dashed' : 'solid' },
            ]}>
            <Text style={[s.marcoTexto, { color: passou ? cores['acao-texto'] : proximo ? cores.texto : cores['texto-suave'] }]}>{curtoDoMarco(m)}</Text>
          </View>
        );
      })}
    </ScrollView>
  );
}

/* a imagem que sai: "homya.", o título, o valor (se a pessoa deixar) e os marcos até aqui */
function Arte({ titulo, valor, m }: { titulo: string; valor: string; m: number }) {
  const { cores } = useSeda();
  return (
    <View style={[s.arte, { backgroundColor: cores.superficie, borderColor: cores.borda }]}>
      <Text style={[s.marca, { color: cores.texto }]}>
        homya<Text style={{ color: cores.marca }}>.</Text>
      </Text>
      <Text style={[s.arteTitulo, { color: cores.texto }]}>{titulo}</Text>
      {valor ? <Text style={[s.arteValor, { color: cores['texto-suave'] }]}>{valor}</Text> : null}
      <View style={s.arteMarcos}>
        {MARCOS.filter(x => x <= m).map(x => (
          <View key={x} style={[s.ponto, { backgroundColor: cores.acao }]}>
            <Text style={[s.pontoTexto, { color: cores['acao-texto'] }]}>{curtoDoMarco(x)}</Text>
          </View>
        ))}
      </View>
    </View>
  );
}

/* no celular, a arte vira uma imagem (react-native-view-shot) e vai pelo compartilhar do aparelho; sem isso, vai o texto */
async function compartilharImagem(ref: ComponentRef<typeof View> | null, texto: string) {
  if (Platform.OS !== 'web' && ref) {
    try {
      const [{ captureRef }, Sharing] = await Promise.all([import('react-native-view-shot'), import('expo-sharing')]);
      if (await Sharing.isAvailableAsync()) {
        const uri = await captureRef(ref, { format: 'png', quality: 1, result: 'tmpfile' });
        await Sharing.shareAsync(uri, { mimeType: 'image/png', dialogTitle: 'Compartilhar', UTI: 'public.png' });
        return;
      }
    } catch {
      /* cai no texto */
    }
  }
  await Share.share({ message: texto }).catch(() => {});
}

export function CartaoDoMarco({ g, c, m }: { g: Habito; c: Ctx; m: number }) {
  const [comValor, setComValor] = useState(true);
  const arte = useRef<ComponentRef<typeof View>>(null);
  const k = cartaoDoMarco(g, c, m, comValor);
  const valor = comValor ? k.valor.replace(/\.$/, '') : '';
  return (
    <CartaoVidro estilo={{ marginBottom: tam(16) }}>
      <Texto estilo="rotulo" tom="suave">
        Você chegou a um marco
      </Texto>
      <Texto estilo="titulo" className="mt-1">
        {k.titulo}
      </Texto>
      <Texto estilo="detalhe" tom="suave" className="mt-1">
        {k.frase}
      </Texto>
      {/* a prévia do que sai: a mesma arte que vira a imagem */}
      <View ref={arte} collapsable={false} style={{ marginTop: tam(12) }}>
        <Arte titulo={k.titulo.replace(/!$/, '')} valor={valor} m={m} />
      </View>
      {k.temValor ? <LinhaChave titulo="Mostrar o valor" ligado={comValor} aoMudar={setComValor} /> : null}
      <Botao titulo="Compartilhar" icone={Share2} className="mt-2" onPress={() => void compartilharImagem(arte.current, k.texto)} />
    </CartaoVidro>
  );
}

const s = StyleSheet.create({
  fileira: { gap: tam(8), paddingRight: tam(8) },
  marco: { minWidth: 44, height: 44, paddingHorizontal: tam(12), borderRadius: 999, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  marcoTexto: { fontFamily: FONTE.semi, fontSize: tam(14) },
  arte: { borderRadius: tam(22), borderWidth: 1, padding: tam(20), gap: tam(6) },
  marca: { fontFamily: FONTE.semi, fontSize: tam(16) },
  arteTitulo: { fontFamily: FONTE.semi, fontSize: tam(24), marginTop: tam(8) },
  arteValor: { fontFamily: FONTE.regular, fontSize: tam(15) },
  arteMarcos: { flexDirection: 'row', flexWrap: 'wrap', gap: tam(6), marginTop: tam(10) },
  ponto: { minWidth: tam(28), height: tam(28), borderRadius: 999, paddingHorizontal: tam(8), alignItems: 'center', justifyContent: 'center' },
  pontoTexto: { fontFamily: FONTE.semi, fontSize: tam(12) },
});
