-- v234: a receita completa (Gus 14/12/2026, thread "Igualar o MCP do Homya ao app", DEC-M-203).
-- Uma coluna só, recipes.info (jsonb), com o que a receita tem além do nome, do que vai e do passo a passo de sempre:
--   cat (categorias), dif (1 fácil, 2 média, 3 difícil), prep e coz (minutos de preparo e de fogo), uten (utensílios), dicas, erros
--   (erros comuns), notas, links (https), foto (link https, sem enviar arquivo), molho (true: a receita é um molho ou base que outras
--   usam), mac (proteína, carboidrato e gordura da porção, escritos pela pessoa), fav (quem da casa marcou como favorita),
--   ing e pas (cada ingrediente e cada passo com um id fixo e os detalhes: nota, opcional, a receita do molho; tempo, temperatura,
--   fogo, utensílio, técnica, ponto e dica do passo).
-- items (text[]) e steps (text) continuam sendo o que vai e o passo a passo: o app e o conector casam cada linha com o seu id pelo
-- texto (a linha mudada no app ganha id novo; as outras guardam o id e os detalhes). Sem tabela nova, então as regras de sempre da
-- receita valem (RLS da casa e do "só eu", a permissão de Compras do dependente, a cota de gravações, o contador da casa).
-- Desfazer: alter table public.recipes drop column info;
begin;

alter table public.recipes add column if not exists info jsonb not null default '{}'::jsonb;
alter table public.recipes drop constraint if exists recipes_info_ok;
alter table public.recipes add constraint recipes_info_ok check (
  jsonb_typeof(info) = 'object'
  and octet_length(info::text) <= 20000
  and (not info ? 'cat' or (jsonb_typeof(info->'cat') = 'array' and jsonb_array_length(info->'cat') <= 8))
  and (not info ? 'ing' or (jsonb_typeof(info->'ing') = 'array' and jsonb_array_length(info->'ing') <= 40))
  and (not info ? 'pas' or (jsonb_typeof(info->'pas') = 'array' and jsonb_array_length(info->'pas') <= 30))
  and (not info ? 'links' or (jsonb_typeof(info->'links') = 'array' and jsonb_array_length(info->'links') <= 5))
  and (not info ? 'fav' or (jsonb_typeof(info->'fav') = 'array' and jsonb_array_length(info->'fav') <= 50))
  and (not info ? 'foto' or (jsonb_typeof(info->'foto') = 'string' and (info->>'foto') ~ '^https://' and char_length(info->>'foto') <= 500))
);
-- achar pela categoria ("massa", "sem glúten") e os molhos sem ler todas
create index if not exists recipes_info_cat on public.recipes using gin ((info->'cat'));

-- (a linha em supabase_migrations.schema_migrations vai só na cópia para colar no SQL Editor: aqui o CLI do Supabase grava sozinho)

commit;
