/* Homya 2 — o chat dentro do app (supabase/functions/homya-mcp/chat.ts): conversa, propostas no lugar de gravações, custo. */
import {
  BUSCA, COBRAR_BLOCOS, MAX_VOLTAS, SEM_CARTAO, MAX_PROPOSTAS, PEDIDOS_EU, PEDIDOS_GRATIS, PEDIDOS_PLUS, PEDIDOS_TESTE, pedidosDaResposta, aplicavelNoServidor, avisoDeLimite, conversar, DO_PESSOAL, JEITOS_DE_FALAR, jeitoDeFalar, fontesDa, custoMicro, ehLeitura, ferramentasDaIa, lerConversa, lerHabito, resumoDaProposta, type ChamarIa, type RespostaIa,
} from '../supabase/functions/homya-mcp/chat';

const uso = { input_tokens: 1000, output_tokens: 100 };
const fala = (texto: string): RespostaIa => ({ content: [{ type: 'text', text: texto }], stop_reason: 'end_turn', usage: uso });
const usa = (...chamadas: [string, Record<string, unknown>][]): RespostaIa => ({
  content: chamadas.map(([name, input], i) => ({ type: 'tool_use', id: `t${i}`, name, input })),
  stop_reason: 'tool_use',
  usage: uso,
});
const roteiro = (...rs: RespostaIa[]) => {
  const pedidos: Parameters<ChamarIa>[0][] = [];
  const ia: ChamarIa = async p => { pedidos.push(structuredClone(p)); return rs.shift() ?? fala(''); };
  return { ia, pedidos };
};

describe('lerConversa', () => {
  it('aceita a conversa e junta mensagens seguidas do mesmo papel', () => {
    expect(lerConversa([{ papel: 'pessoa', texto: 'oi' }, { papel: 'pessoa', texto: 'tudo bem?' }])).toEqual([{ papel: 'pessoa', texto: 'oi\ntudo bem?' }]);
  });
  it('recusa conversa que termina na IA, papel estranho ou mensagem longa', () => {
    expect(lerConversa([{ papel: 'homya', texto: 'oi' }])).toBeNull();
    expect(lerConversa([{ papel: 'sistema', texto: 'oi' }])).toBeNull();
    expect(lerConversa([{ papel: 'pessoa', texto: 'x'.repeat(2001) }])).toBeNull();
    expect(lerConversa([])).toBeNull();
  });
  it('manda só as 12 mais recentes, começando pela pessoa', () => {
    const v = Array.from({ length: 20 }, (_, i) => ({ papel: i % 2 ? 'homya' : 'pessoa', texto: `m${i}` }));
    v.push({ papel: 'pessoa', texto: 'fim' });
    const r = lerConversa(v)!;
    expect(r.length).toBeLessThanOrEqual(12);
    expect(r[0].papel).toBe('pessoa');
    expect(r[r.length - 1].texto).toBe('fim');
  });
});

describe('blocos do chat', () => {
  it('ler é livre; mudar vira proposta; o hábito é aplicado no app', () => {
    expect(ehLeitura('ver_dia')).toBe(true);
    expect(ehLeitura('criar_tarefa')).toBe(false);
    expect(aplicavelNoServidor('criar_tarefa')).toBe(true);
    expect(aplicavelNoServidor('ver_dia')).toBe(false);
    expect(aplicavelNoServidor('criar_habito')).toBe(false);
    expect(aplicavelNoServidor('nao_existe')).toBe(false);
    // o desfazer de montar_escala: aplicável, mas a IA não vê
    expect(aplicavelNoServidor('restaurar_rotina')).toBe(true);
    expect(ferramentasDaIa().some(f => f.name === 'restaurar_rotina')).toBe(false);
  });
  it('a IA não vê o "confirmado": quem confirma é o cartão', () => {
    const apagar = ferramentasDaIa().find(f => f.name === 'apagar_tarefa')!;
    expect(JSON.stringify(apagar.input_schema)).not.toContain('confirmado');
    expect(ferramentasDaIa().some(f => f.name === 'criar_habito')).toBe(false); // os hábitos foram para o Nivo (DEC-M-228)
    expect(ferramentasDaIa().some(f => f.name === 'ver_casas')).toBe(false);
  });
  it('lerHabito limpa a entrada', () => {
    expect(lerHabito({ titulo: 'Ler 20 minutos', vezes: 5, periodo: 'week', hora: '21:00' })).toEqual({ titulo: 'Ler 20 minutos', vezes: 5, periodo: 'week', hora: '21:00' });
    expect(lerHabito({ titulo: 'Água', vezes: 7, periodo: 'day' })).toEqual({ titulo: 'Água', vezes: 3, periodo: 'day', hora: null });
    expect(lerHabito({ titulo: '', vezes: 1, periodo: 'day' })).toBeNull();
    expect(lerHabito({ titulo: 'Ler', vezes: 1, periodo: 'month' })).toBeNull();
    expect(lerHabito({ titulo: 'Ler', vezes: 1, periodo: 'day', hora: '25:00' })).toBeNull();
  });
  it('o resumo do cartão vem do código', () => {
    expect(resumoDaProposta('criar_tarefa', { titulo: 'Pagar luz', dia: '2026-12-05', hora: '09:00' })).toBe('Criar a tarefa "Pagar luz" em 05/12 às 9h');
    expect(resumoDaProposta('criar_habito', { titulo: 'Ler', vezes: 5, periodo: 'week', hora: '21:30' })).toBe('Criar o hábito "Ler", 5x por semana, lembrete às 21h30');
    expect(resumoDaProposta('mudar_plano', { verba_mercado: 1200, verba_periodo: 'semana' })).toBe('Mudar o plano do mês da casa: limite do mercado R$ 1.200,00 por semana');
    expect(resumoDaProposta('mudar_plano', { verba_mercado: 1200 })).toBe('Mudar o plano do mês da casa: limite do mercado R$ 1.200,00 por mês');
    expect(resumoDaProposta('adicionar_compras', { itens: [{ nome: 'leite' }, 'pão'] })).toBe('Pôr na lista: leite, pão');
  });
});

describe('conversar', () => {
  const executar = jest.fn(async (b: string) => ({ text: `lido ${b}`, isError: false }));
  beforeEach(() => executar.mockClear());

  it('responde direto, com as regras fixas antes do contexto (cache)', async () => {
    const { ia, pedidos } = roteiro(fala('Bom dia!'));
    const r = await conversar({ ia, executar, mensagens: [{ papel: 'pessoa', texto: 'oi' }], contexto: '<contexto>x</contexto>' });
    expect(r).toMatchObject({ texto: 'Bom dia!', propostas: [], recusou: false, tokensEntrada: 1000, tokensSaida: 100 });
    const sys = pedidos[0].system as { text: string; cache_control?: unknown }[];
    expect(sys[0].cache_control).toEqual({ type: 'ephemeral' });
    expect(sys[0].text).not.toContain('<contexto>x');
    expect(sys[1].text).toBe('<contexto>x</contexto>');
  });

  it('aberto pela aba Você: nada nasce "só minha" (Gus 22/12/2026, DEC-M-228: no Homya tudo é da casa)', async () => {
    const { ia, pedidos } = roteiro(fala('Ok'));
    await conversar({ ia, executar, mensagens: [{ papel: 'pessoa', texto: 'limpar a cozinha amanhã' }], contexto: '<contexto>x</contexto>', doPessoal: true });
    const sys = pedidos[0].system as { text: string }[];
    expect(sys.map(x => x.text)).not.toContain(DO_PESSOAL);
    expect(sys[1].text).toBe('<contexto>x</contexto>');
    const { ia: ia2, pedidos: p2 } = roteiro(fala('Ok'));
    await conversar({ ia: ia2, executar, mensagens: [{ papel: 'pessoa', texto: 'oi' }], contexto: 'c' });
    expect((p2[0].system as { text: string }[]).map(x => x.text)).not.toContain(DO_PESSOAL);
  });

  it('o jeito de falar da Mya (Sua Mya, lote 2) entra como instrução antes do contexto; o direto e o desconhecido não mandam nada', async () => {
    expect(jeitoDeFalar('carinhosa')).toBe(JEITOS_DE_FALAR.carinhosa);
    for (const x of ['direta', 'grosseira', 'toString', 42, null]) expect(jeitoDeFalar(x)).toBeNull();
    const { ia, pedidos } = roteiro(fala('Ok'));
    await conversar({ ia, executar, mensagens: [{ papel: 'pessoa', texto: 'oi' }], contexto: '<contexto>x</contexto>', jeito: jeitoDeFalar('curta') });
    const sys = (pedidos[0].system as { text: string }[]).map(x => x.text);
    expect(sys[1]).toBe(JEITOS_DE_FALAR.curta);
    expect(sys[2]).toBe('<contexto>x</contexto>');
  });

  it('lê na hora e transforma a mudança em proposta, sem executar', async () => {
    const { ia, pedidos } = roteiro(
      usa(['ver_tarefas', {}], ['criar_tarefa', { titulo: 'Ligar pro médico', dia: '2026-12-04' }]),
      fala('Propus a tarefa: é só tocar em Aplicar.'),
    );
    const r = await conversar({ ia, executar, mensagens: [{ papel: 'pessoa', texto: 'me lembra de ligar pro médico amanhã' }], contexto: '' });
    expect(executar).toHaveBeenCalledTimes(1);
    expect(executar).toHaveBeenCalledWith('ver_tarefas', {});
    expect(r.propostas).toEqual([{ bloco: 'criar_tarefa', args: { titulo: 'Ligar pro médico', dia: '2026-12-04' }, resumo: 'Criar a tarefa "Ligar pro médico" em 04/12' }]);
    const resultados = (pedidos[1].messages.at(-1) as { content: { content: string }[] }).content;
    expect(resultados[1].content).toContain('Ainda não foi feito');
    expect(r.tokensEntrada).toBe(2000);
  });

  it('recusa hábito inválido e bloco desconhecido, e o pacote vai até 12 propostas', async () => {
    const { ia, pedidos } = roteiro(
      usa(['criar_habito', { titulo: 'Ler', vezes: 9, periodo: 'day' }], ['hackear', {}], ...Array.from({ length: 13 }, (_, i) => ['anotar', { texto: `n${i}` }] as [string, Record<string, unknown>])),
      fala('ok'),
    );
    const r = await conversar({ ia, executar, mensagens: [{ papel: 'pessoa', texto: 'x' }], contexto: '' });
    expect(MAX_PROPOSTAS).toBe(12);
    expect(r.propostas.map(p => p.bloco)).toEqual(Array(12).fill('anotar'));
    const resultados = (pedidos[1].messages.at(-1) as { content: { content: string }[] }).content;
    expect(resultados.at(-1)!.content).toBe('Limite de 12 propostas por resposta.');
  });

  it('para nas voltas máximas e trata a recusa', async () => {
    const sempre: ChamarIa = async () => usa(['ver_dia', {}]);
    const r = await conversar({ ia: sempre, executar, mensagens: [{ papel: 'pessoa', texto: 'x' }], contexto: '' });
    expect(executar).toHaveBeenCalledTimes(MAX_VOLTAS);
    expect(r.texto).toBeTruthy();
    const { ia } = roteiro({ content: [], stop_reason: 'refusal', usage: uso });
    expect((await conversar({ ia, executar, mensagens: [{ papel: 'pessoa', texto: 'x' }], contexto: '' })).recusou).toBe(true);
  });

  it('parou (botão de parar, DEC-M-123): nenhuma volta nova com a IA depois do toque', async () => {
    let parado = false;
    let voltas = 0;
    const ia: ChamarIa = async () => {
      voltas++;
      parado = true; // a pessoa tocou em parar enquanto a 1ª volta rodava
      return usa(['ver_dia', {}]);
    };
    await conversar({ ia, executar, mensagens: [{ papel: 'pessoa', texto: 'x' }], contexto: '', parou: () => parado });
    expect(voltas).toBe(1);
  });
});

it('custo em microdólares (modelo desconhecido conta caro)', () => {
  expect(custoMicro('claude-haiku-5-5', 10_000, 1_000)).toBe(1500);
  expect(custoMicro('claude-sonnet-5-5', 10_000, 1_000)).toBe(30_000);
  expect(custoMicro('outro', 1, 1)).toBe(60);
});

it('com o nome vindo do banco, o cartão diz qual coisa muda', () => {
  expect(resumoDaProposta('editar_tarefa', { tarefa_id: 'x', dia: '2026-12-03', hora: '19:00' }, 'Tirar o lixo')).toBe('Mudar a tarefa "Tirar o lixo": em 03/12 às 19h');
  expect(resumoDaProposta('apagar_compromisso', { compromisso_id: 'x' }, 'Dentista')).toBe('Excluir o compromisso "Dentista"');
  expect(resumoDaProposta('apagar_tarefa', { tarefa_id: 'x' })).toBe('Excluir uma tarefa');
});

describe('os próximos pedidos que viram botões (Gus 04/12)', () => {
  it('tira a linha » do texto e devolve até 3, sem repetir', () => {
    const { separarAcoes } = require('../supabase/functions/homya-mcp/chat');
    expect(separarAcoes('Hoje só falta a CIN.\n» Tarefas da semana | Montar rotina de limpeza | Tarefas da semana')).toEqual({
      texto: 'Hoje só falta a CIN.',
      acoes: ['Tarefas da semana', 'Montar rotina de limpeza'],
    });
    expect(separarAcoes('Sem linha de ações.')).toEqual({ texto: 'Sem linha de ações.', acoes: [] });
    expect(separarAcoes('Ok.\n» a | b | c | d').acoes).toEqual(['a', 'b', 'c']);
  });
  it('as regras pedem resposta no tamanho da pergunta, sem pergunta no fim, e só o que é da casa (DEC-M-228)', () => {
    const { INSTRUCOES } = require('../supabase/functions/homya-mcp/chat');
    expect(INSTRUCOES).toContain('Responda no tamanho da');
    expect(INSTRUCOES).toContain('nunca invente id');
    expect(INSTRUCOES).not.toContain('rotinas, da casa e pessoais');
    expect(INSTRUCOES).toContain('Nivo');
  });
  it('as regras soltam a conversa (Gus 10/12/2026: "engessada"): pensa no que a pessoa quer, lê antes de negar, pergunta com opções', () => {
    const { INSTRUCOES } = require('../supabase/functions/homya-mcp/chat');
    expect(INSTRUCOES).toContain('Converse de verdade');
    expect(INSTRUCOES).toContain('Nunca diga que algo\n  não existe sem ter lido');
    expect(INSTRUCOES).toContain('com 2 a 4 opções');
    expect(INSTRUCOES).not.toContain('Se faltar um dado indispensável, faça uma pergunta curta');
    // o regulamento ficou menor: o "qual bloco usar" mora na descrição de cada bloco
    // 9.100 (14/12/2026): + a linha dos blocos fora da vista (tool search), que tira da entrada a maior parte dos esquemas dos blocos
    expect(INSTRUCOES.length).toBeLessThan(9100);
  });
});

describe('contexto sem corte no meio (Gus 10/12/2026: "trabalhando com poucas informações")', () => {
  const { blocoDeContexto, cortarPorLinha, lerRecentes, LETRAS_POR_PARTE, MAX_LETRAS } = require('../supabase/functions/homya-mcp/chat');
  const tarefas = Array.from({ length: 45 }, (_, i) => `- 10/12 Tarefa ${i + 1} · Ana · id 00000000-0000-0000-0000-${String(i).padStart(12, '0')}`).join('\n');
  it('corta só em linha inteira e diz quantas ficaram de fora e onde ler', () => {
    const r = cortarPorLinha(tarefas, 1000, 'ver_tarefas com busca');
    const linhas = r.split('\n');
    expect(linhas.slice(0, -1).every((l: string) => /id [0-9-]{36}$/.test(l))).toBe(true);
    expect(linhas[linhas.length - 1]).toMatch(/^\(\+\d+ linhas que não couberam aqui: leia com ver_tarefas com busca\)$/);
    expect(cortarPorLinha('curto')).toBe('curto');
  });
  it('as 45 tarefas cabem na parte das tarefas abertas; parte vazia não entra', () => {
    const c = blocoDeContexto('2026-12-10', '20:00', [['Tarefas abertas', tarefas, 14000], ['Vazia', ''], ['Perfil', 'x'.repeat(LETRAS_POR_PARTE + 50)]]);
    expect(c).toContain('Tarefa 45 ·');
    expect(c).not.toContain('## Vazia');
    expect(c).toContain('## Perfil');
  });
  it('as últimas conversas viram poucas linhas de dado, só com resumo', () => {
    const t = lerRecentes([
      { titulo: 'Rotina de faxina', quando: '2026-12-09', resumo: 'pediu: monta a faxina. cartões: Criar 5 tarefas (aplicado)' },
      { titulo: 'Sem resumo', quando: '2026-12-08', resumo: '' },
      'lixo', null,
      { titulo: 'a', resumo: 'b' }, { titulo: 'c', resumo: 'd' }, { titulo: 'e', resumo: 'quarta fica de fora' },
    ]);
    expect(t).toBe('- Rotina de faxina (09/12): pediu: monta a faxina. cartões: Criar 5 tarefas (aplicado)\n- a: b\n- c: d');
    expect(lerRecentes('nada')).toBe('');
  });
  it('a mensagem da pessoa cabe 2.000 letras (colar a lista da planilha)', () => {
    expect(MAX_LETRAS).toBe(2000);
    expect(lerConversa([{ papel: 'pessoa', texto: 'a'.repeat(1900) }])).not.toBeNull();
    expect(lerConversa([{ papel: 'pessoa', texto: 'a'.repeat(2001) }])).toBeNull();
  });
});

describe('pesquisa na web', () => {
  const executar = jest.fn(async () => ({ text: '', isError: false }));
  it('manda a busca com teto de 2, junta o texto citado, guarda as fontes e conta as buscas', async () => {
    const citado: RespostaIa = {
      content: [
        { type: 'server_tool_use', id: 's1', name: 'web_search', input: { query: 'tecido fresco' } },
        { type: 'web_search_tool_result' },
        { type: 'text', text: 'Algodão e linho respiram melhor', citations: [{ url: 'https://exemplo.org/tecidos', title: 'Tecidos' }, { url: 'http://inseguro.com', title: 'x' }] },
        { type: 'text', text: '.\n» Rotina de higiene' },
      ],
      stop_reason: 'end_turn',
      usage: { ...uso, server_tool_use: { web_search_requests: 1 } },
    };
    const { ia, pedidos } = roteiro({ content: [{ type: 'server_tool_use', id: 's0', name: 'web_search', input: {} }], stop_reason: 'pause_turn', usage: uso }, citado);
    const r = await conversar({ ia, executar, mensagens: [{ papel: 'pessoa', texto: 'que tecido sua menos?' }], contexto: '' });
    expect(BUSCA).toMatchObject({ name: 'web_search', max_uses: 2 });
    expect(pedidos[0].tools).toContainEqual(BUSCA);
    expect(pedidos).toHaveLength(2); // a pausa continua sem mensagem nova da pessoa
    expect((pedidos[1].messages.at(-1) as { role: string }).role).toBe('assistant');
    expect(r.texto).toBe('Algodão e linho respiram melhor.');
    expect(r.acoes).toEqual(['Rotina de higiene']);
    expect(r.fontes).toEqual([{ url: 'https://exemplo.org/tecidos', titulo: 'Tecidos' }]);
    expect(r.buscas).toBe(1);
    expect(custoMicro('claude-haiku-5-5', 0, 0, r.buscas)).toBe(10_000);
  });
  it('sem busca quando o servidor desliga, e fonte sem título usa o domínio', async () => {
    const { ia, pedidos } = roteiro(fala('ok'));
    await conversar({ ia, executar, mensagens: [{ papel: 'pessoa', texto: 'x' }], contexto: '', buscar: false });
    expect(pedidos[0].tools).not.toContainEqual(BUSCA);
    expect(fontesDa([{ type: 'text', text: 'a', citations: [{ url: 'https://www.gov.br/saude' }] }])).toEqual([{ url: 'https://www.gov.br/saude', titulo: 'www.gov.br' }]);
  });
  it('sem citação na resposta, as fontes são os sites que a busca trouxe (até 3, só https)', async () => {
    const res = (url: string, title?: string) => ({ type: 'web_search_result', url, title });
    const { ia } = roteiro({
      content: [
        { type: 'server_tool_use', id: 's1', name: 'web_search', input: { query: 'botijão' } },
        { type: 'web_search_tool_result', content: [res('https://a.com/gas', 'Gás A'), res('http://b.com'), res('https://c.com/x'), res('https://a.com/gas'), res('https://d.com'), res('https://e.com')] },
        { type: 'text', text: 'Fica perto de R$ 110.' },
      ],
      stop_reason: 'end_turn', usage: { ...uso, server_tool_use: { web_search_requests: 1 } },
    });
    const r = await conversar({ ia, executar, mensagens: [{ papel: 'pessoa', texto: 'gás hoje?' }], contexto: '' });
    expect(r.fontes).toEqual([{ url: 'https://a.com/gas', titulo: 'Gás A' }, { url: 'https://c.com/x', titulo: 'c.com' }, { url: 'https://d.com', titulo: 'd.com' }]);
  });
});

describe('resposta aos poucos', () => {
  it('passa os pedaços de cada volta para quem transmite, e o resultado final não muda', async () => {
    const rs = [usa(['ver_dia', {}]), fala('Seu dia está livre.\n» Ver a semana')];
    const pedacos: [number, string][] = [];
    const ia: ChamarIa = async (_p, aoTexto) => {
      const r = rs.shift() ?? fala('');
      for (const b of r.content) if (b.type === 'text' && b.text) for (const x of b.text.match(/.{1,5}/gs) ?? []) aoTexto?.(x);
      return r;
    };
    const executar = async () => ({ text: 'Dia 04/12', isError: false });
    const r = await conversar({ ia, executar, mensagens: [{ papel: 'pessoa', texto: 'como está meu dia?' }], contexto: '', aoTexto: (v, x) => pedacos.push([v, x]) });
    expect(pedacos.every(([v]) => v === 1)).toBe(true);
    expect(pedacos.map(([, x]) => x).join('')).toBe('Seu dia está livre.\n» Ver a semana');
    expect(r.texto).toBe('Seu dia está livre.');
    expect(r.acoes).toEqual(['Ver a semana']);
  });
  it('sem aoTexto, a IA é chamada sem o segundo argumento', async () => {
    const args: unknown[] = [];
    const ia: ChamarIa = async (_p, aoTexto) => { args.push(aoTexto); return fala('oi'); };
    await conversar({ ia, executar: async () => ({ text: '', isError: false }), mensagens: [{ papel: 'pessoa', texto: 'x' }], contexto: '' });
    expect(args).toEqual([undefined]);
  });
});

describe('cota de pedidos da IA (v195)', () => {
  it('planos novos (v202, DEC-M-062): Grátis sem pedidos, presente 10 em 14 dias, Plus Casa 300, Só Eu 100, busca vale 3', () => {
    expect([PEDIDOS_GRATIS, PEDIDOS_TESTE, PEDIDOS_PLUS, PEDIDOS_EU]).toEqual([0, 10, 300, 100]);
    expect([pedidosDaResposta(0), pedidosDaResposta(2)]).toEqual([1, 3]);
  });
  it('sem Plus, o aviso convida para o Plus; no teste, diz que o teste acabou (sem número de pedidos, como o uso em %)', () => {
    expect(avisoDeLimite({ id: null, usados: 0, limite: 0, plus: false, motivo: 'pessoa' })).toBe('A Mya é do Plus, para a casa toda. O resto do Homya segue normal no Grátis.');
    const t = avisoDeLimite({ id: null, usados: 10, limite: 10, plus: true, teste: true, motivo: 'pessoa' });
    expect(t).toContain('Você usou tudo da Mya do teste grátis');
    expect(t).not.toMatch(/\d/);
  });
  it('o aviso diz que acabou, que o resto segue, e só oferece o Plus a quem não tem', () => {
    const plus = avisoDeLimite({ id: null, usados: 300, limite: 300, plus: true, motivo: 'pessoa' });
    expect(plus).toBe('Você usou tudo da Mya deste mês. O resto do Homya segue normal, e a Mya volta no dia 1.');
    expect(plus).not.toContain('No Plus');
    expect(plus).not.toMatch(/pedidos/);
  });
  it('o teto geral pausa sem culpar a pessoa', () => {
    const t = avisoDeLimite({ id: null, usados: 2, limite: 10, plus: false, motivo: 'geral' });
    expect(t).toContain('pausada');
    expect(t).not.toContain('pedidos à Mya deste mês');
  });
});

/* retorno de teste 06/12/2026: a IA disse "é só tocar em Aplicar no cartão" e o cartão não veio */
describe('cartão prometido', () => {
  const executar = jest.fn(async (b: string) => ({ text: `lido ${b}`, isError: false }));
  const ID = '44444444-4444-4444-8444-444444444444';
  it('cobra os blocos uma vez quando a IA fala em Aplicar sem propor, e o cartão vem', async () => {
    const { ia, pedidos } = roteiro(
      fala('Proponho deixar as cinco tarefas visíveis para a casa. Para aplicar, é só tocar em "Aplicar" no cartão.'),
      usa(['editar_tarefa', { tarefa_id: ID, so_minha: false, quem_faz: 'Luiners' }]),
      fala('Pronto: é só tocar em "Aplicar".\n» Ver tarefas da semana'),
    );
    const r = await conversar({ ia, executar, mensagens: [{ papel: 'pessoa', texto: 'Deixar limpeza visível para a casa' }], contexto: '' });
    // a última mensagem vai com a marca de cache (P1, 12/12/2026), o texto é o mesmo
    expect(pedidos[1].messages.at(-1)).toEqual({ role: 'user', content: [{ type: 'text', text: COBRAR_BLOCOS, cache_control: { type: 'ephemeral' } }] });
    expect(r.propostas).toEqual([{ bloco: 'editar_tarefa', args: { tarefa_id: ID, so_minha: false, quem_faz: 'Luiners' }, resumo: 'Mudar a tarefa, quem faz: Luiners' }]);
    expect(r.acoes).toEqual(['Ver tarefas da semana']);
  });
  it('se ainda assim não propuser, não deixa a pessoa procurando o cartão', async () => {
    const { ia } = roteiro(fala('Toque em "Aplicar" no cartão.\n» Ver contas'), fala('É só tocar em Aplicar.\n» Ver contas'));
    const r = await conversar({ ia, executar, mensagens: [{ papel: 'pessoa', texto: 'x' }], contexto: '' });
    expect(r.propostas).toEqual([]);
    expect(r.texto).toBe(SEM_CARTAO);
    expect(r.acoes).toEqual(['Ver contas']);
  });
  it('tira o eco "(Propostas: …)" do histórico e mostra revezar no cartão', async () => {
    const { ia } = roteiro(fala('Feito o resumo.\n(Propostas: Criar a tarefa "x" [aplicada])'));
    const r = await conversar({ ia, executar, mensagens: [{ papel: 'pessoa', texto: 'x' }], contexto: '' });
    expect(r.texto).toBe('Feito o resumo.');
    expect(resumoDaProposta('criar_tarefa', { titulo: 'Lixo', repetir_a_cada_dias: 2, revezar: ['Ana', 'Gus'] })).toBe('Criar a tarefa "Lixo", a cada 2 dia(s), revezando: Ana, Gus');
    expect(resumoDaProposta('editar_tarefa', { tarefa_id: ID, quem_faz: '' }, 'Lixo')).toBe('Mudar a tarefa "Lixo", sem responsável');
  });
});

/* o cartão de destaque nas respostas, como o da tela de boas-vindas (Gus 08/12/2026) */
describe('cartão de destaque', () => {
  const { separarDestaque } = require('../supabase/functions/homya-mcp/chat');
  it('tira a linha ◆ do texto e monta o cartão', () => {
    const r = separarDestaque('Foram duas idas ao mercado.\n◆ gasto no mercado | R$ 860 | +12% | alerta | Mais que no mês passado.');
    expect(r.texto).toBe('Foram duas idas ao mercado.');
    expect(r.destaque).toEqual({ rotulo: 'GASTO NO MERCADO', valor: 'R$ 860', pilula: '+12%', tom: 'alerta', detalhe: 'Mais que no mês passado.' });
  });
  it('sem pílula e com tom torto vira ok; valor vazio ou longo não vira cartão', () => {
    expect(separarDestaque('◆ RESPOSTA | 3 de 7 |  | azul | ').destaque).toEqual({ rotulo: 'RESPOSTA', valor: '3 de 7', pilula: null, tom: 'ok', detalhe: null });
    expect(separarDestaque('Oi\n◆ RESPOSTA |  | x').destaque).toBeNull();
    expect(separarDestaque('◆ RESPOSTA | um valor comprido demais para caber no cartão').destaque).toBeNull();
    expect(separarDestaque('Sem cartão').destaque).toBeNull();
  });
  it('conversar devolve o destaque e tira o "pronto para aplicar" quando não veio proposta', async () => {
    const uso = { input_tokens: 10, output_tokens: 5, cache_read_input_tokens: 100 };
    const ia = (texto: string) => async () => ({ content: [{ type: 'text', text: texto }], stop_reason: 'end_turn', usage: uso });
    const executar = jest.fn(async () => ({ text: '', isError: false }));
    const m = [{ papel: 'pessoa' as const, texto: 'quanto sobra?' }];
    const r = await conversar({ ia: ia('Sobra bem.\n◆ SOBRA DO MÊS | R$ 1.240 | ok | ok | Depois das contas.\n» Ver gastos'), executar, mensagens: m, contexto: '' });
    expect(r.texto).toBe('Sobra bem.');
    expect(r.destaque?.valor).toBe('R$ 1.240');
    expect(r.acoes).toEqual(['Ver gastos']);
    expect(r.tokensCache).toBe(100);
    expect(r.tokensEntrada).toBe(10);
    const sem = await conversar({ ia: ia('Feito.\n◆ PRONTO PARA APLICAR | 4 tarefas | revezando | ok | x'), executar, mensagens: m, contexto: '' });
    expect(sem.destaque).toBeNull();
  });
  it('o lido do cache custa 1/10 no Haiku', () => {
    expect(custoMicro('claude-haiku-5-5', 1000, 0, 0, 10000)).toBe(200);
  });
});
