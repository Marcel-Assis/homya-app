/* Cada hábito pronto mostra o mesmo progresso que o homya.app. dados/habitos-pwa.json foi tirado do modo demonstração do PWA
   (casa-em-dia, http://localhost:8099) com os hábitos dos prints (água, leitura, corrida, treino, sono, humor (que saiu do app, DEC-M-200), do seu jeito, contar,
   respirar, um pausado) e 40 dias de registros: para cada um, o goalProgress do próprio PWA (js/goals.js): o valor, a meta, o que
   falta e a porcentagem. E o perfil de cada pessoa: nível, título, borda e os títulos liberados (js/house.js). */
import '../src/dados/regras/habitos';
import type { Ctx, Habito } from '../src/dados/regras/habitos';
import { desempenho, perfDe, progresso } from '../src/dados/regras/habitos/progresso';
import { bordaDe, nivel, titulos, tituloDe, type CtxPerfil } from '../src/dados/regras/perfil';
import pwa from './dados/habitos-pwa.json';

type Bruto = Record<string, any>;
const D = pwa.d as unknown as Record<string, Bruto[]> & { stats: CtxPerfil['stats'] };
jest.useFakeTimers({ now: new Date('2027-03-15T12:00:00'), doNotFake: ['nextTick', 'setImmediate'] }); // a conta não pode depender do dia em que o teste roda
const ctx = {
  eu: pwa.eu,
  hoje: pwa.hoje,
  agora: new Date(pwa.agora),
  habitos: D.habitos as unknown as Habito[],
  entradas: D.entradas.map(e => ({ ...e, amount: Number(e.amount) })),
  conclusoes: D.conclusoes,
  idas: D.idas,
  membros: D.membros,
  tarefas: D.tarefas,
} as unknown as Ctx;

describe('o progresso de cada hábito, igual ao do PWA', () => {
  /* o humor saiu do app (DEC-M-200): o registro dele também, então fica fora da comparação */
  for (const x of pwa.prog.filter(x => x.kind !== 'mood')) {
    test(`${x.kind} ${x.id.slice(0, 8)}`, () => {
      const g = ctx.habitos.find(h => h.id === x.id)!;
      const P = progresso(g, ctx);
      /* a água passou a ser contada em copos (DEC-M-162): o resto segue igual ao do PWA */
      const esperado = x.kind === 'water' ? { val: '5', de: '8 copos hoje', falta: 'faltam 3 copos' } : { val: x.val, de: x.of, falta: x.left };
      expect({ val: P.val, de: P.de, falta: P.falta, pct: Math.round(P.pct * 1000) }).toEqual({ ...esperado, pct: Math.round(x.pct * 1000) });
    });
  }
});

describe('o Desempenho de cada hábito (média, melhor, no alvo e as barras), em cada período', () => {
  for (const [id, faixas] of Object.entries(pwa.perf as Record<string, Record<string, Bruto | null>>).filter(([id]) => ctx.habitos.find(h => h.id === id)?.kind !== 'mood')) {
    const g = ctx.habitos.find(h => h.id === id)!;
    test(`${g.kind} ${id.slice(0, 8)}`, () => {
      const o = perfDe(g, ctx)!;
      expect(o).toBeTruthy();
      expect(o.faixas || ['d', 'w', 'm']).toEqual(Object.keys(faixas));
      for (const [rg, x] of Object.entries(faixas)) {
        const R = desempenho(o, rg as 'd', ctx.hoje);
        if (!x) {
          expect(R).toBeNull();
          continue;
        }
        expect(R).toBeTruthy();
        expect({ rg, barras: R!.barras.map(b => Math.round(b.v * 100) / 100), alvo: R!.alvo, media: R!.numeros[0].v, melhor: R!.numeros[1].v, noAlvo: R!.numeros[2].v }).toEqual({
          rg,
          ...x,
        });
      }
    });
  }
});

const MUDARAM = ['Embalado', 'Imparável', 'Casa em dia', 'Time afinado', 'Ritmo firme', 'Casa nota 10'];

test('o perfil: nível, título, borda e os títulos liberados', () => {
  const c: CtxPerfil = {
    eu: pwa.eu,
    hoje: pwa.hoje,
    stats: D.stats,
    presente: null,
    membros: D.membros as CtxPerfil['membros'],
    conclusoes: D.conclusoes as CtxPerfil['conclusoes'],
    idas: D.idas,
    precos: [],
    usos: [],
    pagamentos: D.pagamentos as CtxPerfil['pagamentos'],
  };
  for (const p of pwa.perfil) {
    const L = nivel(c, p.uid);
    expect({
      n: L.n,
      pct: L.pct,
      titulo: tituloDe(c, p.uid),
      borda: bordaDe(c, p.uid),
      /* os 6 títulos de sequência e desafio mudaram de regra (DEC-M-160): ficam fora da comparação com o PWA */
      titulos: titulos(c, p.uid)
        .filter(t => t.on && !MUDARAM.includes(t.nome))
        .map(t => t.nome),
    }).toEqual({
      n: p.n,
      pct: p.pct,
      titulo: p.titulo,
      /* o anel de luz segue o nível (Gus 04/12/2026), não a borda do PWA */
      borda: p.n,
      titulos: p.titulos.filter((t: string) => !MUDARAM.includes(t)),
    });
  }
});
