// Homya — a semana com a IA (DEC-M-054, v203). O cron de domingo 19h (Brasília) chama com o segredo dos agendamentos
// (x-casa-secret, o mesmo do push e do backup). Para cada pessoa que deu o ok: o resumo da semana em números vai para o Haiku,
// e o texto volta para public.semanas_ia (só a pessoa lê). Não gasta os pedidos do plano; tem um teto do mês próprio.
import { createClient } from "npm:@supabase/supabase-js@2";
import Anthropic from "npm:@anthropic-ai/sdk";
import { custoMicro, detalheDosHabitos, lerSemana, MAX_SAIDA, MODELO, paraOPlano, pedidoDaSemana, segundaDaSemana, semHumor, SISTEMA, SO_PLUS_PADRAO, TETO_PADRAO_MICRO, type Meta, type Registro, type Resumo } from "./regras.ts";

const json = (b: unknown, status = 200) => new Response(JSON.stringify(b), { status, headers: { "Content-Type": "application/json" } });
function igual(a: string, b: string) {
  if (a.length !== b.length) return false;
  let d = 0;
  for (let i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return d === 0;
}

Deno.serve(async (req) => {
  if (req.method !== "POST") return json({ error: "método" }, 405);
  const sb = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, { auth: { persistSession: false } });
  const { data: cfg } = await sb.rpc("push_config");
  if (!cfg?.hook_secret || !igual(req.headers.get("x-casa-secret") ?? "", cfg.hook_secret)) return json({ error: "proibido" }, 403);
  const chave = Deno.env.get("HOMYA_CHAT_ANTHROPIC_KEY") ?? "";
  if (!chave) return json({ error: "sem chave da IA" }, 503);

  const semana = segundaDaSemana();
  const teto = Number(Deno.env.get("HOMYA_SEMANA_TETO_MICRO") ?? TETO_PADRAO_MICRO);
  const soPlus = (Deno.env.get("HOMYA_SEMANA_SO_PLUS") ?? (SO_PLUS_PADRAO ? "1" : "0")) === "1";
  // o que o mês já gastou (v204): o teto vale para o mês inteiro, não só para esta rodada
  const { data: jaGasto, error: e1 } = await sb.rpc("semana_ia_gasto_mes");
  if (e1) return json({ error: "gasto" }, 500);
  let gasto = Number(jaGasto ?? 0);
  if (gasto >= teto) return json({ ok: true, semana, feitas: 0, falhas: 0, gasto_micro: gasto, parou: "teto" });
  const { data: alvos, error } = await sb.rpc("semana_ia_alvos", { p_de: semana, p_teto_micro: teto, p_limite: 300, p_so_plus: soPlus });
  if (error) return json({ error: "alvos" }, 500);
  const ia = new Anthropic({ apiKey: chave, timeout: 30_000, maxRetries: 1 });
  let feitas = 0, falhas = 0;
  // de 5 em 5, para não estourar o tempo da função nem o limite da API
  const lista = (alvos ?? []) as { user_id: string; plus: boolean; objetivos: string[]; resumo: Resumo }[];
  for (let i = 0; i < lista.length; i += 5) {
    await Promise.all(lista.slice(i, i + 5).map(async a => {
      try {
        /* o detalhe de cada hábito, só no Plus (DEC-M-063): os hábitos ativos da pessoa e os registros das últimas 5 semanas */
        let habitos: ReturnType<typeof detalheDosHabitos> = [];
        if (a.plus) {
          const { data: metas } = await sb.from("goals").select("id,title,kind,target,unit,period").eq("created_by", a.user_id).eq("status", "active");
          const ids = ((metas ?? []) as Meta[]).map(m => m.id);
          const { data: regs } = ids.length
            ? await sb.from("goal_entries").select("goal_id,on_day,amount").in("goal_id", ids).eq("user_id", a.user_id).gte("on_day", new Date(Date.parse(semana) - 28 * 864e5).toISOString().slice(0, 10))
            : { data: [] };
          habitos = detalheDosHabitos((metas ?? []) as Meta[], ((regs ?? []) as Registro[]).map(r => ({ ...r, amount: Number(r.amount) })), semana);
        }
        /* o humor saiu do app (DEC-M-200): o resumo do banco ainda traz os hábitos de humor pelo nome */
        const { data: humores } = await sb.from("goals").select("title").eq("created_by", a.user_id).eq("kind", "mood");
        const resumo = semHumor(a.resumo, ((humores ?? []) as { title: string }[]).map(h => h.title));
        const r = await ia.messages.create({
          model: MODELO, max_tokens: MAX_SAIDA, output_config: { effort: "low" }, system: SISTEMA,
          messages: [{ role: "user", content: pedidoDaSemana(resumo, a.objetivos ?? [], habitos) }],
        } as Anthropic.MessageCreateParamsNonStreaming);
        const custo = custoMicro(r.usage.input_tokens, r.usage.output_tokens);
        gasto += custo;
        const s = lerSemana(r.content.map(b => (b.type === "text" ? b.text : "")).join(""));
        if (!s) {
          // a resposta veio sem o formato, mas foi cobrada: grava sem texto (o app ignora) para o custo contar no teto do mês
          falhas++;
          await sb.rpc("semana_ia_gravar", { p_user: a.user_id, p_semana: semana, p_texto: null, p_completo: false, p_custo: custo });
          return;
        }
        await sb.rpc("semana_ia_gravar", { p_user: a.user_id, p_semana: semana, p_texto: paraOPlano(s, a.plus), p_completo: a.plus, p_custo: custo });
        feitas++;
      } catch (e) {
        falhas++;
        console.error("semana-ia: falha", e instanceof Anthropic.APIError ? `${e.status} ${e.message.slice(0, 120)}` : "rede");
      }
    }));
    if (gasto >= teto) break;
  }
  return json({ ok: true, semana, feitas, falhas, gasto_micro: gasto });
});
