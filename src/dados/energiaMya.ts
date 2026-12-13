/* A energia da Mya no app (DEC-M-172 a 174; regras em src/dados/regras/energiaMya.ts). Um guardado só para o app inteiro:
   - <EnergiaDaMya /> (components/eu/EnergiaDaMya.tsx), no layout das abas, conta a energia de hoje e põe aqui (definirEnergiaDeHoje);
   - os dias guardados (get_mya_days, v232) ficam no aparelho para abrir sem internet e são relidos ao abrir o app;
   - a energia de hoje vai ao banco pela fila (set_mya_day), alguns segundos depois da última mudança (ou na hora, se o dia virar);
   - o que este aparelho contou de cada dia fica guardado também (locais), para o dia cheio feito sem internet não sumir da semana,
     de "ontem" nem dos prêmios antes de o banco responder;
   - tudo é de uma pessoa (dono): trocar de conta zera o estado e descarta a gravação que estava esperando.
   Antes de a v232 estar no banco, a leitura falha calada e tudo funciona só com o dia de hoje. */
import { useSyncExternalStore } from 'react';

import { pularMya } from '@/components/ui/mya/aparencia';
import { gravar, ler } from '@/lib/guardado';
import { chamarFuncao } from './fila';
import { supabase } from './supabase';
import { cheiosComHoje, diasJuntos, type DiaMya, type Energia } from './regras/energiaMya';
import { hojeStr, somarDias } from '@/lib/datas';

type Estado = { dono: string | null; dias: DiaMya[]; cheios: number; locais: DiaMya[]; hoje: (Energia & { dia: string }) | null };
const VAZIO: Estado = { dono: null, dias: [], cheios: 0, locais: [], hoje: null };
let estado: Estado = VAZIO;
const ouvintes = new Set<() => void>();
const avisar = () => ouvintes.forEach(f => f());
const chave = (eu: string) => `homya-mya-dias-${eu}`;
const chaveLocal = (eu: string) => `homya-mya-locais-${eu}`;
/* os dias locais guardados: os dos últimos 15 dias (a mesma janela que o banco devolve, para não contar um dia cheio duas vezes) */
const DIAS_LOCAIS = 15;

function lerLista(x: unknown): DiaMya[] {
  return (Array.isArray(x) ? x : [])
    .filter((d): d is [string, number, number] => Array.isArray(d) && typeof d[0] === 'string')
    .map(d => [String(d[0]).slice(0, 10), Math.max(0, Number(d[1]) || 0), Math.max(1, Number(d[2]) || 1)] as DiaMya);
}
function lerDias(x: unknown): { dias: DiaMya[]; cheios: number } | null {
  const o = (x && typeof x === 'object' ? x : null) as { days?: unknown; full?: unknown } | null;
  if (!o || !Array.isArray(o.days)) return null;
  return { dias: lerLista(o.days), cheios: Math.max(0, Number(o.full) || 0) };
}

let espera: ReturnType<typeof setTimeout> | null = null;
let pendente: { eu: string; dia: string; feitas: number; meta: number } | null = null;
let enviado = '';
function enviar() {
  if (espera) clearTimeout(espera);
  espera = null;
  const p = pendente;
  pendente = null;
  if (!p || p.eu !== estado.dono) return;
  const marca = `${p.eu}:${p.dia}:${p.feitas}:${p.meta}`;
  if (marca === enviado) return;
  enviado = marca;
  chamarFuncao('set_mya_day', { p_day: p.dia, p_done: Math.min(p.feitas, 500), p_goal: p.meta }, null);
}

let lidoDe: string | null = null;
/* os dias guardados: primeiro os do aparelho, depois os do banco; de novo a cada dia novo (ontem passa a ser o dia que acabou).
   Outra conta: começa do zero, sem nada da anterior */
export function carregarDiasDaMya(eu: string, dia: string) {
  const marca = `${eu}:${dia}`;
  if (lidoDe === marca) return;
  lidoDe = marca;
  if (estado.dono !== eu) {
    if (espera) clearTimeout(espera);
    espera = null;
    pendente = null;
    enviado = '';
    estado = { ...VAZIO, dono: eu };
    avisar();
  }
  void Promise.all([ler<unknown>(chave(eu), null), ler<unknown>(chaveLocal(eu), null)]).then(([v, l]) => {
    if (lidoDe !== marca || estado.dono !== eu) return;
    const d = lerDias(v);
    const locais = lerLista(l);
    estado = { ...estado, ...(d ?? {}), locais: juntarLocais(locais, estado.locais) };
    avisar();
  });
  supabase.rpc('get_mya_days').then(
    r => {
      const d = r.error ? null : lerDias(r.data);
      if (!d || lidoDe !== marca || estado.dono !== eu) return;
      estado = { ...estado, ...d };
      void gravar(chave(eu), { days: d.dias, full: d.cheios });
      avisar();
    },
    () => {},
  );
}
/* junta duas listas de dias locais: para o mesmo dia fica a mais nova (b), e só os dos últimos DIAS_LOCAIS dias */
function juntarLocais(a: DiaMya[], b: DiaMya[]): DiaMya[] {
  const m = new Map<string, DiaMya>();
  for (const d of [...a, ...b]) m.set(d[0], d);
  const desde = somarDias(hojeStr(), -(DIAS_LOCAIS - 1));
  return [...m.values()].filter(d => d[0] >= desde).sort((x, y) => x[0].localeCompare(y[0]));
}

/* a energia de hoje: muda na hora para todo o app, fica guardada no aparelho e vai ao banco 4 s depois da última mudança.
   Virou o dia com uma gravação esperando: a do dia que acabou vai na hora */
export function definirEnergiaDeHoje(eu: string, e: Energia & { dia: string }) {
  if (estado.dono !== eu) return;
  const a = estado.hoje;
  if (a && a.dia === e.dia && a.feitas === e.feitas && a.meta === e.meta) return;
  if (pendente && pendente.dia !== e.dia) enviar();
  const locais = juntarLocais(estado.locais, [[e.dia, e.feitas, e.meta]]);
  estado = { ...estado, hoje: e, locais };
  void gravar(chaveLocal(eu), locais);
  avisar();
  /* fez mais uma coisa hoje: toda Mya à vista dá o pulinho */
  if (a && a.dia === e.dia && e.feitas > a.feitas) pularMya();
  pendente = { eu, dia: e.dia, feitas: e.feitas, meta: e.meta };
  if (espera) clearTimeout(espera);
  espera = setTimeout(enviar, 4000);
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
  return { dias: diasJuntos(s), hoje: s.hoje, cheios: cheiosComHoje(s) };
}
