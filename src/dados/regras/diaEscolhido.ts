/* Outro dia no Hoje (Gus, 01/11): tocar num dia da semana do alto mostra como foi (dia que passou) ou o que espera você (dia que
   vem), sem sair do Hoje. Sem tela e sem rede (testado em __tests__/diaEscolhido.test.ts). Só o que é seu, como o Hoje:
   - que passou: o que você fez (tarefas concluídas, contas que você pagou, hábitos que você marcou) e o que ficou para fazer
     (tarefa que vencia naquele dia e continua aberta, com o compromisso do dia);
   - que vem: as tarefas do dia (com as próximas vezes das que se repetem), os compromissos, os filmes e as contas que vencem. */
import { diaLocal, mesChave, deYmd } from '@/lib/datas';
import { agendaDoDia, type ItemAgenda } from './tarefas';
import { contaNoMes, ehMinha, vencimento, type Compromisso, type Conclusao, type Conta, type Membro, type Pagamento, type Tarefa } from './hoje';

export type FeitoNoDia = {
  id: string;
  tipo: 'tarefa' | 'conta' | 'habito';
  titulo: string;
  hora: string | null;
  valor?: number | null;
};
export type ContaNoDia = {
  id: string;
  c: Conta;
  mes: string;
  titulo: string;
  valor: number | null;
};
export type Dia = {
  passou: boolean;
  feitos: FeitoNoDia[];
  itens: ItemAgenda[];
  contas: ContaNoDia[];
};

type Entrada = {
  id: string;
  goal_id: string;
  user_id: string;
  amount: number;
  on_day: string;
  created_at?: string | null;
};
type HabitoNome = { id: string; title: string };
type Filme = {
  id: string;
  title: string;
  session_at: string | null;
  runtime: number | null;
};
export type DadosDoDia = {
  tarefas: Tarefa[];
  conclusoes: Conclusao[];
  contas: Conta[];
  pagamentos: Pagamento[];
  compromissos: Compromisso[];
  membros: Membro[];
  habitos?: HabitoNome[];
  entradas?: Entrada[];
  filmes?: Filme[];
};

const hm = (iso: string) => {
  const d = new Date(iso);
  return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
};
const ehPaga = (p?: Pagamento) => !!p && p.paid !== false;

export function diaEscolhido(d: DadosDoDia, eu: string, dia: string, hoje: string): Dia {
  const passou = dia < hoje;
  const minhas = d.tarefas.filter(t => ehMinha(t, eu, d.membros));
  const itens = agendaDoDia(minhas, d.compromissos, dia, hoje, eu, d.filmes ?? []);
  if (passou) {
    const nomeConta = (id: string) => d.contas.find(c => c.id === id)?.title;
    const nomeHabito = (id: string) => d.habitos?.find(h => h.id === id)?.title;
    const feitos: FeitoNoDia[] = [
      ...d.conclusoes
        .filter(c => c.user_id === eu && c.completed_at && diaLocal(c.completed_at) === dia)
        .map(c => ({
          id: c.id,
          tipo: 'tarefa' as const,
          titulo: c.title,
          hora: hm(c.completed_at),
        })),
      ...d.pagamentos
        .filter(p => ehPaga(p) && p.paid_by === eu && p.paid_on === dia && nomeConta(p.bill_id))
        .map(p => ({
          id: p.id,
          tipo: 'conta' as const,
          titulo: nomeConta(p.bill_id)!,
          hora: null,
          valor: Number(p.amount),
        })),
      // um hábito por dia, mesmo com vários registros (o copo de água conta uma vez)
      ...[...new Set((d.entradas ?? []).filter(e => e.user_id === eu && e.on_day === dia && Number(e.amount) > 0).map(e => e.goal_id))]
        .filter(g => nomeHabito(g))
        .map(g => ({
          id: `h:${g}`,
          tipo: 'habito' as const,
          titulo: nomeHabito(g)!,
          hora: null,
        })),
    ].sort((a, b) => (a.hora ?? '99').localeCompare(b.hora ?? '99'));
    return { passou, feitos, itens, contas: [] };
  }
  /* as contas que vencem no dia: as suas (ou de ninguém), ainda não pagas */
  const k = mesChave(deYmd(dia));
  const contas: ContaNoDia[] = d.contas
    .filter(c => !(c.private && c.created_by && c.created_by !== eu))
    .filter(c => !c.assigned_to || c.assigned_to === eu || !d.membros.some(m => m.user_id === c.assigned_to))
    .filter(c => contaNoMes(c, k, d.pagamentos) && vencimento(c, k) === dia)
    .filter(c => !ehPaga(d.pagamentos.find(p => p.bill_id === c.id && String(p.month).slice(0, 10) === k)))
    .map(c => ({
      id: `${c.id}:${k}`,
      c,
      mes: k,
      titulo: c.title,
      valor: c.amount != null ? Number(c.amount) : null, // na que varia, o valor de costume
    }));
  return { passou, feitos: [], itens, contas };
}

/* a frase da capa: quanto foi feito (dia que passou) ou quanto espera você (dia que vem) */
export function resumoDoDiaEscolhido(D: Dia) {
  const n = (q: number, um: string, varios: string) => `${q} ${q === 1 ? um : varios}`;
  if (D.passou) {
    const ficou = D.itens.filter(i => i.tipo === 'tarefa').length;
    const titulo = D.feitos.length ? n(D.feitos.length, 'coisa feita', 'coisas feitas') : 'Nada marcado como feito';
    return {
      titulo,
      linha: ficou ? `${n(ficou, 'tarefa ficou', 'tarefas ficaram')} para fazer` : D.feitos.length ? 'Nada ficou para trás' : '',
    };
  }
  const q = D.itens.filter(i => i.tipo !== 'filme').length + D.contas.length;
  return {
    titulo: q ? n(q, 'coisa para fazer', 'coisas para fazer') : 'Nada marcado ainda',
    linha: D.contas.length ? n(D.contas.length, 'conta vence', 'contas vencem') : '',
  };
}
