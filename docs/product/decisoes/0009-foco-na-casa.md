# ADR 0009: o Homya volta ao foco da casa e o Homya 2 sai do app e do servidor

- **Estado:** aprovada pelo Gus em 04/12/2026 (thread "Voltar o foco do Homya para a casa", DEC-M-019). Substitui as
  [ADR 0005](0005-homya-2-hospedeiro.md), [0006](0006-assistente-ia-interpreta.md) e [0008](0008-homya-2-conector.md).
- **Contexto:** o Homya nasceu para quem mora junto organizar contas, tarefas e compras. Com o uso, o app cresceu para o lado pessoal e,
  entre 30/11 e 03/12, ganhou a estrutura do Homya 2: o assistente interno com IA paga por nós (v190, flag `homya_assistente`), a área `/h2`
  com tema escuro e chat (Haiku/Sonnet), o conector MCP `homya-mcp` com OAuth do Supabase (`homya.app/mcp`), as fichas para os diretórios
  das IAs e o modo de manutenção com login único (#308). Tudo isso ficou atrás de flags, aberto só para a conta do Marcel.
  O casal de amigos que testa o app elogiou a parte da casa: o aviso quando alguém paga uma conta, atribuir as contas a quem paga e ver quanto
  a casa está gastando no mês (a planilha de orçamento doméstico sendo substituída).
- **Alternativas:** (a) manter o Homya 2 congelado no código; (b) tirar o código e manter o banco e as funções no servidor;
  (c) tirar o código, depois as funções e as tabelas do servidor, e desligar o OAuth e os segredos.
- **Decisão:** (c), em etapas. Primeiro o código (um PR, reversível). Depois as funções `homya-mcp` e `assistente` e a migração que apaga
  `h2_registro`, `memory_facts`, `assistant_runs` e `private.ai_usage` (só com o ok do Gus ou do Marcel). Por último, os painéis: OAuth Server,
  clientes OAuth, segredo da Anthropic e variáveis do Cloudflare.
- **Fica:** as correções que vieram junto e servem a todos: a fila por conta (#295) e a recuperação de senha e conta (#296).
  O lado pessoal fica como está até uma avaliação própria; nada dele sai sem o ok do Gus ou do Marcel.
- **Consequências:** o app volta a ter um tema só (Suave v5) e um caminho de login só. O código antigo fica no histórico do git;
  retomar uma IA no futuro começa por uma proposta nova. A pasta [docs/evolution/homya-2](../../evolution/homya-2/execucao.md) fica como histórico.
- **Revisar quando:** o Gus ou o Marcel quiserem retomar uma IA no Homya.
