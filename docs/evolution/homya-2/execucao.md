# Homya 2.0: documento vivo de execução

> Estado operacional do Homya 2.0. **Ler primeiro** em toda sessão, depois [mvp.md](mvp.md). Especificação oficial: [especificacao.md](especificacao.md)
> (a seção 20 prevalece). Decisões de arquitetura: ADRs 0005 a 0007 em [docs/product/decisoes](../../product/decisoes/README.md).
> Atualizar ao fim de cada lote, no formato abaixo; não marcar como feito o que só foi planejado; citar SHA, PR, run e evidência.
> O registro do Lab de 29/11 está arquivado em [historico-lab-29-11.md](historico-lab-29-11.md).

## Estado em 30/11/2026
- **Marco:** 1 (auditoria curta e escopo congelado) concluído (#293 mesclado 30/11); marco 2 (MVP utilizável) começa no lote 1.
- **Responsável técnico:** ChatGPT, substituindo Claude (Marcel, 30/11/2026). Decisor: Gus; Marcel também aprova layout e banco (AGENTS.md).
- **Hospedeiro:** dentro do app atual, por flag por conta (Gus, 30/11 09:17Z, ADR 0005).
- **IA:** Claude (API da Anthropic), teto US$ 15/mês com corte automático (Gus, 30/11 09:16Z). Chave ainda não criada: até lá, adaptador simulado.
- **Produção:** v190 aplicada (Gus, SQL Editor, 30/11 ~09:40Z, conferida por consulta: 3 tabelas, 7 funções, RLS ligado, anon sem acesso) e função `assistente` v1 publicada
  (30/11, sem chave: só o intérprete local responde; sem login devolve 401). Nenhuma conta tem a flag ainda, então nada aparece para ninguém. Nenhum dado real usado.
  A v190 não está no histórico de migrações do banco (foi pelo SQL Editor); não usar `migration repair` sem decisão.
- **Prontidão do MVP:** 0 de 15 itens validados ([mvp.md](mvp.md)); 12 em execução. Falta: ok do layout do lote 2, compras com pesquisa real, IA real, gates.

## Próximo passo
- PR #298: [revisão Gemini e composição modular](revisao-gemini.md) e [inventário](inventario-capacidades.md). Direção aprovada por Marcel; reconciliar D-01/D-03 com controles de produto existentes antes de produção. Não ativar flag nem migrar banco nesta etapa.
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

**30/11/2026 | ChatGPT | Lote de fundação modular e segurança (PR #298)**
- Coordenação técnica transferida por Marcel; AGENTS atualizado. Inventário e decisão modular registrados. Lote inclui validação de datas reais e classificação de ferramentas por propriedade própria, com testes de regressão e catálogo atualizado.
- Verificação: análise estática via conector GitHub; comandos locais context/impact/docs:sync/verificar indisponíveis nesta sessão. CI do SHA final pendente de conferência; não marcar gates validados nem mesclar antes de verificações aplicáveis.
- Sem migração, deploy ou ativação. Próximo: catálogo executável derivado do contrato, recorrência e horários com paridade manual; resolver idempotência e autorização de revisão antes de ampliar; gateway Gemini após confirmar schema, preços e limites.


**30/11/2026 | ChatGPT | Lote de catálogo e autorização local (PR #298)**
- CI do lote anterior confirmado no SHA 45ea304: Testes 46482684593, Banco 46482683925, Planos banco descartável 46482684483, Documentação 46482684039, todos concluídos com sucesso.
- Disponibilidade de ferramentas centralizada no contrato: seis executáveis, duas planejadas; revisão e executor consultam o mesmo catálogo. Proposta local guarda argumentos canônicos e escopo (pessoa, casa, dia), recebe apenas IDs aprovados, recusa IDs desconhecidos/duplicados, consome antes de gravar e bloqueia execução concorrente. Desfazer protegido contra segunda chamada; memória vencida filtrada no envio.
- Seis testes de regressão sintéticos no assistente-revisao. Sem mudança visual, banco ou deploy. Limitação: proteção local por instância; idempotência durável entre aparelhos e revalidação de alterações concorrentes dos registros continuam pendentes de desenho/teste. Não tratar como fronteira de segurança do servidor.
- Comandos locais indisponíveis via conector; conferir CI do SHA final e regressão completa antes de merge. Próximo: parâmetros tipados de recorrência/horários da tarefa, paridade com colunasDe, revisão legível; depois gateway Gemini. Manter a flag desligada.


**30/11/2026 | ChatGPT | Lote de composição temporal e preparação do gateway (PR #298)**
- Frente A: contrato aditivo v1 para criar tarefa com recorrência por intervalo de dias (1–90), semanal (0–6, sem duplicatas), mensal (1–31 ou último), horário final, aviso e validade; schema da IA atualizado. Conversão pela mesma formDe/colunasDe/useTarefas, resumo mostra primeira ocorrência real e parâmetros aprovados. Sem checklist, escala relativa ou duração de compromisso neste lote. Não publicar Edge Function antes de alinhar cliente.
- Frente B: projeção explícita do contexto antes do fornecedor (descarta campos extras) e parser JSON comum validado por contrato; Anthropic preservado como transporte atual. Consultadas documentação oficial Gemini de saída estruturada, preços e grounding. Adaptador Gemini, seleção do modelo, benchmark e busca com fontes ainda pendentes; sem chave, chamadas reais ou ativação.
- Testes acrescentados ao contrato e revisão: combinações inválidas, limites, paridade manual, primeira ocorrência, JSON inválido e descarte de campos extras. CI anterior 7c1bc5f: Banco verde, Testes/Documentação/Planos cancelados por commits posteriores. Conferir SHA consolidado; não inferir sucesso.
- Sem alteração de banco ou produção. Comandos locais indisponíveis via conector. Próximo: validar CI, preparar transporte Gemini com limites de custo, depois expandir checklist/hábitos/planos. A alteração da frase de revisão exige validação visual antes de merge.


**30/11/2026 | ChatGPT | Lote Gemini e checklist (PR #298)**
- Transporte REST Gemini 3.8 Flash candidato inicial, opt-in via ASSISTENTE_PROVEDOR=gemini, GEMINI_API_KEY e ASSISTENTE_GEMINI_PAGO=sim (confirmação operacional de modalidade paga, não valida faturamento no Google). Anthropic continua padrão até decisão e ativação autorizadas. Schema traduz const em enum; saída passa pelo mesmo contrato; nenhum grounding neste lote. Timeout 20 s, um candidato, sem retry Gemini, reserva vigente preservada sem recibo; tokens de pensamento incluídos. Tarifa conservadora de janeiro/2027 (US$1,50/7,50 por milhão entrada/saída) segundo https://ai.google.dev/gemini-api/docs/pricing consultada em 30/11. Não há garantia de teto externo absoluto se o custo real superar a reserva; validar limites e benchmark antes de ativar.
- Checklist de até 12 passos, com validação e exibição na revisão, gravação pelo formulário existente e IDs gerados no executor. Cinco novos testes sintéticos de contrato, transporte e passos; nenhum pedido real nem dado pessoal enviado.
- CI anterior 7c9f897: Banco verde na consulta inicial; outros três em execução. Verificar SHA final. Comandos locais indisponíveis; sem migração, deploy, segredo ou ativação. Próximos passos: resolver CI, benchmark sintético com chave autorizada, grounding separado e integração de hábitos/planos; reconciliar D-01/D-03 e ADR antes do merge.


**30/11/2026 | ChatGPT | Lote de economia de contexto (PR #298)**
- Seleção lexical local de memória, normalizando acentos e palavras comuns, priorizando chave sobre valor, filtrando vencidos e limitando a seis fatos. Sem chamada de IA para seleção. Dois testes sintéticos; limitação: não entende sinônimos ou necessidades implícitas, avaliar falsos negativos no dogfooding; não usar memória como única fonte de restrições de segurança.
- Custos: Gemini 3.8 Flash tem tier gratuito com limites e uso de conteúdo para melhoria de produtos; modalidade paga recomendada para dados pessoais. Tarifa Standard até 31/12/2026: US$0,75/3,75 por milhão de tokens entrada/saída; a partir de 01/01/2027 US$1,50/7,50. Fonte https://ai.google.dev/gemini-api/docs/pricing.md consultada 30/11. Nenhuma chamada real, chave ou cobrança iniciada. Operações determinísticas não devem chamar Gemini; não antecipar pesquisa em cada pedido.
- CI cffa471 na consulta: Banco 46513264211, Planos 46513264350 e Documentação 46513264102 verdes; Testes 46513264131 em andamento. Novo SHA exige verificação. Comandos locais indisponíveis pelo conector. Sem merge, migração, deploy ou ativação; próximas frentes hábitos, planos e pesquisa controlada.


**30/11/2026 | ChatGPT | Lote de integridade temporal e preparação de hábitos (PR #298)**
- CI de 26b0e10 confirmado: Documentação 46514086021, Planos 46514086183, Testes 46514086181 e Banco 46514085974, todos concluídos com sucesso.
- Tarefa com início e fim persistidos em opts.e usa duração real no planejador; sem fim válido mantém estimativa de 30 min. Reagendamento preserva horário no adiamento e duração ao mover; valida erroDaTarefa e data efetiva de colunasDe, recusa tarefa fechada/sem permissão via podeMudar. Três testes adicionados. Não resolve duração de compromisso nem todas as regras de projeção/adiamento de recorrências (IA-024/030); não alterar regra automaticamente.
- Frente hábitos: mapeados montarHabito, useHabitos.criar e FormHabito. Primeira fatia recomendada: hábito genérico (frequência e meta), corrida (dias ou km semanais), contador e métrica numérica, privados por padrão. Reutilizar montagem e gravação, limite MAX_ATIVOS/meusAtivos e agenda existente; não expor parâmetros que o tipo não suporta. A RPC assistente_registrar da v190 aceita lista fechada de sete intenções e rejeita criar_habito; adicionar nova intenção exige migração aditiva e teste pgTAP antes de ligar a ferramenta, preservando histórico e permissões. Não inserir uma intenção falsa nem omitir registro para contornar isso. Nenhuma ferramenta de hábitos habilitada neste lote.
- Orçamento não alterado: US$15/mês global configurado no código, proposta de US$5 ainda não aprovada explicitamente. Sem chave ou cobrança.
- Comandos locais indisponíveis; conferir CI do SHA final e regressão antes de merge. Sem deploy, migração ou ativação. Próximos: preparar migração aditiva para ampliar o registro de intenções após aprovação; integrar hábitos e pesquisa com fontes, manter gates e sincronização de versão cliente/servidor.


**30/11/2026 | ChatGPT | Lote de orçamento pessoal (PR #298)**
- Marcel aprovou expressamente a redução do orçamento global para US$5/mês em resposta à recomendação anterior. tetoMicro centraliza o máximo de 5.000.000 microdólares; limites configurados podem reduzir, mas não elevar; valores inválidos bloqueiam reservas, teto individual não excede global. O fallback local permanece. O orçamento cobre reservas internas, não é garantia absoluta da fatura Google (custo observado acima de reserva continua contabilizado). Oito casos de teste adicionados.
- D-01 do MVP, revisão Gemini e catálogo atualizados; decisão histórica de US$15 preservada no histórico. Sem alteração de segredo, faturamento ou função de produção. Aplicar nova versão apenas com gates e publicação autorizada.
- CI e1af81a na consulta inicial: Banco 46526820757 verde; Testes 46526820806, Documentação 46526820765 e Planos 46526820742 em andamento. Conferir SHA final; comandos locais indisponíveis.
- Marcel autorizou continuidade; preparar integração e migração aditiva de hábitos. Execução em produção continua sujeita ao controle AGENTS (Gus). A geração de migração requer CLI/local descartável, indisponível pelo conector; não alterar migração v190 aplicada nem contornar allowlist. Sem migração, merge, deploy ou cobrança neste lote.


**30/11/2026 | ChatGPT | Lote paralelo de painel financeiro e hábitos (PR #298)**
- Marcel aprovou painel financeiro, alertas 50/80/90/100% e lotes maiores. Criadas regras puras consumo.ts (saldo, média, projeção, faixa, validação e deduplicação de aviso por faixa) e habitos.ts (adaptação de frequência, corrida, contador e medida para montarHabito, privacidade por padrão); 11 casos de teste em assistente-capacidades.test.ts. Sem exposição de intenção nova, sem tela funcional ou alertas ativos ainda.
- [Próxima migração conjunta](proxima-migracao-assistente.md): SQL candidato de leitura agregada somente por service_role e owner da sessão, manutenção da allowlist de registro e roteiro de pgTAP, integração, alertas e gates. Não é migration aplicada. Nenhuma consulta ao banco de produção.
- CI ab5bd00: Banco 46527322618, Documentação 46527322828, Planos 46527322901 verdes; Testes 46527322790 em andamento na consulta inicial. SHA consolidado precisa ser validado.
- Ambiente atual sem CLI Supabase e sem resolução DNS do GitHub para checkout local (verificado); conector de arquivos disponível. Não gerar/aplicar migração sem ambiente descartável e gates. Orçamento US$5 no código; configuração externa Google ainda precisa ser feita pelo titular. Não interpretar a autorização de desenvolvimento como publicação em produção.
- Próximas frentes: validação CI, integrar consulta e hábitos após migração local, conectar planos existentes, benchmark Gemini e pesquisa. Priorizar fluxo completo de dogfooding, sem adiar MVP por histórico/gráficos avançados.


**30/11/2026 | ChatGPT | Diagnóstico do ambiente e correção do CI**
- A pedido de Marcel, acesso Supabase verificado diretamente no projeto homya-app (somente SELECT de metadados): private.ai_usage e assistente_registrar existem; assistente_ia_consumo ainda não existe; timezone UTC. Projeto ativo saudável. Sem leitura de dados pessoais ou alteração de produção. Não é bloqueio de conexão ou SQL. Se houver erro real de SQL que exija intervenção, enviar consulta exata e instruções de execução ao titular.
- CI 78a5ea3: Banco 46528633267 e Planos 46528633305 passaram; Documentação 46528633271 e Testes 46528633254 falharam no docs:check por arquivo-sem-funcionalidade de consumo.ts e habitos.ts. Catálogo corrigido no ee3316c, sem afrouxar validação. Regressão deve ser concluída no novo SHA; falhas de testes posteriores ainda podem aparecer.
- Verificação real do ambiente: git disponível; supabase, docker e psql não encontrados; git ls-remote falha com DNS github.com. Banco remoto acessível não é ambiente descartável. Não usar SQL Editor de produção para substituir pgTAP local ou pular migrações versionadas. Usar CI com banco descartável para validação da futura migração, após gerar o arquivo pelo procedimento do projeto. Nenhuma intervenção manual de SQL necessária neste momento.


**30/11/2026 | ChatGPT | Lote paralelo: desbloqueio de migração e painel de consumo**
- CI 0cb7282 aprovado: Banco 46530458975, Planos 46530458979, Documentação 46530459130, Testes 46530458954.
- Ambiente confirmado via shell: git ls-remote não resolve github.com; CLI Supabase, Docker e psql ausentes. Alternativa criada: candidato SQL e 12 pgTAP em scripts/banco/candidatos/; workflow Assistente - candidato de migração gera arquivo com CLI 2.58.5 (v191), sobe banco local, roda pgTAP integral e gera tipos, publica artefatos para revisão. Sem produção, segredos ou push automático. Primeiro run 46534041043 iniciou; novos commits cancelam runs intermediários. Conferir SHA consolidado e artefatos; só depois incorporar migration/teste/tipos e remover candidato temporário. Revisar versão v191 antes de incorporar.
- Frente financeira: rota estrita {acao:consumo} no gateway autenticado/flag usa somente user.id e service_role; retorna agregado e teto efetivo, sem chamada ao provedor. Leitura cliente validada e painel na tela Assistente com consumo, saldo, projeção, média, reservas, falhas, bloqueios e tokens; dados isolados por conta. Mostra faixa de alerta ao consultar e motivo de fallback quando reserva recusada. Teste de corpo estrito. Alertas persistentes/push ainda não implementados. Sem dados reais até RPC existir; revisão visual pendente, sem aprovação de layout presumida.
- Frente planos: localizado src/dados/planosPessoais.ts: listarPlanosPessoais verifica conta antes/depois, operacaoPlano e enviarOperacaoPlano usam fila privada e invalidam Hoje. Pausar usa status com from/to e revisão esperada; desfazer assíncrono precisa tratar erro e troca de conta antes de habilitar. Atividades usam operacaoExcecao e versão diária. Não ativadas. Frente hábitos: SQL candidato amplia allowlist; próximo integrar contrato/executor depois do teste.
- Sem merge, deploy, migração em produção ou chamada Gemini. Priorizar completar candidato, conectar hábitos/planos com aprovação e benchmark sintético. Não pedir SQL manual sem falha de acesso real.


**30/11/2026 | ChatGPT | Lote de conclusão de v191 e hábitos**
- CI ac467b9: Banco 46534352413, candidato 46534352386, Documentação 46534352419, Planos 46534352502, Testes 46534352390 aprovados. Job 142256376296 executou integralmente banco descartável (15 arquivos, 338 testes, PASS), CLI 2.58.5 gerou supabase/migrations/20261130231203_v191_assistente_consumo_habitos.sql e diff de uma linha em banco.tipos.ts. SQL/pgTAP copiados do SHA testado; tipos resultantes correspondem ao diff e blob 3ddcba9. Cópias temporárias removidas, workflow ajustado para validar migração versionada em rascunho; CI Banco integral ao marcar pronto. Branch estava 73 commits à frente/0 atrás da main na consulta anterior ao lote.
- Criar_habito integra contrato v1 (validação fechada compartilhada), schema dos fornecedores, revisão (meta/unidade/período/dias/valor inicial e Só eu), executor useHabitos.criar com MAX_ATIVOS/meusAtivos e contagem das criações no lote. Sete ferramentas executáveis de nove; frequência, corrida, contador, medida. Rejeita campo desconhecido, horário não suportado, dias incompatíveis, valor inicial ausente. Dois testes novos além dos casos de paridade já existentes. Não há agendamento automático ou vínculo de tarefas neste lote. Necessário alinhar migração, cliente e gateway antes de ativação. Sem chamadas de IA reais.
- Planos: análise confirmou resposta privada ok/recusada/incerta e desfazer assíncrono; não habilitar pausa/atividade até implementar tratamento de estado incerto e inversão confirmada sem falso sucesso. Próxima fatia deve usar as operações existentes, não reescrever planos.
- Pendências críticas para dogfooding: CI final do lote e regressão pronta, aprovação visual, finalizar planos e pesquisa com fonte permitida, benchmark real com chave paga, conferir segurança e privacidade (G-SEG), ativar flag após autorização. Manter foco no MVP, não iniciar melhorias secundárias. Sem migração/deploy/merge em produção, sem SQL manual necessário.


**01/12/2026 | ChatGPT | Lote de pausa de plano e execução segura (PR #298)**
- CI 3d20e71 confirmado: Banco 46547526999, candidato 46547527040, Planos 46547527019, Documentação 46547527030 e Testes 46547527074 verdes. Branch sem atraso frente à main na consulta inicial.
- Pausa de planos ativos integra referências efêmeras e revisão esperada, apenas em pedido que menciona plano/programa/rotina. Até oito planos ativos; IDs e revisão locais. Executor usa listarPlanosPessoais/operacaoPlano/enviarOperacaoPlano, RPC privada com from active/to paused e inversa; sem apagar histórico, não altera programação. Oito ferramentas executáveis de nove. Atividade.reagendar ainda planejada: exige integrar exceções diárias e duração real. Não afirmar que planejamento completo de planos está disponível.
- Desfazer do lote aguarda operações privadas e exibe erros; confirmação incerta da pausa interrompe restantes, orienta verificar plano, sem retry automático. Sessão verificada antes das operações e desfazer; tela remontada por conta. Gravações usuais continuam otimistas pela fila, não equivalem a confirmação durável. Limitação: RPC status compara revisão e estado, não versão independente de status (ABA ainda possível); usuário deve conferir se houve alteração concorrente. Sem teste e2e novo de desfazer assíncrono neste lote.
- Fallback local e servidor identificam pausa explícita e “comprei X” por título inequívoco e referência conhecida, perguntam se ambíguo ou ausente. Dois testes novos de revisão/fallback e expectativa existente atualizada; sem chamada IA necessária nesses cenários. Sono fora de 0–24 não gera intenção inválida.
- Próximos bloqueios, sem ampliar escopo: CI consolidado; atividade diária via exceção existente; pesquisa permitida com fontes e custo; benchmark Gemini com chave paga; revisão visual e G-SEG/G-MVP; autorização de produção para v191, função, merge e flag. Sem migração, publicação, cobrança ou alteração de produção neste lote. Não solicitar SQL manual sem necessidade.


**01/12/2026 | ChatGPT | Lote de atividades e contenção de custos**
- Atividades do plano projetadas pelo módulo privado entram no cálculo local quando há intenção de replanejar hoje: duração real conhecida, revisão e versão da exceção, sem vínculos, registradas, feitas, puladas ou condicionadas. Não enviar IDs/metadados de plano ao provedor. Executor usa operacaoExcecao/enviarOperacaoPlano, alteração somente hoje e desfazer pela versão seguinte, restaura exceção anterior ou programação original. Se não couber hoje, mostrar orientação sem pular nem transferir automaticamente; duração desconhecida e leitura incompleta sinalizadas. Não inventar versão mínima. Nove ferramentas no catálogo executável (atividade: ajuste de hoje, não adiamento entre dias). Dois testes de revisão de atividade.
- Revisão de compra mostra quantidade; memória mostra validade. Atalho pedidoSemIA antes da reserva no gateway para compra concluída ou pausa com título inequívoco; pedidos ambíguos/compostos não usam atalho. Fallback continua para sono/imprevisto e demais frases reconhecidas, mas não significa que toda frase reconhecida evita cobrança quando o modelo está ativo. Teste adicional.
- Pesquisa: documentação oficial https://ai.google.dev/gemini-api/docs/google-search e /docs/pricing consultada 01/12: Gemini 3+ cobra por consulta efetivamente executada, não por solicitação; metadados de consultas podem omitir buscas intermediárias faturadas. Cota paga anunciada de 5.000 consultas mensais compartilhadas, depois US$14/1.000. Não usar contagem de groundingMetadata.webSearchQueries como recibo de cobrança nem afirmar teto absoluto. Grounding permanece desligado; próxima entrega deve separar pesquisa explícita, sem contexto pessoal, apresentar fontes e sugestões exigidas nos termos, contabilizar reserva conservadora e conferir faturamento externo antes de ativar. Sem chamada real. Evitar mudança de modelo sem benchmark.
- Sem alteração de produção ou nova migração. CI consolidado precisa passar, aprovação visual, pesquisa com fontes, benchmark Gemini, G-SEG e G-MVP seguem no caminho crítico. Sem SQL manual necessário.


**01/12/2026 | ChatGPT | Lote de estabilização e fluxo de problema aberto**
- CI 0c966da: Banco 46623602798, Planos 46623602783 e candidato 46623602832 verdes. Testes 46623602680 falhou no lint do job 142559607422 (sonarjs/no-unenclosed-multiline-block em assistente.ts linha 183). Corrigido com chaves explícitas no bf087cc; não afrouxar lint. Documentação ainda pendente na consulta inicial. Validar SHA final, não assumir regressão verde.
- Orientar: intenção exclusivamente informativa, resumo até 400 caracteres, até três possibilidades e 1–5 passos de até 220 caracteres; schema e contrato fechado; revisão separada das operações e aviso sem pesquisa externa confirmada. Excluída da lista de intenções gravadas; não exige migração. Dois novos testes sintéticos. D-03 e ADR 0006 reconciliados com revisão Gemini aprovada. Aprovação visual pendente.
- Benchmark scripts/assistente/benchmark.ts: oito cenários fictícios, mesmo corpo/parser/custo do gateway, sem Supabase, sem dados da conta, sem retry, interrompe na primeira falha, imprime só status/latência/estimativa. Requer Deno e chave paga de teste configurada fora do Git/Chat, HOMYA_BENCHMARK_PAGO=sim, teto externo conferido. Estimativa interna máxima planejada de reservas US$0,48 (não garante fatura); usar projeto isolado e não executar sem autorização financeira. Script não executado neste lote.
- Documentação oficial conferida 01/12: https://ai.google.dev/gemini-api/docs/pricing (Gemini 3.8 Flash Standard: US$0,75/3,75 por MTok até 31/12, US$1,50/7,50 desde 01/01/2027, tarifa conservadora já configurada); https://ai.google.dev/gemini-api/docs/google-search (consultas intermediárias podem não aparecer nos metadados); https://ai.google.dev/gemini-api/docs/terms (grounding tem retenção de 30 dias, restrições de uso/armazenamento e exibição associada de sugestões). Não reutilizar resultados em memória/ações automaticamente. Grounding não implementado neste lote: separar pesquisa explícita, confirmar custo e exibir conforme termos antes de ativar. Mantém M-11 pendente, não declarar pesquisa concluída.
- Próximos gates: CI consolidado, benchmark pago autorizado, pesquisa e M-12–14 mínimos, validação visual/segurança e publicação coordenada da v191/Edge/cliente/flag. Sem merge, migração, deploy, chave ou cobrança neste lote. Não pedir SQL manual sem falha comprovada.


**01/12/2026 | ChatGPT | Estabilização para benchmark e liberação**
- CI 1a512e3: Banco 46624812719, candidato 46624813040, Planos 46624812810 e Documentação 46624812699 verdes; Testes 46624812848 falhou no tsc (benchmark.ts importava .ts e Deno fora do ambiente Expo). Script movido para scripts/assistente/benchmark.mts, separado por extensão do include do tsconfig; workflow dedicado verifica Deno e executa benchmark apenas no evento de etiqueta benchmark-gemini-autorizado no PR #298, branch interna exata, checkout do SHA, sem credencial persistida, chave de teste em secret HOMYA_GEMINI_BENCHMARK_KEY. Não roda por push, nem chama produção. A chave não é solicitada no chat e o conector não oferece configuração de segredos. Titular precisa configurar projeto Google pago/limite externo, adicionar secret de benchmark e autorizar disparo único. O benchmark ainda não executado.
- M-14 mínimo: aviso antes do envio ao Gemini, opção explícita de IA ou modo local; sem IA não envia texto ao gateway (pode consultar módulos privados existentes no Supabase); gateway exige usarIA === true, Gemini pago explicitamente configurado e modelo permitido; padrão local, sem provedor legado ativo, contexto acima do limite rejeitado antes da reserva. Termos oficiais consultados 01/12: https://ai.google.dev/gemini-api/docs/terms (uso profissional/de desenvolvimento, maiores de 18 anos, sem aconselhamento médico, retenção limitada de conteúdo pago para segurança); https://ai.google.dev/gemini-api/docs/google-search (consultas intermediárias não contabilizáveis pelo retorno). Benchmark é desenvolvimento sintético; avaliar conformidade antes de disponibilizar produto a terceiros. Não prometer anonimização, uso clínico ou pesquisa externa confirmada.
- Pesquisa Google permanece desligada; M-11 ainda pendente. Não tratar resultado sem fonte como pesquisa. A prioridade é obter regressão verde, validar benchmark e autorizar publicação; não adicionar features secundárias nem iniciar novo lote enquanto CI consolidado estiver pendente. Revisão visual e G-SEG/G-MVP permanecem; sem produção, deploy, chave ou gasto neste lote.


**01/12/2026 | ChatGPT | Prova pessoal de assinatura própria**
- Marcel aprovou testar seu próprio plano ChatGPT. Documentação oficial: https://developers.openai.com/siwc/quickstart ; https://developers.openai.com/cookbook/articles/sign-in-with-chatgpt ; https://openai.com/policies/sign-in-with-chatgpt-terms/ ; https://developers.openai.com/siwc/token-sharing-open-source/preview-limitations . Projetos pessoais locais podem usar o fluxo oficial com assinatura elegível; app comercial hospedado precisa de aprovação https://openai.com/form/sign-in-with-chatgpt-interest/ . DevKit licença não comercial, SDK não incluído no repositório nem bundle publicado. Tokens persistidos somente em dispositivo sob controle do usuário, sem transferência ao Supabase ou gateway compartilhado. Sem login por cookies, credenciais de outro cliente ou endpoints internos. A assinatura não concede acesso às conversas ou memória ChatGPT. Não cobrar pelo uso da assinatura via SIWC, respeitar limites e consentimento; nenhuma automação em background neste experimento.
- Prova Windows: scripts/assistente/chatgpt-local.mjs usa o SDK oficial @siwc/local instalado em pasta irmã, DPAPI CurrentUser com pipes; modo --teste valida intenção fictícia e --desconectar revoga; ponte local 127.0.0.1:8765 aceita somente localhost/127.0.0.1:8081, pareamento aleatório por sessão, corpo fechado, uma execução por vez, timeout, sem logs de conteúdo. SDK descobre modelos e aguarda resposta concluída; retorna somente contrato válido. Não inclui SDK no Homya nem solicita chave de API. Cliente dev-only em chatgptLocal.ts e revisão existente; sem fallback Gemini automático, flag/escopo/autorizações existentes preservados. Sem liberação de funcionalidades financeiras que ainda não estejam no contrato. Testes sintéticos da ponte, sem login ou cobrança.
- CI 41a4e26: Banco/Planos/Docs/Candidato verdes; Testes 46628248271, 1162 passaram e 3 falharam em fixtures antigas de atividade/plano sem revisão e aviso de adiamento. Corrigidas expectativas com metadados reais e teste negativo adicional. Validar novo SHA antes de merge. Não publicar nem alterar banco neste lote. Prova local ainda não executada em Windows ou conta real; exige Node 22.18+, DevKit oficial compilado e autorização do usuário. Teste sintético primeiro; integração completa com módulos reais depende da flag e v191 aplicadas sob autorização de produção. Não ampliar escopo para outros fornecedores até validar.


**01/12/2026 | ChatGPT | DEC-M-006 e início do catálogo Core**
- CI 6bcfb21: Banco 46647255184, Planos 46647255156, Documentação 46647255181, Testes 46647255151, Candidato 46647255335 e Ponte ChatGPT 46647255360 aprovados. Prova real Windows/assinatura não executada.
- Marcel aprovou arquitetura independente de fornecedor (Homya Core/Components/Connect/Workspace como responsabilidades, não serviços). Decisão registrada em catalogos/decisoes.yaml, arquitetura-core.md, MVP e ADR. IA conversa e propõe; Homya fonte de verdade operacional, componentes e executor. Sem importar automaticamente memória/histórico de fornecedor.
- Catálogo inicial v1 em ia.ts derivado dos mesmos schemas de intenção, inclui módulo/descrição/limites/tipo/ferramentas/revisão/schema. instrucoesCapacidades integra descrições ao prompt compartilhado ChatGPT/Gemini; duplicação reduzida. Dois testes de paridade e isolamento do retorno (nove ferramentas, orientação não executa). Contrato e executor preservados. Ainda não é descoberta remota nem MCP; não anuncia finanças/ações externas inexistentes. CI final pendente.
- Próximo: teste local fictício com assinatura (chatgpt-local.md), depois fluxo integrado autorizado, descoberta consultável e leitura mínima escopada, continuidade conversacional. MCP e conexão comercial de assinatura ficam para gates específicos, não atrasam primeiro uso. Sem alteração de banco, deploy, flag, cobrança ou autorização comercial. Sem acesso local ao checkout, validação via Actions.


**01/12/2026 | ChatGPT | Descoberta local e recorte operacional**
- CI 322448a: Banco 46650047917, candidato 46650048097, Planos 46650048190, Documentação 46650047926 e Ponte 46650047921 aprovados. Testes 46650047933 cancelado após novos commits; não declarar regressão aprovada.
- Ponte ChatGPT local agora disponibiliza GET /capacidades com mesmo Host/origem/pareamento; sem modelo, dado pessoal ou gravação. Cliente negocia manifesto completo, antes de POST /interpretar, que exige versão 1. Recusa catálogo divergente inclusive mesma versão com schema/limites alterados. Sem endpoint externo ou mudança no Supabase. Testes sintéticos de descoberta, versão antiga, autenticação e compatibilidade.
- Core consulta recorte de snapshot já autorizado no app: agenda, compras e planos; seletor lexical do pedido/título explícito, refs sem renumerar, nenhum ID real no payload. Ambos adaptadores compartilham o recorte e a revisão só resolve refs entregues ao modelo. Planejador mantém todos os itens localmente para preservar compromissos. Pedido aberto sem correspondência não envia todos os títulos. Preferências seguem seleção anterior. Não é autorização granular nem tool call de leitura; não contempla horários completos, finanças ou consultas arbitrárias. Dois testes de minimização e referência não compartilhada.
- Próximos passos: validar SHA consolidado, executar primeiro teste pessoal conforme chatgpt-local.md, completar continuidade conversacional e consulta solicitada pela IA com confirmação e escopo; priorizar uso pessoal, não iniciar MCP comercial. Sem publicação, migração, flag, segredo ou cobrança. Nenhum acesso local ao Windows; login real continua dependente do titular.


**01/12/2026 | ChatGPT | Consolidação documental DEC-M-006**
- Verificada lacuna: MVP, ADR 0006, arquitetura-core.md e catálogo de decisões registravam a aprovação, mas a documentação mestre ainda apresentava a v0.4 sem revisão explícita de precedência.
- especificacao.md atualizada: missão independente de fornecedor, seção 21 normativa para arquitetura/posicionamento, divisão Core/Components/Connect/Workspace, contextos, descoberta/composição, integrações, limites e sequência de entrega. Base histórica v0.4 preservada, revisão datada; seção 20 nos demais pontos, seção 0 continua delimitando escopo. AGENTS.md atualizado para orientar agentes futuros.
- Lote exclusivamente documental: sem alterar código, custo, permissões, escopo comercial, produção ou critérios de aceitação. Detalhes e evidências mantidos nos documentos específicos.


**01/12/2026 | ChatGPT | DEC-M-007 — início da reformulação**
- CI 141c1c7: Banco 46652784424, Planos 46652784519, candidato 46652784559, Documentação 46652784577 e Ponte 46652784444 verdes; Testes 46652784354 cancelado pelos novos commits, regressão não concluída. Nenhuma produção alterada.
- Auditoria inicial dirigida: revisao.ts concentrava montagem e controle de aprovação; controleRevisao.ts extraído, reexportação mantém consumidores. Corrigida referência órfã que podia virar compra e busca de apenas primeiro conflito rígido; todos os pares agora identificados. Testes negativos/3 conflitos. Próxima separação: executor/contexto/consumo e catálogo/adaptadores, respeitar Expo/Deno/Node. Não afirmar auditoria integral.
- Lacunas: formatarRelatoLacuna + JanelaLacuna + entrada na revisão, reutiliza mandarSugestao/feedback e fila já existentes (sem schema novo). Área e texto voluntário escrito do zero, prefixo fixo, 1000 caracteres, sem envio automático de conversa ou contexto. Identificado pelo canal de suporte; aviso de privacidade e envio solicitado, não entrega confirmada. Testes de formato; entrega real e visual pendentes; triagem/painel agregador futuros. Não confundir erro/limite/permissão com ausência de funcionalidade.
- DEC-M-007 registrada em especificação §21.6, MVP, AGENTS, catálogo de decisões e reformulacao.md. G-DADOS exige compatibilidade, preservação de IDs/recorrências/histórico/configurações, fixtures Homya 1, backup/restauração e rollback. Nenhuma migração, publicação ou alteração de dados feita; autorização visual/produção mantida. Próximo: CI consolidado, auditoria dos módulos Hoje/Agenda/Tarefas e prova pessoal, separar interfaces e casos de uso sem reescrita.

**01/12/2026 | ChatGPT | DEC-M-008 — padrão normativo de engenharia**
- Marcel autorizou Clean Code, SOLID pragmático, arquitetura modular e dependências necessárias, priorizando legibilidade por pessoas e qualquer IA. Criado docs/product/padroes/engenharia.md: fronteiras, dependências, tipos/validação, tratamento de erros/estados, dados, critérios de bibliotecas, G-CODIGO, documentação rastreável e aplicação gradual sem reescrita estética. Mantidos TypeScript strict, ESLint/SonarJS/hooks, Jest, pgTAP e CI por impacto; nenhuma biblioteca nova neste lote. G-CODIGO é checklist normativo, não workflow automático novo; conformidade do legado não foi auditada integralmente.
- Atualizados AGENTS.md, protocolo-ia.md, manutencao.md, README da base, arquitetura.md, reformulacao.md, especificacao.md §21.7, mvp.md e DEC-M-008. Fonte única de engenharia, referências curtas nos demais documentos.
- CI e4d998b: Banco 46654659952, Planos 46654659931, candidato 46654659815 e Ponte 46654659882 aprovados; Documentação 46654660349 e Testes 46654659899 falharam no mesmo gate documental (log 142667792729: símbolo criarControleRevisao no caminho antigo, JanelaLacuna sem classificação de módulo, controleRevisao.ts sem funcionalidade). Corrigidas as três referências nos catálogos de módulos e funcionalidades; regressão e novo CI ainda pendentes. Sem enfraquecer os gates. Sem alterações funcionais, migração, produção, despesas ou dependências neste lote.
