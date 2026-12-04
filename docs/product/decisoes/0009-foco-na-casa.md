# ADR 0009: o Homya volta ao foco da casa, e a IA vira o motor que monta as coisas por frase

- **Estado:** aprovada pelo Gus em 04/12/2026 (thread "Voltar o foco do Homya para a casa", DEC-M-019). Substitui a [ADR 0005](0005-homya-2-hospedeiro.md)
  e a [ADR 0006](0006-assistente-ia-interpreta.md), e a parte visual da [ADR 0008](0008-homya-2-conector.md) (o conector continua).
- **Contexto:** o Homya nasceu para quem mora junto organizar contas, tarefas e compras. Com o uso, cresceu para o lado pessoal e, entre 30/11 e 03/12,
  ganhou a estrutura do Homya 2: o assistente interno da v190, a área `/h2` com tema escuro, o conector MCP `homya-mcp` com OAuth e o chat com a IA paga pelo Homya.
  O casal que testa o app elogiou a parte da casa (aviso quando alguém paga uma conta, atribuir as contas, ver quanto a casa gasta no mês). O Gus também gostou de criar
  tudo por IA pelo conector: tira a preguiça de configurar um treino ou uma conta passo a passo.
- **Decisão:** a casa é o foco das telas. A IA fica como **motor**: os blocos de `homya-mcp` (a IA só lê e muda o Homya por eles, com o RLS da pessoa), usados
  pelo conector (a IA da pessoa) e pelo chat (a IA do Homya, paga por nós e coberta por um plano com cota). Saem: a área escura `/h2` e o tema dela, o assistente da v190
  (telas, regras e a função `assistente`) e o modo de manutenção do #308. O app volta a ter um tema só (Suave v5).
- **Fica:** a fila por conta (#295), a recuperação de senha e conta (#296), o conector, o chat no servidor, `h2_registro` e o livro de custo `private.ai_usage`.
  O lado pessoal fica como está até uma avaliação própria.
- **Consequências:** o pedido por frase precisa de uma tela no app normal (prints antes) e de uma estratégia comercial (custo por pedido, cota, preço).
  As tabelas só do assistente da v190 (`memory_facts`, `assistant_runs`) e as funções dele saem por migração, com o ok do Gus ou do Marcel.
- **Revisar quando:** a estratégia do plano com IA for aprovada, ou se o custo real por pessoa passar da cota.
