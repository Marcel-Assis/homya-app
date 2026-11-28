# Execução do lançamento pelo Codex — 28/11/2026

A candidata deriva da main `0bc2a1165e5ba2ecf7611c18c2ec89690d3d4c7d`. Este registro complementa o [handoff](handoff-codex.md) e documenta o estado verificado, sem mudar prioridades ou aprovações. Programas permanece congelado no escopo aprovado do vínculo com escala. O estado na main só muda depois do merge autorizado.

| PR | Head conferido | Situação |
|---|---|---|
| #260 | `efc2a88` | Merge simulado pelo ref do GitHub `99635e1` sobre a main. Migração v189 exclusiva do vínculo, sem alteração em produção nesta rodada. |
| #261 | `6acf84b` | Base direta `efc2a88`. Integração mantém v188/v189. A regressão adicional `ed17248` protege a segunda chamada de restauração antes da conclusão da primeira. |
| #262 | `cd844d8` | Integração local e complemento `feaf2bb` de transparência. A ficha candidata exige verificação de preço, privacidade, tracking, faixa etária e SDKs no binário. |
| #263 | `cb077f2` | Integração local e complemento `ebe141c` para os limites do Plano do mês. Preserva semântica de meta e testa igualdade no limite, excesso e zero. O Chromium renderizou o excesso em dois temas com dados fictícios. Aprovação visual pendente. [Claro](evidencias/f-005-light.png) · [Escuro](evidencias/f-005-dark.png) |
| #264 | `d27ee82` | Handoff integrado à candidata para continuidade. |
| #239 | `2ff81e2` | O ref não é ancestral da main consultada. Os três defeitos ainda eram observáveis no código ou em teste na base. Recuperamos os pontos pertinentes em `7d494a6` e `09801c2`. |
| #238 | — | Manter sem integração cega. Fechamento fica para quando se verificar no GitHub a substituição pelo lote L1. |

O ref de merge de cada PR comprova a combinação de código no momento observado. Serve como evidência de ancestralidade e compatibilidade textual, sem substituir o resultado do Actions. A API `api.github.com` retornou `CONNECT 403` antes de alcançar a origem. O estado atual dos checks, revisão e abertura/merge de PR continuam sem verificação via API. A tentativa de abrir o PR em rascunho também recebeu 403 do proxy. A validação local usa a candidata agregada e não altera os heads dos PRs de origem.

## Mudanças e evidências por lote

- **L1:** os testes de fila exercitam ACK tardio após troca de conta, compactação sem alterar o envelope em envio, 409 sem sucesso silencioso, persistência com falha e espera de restauração para chamadas concorrentes da mesma conta. Ainda faltam o contrato de idempotência de RPC (IA-085) e conflitos entre aparelhos (F-027). A validação da saída com pendências em aparelho fica aberta (F-015). A telemetria IA-105 também está na branch separada `codex/ia-105-telemetria`, com regressões locais de troca de conta, credencial divergente e resposta tardia. A entrega de eventos continua volátil.
- **L2:** contrato da sessão de recuperação verificado no SDK e no GoTrue descartável, com validade, uso único, expiração, troca de senha, logout local e novo login. UI/template ainda inativos. Próximo passo é aprovação de prints e teste completo de e-mail no ambiente de teste antes de qualquer configuração de produção. Exclusão e revogação Apple seguem abertas. [Evidência L2](revisao-l2-recuperacao.md)
- **L3/L4:** tratamento semanal sem ocorrência no prazo fica recusado (IA-051). A edição conserva o ID do horário, inclusive após ordenar, e a inserção recebe outro ID (IA-049). Isso preserva a associação dos horários mantidos, não certifica histórico de doses, disparo de lembretes ou migração de dados. Dieta passa a aplicar os aumentos da lista com desfazer (IA-009). Consumo exclui trechos com troca de combustível informada (IA-058), sem inferir composição real de tanque. As demais lacunas financeiras e de saúde seguem no plano.
- **L6/L7:** configuração Expo pública validada localmente, versão `0.1.0`, identificadores iOS e Android `app.homya`, perfis EAS `teste` e `producao`. Não há `googleServicesFile` na configuração avaliada. Nenhum binário assinado, compra sandbox, entrega de push ou submissão foi verificado. O webhook do RevenueCat precisa de deployment/segredo autorizado e de verificação de atualização do direito. Conferir ficha, App Privacy/Data Safety, suporte, exclusão e SDKs com os binários candidatos.

## Verificação local integrada

`npm run docs:sync` e `npm run verificar -- --tudo` passaram com tipos, lint, documentação e 1.069 testes aprovados, além de 1 TODO. O classificador de impacto passou com 8 testes. Em Chromium, 75 endereços com fixtures foram verificados nos temas claro e escuro e o teste de rolagem passou. No export final, repeti a rolagem, o excesso financeiro nos dois temas e o caso IA-001/F-001 com abertura da janela e da opção Anotar preço. O catálogo encontrou 119 suítes com revisão e duas descrições herdadas com hash antigo (atalhos e linhaDoTempo). O protocolo ainda exige CI no SHA final. `expo config --type introspect` conferiu as configurações nativas de iOS e Android sem assinar builds.

A proposta visual de recuperação tem quatro estados e ainda depende de aprovação. [Prévia estática L2](evidencias/l2-recuperacao-proposta.png)

## Banco descartável

Os sete testes das ferramentas Python do banco passaram. A CLI Supabase 2.58.5 foi instalada a partir do release oficial e conferida pelo SHA-256 publicado. A inicialização de PostgreSQL falhou no registry `public.ecr.aws` (403). O espelho oficial no Docker Hub baixou as camadas, mas a extração no storage Docker terminou em `no space left on device`. Esta sessão não repetiu o pgTAP da v189 nem a comparação dos tipos gerados. O handoff registra 333 asserções no candidato anterior. Continua necessário verificar o check de banco no SHA autorizado e o ledger antes da aplicação.

## Dependências do próximo fechamento

1. Restaurar acesso à API do GitHub nesta sessão para conferir os checks nos SHAs da tabela. Validar v189 local e verificar o ledger de produção com credencial/autorização aplicável. A publicação web segue o merge na main. Validar os PRs nas bases corretas e preservar o método merge.
2. Revisar e aprovar os prints de L3 e a proposta de recuperação L2. Manter a interface atual enquanto faltar aprovação da tela/template. Concluir regressões L1 restantes pelo impacto, sem expansão de Programas.
3. Em seguida, fechar o roteiro de dispositivo. iOS via TestFlight e Apple sandbox. Android via faixa interna da Play com configuração de push aprovada. Exigir builds assinados pré-submissão, roteiro de aquisição/restauro/exclusão e segunda conferência dos questionários e da ficha. O GO de submissão é do responsável.

## Continuação · saída com pendências e telemetria

A candidata incorporou IA-105 da branch de telemetria e a correção de F-015. A ação Sair no perfil, nas boas-vindas e no seletor de casas usa o aviso existente quando há mudanças guardadas por conta. A confirmação verifica a fila de novo. Falha ao salvar alterações que só estão em memória mantém a sessão para tentar novamente. A fila de alterações fica na conta de origem para retomar no próximo login. O mecanismo existente de saída local e limpeza das cópias da casa foi preservado. A saída ainda precisa ser exercitada em aparelho, incluindo troca de conta, armazenamento indisponível e sessão vencida.

IA-085 continua em validação. Na linha de base versionada, `finish_purchase` consulta o `p_id` estável e pode devolver a compra já gravada. `complete_task` bloqueia a linha e recusa tarefa já concluída, sem devolver o resultado original. Isso diferencia prevenção de duplicação de recuperação do ACK. A validação do contrato deve usar banco descartável e verificar perda de resposta, recuperação do resultado e invariantes de autorização antes de qualquer migração.

O export da continuação passou. Em Chromium com dados fictícios e chamadas externas bloqueadas, o primeiro toque em Sair manteve o perfil e mostrou o aviso. Confirmar acionou uma única chamada de logout local simulada, abriu Entrar e preservou a fila no mesmo armazenamento. [Captura da confirmação](evidencias/f-015-confirmar-saida.png)

A regressão da continuação passou com 1.076 testes, 1 TODO, tipos, lint e documentação. O CI remoto no SHA de integração continua pendente.
