/* Medição de uso do app: os nomes que o painel do administrador lê. */
import { abaDoPainel, agenteDoApp, avisoTocadoNaWeb, deveEnviarErro, origemDoLink, plataformaDoApp, porBloco, portaDoPlus, versaoDoApp } from '../src/dados/uso-regras';
import { destinoDoAviso } from '../src/dados/regras/avisos';
import { etapaDasBoasVindas } from '../src/dados/regras/boasvindas';
import { FRASE_HISTORICO, fraseDoLimite } from '../src/dados/regras/planos';

describe('medição de uso', () => {
  test('as abas do app usam os nomes que o painel já conhece do PWA', () => {
    expect(abaDoPainel('/')).toBe('home');
    expect(abaDoPainel('/financas')).toBe('bills');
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

/* aba Funil do painel (v206): só o tipo da ação, nunca o conteúdo */
describe('medição do funil', () => {
  test('propostas da IA viram um evento por bloco, com quantas (até 20)', () => {
    expect(porBloco([{ bloco: 'criar_tarefa' }, { bloco: 'criar_tarefa' }, { bloco: 'criar_conta' }])).toEqual([
      { b: 'criar_tarefa', n: 2 },
      { b: 'criar_conta', n: 1 },
    ]);
    expect(porBloco([])).toEqual([]);
    expect(porBloco([{ bloco: 'Texto Livre!' }])).toEqual([{ b: 'outro', n: 1 }]);
    expect(porBloco(Array.from({ length: 30 }, () => ({ bloco: 'anotar' })))).toEqual([{ b: 'anotar', n: 20 }]);
  });

  test('aviso tocado na web: só com de=aviso, a aba de destino e o endereço sem a marca', () => {
    const rota = (u: string) => destinoDoAviso(u).rota;
    expect(avisoTocadoNaWeb('https://homya.app/?aba=contas&de=aviso', rota)).toEqual({ r: abaDoPainel(rota('?aba=contas')), limpo: '/?aba=contas' });
    expect(avisoTocadoNaWeb('https://homya.app/?de=aviso', rota)).toEqual({ r: 'home', limpo: '/' });
    expect(avisoTocadoNaWeb('https://homya.app/?aba=contas', rota)).toBeNull();
    expect(avisoTocadoNaWeb('não é endereço', rota)).toBeNull();
  });

  test('a etapa das boas-vindas: escolha, cada passo e cada fase depois', () => {
    expect(etapaDasBoasVindas('perguntas', null, undefined)).toBe('inicio');
    expect(etapaDasBoasVindas('perguntas', 'criar', 'quem')).toBe('quem');
    expect(etapaDasBoasVindas('perguntas', 'entrar', 'codigo')).toBe('codigo');
    expect(etapaDasBoasVindas('presente', 'criar', 'metas')).toBe('presente');
    expect(etapaDasBoasVindas('pronto', 'criar', undefined)).toBe('pronto');
  });
});
