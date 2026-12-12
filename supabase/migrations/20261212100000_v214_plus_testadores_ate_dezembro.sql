-- v214 (Gus, 12/12/2026): os testadores ficam com o Plus só durante o teste da Play, até 31/12/2026 (fim do dia, horário de Brasília).
-- Antes: as contas de 10/12 ganharam Plus Casa até 31/03/2027 (43 linhas de user_plans com source admin, sem vitalício).
-- Só muda a data de fim dessas linhas. As vitalícias (conta de revisão e quem o admin marcou para sempre) ficam como estão.
-- O source continua admin: o webhook da loja volta a valer quando o plano do admin vencer (thread dos P0).
begin;

update public.user_plans
   set until = timestamptz '2027-01-01 00:00:00-03',
       note = coalesce(nullif(note, '') || ' · ', '') || 'teste da Play até 31/12/2026',
       updated_at = now()
 where source = 'admin'
   and tier = 'plus'
   and lifetime = false
   and until >= timestamptz '2027-03-01';

insert into supabase_migrations.schema_migrations (version, name)
values ('20261212100000', 'v214_plus_testadores_ate_dezembro')
on conflict (version) do nothing;

commit;
