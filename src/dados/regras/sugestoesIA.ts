/* Sugestões no Hoje (Gus 04/12, próximo lote da IA): até 3 coisas que a IA pode resolver agora, montadas aqui a partir dos dados da casa
   (sem chamar a IA e sem custo). Cada uma é uma frase curta e um pedido pronto: o toque abre o chat com o pedido já enviado.
   Só aparece para quem tem a IA liberada (a flag homya_2). Sem tela e sem rede: conferido em __tests__/sugestoes-ia.test.ts. */
import { contaNoMes, vencimento, venceu, type Conta, type Membro, type Pagamento, type Tarefa } from './hoje';

export type SugestaoIA = { id: string; frase: string; acao: string; pedido: string };
type Entrada = { contas: Conta[]; pagamentos: Pagamento[]; tarefas: Tarefa[]; membros: Membro[]; compras: { checked?: boolean | null }[] };

const somar = (d: string, n: number) => { const x = new Date(`${d}T12:00:00Z`); x.setUTCDate(x.getUTCDate() + n); return x.toISOString().slice(0, 10); };
const paga = (c: Conta, k: string, ps: Pagamento[]) => ps.some(p => p.bill_id === c.id && String(p.month).slice(0, 10) === k && p.paid);

export function sugestoesDaIA(d: Entrada, eu: string, hoje: string, sozinho: boolean): SugestaoIA[] {
  const r: SugestaoIA[] = [];
  const k = `${hoje.slice(0, 8)}01`;
  const amanha = somar(hoje, 1);

  /* a conta que vence hoje ou amanhã e ainda não foi paga (a primeira; com mais, diz quantas) */
  /* no último dia do mês, amanhã já é do mês seguinte: olha os dois meses, cada um com os pagamentos dele */
  const meses = [...new Set([k, `${amanha.slice(0, 8)}01`])];
  const vencendo = meses
    .flatMap(m => d.contas.filter(c => contaNoMes(c, m, d.pagamentos) && !paga(c, m, d.pagamentos)).map(c => ({ c, dia: vencimento(c, m) })))
    .filter(x => x.dia === hoje || x.dia === amanha)
    .sort((a, b) => a.dia.localeCompare(b.dia));
  if (vencendo.length) {
    const { c, dia } = vencendo[0];
    const quando = dia === hoje ? 'hoje' : 'amanhã';
    r.push(vencendo.length === 1
      ? { id: 'conta', frase: `${c.title} vence ${quando}`, acao: 'Já paguei', pedido: `Já paguei a conta ${c.title}` }
      : { id: 'conta', frase: `${vencendo.length} contas vencem até amanhã`, acao: 'Ver', pedido: 'Quais contas vencem até amanhã e quem paga cada uma?' });
  }

  /* três ou mais tarefas atrasadas: a IA espalha pela semana */
  const atrasadas = d.tarefas.filter(t => venceu(t, hoje) && (!t.private || t.created_by === eu));
  if (atrasadas.length >= 3) {
    r.push({ id: 'atrasadas', frase: `${atrasadas.length} tarefas atrasadas`, acao: 'Reorganizar', pedido: 'Reorganiza minhas tarefas atrasadas pelos próximos dias' });
  }

  /* com mais gente: as tarefas da casa que se repetem e não têm dono */
  if (!sozinho && d.membros.length > 1) {
    const semDono = d.tarefas.filter(t => t.status === 'open' && !t.private && !t.assigned_to && t.recurrence_days);
    if (semDono.length >= 2) r.push({ id: 'dono', frase: `${semDono.length} tarefas da casa sem dono`, acao: 'Dividir', pedido: 'Divide as tarefas da casa sem dono entre a gente' });
  }

  /* a casa ainda sem contas: a IA cadastra pela frase */
  if (!d.contas.length) r.push({ id: 'sem-contas', frase: 'A casa ainda não tem contas', acao: 'Cadastrar', pedido: 'Quero cadastrar as contas fixas da casa' });

  /* a lista de compras grande: a IA confere e ajuda a planejar a ida */
  const naLista = d.compras.filter(i => !i.checked).length;
  if (naLista >= 8) r.push({ id: 'lista', frase: `${naLista} itens na lista de compras`, acao: 'Planejar', pedido: 'Organiza a lista de compras para a ida ao mercado' });

  return r.slice(0, 3);
}

/* As sugestões do chat quando a última resposta não trouxe próximos pedidos (Gus 05/12: "são sempre as mesmas?"): primeiro os pedidos
   do que está acontecendo (os mesmos do cartão do Hoje), depois os de costume conforme a hora e o que a casa tem. Até 4, sem repetir. */
export function sugestoesDoChat(d: Entrada, eu: string, hoje: string, sozinho: boolean, hora: number): string[] {
  const doDia = sugestoesDaIA(d, eu, hoje, sozinho).map(x => x.pedido);
  const naLista = d.compras.filter(i => !i.checked).length;
  const deCostume = [
    hora >= 18 ? 'O que tenho amanhã?' : 'O que falta hoje?',
    naLista ? 'O que falta comprar?' : 'Põe leite e café na lista',
    d.contas.length ? 'Quanto falta pagar este mês?' : 'Me lembra de pagar a luz dia 10',
    hora >= 18 ? 'O que falta hoje?' : 'O que tenho amanhã?',
  ];
  return [...new Set([...doDia, ...deCostume])].slice(0, 4);
}

/* o que a resposta traz, embaixo de cada sugestão da conversa vazia (redesenho aprovado pelo Gus em 10/12/2026, print 6-ia):
   a pessoa sabe antes de tocar se vem uma proposta para ajustar, um comparativo, um gráfico ou um formulário pronto */
export function tipoDaSugestao(t: string): string | null {
  const x = t.toLowerCase();
  if (/^conta |\bconta de |lembr|me avisa/.test(x)) return 'Formulário pronto';
  if (/rotina|dividi|divide|reveza|tarefas|limpeza/.test(x)) return 'Proposta que você ajusta';
  if (/mais barat|compar|qual mercado|onde .*compr/.test(x)) return 'Comparativo';
  if (/quanto (gast|falta)|gastamos|gastei|este mês|mês passado/.test(x)) return 'Gráfico com explicação';
  if (/lista|compra/.test(x)) return 'Lista pronta';
  return null;
}
