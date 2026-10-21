/* O cronômetro da tarefa (js/timer.js do PWA): um por pessoa, guardado no aparelho, e continua contando com o app fechado.
   Pausar guarda o que já contou; ao concluir, os minutos vão para a conclusão (completions.minutes). */
import { useEffect, useState } from 'react';

import { gravar, ler } from '@/lib/guardado';

export type Cronometro = { tarefa: string; titulo: string; inicio: number | null; contado: number }; // inicio null = pausado; contado em ms
const CHAVE = 'homya-cronometro';
let atual: Cronometro | null = null;
let lido = false;
const ouvintes = new Set<(c: Cronometro | null) => void>();
const pôr = (c: Cronometro | null) => {
  atual = c;
  gravar(CHAVE, c);
  ouvintes.forEach(f => f(c));
};

/* os minutos contados até agora (pelo menos 1, para não gravar zero) */
export const minutosDe = (c: Cronometro, agora = Date.now()) => Math.max(1, Math.round((c.contado + (c.inicio ? agora - c.inicio : 0)) / 60000));
export const textoDoTempo = (c: Cronometro, agora = Date.now()) => {
  const s = Math.floor((c.contado + (c.inicio ? agora - c.inicio : 0)) / 1000);
  const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), ss = s % 60;
  return `${h ? `${h}:` : ''}${String(m).padStart(h ? 2 : 1, '0')}:${String(ss).padStart(2, '0')}`;
};

export const iniciar = (tarefa: string, titulo: string) => pôr({ tarefa, titulo, inicio: Date.now(), contado: 0 });
export const pausar = () => atual?.inicio && pôr({ ...atual, inicio: null, contado: atual.contado + Date.now() - atual.inicio });
export const continuar = () => atual && !atual.inicio && pôr({ ...atual, inicio: Date.now() });
export const parar = () => pôr(null);

/* o cronômetro de agora; tic: redesenha a cada segundo enquanto conta */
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
    const i = setInterval(() => setAgora(Date.now()), 1000);
    return () => clearInterval(i);
  }, [tic, c?.inicio]);
  return c;
}
