/* As escolhas de um toque das janelas de criar (redesenho etapa 2) */
import { diasDeVencer, diasPerto, horasRapidas } from '@/dados/regras/pilulasRapidas';

describe('diasPerto', () => {
  it('quarta: hoje, amanhã e o sábado', () => {
    expect(diasPerto('2026-12-09')).toEqual([
      { dia: '2026-12-09', titulo: 'Hoje' },
      { dia: '2026-12-10', titulo: 'Amanhã' },
      { dia: '2026-12-12', titulo: 'Sáb, 12' },
    ]);
  });
  it('sexta: amanhã já é sábado, não repete', () => {
    expect(diasPerto('2026-12-11').map(d => d.titulo)).toEqual(['Hoje', 'Amanhã']);
  });
  it('sábado: o próximo sábado', () => {
    expect(diasPerto('2026-12-12')[2]).toEqual({ dia: '2026-12-19', titulo: 'Sáb, 19' });
  });
});

it('horasRapidas põe a hora escolhida', () => {
  expect(horasRapidas('').length).toBe(4);
  expect(horasRapidas('14:00').length).toBe(4);
  expect(horasRapidas('21:00').at(-1)).toEqual(['21:00', '21h']);
  expect(horasRapidas('07:30').at(-1)).toEqual(['07:30', '7h30']);
});

it('diasDeVencer', () => {
  expect(diasDeVencer(10)).toEqual([5, 10, 15, 20, 25]);
  expect(diasDeVencer(12)).toEqual([5, 10, 12, 15, 20, 25]);
  expect(diasDeVencer(null)).toEqual([5, 10, 15, 20, 25]);
});
