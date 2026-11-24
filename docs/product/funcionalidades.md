# Funcionalidades

O catálogo é YAML, um arquivo por área, em [catalogos/funcionalidades/](catalogos/funcionalidades/): **154 funcionalidades** com ID permanente
(`compras.lista.anotar`), nome, apelidos (palavras do dia a dia e nomes antigos), descrição, onde fica na tela, arquivos e símbolos
(`arquivo#Simbolo` ou `arquivo#Hook.membro`), regras, plano, plataforma, integrações, problemas, estado e validação.

- Ler uma: `npm run context -- compras.finalizar` (ou pelo nome: `npm run context -- "finalizar compra"`).
- Por módulo, com descrição e código: [modulos/](modulos/) (gerado por `npm run docs:gerar`).
- Telas e janelas ligadas a cada uma: [inventario.md](inventario.md); o que não está ligado tem justificativa em [COVERAGE.json](../controle/COVERAGE.json).

## Esquema
| Campo | Obrigatório | Significado |
|---|---|---|
| `id` | sim | permanente; `modulo.sub.acao`. Nunca muda ao mover ou renomear código; nome antigo vai em `aliases` |
| `modulo` | sim (herdado do topo do arquivo) | ID de [modulos.yaml](catalogos/modulos.yaml) |
| `nome`, `aliases`, `descricao`, `onde` | nome sim | como a pessoa chama e onde acha |
| `simbolos`, `arquivos` | um dos dois | código de verdade; o `docs:check` confere que existem |
| `regras` | não | regras de negócio: `{ regra, evidencia }` (evidência = `arquivo#Símbolo` que o índice conhece, teste ou decisão) quando lida no código; texto solto quando veio de outra fonte, dizendo qual |
| `regras_estado` | sim | `lido-no-codigo` (toda regra com evidência), `parcial`, `nao-verificado` (ninguém leu o código), `nos-filhos` (agrupador); o docs:check confere a coerência. Critérios e números: [cobertura-semantica.md](../controle/cobertura-semantica.md) |
| `plano`, `plataforma` | não | Grátis/Plus; ios/android/web quando não vale em todas |
| `integracoes`, `problemas` | não | IDs de [integracoes.yaml](catalogos/integracoes.yaml) e [problemas.yaml](catalogos/problemas.yaml) |
| `estado` | sim | `implementada`, `parcial`, `planejada`, `removida` (só o que existe no código é `implementada`) |
| `validacao` | não | o que foi verificado e como (teste, auditoria, aparelho); separado do estado |
| `verificado_em` | herdado | SHA da `main` em que o item foi conferido |
