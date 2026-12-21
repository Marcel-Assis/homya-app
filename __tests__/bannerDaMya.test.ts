import { anotadasNoMes, EXEMPLO_DO_BANNER, perdaDoBanner } from '@/dados/regras/bannerDaMya';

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
    expect(perdaDoBanner(1)).toBe('Uma frase e está feito.');
    expect(perdaDoBanner(14)).toBe('Este mês você anotou 14 coisas à mão.');
  });
  it('toda aba tem a frase e o que a Mya faz', () => {
    for (const x of Object.values(EXEMPLO_DO_BANNER)) expect(x.frase && x.feito).toBeTruthy();
  });
});
