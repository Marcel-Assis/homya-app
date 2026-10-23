/* O cronômetro da tarefa (js/timer.js do PWA): um por pessoa, guardado no aparelho, e continua contando com o app fechado.
   Pausar guarda o que já contou; ao concluir, os minutos vão para a conclusão (completions.minutes). Com alvo, vira temporizador:
   conta para trás e, no fim, vibra e avisa (no celular, um aviso marcado toca mesmo com o app fechado, se os avisos estão ligados). */
import { useEffect, useState } from 'react';
import { Platform, Vibration } from 'react-native';
import * as Notifications from 'expo-notifications';

import { gravar, ler } from '@/lib/guardado';

export type Cronometro = { tarefa: string; titulo: string; inicio: number | null; contado: number; alvo?: number | null; aviso?: string | null }; // inicio null = pausado; contado e alvo em ms
const CHAVE = 'homya-cronometro';
let atual: Cronometro | null = null;
let lido = false;
let tocou = false;
const ouvintes = new Set<(c: Cronometro | null) => void>();
const pôr = (c: Cronometro | null) => {
  atual = c;
  gravar(CHAVE, c);
  ouvintes.forEach(f => f(c));
};

const contadoAgora = (c: Cronometro, agora = Date.now()) => c.contado + (c.inicio ? agora - c.inicio : 0);
/* os minutos contados até agora (pelo menos 1, para não gravar zero) */
export const minutosDe = (c: Cronometro, agora = Date.now()) => Math.max(1, Math.round(contadoAgora(c, agora) / 60000));
/* os segundos contados no cronômetro desta tarefa, ou null se ele não é dela (marcar um passo guarda quanto ele levou) */
export const segundosNaTarefa = (tarefa: string) => (atual && atual.tarefa === tarefa ? Math.round(contadoAgora(atual) / 1000) : null);
/* o temporizador acabou? */
export const acabou = (c: Cronometro, agora = Date.now()) => !!c.alvo && contadoAgora(c, agora) >= c.alvo;
/* o que a tela mostra: o tempo contado ou, no temporizador, o que falta */
export const textoDoTempo = (c: Cronometro, agora = Date.now()) => {
  const ms = c.alvo ? Math.max(0, c.alvo - contadoAgora(c, agora)) : contadoAgora(c, agora);
  const s = Math.floor(ms / 1000);
  const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), ss = s % 60;
  return `${h ? `${h}:` : ''}${String(m).padStart(h ? 2 : 1, '0')}:${String(ss).padStart(2, '0')}`;
};

/* o aviso do fim do temporizador (só no celular, e só com os avisos permitidos: aqui não se pede permissão) */
async function marcarAviso(titulo: string, segundos: number) {
  if (Platform.OS === 'web' || segundos < 1) return null;
  try {
    if (!(await Notifications.getPermissionsAsync()).granted) return null;
    return await Notifications.scheduleNotificationAsync({
      content: { title: 'Tempo acabou', body: titulo },
      trigger: { type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL, seconds: Math.round(segundos) },
    });
  } catch {
    return null;
  }
}
const tirarAviso = (id?: string | null) => {
  if (id && Platform.OS !== 'web') Notifications.cancelScheduledNotificationAsync(id).catch(() => {});
};

/* minutos: com valor, temporizador */
export const iniciar = async (tarefa: string, titulo: string, minutos?: number) => {
  tirarAviso(atual?.aviso);
  tocou = false;
  const alvo = minutos ? minutos * 60000 : null;
  pôr({ tarefa, titulo, inicio: Date.now(), contado: 0, alvo });
  if (alvo) {
    const aviso = await marcarAviso(titulo, alvo / 1000);
    if (aviso && atual?.tarefa === tarefa) pôr({ ...atual, aviso });
  }
};
export const pausar = () => {
  if (!atual?.inicio) return;
  tirarAviso(atual.aviso);
  pôr({ ...atual, inicio: null, contado: atual.contado + Date.now() - atual.inicio, aviso: null });
};
export const continuar = async () => {
  if (!atual || atual.inicio) return;
  pôr({ ...atual, inicio: Date.now() });
  if (atual.alvo && !acabou(atual)) {
    const aviso = await marcarAviso(atual.titulo, (atual.alvo - atual.contado) / 1000);
    if (aviso && atual) pôr({ ...atual, aviso });
  }
};
export const parar = () => {
  tirarAviso(atual?.aviso);
  pôr(null);
};

/* o cronômetro de agora; tic: redesenha a cada segundo enquanto conta. No fim do temporizador, vibra uma vez. */
export function useCronometro(tic = false) {
  const [c, setC] = useState(atual);
  const [, setAgora] = useState(0);
  useEffect(() => {
    ouvintes.add(setC);
    if (!lido) {
      lido = true;
      ler<Cronometro | null>(CHAVE, null).then(v => {
        if (!atual && v) pôr(v);
      });
    }
    return () => void ouvintes.delete(setC);
  }, []);
  useEffect(() => {
    if (!tic || !c?.inicio) return;
    const i = setInterval(() => {
      setAgora(Date.now());
      if (atual && acabou(atual) && !tocou) {
        tocou = true;
        Vibration.vibrate([0, 400, 200, 400, 200, 400]);
      }
    }, 1000);
    return () => clearInterval(i);
  }, [tic, c?.inicio]);
  return c;
}

/* o tempo médio das últimas vezes da mesma tarefa (avgFor do PWA): até 10 conclusões com tempo */
export function tempoMedio(conclusoes: { title: string; minutes?: number | null }[], titulo: string) {
  const k = titulo.trim().toLowerCase();
  const xs = conclusoes.filter(c => c.minutes && c.title.trim().toLowerCase() === k).slice(0, 10);
  return xs.length ? Math.round(xs.reduce((s, c) => s + (c.minutes ?? 0), 0) / xs.length) : null;
}
