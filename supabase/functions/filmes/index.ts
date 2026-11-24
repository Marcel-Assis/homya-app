// Homya — busca de filmes (Casa › Filmes). Repassa a busca ao TMDB com a chave guardada no servidor (segredo TMDB_TOKEN,
// o "API Read Access Token" da conta do TMDB) e devolve só o que a tela usa, em português.
// Corpo: { q: "duna" } → { results: [{ tmdb_id, title, year, poster, genres }] }
//        { id: 693134 } → { movie: { tmdb_id, title, year, poster, genres, overview, runtime } }
// Só quem está logado usa (o login vai no cabeçalho, como nas outras funções).
import { createClient } from "npm:@supabase/supabase-js@2";

const URL_ = Deno.env.get("SUPABASE_URL")!, ANON = Deno.env.get("SUPABASE_ANON_KEY")!, TMDB = Deno.env.get("TMDB_TOKEN") ?? "";
const CORS = { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "authorization, content-type, apikey, x-client-info", "Access-Control-Allow-Methods": "POST, OPTIONS" };
const json = (b: unknown, status = 200) => new Response(JSON.stringify(b), { status, headers: { "Content-Type": "application/json", ...CORS } });

let genres: Record<number, string> | null = null; // nomes dos gêneros em português (mudam quase nunca: guardados enquanto a função está de pé)
async function tmdb(path: string, params: Record<string, string> = {}) {
  const u = new URL("https://api.themoviedb.org/3" + path);
  const short = TMDB.length < 60; // aceita também a "Chave da API" curta (v3), que vai no endereço em vez do cabeçalho
  Object.entries({ language: "pt-BR", ...params, ...(short ? { api_key: TMDB } : {}) }).forEach(([k, v]) => u.searchParams.set(k, v));
  const r = await fetch(u, { headers: { ...(short ? {} : { Authorization: `Bearer ${TMDB}` }), Accept: "application/json" } });
  if (!r.ok) throw new Error("TMDB " + r.status);
  return await r.json();
}
async function genreNames() {
  if (!genres) { const g = await tmdb("/genre/movie/list"); genres = Object.fromEntries((g.genres ?? []).map((x: any) => [x.id, String(x.name)])); }
  return genres!;
}
const year = (d?: string) => d && /^\d{4}/.test(d) ? Number(d.slice(0, 4)) : null;
const poster = (p?: string | null) => p && /^\/[A-Za-z0-9_.-]{1,80}$/.test(p) ? p : null;

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: CORS });
  if (req.method !== "POST") return json({ error: "método inválido" }, 405);
  try {
    const sb = createClient(URL_, ANON, { global: { headers: { Authorization: req.headers.get("Authorization") ?? "" } }, auth: { persistSession: false } });
    const { data: u } = await sb.auth.getUser();
    if (!u?.user) return json({ error: "não autenticado" }, 401);
    if (!TMDB) return json({ error: "busca de filmes ainda não configurada" }, 503);
    const body = await req.json().catch(() => ({}));
    const g = await genreNames();
    if (body.id != null) {
      const id = Number(body.id); if (!Number.isInteger(id) || id <= 0) return json({ error: "filme inválido" }, 400);
      const m = await tmdb(`/movie/${id}`);
      return json({ movie: { tmdb_id: m.id, title: String(m.title ?? "").slice(0, 120), year: year(m.release_date), poster: poster(m.poster_path),
        genres: (m.genres ?? []).map((x: any) => String(x.name)).slice(0, 6), overview: m.overview ? String(m.overview).slice(0, 700) : null, runtime: m.runtime || null } });
    }
    const q = String(body.q ?? "").trim().slice(0, 80);
    if (q.length < 2) return json({ results: [] });
    const r = await tmdb("/search/movie", { query: q, include_adult: "false", region: "BR" });
    const results = (r.results ?? []).slice(0, 8).map((m: any) => ({ tmdb_id: m.id, title: String(m.title ?? "").slice(0, 120), year: year(m.release_date),
      poster: poster(m.poster_path), genres: (m.genre_ids ?? []).map((i: number) => g[i]).filter(Boolean).slice(0, 6) }));
    return json({ results });
  } catch (e: any) {
    console.error(e);
    return json({ error: "a busca de filmes não respondeu" }, 502);
  }
});
