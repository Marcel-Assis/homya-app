/* Escolher o dia e a hora sem a roda do iPhone (o app ainda não tem um seletor de data): os próximos dias e os horários mais
   comuns numa lista que abre na linha, e a hora livre num campo (HH:MM). Usado na tarefa, no compromisso, no lembrete da anotação e na sessão do filme. */
import { useState } from 'react';
import { View } from 'react-native';

import { CalendarDays, Clock } from 'lucide-react-native';

import { Campo, Escolha, Texto } from '@/components/ui';
import { curto, DIAS_SEMANA, hojeStr, somarDias, deYmd } from '@/lib/datas';

export const lerHora = (t: string) => {
  const m = t.trim().match(/^(\d{1,2})(?:[:h.](\d{2}))?h?$/);
  if (!m || Number(m[1]) > 23 || Number(m[2] ?? 0) > 59) return null;
  return `${m[1].padStart(2, '0')}:${m[2] ?? '00'}`;
};
const nomeDoDia = (d: string, hoje: string) => (d === hoje ? 'Hoje' : d === somarDias(hoje, 1) ? 'Amanhã' : `${DIAS_SEMANA[deYmd(d).getDay()].slice(0, 3)}, ${curto(d)}`);

/* em linhas (Escolha, Gus 22/10): "Dia" e "Hora" com o valor à direita, e as opções abrem ali mesmo. Vai dentro de
   um Grupo; `aberta` diz qual das duas está aberta ('dia' | 'hora'), para só uma linha abrir por vez na janela. */
export function LinhasDiaHora({
  dia,
  hora,
  aoDia,
  aoHora,
  horas,
  erro,
  dias = 7,
  semHora = false,
  aberta,
  aoAbrir,
}: {
  dia: string;
  hora: string;
  aoDia: (d: string) => void;
  aoHora: (h: string) => void;
  horas: string[];
  erro?: string | null;
  dias?: number;
  semHora?: boolean;
  aberta: string | null;
  aoAbrir: (k: string | null) => void;
}) {
  const hoje = hojeStr();
  const lista = Array.from({ length: dias }, (_, i) => somarDias(hoje, i));
  if (dia && !lista.includes(dia)) lista.push(dia);
  const [outra, setOutra] = useState(!!hora && !horas.includes(hora));
  const opHora: [string, string][] = [...(semHora ? [['', 'Sem hora'] as [string, string]] : []), ...horas.map(h => [h, h] as [string, string]), ['outra', 'Outra hora']];
  const selHora = outra ? 'outra' : horas.includes(hora) || (semHora && !hora) ? hora : null;
  return (
    <>
      <Escolha
        titulo="Dia"
        icone={CalendarDays}
        opcoes={lista.map(d => [d, nomeDoDia(d, hoje)] as [string, string])}
        valor={dia}
        aoEscolher={d => (aoDia(d), aoAbrir(null))}
        aberta={aberta === 'dia'}
        aoAbrir={() => aoAbrir(aberta === 'dia' ? null : 'dia')}
      />
      <View className="ml-16 h-px bg-border" />
      <Escolha
        titulo="Hora"
        icone={Clock}
        opcoes={opHora}
        valor={selHora}
        mostra={outra ? hora || 'Outra hora' : undefined}
        aoEscolher={h => (h === 'outra' ? setOutra(true) : (setOutra(false), aoHora(h), aoAbrir(null)))}
        aberta={aberta === 'hora'}
        aoAbrir={() => aoAbrir(aberta === 'hora' ? null : 'hora')}
        extra={
          outra ? (
            <Campo
              rotulo="Outra hora"
              value={horas.includes(hora) ? '' : hora}
              onChangeText={aoHora}
              placeholder="Como 20:30"
              keyboardType="numbers-and-punctuation"
              maxLength={5}
              erro={erro}
              autoFocus
            />
          ) : null
        }
      />
      {erro && aberta !== 'hora' ? (
        <Texto estilo="detalhe" tom="atrasado" className="mb-3 ml-16">
          {erro}
        </Texto>
      ) : null}
    </>
  );
}
