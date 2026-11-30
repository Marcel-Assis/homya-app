# Homya 2.0: auditoria do estado real (lote 0, 30/11/2026)

> Feita pelo Claude em 30/11/2026 contra a [especificação oficial](especificacao.md). Base: `main` 0bc2a11 (merge do #258).
> Só leitura: nenhuma mudança em produção, banco, Cloudflare ou lojas. Cada afirmação cita a evidência; o que não foi verificado está marcado.

## 1. Resumo

1. **O app real não é um "PWA HTML/CSS/JS".** É um app Expo (React Native + web) em TypeScript: o mesmo código vira iOS, Android e a web
   em homya.app (export estático servido pelo Cloudflare Worker `homya-app`). O PWA HTML/CSS/JS antigo (`casa-em-dia`) está aposentado
   desde 01/11 e a regra do Gus é não mexer nele. "Manter o PWA em produção" passa a significar **manter homya.app (Expo web) e os apps das lojas**.
2. **O Homya 2.0 nunca chegou à `main`.** Existem 26 branches `homya-2/*` e 25 PRs abertos (#267 a #292), em cadeia, todos contra
   `homya-2/desenvolvimento` (ou a `main` só para rodar o CI). O candidato mais completo é o **#289** (`homya-2/integracao-l5`, 98 commits à frente
   da `main`, +2.983/−37 em 97 arquivos), com **regressão completa verde** no SHA 357a7c7. O #292 (gateway simulado) está verde, em rascunho.
   A branch histórica `homya-2/lote-hospedeiro` e o PR #277 continuam abertos, mas foram absorvidos pelo #289.
3. **O Lab é pequeno e quase todo sintético.** `src/homya2` tem ~1.350 linhas em 34 arquivos: portão de acesso, shell com 4 abas próprias,
   tema próprio, plano pessoal de demonstração, contratos de plugin/composição, IndexedDB e contrato SQLite, codec/backup, detectores,
   orçamento de IA e gateway simulado. Não lê nem grava dado real, não tem IA real e não tem ferramenta que execute algo nos módulos do app.
4. **O que a especificação pede para o MVP (conversa → plano → ação real → Hoje → feedback → replanejamento) não existe em lugar nenhum.**
   Mas a maior parte dos módulos de que ele depende **já existe na `main`, com dados reais e RLS**: tarefas, hábitos, rotina flexível (12×36),
   agenda, Planos Pessoais (v183 a v188 **aplicadas em produção**), compras com nota fiscal e preços vistos, dinheiro manual, notificações push.
5. **Recomendação:** não promover o Lab como produto paralelo. Hospedar a experiência 2.0 **dentro do app atual, liberada por flag por conta**,
   reaproveitando do Lab o portão, a fronteira de privacidade da telemetria e o livro de orçamento de IA, e construir o que falta
   (memória, propostas, executor, gateway de IA no servidor) sobre as tabelas reais. Detalhe e evidências na seção 5; ADR [0005](../../product/decisoes/0005-homya-2-hospedeiro.md).
   A seção 20 pede exatamente isto quando a auditoria mostra alternativa mais barata. **Decidido pelo Gus em 30/11 09:17Z: dentro do app atual, por flag.**

## 2. Estado verificado

| Área | Estado real em 30/11 | Evidência |
|---|---|---|
| Código de produção | `main` 0bc2a11; web publicada pelo Workers Builds a cada merge | `git log`, [infraestrutura.md](../../product/infraestrutura.md) |
| Stack | Expo SDK 58, Expo Router, NativeWind, Supabase JS; sem servidor próprio além de Edge Functions e do Worker estático | `package.json`, `wrangler.jsonc` |
| Banco | Supabase `homya-app` (sa-east-1, Postgres 17, ACTIVE_HEALTHY); 166 migrações registradas, a última `v188_planos_desfazer` (28/11) | MCP `get_project`, `list_migrations` |
| Migrações versionadas | `supabase/migrations`: linha de base 24/11 + v181 a v188; v189 (escala vinculada, PR #260) **não aplicada** | `ls supabase/migrations`, PR #260 aberto |
| Edge Functions | 7 publicadas: account, agenda, backup, filmes, importar-pwa, nfce, push. `revenuecat` só no repositório (não publicada) | MCP `list_edge_functions` |
| Segurança (advisors) | 3 tipos de aviso: funções `SECURITY DEFINER` executáveis por `authenticated` (WARN), proteção contra senha vazada desligada (WARN, painel do Gus), 1 tabela com RLS sem política (INFO) | MCP `get_advisors security` |
| RLS e testes de banco | testes pgTAP de isolamento entre casas e pessoas (R1, 40 casos) no workflow `Banco` | `supabase/tests`, memória R1 |
| Ambientes | produção única; **sem staging remoto**; banco local descartável (Supabase CLI + Docker) no CI desde 24/11; prévias de branch do Cloudflare **desligadas** (print do Gus, 29/11) | infraestrutura.md, execucao 29/11 |
| CI | `testes.yml` (plano por impacto, seletivos, regressão completa em PR pronto), `documentacao.yml`, `banco.yml`, `curadoria.yml`, `planos-banco-candidato.yml` | `.github/workflows` |
| IA no app | **nenhuma chamada a modelo**; nenhum segredo de IA; Lab tem só simulador | `grep anthropic/openai/gemini` vazio em `src` e `supabase/functions` |
| Custos conhecidos | Supabase, Cloudflare Workers/R2, EAS, Sentry, TMDB, lojas. Valores mensais **não verificados** (sem acesso a faturas) | infraestrutura.md |
| Trilha de lançamento paralela | PRs abertos do Codex/ChatGPT: #238 (fila em envio, IA-079), #240 (recuperar senha), #241, #243, #261 a #266 (candidatos L1 a L7) | `gh api pulls` |

## 3. O que já existe e serve ao MVP (mapa de capacidades)

| Capacidade do MVP (especificação) | Já existe? | Onde | Decisão |
|---|---|---|---|
| Hoje como centro operacional, círculos, resumo, linha do tempo | sim | `src/app/(abas)/index.tsx`, `src/components/hoje` (#244 a #258) | **reutilizar** |
| Tarefas, recorrência, desfazer | sim | `src/dados/tarefas.ts`, RPC `complete_task`, v133 | **reutilizar** (ferramentas do executor chamam estas RPCs) |
| Hábitos e registros | sim | `src/dados/habitos.ts` | **reutilizar** |
| Rotina flexível, escala 12×36, tipos de dia, hora de dormir | sim | `src/dados/rotina.ts`, v178 | **reutilizar** como entrada do orquestrador |
| Planos Pessoais (privados, editáveis, exceções por dia, pular, desfazer) | sim, em produção | `src/dados/planosPessoais.ts`, v183 a v188 | **reutilizar** como "Plano" da especificação (F04); não criar tabela paralela |
| Agenda / compromissos | sim | `src/dados/compromissos.ts`, função `agenda` | **reutilizar** (compromissos protegidos) |
| Compras: lista, mercado, nota fiscal, preços vistos | sim | `src/dados/compras.ts`, `mercado.ts`, `nfce` | **adaptar**: falta "necessidade" com especificação/orçamento e pesquisa real |
| Pesquisa real de produtos com URL e data | **não** | — | **construir** (P1, fonte permitida; ver mvp.md) |
| Dinheiro manual, contas, bolsos, orçamento | sim | `src/dados/dinheiro.ts`, `bolsos.ts` | **reutilizar** (finanças básicas) |
| Notificações com limite e silêncio 22h–7h | sim | função `push`, v49 | **reutilizar** |
| Fila offline, idempotência por chave de operação | sim | `src/dados/fila.ts`, v151 `chave_operacao` | **reutilizar** no executor (mesma chave = sem duplicar) |
| Telemetria mínima | sim, identificável por conta | `src/dados/uso.ts`, `usage_events` | **adaptar**: catálogo de eventos permitido (I03) |
| Conversa, memória editável, propostas, executor, políticas | **não** | — | **construir** (fatia vertical) |
| Gateway de IA no servidor, orçamento, limites | **não** (só simulador cliente no Lab) | `src/homya2/inteligencia` (branch) | **construir** no servidor, reaproveitando o livro de orçamento |
| Portão por conta (deny by default) | sim, no Lab (branch) | `autorizacao.ts` e `portao.ts` de `src/homya2/lab` (branch `homya-2/integracao-l5`) | **adaptar** para flag do assistente |
| Supressão de telemetria/Sentry na rota experimental | sim, no Lab (branch) | `src/dados/uso.ts`, `erros.ts` (diff do #289) | **reutilizar** |
| Plugins declarativos, composição, Studio, Store, comunidade, criadores, créditos | só contratos (branch) | `src/homya2/plugins`, docs da branch | **adiar** (P3, fora do MVP pela seção 0) |
| Local-first: IndexedDB transacional, contrato SQLite/SQLCipher, codec e backup local | contratos e testes (branch) | `src/homya2/dados` | **adiar**; o app já funciona offline pela fila + cópia local |
| Shell, abas e tema próprios do Lab | sim (branch) | `src/homya2/telas`, `tema` | **substituir** pelo app atual (seção 4 e 20: navegação e identidade estáveis) |
| E2EE | não existe | — | **documentar** modelo de ameaças; não anunciar ([e2ee.md](e2ee.md)) |
| Open Finance, WhatsApp, widgets nativos novos | fora | — | **adiar** (pós-MVP, gates próprios) |

## 4. Conflitos encontrados

| # | Conflito | Fontes | Resolução proposta |
|---|---|---|---|
| C1 | Especificação fala em "PWA HTML/CSS/JS"; o app é Expo/TypeScript e o PWA antigo está aposentado (regra definitiva do Gus, 01/11) | espec. §17/§19.3, AGENTS.md, memória do projeto | Ler "PWA em produção" como homya.app (Expo web) + lojas. Nada no `casa-em-dia`. Registrado na espec. |
| C2 | Lab com shell, abas e tema próprios × "navegação e identidade previsíveis", "não criar segundo produto" | execucao.md (L1 "nova identidade clean, tokens próprios"), espec. §4, §16, §20 | Assistente dentro do app atual, mesmo tema Suave v5, sem aba nova; entrada pelo Hoje. ADR 0005 (aprovada pelo Gus, 30/11) |
| C3 | Plano pessoal sintético do Lab (IndexedDB) × Planos Pessoais reais em produção | `planoPessoal.ts` (plugins do Lab, branch) × v183–v188 | Usar Planos Pessoais; o do Lab vira só referência |
| C4 | Visão de 29/11 (plataforma de plugins, Store, criadores, créditos, comunidade, local-first) × seção 0 (escopo fechado, sem desenvolvimento infinito) | o README do Homya 2.0 da branch `homya-2/integracao-l5` × espec. §0 | Tudo isso vai para P3, registrado em mvp.md; não entra em lote sem pedido do Gus |
| C5 | AGENTS.md da branch v2 diz "Claude, ChatGPT e Codex podem implementar" (Marcel, 29/11) × AGENTS.md da `main` "Claude implementa" e pedido do Gus de 30/11 (Claude assume) | diff do AGENTS.md | `main` passa a registrar: Claude é o responsável técnico do Homya 2.0; outras IAs revisam ou implementam quando o Gus pedir |
| C6 | "Ambiente de testes separado" × não há staging remoto | espec. §20, infraestrutura.md | Banco local descartável no CI (já existe, grátis) + flag por conta em produção com dados sintéticos até os gates. Staging remoto pago só se o Gus decidir |
| C7 | "Testes com dados sintéticos até validação de segurança" × MVP para uso diário real do fundador | espec. §19.7 × pedido | Gate explícito G-SEG antes de ligar a flag na conta do Gus (mvp.md) |
| C8 | Mudança visual precisa de prints e ok do Gus antes do merge (AGENTS.md) × "avançar sem esperar aprovação de detalhes reversíveis" | AGENTS.md × pedido de 30/11 | Telas novas ficam atrás da flag (invisíveis para os outros); prints vão ao Gus antes do merge na `main`. Detalhes dentro de tela aprovada seguem sem pedir |
| C9 | Migração precisa do ok do Gus × lotes contínuos | AGENTS.md | Migrações só aditivas, agrupadas por lote, testadas no banco local; peço o ok uma vez por lote |
| C10 | Trilha de lançamento do Codex (PRs #238–#266) com correções P0 (fila em envio, recuperar senha) parada | PRs abertos | Fora deste escopo, mas são P0 de "persistência e recuperação" do MVP: listados em mvp.md como dependência; decisão de quem conduz é do Gus |
| C11 | Telemetria identificável atual (`usage_events` por conta) × I03 (catálogo minimizado) | `src/dados/uso.ts` | Eventos novos do assistente sem conteúdo; revisar os antigos é P2 |
| C12 | 25 PRs abertos do Homya 2.0 em cadeia | `gh api pulls` | Não mesclar a cadeia. Trazer só os arquivos reaproveitados (com testes) e fechar os PRs como "substituídos", citando o PR novo |

## 5. Hospedeiro: Lab paralelo × app atual com flag (evidência para a seção 20)

| Critério | Lab como produto paralelo | App atual com flag (recomendado) |
|---|---|---|
| Dados reais | precisaria ligar cada módulo ao shell do Lab, ou duplicar | já estão lá: tarefas, hábitos, planos, compras, dinheiro, rotina |
| Navegação | 4 abas novas (Hoje, Ferramentas, Inteligência, Ajustes) = navegação paralela | mesmas 5 abas; uma entrada "Assistente" no Hoje |
| Identidade visual | tema e tokens próprios | tema Suave v5, peças de `src/components/ui`, contraste AA já testado |
| Regras de negócio | risco de segundo conjunto de regras | as regras puras de `src/dados/regras` continuam únicas |
| Trabalho para o 1º uso real | ligar Hoje, planos e compras dentro do Lab + migrar dados locais | conversa + memória + propostas + executor sobre as RPCs atuais |
| Isolamento | portão cliente + dados locais | mesma flag (deny by default, verificada no servidor) + RLS + `SECURITY INVOKER` no gateway |
| Reversão | desmontar o Lab | desligar a flag; dados novos em tabelas aditivas |
| Reaproveitamento do Lab | 100% | portão, privacidade de telemetria, livro de orçamento, testes desses três; o resto fica arquivado na branch |

A cadeia do Lab custou um dia de trabalho de IA (29/11), não dados nem produção: deixá-la arquivada não perde nada.

## 6. Riscos

| Risco | Prob. | Impacto | Mitigação |
|---|---|---|---|
| IA executa algo não pedido | média | alto | ferramentas em lista fechada, validação no servidor, confirmação por padrão, idempotência, desfazer, testes de injeção |
| Vazamento entre contas pelo gateway | baixa | crítico | gateway usa o JWT do usuário (RLS vale), nunca `service_role` para dados do usuário; testes negativos pgTAP e de função |
| Custo de IA descontrolado | média | médio | teto mensal global e por conta no servidor, corte automático, telemetria de tokens sem conteúdo |
| Dados pessoais no provedor de IA | certa (se houver IA remota) | médio | contexto mínimo, sem identidade, endpoint sem treino, aviso claro ao usuário; E2EE não cobre este caminho |
| Produção sem staging | média | alto | migrações aditivas, banco local no CI, flag desligada por padrão, rollback por flag |
| Correções P0 da trilha de lançamento paradas | média | alto | listadas em mvp.md; pedir ao Gus quem conduz |
| Escopo crescer de novo | alta | alto | mvp.md congelado; requisito novo só com bloqueio real ou ok do Gus |

## 7. Não verificado nesta auditoria
Faturas e custos reais (Supabase, Cloudflare, EAS); estado atual das lojas e do TestFlight; painel do Cloudflare (configuração de build e cache
além do print de 29/11); conteúdo das 7 funções em produção comparado ao repositório; desempenho no aparelho. Nenhum teste de app foi
executado nesta auditoria (só leitura de CI: #289 com regressão verde em 357a7c7, #292 verde em e3b47c1).
