/* Escolher o dia e a hora sem a roda do iPhone (o app ainda não tem um seletor de data): os próximos dias e os horários mais
   comuns em fichas de um toque, e a hora livre num campo (HH:MM). Usado no lembrete da anotação e na sessão do filme. */
import { View } from 'react-native';

import { Campo, Fichas, Texto } from '@/components/ui';
import { curto, DIAS_SEMANA, hojeStr, somarDias, deYmd } from '@/lib/datas';

export const lerHora = (t: string) => {
  const m = t.trim().match(/^(\d{1,2})(?:[:h.](\d{2}))?h?$/);
  if (!m || Number(m[1]) > 23 || Number(m[2] ?? 0) > 59) return null;
  return `${m[1].padStart(2, '0')}:${m[2] ?? '00'}`;
};
const nomeDoDia = (d: string, hoje: string) => (d === hoje ? 'Hoje' : d === somarDias(hoje, 1) ? 'Amanhã' : `${DIAS_SEMANA[deYmd(d).getDay()].slice(0, 3)}, ${curto(d)}`);

export function DiaEHora({
  dia,
  hora,
  aoDia,
  aoHora,
  horas,
  erro,
  dias = 7,
}: {
  dia: string;
  hora: string;
  aoDia: (d: string) => void;
  aoHora: (h: string) => void;
  horas: string[];
  erro?: string | null;
  dias?: number;
}) {
  const hoje = hojeStr();
  const lista = Array.from({ length: dias }, (_, i) => somarDias(hoje, i));
  if (dia && !lista.includes(dia)) lista.push(dia);
  return (
    <View>
      <Texto estilo="rotulo" tom="suave" className="mb-2 ml-2 normal-case tracking-normal">
        Dia
      </Texto>
      <Fichas rotulo="Dia" opcoes={lista.map(d => [d, nomeDoDia(d, hoje)] as [string, string])} valor={dia} aoTocar={aoDia} />
      <Texto estilo="rotulo" tom="suave" className="mb-2 ml-2 mt-5 normal-case tracking-normal">
        Hora
      </Texto>
      <Fichas rotulo="Hora" opcoes={horas.map(h => [h, h] as [string, string])} valor={horas.includes(hora) ? hora : null} aoTocar={aoHora} />
      <View className="h-3" />
      <Campo rotulo="Ou outra hora" value={hora} onChangeText={aoHora} placeholder="20:30" keyboardType="numbers-and-punctuation" maxLength={5} erro={erro} />
    </View>
  );
}
