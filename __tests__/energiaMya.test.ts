/* A energia da Mya (Gus 13/12/2026, DEC-M-172 a 174): src/dados/regras/energiaMya.ts e o humor na pose (ui/mya/pose.ts) */
import {
  diaCheio, energiaDeHoje, feitasForaDoDia, fraseDaEnergia, humorAgora, humorDoDia, metaDoDia, ontemDaMya, premioNovo, premioTrancado,
  proximoPremio, rotuloDaEnergia, semanaDaMya, type DiaMya, partesDaEnergia, REGUA_DA_MYA,
} from '../src/dados/regras/energiaMya';
import { comHumor, pose } from '../src/components/ui/mya/pose';

describe('meta do dia', () => {
  it('é o que está marcado para hoje, de 1 a 5', () => {
    expect(metaDoDia(0)).toBe(1);
    expect(metaDoDia(2)).toBe(2);
    expect(metaDoDia(5)).toBe(5);
    expect(metaDoDia(12)).toBe(5);
  });
});

describe('a cara pela parte da meta', () => {
  it('sonolenta, acordou, animada e radiante', () => {
    expect(humorDoDia(0, 5)).toBe('sonolenta');
    expect(humorDoDia(1, 5)).toBe('acordou');
    expect(humorDoDia(2, 5)).toBe('acordou');
    expect(humorDoDia(3, 5)).toBe('animada');
    expect(humorDoDia(4, 5)).toBe('animada');
    expect(humorDoDia(5, 5)).toBe('radiante');
    expect(humorDoDia(9, 5)).toBe('radiante');
  });
  it('com meta 1, uma coisa já enche', () => {
    expect(humorDoDia(1, 1)).toBe('radiante');
  });
  it('das 23h às 5h ela dorme', () => {
    expect(humorAgora(5, 5, 23)).toBe('dormindo');
    expect(humorAgora(0, 3, 2)).toBe('dormindo');
    expect(humorAgora(0, 3, 5)).toBe('sonolenta');
  });
});

describe('energia de hoje', () => {
  it('soma o Seu dia e o que foi feito fora dele', () => {
    const e = energiaDeHoje(2, 12, 1);
    expect(e).toEqual({ feitas: 3, meta: 5, humor: 'animada', falta: 2 });
    expect(rotuloDaEnergia(e)).toBe('3 de 5');
  });
  it('dia sem nada marcado: 1 coisa feita fora já enche', () => {
    expect(energiaDeHoje(0, 0, 1).humor).toBe('radiante');
  });
  it('a barra não passa da meta', () => {
    expect(rotuloDaEnergia({ feitas: 8, meta: 5 })).toBe('5 de 5');
  });
  it('as frases nunca dão bronca', () => {
    expect(fraseDaEnergia({ feitas: 0, meta: 3 }, 'sonolenta')).toBe('Faça 3 coisas da sua lista para ela acordar de vez.');
    expect(fraseDaEnergia({ feitas: 2, meta: 3 }, 'animada')).toBe('Falta 1 coisa para ela ficar radiante.');
    expect(fraseDaEnergia({ feitas: 3, meta: 3 }, 'dormindo')).toBe('Ela foi dormir feliz. Amanhã começa de novo.');
  });
});

describe('o que conta fora do Seu dia', () => {
  const base = { eu: 'u1', hoje: '2026-12-13', pagasDoDia: 0 };
  it('um por hábito anotado (a dieta e os projetos já contam no dia), compras e contas pagas antes de vencer', () => {
    expect(
      feitasForaDoDia({
        ...base,
        habitos: [{ id: 'agua', kind: 'water' }, { id: 'dieta', kind: 'diet' }, { id: 'proj', kind: 'steps' }],
        entradas: [
          { goal_id: 'agua', user_id: 'u1', on_day: '2026-12-13' },
          { goal_id: 'agua', user_id: 'u1', on_day: '2026-12-13' },
          { goal_id: 'dieta', user_id: 'u1', on_day: '2026-12-13' },
          { goal_id: 'proj', user_id: 'u1', on_day: '2026-12-13' },
          { goal_id: 'agua', user_id: 'u2', on_day: '2026-12-13' },
          { goal_id: 'agua', user_id: 'u1', on_day: '2026-12-12' },
        ],
        idas: [{ created_by: 'u1', purchased_on: '2026-12-13' }, { created_by: 'u2', purchased_on: '2026-12-13' }],
        pagamentos: [{ paid: true, paid_by: 'u1', paid_on: '2026-12-13' }, { paid: true, paid_by: 'u1', paid_on: '2026-12-13' }],
        pagasDoDia: 1,
      }),
    ).toBe(3);
  });
  it('o que outra pessoa da casa fez não conta para a sua Mya', () => {
    expect(feitasForaDoDia({ ...base, habitos: [], entradas: [{ goal_id: 'x', user_id: 'u2', on_day: '2026-12-13' }], idas: [], pagamentos: [] })).toBe(0);
  });
});

describe('os dias guardados', () => {
  const dias: DiaMya[] = [['2026-12-08', 1, 3], ['2026-12-10', 3, 3], ['2026-12-12', 4, 4]];
  it('como ela terminou ontem', () => {
    expect(ontemDaMya(dias, '2026-12-13')).toMatchObject({ humor: 'radiante', frase: 'Ontem a Mya foi dormir radiante' });
    expect(ontemDaMya(dias, '2026-12-12')).toBeNull();
  });
  it('a semana de segunda até hoje, com hoje ao vivo', () => {
    const s = semanaDaMya(dias, '2026-12-13', { feitas: 1, meta: 2 }, '2026-12-07');
    expect(s.map(d => d.humor)).toEqual([null, 'acordou', null, 'radiante', null, 'radiante', 'acordou']);
  });
  it('dia cheio', () => {
    expect(diaCheio(3, 3)).toBe(true);
    expect(diaCheio(2, 3)).toBe(false);
  });
});

describe('os prêmios', () => {
  it('a cada 5 dias cheios, seguidos ou não', () => {
    expect(proximoPremio(0)?.dias).toBe(5);
    expect(proximoPremio(7)?.nome).toBe('Gota');
    expect(proximoPremio(99)).toBeNull();
  });
  it('a parte de prêmio fica trancada até ganhar, mas a que já está em uso continua', () => {
    expect(premioTrancado('enfeite', 'coroa', 4, false)).toBe(true);
    expect(premioTrancado('enfeite', 'coroa', 15, false)).toBe(false);
    expect(premioTrancado('enfeite', 'coroa', 0, true)).toBe(false);
    expect(premioTrancado('enfeite', 'laco', 0, false)).toBe(false);
  });
  it('o prêmio novo aparece uma vez', () => {
    expect(premioNovo(5, 0)?.id).toBe('folha');
    expect(premioNovo(6, 5)).toBeNull();
    expect(premioNovo(10, 5)?.id).toBe('gota');
  });
});

describe('o humor na pose', () => {
  const p = pose('esperando', 1);
  it('sonolenta fecha os olhos pela metade; radiante sorri com os olhos', () => {
    expect(comHumor(p, 'sonolenta', 'esperando').olhoA).toBeLessThan(p.olhoA * 0.5);
    expect(comHumor(p, 'radiante', 'esperando').feliz).toBe(1);
  });
  it('acordou é como ela sempre foi, e falando ela fala como sempre', () => {
    expect(comHumor(p, 'acordou', 'esperando')).toBe(p);
    const r = pose('respondendo', 1);
    expect(comHumor(r, 'sonolenta', 'respondendo')).toBe(r);
  });
});

describe('o que este aparelho contou e o banco ainda não sabe', () => {
  const { diasJuntos, cheiosComHoje } = require('../src/dados/regras/energiaMya');
  it('o dia cheio feito sem internet não some da semana nem dos prêmios', () => {
    const s = { dias: [['2026-12-11', 1, 3]], locais: [['2026-12-11', 3, 3], ['2026-12-12', 2, 2]], cheios: 4 };
    expect(diasJuntos(s)).toEqual([['2026-12-11', 3, 3], ['2026-12-12', 2, 2]]);
    expect(cheiosComHoje(s)).toBe(6);
  });
  it('o dia que o banco já contou cheio não conta duas vezes', () => {
    expect(cheiosComHoje({ dias: [['2026-12-12', 3, 3]], locais: [['2026-12-12', 3, 3]], cheios: 5 })).toBe(5);
  });
  it('se outro aparelho contou mais, fica o do banco', () => {
    expect(diasJuntos({ dias: [['2026-12-12', 4, 5]], locais: [['2026-12-12', 2, 5]] })).toEqual([['2026-12-12', 4, 5]]);
  });
});

describe('o estado da Mya explicado (Gus 21/12/2026, print 3-energia)', () => {
  it('separa de onde veio a energia: do dia, hábitos pelo nome, compras e contas pagas antes', () => {
    const p = partesDaEnergia({
      eu: 'eu', hoje: '2026-12-21', feitasNoDia: 2, pagasDoDia: 1,
      habitos: [{ id: 'a', kind: 'water', title: 'Beber água' }, { id: 'd', kind: 'diet', title: 'Dieta' }],
      entradas: [{ goal_id: 'a', user_id: 'eu', on_day: '2026-12-21' }, { goal_id: 'a', user_id: 'eu', on_day: '2026-12-21' }, { goal_id: 'd', user_id: 'eu', on_day: '2026-12-21' }],
      idas: [{ created_by: 'eu', purchased_on: '2026-12-21' }],
      pagamentos: [{ paid: true, paid_by: 'eu', paid_on: '2026-12-21' }, { paid: true, paid_by: 'eu', paid_on: '2026-12-21' }],
    });
    expect(p).toEqual({ doDia: 2, habitos: ['Beber água'], compras: 1, contas: 1 });
  });
  it('a régua tem os cinco estados na ordem, e o dormir diz o horário', () => {
    expect(REGUA_DA_MYA.map(r => r.humor)).toEqual(['sonolenta', 'acordou', 'animada', 'radiante', 'dormindo']);
    expect(REGUA_DA_MYA[4].quando).toContain('23h às 5h');
  });
});
