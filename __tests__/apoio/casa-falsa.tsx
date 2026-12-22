/* Uma casa de mentira para os testes das ligações: o DadosProvider de verdade, com um banco na memória no lugar do Supabase
   e a fila de verdade (as regras de fila-regras.ts) sem a rede. O teste faz o que a pessoa faz (anotar, finalizar, concluir),
   confere o que entrou na fila e, com enviar(), aplica a fila no banco falso e relê, como o app faz quando a fila esvazia.
   As funções do banco (complete_task, finish_purchase) não existem aqui: cada teste diz o que o banco faz com `funcoes`,
   copiando o que a migração do casa-em-dia faz. */
import { act, type ReactNode } from 'react';
import { createRoot } from 'test-renderer';

import { enfileirar, ehRpc, type Op } from '../../src/dados/fila-regras';

type Linha = Record<string, any>;
export type Banco = Record<string, Linha[]>;
export type Funcao = (args: Linha, b: Banco, eu: string) => unknown;

/* o que o teste e os mocks dividem (jest.mock só enxerga variáveis que começam com "mock") */
export const mockEstado = {
  banco: {} as Banco,
  fila: [] as Op[],
  canais: [] as { table?: string; filter?: string }[],
  eu: 'eu',
  casa: 'casa-1',
  n: 0,
};

jest.mock('../../src/dados/fila', () => {
  const { enfileirar } = jest.requireActual('../../src/dados/fila-regras');
  const em = () => new Date().toISOString();
  return {
    gravarLinha: (t: string, m: Linha, op: Linha, casa: string | null) => {
      mockEstado.fila = enfileirar(mockEstado.fila, { t, m, ...op, casa, em: em() });
    },
    chamarFuncao: (rpc: string, args: Linha, casa: string | null) => {
      mockEstado.fila = enfileirar(mockEstado.fila, { rpc, args, casa, em: em() });
    },
    /* o tempo do cronômetro: aqui a conclusão ainda não tem o id do banco, então vai pela função, como no app sem a cópia */
    anotarMinutos: (cid: string, min: number, casa: string | null) => {
      mockEstado.fila = enfileirar(mockEstado.fila, { rpc: 'set_completion_minutes', args: { p_completion_id: cid, p_minutes: min }, casa, em: em() });
    },
    tirarDaFila: (achar: (o: Op) => boolean) => {
      const i = mockEstado.fila.findIndex(achar);
      if (i < 0) return false;
      mockEstado.fila = mockEstado.fila.filter((_, j) => j !== i);
      return true;
    },
    novoId: () => `id-${++mockEstado.n}`,
    ouvirFila: (f: (e: { pendentes: number }) => void) => {
      f({ pendentes: 0 });
      return () => {};
    },
    carregarFila: async () => {},
    liberarFila: () => {},
    enviar: async () => {},
    quandoRecusar: () => {},
    tirarTocadas: () => [],
  };
});

/* o Supabase: cada pedido devolve a tabela inteira (os filtros não importam aqui); a compra vem com os itens dela */
jest.mock('../../src/dados/supabase', () => {
  const ler = (t: string) => {
    const b = mockEstado.banco;
    const rows = b[t] ?? [];
    if (t === 'purchases') return rows.map(p => ({ ...p, purchase_items: (b.purchase_items ?? []).filter(i => i.purchase_id === p.id) }));
    return rows;
  };
  const consulta = (t: string) => {
    let um = false;
    const q: any = new Proxy(
      {},
      {
        get(_, k) {
          if (k === 'then') return (ok: (r: unknown) => void) => ok({ data: um ? (ler(t)[0] ?? null) : ler(t), error: null, status: 200 });
          if (k === 'maybeSingle' || k === 'single') return () => ((um = true), q);
          return () => q;
        },
      },
    );
    return q;
  };
  const canal: any = {
    on: (_: string, o: { table?: string; filter?: string }) => (mockEstado.canais.push(o), canal),
    subscribe: () => canal,
  };
  const supabase = {
      from: consulta,
      rpc: () => Promise.resolve({ data: null, error: null }),
      channel: () => canal,
      removeChannel: () => {},
      auth: { getSession: async () => ({ data: { session: null } }) },
  };
  return { configurado: true, definirCasaDoAparelho: () => {}, supabase, solto: supabase };
});

jest.mock('../../src/dados/sessao', () => ({
  useSessao: () => ({ sessao: { user: { id: mockEstado.eu } }, casa: { id: mockEstado.casa, name: 'Casa' } }),
}));
jest.mock('../../src/lib/guardado', () => ({ ler: async (_: string, p: unknown) => p, gravar: async () => true }));
jest.mock('../../src/dados/cotacao', () => ({ useCotacao: () => null }));

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

/* os valores padrão das colunas no banco (o insert do app não manda o que o banco já preenche) */
const PADRAO: Record<string, Linha> = {
  tasks: { status: 'open', assigned_to: null, completed_by: null, completed_at: null, subtasks: null },
  shopping_items: { checked: false, checked_at: null, price: null, brand: null },
  bills: { assigned_to: null, split: null, yearly: false, category: null },
  events: { end_day: null, yearly: false },
};

/* aplica a fila no banco falso: as linhas como o PostgREST faria, e as funções pelo que o teste disse */
function aplicar(funcoes: Record<string, Funcao>) {
  const b = mockEstado.banco;
  const casa = (o: Op) => (o.casa ? { household_id: o.casa } : {});
  const bate = (r: Linha, m: Linha) => Object.entries(m).every(([k, v]) => r[k] === v);
  const chamadas: { rpc: string; args: Linha }[] = [];
  for (const o of mockEstado.fila) {
    if (ehRpc(o)) {
      chamadas.push({ rpc: o.rpc, args: o.args });
      funcoes[o.rpc]?.(o.args, b, mockEstado.eu);
      continue;
    }
    const t = (b[o.t] ??= []);
    if (o.ins) {
      const row: Linha = { ...PADRAO[o.t], ...casa(o), created_at: new Date().toISOString(), ...o.ins, ...o.m };
      const i = o.up ? t.findIndex(r => o.up!.split(',').every(k => r[k] === row[k])) : -1;
      if (i >= 0) t[i] = row;
      else t.push(row);
    } else if (o.del) b[o.t] = t.filter(r => !bate(r, o.m));
    else t.forEach(r => bate(r, o.m) && Object.assign(r, o.patch));
  }
  mockEstado.fila = [];
  return chamadas;
}

/* abre a casa com o que o banco tem e devolve o que o teste usa. `usar` roda dentro do provider (useCompras, useNotas…) */
export async function abrirCasa<T extends Record<string, unknown>>(
  banco: Banco,
  usar: () => T = () => ({}) as T,
  funcoes: Record<string, Funcao> = {},
) {
  const { DadosProvider, useDados } = jest.requireActual('../../src/dados/dados') as typeof import('../../src/dados/dados');
  mockEstado.banco = JSON.parse(JSON.stringify(banco));
  mockEstado.fila = [];
  mockEstado.canais = [];
  mockEstado.n = 0;
  const agora = { atual: null as (ReturnType<typeof useDados> & T) | null };
  function Sonda() {
    agora.atual = { ...useDados(), ...usar() };
    return null;
  }
  const raiz = createRoot();
  const Arvore = ({ children }: { children: ReactNode }) => <DadosProvider>{children}</DadosProvider>;
  await act(async () => {
    raiz.render(
      <Arvore>
        <Sonda />
      </Arvore>,
    );
  });
  const casa = {
    get c() {
      return agora.atual!;
    },
    get d() {
      return agora.atual!.dados;
    },
    /* tudo, inclusive o que é só da pessoa e o Homya só da casa não mostra (DEC-M-228) */
    get tudo() {
      return agora.atual!.dadosInteiros;
    },
    get fila() {
      return mockEstado.fila;
    },
    get banco() {
      return mockEstado.banco;
    },
    get canais() {
      return mockEstado.canais;
    },
    /* um toque: roda e deixa o React redesenhar */
    async fazer<R>(f: () => R) {
      let r!: R;
      await act(async () => {
        r = f();
      });
      return r;
    },
    /* a internet voltou: a fila vai ao banco e o app relê */
    async enviar() {
      const chamadas = aplicar(funcoes);
      await act(async () => {
        await agora.atual!.recarregar();
      });
      return chamadas;
    },
    async fechar() {
      await act(async () => raiz.unmount());
    },
  };
  return casa;
}

/* as tabelas que a fila vai tocar, sem repetir */
export const tabelasDa = (fila: Op[]) => [...new Set(fila.map(o => (ehRpc(o) ? `rpc:${o.rpc}` : o.t)))];
export { enfileirar };
