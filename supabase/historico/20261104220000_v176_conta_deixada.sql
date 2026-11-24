-- v176: deixar a conta no mês dela sem pagar (Gus, 04/11). Só no banco do app novo (homya-app).
-- A conta atrasada agora acompanha a pessoa em todo mês até ser paga. "Deixar em outubro" marca o lançamento do mês
-- (bill_payments, com paid = false) como deixado: a conta fica no mês dela como não paga e para de aparecer como atrasada.
-- Uma coluna nova, com padrão false: nada muda nos lançamentos que já existem. RLS e gatilhos da tabela continuam valendo.
alter table public.bill_payments add column if not exists left_unpaid boolean not null default false;
comment on column public.bill_payments.left_unpaid is 'A pessoa deixou este mês sem pagar: não segue como atrasada (v176)';
