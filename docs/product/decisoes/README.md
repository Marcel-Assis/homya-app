# Registro de decisões

Duas formas, uma para cada tamanho:

1. **[decisoes.yaml](../catalogos/decisoes.yaml)** (78 decisões de produto e de padrão, extraídas do CLAUDE.md e do LEIA-ME da `main` com quem decidiu, quando, a linha de origem, os módulos, o estado e a condição para rever).
   Uma decisão é registro com justificativa, não proibição eterna: o campo `revisar_quando` diz quando vale reabrir.
2. **ADRs** (esta pasta) para decisões de arquitetura e de processo, com contexto, alternativas, decisão, consequências e revisão.

| ADR | Título | Estado |
|---|---|---|
| [0001](0001-indice-gerado.md) | O índice do código é gerado e não é fonte | aceita nesta etapa (revisar com o Gus) |
| [0002](0002-estrutura-da-documentacao.md) | Documentação viva: catálogos YAML + páginas geradas + AGENTS.md canônico | proposta |
| [0003](0003-backend-versionado.md) | Versionar o backend no homya-app com ambiente descartável | aprovada (Gus, 24/11) e executada |
| [0004](0004-monolito-modular.md) | Monólito modular por funcionalidade, sem microsserviços | proposta |
| [0005](0005-homya-2-hospedeiro.md) | Homya 2.0 dentro do app atual, liberado por flag | substituída pela 0009 (Gus, 04/12) |
| [0006](0006-assistente-ia-interpreta.md) | A IA interpreta, o código planeja, o banco aplica | substituída pela 0009 (Gus, 04/12) |
| [0007](0007-e2ee-sem-alegacao.md) | E2EE fora do MVP e sem alegação | proposta |
| [0008](0008-homya-2-conector.md) | O Homya 2 é um conector da IA da pessoa, no app e no banco atuais | aprovada (Gus, 03/12); visual substituído pela 0009 |
| [0009](0009-foco-na-casa.md) | O Homya volta ao foco da casa, e a IA vira o motor que monta as coisas por frase | aprovada (Gus, 04/12) |
| [0010](0010-dois-produtos.md) | O Homya fica só com a casa e os planos pessoais viram um app separado | rumo aprovado (Gus, 22/12); arquitetura proposta |

Modelo de ADR: copie [0001](0001-indice-gerado.md). Número novo = o próximo livre; nunca reescreva uma ADR aceita: crie outra que a substitui.
