-- v194: as cores do anel de luz que a pessoa escolhe desde o começo (Gus 04/12/2026, prints v42 aprovados às 21:28Z).
-- members.border passa a aceitar 201 a 213: 201 a 210 são as dez cores livres; 211 a 213, Cobre, Prata e Ouro, que o app só
-- deixa escolher no nível certo (como fazia com as bordas 1 a 10). Os valores antigos seguem válidos e o app os mostra pelo nível.
-- Só amplia a regra: nenhuma linha muda.
alter table public.members drop constraint if exists members_border_check;
alter table public.members add constraint members_border_check CHECK (
  (border IS NULL)
  OR ((border >= 1) AND (border <= 10))
  OR ((border = 11) AND (steps_stage >= 2))
  OR ((border = 12) AND (steps_stage >= 4))
  OR ((border >= 13) AND (border <= 16))
  OR ((border >= 101) AND (border <= 147))
  OR ((border >= 201) AND (border <= 213))
);
