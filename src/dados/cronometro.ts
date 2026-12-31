/* O cronômetro da tarefa (DEC-M-259, Homya Plus): guardado no aparelho, continua contando com o app fechado. O check conclui a tarefa e leva
   os minutos junto (completions.minutes); desfazer devolve a contagem. As contas moram em regras/cronometro.ts. */
import { useEffect, useState, useSyncExternalStore } from 'react';

import { gravar, ler } from '@/lib/guardado';
import { minutosDaTarefa, msContados, semEsquecidos, tocar, type Contagem, type Contagens } from './regras/cronometro';

const CHAVE = 'homya-cronometros';
let atuais: Contagens = {};
let lido = false;
let ultima: { tarefa: string; min: number } | null = null; // a que acabou de ser concluída, para o aviso dizer o tempo
const ouvintes = new Set<() => void>();
const por = (cs: Contagens) => {
  atuais = cs;
  gravar(CHAVE, Object.keys(cs).length ? cs : null);
  ouvintes.forEach(f => f());
};
const ouvir = (f: () => void) => {
  ouvintes.add(f);
  if (!lido) {
    lido = true;
    ler<Contagens>(CHAVE, {}).then(v => por({ ...semEsquecidos(v, Date.now()), ...atuais }));
  }
  return () => void ouvintes.delete(f);
};

export const tocarCronometro = (tarefa: string) => por(tocar(atuais, tarefa, Date.now()));

/* ao concluir: tira a contagem e devolve os minutos (null = sem tempo) e o jeito de voltar atrás */
export function levarTempo(tarefa: string): { min: number | null; devolver: () => void } {
  const c = atuais[tarefa];
  if (!c) return { min: null, devolver: () => {} };
  const agora = Date.now();
  const min = minutosDaTarefa(atuais, tarefa, agora);
  const { [tarefa]: _, ...resto } = atuais;
  por(resto);
  ultima = min ? { tarefa, min } : null;
  return { min, devolver: () => por({ ...atuais, [tarefa]: { inicio: null, contado: msContados(c, agora) } }) };
}
/* para o aviso "Feita: Lavar a louça · 12 min", chamado antes ou depois de concluir */
export const minutosParaAviso = (tarefa: string) => minutosDaTarefa(atuais, tarefa, Date.now()) ?? (ultima?.tarefa === tarefa ? ultima.min : null);

/* a contagem desta tarefa e os ms de agora; redesenha a cada segundo só enquanto ela conta */
export function useCronometro(tarefa: string): { c: Contagem | null; ms: number } {
  const c = useSyncExternalStore(ouvir, () => atuais[tarefa] ?? null, () => null);
  const [agora, setAgora] = useState(() => Date.now());
  const conta = c?.inicio != null;
  useEffect(() => {
    if (!conta) return;
    const i = setInterval(() => {
      const n = Date.now();
      setAgora(n);
      const vivos = semEsquecidos(atuais, n);
      if (vivos !== atuais) por(vivos);
    }, 1000);
    return () => clearInterval(i);
  }, [conta]);
  return { c, ms: c ? msContados(c, Math.max(agora, c.inicio ?? 0)) : 0 };
}
