/* Baixar meus dados (exportData do PWA, portabilidade da LGPD): um arquivo com os dados da casa aberta e do perfil.
   O que é "Só eu" de outra pessoa não entra; os seus gastos, contas e hábitos entram. */
import type { Compra, ItemCompra, ItemLista } from './compras';
import type { Gasto } from './dinheiro';
import type { Entrada, Habito } from './habitos';
import type { Conclusao, Conta, Tarefa } from './hoje';

type Base = {
  versao: string;
  email: string | null;
  eu: string;
  casas: { name: string; member_count?: number | null; id: string }[];
  casaId: string | null;
  membros: { user_id: string; display_name: string; avatar?: string | null }[];
  tarefas: Tarefa[];
  conclusoes: Conclusao[];
  compras: ItemLista[];
  idas: Compra[];
  itensIdas: ItemCompra[];
  contas: Conta[];
  gastos: Gasto[];
  habitos: Habito[];
  entradas: Entrada[];
  /* o lado pessoal que o Homya só da casa não mostra mais (DEC-M-228): vai no arquivo para levar ao Nivo */
  notas?: Linha[];
  outros?: Linha[];
  objetivos?: Linha[];
  carros?: Linha[];
  abastecimentos?: Linha[];
};
type Linha = { private?: boolean | null; created_by?: string | null; user_id?: string | null; [k: string]: unknown };
const pegar = <T extends object>(xs: T[], ks: string[]) => xs.map(r => Object.fromEntries(ks.filter(k => k in r).map(k => [k, (r as Record<string, unknown>)[k]])));

export function meusDados(b: Base, agora = new Date()) {
  const casa = b.casas.find(c => c.id === b.casaId);
  const eu = b.membros.find(m => m.user_id === b.eu);
  const meu = <T extends { private?: boolean | null }>(x: T, dono: string | null | undefined) => !x.private || dono === b.eu;
  return {
    gerado_em: agora.toISOString(),
    app: 'Homya',
    versao: b.versao,
    conta: { email: b.email, apelido: eu?.display_name ?? null, avatar: eu?.avatar ?? null },
    casas: b.casas.map(c => ({ nome: c.name, pessoas: c.member_count ?? null, ativa: c.id === b.casaId })),
    casa_ativa: { nome: casa?.name ?? null, membros: b.membros.map(m => ({ apelido: m.display_name, avatar: m.avatar ?? null })) },
    tarefas: pegar(b.tarefas.filter(t => meu(t, t.created_by)), ['title', 'due_date', 'due_time', 'recurrence_days', 'points', 'status', 'completed_at', 'created_at']),
    conclusoes: pegar(b.conclusoes.filter(c => !c.private || c.user_id === b.eu), ['title', 'points', 'on_time', 'completed_at', 'minutes']),
    lista_de_compras: pegar(b.compras, ['title', 'quantity', 'brand', 'checked', 'price', 'created_at']),
    compras: b.idas.map(p => ({ data: p.purchased_on, local: p.store, total: p.total, itens: pegar(b.itensIdas.filter(i => i.purchase_id === p.id), ['title', 'quantity', 'brand', 'price']) })),
    contas: pegar(b.contas.filter(c => meu(c, c.created_by)), ['title', 'amount', 'due_day', 'recurring', 'variable', 'installments', 'category', 'created_at']),
    gastos: pegar(b.gastos.filter(g => meu(g, g.user_id)), ['title', 'amount', 'category', 'day', 'created_at']),
    habitos: b.habitos
      .filter(h => h.created_by === b.eu)
      .map(h => ({ nome: h.title, tipo: h.kind, alvo: h.target, unidade: h.unit, criado_em: h.created_at, registros: pegar(b.entradas.filter(e => e.goal_id === h.id && e.user_id === b.eu), ['on_day', 'amount', 'note']) })),
    anotacoes: pegar((b.notas ?? []).filter(n => meu(n, n.created_by ?? n.user_id)), ['body', 'folder', 'items', 'private', 'pinned', 'due_on', 'created_at']),
    outras_listas: pegar((b.outros ?? []).filter(o => meu(o, o.created_by)), ['list', 'title', 'quantity', 'checked', 'private', 'created_at']),
    objetivos: pegar((b.objetivos ?? []).filter(o => o.created_by === b.eu), ['title', 'kind', 'target', 'due', 'private', 'created_at']),
    carros: pegar((b.carros ?? []).filter(c => meu(c, c.created_by)), ['name', 'kind', 'private', 'created_at']),
    abastecimentos: pegar((b.abastecimentos ?? []).filter(a => a.created_by === b.eu || a.paid_by === b.eu), ['on_day', 'amount', 'km', 'fuel', 'price', 'full_tank']),
  };
}
