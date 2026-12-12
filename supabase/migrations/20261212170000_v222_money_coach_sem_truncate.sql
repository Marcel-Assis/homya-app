-- v222: a tabela money_coach (v217) ficou com TRUNCATE, REFERENCES e TRIGGER para authenticated (privilégio padrão do esquema).
-- O RLS não segura TRUNCATE: qualquer pessoa logada poderia esvaziar a tabela. Fica só o que o app usa (select, insert, update, delete),
-- como nas outras tabelas desde a v181 (F-023). O teste supabase/tests/30_r1_isolamento.test.sql confere.
revoke truncate, references, trigger on table public.money_coach from authenticated, anon, public;
