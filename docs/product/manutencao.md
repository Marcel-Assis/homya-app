# Manutenção da documentação

## Regra
**Toda mudança funcional atualiza a documentação no mesmo PR.** O estrutural é gerado; o semântico é de quem implementa.

| O quê | Quem atualiza | Como |
|---|---|---|
| índice do código (`docs/index/`) | gerado | `npm run index` (opcional: as ferramentas montam na hora; ver [ADR 0001](decisoes/0001-indice-gerado.md)) |
| páginas dos módulos, mapa, inventário, COVERAGE | gerado | `npm run docs:gerar` (preserva o bloco `<!-- manual -->`) |
| funcionalidade nova ou mudada | quem implementa | entrada no `catalogos/funcionalidades/<área>.yaml` com `simbolos` reais e as regras que leu, cada uma com `evidencia` (`regras_estado: lido-no-codigo`); o que não leu fica `nao-verificado` |
| integração nova | quem implementa | `catalogos/integracoes.yaml`, com `verificacao` campo a campo |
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
| Rumo de produto e crescimento, prioridades, critérios de sucesso | [estrategia.md](estrategia.md) e [estrategia-experiencia.md](estrategia-experiencia.md) (preços e regras só por link) | catálogos, módulos |
| Como usar (para pessoas) | `LEIA-ME.md` | catálogos |
| Banco | Supabase (fonte) → [banco.md](banco.md) (foto) | — |
| Auditorias | `docs/audit/` e as branches de auditoria (históricas, não se editam) | — |

## Profundidade proporcional
Funcionalidade central (Hoje, Compras, Dinheiro, fila) leva regras, integrações e validação detalhadas; funcionalidade rara pode ter só nome,
símbolo e estado. [COVERAGE.json](../controle/COVERAGE.json) separa quatro estados: **ligado** (uma funcionalidade cita), **justificado** (motivo próprio:
teste, ferramenta, código morto, peça do design system, tabela só do servidor), **só pelo módulo** (o app usa, mas nenhuma funcionalidade cita;
cobertura fraca, não é justificativa) e **sem classificação**.

## O que o docs:check confere (objetivo) e o que fica para revisão humana (semântico)
- **Erros:** YAML inválido, ID ausente ou repetido, ID fora dos espaços (importação ou manual) ou no espaço da importação sem registro,
  arquivo inexistente, símbolo que o índice não conhece (inclusive membro de hook: o texto do arquivo não basta), módulo, problema,
  integração, funcionalidade, teste, oportunidade ou relação (`relacionadas`, `equivale_a`) que não existe, fonte que não é uma das
  importadas ou linha que não foi importada, link quebrado, `regras_estado` ausente ou incoerente, evidência de regra que não existe,
  `verificacao` de integração incoerente com os campos, decisão da revisão dos trechos sem proposta que aponta para ID ou lacuna que não existe.
- **Lacuna nova (erro):** rota, janela ou arquivo de `src/` que nenhuma funcionalidade ou personalização cita, arquivo sem módulo,
  funcionalidade sem código, módulo sem página. As que já existiam estão em [divida-aceita.json](../controle/divida-aceita.json)
  e aparecem como um aviso contado (`--detalhar` lista). A lista só diminui: pagou uma dívida, rode `npm run docs:check -- --gravar-divida`.
- **Avisos:** caminho citado em texto que não existe, índice salvo velho, ciclos, dívida aceita, dívida já paga que ainda está na lista.
- **No CI:** o job plano do workflow Testes roda a cada envio ao PR (docs:check, `docs:gerar --conferir`, testes das ferramentas e da importação);
  a suíte do app segue a [estratégia de testes por impacto](testes-por-impacto.md): documentação pura dispensa a aplicação; o código usa a seleção por impacto, uma vez por commit, e a regressão completa fica para arquivo crítico. Os testes negativos (rota nova, símbolo e membro inexistentes,
  relação e fonte quebradas, ID fora do espaço) estão em `__tests__/contexto.test.ts`.
- **Revisão humana:** se a descrição e as regras ainda dizem a verdade, se a integração está completa, se o estado está certo.

## Importação das auditorias
Os catálogos são editados à mão; a importação nunca apaga nem altera o que está neles, só acrescenta registros novos e relata o resto
([docs/evolution/README.md](../evolution/README.md#usar)). Não use os espaços de ID da importação (`IA-`, `F-`, `EVO-<SIGLA>-`, `DEC-nnn`) à mão: o `docs:check` e a importação recusam.
