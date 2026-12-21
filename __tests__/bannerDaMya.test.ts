import { anotadasNoMes, detalheDoBanner } from '@/dados/regras/bannerDaMya';

describe('banner da Mya no Grátis', () => {
  const d = {
    gastos: [{ user_id: 'eu', day: '2026-12-03' }, { user_id: 'eu', day: '2026-11-30' }, { user_id: 'ana', day: '2026-12-04' }],
    tarefas: [{ created_by: 'eu', created_at: '2026-12-10T10:00:00Z' }, { created_by: null, created_at: '2026-12-10T10:00:00Z' }],
    compras: [{ added_by: 'eu', created_at: '2026-12-11T10:00:00Z' }, { added_by: 'eu', created_at: undefined }],
  };
  it('conta só o que a pessoa anotou no mês', () => {
    expect(anotadasNoMes(d, 'eu', '2026-12-01')).toBe(3);
    expect(anotadasNoMes(d, 'ana', '2026-12-01')).toBe(1);
  });
  it('mostra a perda só com 2 ou mais', () => {
    expect(detalheDoBanner('financas', 1)).toBe('“paguei a luz 180” marca a Luz como paga.');
    expect(detalheDoBanner('financas', 14)).toContain('Este mês você anotou 14 coisas à mão.');
  });
});
