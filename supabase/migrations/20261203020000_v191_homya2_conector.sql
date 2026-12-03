-- v191 — Homya 2: a área fechada e o conector para a IA da pessoa (ChatGPT, Claude, Gemini...). Só ADITIVA.
-- Tudo o que é novo do Homya 2 leva o prefixo h2_ (o "cantinho" do Homya 2 no mesmo banco, decisão do Gus em 03/12/2026):
-- os dados de hoje (tarefas, compromissos, compras, contas) são os mesmos e não mudam; não há migração de dados no fim.
-- Flag: app_metadata.homya_2 (só o admin muda; a pessoa não consegue). Sem a flag, nada daqui grava (deny by default).
-- Rollback: desligar a flag basta para o app e para o conector; para remover, drop table public.h2_registro e as funções abaixo.

create or replace function private.h2_liberado()
returns boolean language sql stable security invoker set search_path = '' as $$
  select coalesce((auth.jwt() -> 'app_metadata' ->> 'homya_2')::boolean, false)
$$;
revoke all on function private.h2_liberado() from public, anon;
grant execute on function private.h2_liberado() to authenticated;

-- O que a IA conectada fez em nome da pessoa (transparência e Desfazer): sem o texto da conversa, só o bloco usado e um resumo curto.
-- cliente = client_id do OAuth (o nome do app vem da lista de acessos do próprio Supabase Auth, na tela).
create table public.h2_registro (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  cliente text not null check (char_length(cliente) between 1 and 80),
  bloco text not null check (bloco ~ '^[a-z_]{2,40}$'),
  resumo text not null check (char_length(btrim(resumo)) between 1 and 200),
  alvo text check (alvo in ('tasks','events','shopping_items','notes')),
  alvo_id uuid,
  created_at timestamptz not null default now()
);
create index h2_registro_owner_idx on public.h2_registro(owner_id, created_at desc);
alter table public.h2_registro enable row level security;
revoke all on public.h2_registro from public, anon, authenticated;
grant select, insert, delete on public.h2_registro to authenticated;
-- ler e apagar o próprio registro vale mesmo sem a flag (direito do titular); gravar, só com a flag e só em nome próprio
create policy h2_registro_ler on public.h2_registro for select to authenticated
  using ((select auth.uid()) = owner_id);
create policy h2_registro_gravar on public.h2_registro for insert to authenticated
  with check ((select auth.uid()) = owner_id and (select private.h2_liberado()));
create policy h2_registro_apagar on public.h2_registro for delete to authenticated
  using ((select auth.uid()) = owner_id);

-- Guarda as 200 mais recentes de cada pessoa e descarta a mais antiga (regra do Gus de 16/11: não subir limite, descartar o mais antigo).
create or replace function private.h2_registro_aparar()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  delete from public.h2_registro r
   where r.owner_id = new.owner_id
     and r.id in (select x.id from public.h2_registro x where x.owner_id = new.owner_id
                   order by x.created_at desc, x.id desc offset 200);
  return null;
end $$;
revoke all on function private.h2_registro_aparar() from public, anon, authenticated;
create trigger h2_registro_aparar after insert on public.h2_registro
  for each row execute function private.h2_registro_aparar();
