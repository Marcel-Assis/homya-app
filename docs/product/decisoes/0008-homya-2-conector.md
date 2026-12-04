# ADR 0008: o Homya 2 é um conector da IA da pessoa, no app e no banco atuais

> **Substituída pela [ADR 0009](0009-foco-na-casa.md) (Gus, 04/12/2026):** o Homya volta ao foco da casa e o Homya 2 sai do app e do servidor. Mantida só como histórico.

- **Estado:** aprovada pelo Gus em 03/12/2026 (threads "Reabrir o homya.app e criar área do Homya 2" e "Reavaliar a documentação do Homya";
  DEC-M-015 e DEC-M-017). Substitui em parte a [ADR 0005](0005-homya-2-hospedeiro.md) (tema e entrada) e a [ADR 0006](0006-assistente-ia-interpreta.md)
  e a DEC-M-003 (quem paga e chama a IA) para o Homya 2. Implementada no PR #329 (lote C1, [execucao.md](../../evolution/homya-2/execucao.md)).
- **Contexto:** entre 30/11 e 03/12 houve três rumos: (1) assistente interno com a IA da Anthropic paga pelo Homya, teto de US$ 15/mês
  (ADR 0005/0006, v190, flag `homya_assistente`); (2) na branch do PR #328, um produto novo em outro projeto Supabase (`homya-2`), com Gemini
  e depois "a IA que a pessoa escolher", e o homya.app em manutenção; (3) em 03/12 o Gus reabriu o homya.app e escolheu um caminho só.
- **Alternativas:** (a) manter o assistente interno pago por nós; (b) banco e app separados (#328); (c) o Homya vira um **conector MCP**
  que a IA da própria pessoa usa, dentro do app e do banco atuais, por flag.
- **Decisão:** (c).
  - A IA da pessoa (Claude, ChatGPT, Gemini ou outra com suporte a conector MCP) conduz a conversa e a estratégia; o Homya oferece **blocos prontos**
    (como os do Scratch) que leem e gravam pelas regras de sempre. A IA nunca recebe SQL nem acesso direto ao banco.
  - Edge Function `homya-mcp` (MCP Streamable HTTP, sem estado); login pelo **OAuth 2.1 do Supabase Auth** (registro dinâmico, PKCE,
    consentimento em `homya.app/oauth/consent`). O token é o da pessoa, então o RLS de sempre vale.
  - **Banco único** (`homya-app`, `btxhdniugpyfmhtspiqj`): tabelas novas com prefixo `h2_`, migrações aditivas com o ok do Gus; os dados
    de hoje são os mesmos e não há migração de usuários no fim.
  - **Acesso** por `app_metadata.homya_2` (deny by default, verificado no servidor); hoje só a conta do Marcel.
  - **Visual:** a área do Homya 2 (Seu perfil › Homya 2 e as telas dela) pode ter tema próprio, **só escuro**, premium e futurista, com
    tokens próprios em `src/tema/` e o mesmo contraste AA conferido em `__tests__/tokens.test.ts`. Fora dessa área, o tema Suave v5 continua.
    Layout novo continua com prints antes e ok do Gus ou do Marcel.
  - Custo de IA: da pessoa, no plano dela. O Homya não guarda chave de fornecedor de IA para o conector.
- **Consequências:** o assistente interno da v190 (telas `/hoje/assistente` e `/hoje/memoria`, função `assistente`) fica congelado atrás
  da própria flag, sem evolução até nova decisão; o banco `homya-2`, a branch `homya-2/preparacao-organizacao` e o PR #328 ficam congelados
  (consulta, não direção). Risco aceito: o token OAuth vale como o da sessão (o Supabase ainda não tem escopos próprios); mitigação: só contas
  com a flag, registro em `h2_registro`, desconectar na hora.
- **Revisar quando:** ao abrir o conector para mais contas; se o Supabase ganhar escopos OAuth; se o OAuth do Supabase deixar de servir
  aos conectores das IAs; ou ao decidir o destino do assistente interno da v190.
