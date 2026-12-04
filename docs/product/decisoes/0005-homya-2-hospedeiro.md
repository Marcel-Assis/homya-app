# ADR 0005: o Homya 2.0 mora dentro do app atual, liberado por flag

> **Substituída pela [ADR 0009](0009-foco-na-casa.md) (Gus, 04/12/2026):** o Homya volta ao foco da casa; o assistente da v190 saiu e a IA ficou só como motor de blocos (conector e chat). Mantida só como histórico.

> **Substituída em parte pela [ADR 0008](0008-homya-2-conector.md) (03/12/2026):** continua valendo "dentro do app atual, por flag";
> deixam de valer "sem tema próprio" (a área do Homya 2 tem tema escuro próprio) e "entrada pelo Hoje" (fica em Seu perfil › Homya 2).

- **Estado:** aprovada pelo Gus em 30/11/2026 09:17Z (cartão de decisão na thread "Construir o MVP do Homya 2"; DEC-M-004).
- **Contexto:** a especificação ([§20](../../evolution/homya-2/especificacao.md)) recomendava transformar o Homya Lab no hospedeiro da experiência 2.0,
  pedindo alternativa com evidência se a auditoria mostrasse caminho mais barato. A [auditoria de 30/11](../../evolution/homya-2/auditoria-2026-11-30.md)
  achou o Lab só em branches (cadeia #267–#292, ~1.350 linhas em `src/homya2`), com shell, abas e tema próprios e dados sintéticos locais,
  enquanto Hoje, tarefas, hábitos, rotina 12×36, Planos Pessoais (v183–v188 em produção), compras e dinheiro já existem com dados reais e RLS.
- **Alternativas:** (a) Lab como produto paralelo e ligar cada módulo real nele; (b) a experiência dentro do app atual, liberada por flag por conta;
  (c) pausar.
- **Decisão:** (b). Entrada "Assistente" a partir do Hoje, sem aba nova; mesmo tema Suave v5 e peças de `src/components/ui`; mesmas tabelas,
  regras puras e fila. Do Lab reaproveitam-se o portão deny-by-default (`app_metadata`, nunca `user_metadata`), a fronteira de privacidade da
  telemetria/Sentry e o livro de orçamento de IA. Plugins, composição, IndexedDB/SQLite, codec, shell e tema do Lab ficam arquivados nas branches.
- **Consequências:** sem segundo produto nem segundo conjunto de regras; tabelas novas só para o que não existe (memória, propostas, uso de IA),
  por migração aditiva; desligar a flag é o rollback. Os PRs da cadeia do Lab são fechados como substituídos quando o código reaproveitado entrar.
- **Revisar quando:** se a experiência exigir navegação própria que o app atual não comporte (decisão do Gus), ou na promoção do 2.0 a todos.

## Atualização de 03/12/2026 (DEC-M-017)

O Gus pediu um visual próprio para a área do Homya 2 ("moderno, clean, futurista, simples, premium", só escuro). A área continua
dentro do app (mesmos dados, fila, regras e RLS), mas agora tem tema e menu próprios em `/h2` (`src/app/(abas)/h2/_layout.tsx`,
`src/tema/h2.ts`, `src/components/h2/`). O resto do app segue o tema Suave, e o menu do app some só enquanto a área está aberta.
