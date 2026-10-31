/* Métricas do assunto (Gus, 31/10: o "Peso" da meta abria como um hábito de marcar, com "1 de 2 na semana"): a parte da meta nasce
   no tipo certo (peso, contar, estudo), o peso sem início nem alvo, e a Evolução do peso e do jejum */
import '../src/dados/regras/habitos';
import { progresso, type Ctx, type Habito } from '../src/dados/regras/habitos';
import { evolucaoJejum } from '../src/dados/regras/habitos/jejum';
import { evolucaoNumero, variacao } from '../src/dados/regras/habitos/numero';
import { montarHabito, PADRAO_FORM } from '../src/dados/regras/habitos/form';
import { destinoDa, formDaParte, MODELOS } from '../src/dados/regras/metas';

const ctx = (entradas: object[], hoje = '2026-10-29') => ({ eu: 'eu', hoje, agora: new Date(hoje + 'T09:00:00'), habitos: [], entradas, conclusoes: [], membros: [{ user_id: 'eu' }] }) as unknown as Ctx;
const e = (goal_id: string, on_day: string, amount: number, hora = '12') => ({ id: goal_id + on_day + hora, goal_id, user_id: 'eu', amount, note: null, on_day, created_at: `${on_day}T${hora}:00:00Z` });
const peso = (o: Partial<Habito> = {}) =>
  ({ id: 'p', kind: 'number', title: 'Peso', target: 75, start_value: null, unit: 'kg', created_by: 'eu', status: 'active', private: true, created_at: '2026-09-01T10:00:00Z', ...o }) as unknown as Habito;

/* o que criarParte (src/dados/metas.ts) monta para cada parte que vira hábito */
const criado = (liga: string, t: string, alvo: number | null = null, un = '') => {
  const kind = destinoDa(liga).kind!;
  return montarHabito({ kind, title: t, priv: true, why: '', ...PADRAO_FORM[kind], ...formDaParte(kind, { t, alvo, un }), ...(kind === 'quit' ? { title: t } : {}) } as never, null, true);
};

test('toda parte de modelo que vira hábito nasce no tipo dela, sem cair no hábito de marcar', () => {
  for (const m of MODELOS)
    for (const p of m.partes) {
      const d = destinoDa(p.liga);
      if (d.k !== 'habito') continue;
      const r = criado(p.liga, p.t);
      if ('erro' in r) throw new Error(`${m.titulo} › ${p.t}: ${r.erro.frase}`);
      expect([m.id, p.t, r.row.kind]).toEqual([m.id, p.t, d.kind]);
    }
});

test('o peso da meta leva o alvo e o kg; o início é o primeiro número anotado', () => {
  const r = criado('number', 'Peso', 75);
  if ('erro' in r) throw new Error(r.erro.frase);
  expect(r.row).toMatchObject({ kind: 'number', target: 75, start_value: null, unit: 'kg' });
  const sim = criado('number', 'Simulados');
  if ('erro' in sim) throw new Error(sim.erro.frase);
  expect(sim.row).toMatchObject({ target: null, unit: null });
  const est = criado('study', 'Horas de estudo');
  if ('erro' in est) throw new Error(est.erro.frase);
  expect((est.row.cfg as { subj: { n: string }[] }).subj.map(s => s.n)).toEqual(['Horas de estudo']);
});

test('o formulário de Peso e medidas continua pedindo o número de hoje e o alvo', () => {
  expect(montarHabito({ kind: 'number', title: 'Peso', unit: 'kg', target: '75' }, null, true)).toMatchObject({ erro: { campo: 'start' } });
  expect(montarHabito({ kind: 'number', title: 'Peso', unit: 'kg', start: '80' }, null, true)).toMatchObject({ erro: { campo: 'target' } });
  expect(montarHabito({ kind: 'count', title: 'Livros' }, null, true)).toMatchObject({ erro: { campo: 'target' } });
});

test('o progresso do peso sem início e sem alvo', () => {
  expect(progresso(peso(), ctx([]))).toMatchObject({ val: '—', falta: 'anote o primeiro número' });
  const c = ctx([e('p', '2026-10-01', 82), e('p', '2026-10-20', 80.5)]);
  expect(progresso(peso(), c)).toMatchObject({ cur: 80.5, val: '80,5 kg', de: '75 kg', falta: 'faltam 5,5 kg' });
  expect(progresso(peso({ target: null }), c)).toMatchObject({ val: '80,5 kg', de: '', pct: 0, falta: '−1,5 kg desde o início' });
});

test('a Evolução do peso: a semana, desde o início, o ritmo e quando chega', () => {
  /* qui 29/10: a semana começa antes do dia 26; 4 semanas atrás = 01/10 */
  const c = ctx([e('p', '2026-09-10', 84), e('p', '2026-10-01', 82), e('p', '2026-10-15', 81), e('p', '2026-10-22', 80.6), e('p', '2026-10-28', 80, '08'), e('p', '2026-10-28', 80.2, '20')]);
  const E = evolucaoNumero(peso(), c);
  expect(E.pontos.map(p => p.v)).toEqual([84, 82, 81, 80.6, 80.2]);
  expect(E).toMatchObject({ ini: 84, agora: 80.2, desdeInicio: -3.8, naSemana: -0.4, menor: 80.2, maior: 84 });
  expect(E.ritmo).toBeCloseTo(-0.5, 1);
  /* faltam 5,2 kg a 0,5 por semana: 11 semanas */
  expect(E.chega).toBe('2027-01-14');
  expect(variacao(-3.8, 'kg')).toBe('−3,8 kg');
  expect(variacao(0.5, 'kg')).toBe('+0,5 kg');
  /* subindo e o alvo é descer: sem previsão */
  expect(evolucaoNumero(peso({ target: 85 }), c).chega).toBeNull();
});

test('a Evolução do jejum: a semana e os últimos 30 dias', () => {
  const j = { id: 'j', kind: 'fast', title: 'Jejum', target: 5, created_by: 'eu', status: 'active', created_at: '2026-09-01T10:00:00Z', cfg: { h: 16, on: null } } as unknown as Habito;
  const E = evolucaoJejum(j, ctx([e('j', '2026-09-20', 20), e('j', '2026-10-10', 18), e('j', '2026-10-27', 15), e('j', '2026-10-28', 16.5)]));
  expect(E.semana).toEqual({ n: 2, media: 15.8 });
  expect(E.ult30).toEqual({ n: 3, media: 16.5, maior: 18, naJanela: 2 });
});
