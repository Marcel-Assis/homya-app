/* As gravações do carro (js/carro.js do PWA): cadastrar, mudar e excluir o carro ou a moto (cars), abastecer e mudar ou excluir um
   abastecimento (fuel_logs), a verba do combustível, o km de hoje e os gastos que se repetem (car_items, com o histórico em hist).
   Tudo pela fila: a tela muda na hora, e cada uma devolve o Desfazer. */
import { useCallback } from 'react';

import { hojeStr } from '@/lib/datas';
import { useDados, type TudoDaCasa } from './dados';
import { gravarLinha, novoId } from './fila';
import type { Tabela } from './supabase';
import { historico, type Abastecimento, type Carro, type ItemCarro, type Vez } from './regras/carro';

const sem = <T extends Record<string, unknown>>(o: T, ...ks: string[]) => Object.fromEntries(Object.entries(o).filter(([k]) => !ks.includes(k)));
export type FormCarro = { name: string; kind: 'car' | 'moto'; private: boolean; budget?: number | null; budget_unit?: string; budget_period?: string };
export type FormAbastecer = { fuel: string; amount: number; price: number; full_tank: boolean; km: number | null; on_day: string; paid_by: string };
export type FormItem = { title: string; every_months: number | null; every_km: number | null; warn_days: number };

export function useCarro() {
  const { eu, casaId, mudar, dados } = useDados();
  const agora = () => new Date().toISOString();

  /* mudar uma linha da cópia e do banco, com o Desfazer que volta os campos de antes */
  const mudarLinha = useCallback(
    <K extends 'carros' | 'abastecimentos' | 'itensCarro'>(lista: K, tabela: Tabela, x: TudoDaCasa[K][number], patch: Record<string, unknown>) => {
      if (!casaId) return () => {};
      const antes = Object.fromEntries(
        Object.keys(patch)
          .filter(k => k !== 'updated_at')
          .map(k => [k, (x as Record<string, unknown>)[k] ?? null]),
      );
      const por = (p: Record<string, unknown>) => {
        mudar(d => ({ ...d, [lista]: (d[lista] as { id: string }[]).map(y => (y.id === x.id ? { ...y, ...p } : y)) }));
        gravarLinha(tabela, { id: x.id }, { patch: p }, casaId);
      };
      por(patch);
      return () => por(antes);
    },
    [casaId, mudar],
  );

  const cadastrar = useCallback(
    (f: FormCarro) => {
      if (!eu || !casaId) return { id: '', desfazer: () => {} };
      const c: Carro = { id: novoId(), name: f.name, kind: f.kind, private: f.private, active: true, budget: f.budget ?? null, budget_unit: f.budget_unit ?? 'l', budget_period: f.budget_period ?? 'week', created_by: eu };
      mudar(d => ({ ...d, carros: [...d.carros, c] }));
      gravarLinha('cars', { id: c.id }, { ins: { household_id: casaId, ...sem(c, 'id') } }, casaId);
      return {
        id: c.id,
        desfazer: () => {
          mudar(d => ({ ...d, carros: d.carros.filter(x => x.id !== c.id) }));
          gravarLinha('cars', { id: c.id }, { del: true }, casaId);
        },
      };
    },
    [eu, casaId, mudar],
  );
  const mudarCarro = useCallback((c: Carro, patch: Partial<Carro>) => mudarLinha('carros', 'cars', c, { ...patch, updated_at: agora() }), [mudarLinha]);

  /* excluir: os abastecimentos e os gastos saem junto (no banco, em cascata); o Desfazer cadastra tudo de volta */
  const excluirCarro = useCallback(
    (c: Carro) => {
      if (!casaId) return () => {};
      const ls = dados.abastecimentos.filter(l => l.car_id === c.id),
        its = dados.itensCarro.filter(i => i.car_id === c.id);
      mudar(d => ({
        ...d,
        carros: d.carros.filter(x => x.id !== c.id),
        abastecimentos: d.abastecimentos.filter(l => l.car_id !== c.id),
        itensCarro: d.itensCarro.filter(i => i.car_id !== c.id),
      }));
      gravarLinha('cars', { id: c.id }, { del: true }, casaId);
      return () => {
        mudar(d => ({ ...d, carros: [...d.carros, c], abastecimentos: [...d.abastecimentos, ...ls], itensCarro: [...d.itensCarro, ...its] }));
        gravarLinha('cars', { id: c.id }, { ins: { household_id: casaId, ...sem(c, 'id') } }, casaId);
        ls.forEach(l => gravarLinha('fuel_logs', { id: l.id }, { ins: { household_id: casaId, ...sem(l, 'id') } }, casaId));
        its.forEach(i => gravarLinha('car_items', { id: i.id }, { ins: { household_id: casaId, ...sem(i, 'id') } }, casaId));
      };
    },
    [casaId, mudar, dados.abastecimentos, dados.itensCarro],
  );

  const abastecer = useCallback(
    (c: Carro, f: FormAbastecer) => {
      if (!eu || !casaId) return () => {};
      const l: Abastecimento = { id: novoId(), car_id: c.id, ...f, created_by: eu, created_at: agora() };
      mudar(d => ({ ...d, abastecimentos: [...d.abastecimentos, l] }));
      gravarLinha('fuel_logs', { id: l.id }, { ins: { household_id: casaId, ...sem(l, 'id', 'created_at') } }, casaId);
      return () => {
        mudar(d => ({ ...d, abastecimentos: d.abastecimentos.filter(x => x.id !== l.id) }));
        gravarLinha('fuel_logs', { id: l.id }, { del: true }, casaId);
      };
    },
    [eu, casaId, mudar],
  );
  const mudarAbastecimento = useCallback((l: Abastecimento, f: Partial<FormAbastecer>) => mudarLinha('abastecimentos', 'fuel_logs', l, f), [mudarLinha]);
  const excluirAbastecimento = useCallback(
    (l: Abastecimento) => {
      if (!casaId) return () => {};
      mudar(d => ({ ...d, abastecimentos: d.abastecimentos.filter(x => x.id !== l.id) }));
      gravarLinha('fuel_logs', { id: l.id }, { del: true }, casaId);
      return () => {
        mudar(d => ({ ...d, abastecimentos: [...d.abastecimentos, l] }));
        gravarLinha('fuel_logs', { id: l.id }, { ins: { household_id: casaId, ...sem(l, 'id', 'created_at') } }, casaId);
      };
    },
    [casaId, mudar],
  );

  /* o km de hoje: no abastecimento de hoje, se houver; senão num item escondido do carro ("Km anotado"), para a média ter o ponto */
  const anotarKm = useCallback(
    (c: Carro, km: number) => {
      if (!eu || !casaId) return () => {};
      const hoje = hojeStr();
      const l = dados.abastecimentos.filter(x => x.car_id === c.id && x.on_day === hoje).pop();
      if (l) return mudarLinha('abastecimentos', 'fuel_logs', l, { km });
      const it = dados.itensCarro.find(i => i.car_id === c.id && i.active === false && i.title === 'Km anotado');
      const h: Vez = { d: hoje, v: 0, km };
      if (it) return mudarLinha('itensCarro', 'car_items', it, { hist: [...historico(it).filter(x => x.d !== hoje), h].slice(-60) });
      const novo: ItemCarro = { id: novoId(), car_id: c.id, title: 'Km anotado', every_months: null, every_km: null, warn_days: 0, hist: [h], active: false };
      mudar(d => ({ ...d, itensCarro: [...d.itensCarro, novo] }));
      gravarLinha('car_items', { id: novo.id }, { ins: { household_id: casaId, ...sem(novo, 'id') } }, casaId);
      return () => {
        mudar(d => ({ ...d, itensCarro: d.itensCarro.filter(x => x.id !== novo.id) }));
        gravarLinha('car_items', { id: novo.id }, { del: true }, casaId);
      };
    },
    [eu, casaId, mudar, mudarLinha, dados.abastecimentos, dados.itensCarro],
  );

  /* o gasto que se repete: novo (com a última vez, se a pessoa souber), mudar, excluir e tirar uma vez do histórico */
  const novoItem = useCallback(
    (c: Carro, f: FormItem, ultima: Vez | null) => {
      if (!eu || !casaId) return () => {};
      const it: ItemCarro = { id: novoId(), car_id: c.id, ...f, hist: ultima ? [ultima] : [], active: true };
      mudar(d => ({ ...d, itensCarro: [...d.itensCarro, it] }));
      gravarLinha('car_items', { id: it.id }, { ins: { household_id: casaId, ...sem(it, 'id') } }, casaId);
      return () => {
        mudar(d => ({ ...d, itensCarro: d.itensCarro.filter(x => x.id !== it.id) }));
        gravarLinha('car_items', { id: it.id }, { del: true }, casaId);
      };
    },
    [eu, casaId, mudar],
  );
  const mudarItem = useCallback((it: ItemCarro, f: Partial<FormItem>) => mudarLinha('itensCarro', 'car_items', it, { ...f, updated_at: agora() }), [mudarLinha]);
  const excluirItem = useCallback(
    (it: ItemCarro) => {
      if (!casaId) return () => {};
      mudar(d => ({ ...d, itensCarro: d.itensCarro.filter(x => x.id !== it.id) }));
      gravarLinha('car_items', { id: it.id }, { del: true }, casaId);
      return () => {
        mudar(d => ({ ...d, itensCarro: [...d.itensCarro, it] }));
        gravarLinha('car_items', { id: it.id }, { ins: { household_id: casaId, ...sem(it, 'id') } }, casaId);
      };
    },
    [casaId, mudar],
  );
  const tirarVez = useCallback((it: ItemCarro, v: Vez) => mudarLinha('itensCarro', 'car_items', it, { hist: (it.hist ?? []).filter(x => x !== v) }), [mudarLinha]);

  return { cadastrar, mudarCarro, excluirCarro, abastecer, mudarAbastecimento, excluirAbastecimento, anotarKm, novoItem, mudarItem, excluirItem, tirarVez };
}
