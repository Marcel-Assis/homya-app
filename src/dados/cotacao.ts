/* Dólar e euro em real (js/moedas.js do PWA): a cotação vem de fora do banco (economia.awesomeapi.com.br), fica guardada no
   aparelho por 6 horas e também na casa (households.fx, set_house_fx), para todo morador ver o mesmo valor. A da casa vale
   enquanto tiver menos de 1 dia; mais velha, só se o aparelho não tiver uma mais nova. Sem internet, fica a última. */
import { useEffect, useMemo, useState } from 'react';

import { ler, gravar } from '@/lib/guardado';
import type { Cotacao } from './regras/dinheiro';
import { supabase } from './supabase';

const CHAVE = 'homya-fx', VALIDADE = 6 * 3600e3, DIA = 864e5, API = 'https://economia.awesomeapi.com.br/json/last/USD-BRL,EUR-BRL';
type Guardada = { USD?: number; EUR?: number; at: number };
type DaCasa = { USD?: number; EUR?: number; at?: string } | null;

/* junta a do aparelho e a da casa (fxGet) */
export function juntarCotacao(loc: Guardada | null, casa: DaCasa, agora = Date.now()): Cotacao | null {
  const hAt = casa?.at ? Date.parse(casa.at) : 0;
  if (!casa || !hAt) return loc ? { USD: loc.USD, EUR: loc.EUR } : null;
  const q: Cotacao = { USD: loc?.USD, EUR: loc?.EUR };
  for (const k of ['USD', 'EUR'] as const) if (casa[k] && (agora - hAt < DIA || !loc?.[k] || hAt > (loc?.at || 0))) q[k] = Number(casa[k]);
  return q.USD || q.EUR ? q : null;
}

/* só busca quando há conta, renda ou entrada em outra moeda */
export function useCotacao(casa: DaCasa, precisa: boolean) {
  const [loc, setLoc] = useState<Guardada | null>(null);
  useEffect(() => {
    let vivo = true;
    ler<Guardada | null>(CHAVE, null).then(async g => {
      if (!vivo) return;
      setLoc(g);
      const hAt = casa?.at ? Date.parse(casa.at) : 0;
      if (!precisa || Date.now() - Math.max(g?.at || 0, hAt) < VALIDADE) return;
      try {
        const r = await fetch(API), j = (await r.json()) as Record<string, { bid?: string }>;
        const novo: Guardada = { USD: Number(j.USDBRL?.bid) || undefined, EUR: Number(j.EURBRL?.bid) || undefined, at: Date.now() };
        if (!vivo || (!novo.USD && !novo.EUR)) return;
        setLoc(novo);
        gravar(CHAVE, novo);
        // guarda na casa (o banco também só aceita a cada 6 horas); se falhar, fica só no aparelho
        supabase.rpc('set_house_fx', { p_usd: novo.USD ?? null, p_eur: novo.EUR ?? null }).then(() => {}, () => {});
      } catch {
        // sem internet: fica a última
      }
    });
    return () => {
      vivo = false;
    };
  }, [casa, precisa]);
  return useMemo(() => juntarCotacao(loc, casa), [loc, casa]);
}
