import { ErroPlano, lerPlanoPessoal, LIMITE_PLANO_BYTES, valorDeMetrica } from '../src/dados/regras/planosPessoais';

function exemplo() {
  return {
    format: 'homya.personal-plan', version: 1,
    plan: {
      id: 'modelo-exemplo', name: 'Organização pessoal', description: '', durationDays: 20 as number | null,
      startDate: null as string | null, timezone: 'America/Sao_Paulo', recoveryMode: true,
      dayTypes: [{ id: 'dia-a', name: 'Dia A' }, { id: 'dia-b', name: 'Dia B' }],
      cycle: ['dia-a', 'dia-a', 'dia-b'], cycleAnchorDate: null as string | null,
      phases: [{ id: 'fase-a', name: 'Primeira fase', fromDay: 1, toDay: 10 }],
      activities: [{
        id: 'atividade-a', name: 'Anotar', dayTypeIds: ['dia-a'], time: '10:00' as string | null,
        durationMinutes: 5, fromDay: 1, toDay: null as number | null, instructions: 'Anotar uma ideia.',
        recordMode: 'done', metricId: 'metrica-a' as string | null, target: null,
        unit: null, optional: true, requiresClearance: false, reminder: false,
        references: [{ title: 'Exemplo', url: 'https://example.org/' }],
      }],
      metrics: [{
        id: 'metrica-a', name: 'Disposição', kind: 'rating', unit: 'pontos', min: 0, max: 10,
        direction: 'higher', frequency: 'weekly', lowLabel: 'Baixa', highLabel: 'Alta', target: 0,
      }],
      checkInFrequency: 'weekly',
    },
  };
}
const ler = (x: unknown) => lerPlanoPessoal(JSON.stringify(x));

describe('contrato v1 de planos pessoais', () => {
  it('preserva todos os campos e permite ida e volta sem perda', () => {
    const x = exemplo();
    expect(ler(x)).toEqual(x);
    expect(ler(ler(x))).toEqual(x);
  });
  it('aceita mudança de nomes, horários, instruções e duração sem trocar IDs', () => {
    const x = exemplo();
    const antes = ler(x);
    x.plan.name = 'Outro nome';
    x.plan.dayTypes[0].name = 'Outro dia';
    x.plan.activities[0].name = 'Outra atividade';
    x.plan.activities[0].time = null;
    x.plan.activities[0].instructions = 'Nova instrução';
    x.plan.durationDays = null;
    x.plan.metrics[0].name = 'Outro indicador';
    const depois = ler(x);
    expect(depois.plan.activities[0].id).toBe(antes.plan.activities[0].id);
    expect(depois.plan.metrics[0].id).toBe(antes.plan.metrics[0].id);
    expect(depois.plan.id).toBe(antes.plan.id);
    expect(depois).toEqual(x);
  });
  it('distingue zero de falta de registro', () => {
    const m = ler(exemplo()).plan.metrics[0];
    expect(valorDeMetrica(m, 0)).toBe(0);
    expect(valorDeMetrica(m, null)).toBeNull();
    expect(valorDeMetrica(m, 10)).toBe(10);
    for (const v of [undefined, -1, 11, NaN, Infinity, '0']) expect(() => valorDeMetrica(m, v)).toThrow(ErroPlano);
  });
  it('rejeita versão, formato, JSON e tamanho inválidos', () => {
    expect(() => ler({ ...exemplo(), version: 2 })).toThrow(ErroPlano);
    expect(() => ler({ ...exemplo(), format: 'outro' })).toThrow(ErroPlano);
    expect(() => lerPlanoPessoal('{')).toThrow(ErroPlano);
    expect(() => lerPlanoPessoal('á'.repeat(LIMITE_PLANO_BYTES / 2 + 1))).toThrow(/limite/);
  });
  it('rejeita campos extras, inclusive dados de conta ou chaves perigosas', () => {
    const x = exemplo();
    expect(() => ler({ ...x, household_id: 'exemplo' })).toThrow(/campo desconhecido/);
    expect(() => ler({ ...x, plan: { ...x.plan, user_id: 'exemplo' } })).toThrow(/campo desconhecido/);
    expect(() => lerPlanoPessoal(JSON.stringify(x).replace('"name":"Anotar"', '"name":"Anotar","__proto__":{}'))).toThrow(/campo desconhecido/);
  });
  it('rejeita IDs duplicados e vínculos sem destino', () => {
    const x = exemplo();
    x.plan.activities.push({ ...x.plan.activities[0] });
    expect(() => ler(x)).toThrow(/repetidos/);
    x.plan.activities.pop();
    x.plan.activities[0].metricId = 'inexistente';
    expect(() => ler(x)).toThrow(/indicador inexistente/);
    x.plan.activities[0].metricId = null;
    x.plan.activities[0].dayTypeIds = ['inexistente'];
    expect(() => ler(x)).toThrow(/tipo de dia inexistente/);
    x.plan.activities[0].dayTypeIds = [];
    x.plan.cycle = ['inexistente'];
    expect(() => ler(x)).toThrow(/ciclo sem tipo válido/);
  });
  it('valida datas civis e horários sem presumir início', () => {
    const x = exemplo();
    expect(ler(x).plan.startDate).toBeNull();
    expect(ler(x).plan.cycleAnchorDate).toBeNull();
    x.plan.startDate = '2027-02-29';
    expect(() => ler(x)).toThrow(/data inválida/);
    x.plan.startDate = '2028-02-29';
    expect(ler(x).plan.startDate).toBe('2028-02-29');
    x.plan.activities[0].time = '24:00';
    expect(() => ler(x)).toThrow(/horário inválido/);
  });
  it('rejeita fases e atividades fora do intervalo', () => {
    const x = exemplo();
    x.plan.phases[0].toDay = 21;
    expect(() => ler(x)).toThrow(/fase fora/);
    x.plan.phases[0].toDay = 10;
    x.plan.activities[0].fromDay = 21;
    expect(() => ler(x)).toThrow(/atividade fora/);
  });
  it('aceita somente referências HTTPS sem credenciais', () => {
    const x = exemplo();
    for (const url of ['javascript:alert(1)', 'http://example.org', 'https://user:pass@example.org', 'https://']) {
      x.plan.activities[0].references[0].url = url;
      expect(() => ler(x)).toThrow(/referência HTTPS inválida/);
    }
  });
  it('preserva condições e preferências sem ativar atividades ou lembretes', () => {
    const x = exemplo();
    x.plan.activities[0].requiresClearance = true;
    expect(ler(x).plan.activities[0]).toMatchObject({ requiresClearance: true, reminder: false, optional: true });
  });
});
