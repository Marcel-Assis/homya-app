// Homya — a semana com a IA (DEC-M-054, v203). O cron de domingo 19h (Brasília) chama com o segredo dos agendamentos
// (x-casa-secret, o mesmo do push e do backup). Para cada pessoa que deu o ok: o resumo da semana em números vai para o Haiku,
// e o texto volta para public.semanas_ia (só a pessoa lê). Não gasta os pedidos do plano; tem um teto do mês próprio.
import { createClient } from "npm:@supabase/supabase-js@2";
import Anthropic from "npm:@anthropic-ai/sdk";
import { custoMicro, lerSemana, MAX_SAIDA, MODELO, paraOPlano, pedidoDaSemana, segundaDaSemana, SISTEMA, TETO_PADRAO_MICRO, type Resumo } from "./regras.ts";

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
  const { data: alvos, error } = await sb.rpc("semana_ia_alvos", { p_de: semana, p_teto_micro: teto, p_limite: 300 });
  if (error) return json({ error: "alvos" }, 500);
  const ia = new Anthropic({ apiKey: chave, timeout: 30_000, maxRetries: 1 });
  let feitas = 0, falhas = 0, gasto = 0;
  // de 5 em 5, para não estourar o tempo da função nem o limite da API
  const lista = (alvos ?? []) as { user_id: string; plus: boolean; objetivos: string[]; resumo: Resumo }[];
  for (let i = 0; i < lista.length; i += 5) {
    await Promise.all(lista.slice(i, i + 5).map(async a => {
      try {
        const r = await ia.messages.create({
          model: MODELO, max_tokens: MAX_SAIDA, output_config: { effort: "low" }, system: SISTEMA,
          messages: [{ role: "user", content: pedidoDaSemana(a.resumo, a.objetivos ?? []) }],
        } as Anthropic.MessageCreateParamsNonStreaming);
        const custo = custoMicro(r.usage.input_tokens, r.usage.output_tokens);
        gasto += custo;
        const s = lerSemana(r.content.map(b => (b.type === "text" ? b.text : "")).join(""));
        if (!s) { falhas++; return; }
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
