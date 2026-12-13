/* A energia da Mya no app (DEC-M-172 a 174; regras em src/dados/regras/energiaMya.ts). Um guardado só para o app inteiro:
   - <EnergiaDaMya /> (components/eu/EnergiaDaMya.tsx), no layout das abas, conta a energia de hoje e põe aqui (definirEnergiaDeHoje);
   - os dias guardados (get_mya_days, v232) ficam no aparelho para abrir sem internet e são relidos ao abrir o app;
   - a energia de hoje vai ao banco pela fila (set_mya_day), alguns segundos depois da última mudança.
   Antes de a v232 estar no banco, a leitura falha calada e tudo funciona só com o dia de hoje. */
import { useSyncExternalStore } from 'react';

import { pularMya } from '@/components/ui/mya/aparencia';
import { gravar, ler } from '@/lib/guardado';
import { chamarFuncao } from './fila';
import { supabase } from './supabase';
import { diaCheio, type DiaMya, type Energia } from './regras/energiaMya';

type Estado = { dias: DiaMya[]; cheios: number; hoje: (Energia & { dia: string }) | null };
let estado: Estado = { dias: [], cheios: 0, hoje: null };
const ouvintes = new Set<() => void>();
const avisar = () => ouvintes.forEach(f => f());
const chave = (eu: string) => `homya-mya-dias-${eu}`;

function lerDias(x: unknown): { dias: DiaMya[]; cheios: number } | null {
  const o = (x && typeof x === 'object' ? x : null) as { days?: unknown; full?: unknown } | null;
  if (!o || !Array.isArray(o.days)) return null;
  const dias = o.days
    .filter((d): d is [string, number, number] => Array.isArray(d) && typeof d[0] === 'string')
    .map(d => [String(d[0]).slice(0, 10), Number(d[1]) || 0, Math.max(1, Number(d[2]) || 1)] as DiaMya);
  return { dias, cheios: Math.max(0, Number(o.full) || 0) };
}

let lidoDe: string | null = null;
/* os dias guardados: primeiro o do aparelho, depois o do banco; de novo a cada dia novo (ontem passa a ser o dia que acabou) */
export function carregarDiasDaMya(eu: string, dia: string) {
  const marca = `${eu}:${dia}`;
  if (lidoDe === marca) return;
  lidoDe = marca;
  void ler<unknown>(chave(eu), null).then(v => {
    const d = lerDias(v);
    if (d && lidoDe === marca) {
      estado = { ...estado, ...d };
      avisar();
    }
  });
  supabase.rpc('get_mya_days').then(
    r => {
      const d = r.error ? null : lerDias(r.data);
      if (!d || lidoDe !== marca) return;
      estado = { ...estado, ...d };
      void gravar(chave(eu), { days: d.dias, full: d.cheios });
      avisar();
    },
    () => {},
  );
}

let espera: ReturnType<typeof setTimeout> | null = null;
let enviado = '';
/* a energia de hoje: muda na hora para todo o app e vai ao banco 4 s depois da última mudança */
export function definirEnergiaDeHoje(e: Energia & { dia: string }) {
  const a = estado.hoje;
  if (a && a.dia === e.dia && a.feitas === e.feitas && a.meta === e.meta) return;
  estado = { ...estado, hoje: e };
  avisar();
  /* fez mais uma coisa hoje: toda Mya à vista dá o pulinho */
  if (a && a.dia === e.dia && e.feitas > a.feitas) pularMya();
  const marca = `${e.dia}:${e.feitas}:${e.meta}`;
  if (espera) clearTimeout(espera);
  espera = setTimeout(() => {
    if (marca === enviado) return;
    enviado = marca;
    chamarFuncao('set_mya_day', { p_day: e.dia, p_done: Math.min(e.feitas, 500), p_goal: e.meta }, null);
  }, 4000);
}

/* os dias cheios de verdade, com hoje ao vivo: o do banco pode já contar hoje (ou não) */
export function cheiosComHoje(s: Estado): number {
  if (!s.hoje) return s.cheios;
  const guardado = s.dias.find(d => d[0] === s.hoje!.dia);
  const antes = guardado && diaCheio(guardado[1], guardado[2]) ? 1 : 0;
  const agora = diaCheio(s.hoje.feitas, s.hoje.meta) ? 1 : 0;
  return Math.max(0, s.cheios - antes + agora);
}

export function useEnergiaDaMya() {
  const s = useSyncExternalStore(
    f => {
      ouvintes.add(f);
      return () => {
        ouvintes.delete(f);
      };
    },
    () => estado,
    () => estado,
  );
  return { dias: s.dias, hoje: s.hoje, cheios: cheiosComHoje(s) };
}
