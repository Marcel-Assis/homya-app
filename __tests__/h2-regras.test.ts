/* Homya 2 › Hoje e Planejar: as regras puras (src/dados/regras/h2.ts) do tempo livre, do Insight do dia, das vistas Agenda e
   Prioridades e dos próximos dias. */
import { duracao, enderecoDaIa, FIM_PADRAO, insightDoDia, proximosDias, tempoLivre, vistasDoDia } from '../src/dados/regras/h2';
import type { ItemHoje, Resumo, Tarefa } from '../src/dados/regras/hoje';
import type { NaLinha } from '../src/dados/regras/rotina';

const item = (id: string, o: Partial<ItemHoje> = {}) => ({ tipo: 'tarefa', id, titulo: id, detalhe: [], estado: 'normal', hora: null, t: {} as Tarefa, ...o }) as ItemHoje;
const resumo = (o: Partial<Resumo> = {}): Resumo => ({ feitas: 0, total: 0, venceu: 0, proxima: null, primeira: null, ...o });

describe('duracao', () => {
  test('horas e minutos', () => {
    expect(duracao(165)).toBe('2h 45m');
    expect(duracao(40)).toBe('40m');
    expect(duracao(180)).toBe('3h');
    expect(duracao(-5)).toBe('0m');
  });
});

describe('tempoLivre', () => {
  test('sem Rotina: até 23h, menos a previsão das tarefas', () => {
    expect(tempoLivre(20 * 60, null, 30)).toEqual({ min: 150, ate: FIM_PADRAO, rotina: false });
  });
  test('com Rotina: até a hora de dormir, sem o turno que ainda falta', () => {
    const linha = [
      { id: 'a', t: 'Acordar', papel: 'acordar', s: 360, e: 390 },
      { id: 't', t: 'Trabalho', papel: 'turno', dur: 480, s: 540, e: 1020 },
      { id: 'd', t: 'Dormir', papel: 'dormir', s: 1380, e: 1410 },
    ] as NaLinha[];
    // às 16h: falta 1h de turno; até 23h são 7h, livre 6h
    expect(tempoLivre(960, linha, null)).toEqual({ min: 360, ate: 1380, rotina: true });
  });
  test('depois da hora de dormir, nada livre', () => {
    expect(tempoLivre(23 * 60 + 30, null, null).min).toBe(0);
  });
});

describe('insightDoDia', () => {
  const livre = { min: 165, ate: FIM_PADRAO };
  test('o que venceu vem antes de tudo', () => {
    expect(insightDoDia(resumo({ total: 3, venceu: 2, proxima: item('x', { hora: '15:00' }) }), livre).texto).toMatch(/^2 coisas ficaram para trás/);
  });
  test('o próximo com hora e o tempo livre', () => {
    expect(insightDoDia(resumo({ total: 2, proxima: item('Dentista', { hora: '15:30' }) }), livre).texto).toBe('Próximo: Dentista, às 15:30. Você ainda tem 2h 45m livres até as 23:00.');
  });
  test('sem hora, por onde começar; tudo feito; dia livre', () => {
    expect(insightDoDia(resumo({ total: 2, primeira: item('Regar') }), { min: 10, ate: FIM_PADRAO }).texto).toBe('Comece por Regar.');
    expect(insightDoDia(resumo({ total: 2, feitas: 2 }), { min: 0, ate: FIM_PADRAO }).texto).toBe('Tudo feito por hoje. O resto do dia é seu.');
    expect(insightDoDia(resumo(), livre).texto).toMatch(/^Seu dia está livre\./);
  });
});

describe('vistasDoDia', () => {
  test('Agenda: o de dia inteiro no alto e o que tem hora, em ordem, com o feito no horário; Prioridades: venceu primeiro, sem compromisso', () => {
    const itens = [item('b', { hora: '14:00' }), item('a', { estado: 'atrasado' }), item('c'), item('d', { tipo: 'compromisso', hora: '09:00' } as Partial<ItemHoje>), item('niver', { tipo: 'compromisso' } as Partial<ItemHoje>)];
    const feitos = [item('f', { tipo: 'feito', hora: '08:00' } as Partial<ItemHoje>), item('g', { tipo: 'feito' } as Partial<ItemHoje>)];
    const { agenda, prioridades } = vistasDoDia(itens, feitos);
    expect(agenda.map(i => i.id)).toEqual(['niver', 'f', 'd', 'b']); // o de dia inteiro no alto, nunca some
    expect(prioridades.map(i => i.id)).toEqual(['a', 'c', 'g']);
  });
});

describe('proximosDias', () => {
  test('a partir de amanhã, com as suas tarefas e os compromissos com hora', () => {
    const t = (id: string, due_date: string, o = {}) => ({ id, title: id, due_date, status: 'open', assigned_to: null, ...o }) as unknown as Tarefa;
    const ds = proximosDias(
      [t('hoje', '2026-12-03'), t('amanha', '2026-12-04'), t('feita', '2026-12-04', { status: 'done' })],
      [{ id: 'e', title: 'Dentista', on_day: '2026-12-05', at_time: '15:30:00', end_day: null, private: false, created_by: 'x', yearly: false }] as never,
      'eu',
      [],
      '2026-12-03',
      3,
    );
    expect(ds.map(d => d.dia)).toEqual(['2026-12-04', '2026-12-05', '2026-12-06']);
    expect(ds[0].tarefas).toEqual(['amanha']);
    expect(ds[1].compromissos).toEqual([{ titulo: 'Dentista', hora: '15:30' }]);
  });
});

describe('enderecoDaIa', () => {
  test('abre a conversa na IA pelo nome do login; nome desconhecido não vira link', () => {
    expect(enderecoDaIa('Claude')).toBe('https://claude.ai/new');
    expect(enderecoDaIa('ChatGPT')).toBe('https://chatgpt.com/');
    expect(enderecoDaIa('Google Gemini')).toBe('https://gemini.google.com/app');
    expect(enderecoDaIa('Teste do conector (apagar)')).toBeNull();
  });
});
