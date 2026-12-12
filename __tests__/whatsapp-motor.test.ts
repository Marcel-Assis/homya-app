/* Piloto da Mya no WhatsApp: a ponte para o MESMO motor da Mya (homya-mcp). Os blocos do piloto, os argumentos limpos (casa, ids e
   pessoas nunca vêm da IA), a prévia montada pelo código, a cota e o teto de sempre, e o aplicar/desfazer de aplicar.ts num banco
   fictício. Também confere que o chat do app não mudou (sem `so`, todos os blocos). */
import { BLOCOS_DO_PILOTO, CANAL, limparItem, linhaDaPrevia, motorReal, previa, diaPorExtenso } from '../supabase/functions/homya-whatsapp/motor';
import { conversar, ferramentasDaIa, type RespostaIa } from '../supabase/functions/homya-mcp/chat';
import { FERRAMENTAS } from '../supabase/functions/homya-mcp/blocos';

/* o executor e o aplicar de verdade (homya-mcp), carregados pelo Jest: o tsc do app não compila o lado do Deno */
const { chamar } = jest.requireActual('../supabase/functions/homya-mcp/executar');
const { aplicarUma } = jest.requireActual('../supabase/functions/homya-mcp/aplicar');
const HOJE = '2026-12-12';
const CASA = { id: '00000000-0000-4000-b000-0000000000a1', name: 'Casa da Ana' };
const OUTRA = '00000000-0000-4000-b000-0000000000b1';
const ANA = '00000000-0000-4000-a000-0000000000a1';

/** Um banco fictício com o formato do supabase-js que o executor usa (insert/select/delete/eq...). */
function bancoFicticio() {
  const tabelas: Record<string, Record<string, unknown>[]> = {};
  let n = 0;
  const from = (tabela: string) => {
    let op = 'select', carga: unknown = null, unico = false, talvez = false;
    const filtros: ((r: Record<string, unknown>) => boolean)[] = [];
    const run = () => {
      const t = (tabelas[tabela] ??= []);
      if (op === 'insert') {
        const linhas = (Array.isArray(carga) ? carga : [carga]).map(r => ({ id: `00000000-0000-4000-9000-${String(++n).padStart(12, '0')}`, ...(r as object) }));
        t.push(...linhas);
        return { data: unico ? linhas[0] : linhas, error: null };
      }
      const achadas = t.filter(r => filtros.every(f => f(r)));
      if (op === 'delete') {
        for (const r of achadas) { t.splice(t.indexOf(r), 1); }
        return { data: achadas, error: null };
      }
      return { data: unico || talvez ? achadas[0] ?? null : achadas, error: null };
    };
    const b: Record<string, unknown> = {
      select: () => b, insert: (p: unknown) => { op = 'insert'; carga = p; return b; }, delete: () => { op = 'delete'; return b; },
      eq: (k: string, v: unknown) => { filtros.push(r => r[k] === v); return b; }, in: (k: string, vs: unknown[]) => { filtros.push(r => vs.includes(r[k])); return b; },
      lte: () => b, limit: () => b, or: () => b, order: () => b,
      single: () => { unico = true; return b; }, maybeSingle: () => { talvez = true; return b; },
      then: (ok: (x: unknown) => unknown, erro: (e: unknown) => unknown) => Promise.resolve(run()).then(ok, erro),
    };
    return b;
  };
  return { tabelas, cliente: { from, rpc: async () => ({ data: null, error: null }), auth: { getUser: async () => ({ data: { user: null } }) } } };
}

describe('o que a IA pode pedir no piloto', () => {
  test('só os 6 blocos chegam à IA; o chat do app segue com todos', () => {
    expect(ferramentasDaIa(BLOCOS_DO_PILOTO).map(f => f.name).sort()).toEqual(['adicionar_compras', 'anotar', 'criar_compromisso', 'criar_tarefa', 'ver_dia', 'ver_periodo']);
    expect(ferramentasDaIa().length).toBe(FERRAMENTAS.length); // sem ver_casas, mais o criar_habito: o mesmo total de antes
    for (const b of BLOCOS_DO_PILOTO) expect(FERRAMENTAS.some(f => f.name === b)).toBe(true); // nenhum bloco novo: o contrato do MCP não muda
  });

  test('argumentos limpos: casa, quem faz, revezar e ids da IA ficam de fora', () => {
    const it = limparItem('criar_tarefa', { titulo: 'Lixo', dia: '2026-12-13', casa: 'Outra casa', quem_faz: 'Bia', revezar: ['Ana', 'Bia'], comodo: 'Cozinha', tarefa_id: OUTRA }, HOJE);
    expect(it).toEqual({ bloco: 'criar_tarefa', args: { titulo: 'Lixo', dia: '2026-12-13' } });
    expect(limparItem('adicionar_compras', { itens: [{ nome: 'arroz', quantidade: '2 kg', id: OUTRA }], casa: 'x' }, HOJE)).toEqual({ bloco: 'adicionar_compras', args: { itens: [{ nome: 'arroz', quantidade: '2 kg' }] } });
    expect(limparItem('criar_tarefa', { dia: '2026-12-13' }, HOJE)).toBeNull(); // sem título
    expect(limparItem('criar_compromisso', { titulo: 'x', dia: 'amanhã' }, HOJE)).toBeNull(); // data que o código não entende
    expect(limparItem('pagar_conta', { conta_id: OUTRA }, HOJE)).toBeNull();
    expect(limparItem('anotar', { texto: '' }, HOJE)).toBeNull();
  });

  test('prévia montada pelo código: casa, data com dia da semana, hora e quem vê', () => {
    expect(diaPorExtenso('2026-12-12', HOJE)).toBe('hoje (sáb 12/12)');
    expect(diaPorExtenso('2026-12-18', HOJE)).toBe('sex 18/12');
    expect(linhaDaPrevia({ bloco: 'criar_compromisso', args: { titulo: 'Dentista', dia: '2026-12-13', hora: '15:00', hora_fim: '16:00', local: 'Centro' } }, HOJE))
      .toBe('• Compromisso "Dentista"\n  Quando: amanhã (dom 13/12), 15:00 às 16:00\n  Onde: Centro\n  Quem vê: só você');
    expect(linhaDaPrevia({ bloco: 'criar_tarefa', args: { titulo: 'Lixo', so_minha: false, repetir_a_cada_dias: 2 } }, HOJE)).toContain('Quem vê: a casa toda');
    expect(linhaDaPrevia({ bloco: 'anotar', args: { texto: 'senha do wifi' } }, HOJE)).toBe('• Anotação "senha do wifi"\n  Quem vê: só você');
    const p = previa([{ bloco: 'adicionar_compras', args: { itens: [{ nome: 'pão' }] } }], CASA.name, HOJE);
    expect(p).toBe('Confirma na casa "Casa da Ana"?\n• Compras: pão\n  Quem vê: a casa toda\n\nVale por 15 minutos.');
  });

  test('a instrução do canal pede para perguntar na dúvida e não promete o que não fez', () => {
    expect(CANAL).toMatch(/pergunte uma vez/);
    expect(CANAL).toMatch(/nunca diga que já fez/);
    expect(CANAL).toMatch(/Finanças/);
  });
});

describe('a conversa com só os blocos do piloto', () => {
  const resposta = (content: RespostaIa['content'], stop = 'tool_use'): RespostaIa => ({ content, stop_reason: stop, usage: { input_tokens: 100, output_tokens: 20 } });

  test('bloco fora do piloto não roda nem vira proposta', async () => {
    const chamados: string[] = [];
    const roteiro = [
      resposta([{ type: 'tool_use', id: 't1', name: 'pagar_conta', input: { conta_id: OUTRA } }, { type: 'tool_use', id: 't2', name: 'ver_gastos', input: {} }]),
      resposta([{ type: 'text', text: 'Isso só no app.' }], 'end_turn'),
    ];
    const r = await conversar({ ia: async () => roteiro.shift()!, executar: async b => { chamados.push(b); return { text: '', isError: false }; }, mensagens: [{ papel: 'pessoa', texto: 'paga a luz' }], contexto: '', buscar: false, so: BLOCOS_DO_PILOTO, canal: CANAL });
    expect(chamados).toEqual([]);
    expect(r.propostas).toEqual([]);
    expect(r.texto).toBe('Isso só no app.');
  });
});

describe('motor real com o banco fictício', () => {
  const montar = (ia: Parameters<typeof motorReal>[0]['ia'], livro?: Parameters<typeof motorReal>[0]['livro']) => {
    const b = bancoFicticio();
    const chamadasDoLivro: [string, Record<string, unknown>][] = [];
    const m = motorReal({
      chamar, aplicarUma, cliente: () => b.cliente as never, ia, modelo: 'claude-haiku-5-5', tetoGlobal: 4_000_000,
      livro: livro ?? (async (fn, a) => { chamadasDoLivro.push([fn, a]); return { data: fn === 'assistente_ia_reservar_pedido' ? { id: 7, usados: 1, limite: 300, plus: true, motivo: null } : null, error: null }; }),
    });
    return { b, m, chamadasDoLivro };
  };
  const sessao = { user: ANA, homya2: true };

  test('aplicar: grava na casa do vínculo, só da pessoa, e o desfazer apaga o que nasceu', async () => {
    const { b, m } = montar(null);
    const [r] = await m.aplicar({ token: 't', sessao, casa: CASA, casas: [CASA], tz: 'America/Sao_Paulo', itens: [{ bloco: 'criar_tarefa', args: { titulo: 'Lixo', dia: '2026-12-13' } }] });
    expect(r.ok).toBe(true);
    expect(r.texto).not.toMatch(/id [0-9a-f-]{36}/); // o id do banco não vai para a pessoa
    expect(b.tabelas.tasks[0]).toMatchObject({ household_id: CASA.id, private: true, created_by: ANA, title: 'Lixo' });
    expect(b.tabelas.h2_registro[0]).toMatchObject({ cliente: 'homya-whatsapp', bloco: 'criar_tarefa' }); // o registro do que a IA fez, sem a conversa
    expect(r.desfazer).toEqual({ bloco: 'apagar_tarefa', args: { tarefa_id: b.tabelas.tasks[0].id, confirmado: true } });
    const [v] = await m.aplicar({ token: 't', sessao, casa: CASA, casas: [CASA], tz: 'America/Sao_Paulo', itens: [r.desfazer!] });
    expect(v.ok).toBe(true);
    expect(b.tabelas.tasks).toHaveLength(0);
  });

  test('aplicar: bloco fora do piloto e do desfazer é recusado sem tocar no banco', async () => {
    const { b, m } = montar(null);
    const [r] = await m.aplicar({ token: 't', sessao, casa: CASA, casas: [CASA], tz: 'America/Sao_Paulo', itens: [{ bloco: 'apagar_conta', args: { conta_id: OUTRA } }] });
    expect(r.ok).toBe(false);
    expect(Object.keys(b.tabelas)).toEqual([]);
  });

  test('responder: cota reservada e acertada, leitura com o motor, gravação vira item limpo com aviso do que ficou de fora', async () => {
    const roteiro: RespostaIa[] = [
      { content: [{ type: 'tool_use', id: 'a', name: 'criar_tarefa', input: { titulo: 'Lixo', dia: '2026-12-13', quem_faz: 'Bia', casa: 'Outra' } }], stop_reason: 'tool_use', usage: { input_tokens: 300, output_tokens: 40 } },
      { content: [{ type: 'text', text: 'Posso criar assim.' }], stop_reason: 'end_turn', usage: { input_tokens: 350, output_tokens: 10 } },
    ];
    const vistos: unknown[] = [];
    const { m, chamadasDoLivro } = montar(async p => { vistos.push(p); return roteiro.shift()!; });
    const r = await m.responder({ token: 't', sessao, casa: CASA, casas: [CASA], tz: 'America/Sao_Paulo', historico: [], texto: 'cria tarefa lixo para a Bia', agora: new Date('2026-12-12T15:00:00Z') });
    expect(r.itens).toEqual([{ bloco: 'criar_tarefa', args: { titulo: 'Lixo', dia: '2026-12-13' } }]);
    expect(r.texto).toMatch(/quem faz/);
    expect(chamadasDoLivro.map(c => c[0])).toEqual(['assistente_ia_reservar_pedido', 'assistente_ia_reconciliar']);
    expect(chamadasDoLivro[1][1]).toMatchObject({ p_id: 7, p_resultado: 'ok', p_pedidos: 1 });
    // contexto mínimo: a data, a hora e a casa (nada de tarefas, contas ou memória)
    const sistema = JSON.stringify((vistos[0] as { system: unknown }).system);
    expect(sistema).toContain('Hoje: 2026-12-12 (America/Sao_Paulo), agora 12:00');
    expect(sistema).not.toMatch(/Contas do mês|O que a pessoa pediu para lembrar|Tarefas abertas/);
    expect((vistos[0] as { tools: { name: string }[] }).tools.map(t => t.name)).not.toContain('web_search'); // sem busca na web
  });

  test('responder: cota acabada avisa sem chamar a IA; sem chave, avisa que não está ligada', async () => {
    let chamou = false;
    const { m } = montar(async () => { chamou = true; throw new Error(); }, async fn => ({ data: fn === 'assistente_ia_reservar_pedido' ? { id: null, usados: 300, limite: 300, plus: true, motivo: 'pessoa' } : null, error: null }));
    const r = await m.responder({ token: 't', sessao, casa: CASA, casas: [CASA], tz: 'America/Sao_Paulo', historico: [], texto: 'oi', agora: new Date() });
    expect(r.limite).toBe(true);
    expect(chamou).toBe(false);
    const sem = montar(null).m;
    expect((await sem.responder({ token: 't', sessao, casa: CASA, casas: [CASA], tz: 'America/Sao_Paulo', historico: [], texto: 'oi', agora: new Date() })).texto).toMatch(/não está ligada/);
  });
});
