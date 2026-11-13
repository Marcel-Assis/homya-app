/* Rotina (Gus, 12/11): escala 12x36, tipos de dia, a linha do dia, a noite e os imprevistos. Hoje é quinta, 13/11/2026, dia de
   trabalho do Gus. */
import {
  marcasDaFaixa,
  montarRotina,
  HORARIOS_PADRAO,
  TODO_DIA,
  alternaOsDias,
  agoraEDepois,
  atrasar,
  diasDaEscala,
  ESCALAS,
  horaCurta,
  idDoTipo,
  limparPassado,
  linhaDoDia,
  LIVRE,
  momentoDe,
  momentosDe,
  mudarODia,
  mudouNoDia,
  noiteDe,
  novaEscala,
  rotinaPronta,
  tamanho,
  tipoDaEscala,
  tipoDoDia,
  tiposAntigos,
  tiposAtivos,
  trocarDias,
  type CfgRotina,
} from '../src/dados/regras/rotina';

const H = '2026-11-13';
const r = rotinaPronta(ESCALAS[0], H);
const [T, F] = r.tipos;
const m = (h: number, min = 0) => h * 60 + min;

describe('a escala', () => {
  it('12x36 alterna trabalho e folga a partir do dia de trabalho, para frente e para trás', () => {
    expect(tipoDaEscala(r, H)).toBe(T.id);
    expect(tipoDaEscala(r, '2026-11-14')).toBe(F.id);
    expect(tipoDaEscala(r, '2026-11-15')).toBe(T.id);
    expect(tipoDaEscala(r, '2026-11-12')).toBeNull(); // antes da escala, nada
  });
  it('5x2 segue a semana', () => {
    const s = rotinaPronta(ESCALAS.find(e => e.id === '5x2')!, '2026-11-09');
    expect(tipoDoDia(s, '2026-11-14')!.nome).toBe('Folga'); // sábado
    expect(tipoDoDia(s, '2026-11-13')!.nome).toBe('Trabalho');
  });
  it('as fichas dos próximos dias', () => {
    expect(diasDaEscala(r, H, 4).map(d => d.tipo!.nome)).toEqual(['Trabalho', 'Folga', 'Trabalho', 'Folga']);
  });
});

describe('a linha do dia', () => {
  const linha = linhaDoDia(T);
  it('do acordar ao dormir, com o Antes de dormir 45 min antes', () => {
    expect(linha.map(b => [b.papel, horaCurta(b.s)])).toEqual([
      ['acordar', '6h'],
      ['turno', '7h'],
      ['antes', '21h45'],
      ['dormir', '22h30'],
    ]);
    expect(linha[1].e).toBe(m(19));
  });
  it('dormir à meia-noite fica no fim do dia', () => {
    expect(linhaDoDia(F).at(-1)!.s).toBe(m(24));
  });
  it('agora e depois', () => {
    const x = agoraEDepois(linha, m(6, 30));
    expect(x.agora).toBeNull(); // entre acordar (só marca o começo) e o turno
    expect(x.depois!.papel).toBe('turno');
    expect(agoraEDepois(linha, m(12)).agora!.papel).toBe('turno');
  });
  it('atrasei 30 min: anda o que começa depois do aviso, menos o dormir', () => {
    const l = linhaDoDia(T, { min: 30, de: '06:30' });
    expect(l.find(b => b.papel === 'turno')!.s).toBe(m(7, 30));
    expect(l.find(b => b.papel === 'acordar')!.s).toBe(m(6));
    expect(l.find(b => b.papel === 'dormir')!.s).toBe(m(22, 30));
  });
  it('momentos com turno e sem turno', () => {
    const ms = momentosDe(T);
    expect(ms.map(x => x.id)).toEqual(['antes', 'turno', 'depois']);
    expect(ms[1].nome).toBe('Trabalho · 7h às 19h');
    expect(momentoDe(ms, m(18, 30), 0)).toBe('turno');
    expect(momentoDe(momentosDe(F), null, m(15))).toBe('tarde');
  });
});

describe('a noite', () => {
  it('hora de dormir pelo acordar de amanhã (folga: 8h)', () => {
    const n = noiteDe(r, H, m(21, 50))!;
    expect(n.noite).toBe(true);
    expect(n.falta).toBe(40);
    expect(n.amanha!.nome).toBe('Folga');
    expect(n.sono).toBe(m(9, 30));
    expect(noiteDe(r, H, m(15))!.noite).toBe(false);
  });
  it('dia livre não tem noite', () => {
    expect(noiteDe(mudarODia(r, H, LIVRE), H, m(22))).toBeNull();
  });
});

describe('imprevistos', () => {
  it('mudar só hoje e voltar', () => {
    const c = mudarODia(r, H, F.id);
    expect(idDoTipo(c, H)).toBe(F.id);
    expect(mudouNoDia(c, H)).toBe(true);
    expect(idDoTipo(c, '2026-11-15')).toBe(T.id); // a escala segue igual
    expect(mudarODia(c, H, T.id).trocas).toEqual({});
  });
  it('troca de plantão', () => {
    const c = trocarDias(r, H, '2026-11-14');
    expect(tipoDoDia(c, H)!.nome).toBe('Folga');
    expect(tipoDoDia(c, '2026-11-14')!.nome).toBe('Trabalho');
  });
  it('atraso e limpeza do que passou de 60 dias', () => {
    const c = atrasar({ ...r, trocas: { '2026-08-01': F.id } }, H, 30, m(6, 30));
    expect(c.atrasos![H]).toEqual({ min: 30, de: '06:30' });
    expect(limparPassado(c, H).trocas).toEqual({});
    expect(atrasar(c, H, 0, 0).atrasos).toEqual({});
  });
});

describe('mudar de escala sem perder o passado', () => {
  const novo = { ...T, id: 'n1', nome: 'Plantão', blocos: T.blocos };
  const c: CfgRotina = novaEscala(mudarODia(r, '2026-11-20', LIVRE), { desde: '2026-12-01', nome: '6x1', ciclo: ['n1', 'n1', 'n1', 'n1', 'n1', 'n1', F.id] }, [novo]);
  it('os dias de antes seguem a escala velha', () => {
    expect(tipoDoDia(c, H)!.nome).toBe('Trabalho');
    expect(tipoDoDia(c, '2026-11-20')!.id).toBe(LIVRE); // a troca de antes fica
    expect(tipoDoDia(c, '2026-12-01')!.nome).toBe('Plantão');
    expect(tipoDoDia(c, '2026-12-07')!.nome).toBe('Folga');
  });
  it('o tipo que saiu vai para Rotinas antigas, com tudo dentro', () => {
    expect(tiposAntigos(c).map(t => t.nome)).toEqual(['Trabalho']);
    expect(tiposAntigos(c)[0].blocos.length).toBe(4);
    expect(tiposAtivos(c).map(t => t.nome).sort()).toEqual(['Folga', 'Plantão']);
  });
  it('cabe no banco', () => {
    expect(tamanho(c)).toBeLessThan(2500);
  });
});

describe('montar', () => {
  it('lê a hora e a data dos campos', () => {
    const { horaDoCampo, dataDoCampo } = require('../src/dados/regras/rotina');
    expect(horaDoCampo('7')).toBe('07:00');
    expect(horaDoCampo('19:30')).toBe('19:30');
    expect(horaDoCampo('25')).toBeNull();
    expect(dataDoCampo('15/11', H)).toBe('2026-11-15');
    expect(dataDoCampo('31/02', H)).toBeNull();
  });
  it('a rotina com os horários e o turno que passa da meia-noite', () => {
    const { montarRotina, HORARIOS_PADRAO, TODO_DIA } = require('../src/dados/regras/rotina');
    const c = montarRotina(ESCALAS[0], H, { ...HORARIOS_PADRAO, entra: '19:00', sai: '07:00', acordar: '17:00', dormir: '09:00' });
    const turno = c.tipos[0].blocos.find((b: { papel?: string }) => b.papel === 'turno');
    expect(turno.dur).toBe(12 * 60);
    expect(montarRotina(TODO_DIA, H, HORARIOS_PADRAO).tipos.length).toBe(1);
  });
});

test('um dia normal: um tipo só, "Meu dia", sem turno, e o Hoje não fala de escala', () => {
  const c = montarRotina(TODO_DIA, '2026-11-01', HORARIOS_PADRAO);
  expect(c.tipos).toHaveLength(1);
  expect(c.tipos[0].nome).toBe('Meu dia');
  expect(c.tipos[0].blocos.some(b => b.papel === 'turno')).toBe(false);
  expect(alternaOsDias(c, '2026-11-12')).toBe(false);
  const e = montarRotina(ESCALAS[0], '2026-11-01', HORARIOS_PADRAO);
  expect(alternaOsDias(e, '2026-11-12')).toBe(true);
});

test('bolinhas da faixa: blocos e itens com hora, os perto viram uma só', () => {
  const t = montarRotina(TODO_DIA, '2026-11-01', HORARIOS_PADRAO).tipos[0];
  const linha = linhaDoDia(t);
  const g = marcasDaFaixa(linha, [{ s: 10 * 60 + 10, t: 'Dentista' }, { s: 10 * 60 + 30, t: 'Mercado' }, { s: 19 * 60, t: 'Passear' }, { s: 3 * 60, t: 'Fora do dia' }]);
  const tudo = g.flatMap(x => x.itens.map(i => i.t));
  expect(tudo).toContain('Dentista');
  expect(tudo).toContain('Passear');
  expect(tudo).not.toContain('Fora do dia');
  expect(tudo).not.toContain('Acordar');
  /* o Dentista às 10h10 e o Mercado às 10h30 ficam na mesma bolinha */
  expect(g.find(x => x.itens.some(i => i.t === 'Dentista'))!.itens.map(i => i.t)).toContain('Mercado');
});
