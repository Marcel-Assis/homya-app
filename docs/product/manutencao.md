# Manutenção da documentação

## Regra
**Toda mudança funcional atualiza a documentação no mesmo PR.** O estrutural é gerado; o semântico é de quem implementa.

| O quê | Quem atualiza | Como |
|---|---|---|
| índice do código (`docs/index/`) | gerado | `npm run index` (opcional: as ferramentas montam na hora; ver [ADR 0001](decisoes/0001-indice-gerado.md)) |
| páginas dos módulos, mapa, inventário, COVERAGE | gerado | `npm run docs:gerar` (preserva o bloco `<!-- manual -->`) |
| funcionalidade nova ou mudada | quem implementa | entrada no `catalogos/funcionalidades/<área>.yaml` com `simbolos` reais |
| integração nova | quem implementa | `catalogos/integracoes.yaml` |
| personalização nova | quem implementa | `catalogos/personalizacoes.yaml` |
| decisão do Gus | quem recebeu | `catalogos/decisoes.yaml` (ID `DEC-M-nnn`) ou ADR; o CLAUDE.md não guarda mais decisões de módulo |
| problema achado ou corrigido | quem achou ou corrigiu | `estado_na_main` em `catalogos/problemas.yaml` |
| proposta | quem propõe | `docs/evolution/oportunidades/<módulo>.yaml`, estado `em análise`, ID `EVO-M-nnn` |
| problema novo (fora das auditorias) | quem achou | `catalogos/problemas.yaml`, ID `PRB-nnn` |
| banco | quem migra (com ok do Gus) | [banco.md](banco.md), tipos (`banco.tipos.ts`), `PARTES`/`RPC_TABELAS` |

Antes de enviar: `npm run docs:gerar && npm run docs:check`. O CI roda `docs:check --sem-avisos` (erros quebram; avisos não).

## IDs estáveis
- O ID da funcionalidade **nunca muda** ao mover, renomear ou reescrever o código: muda só `simbolos`/`arquivos`.
- Renomeou para a pessoa? O nome antigo vai para `aliases`. Funcionalidade que saiu: `estado: removida` (o ID não é reaproveitado).
- O `docs:check` acusa símbolo que sumiu: é o lembrete de atualizar o catálogo.

## Uma fonte por informação
| Informação | Fonte canônica | Não copiar para |
|---|---|---|
| Regras globais para IAs | `AGENTS.md` | CLAUDE.md (que só importa) |
| Padrões de interface do app | `docs/product/padroes/interface.md` | catálogos, AGENTS.md |
| Regras e decisões de um módulo | bloco "Notas" de `docs/product/modulos/<módulo>.md` | AGENTS.md |
| O que existe e onde | catálogos + índice | LEIA-ME, CLAUDE.md |
| Por que é assim | `decisoes.yaml` / ADRs | CLAUDE.md |
| Como usar (para pessoas) | `LEIA-ME.md` | catálogos |
| Banco | Supabase (fonte) → [banco.md](banco.md) (foto) | — |
| Auditorias | `docs/audit/` e as branches de auditoria (históricas, não se editam) | — |

## Profundidade proporcional
Funcionalidade central (Hoje, Compras, Dinheiro, fila) leva regras, integrações e validação detalhadas; funcionalidade rara pode ter só nome,
símbolo e estado. O que não é documentado fica justificado em [COVERAGE.json](../controle/COVERAGE.json) (ex.: componente interno de uma janela).

## O que o docs:check confere (objetivo) e o que fica para revisão humana (semântico)
- **Erros:** YAML inválido, ID ausente ou repetido, arquivo ou símbolo inexistente, módulo/problema/integração/oportunidade desconhecido, link quebrado.
- **Avisos:** módulo sem página, arquivo sem módulo, rota sem funcionalidade, funcionalidade sem código, caminho citado que não existe, índice salvo velho, ciclos.
- **Revisão humana:** se a descrição e as regras ainda dizem a verdade, se a integração está completa, se o estado está certo.

## Importação das auditorias
Os catálogos são editados à mão; a importação nunca apaga nem altera o que está neles, só acrescenta registros novos e relata o resto
([docs/evolution/README.md](../evolution/README.md#usar)). Não use os espaços de ID da importação (`IA-`, `F-`, `EVO-<SIGLA>-`, `DEC-nnn`) à mão: o `docs:check` e a importação recusam.
