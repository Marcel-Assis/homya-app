/* A bolinha do cronômetro, ao lado da de concluir (Marcel, 31/12/2026, DEC-M-259), só no Plus. Parada, um play no tamanho do check; contando,
   vira uma pílula com a pausa e o tempo; pausada, guarda o tempo e o play. Quem conclui é o check, que leva os minutos. */
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Pause, Play } from 'lucide-react-native';

import { useTravas } from '@/components/eu/Plus';
import { tocarCronometro, useCronometro } from '@/dados/cronometro';
import { relogio } from '@/dados/regras/cronometro';
import { ehRemedio } from '@/dados/regras/remedios';
import type { Tarefa } from '@/dados/regras/hoje';
import { hojeStr } from '@/lib/datas';
import { tam } from '@/tema/escala';
import { ESPACO_SEDA } from '@/tema/seda';
import { useSeda } from '@/tema/TemaProvider';
import { FONTE } from '@/tema/tokens';

/* só a de hoje ou atrasada, sua ou de qualquer um; remédio não se cronometra */
export function BolinhaDoTempo({ t, eu }: { t: Tarefa; eu: string | null | undefined }) {
  const { gratis } = useTravas();
  if (gratis || t.due_date > hojeStr() || ehRemedio(t) || (t.assigned_to && t.assigned_to !== eu)) return null;
  return <Bolinha t={t} />;
}

function Bolinha({ t }: { t: Tarefa }) {
  const { cores } = useSeda();
  const { c, ms } = useCronometro(t.id);
  const conta = c?.inicio != null;
  const cor = conta ? cores['acao-texto'] : cores['texto-suave'];
  const I = conta ? Pause : Play;
  const tempo = relogio(ms);
  return (
    <Pressable
      onPress={() => tocarCronometro(t.id)}
      accessibilityRole="button"
      accessibilityLabel={conta ? `Pausar o cronômetro de ${t.title}, ${tempo}` : c ? `Continuar o cronômetro de ${t.title}, ${tempo}` : `Começar o cronômetro de ${t.title}`}
      style={s.toque}>
      <View style={[s.bolinha, c ? s.pilula : null, conta ? { backgroundColor: cores.acao, borderColor: cores.acao } : { borderColor: cores['texto-suave'] }]}>
        <I color={cor} fill={cor} size={tam(12)} strokeWidth={2} />
        {c ? <Text style={[s.tempo, { color: conta ? cor : cores.texto }]}>{tempo}</Text> : null}
      </View>
    </Pressable>
  );
}

const s = StyleSheet.create({
  toque: { minWidth: ESPACO_SEDA.toque, minHeight: ESPACO_SEDA.toque, alignItems: 'center', justifyContent: 'center', marginRight: -ESPACO_SEDA[2] },
  bolinha: { minWidth: tam(26), height: tam(26), borderRadius: tam(13), borderWidth: 1.5, alignItems: 'center', justifyContent: 'center' },
  pilula: { flexDirection: 'row', gap: tam(5), height: tam(30), borderRadius: tam(15), paddingHorizontal: tam(9) },
  tempo: { fontSize: tam(14), fontFamily: FONTE.semi, fontVariant: ['tabular-nums'] },
});
