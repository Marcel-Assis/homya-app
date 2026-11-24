# Execução da validação independente

Execução em 24/11/2026, na branch `audit/independent-validation`. A base da aplicação coincide com a `main` remota `35ebd247863ca21dfb2acd26e37479aede6a43ea`. A revisão documental é `48d143d43f059b10e12d3ce9137a95fc015868e8`. A comparação excluindo `docs/independent-audit/` ficou vazia. [Ambiente e verificação da base](evidence/environment.log).

Linux x86_64, Node 22.23.5, npm 11.19.1, Expo 58.0.17, RN 0.88.0, Jest 29.7.0, Playwright 1.63.0 e Chromium de sistema 156.0.8078.79. As dependências vieram do `npm ci` do onboarding deste checkout, com o mesmo lockfile. Esta rodada reutilizou a instalação e registrou o SHA-256 do lockfile. O checkout só tinha `.env.example`. As variáveis de Supabase e Sentry estavam ausentes. A exportação injetou a fixture fictícia da CI como valores de build, desabilitou dotenv e usou saída temporária. Os testes de navegador permitiram apenas HTTP local, bloquearam WebSockets e service workers. Sem login real, upload de mapas, deploy ou compra.

## Execução e evidências

| Comando | Código | Resultado |
|---|---:|---|
| `npm run tipos` | 0 | [Base](evidence/tipos.log) e [checagem final com testes de auditoria](evidence/tipos-entregaveis.log) |
| `npm run lint` | 0 | [Lint configurado para src e testes existentes](evidence/lint.log) |
| `npm test -- --runInBand` | 0 | 111 suítes, 936 passaram e 1 TODO, 0 falhas. [Log](evidence/jest-baseline.log) |
| `expo export --platform web --output-dir /tmp/homya-audit-dist --max-workers 2` | 0 | Bundle web, 4.552 módulos. Aviso de resolução de export do Expo Router. [Log](evidence/export.log) |
| `bash docs/independent-audit/regressions/web-local.sh /tmp/homya-audit-dist telas` | 0 | 75 endereços concretos em dois temas, 150 visitas em 61 dos 67 templates. Há 6 templates deliberadamente sem fixture e o script não exige conteúdo específico por tela. [Log](evidence/web-telas.log) |
| `bash docs/independent-audit/regressions/web-local.sh /tmp/homya-audit-dist rolagem` | 0 | 1 linha exercitada. Escopo restrito à fixture, com gestos CDP e assert do roteiro. [Log](evidence/web-rolagem.log) |
| `node --require ./docs/independent-audit/regressions/offline-chromium.cjs docs/independent-audit/regressions/visual-local.cjs /tmp/homya-audit-dist docs/independent-audit/evidence/visual` | 0 | Verificação de conteúdo e capturas de topo/fim em Tarefas e Compras. `/metas` e `/eu/rotina` redirecionaram a `/rotina`. [Log](evidence/visual.log) |
| `npm test -- --runInBand --testMatch '**/regressions/*.case.ts?(x)'` | 1 | 19 testes executados, 9 controles/caracterizações passaram e 10 regressões falharam. A falha é preservada no branch, em suíte explícita separada da baseline. [Log](evidence/jest-regressions.log) |

Reprodução a partir da raiz, com dependências do lock instaladas e Chromium/Playwright disponíveis:

```bash
export PATH="/workspace/.homya-toolchain/node_modules/.bin:$PATH"
export NODE_PATH=/workspace/.homya-web-tests/node_modules
CI=1 EXPO_OFFLINE=1 EXPO_NO_DOTENV=1 \
  EXPO_PUBLIC_SUPABASE_URL=https://btxhdniugpyfmhtspiqj.supabase.co \
  EXPO_PUBLIC_SUPABASE_ANON_KEY=chave-de-teste \
  ./node_modules/.bin/expo export --platform web --output-dir /tmp/homya-audit-dist --max-workers 2
```

O endereço acima identifica o namespace da sessão fictícia da CI. `chave-de-teste` é um valor de fixture. Os scripts web usam uma cópia temporária das suítes originais sem alterar os arquivos versionados.

As quatro capturas visuais registram estados sintéticos em dois viewports. Os logs registram deslocamentos de 1.017 px em Tarefas e 1.419 px em Compras.

- Tarefas, tema claro. [Topo](evidence/visual/tarefas-light-topo.png) · [Fim](evidence/visual/tarefas-light-fim.png)
- Compras, tema escuro. [Topo](evidence/visual/compras-dark-topo.png) · [Fim](evidence/visual/compras-dark-fim.png)

## Casos V01–V12

| Caso | Expectativa e observado | Escopo e decisão |
|---|---|---|
| V01 · IA-079; F-027 relacionado | Depois do ACK de título 2, título 3 deve permanecer ou sair. Apenas 2 foi enviado e a fila/armazenamento ficaram vazios. O controle de duas alterações antes do envio enviou 3. | Falhou · P1 de integridade no cliente. Promise controlada, timers falsos e fila original. |
| V02 · IA-078; F-015 relacionado | ACK de A deve liberar A e preservar/processar B sob sua conta. A ficou persistida e B foi apagada, com apenas a chamada sintética de A observada. | Falhou · P1 de integridade. Sem evidência de escrita ou exposição entre contas no backend. |
| V03 · IA-080 | 409 com FK 23503 deve ser recusado ou ficar recuperável. Fila vazia, zero recusas. | Falhou · P1. Confirma tratamento indiscriminado de 409 para insert; reenvio idempotente real pendente. |
| V04 · IA-081 | Armazenamento recusado deve ter estado distinto de uma escrita guardada. `gravar` devolveu false, sem registro persistido, sem aviso e com o mesmo estado do controle. | Falhou · P1. Falha da interface de armazenamento simulada, sem alegação sobre taxa de falha do dispositivo. |
| V05 · IA-039 | Preservar biblioteca ou avisar de limite explícito. 37 de 70 metadados conservaram-se, começando em b33, com 1.687 bytes. O controle pequeno não sofreu perda. | Falhou · P1. A contagem difere da simulação anterior porque os títulos/fixture diferem. Não mede exclusão de entradas no banco. |
| V06 · IA-098; IA-004/F-007 | Diferenciar elegibilidade de oferta. `temTeste` aceita preço introdutório zero sem dados do usuário; nulo e preço não zero retornam falso. A UI tem fallback e usa sete dias fixos. | Caracterização passou · P0 condicional à oferta ativa. Compra, eligibility de conta e renovação não executadas. [Regra](../../src/dados/regras/loja.ts) · [consumidor](../../src/components/eu/Planos.tsx) |
| V07 · IA-001/F-001 | Abrir item sem preço com histórico de outras compras. Render lança TypeError em `lojas[0].suf`; controle sem histórico renderiza. | Falhou · P0 nesse fluxo. RN renderizado com UI periférica simulada e reprodução no Chromium por clique em Detergente com histórico fictício. O navegador não abriu a janela e registrou a exceção. [Componente](../../src/components/compras/Item.tsx#L166) |
| V08 · IA-002/F-002 | Confirmar caminho reset, link, nova senha e novo login. Mock registrou destino fixo na raiz; callback de sessão não trata recovery explicitamente. Erro de rede foi convertido em mensagem. | Caracterização parcial, P0 gate. Entrega, redirect, link expirado/reutilizado e troca real de senha bloqueados sem auth/e-mail descartáveis. [Sessão](../../src/dados/sessao.tsx#L58) |
| V09 · IA-009/F-041 | Planejador gerou P.up 1→3 e aviso, sem inclusão. O handler só consome P.add. | Caracterização passou e inspeção confirma desvio no consumidor, P1. Clique, undo e integração com gravador pendentes. [Handler](../../src/components/eu/Registrar.tsx#L1158) |
| V09 · IA-019 | Desmarcar deve apontar ao gasto de origem. O seletor retornou o gasto manual quando ele era o primeiro entre dois idênticos. | Falhou · P1. O consumidor usa o ID selecionado. Nenhuma remoção real. |
| V09 · IA-022 | O total exibido e o gravado devem ser conciliados. Nota sintética mostrou 11, retorno do hook local foi 10. | Falhou · P1 de investigação. Frequência com NFC-e/parser real, persistência, repetição e arredondamentos continuam abertos. |
| V09 · IA-083 | Compra e bolso devem permanecer coerentes. Hook emitiu duas operações. Com ACK da RPC e 503 no patch, só o patch ficou pendente. A recusa sintética subsequente foi notificada e retirou o patch da fila, sem reenviar a RPC. | Caracterização passou, P1 risco de falha parcial. Estado persistente e idempotência após resposta perdida no servidor continuam pendentes. |
| V10 · IA-020/050/061/069/077/086 | Isolar A/B da mesma casa, C de outra, dependente e revogado. V02 cobre somente a fila. | Bloqueado. Faltam migrações e instância descartável com revisão fixada. Não foi emitida conclusão sobre RLS, RPC, Realtime, Storage ou dados privados. |
| V11 · IA-049 | Horário antigo deve manter ID. Ao inserir 14h, o ID de 20h passou a apontar a 14h. | Falhou · P1. Hook original e casa em memória. Histórico persistido e lembretes reais pendentes. |
| V11 · IA-051 | Início 23/11, fim 25/11, regra sexta 27/11. Não deveria haver dose. Validação não acusou erro e a regra gerou 25/11. | Falhou · P1. Controle com fim na sexta preservou a data correta. |
| V11 · IA-048 | Etapas atribuídas somente por horas. O predicado passa a rotular autofagia às 24h. A UI também explicita que são estimativas. | Caracterização passou · P1 de conteúdo, sem validação clínica, avaliação em dispositivo ou alegação de dano. |
| V12 · IA-005/006/098/099/101 | Exclusão, Apple revoke e ciclo de compra/restore/downgrade. | Bloqueado pela ausência de build iOS de teste, versão do endpoint, sandbox/RevenueCat e contas descartáveis. Evidência estática de paywall e V06 continua válida no seu escopo. |

[Regressões executáveis](regressions/) · [Triagem dos 150 identificadores](FINDING-RESULTS.md) · [Cobertura](COVERAGE-RESULTS.md).

## Contestação e limites

- IA-065 foi refutado para projeto, meta, rotina e objetivos financeiros no fluxo atual. `ctxDe` aplica `ehHabito` antes de PausarDias receber a coleção. O controle preservou `water`. Isso não valida outras consequências da pausa.
- IA-087/F-034 identifica duplicatas reais em Tabs.Screen. A exportação e os dois redirecionamentos web medidos funcionaram. Impacto de navegação iOS e retorno ainda está aberto.
- IA-072 foi limitado pela verificação do deep link web. `SoComPlanos` redirecionou `/eu/recompensas` a `/voce`. O comportamento com planos ativos no nativo e o gate do servidor continuam pendentes. [Log](evidence/visual.log)
- IA-058 depende de premissas sobre consumo e combustível residual. A leitura do algoritmo não prova qual resultado é correto no tanque real. IA-068 e IA-082 documentam um export parcial e limites de leitura. Nenhuma evidência de exclusão de dados no banco.
- F-039 foi confirmado na configuração do smoke. F-012 e F-023 exigem telemetria de teste e inspeção do backend fixado. A existência de código cliente ou ausência de eventos nesta execução isolada não comprova falha em produção.
- Benchmarks práticos, planilhas, VoiceOver, Dynamic Type, baixo desempenho, notificações, recuperação nativa e comportamento em aparelhos continuam abertos. A amostra visual não certifica todas as janelas, tamanhos, temas, fluxos ou permissões.
