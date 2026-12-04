/* O pedido por frase (Peça ao Homya, 04/12/2026): a conversa guardada não volta pela metade e a proposta fica presa à casa dela. */
jest.mock('../src/dados/supabase', () => ({ supabase: {} }));
jest.mock('@react-native-async-storage/async-storage', () => ({ getItem: jest.fn(), setItem: jest.fn(), removeItem: jest.fn() }));
import { casaDaProposta, ehPacote, leitorDoFluxo, partesDoPacote, restaurarConversa, textoAoVivo, type MensagemChat, type PropostaNaConversa } from '../src/dados/chatH2';

const msg = (estado: 'aplicando' | 'aplicada'): MensagemChat => ({
  id: 'm', papel: 'homya', texto: 'ok', em: '2026-12-04T03:00:00Z', casa: 'A',
  propostas: [{ id: 'p', bloco: 'adicionar_compras', args: {}, resumo: 'Leite', estado }],
});

test('o que estava aplicando quando o app fechou volta como incerta, sem Aplicar de novo', () => {
  const [m] = restaurarConversa([msg('aplicando')]);
  expect(m.propostas?.[0].estado).toBe('incerta');
  expect(m.propostas?.[0].nota).toContain('Confira');
  expect(restaurarConversa([msg('aplicada')])[0].propostas?.[0].estado).toBe('aplicada');
  expect(restaurarConversa('lixo')).toEqual([]);
});

test('a proposta só se aplica na casa em que foi feita', () => {
  expect(casaDaProposta({ casa: 'A' }, 'A')).toEqual({ casa: 'A', outra: false });
  expect(casaDaProposta({ casa: 'A' }, 'B')).toEqual({ casa: 'A', outra: true });
  expect(casaDaProposta({}, 'B')).toEqual({ casa: 'B', outra: false });
});

test('a resposta que falhou não fica guardada nem vai para a IA', () => {
  const { historicoParaEnviar } = require('../src/dados/chatH2');
  const falha: MensagemChat = { id: 'f', papel: 'homya', texto: 'Não consegui', em: '', falha: true };
  const pessoa: MensagemChat = { id: 'p', papel: 'pessoa', texto: 'O que falta hoje?', em: '' };
  expect(restaurarConversa([pessoa, falha])).toEqual([pessoa]);
  expect(historicoParaEnviar([pessoa, falha])).toEqual([{ papel: 'pessoa', texto: 'O que falta hoje?' }]);
});

test('duas ou mais propostas viram um pacote: o Aplicar pega o que falta e o Desfazer volta da última para a primeira', () => {
  const p = (id: string, estado: PropostaNaConversa['estado'], desfazer: PropostaNaConversa['desfazer'] = null): PropostaNaConversa =>
    ({ id, bloco: 'criar_tarefa', args: {}, resumo: id, estado, desfazer });
  expect(ehPacote(msg('aplicada'))).toBe(false);
  const volta = (id: string) => ({ bloco: 'apagar_tarefa', args: { tarefa_id: id } });
  const ps = [p('a', 'aplicada', volta('a')), p('b', 'falhou'), p('c', 'aplicada', volta('c')), p('d', 'aberta'), p('e', 'aplicada')];
  expect(ehPacote({ propostas: ps })).toBe(true);
  const r = partesDoPacote(ps);
  expect(r.aplicar.map(x => x.id)).toEqual(['b', 'd']);
  expect(r.desfazer.map(x => x.id)).toEqual(['c', 'a']);
  expect([r.feitas, r.total]).toEqual([3, 5]);
});

test('o lote vai numa ida só e cada resultado volta no seu lugar; resposta estranha vira falha em todos', async () => {
  const sb = require('../src/dados/supabase').supabase;
  const { aplicarLoteNoServidor } = require('../src/dados/chatH2');
  const itens = [{ bloco: 'criar_tarefa', args: { titulo: 'A' } }, { bloco: 'anotar', args: { texto: 'B' } }];
  sb.functions = { invoke: jest.fn().mockResolvedValue({ data: { resultados: [{ ok: true, texto: 'feito', desfazer: { bloco: 'apagar_tarefa', args: {} } }, { ok: false, texto: 'não' }] }, error: null }) };
  const r = await aplicarLoteNoServidor(itens, 'A');
  expect(sb.functions.invoke).toHaveBeenCalledWith('homya-mcp/chat', { body: { aplicar: itens, casa: 'A' } });
  expect(r).toEqual([{ ok: true, texto: 'feito', desfazer: { bloco: 'apagar_tarefa', args: {} } }, { ok: false, texto: 'não', desfazer: null }]);
  sb.functions.invoke.mockResolvedValue({ data: { resultados: [] }, error: null });
  expect((await aplicarLoteNoServidor(itens, null)).every((x: { ok: boolean }) => !x.ok)).toBe(true);
});

test('as fontes da pesquisa só passam com https, até 4 e com título curto', () => {
  const { lerFontes } = require('../src/dados/chatH2');
  const v = [{ url: 'https://a.org/x', titulo: 'A'.repeat(100) }, { url: 'javascript:alert(1)', titulo: 'x' }, { url: 'http://b.org', titulo: 'b' }, 'lixo',
    ...['c', 'd', 'e', 'f'].map(k => ({ url: `https://${k}.org`, titulo: k }))];
  const r = lerFontes(v);
  expect(r.map((f: { url: string }) => f.url)).toEqual(['https://a.org/x', 'https://c.org', 'https://d.org', 'https://e.org']);
  expect(r[0].titulo).toHaveLength(80);
  expect(lerFontes(null)).toEqual([]);
});

describe('resposta aos poucos no app', () => {
  it('junta a linha que chega partida e ignora linha estragada', () => {
    const ler = leitorDoFluxo();
    expect(ler('{"t":"d","v":0,"x":"Ol')).toEqual([]);
    expect(ler('á"}\n{quebrada}\n{"t":"fim","texto":"Olá","propostas":[]}\n')).toEqual([
      { t: 'd', v: 0, x: 'Olá' },
      { t: 'fim', texto: 'Olá', propostas: [] },
    ]);
  });
  it('mostra a última volta com texto, sem a linha dos próximos pedidos', () => {
    expect(textoAoVivo(['Vou olhar sua agenda.', ''])).toBe('Vou olhar sua agenda.');
    expect(textoAoVivo(['Vou olhar.', 'Seu dia está livre.\n» Ver a sem'])).toBe('Seu dia está livre.');
    expect(textoAoVivo([])).toBe('');
    const soDaSegunda: string[] = [];
    soDaSegunda[1] = '\n';
    expect(textoAoVivo(soDaSegunda)).toBe('');
  });
});
