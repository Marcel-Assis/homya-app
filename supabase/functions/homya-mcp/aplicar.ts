// Homya 2 — aplicar uma proposta aprovada (o cartão do chat do app ou o Confirmar do WhatsApp) e montar o caminho de volta dela.
// Saiu do index.ts (12/12/2026) para o piloto da Mya no WhatsApp (supabase/functions/homya-whatsapp) usar as MESMAS regras sem duplicar.
// Sempre com o cliente da PESSOA (o RLS de sempre). O contrato do conector MCP não muda.
import {
  chaveDoProduto, MODO_DIVISAO_DE, TIPOS_DE_GASTO, lerCompras, acharPorNome, lerOutraLista, nomeDaOutraLista, grupoDoRemedio, remediosDe, COMBUSTIVEIS, viraDeAntes, lerAnotarTreino, type CfgRotinaCheia, type OutroLido, type HorarioLido, lerId, lerMes, lerLembrar, lerTirar, pausaAteDe, voltaDoPlano, treinosDoCfg, refeicoesDoCfg, agendaDoTreino, agendaJaEmTarefas, type TarefaDaAgenda, type Json, type PlanoDinheiro, type Verba,
} from "./blocos.ts";
import { chamar, type Ctx } from "./executar.ts";
import { aplicavelNoServidor } from "./chat.ts";

export type Desfazer = { bloco: string; args: Json } | null;

/** O caminho de volta de cada mudança, montado ANTES de aplicar (o que existia) ou logo depois (o id do que nasceu). */
export async function antesDeAplicar(c: Ctx, nome: string, a: Json): Promise<(() => Promise<Desfazer>) | Desfazer> {
  const s = (v: unknown) => (typeof v === "string" ? v.slice(0, 5) : "");
  // o id vem do próprio pedido (c.criado, posto pelo executor ao registrar), então dois cartões aplicados juntos não se confundem
  const criado = (apagar: string, campo: string) => async (): Promise<Desfazer> =>
    c.criado ? { bloco: apagar, args: { [campo]: c.criado, confirmado: true } } : null;
  switch (nome) {
    case "criar_tarefa": return criado("apagar_tarefa", "tarefa_id");
    case "criar_compromisso": return criado("apagar_compromisso", "compromisso_id");
    case "anotar": return criado("apagar_anotacao", "anotacao_id");
    case "lembrar": {
      // trocar o que já existia volta ao texto antigo; o que nasceu volta com esquecer
      const m = lerLembrar(a);
      if ("erro" in m) return null;
      const { data: v } = await c.db.from("memory_facts").select("valor").eq("owner_id", c.eu).eq("categoria", m.categoria).eq("chave", m.chave).maybeSingle();
      return v ? { bloco: "lembrar", args: { categoria: m.categoria, assunto: m.chave, o_que: v.valor } } : criado("esquecer", "memoria_id");
    }
    case "esquecer": {
      const id = lerId(a.memoria_id);
      const { data: m } = id ? await c.db.from("memory_facts").select("categoria,chave,valor").eq("id", id).eq("owner_id", c.eu).maybeSingle() : { data: null };
      return m ? { bloco: "lembrar", args: { categoria: m.categoria, assunto: m.chave, o_que: m.valor } } : null;
    }
    case "adicionar_compras": {
      const { data: lista } = await c.db.from("shopping_items").select("title").eq("household_id", c.casa).eq("checked", false).limit(500);
      const r = lerCompras(a, (lista ?? []).map(x => x.title));
      return "erro" in r || !r.novos.length ? null : { bloco: "tirar_da_lista", args: { itens: r.novos.map(i => i.nome), confirmado: true } };
    }
    case "tirar_da_lista": {
      // o que vai sair de verdade (com a quantidade), no formato que adicionar_compras aceita
      const { data: lista } = await c.db.from("shopping_items").select("id,title,quantity").eq("household_id", c.casa).eq("checked", false).limit(500);
      const r = lerTirar(a, lista ?? []);
      if ("erro" in r || !r.ids.length) return null;
      const itens = (lista ?? []).filter(i => r.ids.includes(i.id)).slice(0, 20)
        .map(i => ({ nome: String(i.title).slice(0, 60), ...(i.quantity ? { quantidade: String(i.quantity).slice(0, 20) } : {}) }));
      return { bloco: "adicionar_compras", args: { itens } };
    }
    case "editar_tarefa": case "apagar_tarefa": {
      const id = lerId(a.tarefa_id);
      const { data: t } = id ? await c.db.from("tasks").select("title,due_date,due_time,recurrence_days,private,assigned_to,opts,subtasks").eq("id", id).maybeSingle() : { data: null };
      if (!t) return null;
      if (nome === "apagar_tarefa") {
        return { bloco: "criar_tarefa", args: { titulo: t.title, dia: t.due_date, ...(t.due_time ? { hora: s(t.due_time) } : {}), ...(t.recurrence_days ? { repetir_a_cada_dias: t.recurrence_days } : {}), so_minha: !!t.private, ...(Array.isArray(t.subtasks) && t.subtasks.length ? { passos: (t.subtasks as { t: string }[]).map(p => String(p.t)) } : {}) } };
      }
      const volta: Json = { tarefa_id: id, confirmado: true };
      if ("titulo" in a) volta.titulo = t.title;
      if ("dia" in a) volta.dia = t.due_date;
      if ("hora" in a) volta.hora = s(t.due_time);
      if ("repetir_a_cada_dias" in a) volta.repetir_a_cada_dias = t.recurrence_days ?? 0;
      if ("so_minha" in a) volta.so_minha = !!t.private;
      // quem faz e revezar voltam pelo id exato (lerQuem aceita o id de quem mora) e podem ter tirado o "só minha"
      if ("quem_faz" in a || "revezar" in a) {
        const r = t.opts && typeof t.opts === "object" && Array.isArray((t.opts as Json).r) ? ((t.opts as Json).r as string[]) : [];
        volta.revezar = r.length >= 2 ? r : [];
        volta.quem_faz = t.assigned_to ?? "";
        volta.so_minha = !!t.private;
        if ((t.opts as Json | null)?.rj === true) volta._rj = true;
      }
      if ("passos" in a) volta.passos = Array.isArray(t.subtasks) ? t.subtasks : []; // os objetos inteiros: o feito e o id voltam
      if ("comodo" in a) volta.comodo = typeof (t.opts as Json | null)?.c === "string" ? (t.opts as Json).c : ""; // volta pelo id do cômodo
      return { bloco: "editar_tarefa", args: volta };
    }
    case "editar_compromisso": case "apagar_compromisso": {
      const id = lerId(a.compromisso_id);
      const { data: e } = id ? await c.db.from("events").select("title,on_day,at_time,end_time,place,private,yearly").eq("id", id).maybeSingle() : { data: null };
      if (!e) return null;
      if (nome === "apagar_compromisso") {
        return { bloco: "criar_compromisso", args: { titulo: e.title, dia: e.on_day, ...(e.at_time ? { hora: s(e.at_time) } : {}), ...(e.end_time ? { hora_fim: s(e.end_time) } : {}), ...(e.place ? { local: e.place } : {}), so_minha: !!e.private, ...(e.yearly ? { todo_ano: true } : {}) } };
      }
      const volta: Json = { compromisso_id: id, confirmado: true };
      if ("titulo" in a) volta.titulo = e.title;
      if ("dia" in a) volta.dia = e.on_day;
      if ("hora" in a) volta.hora = s(e.at_time);
      if ("hora_fim" in a) volta.hora_fim = s(e.end_time);
      if ("local" in a) volta.local = e.place ?? "";
      return { bloco: "editar_compromisso", args: volta };
    }
    case "editar_anotacao": case "apagar_anotacao": {
      const id = lerId(a.anotacao_id);
      const { data: n } = id ? await c.db.from("notes").select("body,pinned").eq("id", id).maybeSingle() : { data: null };
      if (!n) return null;
      if (nome === "apagar_anotacao") return { bloco: "anotar", args: { texto: n.body } };
      const volta: Json = { anotacao_id: id, confirmado: true };
      if ("texto" in a) volta.texto = n.body;
      if ("fixada" in a) volta.fixada = !!n.pinned;
      return { bloco: "editar_anotacao", args: volta };
    }
    case "criar_conta": return criado("apagar_conta", "conta_id");
    case "anotar_gasto": return criado("apagar_gasto", "gasto_id");
    case "pagar_conta": case "desmarcar_conta": {
      const id = lerId(a.conta_id);
      const mes = lerMes(a.mes, c.hoje);
      if (!id || !mes) return null;
      const { data: p } = await c.db.from("bill_payments").select("paid,amount").eq("bill_id", id).eq("month", mes).maybeSingle();
      const args = { conta_id: id, mes: mes.slice(0, 7), confirmado: true };
      if (nome === "pagar_conta") return p?.paid ? null : { bloco: "desmarcar_conta", args };
      return p?.paid ? { bloco: "pagar_conta", args: { ...args, valor: Number(p.amount) } } : null;
    }
    case "editar_conta": case "apagar_conta": {
      const id = lerId(a.conta_id);
      const { data: b } = id
        ? await c.db.from("bills").select("title,amount,due_day,variable,recurring,month,start_month,private,assigned_to,split").eq("id", id).eq("household_id", c.casa).maybeSingle()
        : { data: null };
      if (!b) return null;
      const nomeDe = async (u: string | null) => {
        if (!u) return "";
        if (u === c.eu) return "eu";
        const { data: m } = await c.db.from("members").select("display_name").eq("household_id", c.casa).eq("user_id", u).maybeSingle();
        return (m?.display_name as string | undefined) ?? "";
      };
      if (nome === "apagar_conta") {
        const quem = b.private ? "" : await nomeDe(b.assigned_to);
        return {
          bloco: "criar_conta",
          args: {
            titulo: b.title, dia_vencimento: b.due_day, ...(b.amount !== null ? { valor: Number(b.amount) } : {}), varia: !!b.variable,
            repete: b.recurring ? "todo_mes" : "uma_vez", ...((b.recurring ? b.start_month : b.month) ? { mes: String(b.recurring ? b.start_month : b.month).slice(0, 7) } : {}),
            so_minha: !!b.private, ...(quem ? { quem_paga: quem } : {}),
          },
        };
      }
      const volta: Json = { conta_id: id, confirmado: true };
      if ("titulo" in a) volta.titulo = b.title;
      if ("valor" in a && b.amount !== null) volta.valor = Number(b.amount);
      if ("dia_vencimento" in a) volta.dia_vencimento = b.due_day;
      if ("quem_paga" in a) volta.quem_paga = await nomeDe(b.assigned_to);
      // a divisão volta pelo id de cada morador (lerQuem aceita o id); sem divisão antes, partes vazias
      if ("dividir" in a) {
        const sp = b.split as { mode?: string; parts?: { u?: string; v?: number | null }[] } | null;
        volta.dividir = sp?.parts?.length
          ? { modo: MODO_DIVISAO_DE[sp.mode ?? "eq"] ?? "igual", partes: sp.parts.filter(p => p.u).map(p => ({ quem: p.u!, ...(sp.mode !== "eq" && typeof p.v === "number" ? { valor: p.v } : {}) })) }
          : { modo: "igual", partes: [] };
      }
      return Object.keys(volta).length > 2 ? { bloco: "editar_conta", args: volta } : null;
    }
    case "apagar_gasto": {
      const id = lerId(a.gasto_id);
      const { data: g } = id ? await c.db.from("expenses").select("title,amount,category,day,private").eq("id", id).maybeSingle() : { data: null };
      if (!g) return null;
      return {
        bloco: "anotar_gasto",
        args: { titulo: String(g.title).slice(0, 40), valor: Number(g.amount), dia: String(g.day).slice(0, 10), ...(TIPOS_DE_GASTO.includes(g.category as string) ? { tipo: g.category } : {}), da_casa: !g.private },
      };
    }
    case "mudar_plano": {
      const { data: h } = await c.db.from("households").select("money_plan,market_budget,market_budget_period").eq("id", c.casa).maybeSingle();
      if (!h) return null;
      const volta = voltaDoPlano(a, h.money_plan as PlanoDinheiro | null, h as Verba);
      return volta ? { bloco: "mudar_plano", args: volta } : null;
    }
    case "registrar_compra": {
      // o desfazer apaga a compra e devolve à lista o que saiu dela (lido antes de aplicar)
      if (a.tirar_da_lista === false || !Array.isArray(a.itens)) return criado("apagar_compra", "compra_id");
      const { data: lista } = await c.db.from("shopping_items").select("id,title,quantity").eq("household_id", c.casa).limit(500);
      const usados = new Set<string>();
      const devolver = (a.itens as Json[]).flatMap(i => {
        const k = chaveDoProduto(String(i?.nome ?? ""));
        const s = (lista ?? []).find(x => !usados.has(x.id) && chaveDoProduto(x.title) === k);
        if (!s) return [];
        usados.add(s.id);
        return [{ nome: s.title, ...(s.quantity ? { quantidade: s.quantity } : {}) }];
      });
      return async () => (c.criado ? { bloco: "apagar_compra", args: { compra_id: c.criado, ...(devolver.length ? { devolver } : {}), confirmado: true } } : null);
    }
    case "anotar_treino": {
      // volta com as séries que o dia tinha em cada exercício (sem nada antes, séries vazias tiram)
      const id = lerId(a.habito_id);
      const { data: g } = id ? await c.db.from("goals").select("cfg,kind").eq("id", id).eq("household_id", c.casa).maybeSingle() : { data: null };
      if (!g || g.kind !== "gym" || !Array.isArray(a.exercicios)) return null;
      const r = lerAnotarTreino(a, g.cfg as Json | null, c.hoje);
      if ("erro" in r) return null;
      const { data: es } = await c.db.from("goal_entries").select("note,info").eq("goal_id", id).eq("user_id", c.eu).eq("on_day", r.dia).limit(100);
      const exercicios = r.exercicios.map(e => {
        const ja = e.id ? (es ?? []).find(x => String(x.note ?? "").startsWith(e.id + "|")) : null;
        const s = Array.isArray((ja?.info as Json | null)?.s) ? ((ja!.info as Json).s as [number, number][]) : [];
        return { nome: e.nome, series: s.map(y => ({ kg: Number(y[0]) || 0, repeticoes: Math.max(1, Math.round(Number(y[1]) || 1)) })) };
      });
      return { bloco: "anotar_treino", args: { habito_id: id, dia: r.dia, exercicios } };
    }
    case "registrar_progresso": return criado("apagar_registro", "registro_id");
    // a dívida com a conta da parcela: o desfazer apaga as duas (a conta só se ainda não tem pagamento)
    case "criar_meta": return async () => (c.criado ? { bloco: "apagar_habito", args: { habito_id: c.criado, confirmado: true, ...(c.contaCriada ? { conta_junto: c.contaCriada } : {}) } } : null);
    case "montar_treino": case "montar_dieta": {
      // criou: volta apagando (o treino leva as tarefas dele); trocou: volta com o plano de antes
      const id = a.habito_id ? lerId(a.habito_id) : null;
      if (!a.habito_id) return criado("apagar_habito", "habito_id");
      const { data: g } = id ? await c.db.from("goals").select("title,kind,cfg,private,target").eq("id", id).eq("household_id", c.casa).maybeSingle() : { data: null };
      if (!g) return null;
      const cfg = g.cfg as Json | null;
      if (nome === "montar_dieta") {
        const refeicoes = refeicoesDoCfg(cfg);
        if (!refeicoes.length) return null;
        return { bloco: nome, args: { habito_id: id, titulo: g.title, refeicoes, dias: Array.isArray(cfg?.wd) ? cfg!.wd : [0, 1, 2, 3, 4, 5, 6], pessoas: Number(cfg?.ppl) || 1, confirmado: true } };
      }
      const treinos = treinosDoCfg(cfg).filter(t => (t.exercicios as string[]).length);
      if (!treinos.length) return null;
      const { data: ts } = await c.db.from("tasks").select("id,title,status,created_by,recurrence_days,due_date,due_time").eq("household_id", c.casa).eq("created_by", c.eu).eq("status", "open").eq("recurrence_days", 7).limit(500);
      const semDias = treinos.every(t => !(t.dias as number[]).length);
      return {
        bloco: nome,
        args: {
          habito_id: id, titulo: g.title, treinos, ...(semDias && Number(g.target) >= 1 && Number(g.target) <= 7 ? { vezes_por_semana: Number(g.target) } : {}),
          por_em_tarefas: agendaJaEmTarefas(agendaDoTreino(cfg), (ts ?? []) as TarefaDaAgenda[], c.eu), so_minha: !!g.private, confirmado: true, _sr_exato: true,
        },
      };
    }
    case "editar_habito": case "pausar_habito": case "apagar_habito": {
      const id = lerId(a.habito_id);
      const { data: g } = id
        ? await c.db.from("goals").select("title,kind,target,unit,start_value,period,due,status,cfg,private").eq("id", id).eq("household_id", c.casa).maybeSingle()
        : { data: null };
      if (!g) return null;
      if (nome === "pausar_habito") {
        // pausar só parte do ativo (a pausa nasce hoje e retomar a tira inteira); retomar volta com os dias que faltavam
        if (g.status !== "paused") return { bloco: "pausar_habito", args: { habito_id: id, retomar: true, confirmado: true } };
        const ate = pausaAteDe(g.cfg as Json | null);
        const dias = ate ? Math.max(1, Math.round((Date.parse(ate) - Date.parse(c.hoje)) / 864e5) + 1) : 0;
        return { bloco: "pausar_habito", args: { habito_id: id, dias, confirmado: true } };
      }
      if (nome === "apagar_habito") {
        const tipo = ({ save: "guardar", number: "numero", count: "contar" } as Record<string, string>)[g.kind as string];
        if (!tipo || !(Number(g.target) > 0)) return null; // o hábito se recria no app (tem lembrete, dias e tarefa ligada)
        return {
          bloco: "criar_meta",
          args: {
            titulo: g.title, tipo, alvo: Number(g.target), ...(g.unit && tipo !== "guardar" ? { unidade: g.unit } : {}),
            ...(tipo === "numero" && g.start_value !== null ? { inicio: Number(g.start_value) } : {}), ...(g.due && String(g.due) >= c.hoje ? { prazo: String(g.due).slice(0, 10) } : {}),
            so_minha: !!g.private,
          },
        };
      }
      const volta: Json = { habito_id: id, confirmado: true };
      if ("titulo" in a) volta.titulo = g.title;
      if ("alvo" in a && Number(g.target) > 0) volta.alvo = Number(g.target);
      if ("periodo" in a && (g.period === "day" || g.period === "week")) volta.periodo = g.period;
      if ("prazo" in a) volta.prazo = g.due ? String(g.due).slice(0, 10) : "";
      return Object.keys(volta).length > 2 ? { bloco: "editar_habito", args: volta } : null;
    }
    case "apagar_registro": {
      const id = lerId(a.registro_id);
      const { data: e } = id ? await c.db.from("goal_entries").select("goal_id,amount,on_day,note").eq("id", id).eq("household_id", c.casa).maybeSingle() : { data: null };
      if (!e) return null;
      return { bloco: "registrar_progresso", args: { habito_id: e.goal_id, quantidade: Number(e.amount), dia: String(e.on_day).slice(0, 10), ...(e.note ? { nota: e.note } : {}) } };
    }
    case "parar_remedio": {
      const g = lerId(a.remedio_id);
      const { data: t } = g ? await c.db.from("tasks").select("repeat_until").eq("household_id", c.casa).eq("status", "open").eq("opts->rem->>g", g).limit(1).maybeSingle() : { data: null };
      return t ? { bloco: "retomar_remedio", args: { remedio_id: g, ...(t.repeat_until ? { ate: String(t.repeat_until).slice(0, 10) } : {}) } } : null;
    }
    case "retomar_remedio": { const g = lerId(a.remedio_id); return g ? { bloco: "parar_remedio", args: { remedio_id: g, confirmado: true } } : null; }
    case "montar_escala": {
      // a rotina que existia volta inteira (o cfg de antes); a que nasce agora volta apagada
      const { data: g } = await c.db.from("goals").select("cfg").eq("household_id", c.casa).eq("kind", "rotina").eq("created_by", c.eu).eq("status", "active").order("created_at", { ascending: false }).limit(1).maybeSingle();
      return g ? (g.cfg && typeof g.cfg === "object" ? { bloco: "restaurar_rotina", args: { cfg: g.cfg } } : null) : { bloco: "restaurar_rotina", args: { apagar: true } };
    }
    case "mudar_dia_da_rotina": {
      // troca_com volta trocando de novo; vira volta ao que o dia era (a troca de antes, ou o da escala)
      if (typeof a.troca_com === "string") return { bloco: nome, args: { dia: a.dia, troca_com: a.troca_com, confirmado: true } };
      const { data: g } = await c.db.from("goals").select("cfg").eq("household_id", c.casa).eq("kind", "rotina").eq("created_by", c.eu).eq("status", "active").order("created_at", { ascending: false }).limit(1).maybeSingle();
      return g?.cfg && typeof a.dia === "string" ? { bloco: nome, args: { dia: a.dia, vira: viraDeAntes(g.cfg as unknown as CfgRotinaCheia, a.dia), confirmado: true } } : null;
    }
    /* ---------- rodada 6 (Gus, 07/12/2026) ---------- */
    case "concluir_tarefa": case "reabrir_tarefa": {
      // só volta o que este pedido mudou de fato (a que já estava feita, ou já aberta, fica como está)
      const id = lerId(a.tarefa_id);
      const { data: t } = id ? await c.db.from("tasks").select("status").eq("id", id).maybeSingle() : { data: null };
      if (!t) return null;
      if (nome === "concluir_tarefa") return t.status === "open" ? { bloco: "reabrir_tarefa", args: { tarefa_id: id, confirmado: true } } : null;
      return t.status !== "open" ? { bloco: "concluir_tarefa", args: { tarefa_id: id } } : null;
    }
    case "mudar_item_compra": {
      const { data: lista } = await c.db.from("shopping_items").select("title,quantity").eq("household_id", c.casa).eq("checked", false).limit(500);
      const [i] = typeof a.item === "string" ? acharPorNome(a.item, lista ?? []) : [];
      if (!i) return null;
      const novoNome = typeof a.titulo === "string" && a.titulo.trim() ? a.titulo.trim().slice(0, 60) : i.title;
      return { bloco: "mudar_item_compra", args: { item: novoNome, ...(novoNome !== i.title ? { titulo: i.title } : {}), ...("quantidade" in a ? { quantidade: i.quantity ?? "" } : {}), confirmado: true } };
    }
    case "repetir_na_lista": {
      const { data: fs } = await c.db.from("shopping_templates").select("title,repeat_days").eq("household_id", c.casa).limit(1000);
      const [f] = typeof a.item === "string" ? acharPorNome(a.item, fs ?? []) : [];
      return { bloco: "repetir_na_lista", args: { item: f?.title ?? a.item, a_cada_dias: Number(f?.repeat_days) || 0 } };
    }
    case "adicionar_outra_lista": case "tirar_da_outra_lista": {
      const { data: os } = await c.db.from("shop_others").select("id,list,title,done,private,created_by").eq("household_id", c.casa).limit(1000);
      const outros = (os ?? []) as OutroLido[];
      if (nome === "adicionar_outra_lista") {
        const r = lerOutraLista(a, outros);
        return "erro" in r || !r.novos.length ? null : { bloco: "tirar_da_outra_lista", args: { lista: r.lista, itens: r.novos, confirmado: true } };
      }
      const lista = nomeDaOutraLista(a.lista, outros);
      const abertos = outros.filter(o => o.list === lista && !o.done);
      const sai = (Array.isArray(a.itens) ? a.itens : []).flatMap(n => (typeof n === "string" ? acharPorNome(n, abertos) : []));
      return sai.length ? { bloco: "adicionar_outra_lista", args: { lista, itens: sai.map(o => o.title).slice(0, 20), so_minha: sai.some(o => o.private) } } : null;
    }
    case "editar_gasto": {
      const id = lerId(a.gasto_id);
      const { data: g } = id ? await c.db.from("expenses").select("title,amount,day,category,private").eq("id", id).maybeSingle() : { data: null };
      if (!g) return null;
      const volta: Json = { gasto_id: id, confirmado: true };
      if ("titulo" in a) volta.titulo = String(g.title).slice(0, 40);
      if ("valor" in a) volta.valor = Number(g.amount);
      if ("dia" in a) volta.dia = String(g.day).slice(0, 10);
      if ("tipo" in a && TIPOS_DE_GASTO.includes(g.category as string)) volta.tipo = g.category;
      if ("da_casa" in a) volta.da_casa = !g.private;
      return Object.keys(volta).length > 2 ? { bloco: "editar_gasto", args: volta } : null;
    }
    case "mudar_renda": {
      const { data: r } = await c.db.from("incomes").select("amount,shared").eq("household_id", c.casa).eq("user_id", c.eu).maybeSingle();
      return r && Number(r.amount) > 0 ? { bloco: "mudar_renda", args: { valor: Number(r.amount), casa_ve: !!r.shared, confirmado: true } } : null;
    }
    case "anotar_entrada": return criado("apagar_entrada", "entrada_id");
    case "editar_entrada": case "apagar_entrada": {
      const id = lerId(a.entrada_id);
      const { data: e } = id ? await c.db.from("income_extras").select("title,amount,recurring,month,private").eq("id", id).eq("user_id", c.eu).maybeSingle() : { data: null };
      if (!e) return null;
      if (nome === "apagar_entrada") {
        return { bloco: "anotar_entrada", args: { titulo: String(e.title).slice(0, 40), valor: Number(e.amount), mes: String(e.month).slice(0, 7), todo_mes: !!e.recurring, so_minha: !!e.private } };
      }
      const volta: Json = { entrada_id: id, confirmado: true };
      if ("titulo" in a) volta.titulo = String(e.title).slice(0, 40);
      if ("valor" in a) volta.valor = Number(e.amount);
      if ("todo_mes" in a) volta.todo_mes = !!e.recurring;
      return Object.keys(volta).length > 2 ? { bloco: "editar_entrada", args: volta } : null;
    }
    case "acertar": return criado("apagar_acerto", "acerto_id");
    case "apagar_acerto": {
      const id = lerId(a.acerto_id);
      const { data: x } = id ? await c.db.from("settlements").select("other_id,amount,inbound").eq("id", id).eq("user_id", c.eu).maybeSingle() : { data: null };
      return x ? { bloco: "acertar", args: { com: x.other_id, valor: Number(x.amount), recebi: !!x.inbound, confirmado: true } } : null;
    }
    case "escrever_no_mural": return criado("apagar_do_mural", "recado_id");
    case "apagar_do_mural": {
      const id = lerId(a.recado_id);
      const { data: p } = id ? await c.db.from("house_posts").select("body").eq("id", id).eq("user_id", c.eu).maybeSingle() : { data: null };
      return p ? { bloco: "escrever_no_mural", args: { texto: p.body } } : null;
    }
    case "adicionar_filme": return criado("apagar_filme", "filme_id");
    case "marcar_filme_visto": case "apagar_filme": {
      const id = lerId(a.filme_id);
      const { data: m } = id ? await c.db.from("movies").select("title,year,watched_on").eq("id", id).eq("household_id", c.casa).maybeSingle() : { data: null };
      if (!m) return null;
      if (nome === "marcar_filme_visto") return { bloco: "marcar_filme_visto", args: { filme_id: id, visto: !!m.watched_on } };
      return { bloco: "adicionar_filme", args: { titulo: m.title, ...(m.year ? { ano: m.year } : {}), ja_vi: !!m.watched_on } };
    }
    case "criar_remedio": return criado("apagar_remedio", "remedio_id");
    case "apagar_remedio": {
      const g = lerId(a.remedio_id);
      const { data: ts } = g ? await c.db.from("tasks").select("id,title,due_date,due_time,recurrence_days,repeat_until,private,opts,created_by,status").eq("household_id", c.casa).eq("status", "open").eq("opts->rem->>g", g).limit(20) : { data: null };
      const hs = ((ts ?? []) as HorarioLido[]).filter(t => grupoDoRemedio(t) === g && t.status === "open");
      if (!hs.length || hs.some(t => t.recurrence_days !== 1 && t.recurrence_days !== 7)) return null; // a cada N dias se refaz no app
      const [r] = remediosDe(hs);
      const comeca = hs.map(t => String(t.due_date).slice(0, 10)).sort()[0];
      return { bloco: "criar_remedio", args: { nome: r.nome, ...(r.dose ? { dose: r.dose } : {}), horarios: r.horarios, ...(r.dias_da_semana ? { dias_da_semana: r.dias_da_semana } : {}), comeca, ...(r.ate ? { ate: r.ate } : {}), so_minha: r.so_minha } };
    }
    case "abastecer": return criado("apagar_abastecimento", "abastecimento_id");
    case "apagar_abastecimento": {
      const id = lerId(a.abastecimento_id);
      const { data: l } = id ? await c.db.from("fuel_logs").select("car_id,amount,price,fuel,km,on_day,full_tank").eq("id", id).eq("household_id", c.casa).maybeSingle() : { data: null };
      if (!l) return null;
      const { data: carro } = await c.db.from("cars").select("name").eq("id", l.car_id).maybeSingle();
      if (!carro) return null;
      return {
        bloco: "abastecer",
        args: { carro: carro.name, valor: Number(l.amount), preco_litro: Number(l.price), combustivel: Object.entries(COMBUSTIVEIS).find(([, v]) => v === l.fuel)?.[0] ?? "gasolina", ...(l.km !== null ? { km: l.km } : {}), tanque_cheio: !!l.full_tank, dia: String(l.on_day).slice(0, 10) },
      };
    }
    case "pausar_dias": return typeof a.ate === "string" && a.ate ? { bloco: "pausar_dias", args: { ate: "", confirmado: true } } : null;
    default: return null;
  }
}

export const propostaValida = (v: unknown) => {
  const { bloco, args } = (typeof v === "object" && v !== null ? v : {}) as { bloco?: unknown; args?: unknown };
  return typeof bloco === "string" && aplicavelNoServidor(bloco) && typeof args === "object" && args !== null && !Array.isArray(args);
};

/** Aplica uma proposta aprovada no cartão e devolve o caminho de volta dela. */
export async function aplicarUma(c: Ctx, bloco: string, args: Json): Promise<{ ok: boolean; texto: string; desfazer: Desfazer }> {
  const a = { ...args, confirmado: true }; // o cartão aprovado é a confirmação da pessoa
  c.criado = undefined; c.contaCriada = undefined; // no pacote, o id criado é sempre o desta proposta
  try {
    const volta = await antesDeAplicar(c, bloco, a);
    const r = await chamar(c, bloco, a) as { content: { text: string }[]; isError: boolean };
    const desfazer = r.isError ? null : typeof volta === "function" ? await volta() : volta;
    return { ok: !r.isError, texto: r.content[0]?.text ?? "", desfazer };
  } catch {
    return { ok: false, texto: "Algo falhou no Homya. Tente de novo em instantes.", desfazer: null };
  }
}
