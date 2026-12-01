# Homya 2.0 — estratégia de testes durante a transição

01/12/2026. DEC-M-010. Complementa G-CODIGO, G-DADOS, G-SEG, G-MVP e DEC-M-009; não dispensa gates existentes enquanto H1 for suportado. O objetivo é testar capacidades e jornadas, não quantidade de telas.

## 1. Classificação e critérios de retirada

| Classe | Manter / evoluir | Só retirar quando |
|---|---|---|
| Domínio, datas, recorrências, cálculos, integridade, permissões, fila | Manter testes atuais; casos parametrizados por regra, limites e adversos | A regra foi removida por decisão explícita ou há equivalência semântica documentada |
| Contrato capacidade e registro | Verificar catálogo/schema/versão, parâmetros, validação, permissões, execução, idempotência, desfazer e resultado | Contrato antigo não é mais suportado e transição comprovada |
| Componente reutilizável | Teste por variante/configuração e estados (vazio, offline, falha, restrição, mobile, acessibilidade) | Componente substituído e comportamentos cobertos, não simplesmente renomeado |
| Integração e jornada | Fluxos de ponta a ponta representativos; manual e IA usam o mesmo gravador | Novo fluxo oferece paridade e testes negativos |
| Navegação e layout H1 | Manter smoke Full enquanto rotas antigas acessíveis; registrar rota legada→destino novo, redirect e deep link | Gate G-DADOS e ficha de paridade aprovados, cliente antigo retirado explicitamente |
| Banco/Auth/RLS/Storage/Edge | pgTAP e testes de integração descartável; adversos de conta bloqueada, token antigo, permissões, serviço | Apenas com contrato descontinuado e sem riscos de compatibilidade |

Antes de eliminar teste, ler asserções reais e identificar a regra protegida. Registrar arquivo/caso antigo → novo caso, motivo (redundante equivalente ou requisito retirado aprovado), evidência de execução e revisão. Não recontar asserts como sucesso. Não relaxar cobertura, mudar fixture para esconder falha ou transformar missing route em skip. A quantidade de testes é consequência, não objetivo.

## 2. Ficha de paridade por módulo (template obrigatório)

- ID(s) do catálogo e rotas H1 / destinos propostos H2.
- Regras e entidades canônicas, leitura/gravação, configuração, histórico, escopo, links/notificações.
- Componente(s), estados, operações manuais e ferramentas IA previstas/indisponíveis.
- Testes unitários/contratos/integração, cenários H1/H2 e fixtures; critérios negativos.
- Evidências antes/depois no SHA, status por comportamento: preservado, substituído com equivalência, pendente, não aplicável com decisão.
- Plano de rollback e dependências; aprovação de layout/retirada separada.
- Não marcar tudo migrado até a rota/capacidade real e validação existirem.

## 3. Primeiro conjunto de aceitação (Hoje/Tarefas/Agenda)

| Cenário | Prova |
|---|---|
| Tarefa aberta hoje e compromisso rígido | Aparecem nas visões corretas, ordenar sem alterar registro; não duplicar em espaço |
| Dia/semana/mês e tarefa recorrente com exceção | Projeção equivalente H1/H2, mesmos IDs/base de recorrência; conclusão preservada |
| Concluir, editar, reagendar/desfazer | UI manual e IA passam pela mesma regra, fila e autorização; apenas ação aprovada |
| Conflito e operação obsoleta | Mostrar conflito, recusar versão/permissão inválida; sem alterar rígido |
| Offline e fila pendente na atualização | Cópia anterior legível, alterações não descartadas, envio idempotente |
| Conta privada e compartilhada | Sem vazamento de referências, contexto ou dados; RLS e permissão preservados |
| Nova interface e espaço | Configurar/remover visualização não altera entidade; links antigos com destino claro |
| IA indisponível / lacuna | Manual permanece, limitação verdadeira, sugestão voluntária sem transcrição |
| Sessão bloqueada durante manutenção | Não login/refresh conforme gate; testar token anterior e API; cache/filas tratados, sem perda |

## 4. Execução durante coexistência

Quick: unidade + contrato + componente afetado, smoke de rotas explícitas quando há interface. Integration: jornada representativa de ponta a ponta e módulos ligados, incluindo fixture de compatibilidade H1/H2. Full: regressão dos dois caminhos suportados, build, browser, dados e gates aplicáveis. Fases coexistentes por flag: teste ligado/desligado, acesso direto, sessão antiga, offline, retorno. Separar fixture de UI de fixture de persistência; nunca usar produção. Cronometrar por etapa; usar testes leves em PR localizado e full final conforme classificador. Novo layout deve ganhar inventário de cenários e rota, não cópias de todos os testes por variante; usar parametrização e poucas jornadas reais. Reduzir testes de UI somente depois de substituir/retirar rotas com evidência. G-DADOS é condição de release, não apenas unit test.

## 5. Baseline e pendências

CI 8bca933 validado: 124 suítes, 1175 aprovados, 1 TODO; browser 154/154 em 83,5 s. Não confundir smoke com paridade de conteúdo/autorização. #299 e #300 verificados verdes em rascunho e promovidos para revisão; novos checks pendentes ao registrar. Antes de mexer em testes existentes, concluir integração de infraestrutura e congelar otimizações específicas do H1 sem valor para H2. Inventário detalhado por comportamento e testes G-DADOS a implementar junto da primeira fatia vertical. Este documento é estratégia, não evidência de testes de migração executados.

## 6. Estudo isolado H2 (PR #304)

O classificador ganha modo prototipo para os seis caminhos inventariados da primeira fatia, somente adições/modificações e docs. Executa sintaxe e oito testes Node nativos no workflow Testes, sem instalar dependências Expo, Playwright ou compilar H1. Alterações mistas, remoções, caminhos desconhecidos, mudanças no classificador e full explícito mantêm o fallback integral. Regressão completa inclui a suíte H2. Não há nova exceção para código funcional no app ou migrações. A exceção vale para protótipo fora do build, não para a futura UI/banco integrado. Verificar o CI e medir duração antes de anunciar ganho.

## 7. Evidência de navegador do estudo

Em 01/12/2026, 6/6 cenários locais com os quatro blobs conferidos, módulos incorporados offline porque HTTP está bloqueado no ambiente. Roteiro equivalente `testes-web/homya-2.js` usa módulos externos reais, HTTP loopback e Playwright já instalado no Full; aguarda CI. Nenhuma alteração à cobertura H1 ou exceção seletiva. Capturas e aprovação de layout são evidências distintas. Não confundir ausência de overflow e alvos 44 px na tela inicial com auditoria AA completa.
