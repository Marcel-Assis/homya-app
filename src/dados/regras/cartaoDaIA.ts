/* O cartão de sugestão da IA no fim de cada tela (Gus 10/12/2026: "esses cartões da IA sugerindo ficaram muito bons"; EST-31 em
   docs/product/estrategia.md, prints em project-files/estrategia/prints-gpt-seda/ia-*.png). Montado aqui, por regras, com os dados que
   o app já tem: aparecer não gasta pedido; só o toque manda o pedido à IA. Um cartão por tela, o mais urgente; "Agora não" esconde
   aquele caso por 30 dias. Cada caso tem o fato (o que a pessoa já vê na casa) e a oferta (o que a IA faz), separados para o Grátis
   sem pedidos virar convite do Plus mostrando o que perde. Sem tela e sem rede: conferido em __tests__/cartao-da-ia.test.ts. */
import { somarDias } from '@/lib/datas';
import type { Conclusao, Conta, Membro, Pagamento, Tarefa } from './hoje';
import { venceu } from './hoje';
import type { Frequente, ItemCompra, ItemLista, Compra } from './compras';

export type TelaDoCartao = 'hoje' | 'casa' | 'financas' | 'compras' | 'pessoal';
export type CartaoDaIA = {
  /* o caso (o "Agora não" guarda este id) */
  id: string;
  titulo: string;
  fato: string;
  oferta: string;
  botao: string;
  pedido: string;
};

type HabitoSimples = { id: string; title: string; kind: string; status: string; created_by: string; created_at: string };
type EntradaSimples = { goal_id: string; user_id: string; on_day: string };
type GastoSimples = { title: string; day: string; bill_id: string | null; user_id: string };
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
};

const brl = (v: number) => 'R$ ' + Math.round(v).toLocaleString('pt-BR');
const norm = (t: string) => t.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim();
const primeiro = (n: string) => n.trim().split(/\s+/)[0];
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
          titulo: 'Automatize com a IA',
          fato: `${pior.title} atrasou ${atrasos.get(pior.id)} vezes este mês.`,
          oferta: 'A IA monta um revezamento entre vocês e avisa de quem é a vez.',
          botao: 'Montar revezamento',
          pedido: `Monta um revezamento da tarefa "${pior.title}" entre a gente`,
        });
    }
    const atrasadas = d.tarefas.filter(t => venceu(t, hoje) && (!t.private || t.created_by === eu) && (!t.assigned_to || t.assigned_to === eu));
    if (atrasadas.length >= 3)
      add({
        id: 'h-atrasadas',
        titulo: 'Reorganize com a IA',
        fato: `Você tem ${atrasadas.length} tarefas atrasadas.`,
        oferta: 'A IA espalha pelos próximos dias, sem lotar nenhum.',
        botao: 'Reorganizar',
        pedido: 'Reorganiza minhas tarefas atrasadas pelos próximos dias',
      });
    const doDia = d.tarefas.filter(t => t.status === 'open' && t.due_date === hoje && (!t.private || t.created_by === eu) && (!t.assigned_to || t.assigned_to === eu));
    if (doDia.length >= 8)
      add({
        id: 'h-lotado',
        titulo: 'Alivie o dia com a IA',
        fato: `Seu dia tem ${doDia.length} tarefas.`,
        oferta: 'A IA passa o que pode esperar para outros dias.',
        botao: 'Aliviar o dia',
        pedido: 'Meu dia está cheio. Passa o que pode esperar para os próximos dias',
      });
    if (!d.tarefas.some(t => t.recurrence_days && t.status === 'open'))
      add({
        id: 'h-rotina',
        titulo: 'Organize com a IA',
        fato: 'Você ainda não tem nada que se repete.',
        oferta: 'A IA monta uma rotina simples da casa, que você ajusta antes de aplicar.',
        botao: 'Montar rotina',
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
            titulo: 'Organize com a IA',
            fato: `${nome ? `${primeiro(nome)} fez` : 'Você fez'} ${p}% das tarefas da casa nesta semana.`,
            oferta: 'A IA sugere uma divisão mais justa, pelo tempo de cada um.',
            botao: 'Revisar divisão',
            pedido: 'Revisa a divisão das tarefas da casa para ficar mais justa',
          });
      }
      const semDono = repetemDaCasa.filter(t => !t.assigned_to && !(Array.isArray(t.opts?.r) && (t.opts!.r as unknown[]).length));
      if (semDono.length >= 2)
        add({
          id: 'c-sem-dono',
          titulo: 'Organize com a IA',
          fato: `${semDono.length} tarefas da casa não têm dono.`,
          oferta: 'A IA divide entre vocês, equilibrando quem já faz mais.',
          botao: 'Dividir',
          pedido: 'Divide as tarefas da casa sem dono entre a gente',
        });
      /* quem mora junto e ainda não tem tarefa nem fez nenhuma em 14 dias */
      const parado = d.membros.find(
        m => m.user_id !== eu && m.role !== 'dependent' && !daCasa.some(t => t.assigned_to === m.user_id) && !d.conclusoes.some(c => c.user_id === m.user_id && c.completed_at.slice(0, 10) >= desde(14)),
      );
      if (parado && repetemDaCasa.length >= 3)
        add({
          id: `c-sem-tarefa-${parado.user_id}`,
          titulo: 'Organize com a IA',
          fato: `${primeiro(parado.display_name)} ainda não tem tarefa na casa.`,
          oferta: `A IA passa algumas para ${primeiro(parado.display_name)}, sem pesar para ninguém.`,
          botao: 'Dividir',
          pedido: `Passa algumas tarefas da casa para ${primeiro(parado.display_name)}`,
        });
    }
    /* a tarefa da casa que se repete e ninguém faz há duas semanas */
    const esquecida = repetemDaCasa.filter(t => t.due_date <= desde(14)).sort((a, b) => a.due_date.localeCompare(b.due_date))[0];
    if (esquecida)
      add({
        id: `c-parada-${esquecida.id}`,
        titulo: 'Organize com a IA',
        fato: `${esquecida.title} está parada há ${Math.round((Date.parse(hoje) - Date.parse(esquecida.due_date)) / 864e5)} dias.`,
        oferta: 'A IA põe de volta na semana, num dia que dá.',
        botao: 'Pôr de volta',
        pedido: `A tarefa "${esquecida.title}" está parada. Põe de volta num dia bom desta semana`,
      });
    if (!repetemDaCasa.length)
      add({
        id: 'c-limpeza',
        titulo: 'Organize com a IA',
        fato: 'A casa ainda não tem rotina de limpeza.',
        oferta: 'A IA monta uma que não deixa acumular, com o tempo de cada tarefa.',
        botao: 'Montar rotina',
        pedido: 'Monta uma rotina de limpeza para a casa',
      });
  }

  if (tela === 'financas') {
    const div = [...d.dividas].sort((a, b) => a.resta - b.resta)[0];
    if (div)
      add({
        id: 'f-divida',
        titulo: 'Planeje com a IA',
        fato: `Faltam ${brl(div.resta)} para quitar ${div.titulo}.`,
        oferta: 'A IA mostra quanto adiantar por mês para acabar antes, sem apertar o mês.',
        botao: 'Ver como adiantar',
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
        titulo: 'Automatize com a IA',
        fato: `${repete.titulo} aparece todo mês nos gastos.`,
        oferta: 'A IA transforma em conta do mês, para entrar na previsão e avisar antes.',
        botao: 'Virar conta',
        pedido: `"${repete.titulo}" aparece todo mês nos meus gastos. Transforma numa conta do mês`,
      });
    if (!d.contas.length)
      add({
        id: 'f-sem-contas',
        titulo: 'Automatize com a IA',
        fato: 'A casa ainda não tem contas.',
        oferta: 'Diga as contas numa frase e a IA cadastra todas, com o dia e quem paga.',
        botao: 'Cadastrar contas',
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
        titulo: 'Automatize com a IA',
        fato: `${e(semana.map(f => f.title))} ${semana.length > 1 ? 'entram' : 'entra'} na lista quase toda semana.`,
        oferta: `A IA põe ${semana.length > 1 ? 'os dois' : 'na lista'} sozinha, no dia certo.`,
        botao: 'Automatizar',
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
        titulo: 'Economize com a IA',
        fato: `${subiu.titulo} subiu ${Math.round(subiu.p * 100)}% desde a compra anterior.`,
        oferta: 'A IA compara os mercados onde vocês já compraram e diz onde está mais em conta.',
        botao: 'Comparar preços',
        pedido: `Onde o ${subiu.titulo} está mais barato nas nossas compras?`,
      });
    const quantos = d.compras.filter(i => !i.checked).length;
    if (quantos >= 8)
      add({
        id: 'co-organizar',
        titulo: 'Organize com a IA',
        fato: `A lista tem ${quantos} itens.`,
        oferta: 'A IA confere o que falta, junta o que repete e diz quanto deve dar.',
        botao: 'Organizar a lista',
        pedido: 'Organiza a lista de compras para a ida ao mercado',
      });
    if (!quantos && d.frequentes.length >= 3)
      add({
        id: 'co-vazia',
        titulo: 'Planeje com a IA',
        fato: 'A lista está vazia.',
        oferta: 'A IA monta com o que vocês costumam comprar.',
        botao: 'Montar a lista',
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
          oferta: 'A IA acha um horário livre na sua noite e põe um lembrete.',
          botao: 'Achar um horário',
          pedido: `Acha um horário hoje à noite para ${risco.title} e me lembra`,
        });
    }
    const parado = meus.find(h => h.created_at.slice(0, 10) <= desde(10) && ![...dias(h)].some(x => x >= desde(7)));
    if (parado)
      add({
        id: `p-parado-${parado.id}`,
        titulo: 'Recomece com a IA',
        fato: `${parado.title} está sem registro há mais de uma semana.`,
        oferta: 'A IA ajusta para um começo menor, que caiba na sua rotina.',
        botao: 'Ajustar',
        pedido: `"${parado.title}" parou faz uma semana. Ajusta para um começo menor que caiba na minha rotina`,
      });
    const g = d.guardarAtrasado[0];
    if (g)
      add({
        id: 'p-guardar',
        titulo: 'Planeje com a IA',
        fato: `${g.titulo} está um pouco atrás do ritmo.`,
        oferta: 'A IA mostra onde dá para tirar um pouco no mês para voltar ao ritmo.',
        botao: 'Ver onde tirar',
        pedido: `"${g.titulo}" está atrás do ritmo. Onde dá para tirar dinheiro este mês para voltar ao ritmo?`,
      });
    if (!meus.length)
      add({
        id: 'p-comecar',
        titulo: 'Comece com a IA',
        fato: 'Você ainda não tem um hábito.',
        oferta: 'Diga o que quer mudar e a IA monta um começo pequeno, no horário certo.',
        botao: 'Criar um hábito',
        pedido: 'Quero criar um hábito simples. Me ajuda a começar pequeno',
      });
  }
  return r;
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

/** Grátis: com pedidos de boas-vindas, o cartão diz quantos restam; sem nenhum, vira o convite do Plus com o que se perde. */
export function textoDoGratis(c: CartaoDaIA, restam: number, limite: number): { pilula: string; frase: string; botao: string; plus: boolean } {
  if (restam > 0) return { pilula: restam === 1 ? 'resta 1 grátis' : `restam ${restam} grátis`, frase: `${c.fato} ${c.oferta}`, botao: c.botao, plus: false };
  const oferta = c.oferta.charAt(0).toLowerCase() + c.oferta.slice(1);
  return {
    pilula: 'Plus',
    frase: `${c.fato} Com o Plus, ${oferta} Seus ${limite} pedidos grátis já foram.`,
    botao: 'Ver o que o Plus faz',
    plus: true,
  };
}
