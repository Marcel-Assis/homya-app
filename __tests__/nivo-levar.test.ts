/* Entrar com o Homya para o Nivo (supabase/functions/homya-mcp/nivo.ts, combinado integracao-homya v4): a porta só abre para o
   token do Nivo e só para o pacote; o pacote leva só o que é da pessoa e pessoal, com id e sem household_id; a regra do app e a da
   função dizem o mesmo client_id; a marca "Levado para o Nivo". */
import { abrirNivoEm, clienteDoNivo as clienteNoApp, O_QUE_VAI_PARA_O_NIVO, textoDoLevado } from '../src/dados/regras/soCasa';
/* entra por require: o tsc do app não lê supabase/functions (só o Deno) */
const N = require('../supabase/functions/homya-mcp/nivo');

const NIVO = '9a8b7c6d-5e4f-3a2b-1c0d-9e8f7a6b5c4d';
const EU = 'u-eu';
const OUTRO = 'u-outro';

describe('a porta do Nivo', () => {
  it('lê o client_id só se for um uuid, igual no app e na função', () => {
    for (const f of [{ nivo_client_id: NIVO }, { nivo_client_id: NIVO.toUpperCase() }, { nivo_client_id: 'nivo' }, {}, null, { nivo_client_id: 3 }]) {
      expect(N.clienteDoNivo(f)).toBe(clienteNoApp(f));
    }
    expect(N.clienteDoNivo({ nivo_client_id: NIVO.toUpperCase() })).toBe(NIVO);
    expect(N.clienteDoNivo({ nivo_client_id: 'nivo' })).toBe('');
  });
  it('o token do Nivo só abre o pacote, e o pacote só abre para o token do Nivo', () => {
    expect(N.portaDoNivo('/nivo/levar', NIVO, NIVO)).toBe('levar');
    expect(N.portaDoNivo('/nivo/levar', NIVO.toUpperCase(), NIVO)).toBe('levar');
    expect(N.portaDoNivo('/nivo/levar', 'sessao', NIVO)).toBe('fechada');
    expect(N.portaDoNivo('/nivo/levar', 'outra-ia', NIVO)).toBe('fechada');
    expect(N.portaDoNivo('/nivo/levar', NIVO, '')).toBe('fechada'); // sem client_id no banco, fechado
    expect(N.portaDoNivo('/chat', NIVO, NIVO)).toBe('fechada');
    expect(N.portaDoNivo('/', NIVO, NIVO)).toBe('fechada');
    expect(N.portaDoNivo('/chat', 'sessao', NIVO)).toBe('segue');
    expect(N.portaDoNivo('/', 'outra-ia', '')).toBe('segue');
  });
});

describe('o pacote', () => {
  const parte = (k: string) => N.PARTES_DO_NIVO.find((p: { chave: string }) => p.chave === k);
  it('nunca leva household_id nem quem criou', () => {
    for (const p of N.PARTES_DO_NIVO) {
      expect(p.campos).not.toContain('household_id');
      expect(p.campos).not.toContain('created_by');
      expect(p.campos).not.toContain('user_id');
      expect(p.filtros.some((f: { eu?: boolean }) => f.eu)).toBe(true); // toda parte é só da pessoa
    }
  });
  it('a segunda trava tira o que é de outra pessoa, da casa ou de outro tipo', () => {
    const linhas = [
      { id: 't1', title: 'Minha', created_by: EU, private: true, household_id: 'h1' },
      { id: 't2', title: 'Da casa', created_by: EU, private: false, household_id: 'h1' },
      { id: 't3', title: 'De outro', created_by: OUTRO, private: true, household_id: 'h1' },
    ];
    expect(N.limparLinhas(parte('tarefas'), linhas, EU)).toEqual([{ id: 't1', title: 'Minha' }]);
    const metas = [
      { id: 'g1', kind: 'water', created_by: EU, private: false },
      { id: 'g2', kind: 'save', created_by: EU, private: true },
      { id: 'g3', kind: 'debt', created_by: EU, private: true },
    ];
    expect(N.limparLinhas(parte('habitos'), metas, EU).map((g: { id: string }) => g.id)).toEqual(['g1']);
    expect(N.limparLinhas(parte('guardar'), metas, EU).map((g: { id: string }) => g.id)).toEqual(['g2']);
  });
  it('registro só dos hábitos que foram', () => {
    expect(N.registrosDosMeus([{ goal_id: 'g1' }, { goal_id: 'g9' }], [{ id: 'g1' }])).toEqual([{ goal_id: 'g1' }]);
  });

  /* um banco falso que guarda o que foi pedido e devolve as linhas de cada casa */
  function bancoFalso(porCasa: Record<string, Record<string, Record<string, unknown>[]>>, casa: string, pedidos: string[]) {
    return {
      from(tabela: string) {
        const filtros: ((l: Record<string, unknown>) => boolean)[] = [];
        const q = {
          select: () => q,
          eq: (c: string, v: unknown) => (filtros.push(l => l[c] === v), q),
          not: (c: string, _op: string, lista: string) => (filtros.push(l => !lista.slice(1, -1).split(',').includes(String(l[c]))), q),
          order: () => q,
          range: async (de: number, ate: number) => {
            pedidos.push(`${casa}:${tabela}:${de}`);
            return { data: (porCasa[casa]?.[tabela] ?? []).filter(l => filtros.every(f => f(l))).slice(de, ate + 1), error: null };
          },
        };
        return q;
      },
    };
  }

  it('junta as casas da pessoa, sem dizer de qual casa veio', async () => {
    const porCasa = {
      h1: {
        goals: [{ id: 'g1', kind: 'water', title: 'Água', created_by: EU, private: false, household_id: 'h1' }],
        goal_entries: [
          { id: 'e1', goal_id: 'g1', user_id: EU, amount: 2, household_id: 'h1' },
          { id: 'e2', goal_id: 'gx', user_id: EU, amount: 1, household_id: 'h1' },
        ],
        tasks: [{ id: 't1', title: 'Ler', created_by: EU, private: true, household_id: 'h1' }, { id: 't2', title: 'Lixo', created_by: EU, private: false }],
      },
      h2: { notes: [{ id: 'n1', body: 'Ideia', created_by: EU, private: true, household_id: 'h2' }] },
      '': { semanas_ia: [{ semana: '2026-12-14', texto: {}, user_id: EU }] },
    };
    const pedidos: string[] = [];
    const p = await N.montarPacote(bancoFalso(porCasa, '', pedidos), (c: string) => bancoFalso(porCasa, c, pedidos), ['h1', 'h2'], EU, new Date('2026-12-24T12:00:00Z'));
    expect(p.formato).toBe('homya.levar-para-nivo');
    expect(p.itens.habitos).toEqual([{ id: 'g1', kind: 'water', title: 'Água' }]);
    expect(p.itens.registros).toEqual([{ id: 'e1', goal_id: 'g1', amount: 2 }]);
    expect(p.itens.tarefas).toEqual([{ id: 't1', title: 'Ler' }]);
    expect(p.itens.anotacoes).toEqual([{ id: 'n1', body: 'Ideia' }]);
    expect(p.itens.resumos_da_semana).toEqual([{ semana: '2026-12-14', texto: {} }]);
    expect(p.contagem).toMatchObject({ habitos: 1, registros: 1, tarefas: 1, anotacoes: 1, contas: 0 });
    expect(JSON.stringify(p)).not.toContain('household_id');
    expect(pedidos).toContain('h2:notes:0');
    expect(pedidos).toContain(':semanas_ia:0');
  });

  it('lê página a página além do teto de 1000 e não repete a nota da semana de quem mora em duas casas', async () => {
    const muitos = Array.from({ length: 2300 }, (_, i) => ({ id: `e${String(i).padStart(4, '0')}`, goal_id: 'g1', user_id: EU }));
    const notas = [{ week: '2026-12-14', rating: 4, user_id: EU }];
    const porCasa = {
      h1: { goals: [{ id: 'g1', kind: 'water', created_by: EU }], goal_entries: muitos, week_checks: notas },
      h2: { week_checks: notas },
      '': { week_checks: notas },
    };
    const pedidos: string[] = [];
    const p = await N.montarPacote(bancoFalso(porCasa, '', pedidos), (c: string) => bancoFalso(porCasa, c, pedidos), ['h1', 'h2'], EU);
    expect(p.contagem.registros).toBe(2300);
    expect(pedidos.filter(x => x.startsWith('h1:goal_entries'))).toEqual(['h1:goal_entries:0', 'h1:goal_entries:1000', 'h1:goal_entries:2000']);
    expect(p.contagem.notas_da_semana).toBe(1);
  });
});

describe('na tela', () => {
  it('a marca de levado vira texto simples', () => {
    expect(textoDoLevado({ nivo_levado_em: '2026-12-24T12:00:00Z' })).toBe('Levado para o Nivo em 24/12');
    expect(textoDoLevado({ nivo_levado_em: 'ontem' })).toBe('');
    expect(textoDoLevado(null)).toBe('');
  });
  it('a lista da tela cobre as partes do pacote', () => {
    expect(O_QUE_VAI_PARA_O_NIVO.join(' ')).toMatch(/hábitos[\s\S]*Tarefas, anotações, listas e compromissos[\s\S]*contas, gastos, bolsos e objetivos[\s\S]*semana/);
  });
});

describe('Abrir o Nivo leva tudo num toque (Marcel, 27/12/2026)', () => {
  it('quem ainda não levou abre o Trazer do Nivo; quem já levou abre o começo', () => {
    expect(abrirNivoEm('https://nivo.marcel-hrzn.workers.dev', '')).toBe('https://nivo.marcel-hrzn.workers.dev/homya/trazer');
    expect(abrirNivoEm('https://nivo.exemplo.app/', null)).toBe('https://nivo.exemplo.app/homya/trazer');
    expect(abrirNivoEm('https://nivo.marcel-hrzn.workers.dev', 'Levado para o Nivo em 24/12')).toBe('https://nivo.marcel-hrzn.workers.dev');
  });
});
