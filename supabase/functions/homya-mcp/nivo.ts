// "Entrar com o Homya" para o Nivo (combinado integracao-homya v4, seções 4 e 7; Gus 22/12/2026: levar pelo login com o mesmo e-mail).
// A pessoa entra no Nivo, toca em "Trazer do Homya", entra no Homya e toca em Permitir. A função homya-levar do Nivo troca o código
// pelo token (PKCE) e chama POST /nivo/levar aqui. Devolvemos uma vez o pacote do que é DELA e é PESSOAL: com o id de cada coisa (o Nivo
// não duplica ao levar de novo), sem household_id, sem nada de outra pessoa e sem nada da casa (seção 5).
// Regra de quem entra: só o token do app Nivo (client_id em app_config.flags.nivo_client_id) chega aqui, e esse token não chega a mais
// nada desta função (nem ao conector, nem ao chat). O Supabase ainda não tem permissões próprias no OAuth (só openid, email, profile,
// phone), então a trava é o client_id do token, que o Auth assina.
// Tudo é lido com o token da pessoa: o RLS de sempre vale, e cada casa é lida com o cabeçalho x-casa, como no app.
import type { SupabaseClient } from "npm:@supabase/supabase-js@2";
import { ROTAS_DO_NIVO, type RotaDoNivo } from "./nivo-hoje.ts";

export const FORMATO_NIVO = "homya.levar-para-nivo";
export const VERSAO_NIVO = 1;
const PAGINA = 1000; // o teto de linhas por resposta do PostgREST (supabase/config.toml, max_rows): lê página a página até acabar

/** O client_id do Nivo vem do banco (app_config.flags.nivo_client_id), para trocar sem publicar de novo; sem ele, a porta fica fechada. */
export function clienteDoNivo(flags: unknown): string {
  const v = (flags as Record<string, unknown> | null)?.nivo_client_id;
  return typeof v === "string" && /^[0-9a-f-]{36}$/i.test(v) ? v.toLowerCase() : "";
}

/** O que pode passar: o token do Nivo só abre as portas /nivo/* (o pacote e o Hoje junto, nivo-hoje.ts), e elas só abrem para o
 *  token do Nivo. Caminho /nivo/ que não existe fica fechado. */
export function portaDoNivo(caminho: string, cliente: string, nivo: string): RotaDoNivo | "segue" | "fechada" {
  const doNivo = !!nivo && cliente.toLowerCase() === nivo;
  if (caminho.startsWith("/nivo/")) {
    const rota = (ROTAS_DO_NIVO as Record<string, RotaDoNivo>)[caminho];
    return doNivo && rota ? rota : "fechada";
  }
  return doNivo ? "fechada" : "segue";
}

type Filtro = { col: string; eu?: true; valor?: unknown; fora?: unknown[] };
/* unica: a coluna que identifica a linha (ordena as páginas e tira repetidas ao juntar as casas); sem ela, "id" */
type Parte = { chave: string; tabela: string; campos: string[]; filtros: Filtro[]; porCasa: boolean; unica?: string };

/* A tabela da seção 4 do combinado. Só estes campos saem; household_id nunca. "eu" = a coluna precisa ser a própria pessoa. */
export const PARTES_DO_NIVO: Parte[] = [
  { chave: "habitos", tabela: "goals", porCasa: true,
    campos: ["id", "title", "emoji", "kind", "target", "start_value", "unit", "period", "due", "status", "cfg", "sleep", "created_at", "updated_at"],
    filtros: [{ col: "created_by", eu: true }, { col: "kind", fora: ["save", "debt"] }] },
  { chave: "guardar", tabela: "goals", porCasa: true,
    campos: ["id", "title", "emoji", "target", "due", "status", "created_at", "updated_at"],
    filtros: [{ col: "created_by", eu: true }, { col: "kind", valor: "save" }, { col: "private", valor: true }] },
  { chave: "registros", tabela: "goal_entries", porCasa: true,
    campos: ["id", "goal_id", "on_day", "amount", "note", "info", "created_at", "updated_at"],
    filtros: [{ col: "user_id", eu: true }] },
  { chave: "tarefas", tabela: "tasks", porCasa: true,
    campos: ["id", "title", "due_date", "due_time", "recurrence_days", "repeat_until", "subtasks", "status", "completed_at", "created_at", "updated_at"],
    filtros: [{ col: "created_by", eu: true }, { col: "private", valor: true }] },
  { chave: "tarefas_feitas", tabela: "completions", porCasa: true,
    campos: ["id", "task_id", "title", "completed_at", "on_time", "minutes"],
    filtros: [{ col: "user_id", eu: true }, { col: "private", valor: true }] },
  { chave: "anotacoes", tabela: "notes", porCasa: true,
    campos: ["id", "body", "folder", "pinned", "archived", "items", "remind_at", "due_on", "created_at", "updated_at"],
    filtros: [{ col: "created_by", eu: true }, { col: "private", valor: true }] },
  { chave: "listas", tabela: "shop_others", porCasa: true,
    campos: ["id", "list", "title", "price", "link", "done", "done_at", "repeat_days", "repeat_until", "created_at", "updated_at"],
    filtros: [{ col: "created_by", eu: true }, { col: "private", valor: true }] },
  { chave: "compromissos", tabela: "events", porCasa: true,
    campos: ["id", "title", "kind", "on_day", "at_time", "end_day", "end_time", "place", "alert", "yearly", "created_at", "updated_at"],
    filtros: [{ col: "created_by", eu: true }, { col: "private", valor: true }] },
  { chave: "contas", tabela: "bills", porCasa: true,
    campos: ["id", "title", "amount", "due_day", "recurring", "variable", "installments", "start_month", "category", "month", "active", "currency", "yearly", "created_at", "updated_at"],
    filtros: [{ col: "created_by", eu: true }, { col: "private", valor: true }] },
  { chave: "gastos", tabela: "expenses", porCasa: true,
    campos: ["id", "title", "amount", "category", "day", "bill_id", "parcela", "created_at", "updated_at"],
    filtros: [{ col: "user_id", eu: true }, { col: "private", valor: true }] },
  { chave: "bolsos", tabela: "pockets", porCasa: true,
    campos: ["id", "name", "income", "currency", "plan", "created_at"],
    filtros: [{ col: "user_id", eu: true }] },
  // o RLS da nota da semana olha só a pessoa (não a casa): lida uma vez, senão viria repetida para quem mora em duas casas
  { chave: "notas_da_semana", tabela: "week_checks", porCasa: false, unica: "week",
    campos: ["week", "rating", "tags", "updated_at"],
    filtros: [{ col: "user_id", eu: true }] },
  { chave: "resumos_da_semana", tabela: "semanas_ia", porCasa: false, unica: "semana",
    campos: ["semana", "texto", "criado_em"],
    filtros: [{ col: "user_id", eu: true }] },
];

type Linha = Record<string, unknown>;

/** Segunda trava (além do filtro na consulta): a linha só passa se for da pessoa, pessoal e sem campo de fora da lista. */
export function limparLinhas(p: Parte, linhas: Linha[], eu: string): Linha[] {
  const ok = (l: Linha) => p.filtros.every(f =>
    f.eu ? l[f.col] === eu : f.fora ? !f.fora.includes(l[f.col]) : l[f.col] === f.valor);
  return linhas.filter(ok).map(l => Object.fromEntries(p.campos.filter(c => c in l).map(c => [c, l[c]])));
}

/** Os registros só dos hábitos e objetivos que foram no pacote (registro de hábito de outra pessoa ou da casa não vai). */
export function registrosDosMeus(registros: Linha[], metas: Linha[]): Linha[] {
  const ids = new Set(metas.map(m => m.id));
  return registros.filter(r => ids.has(r.goal_id));
}

export type Pacote = {
  formato: string; versao: number; gerado_em: string;
  itens: Record<string, Linha[]>; contagem: Record<string, number>;
};

/** Monta o pacote: cada casa da pessoa com o cabeçalho x-casa; as linhas de todas as casas juntas, sem dizer de qual casa vieram. */
export async function montarPacote(
  doUsuario: SupabaseClient, naCasa: (casa: string) => SupabaseClient, casas: string[], eu: string, agora = new Date(),
): Promise<Pacote> {
  const itens: Record<string, Linha[]> = {};
  for (const p of PARTES_DO_NIVO) {
    const lidas: Linha[] = [];
    const unica = p.unica ?? "id";
    const ler = async (db: SupabaseClient) => {
      // as colunas dos filtros vêm junto para a segunda trava e saem em limparLinhas
      const cols = [...new Set([...p.campos, ...p.filtros.map(f => f.col)])].join(",");
      for (let de = 0; ; de += PAGINA) {
        let q = db.from(p.tabela).select(cols);
        for (const f of p.filtros) {
          if (f.eu) q = q.eq(f.col, eu);
          else if (f.fora) q = q.not(f.col, "in", `(${f.fora.join(",")})`);
          else q = q.eq(f.col, f.valor as string | boolean);
        }
        const { data, error } = await q.order(unica).range(de, de + PAGINA - 1);
        if (error) throw new Error(`${p.chave}: ${error.message}`);
        const pagina = (data ?? []) as unknown as Linha[];
        lidas.push(...limparLinhas(p, pagina, eu));
        if (pagina.length < PAGINA) break;
      }
    };
    if (p.porCasa) for (const c of casas) await ler(naCasa(c));
    else await ler(doUsuario);
    // segunda garantia contra repetidas (se o RLS de alguma tabela não separar por casa)
    const vistas = new Set<unknown>();
    itens[p.chave] = lidas.filter(l => !vistas.has(l[unica]) && (vistas.add(l[unica]), true));
  }
  itens.registros = registrosDosMeus(itens.registros, [...itens.habitos, ...itens.guardar]);
  const contagem = Object.fromEntries(Object.entries(itens).map(([k, v]) => [k, v.length]));
  return { formato: FORMATO_NIVO, versao: VERSAO_NIVO, gerado_em: agora.toISOString(), itens, contagem };
}
