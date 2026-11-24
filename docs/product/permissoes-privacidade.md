# Permissões e privacidade

## Quem pode o quê
- **Casa**: até 6 moradores; cada um é responsável ou dependente (`members`). Dependente não faz o que muda a casa (regras em `src/dados/regras/casa.ts#ehDependente` e nas RPCs).
- **Só quem criou muda** a coisa de outra pessoa; decisão que vale para a casa passa por votação (`casa.votos`).
- **Admin do app** (`app_admins`, `useAdminDoApp`): painel, benefícios, chaves de teste. Separado de `private.enfeites_livres` ("Liberar tudo").
- No banco: RLS em todas as 75 tabelas; escrita sensível (pontos, ranking, papéis, moedas) só por RPC `SECURITY DEFINER` ([banco.md](banco.md#modelo-de-segurança)).

## Pessoal × casa
- O que é pessoal (`private`) não entra em meta, ranking nem no que a casa vê. Em Dinheiro, o bolso decide (`EscolhaBolso`: Casa, Pessoal, criados).
- "Quem vê" nas janelas: A casa | Só eu.

## Dados pessoais
- Sentry: só o id da conta, sem e-mail, IP, cabeçalhos nem console (`src/dados/regras/erros.ts#semDadosPessoais`).
- Medição de uso: só navegação e tipo de ação, nunca o conteúdo.
- Saúde (remédios, ciclo, humor): dado sensível sem consentimento próprio é achado aberto (F-011, IA-0xx em `npm run context -- privacidade`).
- Sair é só deste aparelho (`signOut({ scope: 'local' })`).
- Nesta documentação nenhum dado pessoal foi lido do banco: só metadados ([banco/README.md](banco/README.md)).

Catálogo: módulo `privacidade` ([modulos/privacidade.md](modulos/privacidade.md)) e `perfil.conta` (excluir o cadastro).
