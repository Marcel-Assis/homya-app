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

/* ---------- o painel de Cotações das Análises (fxBoxHtml): dólar, euro, bitcoin, ethereum e ouro, só para consulta ----------
   Busca só quando o painel abre, e guarda no aparelho por 6 horas. O ouro vem por onça e vira por grama. */
export type ItemCotacao = { v: number; pct: number };
export type Painel = { at: number; q: Partial<Record<'USD' | 'EUR' | 'BTC' | 'ETH' | 'XAU', ItemCotacao>> };
export const PAINEL: ['USD' | 'EUR' | 'BTC' | 'ETH' | 'XAU', string, string][] = [
  ['USD', 'Dólar', 'US$ 1'],
  ['EUR', 'Euro', '€ 1'],
  ['BTC', 'Bitcoin', '1 BTC'],
  ['ETH', 'Ethereum', '1 ETH'],
  ['XAU', 'Ouro', '1 grama'],
];
const CHAVE_PAINEL = 'homya-fx-painel';
type Resposta = Record<string, { bid?: string; pctChange?: string } | undefined>;
export function lerPainel(j: Resposta, ouro: Resposta | null, agora = Date.now()): Painel | null {
  const q: Painel['q'] = {};
  for (const k of ['USD', 'EUR', 'BTC', 'ETH'] as const) {
    const x = j[`${k}BRL`];
    if (x && Number(x.bid) > 0) q[k] = { v: Number(x.bid), pct: Number(x.pctChange) || 0 };
  }
  const o = ouro?.XAUBRL;
  if (o && Number(o.bid) > 0) {
    const v = Number(o.bid);
    q.XAU = { v: v > 5000 ? v / 31.1035 : v, pct: Number(o.pctChange) || 0 };
  }
  return q.USD || q.EUR ? { at: agora, q } : null;
}
export function usePainelCotacoes(aberto: boolean) {
  const [p, setP] = useState<Painel | null>(null);
  const [falhou, setFalhou] = useState(false);
  useEffect(() => {
    if (!aberto) return;
    let vivo = true;
    ler<Painel | null>(CHAVE_PAINEL, null).then(async g => {
      if (!vivo) return;
      if (g) setP(g);
      if (g && Date.now() - g.at < VALIDADE) return;
      const get = async (pares: string) => (await (await fetch(`https://economia.awesomeapi.com.br/json/last/${pares}`)).json()) as Resposta;
      try {
        const j = await get('USD-BRL,EUR-BRL,BTC-BRL,ETH-BRL');
        const ouro = await get('XAU-BRL').catch(() => null); // o ouro em separado: se faltar, o resto continua
        const novo = lerPainel(j, ouro);
        if (!vivo) return;
        if (!novo) return setFalhou(!g);
        setP(novo);
        gravar(CHAVE_PAINEL, novo);
      } catch {
        if (vivo) setFalhou(!g); // sem internet: fica a última
      }
    });
    return () => {
      vivo = false;
    };
  }, [aberto]);
  return { painel: p, falhou };
}
