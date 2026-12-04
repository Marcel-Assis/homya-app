# Homya 2.0: documento vivo de execução

> **ENCERRADO (Gus, 04/12/2026, [ADR 0009](../../product/decisoes/0009-foco-na-casa.md), DEC-M-019):** o Homya volta ao foco da casa. A área escura e o assistente da v190 saíram;
> o motor de blocos (homya-mcp), o conector e o chat no servidor ficaram. Esta pasta é só histórico: o rumo está na ADR 0009.

> Estado operacional do Homya 2.0. **Ler primeiro** em toda sessão, depois [mvp.md](mvp.md). Especificação oficial: [especificacao.md](especificacao.md)
> (a seção 20 prevalece). Decisões de arquitetura: ADRs 0005 a 0007 em [docs/product/decisoes](../../product/decisoes/README.md).
> Atualizar ao fim de cada lote, no formato abaixo; não marcar como feito o que só foi planejado; citar SHA, PR, run e evidência.
> O registro do Lab de 29/11 está arquivado em [historico-lab-29-11.md](historico-lab-29-11.md).

## Estado em 03/12/2026
- **Rumo:** o Homya é um conector MCP que a IA da própria pessoa usa (DEC-M-015, [ADR 0008](../../product/decisoes/0008-homya-2-conector.md)), no app e no banco atuais,
  tabelas `h2_`, flag `homya_2`. Banco `homya-2` e PR #328 congelados. O assistente interno da v190 (flag `homya_assistente`) fica congelado como está.
- **Quem conduz:** Claude (estratégia, especificação, documentação e desenvolvimento; Gus, 03/12, DEC-M-016). Decisores: Gus e Marcel, com o mesmo peso.
- **Produção:** v191 (`h2_registro`) aplicada e `homya-mcp` v3 publicada (03/12); OAuth Server do Supabase ligado (03/12 02:08Z);
  flag `homya_2` só na conta do Marcel. homya.app reaberto (03/12 ~01:37Z).
- **Visual:** a área do Homya 2 ganha tema próprio, só escuro (DEC-M-017), em outra thread; layout com prints e ok antes do merge.

## Próximo passo
1. Marcel conecta a IA dele ao conector e usa no dia a dia; registrar o que faltou em blocos (lote C2).
2. Tema escuro da área do Homya 2 (thread própria), com prints.
3. Decidir o destino do assistente interno da v190 (manter congelado, remover ou virar bloco do conector).
4. Publicar o conector nos diretórios do ChatGPT e do Claude ([lojas/diretorios-ia](../../../lojas/diretorios-ia/README.md)): falta publicar a `homya-mcp` v4,
   testar `https://homya.app/mcp`, abrir o conector para todos (decisão do Gus), e-mail de suporte, conta de teste e os envios (Gus ou Marcel).

## Histórico de 30/11 (assistente interno, congelado)
### Estado em 30/11/2026
- **Marco:** 1 (auditoria curta e escopo congelado) concluído (#293 mesclado 30/11); marco 2 (MVP utilizável) começa no lote 1.
- **Responsável técnico:** Claude (pedido do Gus, 30/11). Decisor: Gus; Marcel também aprova layout e banco (AGENTS.md).
- **Hospedeiro:** dentro do app atual, por flag por conta (Gus, 30/11 09:17Z, ADR 0005).
- **IA:** Claude (API da Anthropic), teto US$ 15/mês com corte automático (Gus, 30/11 09:16Z). Chave ainda não criada: até lá, adaptador simulado.
- **Produção:** v190 aplicada (Gus, SQL Editor, 30/11 ~09:40Z, conferida por consulta: 3 tabelas, 7 funções, RLS ligado, anon sem acesso) e função `assistente` v1 publicada
  (30/11, sem chave: só o intérprete local responde; sem login devolve 401). Nenhuma conta tem a flag ainda, então nada aparece para ninguém. Nenhum dado real usado.
  A v190 não está no histórico de migrações do banco (foi pelo SQL Editor); não usar `migration repair` sem decisão.
- **Prontidão do MVP:** 0 de 15 itens validados ([mvp.md](mvp.md)); 12 em execução. Falta: ok do layout do lote 2, compras com pesquisa real, IA real, gates.

### Próximo passo (30/11)
1. Lote 2: prints ao Gus; com o ok do layout, mesclar. Depois ligar a flag na conta do Gus (com o ok dele) para o uso real.
2. Lote 3: IA real (chave), compras com fonte, visão geral e eventos.

## Pendências com o Gus
| Item | O que precisa | Quando |
|---|---|---|
| Chave da Anthropic | criar a chave e colá-la como segredo `ANTHROPIC_API_KEY` nas Edge Functions do Supabase (passo a passo será enviado) | antes do lote 3 |
| Fonte de pesquisa de compras (M-11) | escolher fonte permitida (custo/termos) | antes do lote 3 |
| Trilha de lançamento (M-15) | P0 #238 e #240 resolvidos (#295 e #296 mesclados 30/11); candidatos #261–#266 ficam para depois | — |
| Duração do compromisso criado pelo assistente | `events` não tem hora de fim; um imprevisto de 2 h volta como 1 h no replanejamento seguinte. Corrigir pede migração aditiva (ok do Gus) | lote 3 |
| Senha vazada (aviso do Supabase) | só existe no plano Pro; se o projeto for gratuito, risco aceito e checagem de senha fraca no app | — |
| Cadeia de PRs do Lab (#267–#292) | nada: serão fechados como substituídos quando o código reaproveitado entrar na `main` | lote 1 |

## Registro por lote
Formato: data | responsável | objetivo | decisões | arquivos/PRs | migrações | testes e evidências | riscos/bloqueios | próximos passos.

**03/12/2026 | Claude | Preparar a publicação nos diretórios das IAs**
- Objetivo: a pessoa conecta a IA pelo diretório (procura "Homya", Conectar), sem modo desenvolvedor (pedido do Gus, 03/12 02:41Z).
- Arquivos: `worker/index.ts` e `wrangler.jsonc` (homya.app/mcp e os metadados do OAuth no domínio do site; verificação de domínio da OpenAI),
  `homya-mcp/index.ts` (metadados com o endereço público), `blocos.ts` (as três anotações explícitas), `public/conectar-ia.html` (documentação pública),
  `public/privacidade.html` (seção "Conectar a sua IA"), `lojas/diretorios-ia/` (fichas, pacote do ChatGPT, casos de teste). PR desta branch (`claude/project-thread-50lq72`).
- Migrações: nenhuma. Produção: `homya-mcp` v4 publicada em 03/12 com o ok do Gus (cartão, 02:55Z); conferido que o metadado sai com `https://homya.app/mcp` só com o cabeçalho do Worker. O app continua mostrando o endereço do Supabase até o teste do novo.
- Testes: `__tests__/worker.test.ts` (5) e as anotações em `__tests__/homya2-blocos.test.ts`; `wrangler deploy --dry-run` aceitou a configuração.
- Riscos: o Auth do Supabase pode recusar o `resource` com o endereço novo; testar com a conta do Marcel antes de trocar o endereço no app.

**30/11/2026 | Claude | Lote 0: auditoria e consolidação documental**
- Decisões: D-01 IA Claude com teto US$ 15/mês; D-02 hospedeiro dentro do app atual por flag (ambas do Gus por cartão); ADR 0006 e 0007 propostas.
- Arquivos: `docs/evolution/homya-2/` (especificacao, auditoria-2026-11-30, mvp, e2ee, execucao, historico-lab-29-11), ADRs 0005–0007,
  `catalogos/decisoes.yaml` (DEC-M-003 a DEC-M-005), AGENTS.md, HOMYA.md, índices. PR: o desta branch (`claude/project-thread-xvcise`).
- Migrações: nenhuma. Produção: só leitura de metadados (migrações, funções, advisors) pelo MCP do Supabase.
- Testes e evidências: `npm run docs:sync` e `docs:check` locais (resultado no PR); CI do PR. Leitura de CI: #289 regressão verde em 357a7c7; #292 verde em e3b47c1.
- Riscos: trilha de lançamento com P0 parada (M-15); sem staging remoto (mitigado por banco local + flag).
- Próximo: lote 1.

**30/11/2026 | Claude | Lote 1: base do assistente (sem tela)**
- Decisões: IA interpreta, código planeja, banco aplica (ADR 0006); modelo padrão `claude-opus-5-5` com esforço baixo e teto mensal (configurável por `ASSISTENTE_MODELO`); fallback por recusa ligado.
- Arquivos: `supabase/functions/assistente/` (contrato, intérprete local, IA, função), `src/dados/regras/assistente/` (planejador, operações),
  `supabase/migrations/20261130120000_v190_assistente.sql`, `supabase/tests/110_assistente.test.sql`, catálogo `assistente`.
- Migração v190 (aditiva): `memory_facts`, `assistant_runs`, `private.ai_usage`, funções de memória, registro, feedback e reserva de custo. Aplicada em 30/11 com o ok do Gus (cartão, 09:36Z); função `assistente` v1 publicada pelo MCP.
- Testes: Jest 22 casos novos (contrato, planejador com 8 cenários, intérprete, operações); pgTAP 22 casos novos; banco local 326/326; `npm run verificar`
  completo: tipos, 1061 testes e docs:check verdes; lint com 2 avisos antigos da `main` (Hoje/Resumo, já conhecidos desde 29/11, fora deste lote).
- Riscos: o esquema JSON da saída da IA só é validado na primeira chamada real (com a chave); até lá o intérprete local responde.

**30/11/2026 | Claude | Correções P0 da trilha de lançamento (M-15)**
- Decisões: Claude conduz #238 e #240 (Gus, 30/11 09:31Z); layout da recuperação de senha e aviso novo da fila aprovados (cartão, 09:53Z).
- PRs: #295 (fila por conta, operação tentada imutável, token novo por envio, 409 não confirma; porte do #238) mesclado 30/11;
  #296 (recuperar senha de ponta a ponta, exclusão de conta mais rígida; porte do #240) mesclado 30/11. Achados do Codex corrigidos nos dois.
- Produção: função `account` v3 publicada (30/11, com o ok do Gus); sem login devolve 401. Sem migração.
- Correção extra: evento de recuperação que saía antes de a sessão se inscrever (rede rápida) fazia link válido parecer inválido.
- Testes: fila 27, entrar 9, contexto 30, regressão completa do CI verde em cada SHA mesclado.
- Próximo: fechar #238 e #240 como substituídos (pedir ao Gus/Marcel, PRs do Marcel).

**30/11/2026 | Claude | Lote 2: telas do assistente (atrás da flag)**
- Arquivos: `src/app/(abas)/hoje/assistente.tsx` (contar, revisar com uma chave por mudança, aplicar, Desfazer tudo, "Isso resolveu?"),
  `src/app/(abas)/hoje/memoria.tsx` (ver, acrescentar, apagar), `src/dados/assistente.ts` (entender, executor, memória, retorno),
  `src/dados/regras/assistente/dia.ts` (o dia que o planejador vê; a IA recebe só ref, título e origem), `src/dados/regras/assistente/revisao.ts`
  (do pedido à revisão; plano e atividade viram observação até o executor ligá-los); atalho "Assistente" no Hoje só com a flag.
- O executor reaproveita `useTarefas`, `useCompromissos` e `useCompras` (fila, RLS e Desfazer de sempre); memória, registro e retorno são RPCs online da v190.
- Migrações: nenhuma. Produção: nada (a flag continua desligada para todos).
- Testes: Jest `assistente-revisao` (7 casos) e os 25 anteriores do assistente verdes; tipos e lint sem erro novo.
- Riscos: layout novo precisa do ok do Gus antes do merge (AGENTS.md).

**03/12/2026 | Claude | Reabertura do homya.app e lote C1: o Homya como conector da IA da pessoa (DEC-M-015)**
- Reabertura: a manutenção eram duas coisas no Cloudflare (conta do Marcel): a Route `homya.app/*` do Worker `homya-manutencao` e a
  variável de build `EXPO_PUBLIC_H1_MANUTENCAO=true` no Worker `homya-app` (o app publicado bloqueava todo mundo sem o Worker de
  manutenção na frente). O Gus trocou a variável para `false`, refez o build e tirou a Route (03/12 ~01:37Z); conferido no bundle publicado.
  Sobra inofensiva: a aplicação do Zero Trust Access em `homya.app/acesso-homya`.
- Decisão (Gus, 03/12): Homya 2 dentro do Homya 1, só para contas escolhidas, no banco atual com prefixo `h2_`; a IA da pessoa
  (Claude, ChatGPT, Gemini) orquestra blocos prontos. Nada do PR #328 nem do banco `homya-2`.
- Arquivos: `supabase/functions/homya-mcp/` (MCP Streamable HTTP sem estado; 7 blocos em `blocos.ts`), `src/dados/homya2.ts`,
  `src/app/(abas)/eu/homya2.tsx` (Seu perfil › Homya 2), `src/app/oauth/consent.tsx` (tela de permissão do OAuth), migração v191 (`h2_registro`).
- Login da IA: OAuth 2.1 do próprio Supabase Auth (registro dinâmico de cliente, PKCE); o token é da pessoa, então o RLS de sempre vale.
  A gravação do conector é no servidor (não há aparelho nem fila); o app relê ao abrir.
- Testes: Jest `homya2-blocos` (16); pgTAP `111_homya2_registro` (11) e banco local 337/337; ponta a ponta local com Deno + Supabase local:
  sem login 401 com a descoberta, conta sem flag 403, os 7 blocos (criar, concluir com a próxima da repetição, compras sem repetir, contas).
- Para ligar em produção (ok do Gus): aplicar v191; publicar a função `homya-mcp`; no painel do Supabase, Authentication › OAuth Server
  (ligar, caminho `/oauth/consent` em homya.app, registro dinâmico); ligar `homya_2` nas contas do Gus e do Marcel; layout aprovado e merge.
- Produção (ok do Gus, 03/12 01:49Z, "só a conta marcel.hrzn"): v191 APLICADA pelo MCP; função `homya-mcp` v2 publicada (sem login 401 com a descoberta);
  flag `homya_2` ligada só na conta do Marcel.
- Revisão do Codex (3 achados) corrigida antes do merge: a IA escolhe a casa (`ver_casas` e o campo `casa`, cabeçalho `x-casa`; com 2 ou mais
  casas nunca adivinha), `ver_dia` com compromissos anuais e de vários dias e `ver_contas` com a vigência do app; `homya-mcp` v3 publicada.
  PR #329 mesclado (a6f4239) com a regressão completa verde.
- OAuth Server ligado pelo Gus (03/12 ~02:08Z; o botão do painel não responde no Firefox). Conferido em produção: descoberta, registro dinâmico,
  `/authorize` levando a `homya.app/oauth/consent`, e no homya.app publicado o pedido fica guardado enquanto a pessoa entra.
  Sobra: o cliente de teste "Teste do conector (apagar)" em Authentication › OAuth Apps.
- Riscos: o token OAuth vale como o da sessão (o Supabase ainda não tem escopos próprios); a IA só alcança o que os blocos expõem,
  mas quem guarda o token é o app da IA. Mitigação: só contas com a flag, registro do que foi feito, desconectar na hora.

**03/12/2026 | Claude | Lote C2: o conector com mais leituras, editar e apagar, hábitos, metas, rotina e renda**
- Origem: o teste do Gus com o ChatGPT (03/12 ~03:00Z): leituras e conexão funcionando; faltavam perfil, anotações, agenda por período,
  tarefas feitas, editar e apagar, respostas estruturadas e os módulos pessoais. Escopo escolhido pelo Gus no cartão (03/12 03:01Z): "Tudo, com hábitos e metas".
- Blocos novos (24 no total): `ver_perfil`, `ver_periodo` (até 31 dias), `ver_tarefas` (abertas ou feitas), `ver_anotacoes`, `buscar`, `ver_habitos`,
  `ver_metas`, `ver_rotina`, `ver_renda`; destrutivos com `confirmado=true`: `editar_tarefa`, `apagar_tarefa`, `editar_compromisso`, `apagar_compromisso`,
  `editar_anotacao`, `apagar_anotacao`, `tirar_da_lista`. Toda leitura devolve `structuredContent` com `outputSchema`.
- Regras: só muda ou apaga o que a pessoa criou (a mesma regra do app); hábitos, metas, rotina, renda e contas são só lidos (nada de dinheiro);
  a descoberta dos blocos é o próprio `tools/list`. Sem migração (o `h2_registro` já aceita tasks, events, shopping_items e notes).
- Textos: `public/conectar-ia.html`, `public/privacidade.html#ia-conectada` e `lojas/diretorios-ia/` (ficha, tabela dos blocos e 3 casos de teste novos).
- Testes: Jest `homya2-blocos` 36 (paridade com `ehHabito`, `tipoDoDia` e `linhaDoDia` do app); ponta a ponta local (Deno + Supabase local) dos 24 blocos,
  incluindo recusa sem `confirmado` e recusa de apagar a tarefa de outra pessoa.

**03/12/2026 | Claude | Visual premium da área do Homya 2**
- Decisões: DEC-M-017 (visual próprio, só escuro; atualiza a ADR 0005 nesse ponto).
- Arquivos: `src/app/(abas)/h2/` (Hoje, Minha vida, Planejar, Perfil e o layout com a flag), `src/components/h2/` (Orbe, TelaH2, MenuH2),
  `src/tema/h2.ts`, `TemaH2` em `TemaProvider.tsx`, `src/dados/regras/h2.ts`; Seu perfil › Homya 2 agora abre `/h2`. PR da branch `claude/project-thread-si4vn5`, sobre o #329.
- Migrações: nenhuma. Testes: `__tests__/h2-regras.test.ts` e o AA do tema em `__tests__/tokens.test.ts`; prints no PR.
- Próximos passos: ligar os estados da forma da IA ao que a IA conectada está fazendo (registro h2_registro), e o tema claro se o Gus pedir.

**03/12/2026 | Claude | Chat com a IA do Homya dentro da área do Homya 2**
- Origem: o Gus quer usar a IA dentro do Homya. Nenhuma IA deixa outro app usar a assinatura da pessoa, então a IA é paga pelo Homya, curta e com teto.
- Decisões: DEC-M-018 (Haiku 5.5 no dia a dia e Sonnet 5.5 na revisão semanal; cartão do Gus 03/12 03:31Z). Preços conferidos 03/12: Haiku US$ 0,10/0,50 por MTok;
  estimativa ~US$ 0,003 por mensagem (~US$ 0,90/mês com 10 mensagens por dia).
- Arquivos: `supabase/functions/homya-mcp/chat.ts` (conversa pura, propostas, resumo do cartão, custo), `executar.ts` (o executor dos blocos, agora dividido entre o conector e o chat), rota `/chat` em `homya-mcp/index.ts` (contexto lido pelos
  blocos ver_perfil, ver_rotina, ver_habitos, ver_metas e ver_dia; aplicar e desfazer; livro de custo da v190), `src/dados/chatH2.ts`, `src/app/(abas)/h2/conversa.tsx`;
  o botão do Hoje do Homya 2 abre o chat. Bloco `criar_habito` só no chat, aplicado no app pela fila (useHabitos).
- Migrações: nenhuma (usa `assistente_ia_reservar`/`reconciliar` da v190). Segredo novo: `HOMYA_CHAT_ANTHROPIC_KEY` (o assistente congelado segue sem IA).
- Testes: Jest `h2-chat` (13); `deno check` da função; prints com a função simulada em `/mnt/project-files/homya2-chat/` (projeto).
- Produção (ok do Gus, 03/12 03:42Z, "quando terminar pode aplicar tudo"): layout aprovado pelo Gus (cartão, 03:40Z); segredo colado pelo Gus (03:42Z);
  PR #336 mesclado; `homya-mcp` v7 publicada da main (03/12 ~04:20Z). No Hoje do H2, o botão do chat fica acima do link da IA conectada (#334).
- Pendências: a primeira conversa de verdade na conta com a flag (confere a chave); revisão semanal com Sonnet (próximo lote); limite por dia se o custo pedir;
  se a resposta do "Aplicar" se perder e a pessoa tocar de novo, pode criar em dobro (o chat é só online; uma chave de idempotência pediria migração).

