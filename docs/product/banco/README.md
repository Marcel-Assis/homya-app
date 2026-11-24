# Como os metadados do banco foram lidos

`esquema-producao.json` foi gerado em 24/11/2026 (~17:40 UTC) por leitura **só de metadados** do projeto Supabase de produção
(`homya-app`), pelas tabelas de catálogo do Postgres. Nenhuma linha de dados de usuário, nenhum segredo e nenhuma alteração.
O ref do projeto e as chaves não entram aqui (o ref público já está no `.env` local de quem desenvolve; a `service_role` nunca entra no repositório).

Para refazer (no SQL Editor do Supabase ou por uma ferramenta só de leitura), rode as consultas abaixo e junte os resultados no
mesmo formato (um objeto por assunto). Elas não leem tabelas de dados: só `pg_catalog`, `information_schema` e `cron.job`.

```sql
-- funções (public e private): nome, argumentos e se é SECURITY DEFINER
select n.nspname || '.' || p.proname as nome, pg_get_function_identity_arguments(p.oid) as args, p.prosecdef as security_definer
from pg_proc p join pg_namespace n on n.oid = p.pronamespace
where n.nspname in ('public', 'private') order by 1;

-- políticas de linha (RLS) por tabela
select tablename, policyname || ' (' || cmd || ')' as politica from pg_policies where schemaname = 'public' order by 1, 2;

-- tabelas com RLS ligado
select c.relname, c.relrowsecurity from pg_class c join pg_namespace n on n.oid = c.relnamespace
where n.nspname = 'public' and c.relkind = 'r' order by 1;

-- gatilhos (sem os internos)
select event_object_table as tabela, trigger_name from information_schema.triggers
where trigger_schema = 'public' group by 1, 2 order by 1, 2;

-- chaves estrangeiras e restrições CHECK
select conrelid::regclass as tabela, conname, contype, confrelid::regclass as aponta_para
from pg_constraint where connamespace = 'public'::regnamespace and contype in ('f', 'c') order by 1, 2;

-- índices (só a contagem entra no JSON)
select count(*) from pg_indexes where schemaname = 'public';

-- agendamentos (pg_cron): nome e horário, sem o comando
select jobname, schedule from cron.job order by 1;
```

As Edge Functions e as migrações aplicadas foram lidas pela API do Supabase (lista de funções com versão e `verify_jwt`;
lista de migrações registradas). Os resultados estão em [../banco.md](../banco.md).
