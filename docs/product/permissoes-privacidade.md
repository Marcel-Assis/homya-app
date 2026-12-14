# Permissões e privacidade

## Quem pode o quê
- **Casa**: até 6 moradores; cada um é responsável ou dependente (`members`). Dependente não faz o que muda a casa (regras em `src/dados/regras/casa.ts#ehDependente` e nas RPCs).
- **Só quem criou muda** a coisa de outra pessoa; decisão que vale para a casa passa por votação (`casa.votos`).
- **Admin do app** (`app_admins`, `useAdminDoApp`): painel, benefícios, chaves de teste. Separado de `private.enfeites_livres` ("Liberar tudo").
- No banco: RLS em todas as 75 tabelas; escrita sensível (pontos, ranking, papéis, moedas) só por RPC `SECURITY DEFINER` ([banco.md](banco.md#modelo-de-segurança)).

## Pessoal × casa
- O que é pessoal (`private`) não entra em meta, ranking nem no que a casa vê. Em Dinheiro, o bolso decide (`EscolhaBolso`: Casa, Pessoal, criados).
- "Quem vê" nas janelas: A casa | Só eu.
- Sempre "Só eu" (R1): dieta (guarda peso, altura, idade e sexo), ciclo, parar de e jejum (o humor saiu do app, DEC-M-200). Começam "Só eu" e a pessoa pode
  mostrar: peso e medidas e sono (`SO_EU_SEMPRE`/`SO_EU_PADRAO` em `src/dados/regras/habitos/form.ts`). Remédio começa "Só eu".
- Anotação "Só eu" vira tarefa "Só eu", morando só ou não (`tarefaDaNota`).
- Ranking entre casas: a casa no ranking mostra nome, foto, título, liga e pontos, e o apelido, a foto e os pontos de quem mora nela,
  menos dependentes e quem se tirou do ranking (`user_state.rank_public`, v181). O app novo ainda não tem o botão para se tirar.

## Dados pessoais
- Sentry: só o id da conta, sem e-mail, IP, cabeçalhos nem console (`src/dados/regras/erros.ts#semDadosPessoais`).
- Medição de uso: só navegação e tipo de ação, nunca o conteúdo.
- Saúde (remédios, ciclo; o humor antigo fica só no banco, DEC-M-200): dado sensível sem consentimento próprio é achado aberto (F-011, IA-0xx em `npm run context -- privacidade`).
- Sair é só deste aparelho (`signOut({ scope: 'local' })`), e apaga deste aparelho a cópia das casas de quem saiu. A cópia é por
  pessoa e casa (`src/dados/copiaLocal.ts`): quem entra depois no mesmo aparelho, mesmo na mesma casa, nunca vê o "Só eu" de outro.
- Revogação: quem sai da casa perde na hora tabelas, fotos (Storage) e RPCs dela; o link assinado de uma foto já aberto vale até 24 h.
- Testes do isolamento (pessoas de mentira, banco local): `supabase/tests/10_rls_casas` e `30_r1_isolamento` (R1, 24/11).
- Nesta documentação nenhum dado pessoal foi lido do banco: só metadados ([banco/README.md](banco/README.md)).

Catálogo: módulo `privacidade` ([modulos/privacidade.md](modulos/privacidade.md)) e `perfil.conta` (excluir o cadastro).
