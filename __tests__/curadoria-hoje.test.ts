/* Curadoria 01/11: a meta atrás do ritmo entra no Hoje com a próxima ação (uma só, fora quando a ação já está na lista) e o
   aviso do dia 2 das boas-vindas. */
import { metaNoHoje, type Fontes, type Parte } from '../src/dados/regras/metas';
import type { Habito } from '../src/dados/regras/habitos/base';
import type { Tarefa } from '../src/dados/regras/hoje';
import { avisoDoDia2, CINCO } from '../src/dados/regras/boasvindas';

const hab = (o: Partial<Habito>) =>
  ({ id: 'h', kind: 'meta', title: 'M', status: 'active', private: true, created_by: 'eu', created_at: '2026-09-01T10:00:00Z', cfg: null, ...o }) as Habito;
const vazio: Fontes = { habitos: [], entradas: [], conclusoes: [], tarefas: [], objetivos: [], lancamentos: [], pagamentos: [], contas: [] };

describe('metaNoHoje', () => {
  const tenis = { id: 't1', title: 'Comprar tênis', status: 'open', created_by: 'eu' } as Tarefa;
  const f: Fontes = { ...vazio, tarefas: [tenis] };
  /* começou em setembro e vai até dezembro: no fim de outubro, com nada feito, está atrás do ritmo */
  const m = hab({ id: 'm1', title: 'Meia maratona', due: '2026-12-31', cfg: { partes: [{ k: 'tarefa', id: 't1', t: '' }, { k: 'marco', id: 'x', t: 'Correr 21 km' }] as Parte[] } });

  test('a meta atrás do ritmo traz a próxima ação, com o nome da meta no detalhe', () => {
    expect(metaNoHoje([m], f, new Set(), 'eu', '2026-10-31')).toMatchObject({ titulo: 'Comprar tênis', detalhe: ['meta Meia maratona'] });
  });
  test('fica fora quando a próxima ação já está em "Para hoje", e quando a meta está em dia', () => {
    expect(metaNoHoje([m], f, new Set(['t1']), 'eu', '2026-10-31')).toBeNull();
    expect(metaNoHoje([m], f, new Set(), 'eu', '2026-09-02')).toBeNull();
  });
  test('a meta só de outra pessoa não entra', () => {
    expect(metaNoHoje([{ ...m, created_by: 'ana' }], f, new Set(), 'eu', '2026-10-31')).toBeNull();
  });
});

test('o aviso do dia 2: no dia seguinte às 10h, com a lista de exemplo quando ela foi criada', () => {
  const a = avisoDoDia2(true, new Date(2026, 9, 31, 22, 15));
  expect(a.quando).toEqual(new Date(2026, 10, 1, 10, 0, 0));
  expect(a.texto).toContain(String(CINCO.length));
  expect(avisoDoDia2(false, new Date(2026, 9, 31)).titulo).toBe('Bom dia!');
});
