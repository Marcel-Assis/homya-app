/* As gravações do mercado da casa, como no PWA (saveBudget, saveMarketDay, saveMarketRepeat e aisleOrdSave em js/shop.js e
   js/shop-mercado.js): a verba, o Dia do mercado e a ordem das seções moram em households e valem para a casa toda.
   O limite só desta ida fica neste aparelho (quem está no mercado) e some ao finalizar ou quando o dia vira. */
import { useCallback, useEffect, useState } from 'react';

import { gravar, ler } from '@/lib/guardado';
import { hojeStr } from '@/lib/datas';
import { useDados, type TudoDaCasa } from './dados';
import { gravarLinha } from './fila';
import { proximoMercado, SECOES, type DiaMercado, type Ordens } from './regras/compras';

export function useMercado() {
  const { dados, casaId, mudar } = useDados();
  const patchCasa = useCallback(
    (patch: Record<string, unknown>, local: Partial<TudoDaCasa['mercado']>) => {
      if (!casaId) return;
      mudar(d => ({ ...d, mercado: { ...d.mercado, ...local } }));
      gravarLinha('households', { id: casaId }, { patch }, casaId);
    },
    [casaId, mudar],
  );

  /* a verba: sem valor, tira; "cada ida" é o padrão do banco */
  const mudarVerba = useCallback(
    (valor: number | null, periodo: string) => {
      const antes = { valor: dados.mercado.valor, periodo: dados.mercado.periodo };
      const per = valor == null ? 'trip' : periodo;
      patchCasa({ market_budget: valor, market_budget_period: per }, { valor, periodo: per });
      return () => patchCasa({ market_budget: antes.valor, market_budget_period: antes.periodo ?? 'trip' }, antes);
    },
    [dados.mercado.valor, dados.mercado.periodo, patchCasa],
  );

  /* o Dia do mercado: uma vez (dia e hora) ou fixo (toda semana, todo mês: o banco marca a próxima depois de cada compra) */
  const mudarDia = useCallback(
    (m: DiaMercado, loja?: string | null) => {
      const lojaPatch = loja === undefined || (loja || null) === (dados.mercado.loja || null) ? {} : { market_store: loja || null };
      const lojaLocal = loja === undefined ? {} : { loja: loja || null };
      if (m.repete && m.val != null) {
        const dia = proximoMercado(m.repete, m.val, hojeStr());
        patchCasa(
          { market_repeat: m.repete, market_repeat_val: m.val, market_rep_time: m.hora, market_day: dia, market_time: m.hora, ...lojaPatch },
          { ...m, dia, ...lojaLocal },
        );
        return dia;
      }
      patchCasa(
        { market_day: m.dia, market_time: m.dia ? m.hora : null, market_repeat: null, market_repeat_val: null, market_rep_time: null, ...(m.dia ? lojaPatch : {}) },
        { dia: m.dia, hora: m.dia ? m.hora : null, repete: null, val: null, ...(m.dia ? lojaLocal : {}) },
      );
      return m.dia;
    },
    [dados.mercado.loja, patchCasa],
  );

  /* a ordem das seções de um mercado ("" = qualquer mercado); null volta para a de qualquer mercado (ou a do app) */
  const mudarOrdem = useCallback(
    (k: string, seq: number[] | null) => {
      const antes = dados.mercado.ordens, nova: Record<string, string[]> = { ...(antes ?? {}) };
      if (seq) nova[k] = seq.map(i => SECOES[i].id);
      else delete nova[k];
      const v: Ordens = Object.keys(nova).length ? nova : null;
      patchCasa({ aisle_orders: v }, { ordens: v });
      return () => patchCasa({ aisle_orders: antes }, { ordens: antes });
    },
    [dados.mercado.ordens, patchCasa],
  );

  return { mudarVerba, mudarDia, mudarOrdem };
}

/* ---------- o limite só desta ida (L18 do PWA): neste aparelho, até finalizar a compra ou o dia acabar ---------- */
const CHAVE = 'homya-limite-ida';
let atual: { valor: number; dia: string } | null = null;
let lido = false;
const ouvintes = new Set<() => void>();
const avisar = () => ouvintes.forEach(f => f());
export function mudarLimiteIda(valor: number | null) {
  atual = valor ? { valor, dia: hojeStr() } : null;
  void gravar(CHAVE, atual);
  avisar();
}
export function useLimiteIda() {
  const [, setN] = useState(0);
  useEffect(() => {
    const f = () => setN(n => n + 1);
    ouvintes.add(f);
    if (!lido) {
      lido = true;
      void ler<typeof atual>(CHAVE, null).then(v => {
        atual = v;
        avisar();
      });
    }
    return () => void ouvintes.delete(f);
  }, []);
  return atual && atual.dia === hojeStr() ? atual.valor : null;
}

/* o mercado da previsão que a pessoa escolheu na capa de Compras: o carrinho do botão flutuante abre nele, como o botão
   "Ir ao mercado" fazia (null: o mercado da casa) */
let lojaDaCapa: string | null = null;
export const escolherLojaDaCapa = (nome: string | null) => {
  lojaDaCapa = nome;
};
export const lojaEscolhidaNaCapa = () => lojaDaCapa;
