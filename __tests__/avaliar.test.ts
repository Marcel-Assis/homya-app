/* Pedir a avaliação nas lojas (Gus, 01/11): só depois de uns dias e de algumas tarefas feitas, com intervalo entre os pedidos. */
import { contarFeita, DIAS_ENTRE_PEDIDOS, ESTADO_INICIAL, linkDeAvaliar, marcarPedido, podePedirAvaliacao, type EstadoDaAvaliacao } from '../src/dados/regras/avaliar';

const agora = new Date('2026-11-20T12:00:00Z');
const diasAtras = (n: number) => new Date(agora.getTime() - n * 864e5).toISOString();
const base = { primeiroUso: diasAtras(10), agora, web: false, dependente: false };
const feitas = (n: number, pedidos: string[] = []): EstadoDaAvaliacao => ({ feitas: n, pedidos });

describe('quando pede a avaliação', () => {
  test('com uns dias de uso e 5 tarefas feitas, pede', () => {
    expect(podePedirAvaliacao(feitas(5), base)).toBe(true);
  });
  test('com menos de 5 tarefas, ainda não', () => {
    expect(podePedirAvaliacao(feitas(4), base)).toBe(false);
  });
  test('nos 3 primeiros dias, não', () => {
    expect(podePedirAvaliacao(feitas(9), { ...base, primeiroUso: diasAtras(2) })).toBe(false);
    expect(podePedirAvaliacao(feitas(9), { ...base, primeiroUso: null })).toBe(false);
  });
  test('na web e para dependente, nunca', () => {
    expect(podePedirAvaliacao(feitas(9), { ...base, web: true })).toBe(false);
    expect(podePedirAvaliacao(feitas(9), { ...base, dependente: true })).toBe(false);
  });
  test('depois de um pedido, só passados 120 dias', () => {
    expect(podePedirAvaliacao(feitas(9, [diasAtras(DIAS_ENTRE_PEDIDOS - 1)]), base)).toBe(false);
    expect(podePedirAvaliacao(feitas(9, [diasAtras(DIAS_ENTRE_PEDIDOS)]), base)).toBe(true);
  });
  test('no máximo 3 pedidos num ano', () => {
    expect(podePedirAvaliacao(feitas(9, [diasAtras(360), diasAtras(240), diasAtras(121)]), base)).toBe(false);
  });
});

describe('o que fica guardado', () => {
  test('cada tarefa feita conta uma', () => {
    expect(contarFeita(contarFeita(ESTADO_INICIAL)).feitas).toBe(2);
  });
  test('o pedido zera as feitas e guarda só as datas do último ano', () => {
    const e = marcarPedido(feitas(7, [diasAtras(400), diasAtras(200)]), agora);
    expect(e.feitas).toBe(0);
    expect(e.pedidos).toEqual([diasAtras(200), agora.toISOString()]);
    expect(podePedirAvaliacao(contarFeita(e), base)).toBe(false);
  });
});

describe('o link da loja', () => {
  test('no iPhone abre em escrever a avaliação; no Android, a página do app', () => {
    expect(linkDeAvaliar('https://apps.apple.com/app/id123', 'ios')).toBe('https://apps.apple.com/app/id123?action=write-review');
    expect(linkDeAvaliar('https://play.google.com/store/apps/details?id=app.homya', 'android')).toBe('https://play.google.com/store/apps/details?id=app.homya');
    expect(linkDeAvaliar(null, 'ios')).toBeNull();
  });
});
