// Homya 2 — o executor dos blocos (o que cada bloco faz no banco), dividido entre o conector MCP (index.ts) e o chat do app
// (rota /chat). Sempre com o cliente da PESSOA (o RLS de sempre); cada gravação vai para public.h2_registro.
// @ts-ignore o Deno exige a extensão .ts
import { comidaDaReceita, passosDe, type Receita } from "./receitas.ts";
import type { SupabaseClient } from "npm:@supabase/supabase-js@2";
import {
  lerNovaCompra, chaveDoProduto, precosDaCasa, textoDosPrecos, lerAnotarTreino, registroDoExercicio, resumoDasSeries, type ItemComprado, type CompraRegistrada, type ExercicioTreino,
  lerEscala, cfgComEscala, tamanhoDaRotina, lerMudarDiaDaRotina, proximosDiasDaRotina, type CfgRotinaCheia,
  lerMudarItem, lerRepetir, lerOutraLista, linhaOutro, textoDasOutrasListas, nomeDaOutraLista, acharPorNome, type OutroLido, lerEdicaoGasto, lerRenda, lerQuantoPonho, lerNovaEntrada, linhaEntrada, lerEdicaoEntrada, lerAcerto,
  lerRecado, normalizar, lerAnotarComida, lerExtrasDoDia, lerRefeicoesFeitas, infoDoDiaDaDieta, tirarExtra, somaDosExtras, linhaDoExtra, EXTRAS_DA_DIETA_MAX, lerVezes, linhasDaCompraParcelada, lerParcelaDoGasto, PARCELAS_A_APAGAR, fontesDaRenda, textoDasFontes, lerFazerJunto, duplaParaMim, linhaDaDupla, type DuplaLida, lerReceita, lerPrato, lerPet, lerCuidadoDoPet, cuidadosDeSempreDoPet, tituloDoCuidadoDoPet, restaDaRacao, CATEGORIA_DO_PET, lerNovoFilme, linhaFilme, vistoDoFilme, lerNovoRemedio, linhasDoNovoRemedio, remediosDe, textoDosRemedios, grupoDoRemedio, type HorarioLido, lerAbastecer, lerPausaDias, NOME_COMBUSTIVEL,
  blocosDaRotina, comodosDaCasa, nomeDoComodo, type Comodo, compromissoNoDia, lerLembrar, textoDaMemoria, estruturaDoPlano, lerMudarPlano, textoDoPlano, type PlanoDinheiro, type Verba, estruturaDosGastos, lerEdicaoConta, lerNovaConta, lerNovoGasto, lerPagar, linhaConta, linhaGasto, textoDosGastos, contaValeNoMes, dm, ehHabitoDoApp, ehMeta, estruturaDasContas, estruturaDoDia, estruturaDoPeriodo, extraNoMes, lerApagar, lerBusca, lerEdicaoHabito, lerNovaMeta, lerTreino, lerDieta, agendaDoTreino, planoDaAgendaTreino, type TarefaDaAgenda, estruturaDoTreinoEDieta, textoDoTreinoEDieta, estruturaDaDivisao, textoDaDivisao, type ConclusaoLida, type TarefaDaCasa, lerPausa, lerRegistro, pausaDoHabito, pausaAteDe, REGISTRAVEIS, lerCompras, lerDia, lerEdicaoAnotacao, lerEdicaoCompromisso, lerEdicaoTarefa, lerId, lerMes, lerNovaTarefa, lerNovoCompromisso, lerPeriodo, lerTirar, linhaCompra, linhaCompromisso, linhaNota, linhaTarefa, moeda, rendaNoMes, somarDias, diaNoFuso, meiaNoiteNoFuso, totaisPorMoeda, feitoDaMeta, tarefaSaida, revezandoTexto, textoDasContas, textoDoDia, textoDoPeriodo, tipoDoDiaDaRotina, tipoDoObjetivo, type CfgDaRotina, type Json, type Quem,
} from "./blocos.ts";

export const texto = (t: string, erro = false) => ({ content: [{ type: "text", text: t }], isError: erro });
/** Leitura: o texto para a conversa e os mesmos dados estruturados (structuredContent, no formato do outputSchema do bloco). */
export const dados = (t: string, s: unknown) => ({ content: [{ type: "text", text: t }], structuredContent: s, isError: false });

/** `criado`: o id do que este pedido acabou de criar (o desfazer do chat usa este, nunca "o último do registro", que outro pedido pode ter mudado). */
export type Ctx = { db: SupabaseClient; eu: string; casa: string; casas: { id: string; name: string }[]; hoje: string; tz: string; cliente: string; criado?: string; contaCriada?: string; registros?: string[]; volta?: { bloco: string; args: Json }; alvo?: { t: string; id: string } };

const COLS_TAREFA = "id,title,due_date,due_time,private,recurrence_days,assigned_to,created_by,opts,subtasks";
const COLS_COMPROMISSO = "id,title,on_day,end_day,yearly,at_time,end_time,place";

/** Os nomes de quem mora na casa (para "quem faz"), nunca o e-mail; o id só fica aqui dentro. */
/** Os cômodos da casa (households.rooms; sem lista, os de fábrica do app). */
export async function comodosDe(c: Ctx): Promise<Comodo[]> {
  const { data } = await c.db.from("households").select("rooms").eq("id", c.casa).maybeSingle();
  return comodosDaCasa(data?.rooms);
}

export async function quemDaCasa(c: Ctx): Promise<Quem & { moradores: { nome: string; papel: string; user_id: string }[] }> {
  const { data } = await c.db.from("members").select("user_id,display_name,role").eq("household_id", c.casa).limit(50);
  const ms = (data ?? []).map(m => ({
    user_id: m.user_id as string, nome: (m.display_name as string) || "Sem nome",
    papel: m.role === "owner" ? "dono" : m.role === "dependent" ? "dependente" : "morador",
  }));
  return { eu: c.eu, nomes: new Map(ms.map(m => [m.user_id, m.user_id === c.eu ? "você" : m.nome])), moradores: ms };
}

/** Só quem criou muda ou apaga a tarefa (a regra do app; a casa vota para tirar a de outra pessoa). */
type MinhaTarefa = { title: string; private: boolean | null; recurrence_days: number | null; assigned_to: string | null; opts: Record<string, unknown> | null; subtasks: { id: string; t: string; done: boolean }[] | null };
async function minhaTarefa(c: Ctx, id: string): Promise<MinhaTarefa | { erro: string }> {
  const { data } = await c.db.from("tasks").select("id,title,created_by,private,recurrence_days,assigned_to,opts,subtasks").eq("id", id).maybeSingle();
  if (!data) return { erro: "Tarefa não encontrada: pegue o id em ver_dia ou ver_tarefas." };
  if (data.created_by !== c.eu) return { erro: `"${data.title}" foi criada por outra pessoa da casa: só ela muda ou apaga (no app, a casa pode votar para tirar).` };
  return data as unknown as MinhaTarefa;
}

/* o banco (v191) só aceita estas tabelas em alvo: as outras (contas, gastos, plano, memória) entram sem alvo, com o id e o resumo */
const ALVOS_DO_REGISTRO = new Set(["tasks", "events", "shopping_items", "notes"]);

export async function registrar(c: Ctx, bloco: string, resumo: string, alvo?: string, alvoId?: string) {
  if (alvoId) c.criado = alvoId;
  c.alvo = alvo && alvoId ? { t: alvo, id: alvoId } : undefined;
  const { data } = await c.db.from("h2_registro").insert({ cliente: c.cliente, bloco, resumo: resumo.slice(0, 200), alvo: alvo && ALVOS_DO_REGISTRO.has(alvo) ? alvo : null, alvo_id: alvoId ?? null }).select("id").maybeSingle();
  // o id da linha, para o conector guardar nela o caminho de volta (Desfazer, v223)
  if (data?.id) (c.registros ??= []).push(String(data.id));
}

/** O hábito junto sem o limite do Grátis? (o Plus da pessoa ou da casa, ou os planos desligados, como no app; sem resposta, com limite) */
async function duplasSemLimite(c: Ctx): Promise<boolean> {
  const [pl, fl] = await Promise.all([c.db.from("user_plans").select("user_id,until,lifetime,casa"), c.db.from("app_config").select("key,value").eq("key", "flags")]);
  if (pl.error || fl.error) return false;
  if (((fl.data ?? [])[0]?.value as Json | undefined)?.planos !== true) return true;
  const agora = Date.now();
  return (pl.data ?? []).some(p => (p.lifetime || !p.until || Date.parse(p.until as string) > agora) && (p.user_id === c.eu || p.casa !== false));
}

export async function chamar(c: Ctx, nome: string, a: Json) {
  switch (nome) {
    case "ver_casas":
      return dados(
        c.casas.length === 1 ? `Uma casa: "${c.casas[0].name}".` : `Casas: ${c.casas.map(x => `"${x.name}"`).join(", ")}. Pergunte em qual mexer.`,
        { casas: c.casas.map(x => x.name) },
      );
    /* o que era "Só eu" fica guardado mas fora da Mya e do conector, como no app (Gus 22/12/2026, DEC-M-228): as leituras pedem private = false */
    case "ver_dia": {
      const dia = lerDia(a.dia, c.hoje);
      if (!dia) return texto("Dia no formato AAAA-MM-DD.", true);
      const [t, e, s] = await Promise.all([
        c.db.from("tasks").select(COLS_TAREFA).eq("household_id", c.casa).eq("private", false).eq("status", "open").lte("due_date", dia).limit(200),
        // o do dia, o de vários dias que passa por ele e o anual (mesma regra do app: compromissoHoje)
        c.db.from("events").select(COLS_COMPROMISSO).eq("household_id", c.casa).eq("private", false).lte("on_day", dia)
          .or(`yearly.eq.true,on_day.eq.${dia},end_day.gte.${dia}`).limit(500),
        c.db.from("shopping_items").select("title,quantity").eq("household_id", c.casa).eq("checked", false).limit(200),
      ]);
      if (t.error || e.error || s.error) return texto("Não deu para ler o dia agora. Tente de novo.", true);
      const cs = e.data.filter(x => compromissoNoDia(x, dia));
      const q = await quemDaCasa(c);
      return dados(textoDoDia(dia, t.data, cs, s.data, q), estruturaDoDia(dia, t.data, cs, s.data, q));
    }
    case "criar_tarefa": {
      // quem faz e revezar pedem os nomes de quem mora na casa (só lê quando vieram)
      const q = a.quem_faz || (Array.isArray(a.revezar) && a.revezar.length) ? await quemDaCasa(c) : null;
      const n = lerNovaTarefa(a, c.hoje, q?.moradores ?? [], c.eu, a.comodo ? await comodosDe(c) : undefined);
      if ("erro" in n) return texto(n.erro, true);
      const { data, error } = await c.db.from("tasks").insert(linhaTarefa(n, c.casa, c.eu)).select("id").single();
      if (error) return texto("O Homya recusou a tarefa.", true);
      await registrar(c, nome, `Criou a tarefa "${n.titulo}" para ${dm(n.dia)}`, "tasks", data.id);
      const nomeDe = (u: string) => (u === c.eu ? "você" : q?.nomes.get(u) ?? "outra pessoa");
      const vez = n.revezar ? ` (revezando: ${n.revezar.map(nomeDe).join(", ")})` : n.quem ? ` (quem faz: ${nomeDe(n.quem)})` : "";
      return texto(`Tarefa criada: "${n.titulo}" em ${dm(n.dia)}${n.hora ? " às " + n.hora : ""}${n.soMinha ? " (só sua)" : vez}${n.comodo ? ` [${n.comodo}]` : ""}${n.passos?.length ? `, com ${n.passos.length} passos` : ""}. id ${data.id}`);
    }
    case "concluir_tarefa": {
      const id = lerId(a.tarefa_id);
      if (!id) return texto("tarefa_id inválido: pegue o id em ver_dia.", true);
      const { data: t } = await c.db.from("tasks").select("id,title,status").eq("id", id).maybeSingle();
      if (!t) return texto("Tarefa não encontrada.", true);
      if (t.status !== "open") return texto(`"${t.title}" já estava feita.`);
      const { error } = await c.db.rpc("complete_task", { p_task_id: id, p_today: c.hoje, p_done_at: new Date().toISOString() });
      if (error) return texto("O Homya recusou concluir a tarefa.", true);
      await registrar(c, nome, `Concluiu "${t.title}"`, "tasks", id);
      return texto(`Feito: "${t.title}".`);
    }
    case "criar_compromisso": {
      const n = lerNovoCompromisso(a);
      if ("erro" in n) return texto(n.erro, true);
      const { data, error } = await c.db.from("events").insert(linhaCompromisso(n, c.casa, c.eu)).select("id").single();
      if (error) return texto("O Homya recusou o compromisso.", true);
      await registrar(c, nome, `Marcou "${n.titulo}" em ${dm(n.dia)}`, "events", data.id);
      return texto(`Compromisso marcado: "${n.titulo}" em ${dm(n.dia)}${n.hora ? " às " + n.hora : ""}${n.todoAno ? ", todo ano" : ""}.`);
    }
    case "adicionar_compras": {
      const { data: lista, error: eL } = await c.db.from("shopping_items").select("title").eq("household_id", c.casa).eq("checked", false).limit(500);
      if (eL) return texto("Não deu para ler a lista agora.", true);
      const r = lerCompras(a, lista.map(x => x.title));
      if ("erro" in r) return texto(r.erro, true);
      if (r.novos.length) {
        const { error } = await c.db.from("shopping_items").insert(r.novos.map(i => linhaCompra(i, c.casa, c.eu)));
        if (error) return texto("O Homya recusou os itens.", true);
        await registrar(c, nome, `Pôs na lista: ${r.novos.map(i => i.nome).join(", ")}`, "shopping_items");
      }
      return texto(
        (r.novos.length ? `Na lista: ${r.novos.map(i => i.nome).join(", ")}.` : "Nada novo para pôr.") +
          (r.repetidos.length ? ` Já estavam: ${r.repetidos.join(", ")}.` : ""),
      );
    }
    case "ver_memoria": {
      const { data, error } = await c.db.from("memory_facts").select("id,categoria,chave,valor").eq("owner_id", c.eu).order("updated_at", { ascending: false }).limit(100);
      if (error) return texto("Não deu para ler a memória agora.", true);
      const ms = (data ?? []) as { id: string; categoria: string; chave: string; valor: string }[];
      return dados(textoDaMemoria(ms), { memoria: ms.map(m => ({ id: m.id, categoria: m.categoria, assunto: m.chave, o_que: m.valor })) });
    }
    case "lembrar": {
      const m = lerLembrar(a);
      if ("erro" in m) return texto(m.erro, true);
      // o mesmo assunto na mesma categoria troca o que estava (a função do banco confere a versão)
      const { data: velho } = await c.db.from("memory_facts").select("id,versao").eq("owner_id", c.eu).eq("categoria", m.categoria).eq("chave", m.chave).maybeSingle();
      const { data, error } = await c.db.rpc("assistente_memoria_salvar", {
        p_id: velho?.id ?? null, p_categoria: m.categoria, p_chave: m.chave, p_valor: m.valor, p_valido_ate: null, p_versao: velho?.versao ?? 1, p_fonte: "assistente_confirmado",
      });
      if (error) return texto(error.code === "54000" ? "A memória está cheia (300 itens): peça para esquecer algo antes." : "O Homya recusou guardar isso.", true);
      await registrar(c, nome, `Lembrou: ${m.chave}`, "memory_facts", (data as { id: string }).id);
      return texto(velho ? `Atualizado: ${m.chave}.` : `Vou lembrar: ${m.valor}`);
    }
    case "esquecer": {
      const id = lerApagar(a, "memoria_id");
      if (typeof id !== "string") return texto(id.erro, true);
      const { data: m } = await c.db.from("memory_facts").select("chave").eq("id", id).eq("owner_id", c.eu).maybeSingle();
      if (!m) return texto("Não achei isso na memória: veja em ver_memoria.", true);
      const { data, error } = await c.db.rpc("assistente_memoria_apagar", { p_id: id });
      if (error || !data) return texto("O Homya recusou esquecer isso.", true);
      await registrar(c, nome, `Esqueceu: ${m.chave}`, "memory_facts", id);
      return texto(`Esquecido: ${m.chave}.`);
    }
    case "anotar": {
      const t = typeof a.texto === "string" ? a.texto.trim() : "";
      if (!t || t.length > 2000) return texto("Mande um texto de até 2000 letras.", true);
      const { data, error } = await c.db.from("notes").insert(linhaNota(t, c.casa, c.eu)).select("id").single();
      if (error) return texto("O Homya recusou a anotação.", true);
      await registrar(c, nome, `Anotou: ${t.slice(0, 80)}`, "notes", data.id);
      return texto("Anotado (só você vê).");
    }
    case "ver_contas": {
      const mes = lerMes(a.mes, c.hoje);
      if (!mes) return texto("Mês no formato AAAA-MM.", true);
      const [b, p] = await Promise.all([
        c.db.from("bills").select("id,title,amount,due_day,variable,currency,recurring,month,active,installments,start_month,created_at,yearly,assigned_to,private").eq("household_id", c.casa).eq("private", false).limit(500),
        c.db.from("bill_payments").select("bill_id,amount,paid,month,left_unpaid").eq("household_id", c.casa).eq("month", mes).limit(500),
      ]);
      if (b.error || p.error) return texto("Não deu para ler as contas agora.", true);
      // a vigência é a mesma do app (contaNoMes): parcelas, anual, início e a inativa que tem pagamento no mês
      const doMes = b.data.filter(x => contaValeNoMes(x, mes, p.data));
      const q = await quemDaCasa(c);
      return dados(textoDasContas(mes, doMes, p.data, q), estruturaDasContas(mes, doMes, p.data, q));
    }
    case "ver_perfil": {
      const [q, comodos] = await Promise.all([quemDaCasa(c), comodosDe(c)]);
      const eu = q.moradores.find(m => m.user_id === c.eu);
      const casa = c.casas.find(x => x.id === c.casa)?.name ?? "";
      const s = {
        nome: eu?.nome ?? "", casa, casas: c.casas.map(x => x.name),
        moradores: q.moradores.filter(m => m.user_id !== c.eu).map(m => ({ nome: m.nome, papel: m.papel })), fuso: c.tz, hoje: c.hoje,
      };
      return dados(
        `${s.nome || "A pessoa"} na casa "${casa}"${s.moradores.length ? `, com ${s.moradores.map(m => m.nome).join(", ")}` : " (mora só)"}. ` +
          `Hoje é ${dm(c.hoje)} (${c.tz}). Cômodos: ${comodos.map(x => x.n).join(", ")}.${c.casas.length > 1 ? ` Outras casas: ${c.casas.filter(x => x.id !== c.casa).map(x => `"${x.name}"`).join(", ")}.` : ""}`,
        s,
      );
    }
    case "ver_periodo": {
      const p = lerPeriodo(a, c.hoje, { de: c.hoje, dias: 7 });
      if ("erro" in p) return texto(p.erro, true);
      const [t, e] = await Promise.all([
        c.db.from("tasks").select(COLS_TAREFA).eq("household_id", c.casa).eq("private", false).eq("status", "open").lte("due_date", p.ate).limit(500),
        c.db.from("events").select(COLS_COMPROMISSO).eq("household_id", c.casa).eq("private", false).lte("on_day", p.ate)
          .or(`yearly.eq.true,on_day.gte.${p.de},end_day.gte.${p.de}`).limit(500),
      ]);
      if (t.error || e.error) return texto("Não deu para ler esses dias agora. Tente de novo.", true);
      const s = estruturaDoPeriodo(p.de, p.ate, t.data, e.data, await quemDaCasa(c));
      return dados(textoDoPeriodo(s), s);
    }
    case "ver_tarefas": {
      const busca = lerBusca(a.busca);
      if (busca && typeof busca === "object") return texto(busca.erro, true);
      const [q, comodos] = await Promise.all([quemDaCasa(c), comodosDe(c)]);
      if (a.situacao === "feitas") {
        const p = lerPeriodo(a, c.hoje, { de: somarDias(c.hoje, -6), dias: 7 });
        if ("erro" in p) return texto(p.erro, true);
        let sel = c.db.from("completions").select("task_id,title,completed_at,due_date,user_id").eq("household_id", c.casa)
          .gte("completed_at", meiaNoiteNoFuso(p.de, c.tz)).lt("completed_at", meiaNoiteNoFuso(somarDias(p.ate, 1), c.tz)).order("completed_at", { ascending: false }).limit(300);
        if (busca) sel = sel.ilike("title", `%${busca}%`);
        const { data, error } = await sel;
        if (error) return texto("Não deu para ler as tarefas feitas agora.", true);
        const lista = data.map(x => ({
          id: (x.task_id as string | null) ?? null, titulo: x.title as string, dia: String(x.due_date ?? "").slice(0, 10), hora: null,
          feita_em: String(x.completed_at), feita_no_dia: diaNoFuso(String(x.completed_at), c.tz), por: q.nomes.get(x.user_id as string) ?? "outra pessoa da casa", repete_a_cada_dias: null, responsavel: null,
        }));
        return dados(
          lista.length ? `Feitas de ${dm(p.de)} a ${dm(p.ate)} (${lista.length}):\n${lista.map(x => `- ${x.titulo} (${x.por}, ${dm(x.feita_no_dia)})`).join("\n")}` : `Nada feito de ${dm(p.de)} a ${dm(p.ate)}.`,
          { situacao: "feitas", tarefas: lista },
        );
      }
      if (a.situacao !== undefined && a.situacao !== "abertas") return texto('situacao: "abertas" ou "feitas".', true);
      let sel = c.db.from("tasks").select(COLS_TAREFA).eq("household_id", c.casa).eq("private", false).eq("status", "open").order("due_date").limit(300);
      if (busca) sel = sel.ilike("title", `%${busca}%`);
      const { data, error } = await sel;
      if (error) return texto("Não deu para ler as tarefas agora.", true);
      const lista = data.map(t => ({ ...tarefaSaida(t, q), feita_em: null, feita_no_dia: null, por: null }));
      return dados(
        lista.length
          ? `Tarefas abertas (${lista.length}):\n${lista.map(t => `- ${dm(t.dia)}${t.hora ? " " + t.hora : ""} ${t.titulo}${(() => { const n = nomeDoComodo((data.find(x => x.id === t.id)?.opts as Json | null)?.c, comodos); return n ? ` [${n}]` : ""; })()}${(() => { const ps = data.find(x => x.id === t.id)?.subtasks as { t: string; done: boolean }[] | null; return Array.isArray(ps) && ps.length ? ` (passos ${ps.filter(p => p.done).length}/${ps.length}: ${ps.map(p => (p.done ? "✓ " : "") + p.t).join(", ")})` : ""; })()}${t.dia < c.hoje ? " (atrasada)" : ""}${t.repete_a_cada_dias ? ` (repete a cada ${t.repete_a_cada_dias} d)` : ""} · ${t.responsavel}${revezandoTexto(data.find(x => x.id === t.id)?.opts, q)} · id ${t.id}`).join("\n")}`
          : "Nenhuma tarefa aberta.",
        { situacao: "abertas", tarefas: lista },
      );
    }
    case "ver_anotacoes": {
      const busca = lerBusca(a.busca);
      if (busca && typeof busca === "object") return texto(busca.erro, true);
      let sel = c.db.from("notes").select("id,body,pinned,archived,folder,private,created_by,updated_at").eq("household_id", c.casa).eq("private", false)
        .order("pinned", { ascending: false }).order("updated_at", { ascending: false }).limit(c.cliente.startsWith("homya-") ? 30 : 300); // a Mya lê 30 (custo); o conector tem páginas
      if (a.incluir_arquivadas !== true) sel = sel.eq("archived", false);
      if (busca) sel = sel.ilike("body", `%${busca}%`);
      const { data, error } = await sel;
      if (error) return texto("Não deu para ler as anotações agora.", true);
      const lista = data.map(n => ({
        id: n.id as string, texto: String(n.body ?? "").slice(0, 1000), fixada: !!n.pinned, arquivada: !!n.archived, pasta: (n.folder as string | null) ?? null,
        so_minha: !!n.private, sua: n.created_by === c.eu, atualizada: String(n.updated_at ?? "").slice(0, 10),
      }));
      return dados(
        lista.length ? `Anotações (${lista.length}):\n${lista.map(n => `- ${n.fixada ? "[fixada] " : ""}${n.texto.replace(/\s+/g, " ").slice(0, 160)} · id ${n.id}`).join("\n")}` : "Nenhuma anotação.",
        { anotacoes: lista },
      );
    }
    case "buscar": {
      const b = lerBusca(a.texto);
      if (!b || typeof b === "object") return texto("Mande uma palavra de 2 a 60 letras.", true);
      const like = `%${b}%`;
      // também contas, gastos, receitas, pets, filmes e o mural (paridade com a busca do app, Gus 14/12/2026)
      const [t, e, n, s, g, bl, gs, rc, pt, fm, mu] = await Promise.all([
        c.db.from("tasks").select("id,title,due_date").eq("household_id", c.casa).eq("private", false).eq("status", "open").ilike("title", like).limit(10),
        c.db.from("events").select("id,title,on_day").eq("household_id", c.casa).eq("private", false).ilike("title", like).order("on_day", { ascending: false }).limit(10),
        c.db.from("notes").select("id,body,updated_at").eq("household_id", c.casa).eq("private", false).ilike("body", like).limit(10),
        c.db.from("shopping_items").select("id,title").eq("household_id", c.casa).eq("checked", false).ilike("title", like).limit(10),
        c.db.from("goals").select("id,title,kind,due").eq("household_id", c.casa).eq("status", "active").ilike("title", like).limit(10),
        c.db.from("bills").select("id,title,due_day").eq("household_id", c.casa).eq("private", false).eq("active", true).ilike("title", like).limit(10),
        c.db.from("expenses").select("id,title,day").eq("household_id", c.casa).eq("private", false).ilike("title", like).order("day", { ascending: false }).limit(10),
        c.db.from("recipes").select("id,title").eq("household_id", c.casa).ilike("title", like).limit(10),
        c.db.from("pets").select("id,name").eq("household_id", c.casa).ilike("name", like).limit(5),
        c.db.from("movies").select("id,title").eq("household_id", c.casa).ilike("title", like).limit(10),
        c.db.from("house_posts").select("id,body,created_at").eq("household_id", c.casa).ilike("body", like).order("created_at", { ascending: false }).limit(5),
      ]);
      const achados = [
        ...(t.data ?? []).map(x => ({ tipo: "tarefa", id: x.id, titulo: x.title, dia: x.due_date })),
        ...(e.data ?? []).map(x => ({ tipo: "compromisso", id: x.id, titulo: x.title, dia: String(x.on_day).slice(0, 10) })),
        ...(n.data ?? []).map(x => ({ tipo: "anotação", id: x.id, titulo: String(x.body ?? "").replace(/\s+/g, " ").slice(0, 80), dia: null })),
        ...(s.data ?? []).map(x => ({ tipo: "compra", id: x.id, titulo: x.title, dia: null })),
        ...(g.data ?? []).filter(x => x.kind !== "rotina" && x.kind !== "mood").map(x => ({ tipo: ehMeta(x) ? tipoDoObjetivo(x.kind) : "hábito", id: x.id, titulo: x.title, dia: (x.due as string | null) ?? null })),
        ...(bl.data ?? []).map(x => ({ tipo: "conta", id: x.id, titulo: x.title, dia: null })),
        ...(gs.data ?? []).map(x => ({ tipo: "gasto", id: x.id, titulo: x.title, dia: String(x.day).slice(0, 10) })),
        ...(rc.data ?? []).map(x => ({ tipo: "receita", id: x.id, titulo: x.title, dia: null })),
        ...(pt.data ?? []).map(x => ({ tipo: "pet", id: x.id, titulo: x.name, dia: null })),
        ...(fm.data ?? []).map(x => ({ tipo: "filme", id: x.id, titulo: x.title, dia: null })),
        ...(mu.data ?? []).map(x => ({ tipo: "recado", id: x.id, titulo: String(x.body ?? "").replace(/\s+/g, " ").slice(0, 80), dia: String(x.created_at).slice(0, 10) })),
      ];
      return dados(
        achados.length ? `Achei ${achados.length} com "${b}":\n${achados.map(x => `- [${x.tipo}] ${x.titulo}${x.dia ? ` (${dm(x.dia)})` : ""} · id ${x.id}`).join("\n")}` : `Nada com "${b}".`,
        { texto: b, achados },
      );
    }
    case "ver_habitos": {
      const { data: gs, error } = await c.db.from("goals").select("id,title,kind,target,unit,period,status,cfg").eq("household_id", c.casa).in("status", ["active", "paused"]).limit(100);
      if (error) return texto("Não deu para ler os hábitos agora.", true);
      const hs = gs.filter(ehHabitoDoApp);
      const desde = somarDias(c.hoje, -6);
      const { data: es } = hs.length
        ? await c.db.from("goal_entries").select("goal_id,amount,on_day").in("goal_id", hs.map(h => h.id)).eq("user_id", c.eu).gte("on_day", desde).limit(2000)
        : { data: [] as { goal_id: string; amount: number | null; on_day: string }[] };
      const lista = hs.map(h => {
        const meus = (es ?? []).filter(x => x.goal_id === h.id);
        const ultimo = meus.map(x => String(x.on_day).slice(0, 10)).sort().pop() ?? null;
        return {
          id: h.id as string, titulo: h.title as string, tipo: tipoDoObjetivo(h.kind), alvo: h.target === null ? null : Number(h.target), unidade: (h.unit as string | null) ?? null,
          periodo: ({ day: "por dia", week: "por semana", month: "por mês" } as Record<string, string>)[h.period as string] ?? null,
          registros_7_dias: meus.length, soma_7_dias: meus.reduce((s, x) => s + Number(x.amount ?? 0), 0), ultimo_registro: ultimo,
          pausado: h.status === "paused", pausado_ate: h.status === "paused" ? pausaAteDe(h.cfg as Json | null) : null,
        };
      });
      const { data: ds } = await c.db.from("habit_duos").select("id,created_by,partner,goal_a,goal_b,kind,title,status,view_a,view_b,cheer_a,cheer_b")
        .eq("household_id", c.casa).in("status", ["open", "active"]).limit(50);
      const minhas = ((ds ?? []) as DuplaLida[]).filter(d => d.created_by === c.eu || d.partner === c.eu);
      const nomes = minhas.length ? (await quemDaCasa(c)).nomes : new Map<string, string>();
      const duplas = minhas.map(d => duplaParaMim(d, c.eu, nomes, c.hoje));
      const textoDuplas = duplas.length ? `\nFeitos junto:\n${duplas.map(x => `- ${linhaDaDupla(x)}`).join("\n")}` : "";
      return dados(
        (lista.length
          ? `Hábitos (${lista.length}), últimos 7 dias:\n${lista.map(h => `- ${h.titulo} (${h.tipo})${h.pausado ? ` (pausado${h.pausado_ate ? ` até ${dm(h.pausado_ate)}` : ""})` : ""}${h.alvo !== null ? `: alvo ${h.alvo}${h.unidade ? " " + h.unidade : ""}${h.periodo ? " " + h.periodo : ""}` : ""}; ${h.registros_7_dias} registro${h.registros_7_dias === 1 ? "" : "s"}${h.ultimo_registro ? `, último em ${dm(h.ultimo_registro)}` : ""} · id ${h.id}`).join("\n")}`
          : "Nenhum hábito ativo.") + textoDuplas,
        { habitos: lista, duplas },
      );
    }
    case "ver_metas": {
      const { data: gs, error } = await c.db.from("goals").select("id,title,kind,target,unit,due,start_value,steps,bill_id,status").eq("household_id", c.casa).in("status", ["active", "paused"]).limit(100);
      if (error) return texto("Não deu para ler as metas agora.", true);
      const ms = gs.filter(ehMeta);
      const contas = ms.map(m => m.bill_id as string | null).filter((x): x is string => !!x);
      const [{ data: es }, { data: ps }] = await Promise.all([
        ms.length
          ? c.db.from("goal_entries").select("goal_id,amount").in("goal_id", ms.filter(m => m.kind !== "steps").map(m => m.id)).limit(5000)
          : Promise.resolve({ data: [] as { goal_id: string; amount: number | null }[] }),
        contas.length
          ? c.db.from("bill_payments").select("bill_id,amount,paid").in("bill_id", contas).limit(5000)
          : Promise.resolve({ data: [] as { bill_id: string; amount: number | null; paid: boolean | null }[] }),
      ]);
      const lista = ms.map(m => ({
        id: m.id as string, titulo: m.title as string, tipo: tipoDoObjetivo(m.kind), alvo: m.target === null ? null : Number(m.target), unidade: (m.unit as string | null) ?? null,
        prazo: (m.due as string | null)?.slice(0, 10) ?? null,
        feito: feitoDaMeta(m as { id: string; kind: string; start_value: number | null; bill_id: string | null }, es ?? [], ps ?? []),
        etapas: m.kind === "steps" && Array.isArray(m.steps) ? m.steps.length : null,
        pausada: m.status === "paused",
      }));
      const fmt = (m: (typeof lista)[number]) =>
        m.tipo === "guardar dinheiro" || m.tipo === "quitar dívida" ? (v: number) => moeda(v, null) : (v: number) => `${v}${m.unidade ? " " + m.unidade : ""}`;
      return dados(
        lista.length
          ? `Metas (${lista.length}):\n${lista.map(m => `- ${m.titulo} (${m.tipo})${m.pausada ? " (pausada)" : ""}${m.etapas !== null ? `: ${m.etapas} etapa${m.etapas === 1 ? "" : "s"}` : m.alvo !== null ? `: ${fmt(m)(m.feito ?? 0)} de ${fmt(m)(m.alvo)}` : ""}${m.prazo ? `, até ${dm(m.prazo)}` : ""} · id ${m.id}`).join("\n")}`
          : "Nenhuma meta.",
        { metas: lista },
      );
    }
    case "ver_rotina": {
      const dia = lerDia(a.dia, c.hoje);
      if (!dia) return texto("Dia no formato AAAA-MM-DD.", true);
      const { data: r } = await c.db.from("goals").select("cfg").eq("household_id", c.casa).eq("kind", "rotina").eq("created_by", c.eu).eq("status", "active")
        .order("created_at", { ascending: false }).limit(1).maybeSingle();
      if (!r) return dados("A pessoa ainda não montou a rotina no Homya (Pessoal › Rotina).", { dia, tem_rotina: false, tipo_do_dia: null, blocos: [] });
      const tipo = tipoDoDiaDaRotina((r.cfg ?? {}) as CfgDaRotina, dia);
      const blocos = blocosDaRotina(tipo);
      const prox = proximosDiasDaRotina((r.cfg ?? {}) as CfgDaRotina, dia);
      const temEscala = prox.some(x => x.tipo);
      return dados(
        (tipo ? `${dm(dia)}: ${tipo.nome}.${blocos.length ? `\n${blocos.map(b => `- ${b.inicio} ${b.titulo}${b.itens.length ? ` (${b.itens.join(", ")})` : ""}`).join("\n")}` : ""}` : `${dm(dia)}: a escala não diz o tipo deste dia.`) +
          (temEscala ? `\nPróximos 14 dias: ${prox.map(x => `${dm(x.dia)} ${x.tipo ?? "?"}${x.mudou ? " (trocado)" : ""}`).join(", ")}.` : ""),
        { dia, tem_rotina: true, tipo_do_dia: tipo?.nome ?? null, blocos, proximos_dias: prox },
      );
    }
    case "ver_renda": {
      const mes = lerMes(a.mes, c.hoje);
      if (!mes) return texto("Mês no formato AAAA-MM.", true);
      const [r, x] = await Promise.all([
        c.db.from("incomes").select("amount,months,currency,sources").eq("household_id", c.casa).eq("user_id", c.eu).maybeSingle(),
        c.db.from("income_extras").select("id,title,amount,currency,recurring,month,private").eq("household_id", c.casa).eq("user_id", c.eu).lte("month", mes).limit(200),
      ]);
      if (r.error || x.error) return texto("Não deu para ler a renda agora.", true);
      const renda = rendaNoMes(r.data as { amount: number | null; months: Record<string, unknown> | null } | null, mes);
      const extras = (x.data ?? []).filter(e => extraNoMes(e, mes)).map(e => ({ id: e.id as string, titulo: e.title as string, valor: Number(e.amount), moeda: (e.currency as string | null) ?? null, repete: !!e.recurring, so_minha: !!e.private }));
      const cur = (r.data?.currency as string | null) ?? null;
      const totais = totaisPorMoeda(renda, cur, extras);
      const moedas = Object.keys(totais);
      const total = moedas.length === 1 ? totais[moedas[0]] : null;
      const fontes = fontesDaRenda(r.data?.sources);
      const nasPartes = fontes.length ? `\nPartes da renda: ${textoDasFontes(fontes)}.` : "";
      return dados(
        (renda === null && !extras.length
          ? `Nenhuma renda anotada para ${mes.slice(5, 7)}/${mes.slice(0, 4)} (Finanças › Sua renda).`
          : `Renda de ${mes.slice(5, 7)}/${mes.slice(0, 4)}: ${renda !== null ? moeda(renda, cur) : "sem renda de costume"}${extras.length ? `; extras: ${extras.map(e => `${e.titulo} ${moeda(e.valor, e.moeda)}${e.repete ? " (todo mês)" : ""} · id ${e.id}`).join(", ")}` : ""}. Total ${moedas.map(k => moeda(totais[k], k)).join(" + ") || moeda(0, cur)}${moedas.length > 1 ? " (moedas diferentes, sem converter)" : ""}.`) + nasPartes,
        { mes: mes.slice(0, 7), renda, moeda: cur, extras, total, totais_por_moeda: totais, fontes },
      );
    }
    case "editar_tarefa": {
      const id = lerId(a.tarefa_id);
      const t = id ? await minhaTarefa(c, id) : { erro: "tarefa_id inválido: pegue o id em ver_dia ou ver_tarefas." };
      if ("erro" in t) return texto(t.erro, true);
      const q = a.quem_faz !== undefined || a.revezar !== undefined ? await quemDaCasa(c) : null;
      const ed = lerEdicaoTarefa(a, t, q?.moradores ?? [], c.eu, a.comodo !== undefined ? await comodosDe(c) : undefined);
      if ("erro" in ed) return texto(ed.erro, true);
      const { data, error } = await c.db.from("tasks").update({ ...ed.mudar, updated_at: new Date().toISOString() }).eq("id", ed.id).select("id");
      if (error || !data?.length) return texto("O Homya recusou a mudança.", true);
      await registrar(c, nome, `Mudou "${t.title}": ${ed.resumo.join(", ")}`, "tasks", ed.id);
      return texto(`Tarefa "${t.title}" mudada: ${ed.resumo.join(", ")}.`);
    }
    case "apagar_tarefa": {
      const id = lerApagar(a, "tarefa_id");
      if (typeof id !== "string") return texto(id.erro, true);
      const t = await minhaTarefa(c, id);
      if ("erro" in t) return texto(t.erro, true);
      const { data, error } = await c.db.from("tasks").delete().eq("id", id).select("id");
      if (error || !data?.length) return texto("O Homya recusou apagar a tarefa.", true);
      await registrar(c, nome, `Apagou a tarefa "${t.title}"`, "tasks", id);
      return texto(`Tarefa "${t.title}" apagada.`);
    }
    case "editar_compromisso": {
      const id = lerId(a.compromisso_id);
      const { data: e } = id ? await c.db.from("events").select("id,title,at_time,end_time,created_by").eq("id", id).maybeSingle() : { data: null };
      if (!e) return texto("Compromisso não encontrado: pegue o id em ver_dia ou ver_periodo.", true);
      if (e.created_by !== c.eu) return texto(`"${e.title}" foi marcado por outra pessoa da casa: só ela muda.`, true);
      const ed = lerEdicaoCompromisso(a, e);
      if ("erro" in ed) return texto(ed.erro, true);
      const { data, error } = await c.db.from("events").update({ ...ed.mudar, updated_at: new Date().toISOString() }).eq("id", ed.id).select("id");
      if (error || !data?.length) return texto("O Homya recusou a mudança.", true);
      await registrar(c, nome, `Mudou "${e.title}": ${ed.resumo.join(", ")}`, "events", ed.id);
      return texto(`Compromisso "${e.title}" mudado: ${ed.resumo.join(", ")}.`);
    }
    case "apagar_compromisso": {
      const id = lerApagar(a, "compromisso_id");
      if (typeof id !== "string") return texto(id.erro, true);
      const { data: e } = await c.db.from("events").select("id,title,created_by").eq("id", id).maybeSingle();
      if (!e) return texto("Compromisso não encontrado.", true);
      if (e.created_by !== c.eu) return texto(`"${e.title}" foi marcado por outra pessoa da casa: só ela apaga.`, true);
      const { data, error } = await c.db.from("events").delete().eq("id", id).select("id");
      if (error || !data?.length) return texto("O Homya recusou apagar o compromisso.", true);
      await registrar(c, nome, `Apagou o compromisso "${e.title}"`, "events", id);
      return texto(`Compromisso "${e.title}" apagado.`);
    }
    case "editar_anotacao": {
      const ed = lerEdicaoAnotacao(a);
      if ("erro" in ed) return texto(ed.erro, true);
      const { data: n } = await c.db.from("notes").select("id,created_by").eq("id", ed.id).maybeSingle();
      if (!n) return texto("Anotação não encontrada.", true);
      if (n.created_by !== c.eu) return texto("Essa anotação é de outra pessoa da casa: só ela muda.", true);
      const { data, error } = await c.db.from("notes").update({ ...ed.mudar, updated_at: new Date().toISOString() }).eq("id", ed.id).select("id");
      if (error || !data?.length) return texto("O Homya recusou a mudança.", true);
      await registrar(c, nome, `Mudou uma anotação: ${ed.resumo.join(", ")}`, "notes", ed.id);
      return texto(`Anotação mudada: ${ed.resumo.join(", ")}.`);
    }
    case "apagar_anotacao": {
      const id = lerApagar(a, "anotacao_id");
      if (typeof id !== "string") return texto(id.erro, true);
      const { data: n } = await c.db.from("notes").select("id,body,created_by").eq("id", id).maybeSingle();
      if (!n) return texto("Anotação não encontrada.", true);
      if (n.created_by !== c.eu) return texto("Essa anotação é de outra pessoa da casa: só ela apaga.", true);
      const { data, error } = await c.db.from("notes").delete().eq("id", id).select("id");
      if (error || !data?.length) return texto("O Homya recusou apagar a anotação.", true);
      await registrar(c, nome, `Apagou a anotação "${String(n.body ?? "").replace(/\s+/g, " ").slice(0, 60)}"`, "notes", id);
      return texto("Anotação apagada.");
    }
    case "tirar_da_lista": {
      const { data: lista, error: eL } = await c.db.from("shopping_items").select("id,title").eq("household_id", c.casa).eq("checked", false).limit(500);
      if (eL) return texto("Não deu para ler a lista agora.", true);
      const r = lerTirar(a, lista);
      if ("erro" in r) return texto(r.erro, true);
      if (r.ids.length) {
        const { data, error } = await c.db.from("shopping_items").delete().in("id", r.ids).select("id");
        if (error || !data?.length) return texto("O Homya recusou tirar os itens.", true);
        await registrar(c, nome, `Tirou da lista: ${r.tirados.join(", ")}`, "shopping_items");
      }
      return texto((r.tirados.length ? `Saiu da lista: ${r.tirados.join(", ")}.` : "Nada saiu da lista.") + (r.faltou.length ? ` Não estavam: ${r.faltou.join(", ")}.` : ""));
    }
    case "ver_gastos": {
      const mes = lerMes(a.mes, c.hoje);
      if (!mes) return texto("Mês no formato AAAA-MM.", true);
      const busca = lerBusca(a.busca);
      if (busca && typeof busca === "object") return texto(busca.erro, true);
      const fim = somarDias(mes, 40).slice(0, 7) + "-01";
      let sel = c.db.from("expenses").select("id,title,amount,category,day,private,user_id").eq("household_id", c.casa).eq("private", false).gte("day", mes).lt("day", fim).limit(1000);
      if (busca) sel = sel.ilike("title", `%${busca}%`);
      const { data, error } = await sel;
      if (error) return texto("Não deu para ler os gastos agora.", true);
      const s = estruturaDosGastos(mes, data, c.eu);
      return dados(textoDosGastos(s), s);
    }
    case "pagar_conta": {
      const pg = lerPagar(a, c.hoje);
      if ("erro" in pg) return texto(pg.erro, true);
      const { data: conta } = await c.db.from("bills").select("id,title,amount").eq("id", pg.id).eq("household_id", c.casa).maybeSingle();
      if (!conta) return texto("Conta não encontrada: pegue o id em ver_contas.", true);
      const valor = pg.valor ?? (conta.amount === null ? null : Number(conta.amount));
      if (valor === null) return texto(`"${conta.title}" não tem valor de costume: diga quanto foi pago.`, true);
      const { data: antes } = await c.db.from("bill_payments").select("id,paid").eq("bill_id", pg.id).eq("month", pg.mes).maybeSingle();
      if (antes?.paid) return texto(`"${conta.title}" já estava paga em ${pg.mes.slice(5, 7)}/${pg.mes.slice(0, 4)}.`);
      // a mesma linha do pagarMes do app; o gatilho push_bill_paid do banco avisa a casa
      const row = { bill_id: pg.id, month: pg.mes, amount: valor, paid: true, paid_by: c.eu, paid_on: c.hoje };
      const r = antes
        ? await c.db.from("bill_payments").update(row).eq("id", antes.id).select("id").single()
        : await c.db.from("bill_payments").insert({ household_id: c.casa, ...row }).select("id").single();
      if (r.error) return texto("O Homya recusou marcar a conta como paga.", true);
      await registrar(c, nome, `Pagou "${conta.title}" (${moeda(valor, null)})`, "bill_payments", r.data.id);
      return texto(`"${conta.title}" paga: ${moeda(valor, null)} em ${pg.mes.slice(5, 7)}/${pg.mes.slice(0, 4)}. A casa recebe o aviso.`);
    }
    case "desmarcar_conta": {
      const pg = lerPagar(a, c.hoje);
      if ("erro" in pg) return texto(pg.erro, true);
      const { data: conta } = await c.db.from("bills").select("id,title").eq("id", pg.id).eq("household_id", c.casa).maybeSingle();
      if (!conta) return texto("Conta não encontrada: pegue o id em ver_contas.", true);
      const { data: antes } = await c.db.from("bill_payments").select("id,paid").eq("bill_id", pg.id).eq("month", pg.mes).maybeSingle();
      if (!antes?.paid) return texto(`"${conta.title}" não estava paga em ${pg.mes.slice(5, 7)}/${pg.mes.slice(0, 4)}.`);
      // como o pagarMes do app com pago=false: o valor anotado fica, sai quem pagou e o dia
      const { error } = await c.db.from("bill_payments").update({ paid: false, paid_by: null, paid_on: null }).eq("id", antes.id);
      if (error) return texto("O Homya recusou desmarcar a conta.", true);
      await registrar(c, nome, `Desmarcou "${conta.title}"`, "bill_payments", antes.id);
      return texto(`"${conta.title}" voltou para a pagar em ${pg.mes.slice(5, 7)}/${pg.mes.slice(0, 4)}.`);
    }
    case "criar_conta": {
      const q = await quemDaCasa(c);
      const n = lerNovaConta(a, c.hoje, q.moradores, c.eu);
      if ("erro" in n) return texto(n.erro, true);
      const { data, error } = await c.db.from("bills").insert(linhaConta(n, c.casa, c.eu)).select("id").single();
      if (error) return texto("O Homya recusou a conta.", true);
      const quem = n.quem ? (n.quem === c.eu ? "você" : q.nomes.get(n.quem) ?? "outra pessoa") : null;
      await registrar(c, nome, `Criou a conta "${n.titulo}" (dia ${n.dia})`, "bills", data.id);
      return texto(
        `Conta criada: "${n.titulo}", vence dia ${n.dia}${n.valor !== null ? `, ${moeda(n.valor, null)}${n.varia ? " (varia)" : ""}` : ""}, ` +
          `${n.todoMes ? "todo mês" : `só em ${n.mes.slice(5, 7)}/${n.mes.slice(0, 4)}`}${n.soMinha ? " (só sua)" : quem ? `, paga: ${quem}` : ", da casa"}. id ${data.id}`,
      );
    }
    case "editar_conta": {
      const id = lerId(a.conta_id);
      const { data: antes } = id ? await c.db.from("bills").select("id,title,private,created_by").eq("id", id).eq("household_id", c.casa).maybeSingle() : { data: null };
      if (!antes) return texto("Conta não encontrada: pegue o id em ver_contas.", true);
      const q = await quemDaCasa(c);
      const ed = lerEdicaoConta(a, antes, q.moradores, c.eu);
      if ("erro" in ed) return texto(ed.erro, true);
      const { data, error } = await c.db.from("bills").update(ed.mudar).eq("id", ed.id).select("id");
      if (error || !data?.length) return texto("O Homya recusou a mudança.", true);
      await registrar(c, nome, `Mudou a conta "${antes.title}": ${ed.resumo.join(", ")}`, "bills", ed.id);
      return texto(`Conta "${antes.title}" mudada: ${ed.resumo.join(", ")}.`);
    }
    case "apagar_conta": {
      const id = lerApagar(a, "conta_id");
      if (typeof id !== "string") return texto(id.erro, true);
      const { data: conta } = await c.db.from("bills").select("id,title").eq("id", id).eq("household_id", c.casa).maybeSingle();
      if (!conta) return texto("Conta não encontrada.", true);
      const { count } = await c.db.from("bill_payments").select("id", { count: "exact", head: true }).eq("bill_id", id);
      if (count) return texto(`"${conta.title}" já tem pagamento: para não perder o histórico, encerre no app (Finanças › a conta › Encerrar).`, true);
      const { data, error } = await c.db.from("bills").delete().eq("id", id).select("id");
      if (error || !data?.length) return texto("O Homya recusou apagar a conta.", true);
      await registrar(c, nome, `Apagou a conta "${conta.title}"`, "bills", id);
      return texto(`Conta "${conta.title}" apagada.`);
    }
    case "anotar_gasto": {
      const g = lerNovoGasto(a, c.hoje);
      if ("erro" in g) return texto(g.erro, true);
      const vezes = lerVezes(a.vezes);
      if (vezes && typeof vezes === "object") return texto(vezes.erro, true);
      if (vezes) {
        // a compra parcelada (v217): um gasto por mês, como o anotarParcelado do app; o desfazer apaga todas pela primeira
        const linhas = linhasDaCompraParcelada(g, vezes, c.casa, c.eu, crypto.randomUUID());
        const { data: ps, error: eP } = await c.db.from("expenses").insert(linhas).select("id,day").order("day");
        if (eP || !ps?.length) return texto("O Homya recusou a compra parcelada.", true);
        await registrar(c, nome, `Anotou "${g.titulo}" em ${vezes}x (${moeda(g.valor, null)})`, "expenses", ps[0].id);
        return texto(
          `Compra parcelada anotada: "${g.titulo}", ${moeda(g.valor, null)} em ${vezes}x de ${moeda(linhas[1].amount, null)}` +
            `${linhas[0].amount !== linhas[1].amount ? ` (a 1ª de ${moeda(linhas[0].amount, null)})` : ""}, de ${dm(linhas[0].day)} a ${dm(linhas[vezes - 1].day)}/${linhas[vezes - 1].day.slice(0, 4)}. id da 1ª ${ps[0].id}`,
        );
      }
      const { data, error } = await c.db.from("expenses").insert(linhaGasto(g, c.casa, c.eu)).select("id").single();
      if (error) return texto("O Homya recusou o gasto.", true);
      await registrar(c, nome, `Anotou o gasto "${g.titulo}" (${moeda(g.valor, null)})`, "expenses", data.id);
      return texto(`Gasto anotado: "${g.titulo}", ${moeda(g.valor, null)} em ${dm(g.dia)} (${g.tipo}${g.daCasa ? ", da casa" : ", só seu"}). id ${data.id}`);
    }
    case "apagar_gasto": {
      const id = lerApagar(a, "gasto_id");
      if (typeof id !== "string") return texto(id.erro, true);
      const { data: g } = await c.db.from("expenses").select("id,title,user_id,day,parcela").eq("id", id).maybeSingle();
      if (!g) return texto("Gasto não encontrado: pegue o id em ver_gastos.", true);
      if (g.user_id !== c.eu) return texto(`"${g.title}" foi anotado por outra pessoa da casa: só ela apaga.`, true);
      const qual = a.parcelas ?? "esta";
      if (!PARCELAS_A_APAGAR.includes(qual as (typeof PARCELAS_A_APAGAR)[number])) return texto(`parcelas: ${PARCELAS_A_APAGAR.join(", ")}.`, true);
      const p = lerParcelaDoGasto(g.parcela);
      if (p && qual !== "esta") {
        // como o apagarRestantes do app: as do mês desta em diante (ou todas), só as da própria pessoa
        let del = c.db.from("expenses").delete().eq("household_id", c.casa).eq("user_id", c.eu).eq("parcela->>g", p.g);
        if (qual === "daqui_em_diante") del = del.gte("day", `${String(g.day).slice(0, 8)}01`);
        const { data, error } = await del.select("id");
        if (error || !data?.length) return texto("O Homya recusou apagar as parcelas.", true);
        await registrar(c, nome, `Apagou ${data.length} parcelas de "${g.title}"`, "expenses", id);
        return texto(`${data.length} parcela${data.length > 1 ? "s" : ""} de "${String(g.title).replace(/\s*\(\d{1,3}\/\d{1,3}\)$/, "")}" apagada${data.length > 1 ? "s" : ""}.`);
      }
      const { data, error } = await c.db.from("expenses").delete().eq("id", id).select("id");
      if (error || !data?.length) return texto("O Homya recusou apagar o gasto.", true);
      await registrar(c, nome, `Apagou o gasto "${g.title}"`, "expenses", id);
      return texto(`Gasto "${g.title}" apagado.`);
    }
    case "editar_habito":
    case "pausar_habito":
    case "apagar_habito":
    case "registrar_progresso": {
      const id = lerId(a.habito_id);
      if (!id) return texto("habito_id inválido: pegue o id em ver_habitos ou ver_metas.", true);
      const { data: g } = await c.db.from("goals").select("id,title,kind,created_by,status,cfg,target,period,due,private").eq("id", id).eq("household_id", c.casa).maybeSingle();
      if (!g) return texto("Hábito ou meta não encontrado: pegue o id em ver_habitos ou ver_metas.", true);
      const antes = g as unknown as { kind: string; created_by: string; status: string; cfg: Json | null; target: number | null; period: string | null; due: string | null; title: string; private: boolean };
      if (nome === "editar_habito") {
        const ed = lerEdicaoHabito(a, antes, c.eu);
        if ("erro" in ed) return texto(ed.erro, true);
        const { data, error } = await c.db.from("goals").update({ ...ed.mudar, updated_at: new Date().toISOString() }).eq("id", id).select("id");
        if (error || !data?.length) return texto("O Homya recusou a mudança.", true);
        await registrar(c, nome, `Mudou "${antes.title}": ${ed.resumo.join(", ")}`, "goals", id);
        return texto(`"${antes.title}" mudado: ${ed.resumo.join(", ")}.`);
      }
      if (nome === "pausar_habito") {
        const p = lerPausa(a, antes, c.eu);
        if ("erro" in p) return texto(p.erro, true);
        const nova = pausaDoHabito(antes, p.dias, c.hoje);
        const { data, error } = await c.db.from("goals").update({ ...nova, updated_at: new Date().toISOString() }).eq("id", id).select("id");
        if (error || !data?.length) return texto("O Homya recusou a pausa.", true);
        const ate = p.dias ? somarDias(c.hoje, p.dias - 1) : null;
        const r = p.dias === null ? `"${antes.title}" retomado.` : ate ? `"${antes.title}" pausado até ${dm(ate)}.` : `"${antes.title}" pausado sem data.`;
        await registrar(c, nome, r, "goals", id);
        return texto(r);
      }
      if (nome === "apagar_habito") {
        const ok = lerApagar(a, "habito_id");
        if (typeof ok !== "string") return texto(ok.erro, true);
        if (antes.created_by !== c.eu) return texto("Só quem criou apaga este hábito ou meta.", true);
        const { count } = await c.db.from("goal_entries").select("id", { count: "exact", head: true }).eq("goal_id", id);
        if (count) return texto(`"${antes.title}" já tem registros: para não perder o histórico, pause (pausar_habito) ou apague no app.`, true);
        const { data, error } = await c.db.from("goals").delete().eq("id", id).select("id");
        if (error || !data?.length) return texto("O Homya recusou apagar.", true);
        // o desfazer da dívida que nasceu com a conta da parcela leva a conta junto, se ela ainda não tem pagamento (a IA não vê conta_junto)
        const junto = antes.kind === "debt" ? lerId(a.conta_junto) : null;
        if (junto) {
          const { count: pagos } = await c.db.from("bill_payments").select("id", { count: "exact", head: true }).eq("bill_id", junto);
          if (!pagos) await c.db.from("bills").delete().eq("id", junto).eq("household_id", c.casa).eq("created_by", c.eu);
        }
        // o treino leva junto as tarefas que pôs em Tarefas, como no app (excluir)
        const velhos = antes.kind === "gym" ? agendaDoTreino(antes.cfg) : [];
        if (velhos.length) {
          const { data: ts } = await c.db.from("tasks").select("id,title,status,created_by,recurrence_days,due_date,due_time").eq("household_id", c.casa).eq("created_by", c.eu).eq("status", "open").eq("recurrence_days", 7).limit(500);
          const P = planoDaAgendaTreino([], velhos, (ts ?? []) as TarefaDaAgenda[], c.eu, c.hoje);
          if (P.sai.length) await c.db.from("tasks").delete().in("id", P.sai).eq("created_by", c.eu);
        }
        await registrar(c, nome, `Apagou "${antes.title}"`, "goals", id);
        return texto(`"${antes.title}" apagado.`);
      }
      const r = lerRegistro(a, antes, c.hoje);
      if ("erro" in r) return texto(r.erro, true);
      if (antes.private && antes.created_by !== c.eu) return texto(`"${antes.title}" é só de outra pessoa da casa.`, true);
      const { data, error } = await c.db.from("goal_entries")
        .insert({ goal_id: id, household_id: c.casa, user_id: c.eu, amount: r.quantidade, on_day: r.dia, note: r.nota }).select("id").single();
      if (error) return texto("O Homya recusou o registro.", true);
      const qtd = antes.kind === "save" || antes.kind === "debt" ? moeda(r.quantidade, null) : String(r.quantidade);
      await registrar(c, nome, `Registrou ${qtd} em "${antes.title}"`, "goal_entries", data.id);
      return texto(`Registrado em "${antes.title}": ${qtd} em ${dm(r.dia)}${r.nota ? ` (${r.nota})` : ""}. id ${data.id}`);
    }
    case "apagar_registro": {
      const id = lerApagar(a, "registro_id");
      if (typeof id !== "string") return texto(id.erro, true);
      const { data: e } = await c.db.from("goal_entries").select("id,user_id,amount,goal_id,info,goals(title,kind)").eq("id", id).eq("household_id", c.casa).maybeSingle();
      if (!e) return texto("Registro não encontrado.", true);
      if (e.user_id !== c.eu) return texto("Esse registro é de outra pessoa da casa: só ela apaga.", true);
      const meta = e.goals as unknown as { title?: string; kind?: string } | null;
      const titulo = meta?.title ?? "o hábito";
      // só o registro que registrar_progresso refaz igual (o desfazer): água, treino e os especiais guardam mais coisa e se apagam no app
      if (!REGISTRAVEIS.includes(meta?.kind ?? "") || (e.info !== null && e.info !== undefined)) return texto(`Esse registro de "${titulo}" se apaga no app, na tela dele.`, true);
      const { data, error } = await c.db.from("goal_entries").delete().eq("id", id).select("id");
      if (error || !data?.length) return texto("O Homya recusou apagar o registro.", true);
      await registrar(c, nome, `Apagou um registro de "${titulo}"`, "goal_entries", id);
      return texto(`Registro de "${titulo}" apagado.`);
    }
    case "criar_meta": {
      const m = lerNovaMeta(a, c.hoje);
      if ("erro" in m) return texto(m.erro, true);
      // a dívida ligada a uma conta: a que já existe (conta_id) ou a da parcela, criada agora (como "Quitar dívida" em Guardar e quitar)
      let conta: { id: string; title: string } | null = null;
      let jaPago = 0;
      if (m.conta) {
        const { data: b } = await c.db.from("bills").select("id,title").eq("id", m.conta).eq("household_id", c.casa).maybeSingle();
        if (!b) return texto("Conta não encontrada: pegue o id em ver_contas.", true);
        conta = b;
        // o que a conta já pagou entra na dívida (o progresso soma todos os pagamentos dela): o alvo é o que falta mais o já pago
        const { data: pagos } = await c.db.from("bill_payments").select("amount").eq("bill_id", b.id).or("paid.is.null,paid.eq.true").limit(5000);
        jaPago = Math.round((pagos ?? []).reduce((s: number, p: { amount: number | string | null }) => s + (Number(p.amount) || 0), 0) * 100) / 100;
      } else if (m.parcela) {
        const { data: b, error: eB } = await c.db.from("bills").insert({
          household_id: c.casa, title: m.titulo, private: m.private, amount: m.parcela.valor, variable: false, due_day: m.parcela.dia, recurring: true,
          month: null, installments: m.parcela.parcelas, start_month: `${c.hoje.slice(0, 7)}-01`, assigned_to: null, category: null, currency: null,
          active: true, created_by: c.eu,
        }).select("id,title").single();
        if (eB) return texto("O Homya recusou a conta da parcela.", true);
        conta = b;
        c.contaCriada = b.id;
      }
      const { data, error } = await c.db.from("goals").insert({
        household_id: c.casa, created_by: c.eu, title: m.titulo, kind: m.kind, target: m.target + jaPago, unit: m.unit, start_value: m.start_value, due: m.due,
        private: m.private, contrib: m.private ? "me" : "all", contributors: [], status: "active", emoji: m.kind === "save" ? "🐷" : m.kind === "debt" ? "💳" : null,
        ...(conta ? { bill_id: conta.id } : {}),
      }).select("id").single();
      if (error) {
        if (c.contaCriada) await c.db.from("bills").delete().eq("id", c.contaCriada);
        c.contaCriada = undefined;
        return texto("O Homya recusou a meta.", true);
      }
      await registrar(c, nome, `Criou ${m.kind === "debt" ? "a dívida" : "a meta"} "${m.titulo}"`, "goals", data.id);
      if (m.kind === "debt") {
        const p = m.parcela;
        return texto(
          `Dívida criada: "${m.titulo}", faltam ${moeda(m.target, null)}${p ? `, parcela de ${moeda(p.valor, null)} todo dia ${p.dia}${p.parcelas ? ` (${p.parcelas} vezes)` : ""}` : conta ? `, ligada à conta "${conta.title}"` : ""}` +
            `${m.private ? " (só sua)" : " (da casa)"}. Cada pagamento abate a dívida. id ${data.id}`,
        );
      }
      return texto(`Meta criada: "${m.titulo}", alvo ${m.kind === "save" ? moeda(m.target, null) : `${m.target}${m.unit ? " " + m.unit : ""}`}${m.due ? `, até ${dm(m.due)}` : ""}${m.private ? " (só sua)" : " (da casa)"}. id ${data.id}`);
    }
    case "ver_precos": {
      // as compras da casa (a só minha de outra pessoa fica de fora) e os itens com preço delas
      const { data: cs, error: eC } = await c.db.from("purchases").select("id,purchased_on,store,private,created_by").eq("household_id", c.casa).order("purchased_on", { ascending: false }).limit(300);
      if (eC) return texto("Não deu para ler as compras agora.", true);
      const compras = (cs ?? []).filter(x => !x.private || x.created_by === c.eu) as CompraRegistrada[];
      if (!compras.length) return dados(textoDosPrecos([]), { produtos: [] });
      // em páginas (a API devolve no máximo 1000 linhas por vez), das compras mais novas para as mais velhas, para o último preço ser o último
      const its: ItemComprado[] = [];
      for (let i = 0; i < compras.length && its.length < 6000; i += 40) {
        const ids = compras.slice(i, i + 40).map(x => x.id);
        for (let de = 0; ; de += 1000) {
          const { data: pg, error: eI } = await c.db.from("purchase_items").select("title,price,quantity,brand,purchase_id").in("purchase_id", ids).not("price", "is", null).order("id").range(de, de + 999);
          if (eI) return texto("Não deu para ler as compras agora.", true);
          its.push(...((pg ?? []) as ItemComprado[]));
          if ((pg ?? []).length < 1000) break;
        }
      }
      const busca = typeof a.busca === "string" && a.busca.trim() ? a.busca.trim().slice(0, 40) : undefined;
      const ps = precosDaCasa(its, compras, busca);
      return dados(textoDosPrecos(ps, busca), { produtos: ps.map(p => ({ nome: p.nome, preco: p.preco, quantidade: p.quantidade, dia: p.dia, loja: p.loja, vezes: p.vezes })) });
    }
    case "registrar_compra": {
      const r = lerNovaCompra(a, c.hoje);
      if ("erro" in r) return texto(r.erro, true);
      const { data: lista } = r.tirar ? await c.db.from("shopping_items").select("id,title").eq("household_id", c.casa).limit(500) : { data: [] };
      const usados = new Set<string>();
      const itens = r.itens.map(i => {
        const k = chaveDoProduto(i.nome);
        const s = (lista ?? []).find(x => !usados.has(x.id) && chaveDoProduto(x.title) === k);
        if (s) usados.add(s.id);
        return { sid: s?.id ?? null, pid: crypto.randomUUID(), title: i.nome, quantity: i.quantidade, price: i.preco, brand: null, added_by: c.eu };
      });
      const pid = crypto.randomUUID();
      const { error } = await c.db.rpc("finish_purchase", { p_date: r.dia, p_store: r.loja ?? undefined, p_id: pid, p_items: itens });
      if (error) return texto("O Homya recusou a compra.", true);
      const total = Math.round(r.itens.reduce((t, i) => t + (i.preco ?? 0), 0) * 100) / 100;
      await registrar(c, nome, `Registrou a compra${r.loja ? ` no ${r.loja}` : ""}: ${r.itens.length} itens, ${moeda(total, null)}`, "purchases", pid);
      const sairam = (lista ?? []).filter(x => usados.has(x.id)).map(x => x.title);
      return texto(`Compra registrada${r.loja ? ` no ${r.loja}` : ""} em ${dm(r.dia)}: ${r.itens.length} itens, ${moeda(total, null)}${r.itens.some(i => i.preco === null) ? " (alguns sem preço)" : ""}.${sairam.length ? ` Saíram da lista: ${sairam.join(", ")}.` : ""} id ${pid}`);
    }
    case "apagar_compra": {
      const id = lerApagar(a, "compra_id");
      if (typeof id !== "string") return texto(id.erro, true);
      const { data: p } = await c.db.from("purchases").select("id,store,created_by").eq("id", id).eq("household_id", c.casa).maybeSingle();
      if (!p) return texto("Compra não encontrada.", true);
      if (p.created_by !== c.eu) return texto("Só quem registrou apaga esta compra.", true);
      const { data, error } = await c.db.from("purchases").delete().eq("id", id).select("id");
      if (error || !data?.length) return texto("O Homya recusou apagar a compra.", true);
      const volta = Array.isArray(a.devolver) ? (a.devolver as Json[]).map(x => ({ nome: String(x?.nome ?? "").trim().slice(0, 80), quantidade: typeof x?.quantidade === "string" ? x.quantidade.slice(0, 20) : null })).filter(x => x.nome) : [];
      if (volta.length) await c.db.from("shopping_items").insert(volta.map(x => linhaCompra({ nome: x.nome, quantidade: x.quantidade }, c.casa, c.eu)));
      await registrar(c, nome, `Apagou a compra${p.store ? ` do ${p.store}` : ""}`);
      return texto(`Compra apagada${volta.length ? `; voltaram para a lista: ${volta.map(x => x.nome).join(", ")}` : ""}.`);
    }
    case "anotar_treino": {
      const id = lerId(a.habito_id);
      if (!id) return texto("habito_id inválido: pegue o id em ver_treino_e_dieta.", true);
      const { data: g } = await c.db.from("goals").select("id,title,kind,cfg,created_by").eq("id", id).eq("household_id", c.casa).maybeSingle();
      if (!g || g.kind !== "gym") return texto("Treino não encontrado: pegue o id em ver_treino_e_dieta.", true);
      if (g.created_by !== c.eu) return texto("Esse treino é de outra pessoa da casa.", true);
      const r = lerAnotarTreino(a, g.cfg as Json | null, c.hoje);
      if ("erro" in r) return texto(r.erro, true);
      // exercício novo entra em cfg.ex (a evolução segue o id), como o app faz ao anotar um que não estava no plano
      const cfg = { ...((g.cfg as Json | null) ?? {}) };
      const ex = (Array.isArray(cfg.ex) ? (cfg.ex as ExercicioTreino[]) : []).slice();
      for (const e of r.exercicios) if (!e.id && e.s.length) { e.id = crypto.randomUUID().replace(/-/g, "").slice(0, 6); ex.push({ id: e.id, n: e.nome }); }
      if (ex.length !== (Array.isArray(cfg.ex) ? (cfg.ex as unknown[]).length : 0)) {
        if (JSON.stringify({ ...cfg, ex }).length > 1300) return texto("O treino não tem espaço para exercício novo: use os nomes do plano (ver_treino_e_dieta).", true);
        const { error } = await c.db.from("goals").update({ cfg: { ...cfg, ex }, updated_at: new Date().toISOString() }).eq("id", id);
        if (error) return texto("O Homya recusou o exercício novo.", true);
      }
      const { data: es } = await c.db.from("goal_entries").select("id,note,info").eq("goal_id", id).eq("user_id", c.eu).eq("on_day", r.dia).limit(100);
      const doDia = (es ?? []) as { id: string; note: string | null; info: Json | null }[];
      const feitos: string[] = [];
      for (const e of r.exercicios) {
        const ja = doDia.find(x => String(x.note ?? "").startsWith(e.id + "|"));
        if (!e.s.length) {
          if (ja) { const { error } = await c.db.from("goal_entries").delete().eq("id", ja.id); if (error) return texto("O Homya recusou tirar o exercício.", true); }
          feitos.push(resumoDasSeries(e.nome, []));
          continue;
        }
        const p = Array.isArray(ja?.info?.p) ? (ja!.info!.p as number[]) : undefined;
        const linha = registroDoExercicio(e.id!, e.s, p);
        const { error } = ja
          ? await c.db.from("goal_entries").update(linha).eq("id", ja.id)
          : await c.db.from("goal_entries").insert({ goal_id: id, household_id: c.casa, user_id: c.eu, on_day: r.dia, ...linha });
        if (error) return texto("O Homya recusou anotar o treino.", true);
        feitos.push(resumoDasSeries(e.nome, e.s));
      }
      await registrar(c, nome, `Anotou no treino: ${feitos.join("; ")}`, "goal_entries");
      return texto(`Anotado em "${g.title}" (${dm(r.dia)}): ${feitos.join("; ")}.`);
    }
    case "ver_treino_e_dieta": {
      const { data: gs, error } = await c.db.from("goals").select("id,title,kind,status,cfg").eq("household_id", c.casa).eq("created_by", c.eu).in("kind", ["gym", "diet"]).in("status", ["active", "paused"]).limit(20);
      if (error) return texto("Não deu para ler o treino e a dieta agora.", true);
      const s = estruturaDoTreinoEDieta((gs ?? []) as { id: string; title: string; kind: string; status: string; cfg: Json | null }[]);
      return dados(textoDoTreinoEDieta(s), s);
    }
    case "montar_treino":
    case "montar_dieta": {
      const kind = nome === "montar_treino" ? "gym" : "diet";
      const troca = a.habito_id !== undefined && a.habito_id !== null && a.habito_id !== "";
      type Antes = { id: string; title: string; cfg: Json | null; created_by: string; private: boolean };
      let antes: Antes | null = null;
      if (troca) {
        const id = lerId(a.habito_id);
        if (!id) return texto("habito_id inválido: pegue o id em ver_treino_e_dieta.", true);
        if (a.confirmado !== true) return texto("Confirme com a pessoa antes e mande confirmado=true.", true);
        const { data: g } = await c.db.from("goals").select("id,title,kind,cfg,created_by,private").eq("id", id).eq("household_id", c.casa).maybeSingle();
        if (!g || g.kind !== kind) return texto(`${kind === "gym" ? "Treino" : "Dieta"} não encontrado: pegue o id em ver_treino_e_dieta.`, true);
        if (g.created_by !== c.eu) return texto("Só quem criou muda este hábito.", true);
        antes = g as unknown as Antes;
      } else {
        // o mesmo teto do app (MAX_ATIVOS): 10 hábitos ativos por pessoa
        const { count } = await c.db.from("goals").select("id", { count: "exact", head: true }).eq("household_id", c.casa).eq("created_by", c.eu).eq("status", "active")
          .not("kind", "in", "(meta,save,debt,steps)");
        if ((count ?? 0) >= 10) return texto("A pessoa já tem 10 hábitos ativos: pause ou conclua um para começar outro.", true);
      }
      const r: { title: string; target: number; cfg: Json; tarefas?: boolean; private?: boolean } | { erro: string } =
        kind === "gym" ? lerTreino(a, antes?.cfg ?? null) : lerDieta(a, antes?.cfg ?? null);
      if ("erro" in r) return texto(r.erro, true);
      const priv = kind === "diet" ? true : antes ? (a.so_minha === undefined ? antes.private : a.so_minha !== false) : r.private !== false;
      const row = { title: r.title, target: r.target, cfg: r.cfg, private: priv, unit: kind === "gym" ? "treinos" : "refeições", period: "week" };
      let id: string;
      if (antes) {
        const { data, error } = await c.db.from("goals").update({ ...row, updated_at: new Date().toISOString() }).eq("id", antes.id).select("id");
        if (error || !data?.length) return texto("O Homya recusou a mudança.", true);
        id = antes.id;
      } else {
        const { data, error } = await c.db.from("goals").insert({
          household_id: c.casa, created_by: c.eu, kind, ...row, contrib: "me", contributors: [], status: "active", due: null, start_value: null, emoji: null,
        }).select("id").single();
        if (error) return texto("O Homya recusou o hábito.", true);
        id = data.id;
      }
      // a agenda do treino em Tarefas: entra, sai e muda como no app (só as tarefas semanais da própria pessoa)
      // cada gravação é conferida: o que o banco recusar (ex.: quem é dependente sem poder criar tarefa) aparece na resposta
      let nTarefas = 0, falhou = false;
      if (kind === "gym") {
        const novos = r.tarefas ? agendaDoTreino(r.cfg) : [];
        const velhos = antes ? agendaDoTreino(antes.cfg) : [];
        if (novos.length || velhos.length) {
          const { data: ts, error: el } = await c.db.from("tasks").select("id,title,status,created_by,recurrence_days,due_date,due_time").eq("household_id", c.casa).eq("created_by", c.eu).eq("status", "open").eq("recurrence_days", 7).limit(500);
          if (el) falhou = true;
          else {
            const P = planoDaAgendaTreino(novos, velhos, (ts ?? []) as TarefaDaAgenda[], c.eu, c.hoje);
            if (P.entra.length) {
              const { data, error } = await c.db.from("tasks").insert(P.entra.map(t => ({ ...t, household_id: c.casa, created_by: c.eu, points: 10, opts: null }))).select("id");
              if (error) falhou = true; else nTarefas = data?.length ?? 0;
            }
            if (P.sai.length) { const { error } = await c.db.from("tasks").delete().in("id", P.sai).eq("created_by", c.eu); if (error) falhou = true; }
            for (const [tid, patch] of P.muda) { const { error } = await c.db.from("tasks").update(patch).eq("id", tid).eq("created_by", c.eu); if (error) falhou = true; }
          }
        }
      }
      const oQue = kind === "gym" ? "treino" : "dieta";
      await registrar(c, nome, `${antes ? "Mudou" : "Montou"} ${kind === "gym" ? "o" : "a"} ${oQue} "${r.title}"`, "goals", id);
      return texto(
        `${kind === "gym" ? "Treino" : "Dieta"} "${r.title}" ${antes ? "mudad" : "criad"}${kind === "gym" ? "o" : "a"}${nTarefas ? `, com ${nTarefas} tarefa${nTarefas === 1 ? "" : "s"} em Tarefas` : ""}` +
          `${falhou ? ". O Homya não conseguiu acertar os dias do treino em Tarefas: a pessoa pode pôr pelo app, em Editar do treino" : ""}. id ${id}`,
      );
    }
    case "ver_divisao": {
      const dias = [7, 15, 30].includes(Number(a.dias)) ? Number(a.dias) : 30;
      const desde = somarDias(c.hoje, -(dias - 1));
      const [q, f, t] = await Promise.all([
        quemDaCasa(c),
        c.db.from("completions").select("user_id,points,completed_at,private").eq("household_id", c.casa).gte("completed_at", desde).limit(3000),
        c.db.from("tasks").select("id,title,assigned_to,opts,private").eq("household_id", c.casa).eq("status", "open").limit(500),
      ]);
      if (f.error || t.error) return texto("Não deu para ler a divisão agora.", true);
      const s = estruturaDaDivisao(dias, q.moradores, (f.data ?? []) as ConclusaoLida[], (t.data ?? []) as TarefaDaCasa[], c.eu);
      return dados(textoDaDivisao(s), s);
    }
    case "ver_plano": {
      const mes = lerMes(a.mes, c.hoje);
      if (!mes) return texto("Mês no formato AAAA-MM.", true);
      const fim = somarDias(mes, 40).slice(0, 7) + "-01";
      const [h, g, p] = await Promise.all([
        c.db.from("households").select("money_plan,market_budget,market_budget_period").eq("id", c.casa).maybeSingle(),
        // o gasto lançado num cartão já entra na fatura (gastoNoCartao do app): fica fora, para não contar duas vezes
        c.db.from("expenses").select("amount,category").eq("household_id", c.casa).is("bill_id", null).gte("day", mes).lt("day", fim).limit(2000),
        c.db.from("bill_payments").select("amount,bill_id").eq("household_id", c.casa).eq("month", mes).eq("paid", true).limit(500),
      ]);
      if (h.error || !h.data || g.error || p.error) return texto("Não deu para ler o plano agora.", true);
      const ids = [...new Set((p.data ?? []).map(x => x.bill_id as string))];
      const { data: bs } = ids.length ? await c.db.from("bills").select("id,category,plan_group").in("id", ids) : { data: [] };
      // a conta com parte própria (plan_group) e a sem tipo (vai para Essencial com o nome dela, DEC-M-152) não pesam no limite de um tipo
      const proprias = new Set((bs ?? []).filter(b => b.plan_group || !b.category).map(b => b.id as string));
      const tipoDe = new Map((bs ?? []).map(b => [b.id as string, b.category as string]));
      const saiu: Record<string, number> = {};
      for (const x of g.data ?? []) saiu[(x.category as string | null) || "Outros"] = (saiu[(x.category as string | null) || "Outros"] ?? 0) + Number(x.amount);
      for (const x of p.data ?? []) { if (proprias.has(x.bill_id as string) || !tipoDe.has(x.bill_id as string)) continue; const t = tipoDe.get(x.bill_id as string)!; saiu[t] = (saiu[t] ?? 0) + Number(x.amount); }
      const s = estruturaDoPlano(mes, h.data.money_plan as PlanoDinheiro | null, h.data as Verba, saiu);
      return dados(textoDoPlano(s), s);
    }
    case "mudar_plano": {
      const { data: h } = await c.db.from("households").select("money_plan,market_budget,market_budget_period").eq("id", c.casa).maybeSingle();
      if (!h) return texto("Não deu para ler o plano agora.", true);
      const r = lerMudarPlano(a, h.money_plan as PlanoDinheiro | null, h as Verba);
      if ("erro" in r) return texto(r.erro, true);
      const patch: Json = { ...(r.plano ? { money_plan: r.plano } : {}), ...(r.verba ?? {}) };
      const { data, error } = await c.db.from("households").update(patch).eq("id", c.casa).select("id");
      if (error || !data?.length) return texto("O Homya recusou mudar o plano.", true);
      await registrar(c, nome, `Mudou o plano do mês: ${r.resumo.join(", ")}`, "households", c.casa);
      return texto(`Plano do mês mudado: ${r.resumo.join(", ")}. Vale para a casa toda.`);
    }

    case "montar_escala": case "mudar_dia_da_rotina": {
      const { data: g } = await c.db.from("goals").select("id,cfg").eq("household_id", c.casa).eq("kind", "rotina").eq("created_by", c.eu).eq("status", "active")
        .order("created_at", { ascending: false }).limit(1).maybeSingle();
      const antes = g?.cfg && typeof g.cfg === "object" && Array.isArray((g.cfg as Json).tipos) ? (g.cfg as unknown as CfgRotinaCheia) : null;
      let cfg: CfgRotinaCheia, resumo: string;
      if (nome === "montar_escala") {
        const p = lerEscala(a);
        if ("erro" in p) return texto(p.erro, true);
        cfg = cfgComEscala(antes, p);
        resumo = `Escala ${p.nome} a partir de ${dm(p.desde)}${p.entrada ? `, entrada ${p.entrada}` : ""}${p.horas ? `, ${p.horas} h` : ""}`;
      } else {
        if (!antes) return texto("A pessoa ainda não tem rotina: monte a escala com montar_escala.", true);
        const r = lerMudarDiaDaRotina(a, antes, c.hoje);
        if ("erro" in r) return texto(r.erro, true);
        cfg = r.cfg; resumo = r.resumo;
      }
      if (tamanhoDaRotina(cfg) > 14000) return texto("A rotina ficou grande demais: tire trocas antigas no app (Pessoal › Rotina).", true);
      const { data, error } = g
        ? await c.db.from("goals").update({ cfg }).eq("id", g.id).select("id")
        : await c.db.from("goals").insert({ household_id: c.casa, created_by: c.eu, kind: "rotina", title: "Rotina", private: true, contrib: "me", contributors: [], status: "active", cfg }).select("id");
      if (error || !data?.length) return texto("O Homya recusou mudar a rotina.", true);
      await registrar(c, nome, resumo, "goals", data[0].id);
      return texto(`${resumo}. Está em Pessoal › Rotina.`);
    }
    /* ---------- rodada 6 (Gus, 07/12/2026): o resto do app ---------- */
    case "reabrir_tarefa": {
      const id = lerApagar(a, "tarefa_id");
      if (typeof id !== "string") return texto(id.erro, true);
      const { data: t } = await c.db.from("tasks").select("id,title,status").eq("id", id).maybeSingle();
      if (!t) return texto("Tarefa não encontrada: pegue o id em ver_tarefas (situacao feitas).", true);
      if (t.status === "open") return texto(`"${t.title}" já está aberta.`);
      const { error } = await c.db.rpc("undo_complete", { p_task_id: id });
      if (error) return texto(`Só quem marcou "${t.title}" como feita pode desmarcar.`, true);
      await registrar(c, nome, `Desmarcou "${t.title}"`, "tasks", id);
      return texto(`"${t.title}" voltou para aberta.`);
    }
    case "mudar_item_compra": {
      const { data: lista, error: eL } = await c.db.from("shopping_items").select("id,title,quantity").eq("household_id", c.casa).eq("checked", false).limit(500);
      if (eL) return texto("Não deu para ler a lista agora.", true);
      const r = lerMudarItem(a, lista ?? []);
      if ("erro" in r) return texto(r.erro, true);
      const { data, error } = await c.db.from("shopping_items").update(r.mudar).eq("id", r.id).select("id");
      if (error || !data?.length) return texto("O Homya recusou mudar o item.", true);
      await registrar(c, nome, `Mudou "${r.antes.title}" na lista: ${r.resumo.join(", ")}`, "shopping_items", r.id);
      return texto(`Item mudado: "${r.antes.title}" (${r.resumo.join(", ")}).`);
    }
    case "repetir_na_lista": {
      const r = lerRepetir(a, c.hoje);
      if ("erro" in r) return texto(r.erro, true);
      const { data: fs, error: eF } = await c.db.from("shopping_templates").select("id,title").eq("household_id", c.casa).limit(1000);
      if (eF) return texto("Não deu para ler os produtos agora.", true);
      const [f] = acharPorNome(r.nome, fs ?? []);
      const patch = { repeat_days: r.dias, repeat_next: r.proxima, ...(r.dias === null ? {} : { repeat_ask: true }) };
      const { data, error } = f
        ? await c.db.from("shopping_templates").update(patch).eq("id", f.id).select("id")
        : await c.db.from("shopping_templates").insert({ household_id: c.casa, title: r.nome, created_by: c.eu, ...patch }).select("id");
      if (error || !data?.length) return texto("O Homya recusou.", true);
      await registrar(c, nome, r.dias ? `"${r.nome}" volta à lista a cada ${r.dias} dias` : `"${r.nome}" não volta mais sozinho`, "shopping_templates", data[0].id);
      return texto(r.dias ? `"${f?.title ?? r.nome}" volta para a lista a cada ${r.dias} dias (a próxima em ${dm(r.proxima!)}).` : `"${f?.title ?? r.nome}" não volta mais sozinho.`);
    }
    case "ver_outras_listas": case "adicionar_outra_lista": case "tirar_da_outra_lista": {
      const { data: os, error: eO } = await c.db.from("shop_others").select("id,list,title,done,private,created_by").eq("household_id", c.casa).limit(1000);
      if (eO) return texto("Não deu para ler as listas agora.", true);
      const outros = (os ?? []) as OutroLido[];
      if (nome === "ver_outras_listas") {
        const so = a.lista ? nomeDaOutraLista(a.lista, outros) : null;
        const abertos = outros.filter(o => !o.done && (!so || o.list === so));
        return dados(textoDasOutrasListas(outros, so), { listas: [...new Set(abertos.map(o => o.list))].map(l => ({ lista: l, itens: abertos.filter(o => o.list === l).map(o => o.title) })) });
      }
      if (nome === "adicionar_outra_lista") {
        const r = lerOutraLista(a, outros);
        if ("erro" in r) return texto(r.erro, true);
        if (r.novos.length) {
          const { error } = await c.db.from("shop_others").insert(r.novos.map(t => linhaOutro(t, r.lista, r.soMinha, c.casa, c.eu)));
          if (error) return texto("O Homya recusou os itens.", true);
          await registrar(c, nome, `Pôs em "${r.lista}": ${r.novos.join(", ")}`);
        }
        return texto((r.novos.length ? `Em "${r.lista}": ${r.novos.join(", ")}.` : "Nada novo para pôr.") + (r.repetidos.length ? ` Já estavam: ${r.repetidos.join(", ")}.` : ""));
      }
      if (a.confirmado !== true) return texto("Confirme com a pessoa antes e mande confirmado=true.", true);
      const lista = nomeDaOutraLista(a.lista, outros);
      if (!lista || !outros.some(o => o.list === lista)) return texto("Essa lista não existe: veja em ver_outras_listas.", true);
      const abertos = outros.filter(o => o.list === lista && !o.done);
      const nomes = Array.isArray(a.itens) ? a.itens.filter((x): x is string => typeof x === "string").slice(0, 20) : [];
      const sai = nomes.flatMap(n => acharPorNome(n, abertos));
      if (!sai.length) return texto(`Nenhum desses está em "${lista}".`, true);
      const { data, error } = await c.db.from("shop_others").delete().in("id", sai.map(o => o.id)).select("id");
      if (error || !data?.length) return texto("O Homya recusou tirar.", true);
      await registrar(c, nome, `Tirou de "${lista}": ${sai.map(o => o.title).join(", ")}`);
      return texto(`Tirado de "${lista}": ${sai.map(o => o.title).join(", ")}.`);
    }
    case "editar_gasto": {
      const r = lerEdicaoGasto(a);
      if ("erro" in r) return texto(r.erro, true);
      const { data: g } = await c.db.from("expenses").select("id,title,user_id").eq("id", r.id).eq("household_id", c.casa).maybeSingle();
      if (!g) return texto("Gasto não encontrado: pegue o id em ver_gastos.", true);
      if (g.user_id !== c.eu) return texto(`Só quem anotou "${g.title}" muda.`, true);
      const { data, error } = await c.db.from("expenses").update(r.mudar).eq("id", r.id).select("id");
      if (error || !data?.length) return texto("O Homya recusou mudar o gasto.", true);
      await registrar(c, nome, `Mudou o gasto "${g.title}": ${r.resumo.join(", ")}`, "expenses", r.id);
      return texto(`Gasto mudado: ${r.resumo.join(", ")}.`);
    }
    case "mudar_renda": {
      const r = lerRenda(a);
      if ("erro" in r) return texto(r.erro, true);
      const { data: antes } = await c.db.from("incomes").select("amount,shared,months,currency,sources").eq("household_id", c.casa).eq("user_id", c.eu).maybeSingle();
      // a renda em dólar ou euro fica no app: a IA fala em reais e não grava reais numa renda de outra moeda
      if (antes?.currency && antes.currency !== "BRL") return texto(`A sua renda está em ${antes.currency}: mude em Finanças › Entradas, no app.`, true);
      // o Desfazer devolve as partes que a mudança tirou (_partes, só do caminho de volta; o banco confere o tamanho)
      const voltaPartes = Array.isArray(a._partes) && a._partes.length <= 12 ? a._partes : null;
      const tirouPartes = !voltaPartes && !!antes?.sources && Number(antes.amount) !== r.valor;
      const linha = { household_id: c.casa, user_id: c.eu, amount: r.valor, shared: r.casaVe ?? antes?.shared ?? false, months: antes?.months ?? {}, currency: antes?.currency ?? null, updated_at: new Date().toISOString(),
        // a renda em partes (v217): mudar o total tira as partes, como o salvarRenda do app (senão o total e as partes discordam)
        ...(voltaPartes ? { sources: voltaPartes } : tirouPartes ? { sources: null } : {}) };
      const { error } = await c.db.from("incomes").upsert(linha, { onConflict: "household_id,user_id" });
      if (error) return texto("O Homya recusou mudar a renda.", true);
      await registrar(c, nome, `Mudou a renda para ${moeda(r.valor, null)}`, "incomes");
      return texto(`Renda de todo mês: ${moeda(r.valor, null)}${linha.shared ? " (a casa vê)" : " (só você vê)"}.${tirouPartes ? " As partes da renda saíram; dá para montar de novo em Finanças › Entradas." : ""}`);
    }
    case "mudar_quanto_ponho": {
      // quanto cada um põe na casa (house_contribs, DEC-M-231): o mesmo jeito do salvarAporte do app; 0 tira o valor
      const r = lerQuantoPonho(a);
      if ("erro" in r) return texto(r.erro, true);
      const { error } = r.valor > 0
        ? await c.db.from("house_contribs").upsert({ household_id: c.casa, user_id: c.eu, amount: r.valor, updated_at: new Date().toISOString() }, { onConflict: "household_id,user_id" })
        : await c.db.from("house_contribs").delete().eq("household_id", c.casa).eq("user_id", c.eu);
      if (error) return texto("O Homya recusou mudar quanto você põe na casa.", true);
      await registrar(c, nome, r.valor > 0 ? `Mudou quanto põe na casa para ${moeda(r.valor, null)}` : "Tirou quanto põe na casa", "house_contribs");
      return texto(r.valor > 0 ? `Você põe ${moeda(r.valor, null)} na casa por mês. A casa vê esse valor, nunca o salário.` : "Pronto: o seu valor saiu de Quanto cada um põe.");
    }
    case "anotar_entrada": {
      const e = lerNovaEntrada(a, c.hoje);
      if ("erro" in e) return texto(e.erro, true);
      const { data, error } = await c.db.from("income_extras").insert(linhaEntrada(e, c.casa, c.eu)).select("id").single();
      if (error) return texto("O Homya recusou a entrada.", true);
      await registrar(c, nome, `Anotou a entrada "${e.titulo}", ${moeda(e.valor, null)}`, "income_extras", data.id);
      return texto(`Entrada anotada: "${e.titulo}", ${moeda(e.valor, null)}${e.todoMes ? ", todo mês" : ` em ${e.mes.slice(5, 7)}/${e.mes.slice(0, 4)}`}. id ${data.id}`);
    }
    case "editar_entrada": {
      const r = lerEdicaoEntrada(a);
      if ("erro" in r) return texto(r.erro, true);
      const { data, error } = await c.db.from("income_extras").update(r.mudar).eq("id", r.id).eq("user_id", c.eu).select("title");
      if (error || !data?.length) return texto("Entrada não encontrada (só quem anotou muda): pegue o id em ver_renda.", true);
      await registrar(c, nome, `Mudou a entrada "${data[0].title}": ${r.resumo.join(", ")}`, "income_extras", r.id);
      return texto(`Entrada mudada: ${r.resumo.join(", ")}.`);
    }
    case "apagar_entrada": {
      const id = lerApagar(a, "entrada_id");
      if (typeof id !== "string") return texto(id.erro, true);
      const { data, error } = await c.db.from("income_extras").delete().eq("id", id).eq("user_id", c.eu).select("title");
      if (error || !data?.length) return texto("Entrada não encontrada (só quem anotou apaga): pegue o id em ver_renda.", true);
      await registrar(c, nome, `Apagou a entrada "${data[0].title}"`, "income_extras", id);
      return texto(`Entrada apagada: "${data[0].title}".`);
    }
    case "acertar": {
      const q = await quemDaCasa(c);
      const r = lerAcerto(a, q.moradores, c.eu);
      if ("erro" in r) return texto(r.erro, true);
      const { data, error } = await c.db.from("settlements").insert({ household_id: c.casa, user_id: c.eu, other_id: r.outro, inbound: r.recebi, amount: r.valor, day: c.hoje }).select("id").single();
      if (error) return texto("O Homya recusou o acerto.", true);
      const outro = q.nomes.get(r.outro) ?? "outra pessoa";
      await registrar(c, nome, `Acerto: ${r.recebi ? `recebeu de ${outro}` : `pagou a ${outro}`} ${moeda(r.valor, null)}`, "settlements", data.id);
      return texto(`Acerto anotado: você ${r.recebi ? `recebeu de ${outro}` : `pagou a ${outro}`} ${moeda(r.valor, null)}. id ${data.id}`);
    }
    case "apagar_acerto": {
      const id = lerApagar(a, "acerto_id");
      if (typeof id !== "string") return texto(id.erro, true);
      const { data, error } = await c.db.from("settlements").delete().eq("id", id).eq("user_id", c.eu).select("amount");
      if (error || !data?.length) return texto("Acerto não encontrado (só quem anotou apaga).", true);
      await registrar(c, nome, `Apagou um acerto de ${moeda(Number(data[0].amount), null)}`, "settlements", id);
      return texto(`Acerto de ${moeda(Number(data[0].amount), null)} apagado.`);
    }
    case "ver_mural": {
      const { data, error } = await c.db.from("house_posts").select("id,user_id,body,created_at").eq("household_id", c.casa).order("created_at", { ascending: false }).limit(20);
      if (error) return texto("Não deu para ler o mural agora.", true);
      const q = await quemDaCasa(c);
      const rs = (data ?? []).map(p => ({ id: p.id as string, de: q.nomes.get(p.user_id as string) ?? "quem saiu", texto: p.body as string, dia: diaNoFuso(String(p.created_at), c.tz), seu: p.user_id === c.eu }));
      return dados(rs.length ? rs.map(r => `- ${dm(r.dia)} ${r.de}: ${r.texto.slice(0, 200)} · id ${r.id}`).join("\n") : "O mural está vazio.", { recados: rs });
    }
    case "escrever_no_mural": {
      const t = lerRecado(a);
      if (typeof t !== "string") return texto(t.erro, true);
      const { data, error } = await c.db.from("house_posts").insert({ household_id: c.casa, user_id: c.eu, body: t }).select("id").single();
      if (error) return texto("O Homya recusou o recado.", true);
      await registrar(c, nome, `Escreveu no mural: ${t.slice(0, 80)}`, "house_posts", data.id);
      return texto("Recado no mural.");
    }
    case "apagar_do_mural": {
      const id = lerApagar(a, "recado_id");
      if (typeof id !== "string") return texto(id.erro, true);
      const { data, error } = await c.db.from("house_posts").delete().eq("id", id).eq("user_id", c.eu).select("id");
      if (error || !data?.length) return texto("Recado não encontrado (só quem escreveu apaga): veja em ver_mural.", true);
      await registrar(c, nome, "Apagou um recado do mural", "house_posts", id);
      return texto("Recado apagado.");
    }
    case "ver_filmes": {
      const { data, error } = await c.db.from("movies").select("id,title,year,watched_on,created_by").eq("household_id", c.casa).order("created_at", { ascending: false }).limit(300);
      if (error) return texto("Não deu para ler os filmes agora.", true);
      const fs = (data ?? []).map(m => ({ id: m.id as string, titulo: m.title as string, ano: (m.year as number | null) ?? null, visto_em: m.watched_on ? String(m.watched_on).slice(0, 10) : null }));
      const querem = fs.filter(f => !f.visto_em), vistos = fs.filter(f => f.visto_em).slice(0, 10);
      return dados(
        `Na fila (${querem.length}): ${querem.map(f => `${f.titulo}${f.ano ? ` (${f.ano})` : ""} · id ${f.id}`).join("; ") || "nada"}.\nAssistidos por último: ${vistos.map(f => `${f.titulo} · id ${f.id}`).join("; ") || "nenhum"}.`,
        { para_ver: querem, vistos },
      );
    }
    case "adicionar_filme": {
      const f = lerNovoFilme(a, Number(c.hoje.slice(0, 4)));
      if ("erro" in f) return texto(f.erro, true);
      const { data: ms } = await c.db.from("movies").select("id,title,year,watched_on").eq("household_id", c.casa).limit(1000);
      const ja = acharPorNome(f.titulo, (ms ?? []) as { id: string; title: string; year: number | null; watched_on: string | null }[]).find(m => !f.ano || !m.year || m.year === f.ano);
      if (ja) return texto(`"${ja.title}" já está ${ja.watched_on ? "entre os assistidos" : "em Para assistir"}. id ${ja.id}`);
      const { data, error } = await c.db.from("movies").insert(linhaFilme(f, c.casa, c.eu, c.hoje)).select("id").single();
      if (error) return texto("O Homya recusou o filme.", true);
      await registrar(c, nome, `Pôs "${f.titulo}" em Para assistir${f.jaVi ? ", já assistido" : ""}`, "movies", data.id);
      return texto(`"${f.titulo}"${f.ano ? ` (${f.ano})` : ""} ${f.jaVi ? "entrou em Para assistir, já assistido" : "está em Para assistir"}.`);
    }
    case "marcar_filme_visto": {
      const id = lerId(a.filme_id);
      if (!id) return texto("filme_id inválido: pegue o id em ver_filmes.", true);
      const { data: m } = await c.db.from("movies").select("title,watched_by").eq("id", id).eq("household_id", c.casa).maybeSingle();
      if (!m) return texto("Filme não encontrado: veja em ver_filmes.", true);
      const visto = a.visto !== false;
      const { data, error } = await c.db.from("movies").update(vistoDoFilme(visto, m.watched_by as string[] | null, c.eu, c.hoje)).eq("id", id).select("id");
      if (error || !data?.length) return texto("O Homya recusou.", true);
      await registrar(c, nome, `${visto ? "Assistiu" : "Voltou para a fila"} "${m.title}"`, "movies", id);
      return texto(visto ? `"${m.title}" marcado como já assistido.` : `"${m.title}" voltou para a fila de Para assistir.`);
    }
    case "apagar_filme": {
      const id = lerApagar(a, "filme_id");
      if (typeof id !== "string") return texto(id.erro, true);
      const { data, error } = await c.db.from("movies").delete().eq("id", id).eq("created_by", c.eu).select("title");
      if (error || !data?.length) return texto("Filme não encontrado (só quem pôs tira): veja em ver_filmes.", true);
      await registrar(c, nome, `Tirou "${data[0].title}"`, "movies", id);
      return texto(`"${data[0].title}" saiu da lista.`);
    }
    case "ver_receitas": {
      const [r, p] = await Promise.all([
        c.db.from("recipes").select("id,title,items,servings,minutes,kcal,private,steps").eq("household_id", c.casa).order("created_at").limit(300),
        c.db.from("meals").select("day,meal,title,recipe_id,eaten").eq("household_id", c.casa).gte("day", c.hoje).lte("day", somarDias(c.hoje, 6)).order("day").limit(100),
      ]);
      if (r.error || p.error) return texto("Não deu para ler as receitas agora.", true);
      const receitas = (r.data ?? []).map(x => ({ id: x.id, nome: x.title, itens: (x.items ?? []) as string[], porcoes: x.servings, minutos: x.minutes, kcal: x.kcal, so_minha: !!x.private, passos: passosDe(x.steps).length }));
      const cardapio = (p.data ?? []).map(x => ({ dia: String(x.day).slice(0, 10), refeicao: x.meal, prato: x.title, receita_id: x.recipe_id, comeram: !!x.eaten }));
      const linhas = [
        receitas.length ? `Receitas (${receitas.length}): ${receitas.map(x => `${x.nome} [${x.id}]`).join("; ")}. O passo a passo, o custo, as kcal e os macros e o que falta de cada uma: ver_receita.` : "Nenhuma receita salva ainda.",
        cardapio.length ? `Cardápio dos próximos 7 dias: ${cardapio.map(x => `${dm(x.dia)} ${x.refeicao}: ${x.prato}${x.comeram ? " (comeram)" : ""}`).join("; ")}` : "Nada no cardápio dos próximos 7 dias.",
      ];
      return dados(linhas.join("\n"), { receitas, cardapio });
    }
    case "salvar_receita": {
      const id = a.receita_id === undefined ? null : lerId(a.receita_id);
      if (a.receita_id !== undefined && !id) return texto("receita_id inválido: pegue o id em ver_receitas.", true);
      const r = lerReceita(a, !id);
      if ("erro" in r) return texto(r.erro, true);
      if (id) {
        const { data, error } = await c.db.from("recipes").update(r).eq("id", id).eq("household_id", c.casa).select("title");
        if (error || !data?.length) return texto("Receita não encontrada (a só de outra pessoa não dá para mudar): veja em ver_receitas.", true);
        await registrar(c, nome, `Mudou a receita "${data[0].title}"`, "recipes", id);
        return texto(`Receita "${data[0].title}" mudada.`);
      }
      const { data, error } = await c.db.from("recipes").insert({ ...r, household_id: c.casa, created_by: c.eu }).select("id").single();
      if (error) return texto("O Homya recusou a receita.", true);
      await registrar(c, nome, `Salvou a receita "${r.title}"`, "recipes", data.id);
      return texto(`Receita "${r.title}" salva no Cardápio da semana, em Compras.`);
    }
    case "por_no_cardapio": {
      const p = lerPrato(a, c.hoje);
      if ("erro" in p) return texto(p.erro, true);
      let titulo = p.titulo, priv = false;
      if (p.receitaId) {
        const { data: r } = await c.db.from("recipes").select("title,private").eq("id", p.receitaId).eq("household_id", c.casa).maybeSingle();
        if (!r) return texto("Receita não encontrada: veja em ver_receitas.", true);
        titulo = r.title;
        priv = !!r.private;
      }
      const linha = { title: titulo!, recipe_id: p.receitaId, private: priv, eaten: false };
      const { data: ja } = await c.db.from("meals").select("id,created_by").eq("household_id", c.casa).eq("day", p.dia).eq("meal", p.refeicao).order("created_at").limit(1);
      // receita "Só eu" não entra no lugar do prato de outra pessoa (o banco recusa: o prato teria de ser privado de quem o criou)
      if (priv && ja?.length && ja[0].created_by !== c.eu) return texto("Essa receita é só da pessoa e o prato do dia é de outro morador: peça para mudar a receita para a casa (so_minha: false) antes de trocar.", true);
      const r = ja?.length
        ? await c.db.from("meals").update(linha).eq("id", ja[0].id).select("id").single()
        : await c.db.from("meals").insert({ ...linha, household_id: c.casa, day: p.dia, meal: p.refeicao, cook: c.eu, created_by: c.eu }).select("id").single();
      if (r.error) return texto("O Homya recusou o prato.", true);
      await registrar(c, nome, `Pôs "${titulo}" no ${p.refeicao} de ${dm(p.dia)}`, "meals", ja?.length ? undefined : r.data.id);
      return texto(`"${titulo}" no cardápio de ${dm(p.dia)}.`);
    }
    case "apagar_receita": {
      const id = lerApagar(a, "receita_id");
      if (typeof id !== "string") return texto(id.erro, true);
      const { data, error } = await c.db.from("recipes").delete().eq("id", id).eq("household_id", c.casa).select("title");
      if (error || !data?.length) return texto("Receita não encontrada: veja em ver_receitas.", true);
      await registrar(c, nome, `Apagou a receita "${data[0].title}"`, "recipes", id);
      return texto(`Receita "${data[0].title}" apagada.`);
    }
    case "ver_pets": {
      const mes = c.hoje.slice(0, 7);
      const [p, t, g] = await Promise.all([
        c.db.from("pets").select("id,name,kind,private,food_days,food_since").eq("household_id", c.casa).order("created_at").limit(50),
        c.db.from("tasks").select("id,title,due_date,recurrence_days,opts").eq("household_id", c.casa).eq("status", "open").not("opts->pet", "is", null).order("due_date").limit(300),
        c.db.from("expenses").select("pet_id,amount").eq("household_id", c.casa).not("pet_id", "is", null).gte("day", `${mes}-01`).limit(500),
      ]);
      if (p.error || t.error || g.error) return texto("Não deu para ler os pets agora.", true);
      const pets = (p.data ?? []).map(x => {
        const cuidados = (t.data ?? []).filter(y => (y.opts as { pet?: { p?: string } } | null)?.pet?.p === x.id).map(y => ({
          tarefa_id: y.id, cuidado: String(y.title).replace(new RegExp(` · ${x.name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}$`), ""), tipo: String((y.opts as { pet?: { k?: string } }).pet?.k ?? "outro"),
          dia: String(y.due_date).slice(0, 10), cada_dias: y.recurrence_days, atrasado: String(y.due_date).slice(0, 10) < c.hoje,
        }));
        const gasto = Math.round((g.data ?? []).filter(y => y.pet_id === x.id).reduce((soma, y) => soma + Number(y.amount), 0) * 100) / 100;
        return { id: x.id, nome: x.name, tipo: x.kind, so_meu: !!x.private, racao_acaba_em_dias: restaDaRacao(x, c.hoje), gasto_no_mes: gasto, cuidados };
      });
      const linhas = pets.length
        ? pets.map(x => `${x.nome} (${x.tipo}) [${x.id}]: ${x.cuidados.length ? x.cuidados.map(y => `${y.cuidado} em ${dm(y.dia)}${y.atrasado ? " (atrasado)" : ""} [${y.tarefa_id}]`).join("; ") : "sem cuidados"}` +
          `${x.racao_acaba_em_dias != null ? `; ração acaba em ${x.racao_acaba_em_dias} dias` : ""}; gasto do mês R$ ${x.gasto_no_mes.toFixed(2)}`).join("\n")
        : "Nenhum pet cadastrado.";
      return dados(linhas, { pets });
    }
    case "salvar_pet": {
      const id = a.pet_id === undefined ? null : lerId(a.pet_id);
      if (a.pet_id !== undefined && !id) return texto("pet_id inválido: pegue o id em ver_pets.", true);
      const p = lerPet(a, !id, c.hoje);
      if ("erro" in p) return texto(p.erro, true);
      if (id) {
        if (a.so_meu !== undefined) return texto("Quem vê o pet fica como foi cadastrado: para mudar, apague e cadastre de novo.", true);
        const { data, error } = await c.db.from("pets").update(p).eq("id", id).eq("household_id", c.casa).select("name");
        if (error || !data?.length) return texto("Pet não encontrado (o só de outra pessoa não dá para mudar): veja em ver_pets.", true);
        await registrar(c, nome, `Mudou o pet "${data[0].name}"`, "pets", id);
        return texto(`${data[0].name}: mudado.`);
      }
      const kind = p.kind ?? "cao", priv = !!p.private;
      const { data, error } = await c.db.from("pets").insert({ ...p, kind, private: priv, household_id: c.casa, created_by: c.eu }).select("id").single();
      if (error) return texto("O Homya recusou o pet.", true);
      await registrar(c, nome, `Cadastrou o pet "${p.name}"`, "pets", data.id);
      const sempre = a.cuidados_de_sempre === false ? [] : cuidadosDeSempreDoPet(kind);
      if (sempre.length) {
        const { error: eT } = await c.db.from("tasks").insert(sempre.map(x => ({
          household_id: c.casa, title: tituloDoCuidadoDoPet(x.titulo, p.name!), due_date: somarDias(c.hoje, x.primeiro), recurrence_days: x.cada, points: 10,
          created_by: c.eu, assigned_to: priv ? null : c.eu, private: priv, opts: { pet: { p: data.id, k: x.k } },
        })));
        if (eT) return texto(`${p.name} cadastrado, mas os lembretes não foram criados.`, true);
      }
      return texto(`${p.name} cadastrado em Casa › Pets${sempre.length ? `, com ${sempre.length} lembretes (${sempre.map(x => x.titulo).join(", ")}). As datas dá para ajustar na página` : ""}.`);
    }
    case "criar_cuidado_do_pet": {
      const pid = lerId(a.pet_id);
      if (!pid) return texto("pet_id inválido: pegue o id em ver_pets.", true);
      const k = lerCuidadoDoPet(a, c.hoje);
      if ("erro" in k) return texto(k.erro, true);
      const { data: p } = await c.db.from("pets").select("name,private").eq("id", pid).eq("household_id", c.casa).maybeSingle();
      if (!p) return texto("Pet não encontrado: veja em ver_pets.", true);
      const { data, error } = await c.db.from("tasks").insert({
        household_id: c.casa, title: tituloDoCuidadoDoPet(k.titulo, p.name), due_date: k.dia, recurrence_days: k.cada, points: 10,
        created_by: c.eu, assigned_to: p.private ? null : c.eu, private: !!p.private, opts: { pet: { p: pid, k: k.k } },
      }).select("id").single();
      if (error) return texto("O Homya recusou o cuidado.", true);
      await registrar(c, nome, `Criou "${k.titulo}" de ${p.name}`, "tasks", data.id);
      return texto(`${k.titulo} de ${p.name} em ${dm(k.dia)}${k.cada ? `, a cada ${k.cada} dias` : ""}.`);
    }
    case "cuidado_do_pet_feito": {
      const tid = a.tarefa_id === undefined ? null : lerId(a.tarefa_id);
      if (a.tarefa_id !== undefined && !tid) return texto("tarefa_id inválido: pegue o id em ver_pets.", true);
      const valor = typeof a.valor === "number" && a.valor > 0 && a.valor <= 100000 ? Math.round(a.valor * 100) / 100 : null;
      let t: { id: string; title: string; opts: unknown } | null = null;
      if (tid) {
        const { data } = await c.db.from("tasks").select("id,title,opts,status").eq("id", tid).eq("household_id", c.casa).eq("status", "open").maybeSingle();
        if (!data || !(data.opts as { pet?: unknown } | null)?.pet) return texto("Cuidado não encontrado (ou já feito): veja em ver_pets.", true);
        t = data;
      } else {
        const pid = lerId(a.pet_id);
        if (!pid) return texto("Mande tarefa_id, ou pet_id e tipo.", true);
        const { data } = await c.db.from("tasks").select("id,title,opts").eq("household_id", c.casa).eq("status", "open").eq("opts->pet->>p", pid).eq("opts->pet->>k", String(a.tipo ?? "outro")).order("due_date").limit(1);
        t = data?.[0] ?? null;
        if (!t && !valor) return texto("Não achei esse cuidado aberto: crie com criar_cuidado_do_pet ou mande o valor para anotar só o gasto.", true);
      }
      const pid = t ? String((t.opts as { pet: { p: string } }).pet.p) : lerId(a.pet_id)!;
      const { data: p } = await c.db.from("pets").select("name,private").eq("id", pid).eq("household_id", c.casa).maybeSingle();
      if (!p) return texto("Pet não encontrado: veja em ver_pets.", true);
      if (t) {
        const { error } = await c.db.rpc("complete_task", { p_task_id: t.id, p_today: c.hoje, p_done_at: new Date().toISOString() });
        if (error) return texto("O Homya recusou marcar o cuidado.", true);
        await registrar(c, nome, `Marcou "${t.title}" feito`, "tasks", t.id);
      }
      const titulo = t ? t.title : tituloDoCuidadoDoPet(({ vacina: "Vacina", vermifugo: "Vermífugo", banho: "Banho", pulga: "Antipulgas", consulta: "Consulta", unha: "Unhas" } as Record<string, string>)[String(a.tipo)] ?? "Gasto", p.name);
      if (valor) {
        const { error } = await c.db.from("expenses").insert({ household_id: c.casa, user_id: c.eu, title: titulo.slice(0, 80), amount: valor, category: CATEGORIA_DO_PET, day: c.hoje, private: !!p.private, bill_id: null, pet_id: pid });
        if (error) return texto(`${t ? "Feito, mas o" : "O"} Homya recusou o gasto.`, true);
      }
      return texto(`${t ? `Feito: "${t.title}".` : ""}${valor ? ` R$ ${valor.toFixed(2).replace(".", ",")} na Finanças, em Pet.` : ""}`.trim());
    }
    case "comprei_racao": {
      const pid = lerId(a.pet_id);
      if (!pid) return texto("pet_id inválido: pegue o id em ver_pets.", true);
      const { data: p } = await c.db.from("pets").select("name,private,food_days,food_price").eq("id", pid).eq("household_id", c.casa).maybeSingle();
      if (!p) return texto("Pet não encontrado: veja em ver_pets.", true);
      const valor = typeof a.valor === "number" && a.valor > 0 && a.valor <= 100000 ? Math.round(a.valor * 100) / 100 : null;
      const dias = Number.isInteger(a.dias) && (a.dias as number) >= 1 && (a.dias as number) <= 365 ? (a.dias as number) : p.food_days ?? 30;
      const patch: Json = { food_since: c.hoje, food_days: dias, ...(valor ? { food_price: valor } : {}), ...(typeof a.nome === "string" && a.nome.trim() ? { food_name: a.nome.replace(/\s+/g, " ").trim().slice(0, 60) } : {}) };
      const { error } = await c.db.from("pets").update(patch).eq("id", pid).eq("household_id", c.casa);
      if (error) return texto("O Homya recusou a ração.", true);
      const { error: eG } = valor ? await c.db.from("expenses").insert({ household_id: c.casa, user_id: c.eu, title: tituloDoCuidadoDoPet("Ração", p.name), amount: valor, category: CATEGORIA_DO_PET, day: c.hoje, private: !!p.private, bill_id: null, pet_id: pid }) : { error: null };
      await registrar(c, nome, `Ração nova de ${p.name}`, "pets", pid);
      if (eG) return texto(`Ração de ${p.name} contada a partir de hoje (dura uns ${dias} dias), mas o Homya recusou o gasto: anote na Finanças.`, true);
      return texto(`Ração de ${p.name} contada a partir de hoje: dura uns ${dias} dias.${valor ? ` R$ ${valor.toFixed(2).replace(".", ",")} na Finanças.` : ""}`);
    }
    case "apagar_pet": {
      const id = lerApagar(a, "pet_id");
      if (typeof id !== "string") return texto(id.erro, true);
      const { data, error } = await c.db.from("pets").delete().eq("id", id).eq("household_id", c.casa).select("name");
      if (error || !data?.length) return texto("Pet não encontrado: veja em ver_pets.", true);
      await registrar(c, nome, `Apagou o pet "${data[0].name}"`, "pets", id);
      return texto(`${data[0].name} saiu dos pets. Os gastos ficam na Finanças.`);
    }
    case "ver_remedios": {
      const { data, error } = await c.db.from("tasks").select("id,title,due_date,due_time,recurrence_days,repeat_until,private,opts,created_by,status")
        .eq("household_id", c.casa).eq("created_by", c.eu).eq("status", "open").not("opts->rem", "is", null).limit(200);
      if (error) return texto("Não deu para ler os remédios agora.", true);
      const rs = remediosDe((data ?? []) as HorarioLido[]);
      return dados(textoDosRemedios(rs), { remedios: rs.filter(r => r.ativo).map(({ seu: _s, ativo: _a, ...r }) => r) });
    }
    case "criar_remedio": {
      const r = lerNovoRemedio(a, c.hoje);
      if ("erro" in r) return texto(r.erro, true);
      const g = crypto.randomUUID();
      const { error } = await c.db.from("tasks").insert(linhasDoNovoRemedio(r, g, c.casa, c.eu));
      // sem o aceite de saúde (v220) o banco recusa com 42501: diz o que fazer, em vez do recusou genérico
      if (error) return texto(error.code === "42501" ? "Remédio é dado de saúde: antes do primeiro, a pessoa precisa aceitar no app (ao cadastrar um remédio, o Homya pede o aceite). Não dá para aceitar por aqui." : "O Homya recusou o remédio.", true);
      await registrar(c, nome, `Cadastrou o remédio "${r.nome}" (${r.horarios.join(", ")})`, "tasks", g);
      return texto(`Remédio cadastrado: "${r.nome}"${r.dose ? `, ${r.dose}` : ""}, às ${r.horarios.join(", ")}${r.ate ? `, até ${dm(r.ate)}` : ""}. id ${g}`);
    }
    case "parar_remedio": case "apagar_remedio": {
      const g = lerApagar(a, "remedio_id");
      if (typeof g !== "string") return texto(g.erro, true);
      // só os horários abertos (horariosDoRemedio do app): cada dose tomada fica como uma tarefa feita com o mesmo g
      const { data: ts } = await c.db.from("tasks").select("id,title,created_by,status,opts").eq("household_id", c.casa).eq("status", "open").eq("opts->rem->>g", g).limit(20);
      const hs = (ts ?? []).filter(t => grupoDoRemedio(t as { opts: Json | null }) === g);
      if (!hs.length) return texto("Remédio não encontrado ou já parado: veja em ver_remedios.", true);
      if (hs.some(t => t.created_by !== c.eu)) return texto("Só quem cadastrou mexe neste remédio.", true);
      if (nome === "apagar_remedio") {
        const { data, error } = await c.db.from("tasks").delete().in("id", hs.map(t => t.id)).select("id");
        if (error || !data?.length) return texto("O Homya recusou apagar o remédio.", true);
      } else {
        const { data, error } = await c.db.from("tasks").update({ status: "done", completed_at: new Date().toISOString(), repeat_until: c.hoje }).in("id", hs.map(t => t.id)).select("id");
        if (error || !data?.length) return texto("O Homya recusou parar o remédio.", true);
      }
      await registrar(c, nome, `${nome === "apagar_remedio" ? "Apagou" : "Parou"} o remédio "${hs[0].title}"`, "tasks", g);
      return texto(nome === "apagar_remedio" ? `Remédio "${hs[0].title}" apagado.` : `Tratamento de "${hs[0].title}" encerrado hoje.`);
    }
    case "retomar_remedio": {
      // volta o que parar_remedio encerrou hoje (os horários fechados hoje, com o fim de hoje), com o fim que veio
      const g = lerId(a.remedio_id);
      if (!g) return texto("remedio_id inválido.", true);
      if (a.ate !== undefined && a.ate !== "" && !(typeof a.ate === "string" && /^\d{4}-\d{2}-\d{2}$/.test(a.ate))) return texto("ate: AAAA-MM-DD.", true);
      const { data, error } = await c.db.from("tasks").update({ status: "open", completed_at: null, repeat_until: a.ate || null })
        .eq("household_id", c.casa).eq("created_by", c.eu).eq("status", "done").eq("repeat_until", c.hoje).eq("opts->rem->>g", g).select("title");
      if (error || !data?.length) return texto("Não achei um remédio parado hoje para retomar.", true);
      await registrar(c, nome, `Retomou o remédio "${data[0].title}"`, "tasks", g);
      return texto(`Remédio "${data[0].title}" de volta.`);
    }
    case "restaurar_rotina": {
      // só o desfazer de montar_escala usa (a IA não vê este bloco): volta o cfg de antes, ou apaga a rotina que acabou de nascer
      const { data: g } = await c.db.from("goals").select("id").eq("household_id", c.casa).eq("kind", "rotina").eq("created_by", c.eu).eq("status", "active")
        .order("created_at", { ascending: false }).limit(1).maybeSingle();
      if (!g) return texto("Rotina não encontrada.", true);
      if (a.apagar === true) {
        const { count } = await c.db.from("goal_entries").select("id", { count: "exact", head: true }).eq("goal_id", g.id);
        if (count) return texto("A rotina já tem coisas marcadas: apague em Pessoal › Rotina.", true);
        const { data, error } = await c.db.from("goals").delete().eq("id", g.id).select("id");
        if (error || !data?.length) return texto("O Homya recusou.", true);
      } else {
        const cfg = a.cfg as Json | null;
        if (!cfg || typeof cfg !== "object" || !Array.isArray(cfg.tipos) || !Array.isArray(cfg.escalas) || tamanhoDaRotina(cfg as unknown as CfgRotinaCheia) > 14000) return texto("Rotina inválida.", true);
        const { data, error } = await c.db.from("goals").update({ cfg }).eq("id", g.id).select("id");
        if (error || !data?.length) return texto("O Homya recusou.", true);
      }
      await registrar(c, nome, "Voltou a rotina como era", "goals", g.id);
      return texto("Rotina de volta como era.");
    }
    case "ver_carro": {
      const { data: cs, error } = await c.db.from("cars").select("id,name,kind").eq("household_id", c.casa).eq("active", true).limit(10);
      if (error) return texto("Não deu para ler o carro agora.", true);
      if (!cs?.length) return dados("A casa não tem carro cadastrado no app.", { carros: [] });
      const { data: ls } = await c.db.from("fuel_logs").select("id,car_id,amount,price,fuel,km,on_day,full_tank").eq("household_id", c.casa).order("on_day", { ascending: false }).limit(30);
      const carros = cs.map(x => ({
        id: x.id as string, nome: x.name as string,
        abastecimentos: (ls ?? []).filter(l => l.car_id === x.id).slice(0, 5).map(l => ({ id: l.id as string, dia: String(l.on_day).slice(0, 10), valor: Number(l.amount), preco_litro: Number(l.price), combustivel: NOME_COMBUSTIVEL[l.fuel as string] ?? "gasolina", km: (l.km as number | null) ?? null })),
      }));
      return dados(carros.map(x => `${x.nome}: ${x.abastecimentos.map(l => `${dm(l.dia)} ${moeda(l.valor, null)} (${l.combustivel} a ${moeda(l.preco_litro, null)}${l.km ? `, ${l.km} km` : ""}) · id ${l.id}`).join("; ") || "sem abastecimento"}`).join("\n"), { carros });
    }
    case "abastecer": {
      const { data: cs } = await c.db.from("cars").select("id,name").eq("household_id", c.casa).eq("active", true).limit(10);
      const { data: ls } = await c.db.from("fuel_logs").select("car_id,fuel,price").eq("household_id", c.casa).order("on_day", { ascending: false }).limit(50);
      const r = lerAbastecer(a, c.hoje, (cs ?? []) as { id: string; name: string }[], (ls ?? []) as { car_id: string; fuel: string; price: number }[]);
      if ("erro" in r) return texto(r.erro, true);
      const { data, error } = await c.db.from("fuel_logs").insert({
        household_id: c.casa, car_id: r.carro.id, fuel: r.fuel, amount: r.valor, price: r.preco, full_tank: r.cheio, km: r.km, on_day: r.dia, paid_by: c.eu, created_by: c.eu,
      }).select("id").single();
      if (error) return texto("O Homya recusou o abastecimento.", true);
      await registrar(c, nome, `Abasteceu ${r.carro.name}: ${moeda(r.valor, null)}`, "fuel_logs", data.id);
      return texto(`Abastecimento anotado em ${r.carro.name}: ${moeda(r.valor, null)} de ${NOME_COMBUSTIVEL[r.fuel]} a ${moeda(r.preco, null)} o litro${r.km ? `, ${r.km} km` : ""}.`);
    }
    case "apagar_abastecimento": {
      const id = lerApagar(a, "abastecimento_id");
      if (typeof id !== "string") return texto(id.erro, true);
      const { data, error } = await c.db.from("fuel_logs").delete().eq("id", id).eq("household_id", c.casa).select("amount");
      if (error || !data?.length) return texto("Abastecimento não encontrado: veja em ver_carro.", true);
      await registrar(c, nome, `Apagou um abastecimento de ${moeda(Number(data[0].amount), null)}`, "fuel_logs", id);
      return texto(`Abastecimento de ${moeda(Number(data[0].amount), null)} apagado.`);
    }
    case "anotar_comida": {
      // o "Comi isto" do app (comiIsto em src/dados/cardapio.ts): o extra entra no registro do dia da dieta ativa da pessoa, em info.x
      let pedido = a;
      if (a.receita_id !== undefined && a.tirar === undefined) {
        // pela receita (o "Comi isto" do cardápio): as kcal e os macros saem da receita, em porções ou em gramas
        const rid = lerId(a.receita_id);
        if (!rid) return texto("receita_id inválido: pegue o id em ver_receitas.", true);
        const { data: rec } = await c.db.from("recipes").select("id,title,items,servings,minutes,kcal").eq("id", rid).eq("household_id", c.casa).maybeSingle();
        if (!rec) return texto("Receita não encontrada: veja em ver_receitas.", true);
        const x = comidaDaReceita(rec as Receita, a.porcoes, a.gramas);
        if ("erro" in x) return texto(x.erro, true);
        pedido = { ...x, ...(a.dia ? { dia: a.dia } : {}) };
      }
      const r = lerAnotarComida(pedido, c.hoje, () => crypto.randomUUID().replace(/-/g, "").slice(0, 5));
      if ("erro" in r) return texto(r.erro, true);
      const { data: gs } = await c.db.from("goals").select("id,title").eq("household_id", c.casa).eq("created_by", c.eu).eq("kind", "diet").eq("status", "active").order("created_at").limit(1);
      const g = gs?.[0];
      if (!g) return texto("A pessoa não tem dieta ativa: monte uma com montar_dieta (Pessoal › Dieta) para anotar o que comeu.", true);
      const { data: e } = await c.db.from("goal_entries").select("id,info").eq("goal_id", g.id).eq("user_id", c.eu).eq("on_day", r.dia).maybeSingle();
      const m = lerRefeicoesFeitas(e?.info), x = lerExtrasDoDia(e?.info);
      let novos: typeof x;
      if (r.acao === "tirar") {
        const sem = tirarExtra(x, r.nome);
        if (!sem) return texto(`"${r.nome}" não está no que a pessoa comeu em ${dm(r.dia)}.`, true);
        novos = sem;
      } else {
        if (x.length >= EXTRAS_DA_DIETA_MAX) return texto(`${dm(r.dia)} já tem ${EXTRAS_DA_DIETA_MAX} coisas fora do plano: tire uma antes.`, true);
        novos = [...x, r.extra];
      }
      const info = infoDoDiaDaDieta(m, novos);
      const { error } = e
        ? info ? await c.db.from("goal_entries").update({ amount: m.length, info }).eq("id", e.id) : await c.db.from("goal_entries").delete().eq("id", e.id)
        : await c.db.from("goal_entries").insert({ goal_id: g.id, household_id: c.casa, user_id: c.eu, on_day: r.dia, amount: m.length, info });
      if (error) return texto("O Homya recusou anotar na dieta.", true);
      const t = somaDosExtras(novos);
      const soma = novos.length ? ` Fora do plano em ${dm(r.dia)}: ${t.kcal} kcal (P ${t.proteina} g · C ${t.carboidrato} g · G ${t.gordura} g).` : "";
      if (r.acao === "tirar") {
        await registrar(c, nome, `Tirou "${r.nome}" da dieta de ${dm(r.dia)}`);
        return texto(`"${r.nome}" saiu de ${dm(r.dia)}.${soma}`);
      }
      await registrar(c, nome, `Comeu ${r.extra.n} (${r.extra.k} kcal)`);
      return texto(`Anotado em "${g.title}" (${dm(r.dia)}): ${linhaDoExtra(r.extra)}.${soma}`);
    }
    case "fazer_junto": {
      // o hábito feito junto (v224): as mesmas funções do app (useDuplas em src/dados/duplas.ts); o banco confere dono, casa e tipo
      const r = lerFazerJunto(a);
      if ("erro" in r) return texto(r.erro, true);
      if (r.acao === "convidar") {
        const { data: g } = await c.db.from("goals").select("id,title,kind,created_by,status").eq("id", r.habito!).eq("household_id", c.casa).maybeSingle();
        if (!g || !ehHabitoDoApp(g as { kind: string })) return texto("Hábito não encontrado: pegue o id em ver_habitos.", true);
        if (g.created_by !== c.eu) return texto("Só quem criou o hábito convida alguém para fazer junto.", true);
        if (g.kind === "cycle") return texto("O ciclo é só da pessoa: não dá para fazer junto.", true);
        const q = await quemDaCasa(c);
        const alvo = q.moradores.find(x => x.user_id !== c.eu && normalizar(x.nome) === normalizar(r.com!)) ??
          q.moradores.find(x => x.user_id !== c.eu && normalizar(x.nome).split(" ")[0] === normalizar(r.com!).split(" ")[0]);
        if (!alvo) return texto(`Ninguém da casa se chama "${r.com}". Quem mora: ${q.moradores.filter(x => x.user_id !== c.eu).map(x => x.nome).join(", ") || "só a pessoa"}.`, true);
        // o limite do Grátis (PLAN_LIMITS 'duplas' = 1): contam as duplas juntas e os convites que a pessoa mandou
        const [{ data: ds }, livre] = await Promise.all([
          c.db.from("habit_duos").select("created_by,partner,status").eq("household_id", c.casa).in("status", ["open", "active"]).limit(50),
          duplasSemLimite(c),
        ]);
        const vivas = (ds ?? []).filter(x => (x.status === "active" && (x.created_by === c.eu || x.partner === c.eu)) || (x.status === "open" && x.created_by === c.eu)).length;
        if (!livre && vivas >= 1) return texto("No Grátis, a pessoa faz 1 hábito junto com alguém da casa. No Homya Plus, quantos quiser. A dupla que ela já tem continua.", true);
        const id = crypto.randomUUID();
        const { error } = await c.db.rpc("dupla_convidar", { p_goal: g.id, p_partner: alvo.user_id, p_id: id });
        if (error) return texto(`O Homya recusou o convite${/limite|semana|aberto|já/i.test(error.message) ? `: ${error.message}` : ""}.`, true);
        await registrar(c, nome, `Chamou ${alvo.nome} para fazer "${g.title}" junto`);
        return texto(`Convite mandado: ${alvo.nome} recebe um aviso para fazer "${g.title}" junto. dupla_id ${id}`);
      }
      const { data: d } = await c.db.from("habit_duos").select("id,created_by,partner,goal_a,goal_b,kind,title,status").eq("id", r.dupla!).eq("household_id", c.casa).maybeSingle();
      if (!d) return texto("Dupla não encontrada: pegue o id em ver_habitos.", true);
      if (r.acao === "aceitar" || r.acao === "recusar") {
        if (d.partner !== c.eu || d.status !== "open") return texto("Não há convite aberto para a pessoa nesta dupla.", true);
        let goal: string | null = null;
        if (r.acao === "aceitar") {
          const { data: meus } = await c.db.from("goals").select("id,title,kind").eq("household_id", c.casa).eq("created_by", c.eu).eq("kind", d.kind).eq("status", "active").limit(20);
          const lista = (meus ?? []).filter(x => ehHabitoDoApp(x as { kind: string }));
          goal = r.habito ? (lista.find(x => x.id === r.habito)?.id ?? null) : lista.length === 1 ? lista[0].id : null;
          if (!goal) {
            return texto(
              lista.length
                ? `Qual hábito da pessoa vai junto? ${lista.map(x => `"${x.title}" (habito_id ${x.id})`).join(", ")}.`
                : `A pessoa ainda não tem um hábito do mesmo tipo de "${d.title}": crie um (criar_habito) e aceite depois.`,
              true,
            );
          }
        }
        const { error } = await c.db.rpc("dupla_responder", { p_id: d.id, p_sim: r.acao === "aceitar", p_goal: goal });
        if (error) return texto("O Homya recusou a resposta ao convite.", true);
        await registrar(c, nome, `${r.acao === "aceitar" ? "Aceitou" : "Recusou"} fazer "${d.title}" junto`);
        return texto(r.acao === "aceitar" ? `Agora "${d.title}" é feito junto: cada um vê se o outro já fez no dia.` : `Convite de "${d.title}" recusado (a outra pessoa não recebe aviso).`);
      }
      if (d.created_by !== c.eu && d.partner !== c.eu) return texto("Essa dupla é de outras pessoas da casa.", true);
      if (r.acao === "sair") {
        if (d.status !== "open" && d.status !== "active") return texto("Essa dupla já tinha acabado.");
        const { error } = await c.db.rpc("dupla_sair", { p_id: d.id });
        if (error) return texto("O Homya recusou sair da dupla.", true);
        await registrar(c, nome, `Saiu da dupla de "${d.title}"`);
        return texto(`A pessoa saiu da dupla de "${d.title}". O hábito dela continua igual.`);
      }
      if (d.status !== "active") return texto("Dar força só vale quando a dupla já está junta.", true);
      const { error } = await c.db.rpc("dupla_forca", { p_id: d.id });
      if (error) return texto("Dar força vale uma vez por dia: hoje já foi.", true);
      await registrar(c, nome, `Deu força em "${d.title}"`);
      return texto(`Força mandada em "${d.title}": a outra pessoa recebe um aviso.`);
    }
    case "pausar_dias": {
      const r = lerPausaDias(a, c.hoje);
      if ("erro" in r) return texto(r.erro, true);
      const { error } = await c.db.rpc("set_away", { p_until: r.ate });
      if (error) return texto("O Homya recusou a pausa.", true);
      await registrar(c, nome, r.ate ? `Pausou até ${dm(r.ate)}` : "Encerrou a pausa");
      return texto(r.ate ? `Pausa até ${dm(r.ate)}: sem cobrança de tarefa e sem perder a sequência.` : "Pausa encerrada: tudo volta ao normal hoje.");
    }
  }
  return texto("Bloco desconhecido.", true);
}
