-- v211: a lista de admins (app_admins) fica só de leitura para o app (auditoria do painel, Gus 10/12/2026).
-- Hoje o RLS já barra quem tenta se pôr na lista (só há a regra de ler a própria linha); isto tira também a
-- permissão de gravar, como reforço: incluir ou tirar admin passa a ser só pelo SQL Editor (postgres).
revoke insert, update, delete, truncate on table public.app_admins from anon, authenticated;
revoke all on table public.app_admins from anon;
