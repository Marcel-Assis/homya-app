/* A prévia do Plus no fim de cada aba (estratégia do Plus, Gus 05/12/2026): no Grátis, o que o Plus mostra, com os dados de verdade da
   casa e os nomes de cada um (Gus 07:49Z: "não precisa borrar nada, algo mais visual"). A aba monta o desenho com as peças daqui
   (PreviaNumero, PreviaBarras, PreviaDivisao, PreviaAcerto); o cartão põe em volta o título, o que se perde sem o Plus, o preço por
   pessoa e o botão. "Agora não" esconde o cartão daquela aba por 30 dias, neste aparelho. Fora do Grátis, nada.
   Um cartão por dia (varredura de UX, 06/12/2026): a primeira aba que o mostra no dia fica com ele, e as outras não mostram até o dia
   seguinte. O mesmo convite em quatro abas vira paisagem (cegueira de banner) e pesa no uso de todo dia; um por dia, trocando, segue novo. */
import { useEffect, useState, type ReactNode } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Check, Clock } from 'lucide-react-native';

import { JanelaPlanos } from '@/components/eu/Planos';
import { useTextoDoConvite, useTravas } from '@/components/eu/Plus';
import { BotaoSeda, CartaoVidro } from '@/components/ui/Seda';
import { PRESENTE_LIGADO } from '@/dados/regras/planos';
import { cartaoEscondido, DIAS_SEM_O_CARTAO, precoEnquadrado, RISCO_ZERO, textoDoCartao, type AbaDoResultado } from '@/dados/regras/resultadoPlus';
import { hojeStr, nomeMes, somarDias, somarMeses } from '@/lib/datas';
import { gravar, ler } from '@/lib/guardado';
import { useSeda } from '@/tema/TemaProvider';
import { ESPACO_SEDA } from '@/tema/seda';
import { FONTE } from '@/tema/tokens';
import { tam } from '@/tema/escala';

/* as peças da prévia moram em Previas.tsx (sem ciclo com a tela do Plus); ficam exportadas daqui para as abas */
export { CORES_DA_PREVIA, PreviaAcerto, PreviaBarras, PreviaDivisao, PreviaNumero, PreviaVariacoes } from '@/components/eu/Previas';

const traco = (t: number) => (2 * 24) / t;

/* a aba que mostra o cartão hoje: "AAAA-MM-DD|aba", guardada no aparelho; a variável segura as abas abertas juntas */
const CHAVE_DO_DIA = 'homya-plus-cartao-dia';
let donoDoDia: string | null = null;
/* uma leitura só, dividida por todas as abas (Codex no #382: duas abas pedindo juntas liam em paralelo e as duas ganhavam) */
let lendo: Promise<void> | null = null;
async function cartaoDeHoje(aba: AbaDoResultado, hoje: string) {
  lendo ??= ler<string | null>(CHAVE_DO_DIA, null).then(v => {
    donoDoDia ??= v;
  });
  await lendo;
  const [dia, dona] = (donoDoDia || '').split('|');
  if (dia === hoje) return dona === aba;
  donoDoDia = `${hoje}|${aba}`;
  gravar(CHAVE_DO_DIA, donoDoDia);
  return true;
}

export function CartaoDoResultado({ aba, mes, moradores, children }: { aba: AbaDoResultado; mes: string; moradores: number; children: ReactNode }) {
  const { gratis } = useTravas();
  const { cores } = useSeda();
  const [aberta, setAberta] = useState(false);
  const convite = useTextoDoConvite();
  const chave = `homya-plus-cartao-${aba}`;
  const hoje = hojeStr();
  const [ate, setAte] = useState<string | null | undefined>(undefined);
  const [vez, setVez] = useState<boolean | undefined>(undefined);
  useEffect(() => {
    ler<string | null>(chave, null).then(setAte);
  }, [chave]);
  /* só pede a vez quando o cartão poderia aparecer, para a aba escondida por "Agora não" não ficar com o dia */
  const pode = gratis && ate !== undefined && !cartaoEscondido(ate, hoje);
  useEffect(() => {
    if (pode) cartaoDeHoje(aba, hoje).then(setVez);
  }, [pode, aba, hoje]);
  if (!pode || !vez) return null;
  const t = textoDoCartao(aba, nomeMes(mes), nomeMes(somarMeses(mes, 1)));
  const agoraNao = () => {
    const v = somarDias(hoje, DIAS_SEM_O_CARTAO);
    setAte(v);
    gravar(chave, v);
  };
  return (
    <CartaoVidro>
      <Text style={[s.rotulo, { color: cores.marca }]}>{t.rotulo}</Text>
      <Text style={[s.titulo, { color: cores.texto }]} accessibilityRole="header">
        {t.titulo}
      </Text>
      <View style={s.previa}>{children}</View>
      <View style={[s.perda, { backgroundColor: cores['superficie-2'] }]}>
        <Clock color={cores['texto-suave']} size={tam(16)} strokeWidth={traco(tam(16))} />
        <Text style={[s.perdaTexto, { color: cores.texto }]}>{t.perda}</Text>
      </View>
      <View style={s.extras}>
        {t.extras.map(x => (
          <View key={x} style={s.extra}>
            <Check color={cores.ok} size={tam(16)} strokeWidth={traco(tam(16))} />
            <Text style={[s.extraTexto, { color: cores.texto }]}>{x}</Text>
          </View>
        ))}
      </View>
      <View style={s.botao}>
        <BotaoSeda titulo={convite} onPress={() => setAberta(true)} />
      </View>
      <Text style={[s.preco, { color: cores['texto-suave'] }]}>{PRESENTE_LIGADO ? `${RISCO_ZERO} Depois, ${precoEnquadrado(moradores)}` : `${precoEnquadrado(moradores)} ${RISCO_ZERO}`}</Text>
      <Pressable accessibilityRole="button" onPress={agoraNao} style={({ pressed }) => [s.agoraNao, pressed && { opacity: 0.6 }]}>
        <Text style={[s.agoraNaoTexto, { color: cores['texto-suave'] }]}>Agora não</Text>
      </Pressable>
      {/* a página do Plus abre por esta prévia, com os dados da casa (DEC-M-163) */}
      <JanelaPlanos aberta={aberta} motivo={t.motivo} tocou={t.titulo} previa={children} aoFechar={() => setAberta(false)} />
    </CartaoVidro>
  );
}

const s = StyleSheet.create({
  rotulo: { fontSize: tam(12), letterSpacing: tam(1.4), fontFamily: FONTE.semi },
  titulo: { fontSize: tam(26), lineHeight: tam(32), letterSpacing: -tam(0.6), fontFamily: FONTE.leve, marginTop: ESPACO_SEDA[2] },
  previa: { gap: ESPACO_SEDA[5], marginTop: ESPACO_SEDA[5] },
  perda: { flexDirection: 'row', gap: ESPACO_SEDA[2], alignItems: 'flex-start', borderRadius: tam(12), padding: ESPACO_SEDA[3], marginTop: ESPACO_SEDA[5] },
  perdaTexto: { flex: 1, fontSize: tam(14), lineHeight: tam(19), fontFamily: FONTE.media },
  extras: { gap: ESPACO_SEDA[2], marginTop: ESPACO_SEDA[4] },
  extra: { flexDirection: 'row', alignItems: 'center', gap: ESPACO_SEDA[2] },
  extraTexto: { flex: 1, fontSize: tam(15), fontFamily: FONTE.regular },
  botao: { marginTop: ESPACO_SEDA[5] },
  preco: { fontSize: tam(13), lineHeight: tam(18), fontFamily: FONTE.regular, textAlign: 'center', marginTop: ESPACO_SEDA[3] },
  agoraNao: { minHeight: ESPACO_SEDA.toque, alignItems: 'center', justifyContent: 'center' },
  agoraNaoTexto: { fontSize: tam(14), fontFamily: FONTE.media },
});
