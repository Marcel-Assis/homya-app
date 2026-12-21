/* A barra de sete dias do Hoje (Gus 21/12/2026, print 1-hoje): hoje no meio, ontem à esquerda, semanas para o lado, só para ver. */
import { feitasNoDia, fraseDoDiaPassado, mesDaBarra, paginaDoDia, rotuloDaBarra, semanaDaBarra, tituloDoDia } from '../src/dados/regras/barraDeDias';

const HOJE = '2026-12-21';

describe('barra de dias do Hoje', () => {
  it('abre com hoje no meio e ontem logo à esquerda; desliza de 7 em 7', () => {
    const s = semanaDaBarra(HOJE, 0);
    expect(s).toEqual(['2026-12-18', '2026-12-19', '2026-12-20', '2026-12-21', '2026-12-22', '2026-12-23', '2026-12-24']);
    expect(semanaDaBarra(HOJE, -1)[3]).toBe('2026-12-14');
    expect(semanaDaBarra(HOJE, 1)[6]).toBe('2026-12-31');
  });
  it('acha a página do dia (o "Voltar a hoje" e o dia escolhido de outra semana)', () => {
    expect(paginaDoDia(HOJE, HOJE)).toBe(0);
    expect(paginaDoDia(HOJE, '2026-12-18')).toBe(0);
    expect(paginaDoDia(HOJE, '2026-12-24')).toBe(0);
    expect(paginaDoDia(HOJE, '2026-12-17')).toBe(-1);
    expect(paginaDoDia(HOJE, '2026-12-25')).toBe(1);
  });
  it('nomes: o dia curto, o mês (os dois na virada) e o título do dia', () => {
    expect(rotuloDaBarra('2026-12-18')).toEqual({ semana: 'sex', numero: '18' });
    expect(mesDaBarra(semanaDaBarra(HOJE, 0))).toBe('Dezembro');
    expect(mesDaBarra(semanaDaBarra('2026-12-31', 0))).toBe('Dezembro e janeiro');
    expect(tituloDoDia('2026-12-20', HOJE)).toBe('Ontem');
    expect(tituloDoDia('2026-12-22', HOJE)).toBe('Amanhã');
    expect(tituloDoDia('2026-12-23', HOJE)).toBe('Quarta, 23/12');
  });
  it('num dia que passou: o que você fez, sem repetir a mesma tarefa, e a frase', () => {
    const cs = [
      { id: '1', task_id: 'a', title: 'Lixo', user_id: 'eu', completed_at: '2026-12-20T11:00:00' },
      { id: '2', task_id: 'a', title: 'Lixo', user_id: 'eu', completed_at: '2026-12-20T12:00:00' },
      { id: '3', task_id: 'b', title: 'Louça', user_id: 'ana', completed_at: '2026-12-20T12:00:00' },
      { id: '4', task_id: 'c', title: 'Plantas', user_id: 'eu', completed_at: '2026-12-19T12:00:00' },
    ];
    expect(feitasNoDia(cs, '2026-12-20', 'eu').map(c => c.id)).toEqual(['1']);
    expect(fraseDoDiaPassado(5, 1)).toBe('Você fez 5 de 6. Só para ver: nada muda aqui.');
    expect(fraseDoDiaPassado(0, 0)).toBe('Nada marcado neste dia. Só para ver: nada muda aqui.');
  });
});
