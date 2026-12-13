/* A energia da Mya (Gus 13/12/2026, DEC-M-172): montado uma vez no layout das abas. Conta a energia de hoje com o mesmo Seu dia do
   Hoje (useHojeDoDia: "3 de 8 feitas") mais o que foi feito fora dele (hábito anotado, compra registrada, conta paga antes de vencer),
   põe a cara do dia em toda Mya (definirHumorMya) e guarda o dia (src/dados/energiaMya.ts). Não desenha nada. */
import { useEffect, useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { ChevronRight } from 'lucide-react-native';

import { definirHumorMya, Mya } from '@/components/ui/mya';
import { useSeda } from '@/tema/TemaProvider';
import { ESPACO_SEDA } from '@/tema/seda';
import { FONTE } from '@/tema/tokens';
import { tam } from '@/tema/escala';
import { gravar, ler } from '@/lib/guardado';
import { useHojeDoDia } from '@/components/hoje/useHojeDoDia';
import { useDados } from '@/dados/dados';
import { carregarDiasDaMya, definirEnergiaDeHoje, useEnergiaDaMya } from '@/dados/energiaMya';
import { useFinancas } from '@/dados/perfil';
import { contasPagasHoje } from '@/dados/regras/hoje-mais';
import { energiaDeHoje, feitasForaDoDia, fraseDaEnergia, humorAgora, NOME_DO_HUMOR, ontemDaMya, rotuloDaEnergia } from '@/dados/regras/energiaMya';
import { hojeStr } from '@/lib/datas';

/* a hora, relida a cada 10 minutos (a Mya dorme às 23h e acorda às 5h) */
function useHora() {
  const [h, setH] = useState(() => new Date().getHours());
  useEffect(() => {
    const t = setInterval(() => setH(new Date().getHours()), 10 * 60e3);
    return () => clearInterval(t);
  }, []);
  return h;
}

export function EnergiaDaMya() {
  const { dados, eu } = useDados();
  const { R } = useHojeDoDia();
  const comContas = useFinancas();
  const hora = useHora();
  const dia = hojeStr();
  const fora = useMemo(
    () =>
      eu
        ? feitasForaDoDia({
            eu, hoje: dia, habitos: dados.habitos, entradas: dados.entradas, idas: dados.idas, pagamentos: dados.pagamentos,
            pagasDoDia: comContas ? contasPagasHoje(dados.contas, dados.pagamentos, eu, dia) : 0,
          })
        : 0,
    [eu, dia, dados.habitos, dados.entradas, dados.idas, dados.pagamentos, dados.contas, comContas],
  );
  const tem = !!R, feitas = R?.feitas ?? 0, total = R?.total ?? 0;
  useEffect(() => {
    if (eu) carregarDiasDaMya(eu, dia);
  }, [eu, dia]);
  useEffect(() => {
    if (!eu || !tem) return;
    const e = energiaDeHoje(feitas, total, fora);
    definirEnergiaDeHoje(eu, { ...e, dia });
    definirHumorMya(humorAgora(e.feitas, e.meta, hora));
  }, [eu, tem, feitas, total, fora, dia, hora]);
  useEffect(() => () => definirHumorMya(null), []);
  return null;
}

/* a barra da energia: um pedaço por coisa da meta (1 a 5), cheios na cor de "feito"; o que passou da meta não aumenta a barra */
export function BarraDaEnergia({ feitas, meta, rotulo = true }: { feitas: number; meta: number; rotulo?: boolean }) {
  const { cores } = useSeda();
  const m = Math.max(1, meta);
  return (
    <View style={s.barraLinha} accessibilityRole="progressbar" accessibilityLabel="Energia da Mya" accessibilityValue={{ min: 0, max: m, now: Math.min(feitas, m) }}>
      <View style={s.barra}>
        {Array.from({ length: m }, (_, k) => (
          <View key={k} style={[s.pedaco, { backgroundColor: k < feitas ? cores.ok : cores.barra }]} />
        ))}
      </View>
      {rotulo ? <Text style={[s.conta, { color: cores['texto-suave'] }]}>{rotuloDaEnergia({ feitas, meta: m })}</Text> : null}
    </View>
  );
}

/* De manhã, no Hoje (Gus 13/12/2026 15:14Z: "no começo do dia mostraria como ela finalizou o dia anterior"): uma linha com a Mya do
   jeito que ela foi dormir ontem. Até o meio-dia, enquanto a pessoa não tocou; o toque abre Sua Mya. Sem registro de ontem, nada. */
const CHAVE_MANHA = (eu: string) => `homya-mya-manha-${eu}`;
export const HORA_FIM_DA_MANHA = 12;
export function LinhaOntemDaMya() {
  const { eu } = useDados();
  const { dias } = useEnergiaDaMya();
  const { cores } = useSeda();
  const router = useRouter();
  const hora = useHora();
  const dia = hojeStr();
  const [visto, setVisto] = useState<string | null | undefined>(undefined);
  useEffect(() => {
    if (!eu) return;
    let vivo = true;
    void ler<string | null>(CHAVE_MANHA(eu), null).then(v => vivo && setVisto(v));
    return () => {
      vivo = false;
    };
  }, [eu]);
  const ontem = ontemDaMya(dias, dia);
  if (!eu || !ontem || visto === undefined || visto === dia || hora >= HORA_FIM_DA_MANHA || hora < 5) return null;
  const abrir = () => {
    setVisto(dia);
    void gravar(CHAVE_MANHA(eu), dia);
    router.push('/eu/mya');
  };
  return (
    <Pressable onPress={abrir} accessibilityRole="button" accessibilityLabel={`${ontem.frase}. ${rotuloDaEnergia(ontem)}. Abrir Sua Mya`} style={({ pressed }) => [s.manha, pressed && { opacity: 0.6 }]}>
      <Mya tamanho={tam(40)} humor={ontem.humor} parada momento={ontem.humor === 'radiante' ? 'pronto' : 'esperando'} />
      <View style={s.manhaTexto}>
        <Text style={[s.manhaTitulo, { color: cores.texto }]} numberOfLines={1}>{ontem.frase}</Text>
        <BarraDaEnergia feitas={ontem.feitas} meta={ontem.meta} />
      </View>
      <ChevronRight color={cores['texto-suave']} size={tam(18)} strokeWidth={2} />
    </Pressable>
  );
}

/* No Fechar o dia: a Mya de agora e a frase dela, sem bronca ("Ela vai dormir feliz" ou "Amanhã ela acorda e começa de novo") */
export function MyaNoFecharODia() {
  const { hoje } = useEnergiaDaMya();
  const { cores } = useSeda();
  if (!hoje) return null;
  const titulo = hoje.humor === 'radiante' ? 'A Mya está radiante' : hoje.humor === 'sonolenta' ? 'A Mya já está com sono' : `A Mya está ${NOME_DO_HUMOR[hoje.humor].toLowerCase()}`;
  const frase = hoje.humor === 'radiante' ? 'Ela vai dormir feliz.' : hoje.humor === 'sonolenta' ? 'Amanhã ela acorda e começa de novo.' : fraseDaEnergia(hoje, hoje.humor);
  return (
    <View style={s.noite} accessible accessibilityLabel={`${titulo}. ${frase} ${rotuloDaEnergia(hoje)}`}>
      <Mya tamanho={tam(56)} humor={hoje.humor} />
      <View style={s.manhaTexto}>
        <Text style={[s.manhaTitulo, { color: cores.texto }]}>{titulo}</Text>
        <Text style={[s.frase, { color: cores['texto-suave'] }]}>{frase}</Text>
        <BarraDaEnergia feitas={hoje.feitas} meta={hoje.meta} />
      </View>
    </View>
  );
}

const s = StyleSheet.create({
  noite: { flexDirection: 'row', alignItems: 'center', gap: ESPACO_SEDA[3], paddingVertical: ESPACO_SEDA[2] },
  frase: { fontSize: tam(13), fontFamily: FONTE.regular },
  barraLinha: { flexDirection: 'row', alignItems: 'center', gap: ESPACO_SEDA[2] },
  barra: { flex: 1, flexDirection: 'row', gap: tam(4) },
  pedaco: { flex: 1, height: tam(6), borderRadius: tam(3) },
  conta: { fontSize: tam(13), fontFamily: FONTE.regular, minWidth: tam(40), textAlign: 'right' },
  manha: { flexDirection: 'row', alignItems: 'center', gap: ESPACO_SEDA[3], minHeight: 56, paddingHorizontal: ESPACO_SEDA[1] },
  manhaTexto: { flex: 1, gap: ESPACO_SEDA[1] },
  manhaTitulo: { fontSize: tam(15), fontFamily: FONTE.media },
});
