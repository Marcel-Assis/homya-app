/* As regras novas do redesenho da etapa 1 (Gus 10/12/2026, DEC-M-064): Hoje, Finanças, Casa, Seu espaço e as sugestões do chat. */
import { nomesJuntos, rotuloDasFeitas, separarDoDia } from '@/dados/regras/hojeSeda';
import { destaqueDoMes, dividasDoCartao, fraseDasPagas, paraOndeFoiDoMes, pilulaDoMes } from '@/dados/regras/dinheiroSeda';
import { fraseDoEstado, quandoDaTarefa } from '@/dados/regras/casaSeda';
import { detalheDaComida, detalheDoSono, paginaDepois, paginasDaFolha, toqueDoEspaco } from '@/dados/regras/pessoalSeda';
import { tipoDaSugestao } from '@/dados/regras/sugestoesIA';

describe('Hoje', () => {
  it('junta os nomes da linha recolhida e conta as feitas', () => {
    expect(nomesJuntos(['A', 'B'])).toBe('A, B');
    expect(nomesJuntos(['A', 'B', 'C', 'D', 'E'])).toBe('A, B, C e mais 2');
    expect(rotuloDasFeitas(1)).toBe('1 feita');
    expect(rotuloDasFeitas(3)).toBe('3 feitas');
  });
  it('separa o feito do resto', () => {
    const r = separarDoDia([{ tipo: 'feito', estado: 'ok' }, { tipo: 'tarefa', estado: 'ok' }] as never[]);
    expect(r.feitos).toHaveLength(1);
    expect(r.atencao.length + r.agenda.length).toBe(1);
  });
});

describe('Finanças', () => {
  it('Falta pagar fica sempre em destaque no mês aberto; no mês que passou, com tudo pago, mostra o que sobrou', () => {
    expect(destaqueDoMes({ mes: 'dezembro', passou: false, falta: 300, abertas: 2, sobra: 900, renda: 5000 })).toMatchObject({ rotulo: 'Falta pagar em dezembro', v: 300, sobra: false });
    // tudo pago no mês aberto: segue "Falta pagar" (R$ 0,00) no destaque; "Vai sobrar" fica na segunda linha (Gus, 10/12/2026)
    expect(destaqueDoMes({ mes: 'dezembro', passou: false, falta: 0, abertas: 0, sobra: 900, renda: 5000 })).toMatchObject({ rotulo: 'Falta pagar em dezembro', v: 0, sobra: false });
    expect(destaqueDoMes({ mes: 'dezembro', passou: false, falta: 0, abertas: 0, sobra: -50, renda: 5000 })).toMatchObject({ rotulo: 'Falta pagar em dezembro', negativo: false });
    expect(destaqueDoMes({ mes: 'novembro', passou: true, falta: 0, abertas: 0, sobra: 900, renda: 5000 })).toMatchObject({ rotulo: 'Sobrou em novembro', v: 900, sobra: true });
  });
  it('a pílula e a frase das pagas', () => {
    expect(pilulaDoMes({ abertas: 3, atrasadas: 0, ultimoVencimento: 27, passou: false, total: 10 })).toEqual({ tom: 'alerta', texto: '3 contas · até dia 27' });
    expect(pilulaDoMes({ abertas: 0, atrasadas: 0, ultimoVencimento: null, passou: false, total: 4 })).toEqual({ tom: 'ok', texto: 'tudo pago' });
    expect(pilulaDoMes({ abertas: 0, atrasadas: 0, ultimoVencimento: null, passou: false, total: 0 })).toBeNull();
    expect(fraseDasPagas(9, 10)).toBe('90% das contas do mês já pagas');
    expect(fraseDasPagas(4, 4)).toBe('Todas as contas do mês pagas');
  });
  it('o cartão mostra até 3 dívidas, a mais perto de acabar primeiro', () => {
    const d = (id: string, pct: number, resta: number) => ({ id, titulo: id, resta, alvo: 1000, pct, parcelas: 0, pagas: 0 });
    const r = dividasDoCartao([d('a', 0.2, 800), d('b', 0.9, 100), d('c', 0.5, 500), d('d', 0.1, 900), d('quitada', 1, 0)]);
    expect(r.lista.map(x => x.id)).toEqual(['b', 'c', 'a']);
    expect(r.mais).toBe(1);
    expect(r.total).toBe(2300);
  });
  it('Para onde foi: as maiores áreas com a barra relativa à maior', () => {
    const r = paraOndeFoiDoMes({ mercado: 600, luz: 200, lazer: 0 }, [], t => t);
    expect(r.linhas.map(x => [x.tipo, x.parte])).toEqual([
      ['mercado', 1],
      ['luz', 200 / 600],
    ]);
    expect(r.frase).toBeTruthy();
    expect(paraOndeFoiDoMes({}, [], t => t).linhas).toEqual([]);
  });
});

describe('Casa', () => {
  it('quando da tarefa', () => {
    expect(quandoDaTarefa('2026-12-10', '2026-12-10')).toBe('Hoje');
    expect(quandoDaTarefa('2026-12-09', '2026-12-10')).toBe('Ontem');
    expect(quandoDaTarefa('2026-12-11', '2026-12-10')).toBe('Amanhã');
    expect(quandoDaTarefa('2026-12-01', '2026-12-10')).toBe('01/12');
  });
  it('a frase do estado da casa', () => {
    expect(fraseDoEstado([{ title: 'Lavar o box', due_date: '2026-12-09' }], '2026-12-10', null)).toBe('Lavar o box venceu ontem. O resto está em dia.');
    expect(fraseDoEstado([], '2026-12-10', 1)).toBe('Tudo feito nesta semana.');
    expect(fraseDoEstado([{ title: 'a', due_date: '2026-12-01' }, { title: 'b', due_date: '2026-12-02' }], '2026-12-10', null)).toMatch(/^2 tarefas venceram/);
  });
});

describe('Seu espaço', () => {
  it('o toque da direita de cada tipo', () => {
    expect(toqueDoEspaco('water')).toBe('copo');
    expect(toqueDoEspaco('diet')).toBe('comida');
    expect(toqueDoEspaco('diet', false)).toBe('pagina');
    expect(toqueDoEspaco('read')).toBe('leitura');
    expect(toqueDoEspaco('habit')).toBe('marcar');
    expect(toqueDoEspaco('gym')).toBe('pagina');
    expect(toqueDoEspaco('sleep')).toBe('pagina');
  });
  it('as linhas do sono e da comida', () => {
    expect(detalheDoSono(6.9, 8)).toBe('Ontem: 6h54 · alvo 8h');
    expect(detalheDoSono(null, 8)).toBe('Sem registro de ontem · alvo 8h');
    expect(detalheDaComida(1240, 1900, { feitas: 1, total: 4 })).toBe('restam 660 kcal');
    expect(detalheDaComida(0, null, { feitas: 1, total: 4 })).toBe('1 de 4 refeições');
  });
  it('a folha da leitura', () => {
    expect(paginasDaFolha({ at: 112, n: 300 })).toEqual({ atalhos: [5, 10, 20], terminar: 188 });
    expect(paginasDaFolha({ at: 290, n: 300 })).toEqual({ atalhos: [5, 10], terminar: 10 });
    expect(paginasDaFolha(null)).toEqual({ atalhos: [5, 10, 20], terminar: null });
    expect(paginaDepois({ at: 112, n: 300 }, 10)).toBe(122);
    expect(paginaDepois({ at: 295, n: 300 }, 10)).toBe(300);
  });
});

describe('Chat', () => {
  it('diz o que a resposta traz', () => {
    expect(tipoDaSugestao('Monta uma rotina de limpeza pra gente')).toBe('Proposta que você ajusta');
    expect(tipoDaSugestao('Onde a lista sai mais barata?')).toBe('Comparativo');
    expect(tipoDaSugestao('Quanto gastamos no mercado?')).toBe('Gráfico com explicação');
    expect(tipoDaSugestao('Conta de luz todo dia 10, dividida por dois')).toBe('Formulário pronto');
    expect(tipoDaSugestao('O que falta hoje?')).toBeNull();
  });
});

describe('Divisão da semana', () => {
  const { divisaoDaSemana } = require('@/dados/regras/casaSeda');
  it('conta por tarefas quando alguma feita não tem tempo', () => {
    const f = (u: string, title: string, minutes: number | null) => ({ user_id: u, title, minutes, private: false, completed_at: '2026-12-09T12:00:00Z' });
    const ctx = { hoje: '2026-12-10', membros: [{ user_id: 'a' }, { user_id: 'b' }], conclusoes: [f('a', 'Lavar o box', 30), ...['x', 'y', 'z'].map(t => f('b', t, null))] };
    const r = divisaoDaSemana(ctx as never);
    expect(r?.por).toBe('tarefas');
    expect(r?.linhas.find((l: { u: string }) => l.u === 'b')?.parte).toBe(0.75);
  });
});

describe('o humor saiu do app (DEC-M-200)', () => {
  const { semOQueSaiu, vaiEmHabitos } = require('@/dados/regras/habitos/base');
  it('a cópia guardada no aparelho perde o humor e os registros dele', () => {
    const d = { habitos: [{ id: 'h', kind: 'mood' }, { id: 'a', kind: 'water' }], entradas: [{ goal_id: 'h' }, { goal_id: 'a' }], outra: 1 };
    expect(semOQueSaiu(d)).toEqual({ habitos: [{ id: 'a', kind: 'water' }], entradas: [{ goal_id: 'a' }], outra: 1 });
    expect(vaiEmHabitos({ kind: 'mood' })).toBe(false);
  });
});
