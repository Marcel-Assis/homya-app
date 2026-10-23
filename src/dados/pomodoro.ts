/* O pomodoro do estudo (js/estudo.js do PWA): um por pessoa, guardado no aparelho, e continua contando com o app fechado.
   A fase sai da conta pelo relógio (estadoPomodoro); pausado, o relógio para ali e, ao continuar, o começo anda o tempo da pausa.
   Os minutos de foco somam no hábito ao parar (ou sozinho depois de 4 horas). No celular, um aviso marcado toca na próxima troca
   de fase, mesmo com o app fechado, se os avisos estão ligados. */
import { useEffect, useState } from 'react';
import { Platform, Vibration } from 'react-native';
import * as Notifications from 'expo-notifications';

import { gravar, ler } from '@/lib/guardado';
import { estadoPomodoro, type Pomodoro } from './regras/habitos/estudo';

type Atual = Pomodoro & { nome: string; aviso?: string | null };
const CHAVE = 'homya-pomodoro';
let atual: Atual | null = null;
let lido = false;
const ouvintes = new Set<(p: Atual | null) => void>();
const pôr = (p: Atual | null) => {
  atual = p;
  gravar(CHAVE, p);
  ouvintes.forEach(f => f(p));
};

/* o aviso da próxima troca de fase (só no celular, e só com os avisos permitidos: aqui não se pede permissão) */
async function marcarAviso(p: Atual) {
  if (Platform.OS === 'web' || p.paused) return null;
  const e = estadoPomodoro(p);
  if (e.acabou || e.resta < 1) return null;
  try {
    if (!(await Notifications.getPermissionsAsync()).granted) return null;
    return await Notifications.scheduleNotificationAsync({
      content: e.foco ? { title: 'Hora da pausa', body: `${p.f} min de ${p.nome} feitos. Descanse ${p.p} min.` } : { title: 'Hora de voltar', body: `Mais ${p.f} min de ${p.nome}.` },
      trigger: { type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL, seconds: e.resta },
    });
  } catch {
    return null;
  }
}
const tirarAviso = (id?: string | null) => {
  if (id && Platform.OS !== 'web') Notifications.cancelScheduledNotificationAsync(id).catch(() => {});
};
const avisar = async () => {
  const p = atual;
  if (!p) return;
  tirarAviso(p.aviso);
  const aviso = await marcarAviso(p);
  if (atual && atual.t0 === p.t0 && atual.sid === p.sid) pôr({ ...atual, aviso });
};

export const começar = (gid: string, sid: string, nome: string, foco: number, pausa: number) => {
  tirarAviso(atual?.aviso);
  pôr({ gid, sid, nome, t0: Date.now(), f: foco, p: pausa, done: 0, paused: null });
  void avisar();
};
/* pausa ou continua */
export const pausarOuContinuar = () => {
  if (!atual) return;
  if (atual.paused) {
    pôr({ ...atual, t0: atual.t0 + Date.now() - atual.paused, paused: null });
    void avisar();
  } else {
    tirarAviso(atual.aviso);
    pôr({ ...atual, paused: Date.now(), aviso: null });
  }
};
/* pula a pausa: o próximo foco começa agora */
export const pularPausa = () => {
  if (!atual) return;
  const e = estadoPomodoro(atual);
  if (e.foco) return;
  pôr({ ...atual, t0: atual.t0 - e.resta * 1000 });
  void avisar();
};
/* para: devolve o pomodoro e os minutos de foco a somar no hábito (o dia é o do começo: o esquecido de ontem não cai em hoje) */
export const parar = () => {
  const p = atual;
  if (!p) return null;
  tirarAviso(p.aviso);
  pôr(null);
  const d = new Date(p.t0);
  const dia = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  return { ...p, minutos: Math.max(0, estadoPomodoro(p).minutosDeFoco - (p.done || 0)), dia };
};

/* o pomodoro de agora; redesenha a cada segundo enquanto conta e vibra na troca de fase */
export function usePomodoro() {
  const [p, setP] = useState(atual);
  const [, setAgora] = useState(0);
  useEffect(() => {
    ouvintes.add(setP);
    if (!lido) {
      lido = true;
      ler<Atual | null>(CHAVE, null).then(v => {
        if (!atual && v) pôr(v);
      });
    }
    return () => void ouvintes.delete(setP);
  }, []);
  useEffect(() => {
    if (!p || p.paused) return;
    let fase = estadoPomodoro(p).foco;
    const i = setInterval(() => {
      setAgora(Date.now());
      const f = atual ? estadoPomodoro(atual).foco : fase;
      if (f !== fase) {
        fase = f;
        Vibration.vibrate([0, 200, 100, 200]);
        void avisar();
      }
    }, 1000);
    return () => clearInterval(i);
  }, [p]);
  return p;
}
