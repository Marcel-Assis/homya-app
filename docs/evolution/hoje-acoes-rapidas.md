# Hoje — ações rápidas e experiência integrada

Autorização de Marcel em 27/11/2026: tratar as pendências em conjunto, preservando os gates do projeto. Base empilhada sobre #253 enquanto a regressão desse PR ocorre. #249 já integrado (37d2202), v186 e push v4 confirmados em produção; confirmação do deploy web de produção e testes autenticados em aparelho real permanecem pendentes.

## Candidato nesta branch
- Atalhos de adiamento de 15, 30 ou 60 minutos a partir de agora, no fuso do plano, dentro do dia civil. Apenas preenchem a exceção existente; confirmar para gravar, restaurar pelo fluxo v186. Não alteram revisão nem dia seguinte.
- Incrementos de rascunho +1 para contagem e +1/+5/+10 para duração expressa em minutos, sujeitos aos limites e à confirmação existente. Não inferir unidades, doses, metas, volumes ou valores de escalas. Indicadores vinculados continuam exclusivamente no hábito original. Zero e ausência continuam distintos.
- Cronômetro de sessão no check-in de duração em minutos: iniciar, pausar, continuar, zerar e preencher minutos inteiros ao solicitar. Sem persistência, aviso do sistema, gravação automática ou compartilhamento. Fechar a sessão perde tempo não registrado; confirmar explicitamente o valor.
- Testes puros de limites, tipos e data civil; catálogo atualizado. Não há migração neste candidato.

## Pendências no mesmo pacote de evolução
1. Pular ocorrência: estado privado distinto de concluído, não contabilizar como feito, sem pontos, sem afetar histórico ou revisão futura. RPC idempotente, controle de versão por ocorrência, RLS do dono, dia e revisão efetivos, rejeitar condicionadas e estados incompatíveis. Incluir restauração, exportação, resumo/filtros e supressão de lembrete enquanto pulada. Definir semântica do denominador explicitamente e testar concorrência, meia-noite, dispositivos e retry. Nova migration somente via CLI e banco descartável, sem alterar v186 aplicada.
2. Ações diretas na linha: menu contextual acessível em vez de multiplicar controles nas pílulas. Adiar abre diretamente o editor de exceção da ocorrência; registro abre o indicador correspondente. Não esconder o caminho original. Layout precisa de revisão visual no claro/escuro, fonte ampliada, toque 44 px, web/iOS/Android.
3. Incremento confirmado em um toque, se escolhido após validação: não usar leitura + sobrescrita de total em múltiplos aparelhos; implementar delta atômico por série/período com ledger idempotente, respeitando vínculo, tipo e limites. A versão atual apenas preenche rascunho.
4. Cronômetro persistente opcional: não reaproveitar a chave global homya-cronometro das tarefas para dados privados. Segregar conta, plano, atividade, revisão, data e sessão; limpar no logout/troca de conta, impedir duas sessões conflitantes e definir virada do dia. Não gravar automaticamente; aviso genérico sem nome ou valor. Testar encerramento, reabertura, tempo em segundo plano, relógio alterado e retomada. A versão atual é intencionalmente limitada à sessão.
5. Desfazer: checks já reversíveis; exceções já restauráveis. Para ações rápidas confirmadas, aviso de desfazer somente após confirmação; compensação versionada, sem sobrescrever alteração mais recente. Para falha incerta, repetir a mesma operação, nunca emitir inversa antes da confirmação.
6. Notificação contextual: manter opt-in, silêncio, limite, claim at-most-once, payload genérico e TTL. Depois de pular/adiar, claim deve revalidar estado e versão. Abertura contextual só com autorização da conta, sem IDs privados no payload ou log; fallback Hoje. Não enviar disparos reais para testar sem opt-in específico.
7. Validação integral: npm run context/impact, docs:gerar e docs:check; testes direcionados e regressão completa no SHA final pronto; fixtures de segurança, acessibilidade, navegação, estados vazios, erro, confirmação, concorrência e aparelhos reais. Sem acesso ao checkout local nesta sessão; os índices gerados ainda precisam de sincronização via CI. Não publicar alterações de tela antes da revisão visual e checks.

## Ordem de integração
Concluir #253 e redirecionar esta branch para main após merge; não reiniciar o CI de #253. Consolidar os demais consumidores e contrato antes de regressão final. Não confundir candidato de código com funcionalidade publicada.

## Lote contextual posterior ao #254
Menu expansível no Hoje com acesso direto ao editor de exceção e detalhes, inclusive atividades sem hora. O editor mantém confirmação e restrição ao dia atual. Feedback de marcação confirmada não promete desfazer concorrente. Cronômetro usa duração inteira e não permite preenchimento de valor inválido. Pular, persistência privada e compensação versionada continuam pendentes; não simular esses estados localmente.
