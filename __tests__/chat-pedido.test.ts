/* O pedido por frase (Peça ao Homya, 04/12/2026): a conversa guardada não volta pela metade e a proposta fica presa à casa dela. */
jest.mock('../src/dados/supabase', () => ({ supabase: {} }));
jest.mock('@react-native-async-storage/async-storage', () => ({ getItem: jest.fn(), setItem: jest.fn(), removeItem: jest.fn() }));
import { resumoDaProposta } from '../supabase/functions/homya-mcp/chat';
import { CAMPOS_DO_CARTAO, casaDaProposta, editarProposta, editavel, ehPacote, leitorDoFluxo, juntarNoIndice, quandoDaConversa, tituloDaConversa, lerUso, textoDoUso, resumoEditado, valoresDoCartao, partesDoPacote, restaurarConversa, semIds, textoAoVivo, type MensagemChat, type PropostaNaConversa } from '../src/dados/chatH2';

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

describe('editar o cartão antes de aplicar', () => {
  const hoje = '2026-12-04';
  const tarefa = { bloco: 'criar_tarefa', args: { titulo: 'Lavar o banheiro', dia: '2026-12-06', hora: '10:00', repetir_a_cada_dias: 7, so_minha: true } };
  it('mostra os campos no jeito brasileiro', () => {
    expect(valoresDoCartao(tarefa)).toEqual({ titulo: 'Lavar o banheiro', dia: '06/12', hora: '10:00', repetir_a_cada_dias: '7' });
    expect(valoresDoCartao({ bloco: 'anotar_gasto', args: { titulo: 'Padaria', valor: 32.5 } })).toEqual({ titulo: 'Padaria', valor: '32,50' });
  });
  it('muda só os campos do cartão e mantém o resto do pedido', () => {
    const r = editarProposta(tarefa, { titulo: ' Lavar banheiro ', dia: '7/12', hora: '9h', repetir_a_cada_dias: '' }, hoje);
    expect(r).toEqual({ args: { titulo: 'Lavar banheiro', dia: '2026-12-07', hora: '09:00', so_minha: true } });
  });
  it('dia que já passou vai para o ano que vem; valor com vírgula e milhar', () => {
    const r = editarProposta({ bloco: 'criar_compromisso', args: { titulo: 'Dentista' } }, { titulo: 'Dentista', dia: '10/01', hora: '' }, hoje);
    expect(r).toEqual({ args: { titulo: 'Dentista', dia: '2027-01-10' } });
    expect(editarProposta({ bloco: 'criar_conta', args: { titulo: 'Aluguel', dia_vencimento: 5 } }, { titulo: 'Aluguel', valor: 'R$ 1.850,90', dia_vencimento: '5' }, hoje))
      .toEqual({ args: { titulo: 'Aluguel', valor: 1850.9, dia_vencimento: 5 } });
  });
  it('o campo que não mudou fica como veio: a data que já passou não pula de ano', () => {
    const velha = { bloco: 'criar_tarefa', args: { titulo: 'Varrer', dia: '2026-12-03' } };
    expect(editarProposta(velha, { ...valoresDoCartao(velha), titulo: 'Varrer a sala' }, hoje)).toEqual({ args: { titulo: 'Varrer a sala', dia: '2026-12-03' } });
  });
  it('o fim do compromisso precisa de início e vem depois dele', () => {
    const c = { bloco: 'criar_compromisso', args: { titulo: 'Reunião', dia: '2026-12-10', hora: '10:00', hora_fim: '11:00' } };
    const v = valoresDoCartao(c);
    expect(editarProposta(c, { ...v, hora: '' }, hoje)).toEqual({ erros: { hora_fim: 'Preencha a hora de início antes.' } });
    expect(editarProposta(c, { ...v, hora: '12:00' }, hoje)).toEqual({ erros: { hora_fim: 'Depois da hora de início.' } });
    expect(editarProposta(c, { ...v, hora: '12:00', hora_fim: '13h' }, hoje)).toEqual({ args: { ...c.args, hora: '12:00', hora_fim: '13:00' } });
    expect(editarProposta(c, { ...v, hora: '', hora_fim: '' }, hoje)).toEqual({ args: { titulo: 'Reunião', dia: '2026-12-10' } });
  });
  it('diz o erro de cada campo', () => {
    const r = editarProposta(tarefa, { titulo: '', dia: '31/02', hora: '25:00', repetir_a_cada_dias: '0' }, hoje);
    expect(r).toEqual({ erros: { titulo: 'Escreva o nome.', dia: 'Use dia/mês, como 06/12.', hora: 'Use hora:minuto, como 09:30.', repetir_a_cada_dias: 'Um número de 1 a 90.' } });
    expect(editarProposta({ bloco: 'anotar_gasto', args: {} }, { titulo: 'x', valor: '0' }, hoje)).toEqual({ erros: { valor: 'Um valor maior que zero, como 129,90.' } });
  });
  it('a frase nova é a mesma do servidor', () => {
    const casos: [string, Record<string, unknown>][] = [
      ['criar_tarefa', { titulo: 'Aspirar', dia: '2026-12-05', hora: '19:00', repetir_a_cada_dias: 3 }],
      ['criar_compromisso', { titulo: 'Dentista', dia: '2027-01-10', hora: '08:30' }],
      ['criar_habito', { titulo: 'Ler', vezes: 1, periodo: 'day', hora: '21:00' }],
      ['criar_conta', { titulo: 'Luz', valor: 180, dia_vencimento: 10, varia: true, so_minha: false, quem_paga: 'Ana' }],
      ['anotar_gasto', { titulo: 'Padaria', valor: 32.5, da_casa: true }],
    ];
    for (const [b, a] of casos) expect(resumoEditado(b, a, '')).toBe(resumoDaProposta(b, a));
    expect(Object.keys(CAMPOS_DO_CARTAO).sort()).toEqual(casos.map(([b]) => b).sort());
    /* as pílulas do cartão (10/12/2026) mudam quem faz, a lista e a dívida: a frase segue a do servidor */
    const pilulas: [string, Record<string, unknown>][] = [
      ['criar_tarefa', { titulo: 'Louça', repetir_a_cada_dias: 2, so_minha: false, revezar: ['Bia', 'Rafa'], minutos: 10 }],
      ['criar_tarefa', { titulo: 'Lixo', so_minha: false, quem_faz: 'eu', passos: ['Separar', 'Descer'] }],
      ['criar_meta', { titulo: 'Cartão', tipo: 'divida', alvo: 3000, por_mes: 250, dia_vencimento: 10 }],
      ['criar_meta', { titulo: 'Carro', tipo: 'divida', alvo: 20000, conta_id: 'x', so_minha: false }],
      ['criar_meta', { titulo: 'Viagem', tipo: 'guardar', alvo: 5000, prazo: '2027-06-30' }],
      ['adicionar_compras', { itens: [{ nome: 'Café' }, 'Leite'] }],
    ];
    for (const [b, a] of pilulas) expect(resumoEditado(b, a, '')).toBe(resumoDaProposta(b, a));
  });
  it('só a proposta aberta de criar se edita', () => {
    expect(editavel({ bloco: 'criar_tarefa', estado: 'aberta' })).toBe(true);
    expect(editavel({ bloco: 'criar_tarefa', estado: 'aplicada' })).toBe(false);
    expect(editavel({ bloco: 'apagar_tarefa', estado: 'aberta' })).toBe(false);
  });
});

describe('uso dos pedidos da IA no mês', () => {
  it('lê só o que veio certo do servidor', () => {
    expect(lerUso({ usados: 3, limite: 400, plus: true })).toEqual({ usados: 3, limite: 400, plus: true, teste: false });
    expect(lerUso({ usados: '3', limite: 10 })).toBeNull();
    expect(lerUso({ usados: 3, limite: -1 })).toBeNull();
    expect(lerUso({ usados: 0, limite: 0, plus: false })).toEqual({ usados: 0, limite: 0, plus: false, teste: false }); // Grátis (v200): o convite do Plus
    expect(lerUso(null)).toBeNull();
  });
  it('em % do mês: discreto, em aviso a partir de 80%, e acabou no limite (Gus 10/12/2026)', () => {
    expect(textoDoUso({ usados: 12, limite: 300, plus: true })).toEqual({ texto: '4% usado este mês', tom: 'suave', acabou: false, pct: 4 });
    expect(textoDoUso({ usados: 255, limite: 300, plus: true })).toMatchObject({ texto: '85% usado · renova dia 1', tom: 'alerta' });
    expect(textoDoUso({ usados: 300, limite: 300, plus: true })).toMatchObject({ texto: 'Você usou tudo deste mês · volta dia 1', tom: 'erro', acabou: true });
  });
});

describe('várias conversas no aparelho', () => {
  const m = (papel: 'pessoa' | 'homya', texto: string): MensagemChat => ({ id: texto, papel, texto, em: '2026-12-04T10:00:00Z' });
  it('o título é o primeiro pedido, numa linha e curto', () => {
    expect(tituloDaConversa([m('pessoa', 'Monta a faxina\nde sábado')])).toBe('Monta a faxina de sábado');
    expect(tituloDaConversa([])).toBe('Conversa nova');
    expect(tituloDaConversa([m('pessoa', 'x'.repeat(80))])).toHaveLength(48);
  });
  it('a usada por último sobe; passando de 30, a mais antiga sai', () => {
    const lista = Array.from({ length: 30 }, (_, i) => ({ id: `c${i}`, titulo: 't', em: '' }));
    const r = juntarNoIndice(lista, { id: 'nova', titulo: 't', em: '' });
    expect(r.lista[0].id).toBe('nova');
    expect(r.lista).toHaveLength(30);
    expect(r.fora).toEqual(['c29']);
    expect(juntarNoIndice(lista, { id: 'c5', titulo: 'novo', em: '' }).lista.map(c => c.id).slice(0, 2)).toEqual(['c5', 'c0']);
  });
  it('quando: a hora hoje, ontem, ou o dia', () => {
    const agora = new Date(2026, 11, 4, 20, 0);
    expect(quandoDaConversa(new Date(2026, 11, 4, 9, 5).toISOString(), agora)).toBe('09:05');
    expect(quandoDaConversa(new Date(2026, 11, 3, 23, 0).toISOString(), agora)).toBe('ontem');
    expect(quandoDaConversa(new Date(2026, 10, 28, 9, 0).toISOString(), agora)).toBe('28/11');
  });
});

/* Gus 08/12/2026: a IA "não tem contexto" e o cartão da boas-vindas nas respostas */
describe('o que volta para a IA e o cartão de destaque', () => {
  const { historicoParaEnviar, lerDestaque } = require('../src/dados/chatH2');
  it('o histórico leva os ids que a proposta mexeu e o cartão mostrado', () => {
    const m: MensagemChat = {
      id: 'a', papel: 'homya', texto: 'Mudei.', em: '2026-12-08T00:00:00Z',
      destaque: { rotulo: 'PRONTO PARA APLICAR', valor: '1 tarefa', pilula: null, tom: 'ok', detalhe: 'Lixo amanhã.' },
      propostas: [{ id: 'p', bloco: 'editar_tarefa', args: { tarefa_id: 't-1', dia: '2026-12-09' }, resumo: 'Mudar a tarefa "Lixo"', estado: 'aplicada' }],
    };
    expect(historicoParaEnviar([m])[0].texto).toBe('Mudei.\n(Cartão: PRONTO PARA APLICAR 1 tarefa, Lixo amanhã.)\n(Propostas: Mudar a tarefa "Lixo" [aplicada] {editar_tarefa: tarefa_id t-1})');
  });
  it('lerDestaque aceita só o cartão inteiro', () => {
    expect(lerDestaque({ rotulo: 'RESPOSTA', valor: 'R$ 860', pilula: '+12%', tom: 'alerta', detalhe: 'x' })).toEqual({ rotulo: 'RESPOSTA', valor: 'R$ 860', pilula: '+12%', tom: 'alerta', detalhe: 'x' });
    expect(lerDestaque({ valor: '' })).toBeNull();
    expect(lerDestaque(null)).toBeNull();
    expect(lerDestaque({ valor: '3', tom: 'roxo' })?.tom).toBe('ok');
  });
  it('enquanto escreve, a linha ◆ não aparece', () => {
    expect(textoAoVivo(['Sobra bem.\n◆ SOBRA | R$ 1.240'])).toBe('Sobra bem.');
  });
});

describe('aviso de espera do chat (Gus 08/12/2026)', () => {
  const { esperaDoCartao } = require('../src/dados/regras/esperaDoChat');
  it('fala do cartão quando a resposta promete um', () => {
    expect(esperaDoCartao('Montei 4 tarefas. É só tocar em Aplicar.')).toBe('Montando o cartão para aplicar…');
    expect(esperaDoCartao('Seu dia está livre.')).toBe('Terminando a resposta…');
  });
});

/* lembrar das últimas conversas (Gus 10/12/2026): o resumo de uma conversa guardada é curto e diz o que a pessoa fez com cada cartão */
test('resumo da conversa: pedidos da pessoa e o que foi feito com os cartões', () => {
  const { resumoDaConversa } = require('../src/dados/chatH2');
  const ms = [
    { id: '1', papel: 'pessoa', texto: 'Monta a faxina da semana', em: '2026-12-09T10:00:00Z' },
    { id: '2', papel: 'homya', texto: 'Preparei.', em: '2026-12-09T10:00:05Z', propostas: [
      { id: 'p1', bloco: 'criar_tarefa', args: {}, resumo: 'Criar a tarefa "Banheiro"', estado: 'aplicada' },
      { id: 'p2', bloco: 'criar_tarefa', args: {}, resumo: 'Criar a tarefa "Vidros"', estado: 'dispensada' },
      { id: 'p3', bloco: 'criar_tarefa', args: {}, resumo: 'Criar a tarefa "Falhou"', estado: 'falhou' },
    ] },
    { id: '3', papel: 'pessoa', texto: 'falhou', em: '2026-12-09T10:01:00Z', falha: true },
  ];
  expect(resumoDaConversa(ms)).toBe('pediu: Monta a faxina da semana. cartões: Criar a tarefa "Banheiro" (aplicado); Criar a tarefa "Vidros" (não quis)');
  expect(resumoDaConversa([])).toBe('');
});

describe('semIds: o texto sem os ids do banco (teste de 10/12/2026)', () => {
  const id = '9aa9423d-7e75-45b8-a69f-4111b9f3fc64';
  it('tira o id do fim da resposta do bloco', () => {
    expect(semIds(`Conta criada: "Aluguel", vence dia 5, R$ 715,00, todo mês (só sua). id ${id}`)).toBe('Conta criada: "Aluguel", vence dia 5, R$ 715,00, todo mês (só sua)');
  });
  it('tira o id entre parênteses e solto no meio do texto, sem mexer no resto', () => {
    expect(semIds(`Mudei a conta Luz (id ${id}) para o dia 10.`)).toBe('Mudei a conta Luz para o dia 10.');
    expect(semIds(`A conta ${id} foi paga... ok`)).toBe('A conta foi paga... ok');
    expect(semIds('Sem id nenhum aqui, R$ 1.500.')).toBe('Sem id nenhum aqui, R$ 1.500.');
  });
});
