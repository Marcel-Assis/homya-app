/* O cartão de sugestão da IA logo abaixo do cartão principal de cada tela (lugar escolhido pelo Gus em 10/12/2026) (Gus 10/12/2026: "esses cartões da IA sugerindo ficaram muito bons"; EST-31 em
   docs/product/estrategia.md, prints em project-files/estrategia/prints-gpt-seda/ia-*.png). Montado aqui, por regras, com os dados que
   o app já tem: aparecer não gasta pedido; só o toque manda o pedido à IA. Um cartão por tela, o mais urgente; "Agora não" esconde
   aquele caso por 30 dias. Cada caso tem o fato (o que a pessoa já vê na casa) e a oferta (o que a IA faz), separados para o Grátis
   sem pedidos virar convite do Plus mostrando o que perde. Sem tela e sem rede: conferido em __tests__/cartao-da-ia.test.ts. */
import { somarDias, somarMeses } from '@/lib/datas';
import type { Compromisso, Conclusao, Conta, Membro, Pagamento, Tarefa } from './hoje';
import { contaNoMes, venceu, vencimento } from './hoje';
import type { Comodo } from './casa';
import type { Frequente, ItemCompra, ItemLista, Compra } from './compras';

export type TelaDoCartao = 'hoje' | 'casa' | 'financas' | 'compras' | 'pessoal';
export type CartaoDaIA = {
  /* o caso (o "Agora não" guarda este id) */
  id: string;
  /* quanto pede atenção: menor vem antes (sem ele, 50; a ordem de entrada desempata) */
  urgencia?: number;
  titulo: string;
  fato: string;
  oferta: string;
  botao: string;
  /* a ideia numa pergunta curta, para a linha da Mya nas abas (DEC-M-131) */
  pergunta: string;
  pedido: string;
};

type HabitoSimples = { id: string; title: string; kind: string; status: string; created_by: string; created_at: string };
type EntradaSimples = { goal_id: string; user_id: string; on_day: string };
type GastoSimples = { title: string; day: string; bill_id: string | null; user_id: string; amount?: number; category?: string | null };
type ItemCarroSimples = { title: string; active: boolean | null; every_months: number | null; hist: { d: string }[] | null };
export type EntradaDoCartao = {
  tarefas: Tarefa[];
  conclusoes: Conclusao[];
  contas: Conta[];
  pagamentos: Pagamento[];
  membros: Membro[];
  compras: ItemLista[];
  frequentes: Frequente[];
  idas: Compra[];
  itensIdas: ItemCompra[];
  gastos: GastoSimples[];
  habitos: HabitoSimples[];
  entradas: EntradaSimples[];
  /* do que já é calculado nas telas: as dívidas abertas e os objetivos de guardar fora do ritmo */
  dividas: { titulo: string; resta: number }[];
  guardarAtrasado: { titulo: string }[];
  /* o resto da casa, para os casos de cada seção (Gus 10/12/2026: "as dicas precisam abranger todos os tipos de dados e situações").
     Opcionais: o caso que depende de um deles só aparece quando a tela mandou */
  compromissos?: Compromisso[];
  /* os limites por tipo de gasto do plano do dinheiro (money_plan.l) */
  limites?: Record<string, number>;
  mercado?: { verba: number | null; dia: string | null };
  itensCarro?: ItemCarroSimples[];
  filmes?: { watched_on: string | null; session_at: string | null }[];
  comodos?: Comodo[];
  /* o mês como Finanças mostra (totalDoMes): a renda, a sobra e o total de cada tipo de gasto */
  mes?: { renda: number; sobra: number; tipos: Record<string, number>; nome?: string; sobraMensal?: number };
  /* quantos objetivos de juntar dinheiro a pessoa tem */
  guardando?: number;
};

const brl = (v: number) => 'R$ ' + Math.round(v).toLocaleString('pt-BR');
const norm = (t: string) => t.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim();
const primeiro = (n: string) => n.trim().split(/\s+/)[0];
const ASSINATURAS = /netflix|spotify|prime video|amazon prime|disney|hbo|\bmax\b|globoplay|youtube|deezer|apple|icloud|paramount|crunchyroll|google one|chatgpt/;
const comodoDe = (t: Tarefa) => {
  const o = (t.opts ?? {}) as { c?: unknown; cs?: unknown };
  return Array.isArray(o.cs) && o.cs.length ? (o.cs as string[]) : o.c ? [String(o.c)] : [];
};
const mmdd = (d: string) => d.slice(5, 10);
const e = (xs: string[]) => (xs.length <= 1 ? xs.join('') : `${xs.slice(0, -1).join(', ')} e ${xs[xs.length - 1]}`);

/** Os casos da tela, do mais urgente ao menos. */
export function casosDaTela(tela: TelaDoCartao, d: EntradaDoCartao, eu: string, hoje: string, sozinho: boolean, hora: number): CartaoDaIA[] {
  const casa = !sozinho && d.membros.length > 1;
  const daCasa = d.tarefas.filter(t => t.status === 'open' && !t.private);
  const repetemDaCasa = daCasa.filter(t => !!t.recurrence_days);
  const r: CartaoDaIA[] = [];
  const add = (c: CartaoDaIA) => r.push(c);
  const desde = (dias: number) => somarDias(hoje, -dias);

  if (tela === 'hoje') {
    /* a mesma tarefa da casa que sempre atrasa (3 vezes ou mais em 30 dias) e ninguém reveza */
    if (casa) {
      const atrasos = new Map<string, number>();
      d.conclusoes.filter(c => c.task_id && c.on_time === false && c.completed_at.slice(0, 10) >= desde(30)).forEach(c => atrasos.set(c.task_id!, (atrasos.get(c.task_id!) ?? 0) + 1));
      const pior = daCasa
        .filter(t => t.recurrence_days && !(Array.isArray(t.opts?.r) && (t.opts!.r as unknown[]).length >= 2) && (atrasos.get(t.id) ?? 0) >= 3)
        .sort((a, b) => (atrasos.get(b.id) ?? 0) - (atrasos.get(a.id) ?? 0))[0];
      if (pior)
        add({
          id: `h-atrasa-${pior.id}`,
          titulo: 'Automatize com a Mya',
          fato: `${pior.title} atrasou ${atrasos.get(pior.id)} vezes este mês.`,
          oferta: 'A Mya monta um revezamento entre vocês e avisa de quem é a vez.',
          botao: 'Montar revezamento',
          pergunta: `${pior.title} vive atrasando. Quer que eu monte um revezamento?`,
          pedido: `Monta um revezamento da tarefa "${pior.title}" entre a gente`,
        });
    }
    const atrasadas = d.tarefas.filter(t => venceu(t, hoje) && (!t.private || t.created_by === eu) && (!t.assigned_to || t.assigned_to === eu));
    if (atrasadas.length >= 3)
      add({
        id: 'h-atrasadas',
        titulo: 'Reorganize com a Mya',
        fato: `Você tem ${atrasadas.length} tarefas atrasadas.`,
        oferta: 'A Mya espalha pelos próximos dias, sem lotar nenhum.',
        botao: 'Reorganizar',
        pergunta: `Quer que eu espalhe as ${atrasadas.length} atrasadas pelos próximos dias?`,
        pedido: 'Reorganiza minhas tarefas atrasadas pelos próximos dias',
      });
    const doDia = d.tarefas.filter(t => t.status === 'open' && t.due_date === hoje && (!t.private || t.created_by === eu) && (!t.assigned_to || t.assigned_to === eu));
    if (doDia.length >= 8)
      add({
        id: 'h-lotado',
        titulo: 'Alivie o dia com a Mya',
        fato: `Seu dia tem ${doDia.length} tarefas.`,
        oferta: 'A Mya passa o que pode esperar para outros dias.',
        botao: 'Aliviar o dia',
        pergunta: `Seu dia tem ${doDia.length} tarefas. Quer que eu alivie?`,
        pedido: 'Meu dia está cheio. Passa o que pode esperar para os próximos dias',
      });
    if (!d.tarefas.some(t => t.recurrence_days && t.status === 'open'))
      add({
        id: 'h-rotina',
        titulo: 'Organize com a Mya',
        fato: 'Você ainda não tem nada que se repete.',
        oferta: 'A Mya monta uma rotina simples da casa, que você ajusta antes de aplicar.',
        botao: 'Montar rotina',
        pergunta: 'Quer que eu monte uma rotina simples da casa?',
        pedido: 'Monta uma rotina simples para a casa',
      });
  }

  if (tela === 'casa') {
    if (casa) {
      /* quem fez quanto nos últimos 7 dias (só o que é da casa) */
      const semana = d.conclusoes.filter(c => !c.private && c.completed_at.slice(0, 10) >= desde(7));
      if (semana.length >= 6) {
        const por = new Map<string, number>();
        semana.forEach(c => por.set(c.user_id, (por.get(c.user_id) ?? 0) + 1));
        const [quem, n] = [...por.entries()].sort((a, b) => b[1] - a[1])[0];
        const p = Math.round((n / semana.length) * 100);
        const nome = quem === eu ? null : d.membros.find(m => m.user_id === quem)?.display_name;
        if (p >= 65)
          add({
            id: 'c-desigual',
            titulo: 'Organize com a Mya',
            fato: `${nome ? `${primeiro(nome)} fez` : 'Você fez'} ${p}% das tarefas da casa nesta semana.`,
            oferta: 'A Mya sugere uma divisão mais justa, pelo tempo de cada um.',
            botao: 'Revisar divisão',
            pergunta: 'A divisão da semana ficou desigual. Quer que eu ajuste?',
            pedido: 'Revisa a divisão das tarefas da casa para ficar mais justa',
          });
      }
      const semDono = repetemDaCasa.filter(t => !t.assigned_to && !(Array.isArray(t.opts?.r) && (t.opts!.r as unknown[]).length));
      if (semDono.length >= 2)
        add({
          id: 'c-sem-dono',
          titulo: 'Organize com a Mya',
          fato: `${semDono.length} tarefas da casa não têm dono.`,
          oferta: 'A Mya divide entre vocês, equilibrando quem já faz mais.',
          botao: 'Dividir',
          pergunta: `Quer que eu divida as ${semDono.length} tarefas sem dono?`,
          pedido: 'Divide as tarefas da casa sem dono entre a gente',
        });
      /* quem mora junto e ainda não tem tarefa nem fez nenhuma em 14 dias */
      const parado = d.membros.find(
        m => m.user_id !== eu && m.role !== 'dependent' && !daCasa.some(t => t.assigned_to === m.user_id) && !d.conclusoes.some(c => c.user_id === m.user_id && c.completed_at.slice(0, 10) >= desde(14)),
      );
      if (parado && repetemDaCasa.length >= 3)
        add({
          id: `c-sem-tarefa-${parado.user_id}`,
          titulo: 'Organize com a Mya',
          fato: `${primeiro(parado.display_name)} ainda não tem tarefa na casa.`,
          oferta: `A Mya passa algumas para ${primeiro(parado.display_name)}, sem pesar para ninguém.`,
          botao: 'Dividir',
          pergunta: `Quer que eu passe algumas tarefas para ${primeiro(parado.display_name)}?`,
          pedido: `Passa algumas tarefas da casa para ${primeiro(parado.display_name)}`,
        });
    }
    /* a tarefa da casa que se repete e ninguém faz há duas semanas */
    const esquecida = repetemDaCasa.filter(t => t.due_date <= desde(14)).sort((a, b) => a.due_date.localeCompare(b.due_date))[0];
    if (esquecida)
      add({
        id: `c-parada-${esquecida.id}`,
        titulo: 'Organize com a Mya',
        fato: `${esquecida.title} está parada há ${Math.round((Date.parse(hoje) - Date.parse(esquecida.due_date)) / 864e5)} dias.`,
        oferta: 'A Mya põe de volta na semana, num dia que dá.',
        botao: 'Pôr de volta',
        pergunta: `${esquecida.title} está parada. Quer que eu ponha de volta na semana?`,
        pedido: `A tarefa "${esquecida.title}" está parada. Põe de volta num dia bom desta semana`,
      });
    if (!repetemDaCasa.length)
      add({
        id: 'c-limpeza',
        titulo: 'Organize com a Mya',
        fato: 'A casa ainda não tem rotina de limpeza.',
        oferta: 'A Mya monta uma que não deixa acumular, com o tempo de cada tarefa.',
        botao: 'Montar rotina',
        pergunta: 'Quer que eu monte uma rotina de limpeza?',
        pedido: 'Monta uma rotina de limpeza para a casa',
      });
  }

  if (tela === 'financas') {
    const div = [...d.dividas].sort((a, b) => a.resta - b.resta)[0];
    if (div)
      add({
        id: 'f-divida',
        titulo: 'Planeje com a Mya',
        fato: `Faltam ${brl(div.resta)} para quitar ${div.titulo}.`,
        oferta: 'A Mya mostra quanto adiantar por mês para acabar antes, sem apertar o mês.',
        botao: 'Ver como adiantar',
        pergunta: `Quer ver quanto adiantar para quitar ${div.titulo} antes?`,
        pedido: `Quanto preciso adiantar por mês para quitar ${div.titulo} antes?`,
      });
    /* o gasto anotado à mão que aparece em 3 meses dos últimos 4 e não é conta */
    const meses = new Map<string, { titulo: string; meses: Set<string> }>();
    d.gastos
      .filter(g => !g.bill_id && g.user_id === eu && g.day >= desde(122))
      .forEach(g => {
        const k = norm(g.title);
        if (!k) return;
        const x = meses.get(k) ?? { titulo: g.title.trim(), meses: new Set<string>() };
        x.meses.add(g.day.slice(0, 7));
        meses.set(k, x);
      });
    const contas = new Set(d.contas.map(c => norm(c.title)));
    const repete = [...meses.values()].filter(x => x.meses.size >= 3 && !contas.has(norm(x.titulo))).sort((a, b) => b.meses.size - a.meses.size)[0];
    if (repete)
      add({
        id: `f-repete-${norm(repete.titulo)}`,
        titulo: 'Automatize com a Mya',
        fato: `${repete.titulo} aparece todo mês nos gastos.`,
        oferta: 'A Mya transforma em conta do mês, para entrar na previsão e avisar antes.',
        botao: 'Virar conta',
        pergunta: `${repete.titulo} sai todo mês. Quer que eu vire uma conta?`,
        pedido: `"${repete.titulo}" aparece todo mês nos meus gastos. Transforma numa conta do mês`,
      });
    if (!d.contas.length)
      add({
        id: 'f-sem-contas',
        titulo: 'Automatize com a Mya',
        fato: 'A casa ainda não tem contas.',
        oferta: 'Diga as contas numa frase e a Mya cadastra todas, com o dia e quem paga.',
        botao: 'Cadastrar contas',
        pergunta: 'Quer cadastrar as contas da casa numa frase?',
        pedido: 'Quero cadastrar as contas fixas da casa',
      });
  }

  if (tela === 'compras') {
    const naLista = new Set(d.compras.filter(i => !i.checked).map(i => norm(i.title)));
    /* o que a casa compra quase toda semana e ainda não repete sozinho */
    const semana = d.frequentes.filter(f => f.uses >= 4 && !f.repeat_days && !naLista.has(norm(f.title))).sort((a, b) => b.uses - a.uses).slice(0, 2);
    if (semana.length)
      add({
        id: `co-semana-${semana.map(f => norm(f.title)).join('-')}`,
        titulo: 'Automatize com a Mya',
        fato: `${e(semana.map(f => f.title))} ${semana.length > 1 ? 'entram' : 'entra'} na lista quase toda semana.`,
        oferta: `A Mya põe ${semana.length > 1 ? 'os dois' : 'na lista'} sozinha, no dia certo.`,
        botao: 'Automatizar',
        pergunta: `Quer que eu ponha ${e(semana.map(f => f.title))} na lista toda semana?`,
        pedido: `Põe ${e(semana.map(f => f.title))} para repetir na lista toda semana`,
      });
    /* o preço que mais subiu entre as duas últimas compras do mesmo item */
    const dia = new Map(d.idas.map(c => [c.id, c.purchased_on]));
    const porItem = new Map<string, { titulo: string; v: { dia: string; p: number }[] }>();
    d.itensIdas.forEach(i => {
      if (!i.price || i.price <= 0) return;
      const k = norm(i.title), dd = dia.get(i.purchase_id);
      if (!k || !dd) return;
      const x = porItem.get(k) ?? { titulo: i.title.trim(), v: [] };
      x.v.push({ dia: dd, p: i.price });
      porItem.set(k, x);
    });
    const subiu = [...porItem.values()]
      .map(x => {
        const v = [...x.v].sort((a, b) => b.dia.localeCompare(a.dia));
        return v.length >= 2 && v[0].dia >= desde(30) && v[0].dia !== v[1].dia ? { titulo: x.titulo, p: v[0].p / v[1].p - 1 } : null;
      })
      .filter((x): x is { titulo: string; p: number } => !!x && x.p >= 0.15)
      .sort((a, b) => b.p - a.p)[0];
    if (subiu)
      add({
        id: `co-preco-${norm(subiu.titulo)}`,
        titulo: 'Economize com a Mya',
        fato: `${subiu.titulo} subiu ${Math.round(subiu.p * 100)}% desde a compra anterior.`,
        oferta: 'A Mya compara os mercados onde vocês já compraram e diz onde está mais em conta.',
        botao: 'Comparar preços',
        pergunta: `${subiu.titulo} subiu. Quer saber onde está mais barato?`,
        pedido: `Onde o ${subiu.titulo} está mais barato nas nossas compras?`,
      });
    const quantos = d.compras.filter(i => !i.checked).length;
    if (quantos >= 8)
      add({
        id: 'co-organizar',
        titulo: 'Organize com a Mya',
        fato: `A lista tem ${quantos} itens.`,
        oferta: 'A Mya confere o que falta, junta o que repete e diz quanto deve dar.',
        botao: 'Organizar a lista',
        pergunta: 'Quer que eu organize a lista para o mercado?',
        pedido: 'Organiza a lista de compras para a ida ao mercado',
      });
    if (!quantos && d.frequentes.length >= 3)
      add({
        id: 'co-vazia',
        titulo: 'Planeje com a Mya',
        fato: 'A lista está vazia.',
        oferta: 'A Mya monta com o que vocês costumam comprar.',
        botao: 'Montar a lista',
        pergunta: 'Quer que eu monte a lista com o de sempre?',
        pedido: 'Monta a lista de compras com o que a gente costuma comprar',
      });
  }

  if (tela === 'pessoal') {
    const meus = d.habitos.filter(h => h.created_by === eu && h.status === 'active' && (h.kind === 'habit' || h.kind === 'count' || h.kind === 'gym'));
    const dias = (h: HabitoSimples) => new Set(d.entradas.filter(x => x.goal_id === h.id && x.user_id === eu).map(x => x.on_day.slice(0, 10)));
    /* a sequência de 3 dias ou mais que acaba hoje se nada for feito (só de tarde em diante) */
    if (hora >= 16) {
      const risco = meus.find(h => {
        const ds = dias(h);
        return !ds.has(hoje) && [1, 2, 3].every(n => ds.has(somarDias(hoje, -n)));
      });
      if (risco)
        add({
          id: `p-sequencia-${risco.id}`,
          titulo: 'Não perca a sequência',
          fato: `Sua sequência de ${risco.title} acaba hoje se ficar sem registro.`,
          oferta: 'A Mya acha um horário livre na sua noite e põe um lembrete.',
          botao: 'Achar um horário',
          pergunta: `Sua sequência de ${risco.title} acaba hoje. Quer um lembrete?`,
          pedido: `Acha um horário hoje à noite para ${risco.title} e me lembra`,
        });
    }
    const parado = meus.find(h => h.created_at.slice(0, 10) <= desde(10) && ![...dias(h)].some(x => x >= desde(7)));
    if (parado)
      add({
        id: `p-parado-${parado.id}`,
        titulo: 'Recomece com a Mya',
        fato: `${parado.title} está sem registro há mais de uma semana.`,
        oferta: 'A Mya ajusta para um começo menor, que caiba na sua rotina.',
        botao: 'Ajustar',
        pergunta: `${parado.title} parou. Quer recomeçar com algo menor?`,
        pedido: `"${parado.title}" parou faz uma semana. Ajusta para um começo menor que caiba na minha rotina`,
      });
    const g = d.guardarAtrasado[0];
    if (g)
      add({
        id: 'p-guardar',
        titulo: 'Planeje com a Mya',
        fato: `${g.titulo} está um pouco atrás do ritmo.`,
        oferta: 'A Mya mostra onde dá para tirar um pouco no mês para voltar ao ritmo.',
        botao: 'Ver onde tirar',
        pergunta: `${g.titulo} está atrás do ritmo. Quer ver onde tirar?`,
        pedido: `"${g.titulo}" está atrás do ritmo. Onde dá para tirar dinheiro este mês para voltar ao ritmo?`,
      });
  }

  /* ---------- os casos novos de cada seção (Gus 10/12/2026: "abranger todos os tipos de dados e nuances") ---------- */
  const amanha = somarDias(hoje, 1);
  const mes = `${hoje.slice(0, 8)}01`;
  const minhas = (t: Tarefa) => t.status === 'open' && (!t.private || t.created_by === eu) && (!t.assigned_to || t.assigned_to === eu);
  const doDiaTodo = d.tarefas.filter(t => minhas(t) && t.due_date === hoje);
  const comps = d.compromissos ?? [];
  const meusComps = comps.filter(c => !c.private || c.created_by === eu);
  const pagoNoMes = (c: Conta, k: string) => d.pagamentos.some(p => p.bill_id === c.id && String(p.month).slice(0, 10) === k && p.paid !== false);
  const contasVisiveis = d.contas.filter(c => !c.private || c.created_by === eu);

  if (tela === 'hoje') {
    /* as contas que vencem nos próximos 7 dias e ainda não foram pagas */
    const vencendo = contasVisiveis.filter(c => contaNoMes(c, mes, d.pagamentos) && !pagoNoMes(c, mes) && vencimento(c, mes) >= hoje && vencimento(c, mes) <= somarDias(hoje, 7));
    if (vencendo.length >= 2) {
      const total = vencendo.reduce((s, c) => s + (Number(c.amount) || 0), 0);
      add({
        id: `h-contas-semana-${mes}`,
        urgencia: 20,
        titulo: 'Planeje com a Mya',
        fato: `${vencendo.length} contas vencem nesta semana${total ? `, uns ${brl(total)}` : ''}.`,
        oferta: 'A Mya põe um lembrete na véspera de cada uma e diz quem paga qual.',
        botao: 'Lembrar das contas',
        pergunta: `${vencendo.length} contas vencem nesta semana. Quer um lembrete de cada?`,
        pedido: 'Quais contas vencem nesta semana? Me lembra de cada uma na véspera e diz quem paga',
      });
    }
    /* um compromisso hoje com o dia já cheio de tarefas */
    const compHoje = meusComps.find(c => c.on_day.slice(0, 10) === hoje);
    if (compHoje && doDiaTodo.length >= 4)
      add({
        id: `h-compromisso-${compHoje.id}`,
        urgencia: 30,
        titulo: 'Organize com a Mya',
        fato: `Hoje tem ${compHoje.title}${compHoje.at_time ? ` às ${compHoje.at_time.slice(0, 5)}` : ''} e mais ${doDiaTodo.length} tarefas.`,
        oferta: 'A Mya passa para outro dia o que não cabe em volta do compromisso.',
        botao: 'Encaixar o dia',
        pergunta: `Hoje tem ${compHoje.title}. Quer que eu encaixe o resto do dia?`,
        pedido: `Hoje tenho "${compHoje.title}". Passa para outro dia as tarefas que não cabem`,
      });
    /* amanhã cedo: lembrar na noite antes */
    const cedo = meusComps.find(c => c.on_day.slice(0, 10) === amanha && !!c.at_time && c.at_time < '09:00');
    if (cedo && hora >= 12)
      add({
        id: `h-cedo-${cedo.id}`,
        urgencia: 35,
        titulo: 'Prepare com a Mya',
        fato: `Amanhã tem ${cedo.title} às ${cedo.at_time!.slice(0, 5)}.`,
        oferta: 'A Mya põe um lembrete hoje à noite e lista o que deixar pronto.',
        botao: 'Preparar',
        pergunta: `Amanhã cedo tem ${cedo.title}. Quer que eu ajude a deixar tudo pronto?`,
        pedido: `Amanhã cedo tenho "${cedo.title}". Me lembra hoje à noite e lista o que deixar pronto`,
      });
    /* aniversário (compromisso que repete todo ano) nos próximos 7 dias */
    const aniv = meusComps.find(c => c.yearly && [...Array(8).keys()].some(n => mmdd(somarDias(hoje, n)) === mmdd(c.on_day)));
    if (aniv)
      add({
        id: `h-aniversario-${aniv.id}-${hoje.slice(0, 4)}`,
        urgencia: 40,
        titulo: 'Lembre com a Mya',
        fato: `${aniv.title} é em breve.`,
        oferta: 'A Mya põe um lembrete para o presente e anota na lista o que precisar.',
        botao: 'Lembrar do presente',
        pergunta: `${aniv.title} é em breve. Quer um lembrete do presente?`,
        pedido: `"${aniv.title}" é nesta semana. Me lembra de comprar um presente uns dias antes`,
      });
    /* o carro: o cuidado que vence (pelos meses desde a última vez) */
    const carro = (d.itensCarro ?? [])
      .filter(i => i.active !== false && i.every_months && (i.hist ?? []).length)
      .map(i => ({ i, vence: somarDias(somarMeses(`${[...(i.hist ?? [])].sort((a, b) => b.d.localeCompare(a.d))[0].d.slice(0, 7)}-01`, i.every_months!), 0) }))
      .filter(x => x.vence <= somarDias(hoje, 15))[0];
    if (carro)
      add({
        id: `h-carro-${norm(carro.i.title)}-${carro.vence.slice(0, 7)}`,
        urgencia: 45,
        titulo: 'Agende com a Mya',
        fato: `${carro.i.title} do carro vence ${carro.vence <= hoje ? 'agora' : 'nas próximas semanas'}.`,
        oferta: 'A Mya marca num dia livre da sua agenda.',
        botao: 'Marcar',
        pergunta: `${carro.i.title} do carro está vencendo. Quer que eu marque?`,
        pedido: `${carro.i.title} do carro está vencendo. Marca um dia livre para eu levar`,
      });
    /* muita tarefa sem hora */
    const semHora = doDiaTodo.filter(t => !t.due_time);
    if (semHora.length >= 5 && doDiaTodo.length < 8)
      add({
        id: 'h-sem-hora',
        urgencia: 60,
        titulo: 'Organize com a Mya',
        fato: `${semHora.length} tarefas de hoje estão sem horário.`,
        oferta: 'A Mya dá um horário para cada uma, encaixando no seu dia.',
        botao: 'Dar horários',
        pergunta: 'Quer que eu dê um horário para as tarefas de hoje?',
        pedido: 'Dá um horário para as minhas tarefas de hoje, encaixando no meu dia',
      });
    /* o dia livre e a semana cheia: adiantar */
    const semana = d.tarefas.filter(t => minhas(t) && t.due_date > hoje && t.due_date <= somarDias(hoje, 7) && !t.recurrence_days);
    if (!doDiaTodo.length && hora < 14 && semana.length >= 4)
      add({
        id: `h-adiantar-${hoje}`,
        urgencia: 70,
        titulo: 'Adiante com a Mya',
        fato: `Hoje está livre e a semana tem ${semana.length} tarefas.`,
        oferta: 'A Mya traz para hoje as que mais aliviam os próximos dias.',
        botao: 'Adiantar',
        pergunta: 'Seu dia está livre. Quer adiantar algo da semana?',
        pedido: 'Meu dia está livre. Traz para hoje as tarefas da semana que mais aliviam os próximos dias',
      });
  }

  if (tela === 'casa') {
    if (casa) {
      /* a carga desigual pelo que cada um tem para fazer (não pelo que fez) */
      const por = new Map<string, number>();
      repetemDaCasa.filter(t => t.assigned_to).forEach(t => por.set(t.assigned_to!, (por.get(t.assigned_to!) ?? 0) + 1));
      const meu = por.get(eu) ?? 0;
      const outro = d.membros.filter(m => m.user_id !== eu && m.role !== 'dependent').map(m => ({ m, n: por.get(m.user_id) ?? 0 })).sort((a, b) => a.n - b.n)[0];
      if (outro && meu >= 4 && meu >= 2 * Math.max(1, outro.n))
        add({
          id: 'c-carga',
          urgencia: 25,
          titulo: 'Equilibre com a Mya',
          fato: `Você tem ${meu} tarefas fixas e ${primeiro(outro.m.display_name)}, ${outro.n}.`,
          oferta: 'A Mya reparte de novo, pelo tempo de cada tarefa.',
          botao: 'Equilibrar',
          pergunta: 'As tarefas fixas estão desiguais. Quer que eu reparta?',
          pedido: 'Reparte as tarefas fixas da casa de um jeito mais equilibrado, pelo tempo de cada uma',
        });
      /* outra pessoa com várias atrasadas: trocar, sem cobrar */
      const atrasoDe = d.membros
        .filter(m => m.user_id !== eu)
        .map(m => ({ m, n: daCasa.filter(t => t.assigned_to === m.user_id && venceu(t, hoje)).length }))
        .sort((a, b) => b.n - a.n)[0];
      if (atrasoDe && atrasoDe.n >= 3)
        add({
          id: `c-atrasos-${atrasoDe.m.user_id}`,
          urgencia: 35,
          titulo: 'Reorganize com a Mya',
          fato: `${primeiro(atrasoDe.m.display_name)} está com ${atrasoDe.n} tarefas atrasadas.`,
          oferta: 'A Mya sugere novos dias ou uma troca, sem cobrar ninguém.',
          botao: 'Reorganizar',
          pergunta: `${primeiro(atrasoDe.m.display_name)} está com atrasadas. Quer que eu sugira novos dias?`,
          pedido: `${primeiro(atrasoDe.m.display_name)} está com tarefas atrasadas. Sugere novos dias ou uma troca justa`,
        });
      /* criança ou dependente na casa sem tarefa */
      const crianca = d.membros.find(m => m.role === 'dependent' && !daCasa.some(t => t.assigned_to === m.user_id));
      if (crianca)
        add({
          id: `c-crianca-${crianca.user_id}`,
          urgencia: 65,
          titulo: 'Organize com a Mya',
          fato: `${primeiro(crianca.display_name)} ainda não tem tarefa.`,
          oferta: 'A Mya sugere tarefas que combinam com a idade, com pontos para ganhar.',
          botao: 'Sugerir tarefas',
          pergunta: `Quer ideias de tarefas para ${primeiro(crianca.display_name)}?`,
          pedido: `Sugere tarefas da casa para ${primeiro(crianca.display_name)}, que combinem com a idade`,
        });
      /* filmes guardados e nenhuma sessão marcada */
      const filmes = (d.filmes ?? []).filter(f => !f.watched_on && !f.session_at);
      if (filmes.length >= 3 && !(d.filmes ?? []).some(f => f.session_at && f.session_at.slice(0, 10) >= hoje))
        add({
          id: 'c-filmes',
          urgencia: 80,
          titulo: 'Planeje com a Mya',
          fato: `Vocês têm ${filmes.length} filmes para assistir.`,
          oferta: 'A Mya escolhe um que combina com todo mundo e põe na agenda do fim de semana.',
          botao: 'Escolher filme',
          pergunta: 'Quer que eu escolha um filme para o fim de semana?',
          pedido: 'Escolhe um dos nossos filmes para assistir e põe na agenda do fim de semana',
        });
    }
    /* o cômodo que nenhuma tarefa fixa cuida */
    /* com 1 ou 2 limpezas fixas nem a "rotina de limpeza" nem esta apareciam, e a Casa ficava com a Cozinha e o resto parado
       (Gus 21/12/2026: "só veio a cozinha", "podia abrir pela Mya os cômodos"). Vários sem nada viram um pedido só */
    if (d.comodos && repetemDaCasa.length >= 1) {
      const cuidados = new Set(repetemDaCasa.flatMap(comodoDe));
      const semTodos = d.comodos.filter(c => !cuidados.has(c.id) && !cuidados.has(c.n));
      const sem = semTodos.length === 1 ? semTodos[0] : null;
      if (semTodos.length > 1) {
        const nomes = semTodos.map(c => c.n);
        const lista = nomes.length > 3 ? `${nomes.slice(0, 2).join(', ')} e mais ${nomes.length - 2}` : `${nomes.slice(0, -1).join(', ')} e ${nomes[nomes.length - 1]}`;
        add({
          id: 'c-comodos',
          urgencia: 60,
          titulo: 'Organize com a Mya',
          fato: `${lista} não têm limpeza fixa.`,
          oferta: 'A Mya monta a limpeza de cada cômodo e encaixa na rotina.',
          botao: 'Montar limpeza',
          pergunta: `${lista} estão sem limpeza. Quer que eu monte a de cada um?`,
          pedido: `Monta uma limpeza fixa para cada um destes cômodos, com o cômodo em cada tarefa, e encaixa na rotina da casa: ${nomes.join(', ')}`,
        });
      }
      if (sem)
        add({
          id: `c-comodo-${sem.id}`,
          urgencia: 60,
          titulo: 'Organize com a Mya',
          fato: `${sem.n} não tem nenhuma limpeza fixa.`,
          oferta: `A Mya cria a limpeza de ${sem.n.toLowerCase()} e encaixa na rotina.`,
          botao: 'Criar limpeza',
          pergunta: `Quer que eu crie uma limpeza fixa para ${sem.n.toLowerCase()}?`,
          pedido: `Cria uma limpeza fixa para ${sem.n} e encaixa na rotina da casa`,
        });
    }
    /* tarefa grande sem passos */
    const grande = repetemDaCasa.find(t => /faxina|geral|limpeza pesada|arrumar a casa/i.test(t.title) && !(t.subtasks ?? []).length);
    if (grande)
      add({
        id: `c-passos-${grande.id}`,
        urgencia: 70,
        titulo: 'Organize com a Mya',
        fato: `${grande.title} é grande e não tem passos.`,
        oferta: 'A Mya quebra em passos e diz quem faz cada um.',
        botao: 'Criar passos',
        pergunta: `Quer que eu quebre ${grande.title} em passos?`,
        pedido: `Quebra a tarefa "${grande.title}" em passos e divide quem faz cada um`,
      });
  }

  if (tela === 'financas') {
    /* atrasadas deste mês */
    const atrasadas = contasVisiveis.filter(c => contaNoMes(c, mes, d.pagamentos) && !pagoNoMes(c, mes) && vencimento(c, mes) < hoje);
    if (atrasadas.length >= 2)
      add({
        id: `f-atrasadas-${mes}`,
        urgencia: 10,
        titulo: 'Organize com a Mya',
        fato: `${atrasadas.length} contas passaram do vencimento.`,
        oferta: 'A Mya monta a ordem de pagar, pelo valor e pela data, e lembra quem paga.',
        botao: 'Ver a ordem',
        pergunta: `${atrasadas.length} contas atrasaram. Quer ver a ordem de pagar?`,
        pedido: 'Tenho contas atrasadas. Monta a ordem de pagar e lembra quem paga cada uma',
      });
    /* o limite de um tipo de gasto quase no fim: o mesmo total de cada tipo que Finanças mostra (contas, gastos, mercado e carro) */
    const lim = d.limites ?? {};
    const estouro = d.mes && !d.mes.nome
      ? Object.entries(lim)
          .filter(([, v]) => v > 0)
          .map(([cat, v]) => ({ cat, v, g: d.mes!.tipos[cat] ?? 0 }))
          .filter(x => x.g >= x.v * 0.9)
          .sort((a, b) => b.g / b.v - a.g / a.v)[0]
      : undefined;
    if (estouro)
      add({
        id: `f-limite-${norm(estouro.cat)}-${mes}`,
        urgencia: 15,
        titulo: 'Ajuste com a Mya',
        fato: `${estouro.cat} já usou ${Math.round((estouro.g / estouro.v) * 100)}% do limite do mês.`,
        oferta: 'A Mya mostra onde dá para segurar até o fim do mês.',
        botao: 'Ver onde segurar',
        pergunta: `${estouro.cat} está quase no limite. Quer ver onde segurar?`,
        pedido: `${estouro.cat} está quase no limite do mês. Onde dá para segurar até o fim do mês?`,
      });
    /* a sobra do mês como Finanças calcula (contas na parte de cada um, gastos, mercado e carro) */
    if (d.mes) {
      const { renda, sobra } = d.mes;
      /* o mês e o bolso abertos em Finanças (o mesmo cálculo da tela); nome = outro mês aberto (a reserva só no mês de hoje) */
      /* a reserva olha o que sobra todo mês: o menor entre este mês e o próximo (a conta que começa no mês que vem já conta) */
      const sobraMensal = d.mes.sobraMensal ?? sobra;
      if (!renda && d.contas.length >= 2)
        add({
          id: 'f-sem-renda',
          urgencia: 40,
          titulo: 'Planeje com a Mya',
          fato: 'O Homya ainda não sabe a sua renda.',
          oferta: 'Diga quanto entra e a Mya calcula quanto sobra no mês, já com as contas.',
          botao: 'Contar a renda',
          pergunta: 'Quer contar sua renda para ver quanto sobra?',
          pedido: 'Quero contar a minha renda para ver quanto sobra no mês',
        });
      else if (renda && sobra < 0)
        add({
          id: `f-aperto-${mes}`,
          urgencia: 12,
          titulo: 'Planeje com a Mya',
          fato: d.mes.nome ? `${d.mes.nome[0].toUpperCase()}${d.mes.nome.slice(1)} fecha ${brl(-sobra)} acima da sua renda.` : `O mês fecha ${brl(-sobra)} acima da sua renda.`,
          oferta: 'A Mya mostra o que dá para adiar, dividir ou cortar.',
          botao: 'Ver saídas',
          pergunta: 'O mês vai fechar no vermelho. Quer ver o que dá para fazer?',
          pedido: d.mes.nome ? `Em ${d.mes.nome} os gastos vão passar da minha renda. O que dá para adiar, dividir ou cortar?` : 'Este mês vai passar da minha renda. O que dá para adiar, dividir ou cortar?',
        });
      else if (renda && !d.guardando && !d.mes.nome && sobraMensal >= renda * 0.2)
        add({
          id: 'f-reserva',
          urgencia: 75,
          titulo: 'Guarde com a Mya',
          fato: `Devem sobrar uns ${brl(sobraMensal)} por mês, já com as contas.`,
          oferta: 'A Mya monta uma reserva que cabe no mês, com quanto guardar e até quando.',
          botao: 'Montar reserva',
          pergunta: `Sobram uns ${brl(sobraMensal)} por mês. Quer começar uma reserva?`,
          pedido: 'Quero começar uma reserva. Monta um plano que caiba no meu mês',
        });
    }
    /* contas da casa sem quem paga */
    if (casa) {
      const semQuem = d.contas.filter(c => !c.private && c.active && c.recurring && !c.assigned_to && !(c.split && Array.isArray(c.split.parts) && c.split.parts.length));
      if (semQuem.length >= 2)
        add({
          id: 'f-quem-paga',
          urgencia: 45,
          titulo: 'Divida com a Mya',
          fato: `${semQuem.length} contas da casa não dizem quem paga.`,
          oferta: 'A Mya define quem paga cada uma, pelo jeito de dividir da casa.',
          botao: 'Definir',
          pergunta: `Quer que eu defina quem paga as ${semQuem.length} contas sem dono?`,
          pedido: 'Define quem paga cada conta da casa que está sem ninguém',
        });
    }
    /* conta que varia: a média dos últimos meses */
    const variavel = contasVisiveis.find(c => c.variable && contaNoMes(c, mes, d.pagamentos) && !pagoNoMes(c, mes) && d.pagamentos.filter(p => p.bill_id === c.id && p.paid !== false).length >= 3);
    if (variavel)
      add({
        id: `f-variavel-${variavel.id}-${mes}`,
        urgencia: 55,
        titulo: 'Preveja com a Mya',
        fato: `${variavel.title} muda todo mês.`,
        oferta: 'A Mya calcula a média dos últimos meses e põe na previsão.',
        botao: 'Prever valor',
        pergunta: `${variavel.title} muda todo mês. Quer que eu preveja o valor?`,
        pedido: `Calcula a média da conta "${variavel.title}" nos últimos meses e põe na previsão deste mês`,
      });
    /* conta de todo ano chegando: guardar aos poucos */
    const anual = contasVisiveis.find(c => c.yearly && c.active && c.amount && (() => {
      for (let n = 1; n <= 3; n++) if (contaNoMes(c, somarMeses(mes, n), d.pagamentos)) return true;
      return false;
    })());
    if (anual)
      add({
        id: `f-anual-${anual.id}-${hoje.slice(0, 4)}`,
        urgencia: 50,
        titulo: 'Planeje com a Mya',
        fato: `${anual.title} vem aí, uns ${brl(Number(anual.amount))}.`,
        oferta: 'A Mya divide em quanto guardar por mês até vencer.',
        botao: 'Guardar aos poucos',
        pergunta: `${anual.title} vem aí. Quer guardar um pouco por mês?`,
        pedido: `"${anual.title}" vence nos próximos meses. Quanto guardar por mês até lá?`,
      });
    /* assinaturas somadas */
    const ass = [...new Set([...d.contas.filter(c => c.active).map(c => c.title), ...d.gastos.filter(g => g.day >= desde(62)).map(g => g.title)].filter(t => ASSINATURAS.test(norm(t))).map(t => t.trim()))];
    if (ass.length >= 3)
      add({
        id: 'f-assinaturas',
        urgencia: 65,
        titulo: 'Economize com a Mya',
        fato: `Você tem ${ass.length} assinaturas, como ${e(ass.slice(0, 2))}.`,
        oferta: 'A Mya soma quanto vão por ano e mostra quais dá para pausar.',
        botao: 'Somar assinaturas',
        pergunta: 'Quer ver quanto as assinaturas custam por ano?',
        pedido: 'Soma quanto gasto por ano com assinaturas e mostra quais dá para pausar',
      });
    /* o tipo de gasto que subiu muito em relação aos 3 meses antes */
    const porCat = (de: string, ate: string) => {
      const m = new Map<string, number>();
      d.gastos.filter(g => g.category && g.day >= de && g.day < ate).forEach(g => m.set(g.category!, (m.get(g.category!) ?? 0) + (Number(g.amount) || 0)));
      return m;
    };
    const agora = porCat(mes, somarMeses(mes, 1)), antes = porCat(somarMeses(mes, -3), mes);
    const subiu = [...agora.entries()].map(([cat, v]) => ({ cat, v, media: (antes.get(cat) ?? 0) / 3 })).filter(x => x.media >= 50 && x.v >= x.media * 1.3).sort((a, b) => b.v / b.media - a.v / a.media)[0];
    if (subiu)
      add({
        id: `f-subiu-${norm(subiu.cat)}-${mes}`,
        urgencia: 30,
        titulo: 'Entenda com a Mya',
        fato: `${subiu.cat} está ${Math.round((subiu.v / subiu.media - 1) * 100)}% acima do normal neste mês.`,
        oferta: 'A Mya mostra o que puxou para cima e como voltar ao normal.',
        botao: 'Ver o que subiu',
        pergunta: `${subiu.cat} subiu neste mês. Quer ver o que puxou?`,
        pedido: `Por que ${subiu.cat} subiu tanto neste mês? O que puxou para cima?`,
      });
  }

  if (tela === 'compras') {
    /* a verba do mercado quase no fim */
    const verba = d.mercado?.verba;
    if (verba) {
      const gasto = d.idas.filter(c => c.purchased_on >= mes).reduce((s, c) => s + (Number(c.total) || 0), 0);
      if (gasto >= verba * 0.8)
        add({
          id: `co-verba-${mes}`,
          urgencia: 15,
          titulo: 'Ajuste com a Mya',
          fato: `O mercado já usou ${Math.round((gasto / verba) * 100)}% do limite do mês.`,
          oferta: 'A Mya deixa na lista só o que precisa agora, para caber no que sobrou.',
          botao: 'Ajustar a lista',
          /* a mesma palavra do cartão do Mercado: "passou" quando passou, a % quando ainda cabe (DEC-M-180) */
          pergunta: gasto >= verba ? 'O mercado passou do limite do mês. Quer ajustar a lista?' : `O mercado já usou ${Math.round((gasto / verba) * 100)}% do limite. Quer ajustar a lista?`,
          pedido: 'O mercado está quase no limite do mês. Ajusta a lista para caber no que sobrou',
        });
    }
    /* o carrinho que ficou sem fechar */
    const noCarrinho = d.compras.filter(i => i.checked && i.checked_at && i.checked_at.slice(0, 10) < hoje);
    if (noCarrinho.length >= 3)
      add({
        id: `co-carrinho-${hoje}`,
        urgencia: 20,
        titulo: 'Finalize com a Mya',
        fato: `${noCarrinho.length} itens ficaram no carrinho desde a última ida.`,
        oferta: 'A Mya registra a compra e guarda os preços para comparar depois.',
        botao: 'Registrar compra',
        pergunta: 'Ficaram itens no carrinho. Quer registrar a compra?',
        pedido: 'Registra a compra com os itens que estão no carrinho',
      });
    /* lojas diferentes: onde sai mais em conta */
    const lojas = new Set(d.idas.filter(c => c.store && c.purchased_on >= desde(60)).map(c => norm(c.store!)));
    if (lojas.size >= 2 && d.itensIdas.some(i => i.price))
      add({
        id: 'co-lojas',
        urgencia: 55,
        titulo: 'Economize com a Mya',
        fato: `Vocês compraram em ${lojas.size} mercados nos últimos 2 meses.`,
        oferta: 'A Mya compara os preços dos mesmos itens e diz onde a lista sai mais barata.',
        botao: 'Comparar mercados',
        pergunta: 'Quer saber em qual mercado a lista sai mais barata?',
        pedido: 'Compara os mercados onde a gente comprou e diz onde a nossa lista sai mais barata',
      });
    /* sem dia de mercado */
    if (d.mercado && !d.mercado.dia && d.idas.length >= 3)
      add({
        id: 'co-dia',
        urgencia: 60,
        titulo: 'Planeje com a Mya',
        fato: 'O mercado ainda não tem um dia certo.',
        oferta: 'A Mya vê o dia que vocês mais vão e marca o lembrete com a lista pronta.',
        botao: 'Marcar o dia',
        pergunta: 'Quer que eu marque um dia fixo para o mercado?',
        pedido: 'Vê o dia da semana que a gente mais vai ao mercado e marca um lembrete fixo',
      });
    /* cardápio da semana (sem dieta montada) */
    const temDieta = d.habitos.some(h => h.kind === 'diet' && h.status === 'active');
    if (!temDieta && d.idas.length >= 2)
      add({
        id: 'co-cardapio',
        urgencia: 85,
        titulo: 'Planeje com a Mya',
        fato: 'A semana ainda não tem cardápio.',
        oferta: 'A Mya monta o cardápio com o que vocês costumam comprar e põe o que falta na lista.',
        botao: 'Montar cardápio',
        pergunta: 'Quer que eu monte o cardápio da semana?',
        pedido: 'Monta o cardápio da semana com o que a gente costuma comprar e põe o que falta na lista',
      });
  }

  if (tela === 'pessoal') {
    const ativos = d.habitos.filter(h => h.created_by === eu && h.status === 'active') as (HabitoSimples & { cfg?: Record<string, unknown> | null })[];
    /* treino sem plano de exercícios */
    const treino = ativos.find(h => h.kind === 'gym' && !(Array.isArray(h.cfg?.plan) && (h.cfg!.plan as unknown[]).length));
    if (treino)
      add({
        id: `p-treino-${treino.id}`,
        urgencia: 40,
        titulo: 'Monte com a Mya',
        fato: `${treino.title} ainda não tem os exercícios.`,
        oferta: 'A Mya monta o treino da semana, com séries e dias, do seu nível.',
        botao: 'Montar treino',
        pergunta: `Quer que eu monte o treino ${treino.title}?`,
        pedido: `Monta o meu treino "${treino.title}" da semana, com séries e dias`,
      });
    /* dieta sem refeições */
    const dieta = ativos.find(h => h.kind === 'diet' && !(Array.isArray(h.cfg?.meals) && (h.cfg!.meals as unknown[]).length));
    if (dieta)
      add({
        id: `p-dieta-${dieta.id}`,
        urgencia: 40,
        titulo: 'Monte com a Mya',
        fato: `${dieta.title} ainda não tem refeições.`,
        oferta: 'A Mya monta as refeições do dia e põe o que falta na lista de compras.',
        botao: 'Montar refeições',
        pergunta: `Quer que eu monte as refeições de ${dieta.title}?`,
        pedido: `Monta as refeições da minha dieta "${dieta.title}" e põe o que falta na lista`,
      });
    /* a sequência boa: subir um pouco o desafio */
    const firme = ativos.find(h => {
      const ds = new Set(d.entradas.filter(x => x.goal_id === h.id && x.user_id === eu).map(x => x.on_day.slice(0, 10)));
      return [0, 1, 2, 3, 4, 5, 6].every(n => ds.has(somarDias(hoje, -n)) || (n === 0 && ds.has(somarDias(hoje, -7))));
    });
    if (firme)
      add({
        id: `p-subir-${firme.id}-${hoje.slice(0, 7)}`,
        urgencia: 80,
        titulo: 'Evolua com a Mya',
        fato: `${firme.title} está firme há uma semana.`,
        oferta: 'A Mya sobe um pouco o desafio, sem perder o ritmo.',
        botao: 'Subir um pouco',
        pergunta: `${firme.title} está firme. Quer subir um pouco o desafio?`,
        pedido: `"${firme.title}" está firme há uma semana. Sobe um pouco o desafio sem perder o ritmo`,
      });
    /* semana pessoal cheia de compromissos */
    const semanaComps = comps.filter(c => c.created_by === eu && c.on_day.slice(0, 10) >= hoje && c.on_day.slice(0, 10) <= somarDias(hoje, 7));
    if (semanaComps.length >= 4)
      add({
        id: `p-semana-${hoje}`,
        urgencia: 35,
        titulo: 'Organize com a Mya',
        fato: `Sua semana tem ${semanaComps.length} compromissos.`,
        oferta: 'A Mya vê o que bate com o quê e deixa folga para descansar.',
        botao: 'Organizar a semana',
        pergunta: 'Sua semana está cheia. Quer que eu organize?',
        pedido: 'Minha semana tem muitos compromissos. Vê o que bate e organiza com folga para descansar',
      });
    /* sem aniversários guardados */
    if (d.compromissos && !d.compromissos.some(c => c.yearly && c.created_by === eu))
      add({
        id: 'p-aniversarios',
        urgencia: 90,
        titulo: 'Lembre com a Mya',
        fato: 'Você ainda não guardou nenhum aniversário.',
        oferta: 'Diga os nomes e as datas numa frase e a Mya lembra todo ano.',
        botao: 'Guardar aniversários',
        pergunta: 'Quer guardar os aniversários para eu lembrar?',
        pedido: 'Quero guardar os aniversários das pessoas próximas para lembrar todo ano',
      });
  }
  /* ---------- o leque maior para o balão da Mya (Gus 11/12/2026: "aumentar o leque de sugestões") ----------
     Ideias do dia a dia, com urgência baixa (75 a 95): aparecem quando nada pede atenção, para a Mya ter sempre o que sugerir
     com os dados da própria casa. */
  const semanaQueVem = somarDias(hoje, 7);
  const dia = Number(hoje.slice(8, 10));
  if (tela === 'hoje') {
    const deAmanha = d.tarefas.filter(t => minhas(t) && t.due_date === amanha);
    if (hora >= 18 && deAmanha.length >= 3)
      add({
        id: `h-amanha-${amanha}`,
        urgencia: 60,
        titulo: 'Planeje com a Mya',
        fato: `Amanhã tem ${deAmanha.length} tarefas.`,
        oferta: 'A Mya monta a ordem do dia, com o que fazer primeiro.',
        botao: 'Montar amanhã',
        pergunta: 'Quer que eu monte a ordem de amanhã?',
        pedido: 'O que eu tenho amanhã? Monta a ordem do meu dia, com o que fazer primeiro',
      });
    const feitasHoje = d.conclusoes.filter(c => c.user_id === eu && c.completed_at.slice(0, 10) === hoje).length;
    if (!doDiaTodo.length && feitasHoje >= 3)
      add({
        id: `h-feito-${hoje}`,
        urgencia: 80,
        titulo: 'Adiante com a Mya',
        fato: `Você já fez ${feitasHoje} coisas hoje e o dia está livre.`,
        oferta: 'A Mya vê o que dá para adiantar de amanhã, sem pesar.',
        botao: 'Ver amanhã',
        pergunta: 'Você já terminou hoje. Quer adiantar algo de amanhã?',
        pedido: 'Terminei o que tinha hoje. O que dá para adiantar de amanhã sem pesar?',
      });
    if (hora < 11 && doDiaTodo.length >= 2)
      add({
        id: `h-bom-dia-${hoje}`,
        urgencia: 85,
        titulo: 'Comece o dia com a Mya',
        fato: `Hoje tem ${doDiaTodo.length} tarefas${meusComps.some(c => c.on_day.slice(0, 10) === hoje) ? ' e um compromisso' : ''}.`,
        oferta: 'A Mya resume o dia numa frase e diz por onde começar.',
        botao: 'Resumir o dia',
        pergunta: 'Quer um resumo do seu dia?',
        pedido: 'Resume meu dia de hoje numa frase e diz por onde começar',
      });
    const daSemana = d.tarefas.filter(t => minhas(t) && t.due_date > hoje && t.due_date <= semanaQueVem);
    const compsDaSemana = meusComps.filter(c => c.on_day.slice(0, 10) > hoje && c.on_day.slice(0, 10) <= semanaQueVem);
    if (daSemana.length + compsDaSemana.length >= 4)
      add({
        id: `h-semana-${mes}-${Math.ceil(dia / 7)}`,
        urgencia: 95,
        titulo: 'Veja a semana com a Mya',
        fato: `Os próximos 7 dias têm ${daSemana.length} tarefas${compsDaSemana.length ? ` e ${compsDaSemana.length} ${compsDaSemana.length === 1 ? 'compromisso' : 'compromissos'}` : ''}.`,
        oferta: 'A Mya mostra o dia mais cheio e onde tem folga.',
        botao: 'Ver a semana',
        pergunta: 'Quer ver como está sua semana?',
        pedido: 'Como está minha semana? Mostra o dia mais cheio e onde tem folga',
      });
  }

  if (tela === 'casa') {
    const feitasDaCasa = d.conclusoes.filter(c => !c.private && c.completed_at.slice(0, 10) >= desde(7)).length;
    if (casa && feitasDaCasa >= 5)
      add({
        id: `c-resumo-${mes}-${Math.ceil(dia / 7)}`,
        urgencia: 85,
        titulo: 'Veja a semana com a Mya',
        fato: `A casa fez ${feitasDaCasa} tarefas nos últimos 7 dias.`,
        oferta: 'A Mya resume quem fez o quê e o que ficou para trás, sem cobrar ninguém.',
        botao: 'Resumir a semana',
        pergunta: 'Quer um resumo da semana da casa?',
        pedido: 'Resume a semana da casa: quem fez o quê e o que ficou para trás, sem cobrar ninguém',
      });
    const semRevezar = repetemDaCasa.filter(t => !t.assigned_to && !(Array.isArray(t.opts?.r) && (t.opts!.r as unknown[]).length >= 2));
    if (casa && semRevezar.length >= 3)
      add({
        id: 'c-revezar',
        urgencia: 75,
        titulo: 'Reveze com a Mya',
        fato: `${semRevezar.length} tarefas fixas da casa não têm revezamento.`,
        oferta: 'A Mya alterna entre vocês, e cada um sabe quando é a vez.',
        botao: 'Revezar',
        pergunta: 'Quer que eu monte um revezamento das tarefas fixas?',
        pedido: 'Monta um revezamento das tarefas fixas da casa entre a gente',
      });
    if (dia <= 5 && repetemDaCasa.length >= 5)
      add({
        id: `c-revisar-${mes}`,
        urgencia: 88,
        titulo: 'Revise com a Mya',
        fato: `Começo do mês: a casa tem ${repetemDaCasa.length} tarefas fixas.`,
        oferta: 'A Mya revisa a rotina e sugere tirar ou espaçar o que ninguém faz mais.',
        botao: 'Revisar a rotina',
        pergunta: 'Começo do mês. Quer revisar a rotina da casa?',
        pedido: 'Revisa a rotina da casa e sugere tirar ou espaçar as tarefas que ninguém faz mais',
      });
  }

  if (tela === 'financas') {
    const gastosDoMes = d.gastos.filter(g => g.day >= mes && g.day <= hoje && !g.bill_id);
    if (gastosDoMes.length >= 5)
      add({
        id: `f-resumo-${mes}`,
        urgencia: 85,
        titulo: 'Entenda com a Mya',
        fato: `${gastosDoMes.length} gastos anotados este mês.`,
        oferta: 'A Mya mostra para onde foi o dinheiro e o que dá para cortar.',
        botao: 'Para onde foi',
        pergunta: 'Quer ver para onde foi o dinheiro este mês?',
        pedido: 'Para onde foi o dinheiro este mês? E o que dá para cortar?',
      });
    const recentes = d.gastos.filter(g => g.day >= desde(60) && !g.bill_id).length;
    if (d.limites && !Object.keys(d.limites).length && recentes >= 10)
      add({
        id: 'f-sem-limites',
        urgencia: 70,
        titulo: 'Planeje com a Mya',
        fato: 'Ainda não tem limite para nenhum tipo de gasto.',
        oferta: 'A Mya sugere limites pelo que já sai todo mês, e você ajusta antes.',
        botao: 'Sugerir limites',
        pergunta: 'Quer que eu sugira limites para os gastos?',
        pedido: 'Sugere limites para cada tipo de gasto pelo que eu já gasto todo mês',
      });
    if (dia >= 25 && contasVisiveis.length >= 3)
      add({
        id: `f-proximo-${mes}`,
        urgencia: 80,
        titulo: 'Prepare com a Mya',
        fato: 'O mês está acabando.',
        oferta: 'A Mya prevê as contas do mês que vem e quanto deve sobrar.',
        botao: 'Prever o mês',
        pergunta: 'Quer ver como deve ficar o mês que vem?',
        pedido: 'Prevê as contas do mês que vem e quanto deve sobrar',
      });
  }

  if (tela === 'compras') {
    const naLista = new Set(d.compras.filter(i => !i.checked).map(i => norm(i.title)));
    const acabando = d.frequentes.filter(f => (f.stock === 0 || f.stock === 1) && !naLista.has(norm(f.title)));
    if (acabando.length)
      add({
        id: `co-acabando-${acabando.map(f => norm(f.title)).slice(0, 3).join('-')}`,
        urgencia: 40,
        titulo: 'Lembre com a Mya',
        fato: `${e(acabando.slice(0, 3).map(f => f.title))} ${acabando.length > 1 ? 'estão' : 'está'} acabando e fora da lista.`,
        oferta: 'A Mya põe na lista com a quantidade de sempre.',
        botao: 'Pôr na lista',
        pergunta: 'Tem coisa acabando. Quer que eu ponha na lista?',
        pedido: `Põe na lista o que está acabando: ${acabando.slice(0, 5).map(f => f.title).join(', ')}`,
      });
    const idasDoMes = d.idas.filter(c => c.purchased_on >= mes);
    if (idasDoMes.length >= 2) {
      const total = idasDoMes.reduce((s, c) => s + (Number(c.total) || 0), 0);
      add({
        id: `co-mes-${mes}`,
        urgencia: 85,
        titulo: 'Economize com a Mya',
        fato: `${idasDoMes.length} idas ao mercado este mês${total ? `, ${brl(total)}` : ''}.`,
        oferta: 'A Mya compara com os meses antes e mostra onde dá para economizar.',
        botao: 'Comparar',
        pergunta: 'Quer comparar o mercado com os meses antes?',
        pedido: 'Compara o mercado deste mês com os meses antes e mostra onde dá para economizar',
      });
    }
    const itens = d.compras.filter(i => !i.checked).length;
    if (itens >= 5)
      add({
        id: `co-receitas-${mes}`,
        urgencia: 90,
        titulo: 'Cozinhe com a Mya',
        fato: `A lista tem ${itens} itens.`,
        oferta: 'A Mya sugere receitas da semana com o que vocês já vão comprar.',
        botao: 'Sugerir receitas',
        pergunta: 'Quer receitas com o que está na lista?',
        pedido: 'Sugere receitas para a semana com o que está na lista de compras',
      });
  }

  if (tela === 'pessoal') {
    /* (sem hábito nenhum, o cartão do alto do Pessoal já convida a criar: a Mya não repete) */
    const marcas = d.entradas.filter(x => x.user_id === eu && x.on_day.slice(0, 10) >= desde(7)).length;
    if (marcas >= 5)
      add({
        id: `p-minha-semana-${mes}-${Math.ceil(dia / 7)}`,
        urgencia: 85,
        titulo: 'Veja a semana com a Mya',
        fato: `Você registrou seus hábitos ${marcas} vezes nos últimos 7 dias.`,
        oferta: 'A Mya mostra como foi a semana e o que ajustar.',
        botao: 'Ver minha semana',
        pergunta: 'Quer ver como foi sua semana nos hábitos?',
        pedido: 'Como foi minha semana nos hábitos? O que vale ajustar?',
      });
  }

  /* o mais urgente primeiro; no empate, a ordem em que entrou */
  return r.map((c, k) => ({ c, k })).sort((a, b) => (a.c.urgencia ?? 50) - (b.c.urgencia ?? 50) || a.k - b.k).map(x => x.c);
}

/** O cartão da tela: o primeiro caso que não está escondido ("Agora não" guarda até quando). */
export function cartaoDaTela(casos: CartaoDaIA[], escondidos: Record<string, string>, hoje: string): CartaoDaIA | null {
  return casos.find(c => !(escondidos[c.id] && escondidos[c.id] > hoje)) ?? null;
}
/** "Agora não": esconde o caso por 30 dias (e limpa os que já venceram, para a lista não crescer). */
export function esconder(escondidos: Record<string, string>, id: string, hoje: string): Record<string, string> {
  const vivos = Object.fromEntries(Object.entries(escondidos).filter(([, ate]) => ate > hoje));
  return { ...vivos, [id]: somarDias(hoje, 30) };
}

/** Ideia usada ou fechada (DEC-M-118; Gus 21/12/2026: "depois de clicar na recomendação, ela continua aparecendo"): o caso sai por
 *  30 dias, como no "Agora não", e o lugar daquela linha descansa até amanhã, para não surgir outra ideia ali quando a pessoa volta
 *  do chat ou logo depois de fechar. vaga: a tela no balão; na linha em pergunta, vagaDaLinha (a tela e o bloco). */
export function usarIdeia(escondidos: Record<string, string>, id: string, vaga: string, hoje: string): Record<string, string> {
  return { ...esconder(escondidos, id, hoje), [`usada-${vaga}`]: somarDias(hoje, 1) };
}
/** Só o lugar descansa até amanhã (o resumo do Hoje visto ou dispensado: a ideia da Mya não entra no lugar dele no mesmo dia). */
export function descansarVaga(escondidos: Record<string, string>, vaga: string, hoje: string): Record<string, string> {
  const vivos = Object.fromEntries(Object.entries(escondidos).filter(([, ate]) => ate > hoje));
  return { ...vivos, [`usada-${vaga}`]: somarDias(hoje, 1) };
}
/** O lugar está descansando (já usaram ou fecharam uma ideia nele hoje)? */
export const balaoDescansa = (escondidos: Record<string, string>, vaga: string, hoje: string) => (escondidos[`usada-${vaga}`] ?? '') > hoje;
/** O lugar de uma linha da Mya em pergunta: cada bloco é um lugar; sem bloco, a linha de baixo do cartão principal (ou a do Hoje, com todas). */
export const vagaDaLinha = (tela: TelaDoCartao, bloco?: string, todos?: boolean) => `${tela}-${bloco ?? (todos ? 'todos' : 'topo')}`;

/** A linha da Mya embaixo de cada bloco (DEC-M-140, Gus 13/12/2026: "essa linha compacta pode ficar abaixo de qualquer informação na
 *  seção, quantas vezes forem necessário", "não só na seção mas nas páginas também"): quais ideias cada bloco mostra. A linha sem bloco,
 *  logo abaixo do cartão principal, mostra as outras ideias da aba. */
export const BLOCOS_DA_MYA = {
  'hoje-lista': ['h-atrasadas', 'h-lotado', 'h-sem-hora', 'h-adiantar', 'h-amanha', 'h-feito', 'h-compromisso'],
  'casa-tarefas': ['c-sem-dono', 'c-parada', 'c-atrasos', 'c-passos', 'c-revezar', 'c-carga', 'c-desigual', 'c-sem-tarefa', 'c-crianca', 'c-revisar'],
  'casa-comodos': ['c-limpeza', 'c-comodo', 'c-comodos'],
  'financas-contas': ['f-atrasadas', 'f-quem-paga', 'f-variavel', 'f-anual', 'f-sem-contas', 'f-assinaturas', 'f-proximo'],
  'financas-gastos': ['f-repete', 'f-subiu', 'f-limite', 'f-sem-limites', 'f-resumo', 'f-divida'],
  'compras-lista': ['co-organizar', 'co-vazia', 'co-lojas', 'co-preco', 'co-acabando', 'co-semana', 'co-receitas', 'co-carrinho', 'co-verba'],
  'financas-dividas': ['f-divida'],
  'financas-limites': ['f-limite', 'f-sem-limites', 'f-subiu'],
  'pessoal-habitos': ['p-sequencia', 'p-parado', 'p-subir', 'p-treino', 'p-dieta', 'p-minha-semana'],
} as const;
export type BlocoDaMya = keyof typeof BLOCOS_DA_MYA;
const tipoDaIdeia = (id: string) => (Object.values(BLOCOS_DA_MYA).flat() as string[]).find(t => id === t || id.startsWith(`${t}-`));
/** As ideias de um bloco; sem bloco, as da tela que não têm bloco nela. */
export function casosDoBloco(casos: CartaoDaIA[], tela: TelaDoCartao, bloco?: BlocoDaMya): CartaoDaIA[] {
  if (bloco) return casos.filter(c => (BLOCOS_DA_MYA[bloco] as readonly string[]).some(t => c.id === t || c.id.startsWith(`${t}-`)));
  const daTela = (Object.keys(BLOCOS_DA_MYA) as BlocoDaMya[]).filter(b => b.startsWith(`${tela}-`)).flatMap(b => BLOCOS_DA_MYA[b] as readonly string[]);
  return casos.filter(c => {
    const t = tipoDaIdeia(c.id);
    return !t || !daTela.includes(t);
  });
}

/** Grátis: a IA é só do Plus (DEC-M-062), então o cartão vira o convite do Plus com o que se perde. Se a pessoa ainda tem pedidos
 *  (os de boas-vindas antigos), a pílula diz quantos restam; quem já usou alguns ouve que eles já foram. */
export function textoDoGratis(c: CartaoDaIA, restam: number, limite: number): { pilula: string; frase: string; botao: string; plus: boolean } {
  if (restam > 0) return { pilula: restam === 1 ? 'resta 1 grátis' : `restam ${restam} grátis`, frase: `${c.fato} ${c.oferta}`, botao: c.botao, plus: false };
  const oferta = c.oferta.charAt(0).toLowerCase() + c.oferta.slice(1);
  return {
    pilula: 'Plus',
    frase: `${c.fato} Com o Plus, ${oferta}${limite > 0 ? ` Seus ${limite} pedidos grátis já foram.` : ''}`,
    botao: 'Ver o que o Plus faz',
    plus: true,
  };
}
