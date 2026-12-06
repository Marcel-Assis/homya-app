/* Escolher o dia e a hora sem a roda do iPhone: o Dia abre o calendário do mês e a Hora abre um campo 00:00
   (Gus, 06/12/2026: qualquer data e qualquer hora; a grade de horas não ficou boa, ficou o campo). Usado na tarefa, no compromisso, no lembrete da anotação e na sessão do filme. */
import { View } from 'react-native';

import { CalendarDays, Clock } from 'lucide-react-native';

import { CalendarioDia, Campo, Escolha, Texto } from '@/components/ui';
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
  void horas; // os atalhos de antes; agora a grade tem todas as horas
  void dias;
  return (
    <>
      <Escolha
        titulo="Dia"
        icone={CalendarDays}
        opcoes={[]}
        valor={dia}
        mostra={dia ? nomeDoDia(dia, hoje) : 'Escolher'}
        aoEscolher={() => {}}
        aberta={aberta === 'dia'}
        aoAbrir={() => aoAbrir(aberta === 'dia' ? null : 'dia')}
        extraLargo
        extra={<CalendarioDia valor={dia} hoje={hoje} aoEscolher={d => (aoDia(d), aoAbrir(null))} />}
      />
      <View className="ml-16 h-px bg-border" />
      <Escolha
        titulo="Hora"
        icone={Clock}
        opcoes={semHora ? [['', 'Sem hora']] : []}
        valor={hora}
        mostra={hora || (semHora ? 'Sem hora' : 'Escolher')}
        aoEscolher={h => (aoHora(h), aoAbrir(null))}
        aberta={aberta === 'hora'}
        aoAbrir={() => aoAbrir(aberta === 'hora' ? null : 'hora')}
        extra={<Campo rotulo="Hora" value={hora} onChangeText={aoHora} placeholder="00:00" mascara="hora" erro={erro} />}
      />
      {erro && aberta !== 'hora' ? (
        <Texto estilo="detalhe" tom="atrasado" className="mb-3 ml-16">
          {erro}
        </Texto>
      ) : null}
    </>
  );
}
