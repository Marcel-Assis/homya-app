// Mya no WhatsApp (piloto) — a ponte para o MESMO motor da Mya (supabase/functions/homya-mcp): os blocos de executar.ts, o aplicar
// do cartão (aplicar.ts) e a conversa de chat.ts. Nenhuma regra de tarefa, compromisso, nota ou compras é escrita de novo aqui:
// este arquivo só (1) escolhe os 6 blocos do piloto, (2) tira dos argumentos da IA tudo o que o piloto não usa (casa, ids, pessoas),
// (3) monta a prévia que a pessoa confirma e (4) liga a cota de pedidos e o teto de custo de sempre.
// @ts-ignore o Deno exige a extensão .ts; o Jest aceita
import { conversar, custoMicro, avisoDeLimite, pedidosDaResposta, PEDIDOS_EU, PEDIDOS_GRATIS, PEDIDOS_PLUS, PEDIDOS_TESTE, type ChamarIa, type Cota, type Mensagem } from '../homya-mcp/chat.ts';
// @ts-ignore idem
import { lerNovaTarefa, lerNovoCompromisso, lerCompras, hojeNoFuso, type Json } from '../homya-mcp/blocos.ts';
import type { Item } from './armazem.ts';

/* ---------- o que o piloto deixa a Mya fazer ---------- */
export const LEITURAS = ['ver_dia', 'ver_periodo'] as const;
export const GRAVACOES = ['criar_tarefa', 'criar_compromisso', 'anotar', 'adicionar_compras'] as const;
export const BLOCOS_DO_PILOTO: ReadonlySet<string> = new Set<string>([...LEITURAS, ...GRAVACOES]);
/** O desfazer usa estes (montados pelo servidor a partir do id do que nasceu, nunca pela IA). */
export const BLOCOS_DO_DESFAZER: ReadonlySet<string> = new Set(['apagar_tarefa', 'apagar_compromisso', 'apagar_anotacao', 'tirar_da_lista']);
export const MAX_ITENS = 5;

/** Os campos que o piloto aceita de cada bloco: casa, ids, quem faz, revezar, cômodo e passos ficam de fora (a casa vem do vínculo). */
const CAMPOS: Record<string, string[]> = {
  criar_tarefa: ['titulo', 'dia', 'hora', 'repetir_a_cada_dias', 'so_minha'],
  criar_compromisso: ['titulo', 'dia', 'hora', 'hora_fim', 'local', 'so_minha', 'todo_ano'],
  anotar: ['texto'],
  adicionar_compras: ['itens'],
};

/** O pedido da IA, só com os campos do piloto e já conferido pelas regras dos blocos. null = não serve. */
export function limparItem(bloco: string, args: unknown, hoje: string): Item | null {
  const campos = CAMPOS[bloco];
  if (!campos || typeof args !== 'object' || args === null || Array.isArray(args)) return null;
  const a: Json = {};
  for (const k of campos) if ((args as Json)[k] !== undefined) a[k] = (args as Json)[k];
  if (bloco === 'adicionar_compras' && Array.isArray(a.itens))
    a.itens = (a.itens as Json[]).map(i => (i && typeof i === 'object' ? { nome: i.nome, ...(i.quantidade ? { quantidade: i.quantidade } : {}) } : i));
  const ok =
    bloco === 'criar_tarefa' ? !('erro' in lerNovaTarefa(a, hoje)) :
    bloco === 'criar_compromisso' ? !('erro' in lerNovoCompromisso(a)) :
    bloco === 'adicionar_compras' ? !('erro' in lerCompras(a, [])) :
    typeof a.texto === 'string' && a.texto.trim().length > 0 && a.texto.length <= 2000;
  return ok ? { bloco, args: a } : null;
}

/* ---------- a prévia (texto do código, nunca da IA) ---------- */
const SEMANA = ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sáb'];
export function diaPorExtenso(dia: string, hoje: string): string {
  const d = new Date(`${dia}T12:00:00Z`), h = new Date(`${hoje}T12:00:00Z`);
  const dif = Math.round((d.getTime() - h.getTime()) / 86_400_000);
  const base = `${SEMANA[d.getUTCDay()]} ${dia.slice(8, 10)}/${dia.slice(5, 7)}`;
  return dif === 0 ? `hoje (${base})` : dif === 1 ? `amanhã (${base})` : base;
}
const aspas = (t: unknown, max = 80) => `"${String(t ?? '').replace(/\s+/g, ' ').trim().slice(0, max)}"`;

export function linhaDaPrevia(i: Item, hoje: string): string {
  const a = i.args;
  switch (i.bloco) {
    case 'criar_tarefa': {
      const n = lerNovaTarefa(a, hoje);
      if ('erro' in n) return '';
      return `• Tarefa ${aspas(n.titulo)}\n  Quando: ${diaPorExtenso(n.dia, hoje)}${n.hora ? `, ${n.hora}` : ''}${n.repetir ? `, repete a cada ${n.repetir} dia${n.repetir > 1 ? 's' : ''}` : ''}\n  Quem vê: ${n.soMinha ? 'só você' : 'a casa toda'}`;
    }
    case 'criar_compromisso': {
      const n = lerNovoCompromisso(a);
      if ('erro' in n) return '';
      return `• Compromisso ${aspas(n.titulo)}\n  Quando: ${diaPorExtenso(n.dia, hoje)}${n.hora ? `, ${n.hora}${n.fim ? ` às ${n.fim}` : ''}` : ', o dia todo'}${n.todoAno ? ', todo ano' : ''}${n.local ? `\n  Onde: ${String(n.local).slice(0, 60)}` : ''}\n  Quem vê: ${n.soMinha ? 'só você' : 'a casa toda'}`;
    }
    case 'anotar':
      return `• Anotação ${aspas(a.texto, 120)}\n  Quem vê: só você`;
    case 'adicionar_compras': {
      const r = lerCompras(a, []);
      if ('erro' in r) return '';
      return `• Compras: ${r.novos.map(x => (x.quantidade ? `${x.nome} (${x.quantidade})` : x.nome)).join(', ')}\n  Quem vê: a casa toda`;
    }
    default:
      return '';
  }
}

export function previa(itens: Item[], casa: string, hoje: string): string {
  return `Confirma na casa ${aspas(casa, 40)}?\n${itens.map(i => linhaDaPrevia(i, hoje)).filter(Boolean).join('\n')}\n\nVale por 15 minutos.`;
}

/** A instrução do canal (fora do contexto, que é só dado). */
export const CANAL = `Canal: WhatsApp (piloto). Responda em português do Brasil, curto (até 4 frases ou lista curta), sem tabela, sem título e sem links.
Aqui você só pode: ver o dia (hoje, amanhã ou outro dia) e os próximos dias, com compromissos e a lista de compras; e propor criar tarefa,
compromisso, anotação ou itens de compras. Finanças, hábitos, metas, fotos, áudio, grupos e outras casas ficam no app: diga isso com gentileza.
O que você propõe vira uma prévia com os botões Confirmar e Cancelar logo abaixo da sua resposta: nunca diga que já fez. Não fale em "Aplicar" nem em "cartão".
Tarefa e compromisso são só da pessoa (so_minha) a menos que ela peça para a casa ver. Use datas AAAA-MM-DD pelo "hoje" do contexto.
Se o dia, a hora ou o que criar estiverem ambíguos ("sexta" sem saber qual, "de manhã"), pergunte uma vez antes de propor.`;

/* ---------- o motor que o webhook usa ---------- */
export type Casa = { id: string; name: string };
export type Sessao = { user: string; homya2: boolean };
export type Resposta = { texto: string; itens: Item[]; limite?: boolean };
export type Resultado = { ok: boolean; texto: string; desfazer: Item | null };

export interface Motor {
  /** Quem é o dono do token delegado (o Auth confere a assinatura) e se tem a flag do piloto. */
  sessao(token: string): Promise<Sessao | null>;
  /** As casas da pessoa agora (my_households, com o RLS dela). null = falhou. */
  casas(token: string): Promise<Casa[] | null>;
  fuso(token: string, casa: Casa): Promise<string>;
  /** Uma mensagem: cota, IA só com os blocos do piloto, leituras na hora, gravações viram itens para a prévia. */
  responder(o: { token: string; sessao: Sessao; casa: Casa; casas: Casa[]; tz: string; historico: Mensagem[]; texto: string; agora: Date }): Promise<Resposta>;
  /** Aplica em ordem, para na primeira falha (a mesma regra do pacote do app) e devolve o caminho de volta de cada um. */
  aplicar(o: { token: string; sessao: Sessao; casa: Casa; casas: Casa[]; tz: string; itens: Item[] }): Promise<Resultado[]>;
}

/** O contexto do executor de homya-mcp/executar.ts (o mesmo formato; o tipo fica aqui para o app não compilar o lado do Deno). */
export type Ctx = { db: Cliente; eu: string; casa: string; casas: Casa[]; hoje: string; tz: string; cliente: string; criado?: string; contaCriada?: string };
// deno-lint-ignore no-explicit-any
type Cliente = any;
type Bloco = { content: { text: string }[]; isError: boolean };
export type DepsDoMotor = {
  /** O executor dos blocos (homya-mcp/executar.ts: chamar) e o aplicar do cartão (homya-mcp/aplicar.ts: aplicarUma), ligados pelo index.ts. */
  chamar(c: Ctx, nome: string, a: Json): Promise<unknown>;
  aplicarUma(c: Ctx, bloco: string, args: Json): Promise<{ ok: boolean; texto: string; desfazer: Item | null }>;
  /** O cliente do Supabase com o token delegado (e o cabeçalho x-casa quando há casa), como o homya-mcp faz. */
  cliente(token: string, casa?: string): Cliente;
  /** A service_role SÓ para o livro de custo (assistente_ia_reservar_pedido e assistente_ia_reconciliar), como na rota /chat. */
  livro(fn: string, args: Record<string, unknown>): Promise<{ data: unknown; error: unknown }>;
  ia: ChamarIa | null; // null = sem a chave da IA
  modelo: string;
  tetoGlobal: number;
};
export const CLIENTE_WHATSAPP = 'homya-whatsapp';
const RESERVA = 60_000; // microdólares por mensagem: sem busca na web e com o contexto pequeno, o pior caso é menor que o do chat

const horaNoFuso = (tz: string, agora: Date) => new Intl.DateTimeFormat('pt-BR', { timeZone: tz, hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).format(agora);

export function motorReal(d: DepsDoMotor): Motor {
  const ctx = (token: string, sessao: Sessao, casa: Casa, casas: Casa[], tz: string, agora = new Date()): Ctx =>
    ({ db: d.cliente(token, casa.id), eu: sessao.user, casa: casa.id, casas, hoje: hojeNoFuso(tz, agora), tz, cliente: CLIENTE_WHATSAPP });
  return {
    async sessao(token) {
      try {
        const { data } = await d.cliente(token).auth.getUser(token);
        return data?.user ? { user: data.user.id, homya2: data.user.app_metadata?.homya_2 === true } : null;
      } catch { return null; }
    },
    async casas(token) {
      const { data, error } = await d.cliente(token).rpc('my_households');
      return error ? null : ((data ?? []) as Casa[]).map(c => ({ id: c.id, name: c.name }));
    },
    async fuso(token, casa) {
      const { data } = await d.cliente(token, casa.id).from('households').select('tz').eq('id', casa.id).maybeSingle();
      return (data as { tz?: string } | null)?.tz || 'America/Sao_Paulo';
    },
    async responder(o) {
      if (!d.ia) return { texto: 'A Mya ainda não está ligada por aqui. Assim que ela for configurada, eu respondo.', itens: [] };
      const c = ctx(o.token, o.sessao, o.casa, o.casas, o.tz, o.agora);
      const { data: cota, error } = await d.livro('assistente_ia_reservar_pedido', {
        p_owner: o.sessao.user, p_maximo: RESERVA, p_teto_global: d.tetoGlobal, p_gratis: PEDIDOS_GRATIS, p_plus: PEDIDOS_PLUS, p_modelo: d.modelo, p_teste: PEDIDOS_TESTE, p_eu: PEDIDOS_EU,
      });
      if (error || !cota) return { texto: 'A Mya está fora do ar agora. Tente de novo daqui a pouco.', itens: [] };
      if ((cota as Cota).id === null) return { texto: avisoDeLimite(cota as Cota), itens: [], limite: true };
      const inicio = Date.now();
      let tin = 0, tcache = 0, tout = 0, resultado = 'falha';
      try {
        /* contexto mínimo (o pedido proíbe mandar o desnecessário): a data, a hora, o fuso e o nome da casa. O resto a IA lê com
           ver_dia e ver_periodo, só quando precisa */
        const contexto = `<contexto>\nHoje: ${c.hoje} (${o.tz}), agora ${horaNoFuso(o.tz, o.agora)}. Casa: "${o.casa.name}".\n</contexto>`;
        const executar = async (b: string, a: Json) => {
          const r = await d.chamar(c, b, a) as Bloco;
          return { text: r.content[0]?.text ?? '', isError: r.isError };
        };
        const mensagens: Mensagem[] = [...o.historico, { papel: 'pessoa', texto: o.texto.slice(0, 1000) }];
        const r = await conversar({ ia: d.ia, executar, mensagens, contexto, buscar: false, so: BLOCOS_DO_PILOTO, canal: CANAL });
        tin = r.tokensEntrada; tcache = r.tokensCache; tout = r.tokensSaida; resultado = r.recusou ? 'invalida' : 'ok';
        const itens = r.propostas.map(p => limparItem(p.bloco, p.args, c.hoje)).filter((x): x is Item => !!x).slice(0, MAX_ITENS);
        // quem faz, revezar, cômodo e passos não entram no piloto: a pessoa fica sabendo (a prévia mostra o que vale)
        const cortou = r.propostas.some(p => Object.keys(p.args ?? {}).some(k => !(CAMPOS[p.bloco] ?? []).includes(k) && k !== 'casa' && k !== 'confirmado'));
        const perdeu = r.propostas.length > itens.length || cortou;
        return { texto: r.texto + (perdeu ? '\n\n(Uma parte do pedido, como quem faz, revezar, cômodo ou passos, só dá para fazer no app.)' : ''), itens };
      } catch {
        return { texto: 'Não consegui responder agora. Tente de novo em instantes.', itens: [] };
      } finally {
        await d.livro('assistente_ia_reconciliar', {
          p_id: (cota as Cota).id, p_tokens_in: tin + tcache, p_tokens_out: tout,
          p_custo: tin || tout ? custoMicro(d.modelo, tin, tout, 0, tcache) : resultado === 'falha' ? RESERVA : 0,
          p_latencia: Date.now() - inicio, p_resultado: resultado, p_pedidos: pedidosDaResposta(0),
        });
      }
    },
    async aplicar(o) {
      const c = ctx(o.token, o.sessao, o.casa, o.casas, o.tz);
      const out: Resultado[] = [];
      for (const it of o.itens) {
        if (out.some(x => !x.ok)) { out.push({ ok: false, texto: 'Ficou para depois: uma mudança antes desta não deu.', desfazer: null }); continue; }
        if (!BLOCOS_DO_PILOTO.has(it.bloco) && !BLOCOS_DO_DESFAZER.has(it.bloco)) { out.push({ ok: false, texto: 'Isso não dá para fazer por aqui.', desfazer: null }); continue; }
        const r = await d.aplicarUma(c, it.bloco, it.args);
        out.push({ ok: r.ok, texto: r.texto.replace(/\s*id [0-9a-f-]{36}\.?$/i, '.'), desfazer: r.desfazer });
      }
      return out;
    },
  };
}
