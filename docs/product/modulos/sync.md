# Dados, fila offline e sincronização (`sync`)

> Gerado por `npm run docs:gerar` a partir de [modulos.yaml](../catalogos/modulos.yaml), dos catálogos e do índice do código (main conferida: 35ebd24). Só o trecho "Notas" é escrito à mão.

Palavras que levam aqui: fila, offline, sem internet, sincronização, sync, tempo real, realtime, cache, leitura, partes, gravar, gravação, house_revs, revs, supabase. Consulta rápida: `npm run context -- sync`.

## Notas (escritas à mão)

<!-- manual -->
- **A cópia do aparelho é de uma pessoa** (R1, 24/11, IA-077): leva o "Só eu", o perfil e o saldo. Chave `homya-dados-<pessoa>-<casa>`
  (`src/dados/copiaLocal.ts`); nunca guarde dado de pessoa numa chave só da casa. Sair e excluir o cadastro apagam as cópias de quem saiu.
- Leitura que volta depois de trocar de casa **ou de pessoa** é descartada (`DadosProvider`).
- Cópia em memória de algo da pessoa (saldo, pedidos) também leva a pessoa na chave (`useLoja`, IA-069).
- A fila de gravações de quem saiu é assunto do R2 (IA-078 a 081): o R1 não mexeu nela.
- R2 (PR em validação): fila por conta, leitura estrita, persistência serializada e confirmação antes do envio, operação tentada imutável, token da conta de origem, 409 não é ACK; V01–V04 e controles em `__tests__/fila.test.ts`. Ainda não prova idempotência de RPC, reconciliação após resposta perdida, durabilidade após encerramento inesperado, aviso de saída ou concorrência entre aparelhos.
- Tempo real: o `postgres_changes` respeita o RLS de quem assina para inserção e mudança; o Realtime fica desligado no banco local, então
  isso não tem teste automático (risco residual anotado no R1).
<!-- /manual -->

## Funcionalidades (3)

Catálogo: [perfil.yaml](../catalogos/funcionalidades/perfil.yaml). Estado = o que existe no código; validação = o que comprova.

| ID | Nome | Onde | Estado | Plano / plataforma |
|---|---|---|---|---|
| `sync` | Funciona sem internet (fila e leitura por partes) | — | implementada | todos |
| · `sync.copia-por-pessoa` | Cópia do aparelho por pessoa (R1) | — | implementada | todos |
| · `sync.versao` | Versão nova na web | — | implementada | web |

### O que cada uma faz

- **Funciona sem internet (fila e leitura por partes)** (`sync`): Toda gravação passa pela fila (a tela muda na hora); a leitura relê só as partes que mudaram; o selo avisa sem internet ou sessão vencida. _Também: offline, sincronização, fila, sem internet._
- **Cópia do aparelho por pessoa (R1)** (`sync.copia-por-pessoa`): A cópia da casa guardada no aparelho tem a pessoa e a casa na chave; trocar de conta no mesmo aparelho nunca mostra o que é de quem saiu, e sair apaga as cópias de quem saiu. _Também: cache, troca de conta, aparelho compartilhado._

### Regras

Estado das regras das 3 funcionalidades: 3 lido-no-codigo (critérios em [cobertura-semantica.md](../../controle/cobertura-semantica.md)).

- Toda gravação entra numa fila por conta e é enviada em ordem após persistência; só operações ainda não tentadas da mesma casa podem ser compactadas (600 ms). (`sync`; evidência: `src/dados/fila.ts#gravarLinha`)
- Respostas e gravações locais pertencem à conta de origem; o envio confere a sessão e fixa seu token. Falha de armazenamento é indicada e impede envio até persistir. (`sync`; evidência: `src/dados/fila.ts#enviar`)
- Sem rede, a fila espera mais a cada falha e tenta de novo sozinha; a volta da internet também envia. (`sync`; evidência: `src/dados/fila.ts#enviar`)
- Uma resposta 409 não confirma a inserção; a fila trata a recusa explicitamente e relê o banco. (`sync`; evidência: `src/dados/fila.ts#enviar`)
- O reenvio de uma inserção pelo id que o aparelho criou (a resposta da 1ª vez se perdeu) vira "insere se ainda não existe": a conta paga ou o gasto não entram em dobro nem voltam como erro (IA-085, P0 da avaliação). Duas pessoas marcando a mesma conta no mesmo mês sem internet: vale a primeira, e a outra vê "Alguém da casa já marcou essa conta neste mês". (`sync`; evidência: `src/dados/fila.ts#reenvioSemDobro`)
- Login vencido para a fila até a pessoa entrar de novo; gravação recusada sai da fila e a pessoa é avisada. (`sync`; evidência: `src/dados/fila.ts#enviar`)
- Dois moradores mudando a mesma tarefa ou conta (F-027, P2 da avaliação): a mudança leva o updated_at que a tela tinha e só vale se ninguém mudou a linha depois. Se outra pessoa mudou antes, a dela fica, a tela relê e aparece "Outra pessoa da casa mudou esta tarefa antes de você. Ficou a versão dela.", com "Usar a minha". As próximas mudanças da mesma pessoa na mesma linha comparam com o updated_at novo, e o reenvio não compara (não é conflito consigo mesma). (`sync`; evidência: `src/dados/fila-regras.ts#conflitou`)
- Desfazer antes de enviar tira a operação da fila (o banco nunca soube); depois, quem desfaz manda o contrário. (`sync`; evidência: `src/dados/fila.ts#tirarDaFila`)
- Na volta ao app, a leitura relê só as partes cujos contadores mudaram, mais o perfil e as tabelas sem contador; sem base para comparar, relê tudo. (`sync`; evidência: `src/dados/regras/leitura.ts#partesQueMudaram`)
- A cópia e os contadores da última leitura ficam em homya-dados-<pessoa>-<casa> e homya-revs-<pessoa>-<casa>; as chaves antigas (só com a casa) são apagadas ao abrir. (`sync.copia-por-pessoa`; evidência: `src/dados/copiaLocal.ts#chaveDados`)
- Ao trocar de pessoa ou de casa, a tela esvazia antes de ler a cópia, e uma leitura do banco que termina depois da troca é descartada. (`sync.copia-por-pessoa`; evidência: `src/dados/dados.tsx#DadosProvider`)
- Sair deste aparelho e excluir o cadastro apagam as cópias de quem saiu e as antigas sem dono; as de outras pessoas ficam. (`sync.copia-por-pessoa`; evidência: `src/dados/copiaLocal.ts#chavesParaApagar`)
- O saldo e os pedidos da loja de prêmios ficam em memória por pessoa e casa. (`sync.copia-por-pessoa`; evidência: `src/dados/pontos.ts#useLoja`)
- Só na web, recarrega na versão nova no endereço da tela aberta; sozinho, respeita um intervalo mínimo; o toque em "Atualizar" recarrega sempre. (`sync.versao`; evidência: `src/dados/versaoNova.ts#recarregarNaVersaoNova`)

## Integrações (1)

| ID | De → para | Estado | Como |
|---|---|---|---|
| `I29` | sync → transversal | existente | gravarLinha e chamarFuncao (fila.ts) mudam a tela na hora, guardam no aparelho e enviam em ordem; RPC_TABELAS diz o que reler. |

## Código (16 arquivos, 8114 linhas)

Leia só o trecho: as linhas de cada símbolo estão no índice (`npm run context -- <arquivo>`).

| Arquivo | Linhas | Resumo | Símbolos exportados |
|---|---|---|---|
| `src/dados/banco.tipos.ts` | 5780 | Tipos do banco (Supabase homya-app), gerados. | Constants |
| `src/dados/dados.tsx` | 693 | Os dados da casa aberta: | DadosProvider, useTemDados, useDados, daCasaHoje |
| `src/dados/partes.ts` | 484 | A leitura da casa em partes (como PARTS em js/core.js do PWA): | PARTES, lerPerfil, lerPartes, lerContadores, LISTA_DA_TABELA |
| `src/dados/fila.ts` | 350 | Fila de gravação por conta. | ouvirFila, quandoRecusar, quandoConflitar, carregarFila, gravarLinha, usarAMinha, chamarFuncao, tirarDaFila, anotarMinutos, novoId, reenvioSemDobro, enviar, ti… |
| `src/dados/regras/leitura.ts` | 169 | Ler só o que mudou (como o PWA: | TABELA_PARTES, TODAS_AS_PARTES, RPC_TABELAS, tabelasDaOp, partesDe, SEM_CONTADOR, partesQueMudaram, mesmoValor, ehEco |
| `src/dados/fila-regras.ts` | 128 | Regras da fila de gravação, sem tela e sem rede (testadas em __tests__/fila.test.ts). | ehRpc, juntar, enfileirar, conflitou, novoVisto, jaTemAMudanca, semComparar, fraseDoConflito, sessaoSemRede, desfecho, esperaDaFila, fraseDaRecusa, fraseDoSelo |
| `src/dados/instalar.ts` | 114 | Na web: | marcarAbertura, lerAparelho, useInstalar |
| `src/dados/supabase.ts` | 77 | O cliente do Supabase: | configurado, definirCasaDoAparelho, supabase, sessaoGuardada, pegarRecuperacaoCedo, solto |
| `src/dados/regras/partes.ts` | 57 | As contas pequenas que Finanças e Hoje usam juntos (num arquivo à parte para os dois não se importarem em cic… | centavos, ehDividida, MOEDAS, emReal, partesPagas, partesDaConta |
| `src/components/SeloRede.tsx` | 52 | Faixa no alto enquanto falta internet (texto do print 21, Gus 10/12/2026: | SeloRede, AvisoDaRecusa |
| `src/dados/versaoNova.ts` | 49 | Versão nova publicada com o app já aberto (na web): | faltouPedaco, podeRecarregarSozinho, enderecoAgora, recarregarNaVersaoNova |
| `src/dados/regras/instalar.ts` | 42 | Instalar o Homya na tela inicial, pela web (Gus, 01/11): | MARCA_DO_ICONE, START_DO_ICONE, DIAS_SEM_AVISO, plataformaDe, casoDeInstalar |
| `src/dados/abertura.ts` | 37 | Quanto a abertura leva na web, por etapa (ms desde que a página começou a abrir): | marcar, enviarAbertura |
| `src/lib/guardado.ts` | 33 | guardar no aparelho (preferências, fila de gravação, cópia da última tela): | ler, gravar, chaves |
| `src/dados/copiaLocal.ts` | 26 | A cópia da casa guardada no aparelho (para abrir na hora e funcionar sem internet) é de UMA pessoa: | chavePrevisao, chaveDados, chaveRevs, chavesAntigas, chavesParaApagar, apagarCopias |
| `src/dados/pwa.ts` | 23 | Na web, o Homya se instala na tela inicial e abre sem internet pelo service worker (public/sw.js), como o PWA… | registrarPwa, tirarAbertura |

## Banco (o que o código deste módulo lê e grava)

Tabelas: `app_config` (le), `bill_payments` (altera, exclui, insere, le), `bill_shares` (le), `bills` (insere, le), `car_items` (le), `cars` (le), `completions` (le), `duo_missions` (le), `events` (insere, le), `expenses` (insere, le), `fuel_logs` (insere, le), `goal_entries` (exclui, insere, le), `goals` (le), `habit_duos` (le), `house_contribs` (le), `house_posts` (le), `house_votes` (le), `house_weeks` (le), `households` (le), `income_extras` (le), `incomes` (le), `meals` (le), `members` (le), `money_coach` (le), `movie_people` (le), `movies` (le), `nivo_hoje` (le), `nivo_ligacao` (le), `notes` (insere, le), `pets` (le), `pockets` (le), `purchases` (le), `recipes` (le), `semanas_ia` (le), `settlements` (le), `shop_aisles` (le), `shop_eans` (le), `shop_lists` (le), `shop_others` (le), `shopping_items` (insere, le), `shopping_templates` (le), `store_prices` (le), `tasks` (altera, insere, le), `templates` (le), `user_plans` (le), `week_checks` (le).

Funções do banco: `complete_task`, `get_orders`, `get_prefs`, `gift_state`, `house_parados`, `house_revs`, `house_stats`, `personal_plan_compare_record`, `personal_plan_day_override`, `personal_plan_habit_link`, `personal_plan_mutate`, `personal_plan_set_favorites`, `personal_plan_set_reminders`, `personal_plan_set_skipped`, `set_completion_minutes`, `undo_complete`.

Regras de linha (RLS), gatilhos e agendamentos: [banco.md](../banco.md).

## Testes

`__tests__/design-geral.test.ts`, `__tests__/dupla.test.ts`, `__tests__/entrar.test.ts`, `__tests__/excluir-ligado.test.ts`, `__tests__/fila.test.ts`, `__tests__/google-no-site.test.ts`, `__tests__/hoje-junto.test.ts`, `__tests__/instalar.test.ts`, `__tests__/leitura.test.ts`, `__tests__/ligacoes.test.tsx`, `__tests__/mcp-cobertura.test.ts`, `__tests__/presente-acabando.test.ts`, `__tests__/r1-privacidade.test.ts`, `__tests__/voltar-e-versao.test.ts`. Rodar: `npx jest __tests__/design-geral.test.ts __tests__/dupla.test.ts __tests__/entrar.test.ts __tests__/excluir-ligado.test.ts __tests__/fila.test.ts __tests__/google-no-site.test.ts __tests__/hoje-junto.test.ts __tests__/instalar.test.ts __tests__/leitura.test.ts __tests__/ligacoes.test.tsx __tests__/mcp-cobertura.test.ts __tests__/presente-acabando.test.ts __tests__/r1-privacidade.test.ts __tests__/voltar-e-versao.test.ts`.

## Problemas conhecidos (10, das auditorias de 24/11)

Estado na main conferido em 35ebd24. Validação = resultado do Codex (FINDING-RESULTS). Nada aqui foi corrigido por esta documentação.

| ID | Prioridade | Estado | Validação | Resumo |
|---|---|---|---|---|
| `IA-077` | P0 | corrigido | Bloqueado no backend | IA-077 — P0 condicional — dados.tsx 190–212,219–234,278–294: cache/revs por casa, leitura e descarte de resposta por casa, sem uid/sessão no escopo. Perfil e d… |
| `IA-078` | P1 | corrigido | Reproduzido na fila · P1 | IA-078 — P1 (P0 se efeito entre contas confirmado) — fila.ts 48–57 muda uid e log enquanto enviar 118–153 aguarda mandar; depois usa log global, slice(1), salv… |
| `IA-079` | P1 | corrigido | Reproduzido na fila · P1 | IA-079 — P1 — fila.ts 59–69 enfileira mesmo enquanto enviando; fila-regras.ts 27–41 pode juntar na posição zero, sem distinguir in-flight; fila.ts 140 remove p… |
| `IA-080` | P1 | corrigido | Reproduzido na fila · P1 | IA-080 — P1 — fila.ts 130–131 trata todo 409 de insert como ok. PostgREST mapeia 23503 (foreign key) e 23505 (unique) para 409; mesmo 23505 pode ser outra cons… |
| `IA-081` | P1 | corrigido | Reproduzido na fila · P1 | IA-081 — P1 — guardado.ts 5–22 retorna default/false em erro de storage, fila.ts 29–36 não aguarda/inspeciona gravar; UI otimista pode indicar sucesso apesar d… |
| `IA-082` | P1 | aberto | Confirmado no seletor · P1 | IA-082 — P1 — partes.ts 29–37 todas limita 20 mil sem indicar truncamento e metas ordenadas ascendente; 95–115 tarefas feitas 90d, conclusões 120d, pagamentos … |
| `IA-084` | P1 | aberto | Pendente | IA-084 — P1 — dados.tsx 409–424: fecha tarefa mãe antes de complete_task e insere registros de hábitos depois, em comandos distintos; 425–436 undo combina excl… |
| `IA-085` | P1 | corrigido | Pendente | IA-085 — P1 investigação — fila.ts 118–147 repete RPC em rede/5xx e não exige identificador de operação universal. Alguns já têm p_op/p_id (goal_day_add, finis… |
| `PRB-004` | P1 | corrigido |  | Sem internet e com o login vencido, o selo pedia "Entre de novo para enviar" em vez de dizer "Sem internet" |
| `F-027` | P2 | corrigido | Confirmado em parte | Conflito entre moradores: a última gravação vence sem aviso |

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

## Decisões do proprietário (2)

Decisão tem dono e data e pode ser revista com evidência (pelo proprietário).

- `DEC-M-001` Gus, 24/11/2026: Backend versionado no homya-app (ADR 0003, Gus 24/11): o esquema de produção vira a linha de base em `supabase/migrations`, com banco local descartável, testes pgTAP, tipos conferidos e Edge Functions versionadas; produção só lida (metadad… (docs/product/decisoes/0003-backend-versionado.md)
- `DEC-M-093` Gus, 12/12/2026: Dois moradores mudando a mesma tarefa ou conta: vale a de quem gravou antes, e quem chegou depois é avisado com "Usar a minha" (F-027). A exclusão de conta é uma transação só (IA-006). O plano mora só em user_plans: saem households.plan e … (thread "Resolver os P2 da avaliação" (projeto Homya), pedido do Gus às 10:05Z; avaliação crítica em https://claude.ai/artifact/LToCBFd2on1LAU7b92XBvE (P2: conflito entre moradores, exclusão completa, uma fonte de plano, preço do botão do Plus, segurança do banco))
