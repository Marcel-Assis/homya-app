/* Medição de uso do app: os nomes que o painel do administrador lê. */
import { abaDoPainel, agenteDoApp, deveEnviarErro, origemDoLink, plataformaDoApp, portaDoPlus, versaoDoApp, trocarEscopoUso, tokenDoEscopo, reporUso } from '../src/dados/uso-regras';
import { FRASE_HISTORICO, fraseDoLimite } from '../src/dados/regras/planos';

describe('medição de uso', () => {
  test('as abas do app usam os nomes que o painel já conhece do PWA', () => {
    expect(abaDoPainel('/')).toBe('home');
    expect(abaDoPainel('/dinheiro')).toBe('bills');
    expect(abaDoPainel('/compras')).toBe('shop');
    expect(abaDoPainel('/casa')).toBe('placar');
    expect(abaDoPainel('/eu')).toBe('eu');
    expect(abaDoPainel('/mercado')).toBe('mercado');
  });

  test('versão e aparelho do app ficam separados dos do site', () => {
    expect(versaoDoApp('1.0.3')).toBe('app-1.0.3');
    expect(versaoDoApp(null)).toBe('app-?');
    expect(plataformaDoApp('ios')).toBe('app-ios');
    expect(plataformaDoApp('android')).toBe('app-android');
  });

  test('o painel reconhece o aparelho pelo texto do erro', () => {
    expect(agenteDoApp('ios', '18.1', '1.0.0')).toMatch(/iPhone/);
    expect(agenteDoApp('android', 34, '1.0.0')).toMatch(/Android/);
  });

  test('erro repetido não vai de novo, e no máximo 5', () => {
    const vistos = new Set<string>();
    expect(deveEnviarErro(vistos, 'a')).toBe(true);
    expect(deveEnviarErro(vistos, 'a')).toBe(false);
    ['b', 'c', 'd', 'e'].forEach(m => deveEnviarErro(vistos, m));
    expect(deveEnviarErro(vistos, 'f')).toBe(false);
  });

  test('a porta do Plus usa as chaves do painel', () => {
    expect(portaDoPlus()).toBe('menu');
    expect(portaDoPlus(FRASE_HISTORICO)).toBe('hist');
    expect(portaDoPlus(fraseDoLimite('tasks'))).toBe('tasks');
    expect(portaDoPlus(fraseDoLimite('gastos'))).toBe('gastos');
    expect(portaDoPlus(fraseDoLimite('bills'))).toBe('contas');
    expect(portaDoPlus(fraseDoLimite('rotinas'))).toBe('rotinas');
    expect(portaDoPlus(fraseDoLimite('goals'))).toBe('habitos');
    expect(portaDoPlus(fraseDoLimite('others'))).toBe('listas');
    expect(portaDoPlus('Os gráficos dos filmes são do Homya Plus.')).toBe('charts');
  });

  test('a origem leva só a campanha do link e a loja', () => {
    expect(origemDoLink('homya://?utm_source=instagram&utm_medium=bio&utm_campaign=lanc', 'ios')).toEqual({ p_s: 'instagram', p_m: 'bio', p_c: 'lanc', p_r: null, p_l: 'app-ios' });
    expect(origemDoLink(null, 'android')).toEqual({ p_s: null, p_m: null, p_c: null, p_r: null, p_l: 'app-android' });
    expect(origemDoLink('https://homya.app/?convite=ABC123', 'ios').p_l).toBe('convite');
  });
});

describe('isolamento da telemetria', () => {
  const evento = (uid: string) => ({ name: 'open', props: null, household_id: null, user_id: uid });
  test('troca de conta reinicia fila, abertura, origem e deduplicação de erros', () => {
    const a = trocarEscopoUso(null, 'a');
    a.fila.push(evento('a'));
    a.ultimaAbertura = 123;
    a.origemFeita = true;
    a.errosVistos.add('erro');
    expect(trocarEscopoUso(a, 'a')).toBe(a);
    const b = trocarEscopoUso(a, 'b');
    expect(b).toMatchObject({ uid: 'b', fila: [], ultimaAbertura: 0, origemFeita: false });
    expect(b.errosVistos.size).toBe(0);
    expect(trocarEscopoUso(b, null).fila).toEqual([]);
  });
  test('token só é aceito para a geração atual e a identidade correspondente', () => {
    const a = trocarEscopoUso(null, 'a');
    const sessao = { user: { id: 'a' }, access_token: 'token-a' };
    expect(tokenDoEscopo(a, a, sessao)).toBe('token-a');
    expect(tokenDoEscopo(a, a, { ...sessao, user: { id: 'b' } })).toBeNull();
    expect(tokenDoEscopo(a, a, null)).toBeNull();
    const b = trocarEscopoUso(a, 'b');
    const volta = trocarEscopoUso(b, 'a');
    expect(tokenDoEscopo(b, a, sessao)).toBeNull();
    expect(tokenDoEscopo(volta, a, sessao)).toBeNull();
  });
  test('retry tardio nunca mistura contas ou gerações, e a fila tem teto de 200', () => {
    const a = trocarEscopoUso(null, 'a');
    const b = trocarEscopoUso(a, 'b');
    const volta = trocarEscopoUso(b, 'a');
    reporUso(b, a, [evento('a')]);
    reporUso(volta, a, [evento('a')]);
    expect(b.fila).toEqual([]);
    expect(volta.fila).toEqual([]);
    reporUso(volta, volta, [evento('b'), ...Array.from({ length: 201 }, () => evento('a'))]);
    expect(volta.fila).toHaveLength(200);
    expect(volta.fila.every(e => e.user_id === 'a')).toBe(true);
  });
});
