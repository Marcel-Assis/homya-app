# Dados, fila offline e sincronização (`sync`)

> Gerado por `npm run docs:gerar` a partir de [modulos.yaml](../catalogos/modulos.yaml), dos catálogos e do índice do código (main conferida: 35ebd24). Só o trecho "Notas" é escrito à mão.

Palavras que levam aqui: fila, offline, sem internet, sincronização, sync, tempo real, realtime, cache, leitura, partes, gravar, gravação, house_revs, revs, supabase. Consulta rápida: `npm run context -- sync`.

## Notas (escritas à mão)

<!-- manual -->
_Sem notas escritas à mão ainda. O que vale a pena dizer aqui: o porquê das regras, o que costuma dar errado, o que a pessoa espera._
<!-- /manual -->

## Funcionalidades (2)

Catálogo: [perfil.yaml](../catalogos/funcionalidades/perfil.yaml). Estado = o que existe no código; validação = o que comprova.

| ID | Nome | Onde | Estado | Plano / plataforma |
|---|---|---|---|---|
| `sync` | Funciona sem internet (fila e leitura por partes) | — | implementada | todos |
| · `sync.versao` | Versão nova na web | — | implementada | web |

### O que cada uma faz

- **Funciona sem internet (fila e leitura por partes)** (`sync`): Toda gravação passa pela fila (a tela muda na hora); a leitura relê só as partes que mudaram; o selo avisa sem internet ou sessão vencida. _Também: offline, sincronização, fila, sem internet._

### Regras

Estado das regras das 2 funcionalidades: 2 lido-no-codigo (critérios em [cobertura-semantica.md](../../controle/cobertura-semantica.md)).

- Toda gravação entra numa fila guardada no aparelho por conta e é enviada em ordem; toques seguidos se juntam num envio (600 ms). (`sync`; evidência: `src/dados/fila.ts#gravarLinha`)
- Sem rede, a fila espera mais a cada falha e tenta de novo sozinha; a volta da internet também envia. (`sync`; evidência: `src/dados/fila.ts#enviar`)
- Inserção que o banco diz já existir (409) conta como feita (a resposta da tentativa anterior se perdeu). (`sync`; evidência: `src/dados/fila.ts#enviar`)
- Login vencido para a fila até a pessoa entrar de novo; gravação recusada sai da fila e a pessoa é avisada. (`sync`; evidência: `src/dados/fila.ts#enviar`)
- Desfazer antes de enviar tira a operação da fila (o banco nunca soube); depois, quem desfaz manda o contrário. (`sync`; evidência: `src/dados/fila.ts#tirarDaFila`)
- Na volta ao app, a leitura relê só as partes cujos contadores mudaram, mais o perfil e as tabelas sem contador; sem base para comparar, relê tudo. (`sync`; evidência: `src/dados/regras/leitura.ts#partesQueMudaram`)
- Só na web, recarrega na versão nova no endereço da tela aberta; sozinho, respeita um intervalo mínimo; o toque em "Atualizar" recarrega sempre. (`sync.versao`; evidência: `src/dados/versaoNova.ts#recarregarNaVersaoNova`)

## Integrações (1)

| ID | De → para | Estado | Como |
|---|---|---|---|
| `I29` | sync → transversal | existente | gravarLinha e chamarFuncao (fila.ts) mudam a tela na hora, guardam no aparelho e enviam em ordem; RPC_TABELAS diz o que reler. |

## Código (15 arquivos, 6281 linhas)

Leia só o trecho: as linhas de cada símbolo estão no índice (`npm run context -- <arquivo>`).

| Arquivo | Linhas | Resumo | Símbolos exportados |
|---|---|---|---|
| `src/dados/banco.tipos.ts` | 4459 | Tipos do banco (Supabase homya-app), gerados. | Constants |
| `src/dados/dados.tsx` | 625 | Os dados da casa aberta: | DadosProvider, useTemDados, useDados, daCasaHoje |
| `src/dados/partes.ts` | 380 | A leitura da casa em partes (como PARTS em js/core.js do PWA): | PARTES, lerPerfil, lerPartes, lerContadores, LISTA_DA_TABELA |
| `src/dados/fila.ts` | 174 | A fila de gravação: | ouvirFila, quandoRecusar, carregarFila, gravarLinha, chamarFuncao, tirarDaFila, anotarMinutos, novoId, enviar, tirarTocadas, liberarFila |
| `src/dados/regras/leitura.ts` | 141 | Ler só o que mudou (como o PWA: | TABELA_PARTES, TODAS_AS_PARTES, RPC_TABELAS, tabelasDaOp, partesDe, SEM_CONTADOR, partesQueMudaram, mesmoValor, ehEco |
| `src/dados/instalar.ts` | 114 | Na web: | marcarAbertura, lerAparelho, useInstalar |
| `src/dados/fila-regras.ts` | 72 | Regras da fila de gravação, sem tela e sem rede (testadas em __tests__/fila.test.ts). | ehRpc, juntar, enfileirar, desfecho, esperaDaFila, fraseDaRecusa |
| `src/dados/regras/partes.ts` | 57 | As contas pequenas que Dinheiro e Hoje usam juntos (num arquivo à parte para os dois não se importarem em cic… | centavos, ehDividida, MOEDAS, emReal, partesPagas, partesDaConta |
| `src/dados/versaoNova.ts` | 49 | Versão nova publicada com o app já aberto (na web): | faltouPedaco, podeRecarregarSozinho, enderecoAgora, recarregarNaVersaoNova |
| `src/dados/supabase.ts` | 45 | O cliente do Supabase: | configurado, definirCasaDoAparelho, supabase, solto |
| `src/dados/regras/instalar.ts` | 42 | Instalar o Homya na tela inicial, pela web (Gus, 01/11): | MARCA_DO_ICONE, START_DO_ICONE, DIAS_SEM_AVISO, plataformaDe, casoDeInstalar |
| `src/components/SeloRede.tsx` | 40 | Selo de uma linha enquanto falta internet ou o login venceu: | SeloRede, AvisoDaRecusa |
| `src/dados/abertura.ts` | 37 | Quanto a abertura leva na web, por etapa (ms desde que a página começou a abrir): | marcar, enviarAbertura |
| `src/dados/pwa.ts` | 23 | Na web, o Homya se instala na tela inicial e abre sem internet pelo service worker (public/sw.js), como o PWA… | registrarPwa, tirarAbertura |
| `src/lib/guardado.ts` | 23 | guardar no aparelho (preferências, fila de gravação, cópia da última tela): | ler, gravar |

## Banco (o que o código deste módulo lê e grava)

Tabelas: `app_config` (le), `bill_payments` (altera, exclui, insere, le), `bill_shares` (le), `bills` (insere, le), `car_items` (le), `cars` (le), `completions` (le), `duo_missions` (le), `events` (insere, le), `expenses` (insere, le), `fuel_logs` (insere, le), `goal_entries` (exclui, insere, le), `goals` (le), `house_contribs` (le), `house_posts` (le), `house_votes` (le), `house_weeks` (le), `households` (le), `income_extras` (le), `incomes` (le), `members` (le), `movie_people` (le), `movies` (le), `notes` (insere, le), `pockets` (le), `purchases` (le), `settlements` (le), `shop_aisles` (le), `shop_eans` (le), `shop_others` (le), `shopping_items` (insere, le), `shopping_templates` (le), `store_prices` (le), `tasks` (altera, insere, le), `templates` (le), `user_plans` (le), `week_checks` (le).

Funções do banco: `complete_task`, `get_orders`, `get_prefs`, `gift_state`, `house_parados`, `house_revs`, `house_stats`, `set_completion_minutes`, `undo_complete`.

Regras de linha (RLS), gatilhos e agendamentos: [banco.md](../banco.md).

## Testes

`__tests__/entrar.test.ts`, `__tests__/excluir-ligado.test.ts`, `__tests__/fila.test.ts`, `__tests__/instalar.test.ts`, `__tests__/leitura.test.ts`, `__tests__/ligacoes.test.tsx`, `__tests__/voltar-e-versao.test.ts`. Rodar: `npx jest __tests__/entrar.test.ts __tests__/excluir-ligado.test.ts __tests__/fila.test.ts __tests__/instalar.test.ts __tests__/leitura.test.ts __tests__/ligacoes.test.tsx __tests__/voltar-e-versao.test.ts`.

## Problemas conhecidos (10, das auditorias de 24/11)

Estado na main conferido em 35ebd24. Validação = resultado do Codex (FINDING-RESULTS). Nada aqui foi corrigido por esta documentação.

| ID | Prioridade | Estado | Validação | Resumo |
|---|---|---|---|---|
| `IA-077` | P0 | aberto | Bloqueado no backend | IA-077 — P0 condicional — dados.tsx 190–212,219–234,278–294: cache/revs por casa, leitura e descarte de resposta por casa, sem uid/sessão no escopo. Perfil e d… |
| `IA-078` | P1 | aberto | Reproduzido na fila · P1 | IA-078 — P1 (P0 se efeito entre contas confirmado) — fila.ts 48–57 muda uid e log enquanto enviar 118–153 aguarda mandar; depois usa log global, slice(1), salv… |
| `IA-079` | P1 | aberto | Reproduzido na fila · P1 | IA-079 — P1 — fila.ts 59–69 enfileira mesmo enquanto enviando; fila-regras.ts 27–41 pode juntar na posição zero, sem distinguir in-flight; fila.ts 140 remove p… |
| `IA-080` | P1 | aberto | Reproduzido na fila · P1 | IA-080 — P1 — fila.ts 130–131 trata todo 409 de insert como ok. PostgREST mapeia 23503 (foreign key) e 23505 (unique) para 409; mesmo 23505 pode ser outra cons… |
| `IA-081` | P1 | aberto | Reproduzido na fila · P1 | IA-081 — P1 — guardado.ts 5–22 retorna default/false em erro de storage, fila.ts 29–36 não aguarda/inspeciona gravar; UI otimista pode indicar sucesso apesar d… |
| `IA-082` | P1 | aberto | Confirmado no seletor · P1 | IA-082 — P1 — partes.ts 29–37 todas limita 20 mil sem indicar truncamento e metas ordenadas ascendente; 95–115 tarefas feitas 90d, conclusões 120d, pagamentos … |
| `IA-084` | P1 | aberto | Pendente | IA-084 — P1 — dados.tsx 409–424: fecha tarefa mãe antes de complete_task e insere registros de hábitos depois, em comandos distintos; 425–436 undo combina excl… |
| `IA-085` | P1 | aberto | Pendente | IA-085 — P1 investigação — fila.ts 118–147 repete RPC em rede/5xx e não exige identificador de operação universal. Alguns já têm p_op/p_id (goal_day_add, finis… |
| `IA-086` | P1 | aberto | Bloqueado no backend | IA-086 — P1 investigação segurança — supabase.ts 13–25 usa x-casa global; comentário indica fallback para casa padrão quando não membro; partes.ts várias consu… |
| `F-027` | P2 | aberto | Confirmado em parte | Conflito entre moradores: a última gravação vence sem aviso |

## Oportunidades de evolução (15)

Estados: em análise 14, planejada 1. Nada aqui está aprovado só por estar listado. Arquivo: [sync.yaml](../../evolution/oportunidades/sync.yaml).

- `EVO-05AINTEGRA-001` [em análise] - IA-078: capturar operação A, trocar fila para B, remover posição 0 após resposta A; fila B vazia, esperado…
- `EVO-05AINTEGRA-002` [em análise] Status: C = fluxo observado estaticamente, P = existente com lacuna/risco, PR = proposta, NV = não…
- `EVO-05AINTEGRA-008` [em análise] - Outbox local durável por uid+casa e geração; in-flight imutável; estado…
- `EVO-F-027` [em análise; P2] Resolver F-027: Conflito entre moradores: a última gravação vence sem aviso
- `EVO-IA-077` [em análise; P0] Resolver IA-077: dados.tsx 190–212,219–234,278–294: cache/revs por casa, leitura e descarte de resposta por casa, sem uid/sessão no…
- `EVO-IA-078` [em análise; P1] Resolver IA-078: fila.ts 48–57 muda uid e log enquanto enviar 118–153 aguarda mandar; depois usa log global, slice(1), salvar pela chave…
- `EVO-IA-079` [em análise; P1] Resolver IA-079: fila.ts 59–69 enfileira mesmo enquanto enviando; fila-regras.ts 27–41 pode juntar na posição zero, sem distinguir…
- `EVO-IA-080` [em análise; P1] Resolver IA-080: fila.ts 130–131 trata todo 409 de insert como ok. PostgREST mapeia 23503 (foreign key) e 23505 (unique) para 409; mesmo…
- `EVO-IA-081` [em análise; P1] Resolver IA-081: guardado.ts 5–22 retorna default/false em erro de storage, fila.ts 29–36 não aguarda/inspeciona gravar; UI otimista…
- `EVO-IA-082` [em análise; P1] Resolver IA-082: partes.ts 29–37 todas limita 20 mil sem indicar truncamento e metas ordenadas ascendente; 95–115 tarefas feitas 90d,…
- `EVO-IA-084` [em análise; P1] Resolver IA-084: dados.tsx 409–424: fecha tarefa mãe antes de complete_task e insere registros de hábitos depois, em comandos distintos;…
- `EVO-IA-085` [em análise; P1] Resolver IA-085: fila.ts 118–147 repete RPC em rede/5xx e não exige identificador de operação universal. Alguns já têm p_op/p_id…
- … +3 (veja o arquivo)

## Decisões do proprietário (1)

Decisão tem dono e data e pode ser revista com evidência (pelo proprietário).

- `DEC-M-001` Gus, 24/11/2026: Backend versionado no homya-app (ADR 0003, Gus 24/11): o esquema de produção vira a linha de base em `supabase/migrations`, com banco local descartável, testes pgTAP, tipos conferidos e Edge Functions versionadas; produção só lida (metadad… (docs/product/decisoes/0003-backend-versionado.md)
