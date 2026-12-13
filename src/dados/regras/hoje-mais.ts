/* O que entra no Hoje além das tarefas, contas e compromissos (testado em __tests__/ligacoes.test.tsx): o gasto do carro vencido ou de
   hoje (carVencidosHoje em js/carro.js do PWA) e o hábito que pede algo hoje (goalsForHome e goalForToday em js/home.js).
   O hábito cuja tarefa já está no Hoje não ganha outra linha: concluir a tarefa já marca o hábito (o sono e a dieta ficam,
   porque anotar a noite e a refeição não se fazem pela tarefa). */
import { carroDe, detalheDoItem, itensDo, proximaVez, valorDoItem, type Abastecimento, type Carro, type ItemCarro } from './carro';
import { doDia, mesmaTarefa, nomesDasTarefas, type Ctx } from './habitos';
import { meusAtivos, ordemDeHoje, pedeHoje } from './habitos/progresso';
import { alimentosTexto, cfgDieta, diaDeDieta, feitas } from './habitos/dieta';
import { minhaParte, proximas, type Filme, type ParteDoFilme } from './filmes';
import { previsao, proximaIda, quandoMercado, type DiaMercado, type ItemLista, type ultimosPrecos } from './compras';
import { vencimento, type Conclusao, type Conta, type Estado, type ItemHoje, type Membro, type Pagamento, type Tarefa } from './hoje';
import { brl, diaLocal, hora } from '@/lib/datas';
import { etapasDeHoje, progressoDoProjeto, projetosDe, textoDoPrazo } from './projetos';
import type { Entrada, Habito } from './habitos/base';

/* o carro da casa (o "só eu" de outra pessoa não), para quem cuida do dinheiro (o dependente não) */
export function carroNoHoje(cs: Carro[], ls: Abastecimento[], its: ItemCarro[], membros: Membro[], eu: string, hoje: string): ItemHoje[] {
  const c = carroDe(cs);
  if (!c || (c.private && c.created_by && c.created_by !== eu)) return [];
  if (membros.find(m => m.user_id === eu)?.role === 'dependent') return [];
  return itensDo(c, its)
    .map(it => ({ it, n: proximaVez(it, c, ls, its, hoje) }))
    .filter(x => x.n?.vence && x.n.dias != null && x.n.dias <= 0)
    .sort((a, b) => a.n!.vence!.localeCompare(b.n!.vence!))
    .map(({ it, n }) => {
      const [texto, estado] = detalheDoItem(it, n);
      const v = valorDoItem(it);
      return { tipo: 'carro', id: `carro:${it.id}`, titulo: it.title, detalhe: [texto, c.name || 'Carro'], estado, hora: null, it, valor: v || null };
    });
}

/* os hábitos que pedem algo hoje, na ordem da aba Eu, sem os que já estão no Hoje pela tarefa e sem o "Fiz hoje" já marcado
   (o de 5 vezes na semana feito hoje volta amanhã) */
export function habitosNoHoje(c: Ctx, tarefasDoHoje: Pick<Tarefa, 'title'>[]): ItemHoje[] {
  const pelaTarefa = (g: Ctx['habitos'][number]) =>
    !['sleep', 'diet'].includes(g.kind) && nomesDasTarefas(g).some(([n]) => tarefasDoHoje.some(t => mesmaTarefa(t.title, n)));
  return ordemDeHoje(
    meusAtivos(c).filter(g => pedeHoje(g, c) && !pelaTarefa(g) && !(g.kind === 'habit' && doDia(g, c))),
    c,
  ).map(g => ({ tipo: 'habito', id: `habito:${g.id}`, titulo: g.title, detalhe: [], estado: 'normal', hora: null, g }));
}

/* a sessão de filme de hoje (o PWA põe em Para hoje): com a hora, e "você vai?" enquanto você não respondeu; quem disse que não vai
   não vê a linha. A pergunta do sino fica só no sino (lista: true), para não contar duas vezes no Hoje */
export function filmesNoHoje(fs: Filme[], ps: ParteDoFilme[], eu: string, hoje: string, agora = Date.now()): ItemHoje[] {
  return proximas(fs, agora)
    .filter(m => diaLocal(m.session_at as string) === hoje && minhaParte(m, ps, eu)?.going !== false)
    .map(m => {
      const d = new Date(m.session_at as string);
      const h = `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
      const vai = minhaParte(m, ps, eu)?.going;
      return { tipo: 'filme', id: `filme:${m.id}`, titulo: m.title, detalhe: [hora(h), vai ? 'sessão' : 'você vai?'], estado: vai ? 'normal' : 'hoje', hora: h, ref: m.id };
    });
}

/* as refeições da dieta com horário que faltam hoje (agDiet do PWA): entram na ordem das horas; as sem horário ficam na linha da dieta */
export function refeicoesNoHoje(c: Ctx): ItemHoje[] {
  return meusAtivos(c)
    .filter(g => g.kind === 'diet' && diaDeDieta(cfgDieta(g), c.hoje))
    .flatMap(g => {
      const d = feitas(g, c);
      return cfgDieta(g)
        .meals.filter(m => /^\d{2}:\d{2}$/.test(m.at || '') && !d.includes(m.id))
        .map(m => ({ tipo: 'refeicao' as const, id: `refeicao:${g.id}:${m.id}`, titulo: m.n, detalhe: [hora(m.at), alimentosTexto(m)].filter(Boolean), estado: 'normal' as const, hora: m.at, g, m: m.id }));
    });
}

/* as refeições com horário que você já marcou hoje: saem do Hoje (refeicoesNoHoje) e contam como feitas no cartão Seu dia, para
   a barra não encolher ao marcar ("2 de 5" virava "2 de 4"; pente fino do Hoje, 13/12/2026) */
export function refeicoesFeitasHoje(c: Ctx): number {
  return meusAtivos(c)
    .filter(g => g.kind === 'diet' && diaDeDieta(cfgDieta(g), c.hoje))
    .reduce((n, g) => {
      const d = feitas(g, c);
      return n + cfgDieta(g).meals.filter(m => /^\d{2}:\d{2}$/.test(m.at || '') && d.includes(m.id)).length;
    }, 0);
}

/* os hábitos com registro seu hoje que já saíram do Hoje (o "Fiz hoje", o alvo do dia batido): contam como feitos no resumo da capa
   e ficam riscados no fim de "A qualquer hora" */
export function habitosFeitosHoje(c: Ctx, pendentes: ItemHoje[], feitasHoje: Conclusao[] = []) {
  const ainda = new Set(pendentes.map(i => (i.tipo === 'habito' || i.tipo === 'refeicao' ? i.g.id : '')));
  /* o hábito marcado por uma tarefa concluída hoje (Treino de pernas, Correr) já conta na conclusão: não conta duas vezes */
  const pelaConclusao = (g: Parameters<typeof nomesDasTarefas>[0]) => nomesDasTarefas(g).some(([n]) => feitasHoje.some(f => mesmaTarefa(f.title, n)));
  return meusAtivos(c).filter(g => !!doDia(g, c) && !ainda.has(g.id) && !pelaConclusao(g));
}

/* as contas que você pagou hoje e que estavam em "Para hoje" (venciam até hoje); a adiantada do mês que vem não conta */
export function contasPagasHoje(contas: Conta[], pagamentos: Pagamento[], eu: string | null, hoje: string) {
  return pagamentos.filter(p => {
    if (p.paid === false || p.paid_by !== eu || p.paid_on?.slice(0, 10) !== hoje) return false;
    const c = contas.find(x => x.id === p.bill_id);
    return !!c && vencimento(c, String(p.month).slice(0, 10)) <= hoje;
  }).length;
}

/* a linha do mercado (hojeMercadoHtml do PWA), só com a lista cheia: o dia ("Mercado amanhã"; o que passou, "era 18/10" em
   vermelho), quantos itens, quanto deve dar pelo último preço ("uns R$ 85") e quanto passa da verba, como na Lista de Compras.
   sobra: o que resta da verba (sobraDaVerba), ou null sem verba ou com ela escondida */
export function linhaDoMercado(m: DiaMercado, lista: ItemLista[], precos: ReturnType<typeof ultimosPrecos>, sobra: number | null, hoje: string) {
  const falta = lista.filter(i => !i.checked);
  if (!falta.length) return null;
  const prox = proximaIda(m, hoje),
    era = !prox && m.dia && m.dia < hoje ? m.dia : null;
  const quando = prox ? quandoMercado(prox, null, hoje).replace(/^(Hoje|Amanhã)$/, s => s.toLowerCase()) : '';
  const p = previsao(falta, precos),
    redondo = (v: number) => brl(Math.round(v)).replace(/,00$/, '');
  const acima = p.conhecidos && sobra != null ? Math.ceil(p.total - sobra) : 0;
  const alertas = [era ? `era ${era.slice(8, 10)}/${era.slice(5, 7)}` : '', acima > 0 ? `${redondo(acima)} acima do limite` : ''].filter(Boolean);
  /* no máximo 2 informações na linha (Gus, 26/10): com alerta, o alerta e quantos itens; sem, quantos itens e quanto deve dar */
  const n = `${falta.length} ${falta.length === 1 ? 'item' : 'itens'}`;
  const detalhe = alertas.length ? [...alertas, n].slice(0, 2) : [p.conhecidos ? `${n} · uns ${redondo(p.total)}` : n];
  return { titulo: quando ? `Mercado ${quando}` : 'Mercado', detalhe, estado: (alertas.length ? 'atrasado' : 'normal') as Estado };
}

/* as etapas de projeto que vencem hoje ou já venceram, suas ou sem quem faz (Gus, 25/10): "Para hoje" com o nome do projeto e,
   na vencida, "venceu 20/10" em vermelho */
export function etapasNoHoje(gs: Habito[], eu: string, hoje: string, es: Entrada[], cs: Conclusao[]): ItemHoje[] {
  /* a ligada a uma tarefa fica de fora: a tarefa já está em Tarefas (e no Hoje) e, concluída, marca a etapa sozinha */
  return etapasDeHoje(gs, eu, hoje, es, cs)
    .filter(({ x }) => x.link?.k !== 'task')
    .map(({ g, x, atrasada }) => ({
    tipo: 'etapa',
    id: `etapa:${g.id}:${x.id}`,
    titulo: x.t,
    detalhe: atrasada ? [textoDoPrazo(x.d, hoje), g.title] : [g.title],
    estado: atrasada ? 'atrasado' : 'normal',
    hora: null,
    g,
    x,
  }));
}

/* as etapas que você marcou hoje à mão (a feita pela tarefa ligada já conta na conclusão) */
export function etapasFeitasHoje(gs: Habito[], eu: string, hoje: string, es: Entrada[], cs: Conclusao[]) {
  return projetosDe(gs, eu).reduce((n, g) => n + progressoDoProjeto(g, es, cs).etapas.filter(({ st }) => !!st && !st.sozinha && st.uid === eu && st.dia === hoje).length, 0);
}
