# Revisão semântica focal L1 — sincronização, identidade e integridade

26/11/2026. Complemento de [plano de lançamento](plano.md). Escopo: 81 relações originalmente marcadas direta, envolvendo 49 propostas nominais, com IA-078, IA-079, IA-080, IA-081, IA-085, IA-105, F-015 ou F-027 nos 12 CSVs de evidências do inventário 3.1.3 (SHA `343d230`). Foram lidos os títulos/prioridades/observações das 49 propostas nas fontes CSV, as justificativas dos 81 pares e o catálogo dos achados na main `bcaae2d`, além da fila, sessão e armazenamento no código de referência. Não é leitura integral de todos os anexos, revisão de todos os pares de cada proposta, aprovação de requisito ou gate global 3.2. F-015 não apareceu como relação direta neste recorte; continua no gate pelo catálogo.

O erro semântico recorrente é confundir a infraestrutura comum de sincronização com a funcionalidade final de cada módulo, ou usar um defeito de telemetria como evidência de ausência de métricas. A análise abaixo propõe grupos de trabalho e separa o requisito transversal de suas manifestações específicas. Nenhum CSV histórico, modalidade original, prioridade ou estado de implementação foi alterado. Revisar a modalidade par a par na próxima camada e conservar a justificativa original.

## Oito agrupamentos candidatos, com rastreabilidade de todas as 49 chaves

### L1-C01 — Fila offline segura e ordenada

Fase candidata: Gate para fluxos já publicados; cobertura offline integral de cada módulo é evolução condicionada.

Chaves (7): `L01:DOC-49:C10`, `L05:DOC-17:EST47`, `L05:DOC-18:LE44`, `L05:DOC-19:FO20`, `L09:DOC-29:CU08`, `L10:DOC-33:PAU74`, `L11:DOC-36:GP66`.

Avaliação semântica: IA-078–081 sustentam restrições comuns da fila, não provam paridade offline em Mercado, Estudo, Leitura, captura ou XP. FO20 é específico de persistência; GP66 também depende de reconciliação de pontos. PAU74 é controle de automação, não autorização para executar automações novas.

Aceitação candidata: Por conta/casa, operação em envio imutável; alteração posterior não some; confirmação distingue disco e servidor; testes por domínio para registros existentes. Não exigir OCR, rede externa ou todas as automações offline.

### L1-C02 — Troca de conta e saída sem vazamento/perda

Fase candidata: Gate.

Chaves (3): `L05:DOC-19:FO26`, `L09:DOC-28:AN59`, `L10:DOC-34:AX76`.

Avaliação semântica: IA-078 tem correspondência direta para fila/conta; AN59 inclui cache e rascunhos e AX76 inclui UX de saída, não cobertos apenas por isolamento de fila. Preservar R1 e decisão de signOut local.

Aceitação candidata: A/B/A, leitura/ACK tardios, callback anterior, token e casa corretos; não exibir mensagem da outra conta; saída com pendências avisa sem apagar fila silenciosamente; dados particulares/cache não passam para outra sessão.

### L1-C03 — Rascunhos e recuperação de entrada

Fase candidata: Gate onde já se promete salvar ou há perda crítica; rascunhos universais novos são evolução.

Chaves (5): `L09:DOC-28:AN47`, `L09:DOC-28:AN48`, `L09:DOC-28:AN50`, `L10:DOC-34:AX35`, `L10:DOC-34:AX67`.

Avaliação semântica: IA-081 é direta quanto à distinção de memória/disco/servidor, mas a fila de operações não armazena texto ainda não submetido. Nos rascunhos não gravados o vínculo é parcial ou analogia; não concluir que PR #238 implementa autosave.

Aceitação candidata: Fechar/reabrir formulário em erro de campo secundário ou interrupção preserva informação que app prometeu salvar; recuperação pertence à conta correta; não armazenar conteúdo sensível sem política adequada.

### L1-C04 — Estado visível e mensagens honestas

Fase candidata: Gate de usabilidade crítica em operações existentes.

Chaves (7): `L09:DOC-28:AN49`, `L10:DOC-32:HJ56`, `L10:DOC-34:AX66`, `L10:DOC-34:AX68`, `L10:DOC-34:AX69`, `L10:DOC-34:AX70`, `L12:DOC-42:ON09`.

Avaliação semântica: IA-081 sustenta indicação de falha de gravação; não prova estado correto em cada tela, acessibilidade ou onboarding. ON09 inclui recuperação e retomada, não só aviso.

Aceitação candidata: Mensagem distingue pendente, não gravada localmente, offline, sessão vencida e recusada; não prometer sucesso ou segurança antes de confirmação; texto acessível e possibilidade de recuperação.

### L1-C05 — Conflitos e histórico de autoria

Fase candidata: Gate contra perda silenciosa de registros existentes; comentários e histórico detalhado são evolução.

Chaves (9): `L02:DOC-03:T43`, `L02:DOC-03:T44`, `L02:DOC-04:PR36`, `L02:DOC-04:PR41`, `L09:DOC-28:AN53`, `L09:DOC-54:LI67`, `L10:DOC-31:PM64`, `L10:DOC-34:AX73`, `L10:DOC-34:AX74`.

Avaliação semântica: F-027 é parcialmente confirmado, não prova concorrência no backend. IA-079 comprova compactação local, não conflitos remotos. T43/T44/PR36/PR41: vínculo com F-027 é contextual/analogia para comentários e autoria, não evidência de falta de comentários ou solução por histórico.

Aceitação candidata: Dois moradores/aparelhos editando: política explícita e previsível, detectar perda relevante, preservar dados/autoria quando aplicável. Não fundir a feature de comentários com o mecanismo de concorrência.

### L1-C06 — Idempotência, reconciliação e falha parcial

Fase candidata: Gate para mutações existentes com efeito irreversível/dinheiro/XP; novos motores são evolução.

Chaves (5): `L10:DOC-33:PAU68`, `L10:DOC-33:PAU71`, `L10:DOC-34:AX71`, `L10:DOC-34:AX72`, `L11:DOC-36:GP67`.

Avaliação semântica: IA-080 confirma erro de FK em 409 interpretado como sucesso; IA-085 é risco pendente de duplicação RPC, não defeito comprovado em toda RPC. GP67 precisa de razão/reconciliação de XP, não apenas retry. PAU71 inclui atomicidade parcial e deve cruzar IA-083/084.

Aceitação candidata: Identidade estável da operação, replay após resposta perdida não duplica nem mascara conflito; rejeição verificável; reconciliação de efeitos, sobretudo compras e conclusões. Teste por contrato no backend local.

### L1-C07 — Continuidade e recuperação entre aparelhos

Fase candidata: Gate para login/sync de dados existentes; migração PWA e recuperação de configuração são escopos separados.

Chaves (5): `L10:DOC-34:AX81`, `L11:DOC-39:PC42`, `L11:DOC-39:PC54`, `L12:DOC-42:ON11`, `L12:DOC-42:ON68`.

Avaliação semântica: IA-078/081 não demonstram sincronização entre aparelhos, versionamento de configuração ou migração do PWA. PC54 e ON68 têm vínculo analógico/contextual; AX81, PC42, ON11 são parcialmente suportados. Não tocar PWA aposentado.

Aceitação candidata: Mesmo usuário em dois aparelhos recebe mudanças autorizadas; política de cache e pendências; não perder configurações existentes. Migração/recuperação adicional só com escopo e autorização.

### L1-C08 — Instrumentação confiável e privada

Fase candidata: Gate mínimo de isolamento/privacidade da instrumentação existente; análises de coorte, retenção e funil avançado são L5/L6/evolução.

Chaves (8): `L11:DOC-39:PC47`, `L11:DOC-39:PC48`, `L11:DOC-39:PC74`, `L11:DOC-39:PC75`, `L11:DOC-39:PC76`, `L11:DOC-39:PC77`, `L11:DOC-39:PC78`, `L12:R12.4:RPR71`.

Avaliação semântica: IA-105 trata fila volátil e global de analytics, não comprova valor por ecossistema, retenção ou atribuição de assinatura. Os oito vínculos diretos são candidatos a analogia/condição de qualidade de dados. RPR71 exige eventos comerciais reconciliados, não converter intenção em pagamento.

Aceitação candidata: Eventos de A não saem como B, sem conteúdo pessoal, deduplicação e lacunas sinalizadas. Para métricas futuras, denominador/coorte/identidade e estados de assinatura definidos antes da medição.

## Conflitos e dependências explícitas

| Tensão | Tratamento candidato |
|---|---|
| Offline completo vs. funções externas dependentes de rede | Distinguir registro local, execução remota e dado estimado; não anunciar paridade irrestrita. |
| Compactação vs. identidade de operação | Compactar só antes da tentativa, por escopo correto; após envio, preservar envelope e resposta correspondente. |
| ACK perdido vs. 409 | Nem sucesso automático nem recusa como prova de não execução; confirmação por identidade/contrato e estado remoto. |
| Privacidade após logout vs. pendências duráveis | Não perder pendência silenciosamente; guardar sob identidade de origem, impedir acesso por outra sessão, definir saída/remoção/exclusão. |
| Histórico/auditoria vs. privacidade e retenção | Não introduzir armazenamento irrestrito de conteúdo sensível. Histórico de autoria e política de conflitos são capacidades diferentes. |
| Gamificação/finanças vs. estimativas offline | XP e valores estimados não equivalem a saldo confirmado; evitar duplicação e lançamento de valor fictício. |
| Telemetria vs. dados pessoais | Isolar eventos por conta, distinguir falta de cobertura e ausência de uso, não exportar conteúdo pessoal. |

## Relação com implementação atual

PR #238: candidato de correção IA-078–081 e compactação por casa. Novos testes de troca de conta, sessão divergente, resposta perdida e escrita local; CI final pendente. Ainda faltam idempotência real de RPC (IA-085), callbacks antigos, reconciliação de ACK perdido/409, conflitos entre dispositivos, aviso antes de sair, proteção de rascunhos e analytics (IA-105). Sem afirmar gate fechado. PR #239 trata IA-009/051/058 separadamente.

Contabilidade: 49 chaves únicas, 81 relações revisadas no recorte (apenas justificativa/título/escopo; não certificação). Oito grupos são rótulos de revisão, não requisitos mestres oficiais nem deduplicação definitiva. 2.953 propostas nominais não estão nesse recorte e as 82 variantes PM continuam preservadas. A revisão global prossegue por conta, finanças, saúde e monetização, mantendo as dependências de L1.
