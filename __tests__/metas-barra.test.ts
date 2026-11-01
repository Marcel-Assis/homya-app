/* Metas (Gus, 01/11): marcar e desmarcar tudo volta a 0%; o que sobra no % é o que andou de verdade (o dinheiro guardado) e a
   conta mostra de onde vem; a frase da capa sem "o ideal hoje é 0%"; de quem é a meta; e as partes montadas seguem a meta
   quando a pessoa volta e muda a data ou quem faz antes de criar. */
import { contaDaMeta, deQuemE, estadoDaMeta, fraseDoRitmo, progressoDaMeta, seguirAMeta, type Fontes } from '../src/dados/regras/metas';
import type { Habito } from '../src/dados/regras/habitos/base';
import type { Objetivo } from '../src/dados/regras/guardar';
import type { Conclusao, Tarefa } from '../src/dados/regras/hoje';

const fontes = (o: Partial<Fontes> = {}): Fontes => ({ habitos: [], entradas: [], conclusoes: [], tarefas: [], objetivos: [], lancamentos: [], pagamentos: [], contas: [], ...o });
const tarefa = (id: string) => ({ id, title: id, status: 'open', due_date: '2026-11-01' }) as Tarefa;
const feita = (id: string) => ({ id: 'c' + id, task_id: id, title: id, user_id: 'eu', completed_at: '2026-11-01T10:00:00Z' }) as Conclusao;
const portugal = (o: Partial<Habito> = {}) =>
  ({
    id: 'm',
    kind: 'meta',
    title: 'Portugal',
    status: 'active',
    private: true,
    created_by: 'eu',
    created_at: '2026-11-01T09:00:00Z',
    due: '2027-05-01',
    cfg: {
      passos: [
        { id: 'a', t: 'Ter a autorização de trabalho' },
        { id: 'b', t: 'Juntar 8 mil' },
        { id: 'c', t: 'Comprar as passagens' },
      ],
      partes: [
        { k: 'tarefa', id: 't1', passo: 'a' },
        { k: 'tarefa', id: 't2', passo: 'a' },
        { k: 'objetivo', id: 'o', passo: 'b' },
        { k: 'tarefa', id: 't3', passo: 'c' },
      ],
    },
    ...o,
  }) as unknown as Habito;
const juntar = { id: 'o', title: 'Juntar 8 mil', kind: 'save', target: 8000, status: 'active', created_by: 'eu', created_at: '2026-11-01', private: true } as unknown as Objetivo;
const guardado = (v: number) => [{ id: 'l', goal_id: 'o', user_id: 'eu', amount: v, note: null, on_day: '2026-11-01', created_at: '2026-11-01' }];

test('marcar e desmarcar todas as tarefas volta a 0%', () => {
  const ts = ['t1', 't2', 't3'].map(tarefa);
  const m = portugal();
  const marcado = progressoDaMeta(m, fontes({ tarefas: ts, objetivos: [juntar], conclusoes: ts.map(t => feita(t.id)) }), '2026-11-01');
  expect(marcado.pct).toBeCloseTo(2 / 3);
  const desmarcado = progressoDaMeta(m, fontes({ tarefas: ts, objetivos: [juntar], conclusoes: [] }), '2026-11-01');
  expect(desmarcado.pct).toBe(0);
});

test('o que sobra depois de desmarcar é o dinheiro guardado, e a conta diz de onde vem', () => {
  /* 480 de 8.000 é 6% do passo 2; cada passo vale ⅓: a meta fica em 2% com as tarefas desmarcadas */
  const f = fontes({ tarefas: ['t1', 't2', 't3'].map(tarefa), objetivos: [juntar], lancamentos: guardado(480) as Fontes['lancamentos'] });
  const P = progressoDaMeta(portugal(), f, '2026-11-01');
  expect(Math.round(P.pct * 100)).toBe(2);
  const C = contaDaMeta(portugal(), f, '2026-11-01');
  const linha = C.linhas.find(x => x.chave === 'objetivoo');
  expect(Math.round((linha?.contrib ?? 0) * 100)).toBe(2);
  expect(C.linhas.filter(x => x.chave !== 'objetivoo').every(x => x.contrib === 0)).toBe(true);
});

test('a frase da capa: o estado em palavras; o número do ideal só atrás do ritmo', () => {
  const m = portugal();
  const f = fontes({ tarefas: ['t1', 't2', 't3'].map(tarefa), objetivos: [juntar] });
  /* no primeiro dia, com algo feito: adiantada, sem "o ideal hoje é 0%" */
  const E = estadoDaMeta(m, fontes({ ...f, conclusoes: [feita('t1')] }), '2026-11-01');
  expect(fraseDoRitmo(E)).toBe('Adiantada: à frente do ritmo para a data');
  expect(fraseDoRitmo(E)).not.toMatch(/0%/);
  /* em março, sem nada feito: atrás, com aonde chegar */
  const A = estadoDaMeta(m, f, '2027-03-01');
  expect(A.estado).toBe('atrás');
  expect(fraseDoRitmo(A)).toMatch(/^Atrás do ritmo: o ideal hoje seria \d+%$/);
  expect(fraseDoRitmo({ estado: 'no ritmo', ideal: 0.2 })).toBe('No ritmo para chegar na data');
  expect(fraseDoRitmo({ estado: 'sem data', ideal: null })).toBe('Dê uma data para ver o ritmo.');
});

test('de quem é a meta: Pessoal ou Da casa; morando sozinho, nada', () => {
  expect(deQuemE({ private: true }, true)).toBe('Pessoal');
  expect(deQuemE({ private: false }, true)).toBe('Da casa');
  expect(deQuemE({ private: true }, false)).toBeNull();
});

describe('as partes montadas seguem a meta antes de criar', () => {
  const ninguem = () => null;
  it('a data nova vira o prazo do objetivo; o prazo que a pessoa mudou fica', () => {
    const ps = [
      { passo: 'b', rascunho: { objetivo: { titulo: 'Juntar', tipo: 'save', prazo: '2027-11-01', soEu: true } } },
      { passo: 'b', rascunho: { objetivo: { titulo: 'Outro', tipo: 'save', prazo: '2028-01-01', soEu: true } } },
    ] as Parameters<typeof seguirAMeta>[0];
    const out = seguirAMeta(ps, { due: '2027-11-01', quem: ninguem }, { due: '2027-05-01', quem: ninguem });
    expect(out.map(x => x.rascunho?.objetivo?.prazo)).toEqual(['2027-05-01', '2028-01-01']);
  });
  it('a meta virou da casa com quem faz no passo: a tarefa montada vai para a pessoa; voltou a ser pessoal, volta a ser só sua', () => {
    const ps = [{ passo: 'a', rascunho: { tarefa: { titulo: 'Agendar', soEu: true, quem: '' } } }] as unknown as Parameters<typeof seguirAMeta>[0];
    const daCasa = seguirAMeta(ps, { due: null, quem: ninguem }, { due: null, quem: p => (p === 'a' ? 'ma' : null) });
    expect(daCasa[0].rascunho?.tarefa).toMatchObject({ soEu: false, quem: 'ma' });
    const devolta = seguirAMeta(daCasa, { due: null, quem: p => (p === 'a' ? 'ma' : null) }, { due: null, quem: ninguem });
    expect(devolta[0].rascunho?.tarefa).toMatchObject({ soEu: true });
  });
  it('sem rascunho ou sem mudança, a parte fica a mesma', () => {
    const ps = [{ passo: 'a', rascunho: null }];
    expect(seguirAMeta(ps, { due: null, quem: ninguem }, { due: '2027-01-01', quem: ninguem })[0]).toBe(ps[0]);
  });
});
