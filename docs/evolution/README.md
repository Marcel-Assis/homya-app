# docs/evolution: o futuro do Homya (propostas com estado)

> Separado do estado atual (`docs/product`) e das auditorias (`docs/audit` e branches). **Nada aqui está aprovado só por ter sido sugerido.**

| O quê | Onde |
|---|---|
| Oportunidades por módulo (523) | [oportunidades/](oportunidades/) (um YAML por módulo) |
| De onde veio cada uma (2.268 trechos de 40 fontes) | [rastreabilidade/](rastreabilidade/README.md) |
| Fontes lidas, commits e o que ficou de fora | [fontes.md](fontes.md) |
| Revisão de cobertura da curadoria | [revisao-cobertura.md](revisao-cobertura.md) |

## Esquema de uma oportunidade
`id` (EVO-…; as que nasceram de um problema guardam o ID dele, ex.: EVO-IA-001), `titulo`, `modulos`, `temas` (dos 30 do pedido: aprimorar, aprofundar,
novas, simplificar, concorrentes, planilhas, integrações, automações, personalização, navegação, interfaces, design system, acessibilidade, Nielsen,
leis de UX, Gestalt, psicologia, gamificação, ativação, retenção, monetização, planos, preços, conversão, aquisição, importar/exportar, arquitetura,
segurança, experimentos, métricas), `descricao`, `fontes` (todas as fontes que pediram a mesma coisa, sem perder nenhuma), `origem` (quem propôs),
`estado`, `prioridade_sugerida` (a do autor), `esforco`, `relacionadas` (funcionalidades, integrações, problemas), `arquivos`, `aprovacao` (quem aprovou e onde, quando houver), `a_definir`.

## Estados
`em análise` (padrão) · `aguardando validação` · `aprovada` · `planejada` · `em implementação` · `implementada` · `rejeitada` · `adiada` · `substituída`.
Só muda para `aprovada`/`planejada` com uma decisão do Gus citada em `aprovacao`. Hoje: 505 em análise, 15 planejadas, 2 em implementação, 1 rejeitada.
Propostas divergentes ficam todas, cada uma com a sua fonte; a escolha é do Gus.

## Usar
`npm run context -- dieta` mostra, depois das funcionalidades, os blocos 6 a 10: lacunas competitivas, melhorias das auditorias, novas integrações, decisões e roadmap do módulo.
Refazer a importação (quando uma auditoria nova chegar): `python3 scripts/contexto/importacao/auditorias.py` (lê as branches do remoto; não edita as fontes).
