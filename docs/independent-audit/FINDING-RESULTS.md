# Triagem por IA e F

Base de aplicação `35ebd247863ca21dfb2acd26e37479aede6a43ea`. A prioridade original e a descrição completa permanecem em [FINDINGS.md](FINDINGS.md). “Pendente” registra uma lacuna individual, sem crédito de validação por associação. [Saída do Jest](evidence/jest-regressions.log).

| ID | Frente | Resultado independente | Evidência e lacuna |
|---|---|---|---|
| IA-002 | T01 | Confirmado em parte · P0 gate | V08 confirma destino fixo e erro de rede tratado; [sessão L58](../../src/dados/sessao.tsx#L58) sem ramo recovery. E-mail, redirecionamento e sessão reais bloqueados. |
| IA-005 | T01 | Bloqueado | V12. O cliente não permite verificar versão do endpoint, revogação Apple e atomicidade do servidor. |
| IA-006 | T01 | Bloqueado | V12. O cliente não permite verificar versão do endpoint, revogação Apple e atomicidade do servidor. |
| F-002 | T01 | Confirmado em parte · P0 gate | V08 confirma destino fixo e erro de rede tratado; [sessão L58](../../src/dados/sessao.tsx#L58) sem ramo recovery. E-mail, redirecionamento e sessão reais bloqueados. |
| IA-007 | T02 | Limitado ao código · P1 | [Anúncio nativo](../../src/components/AnuncioNativo.tsx) e [regras](../../src/dados/regras/anuncios.ts) descrevem configuração e contexto. Tráfego, política, App Privacy e ATT pendentes. |
| IA-020 | T02 | Bloqueado no backend | V10. Tipos/cliente e V02 não provam políticas efetivas, exposição ou uso indevido de dados. Precisa de ambiente autorizado, usuários fictícios e versão fixada. |
| IA-029 | T02 | Bloqueado no backend | V10. Tipos/cliente e V02 não provam políticas efetivas, exposição ou uso indevido de dados. Precisa de ambiente autorizado, usuários fictícios e versão fixada. |
| IA-035 | T02 | Bloqueado no backend | V10. Tipos/cliente e V02 não provam políticas efetivas, exposição ou uso indevido de dados. Precisa de ambiente autorizado, usuários fictícios e versão fixada. |
| IA-036 | T02 | Bloqueado no backend | V10. Tipos/cliente e V02 não provam políticas efetivas, exposição ou uso indevido de dados. Precisa de ambiente autorizado, usuários fictícios e versão fixada. |
| IA-038 | T02 | Bloqueado no backend | V10. Tipos/cliente e V02 não provam políticas efetivas, exposição ou uso indevido de dados. Precisa de ambiente autorizado, usuários fictícios e versão fixada. |
| IA-050 | T02 | Bloqueado no backend | V10. Tipos/cliente e V02 não provam políticas efetivas, exposição ou uso indevido de dados. Precisa de ambiente autorizado, usuários fictícios e versão fixada. |
| IA-061 | T02 | Bloqueado no backend | V10. Tipos/cliente e V02 não provam políticas efetivas, exposição ou uso indevido de dados. Precisa de ambiente autorizado, usuários fictícios e versão fixada. |
| IA-069 | T02 | Bloqueado no backend | V10. Tipos/cliente e V02 não provam políticas efetivas, exposição ou uso indevido de dados. Precisa de ambiente autorizado, usuários fictícios e versão fixada. |
| IA-077 | T02 | Bloqueado no backend | V10. Tipos/cliente e V02 não provam políticas efetivas, exposição ou uso indevido de dados. Precisa de ambiente autorizado, usuários fictícios e versão fixada. |
| IA-086 | T02 | Bloqueado no backend | V10. Tipos/cliente e V02 não provam políticas efetivas, exposição ou uso indevido de dados. Precisa de ambiente autorizado, usuários fictícios e versão fixada. |
| F-009 | T02 | Pendente | Permissões e confirmação do gesto requerem UI por papel; V10 não demonstra rebaixamento. |
| F-011 | T02 | Bloqueado no backend | V10. Tipos/cliente e V02 não provam políticas efetivas, exposição ou uso indevido de dados. Precisa de ambiente autorizado, usuários fictícios e versão fixada. |
| F-013 | T02 | Bloqueado no backend | V10. Tipos/cliente e V02 não provam políticas efetivas, exposição ou uso indevido de dados. Precisa de ambiente autorizado, usuários fictícios e versão fixada. |
| F-014 | T02 | Bloqueado no backend | V10. Tipos/cliente e V02 não provam políticas efetivas, exposição ou uso indevido de dados. Precisa de ambiente autorizado, usuários fictícios e versão fixada. |
| F-022 | T02 | Bloqueado no backend | V10. Tipos/cliente e V02 não provam políticas efetivas, exposição ou uso indevido de dados. Precisa de ambiente autorizado, usuários fictícios e versão fixada. |
| F-023 | T02 | Bloqueado no backend | V10. Tipos/cliente e V02 não provam políticas efetivas, exposição ou uso indevido de dados. Precisa de ambiente autorizado, usuários fictícios e versão fixada. |
| IA-075 | T03 | Pendente | Demais cenários de disputa, retry, persistência e entrega pendentes. |
| IA-078 | T03 | Reproduzido na fila · P1 | V01–V04. Operação perdida, persistência em namespace errado, recusa ignorada e falha de armazenamento não diferenciada sob mocks. Nenhuma escrita entre contas comprovada. |
| IA-079 | T03 | Reproduzido na fila · P1 | V01–V04. Operação perdida, persistência em namespace errado, recusa ignorada e falha de armazenamento não diferenciada sob mocks. Nenhuma escrita entre contas comprovada. |
| IA-080 | T03 | Reproduzido na fila · P1 | V01–V04. Operação perdida, persistência em namespace errado, recusa ignorada e falha de armazenamento não diferenciada sob mocks. Nenhuma escrita entre contas comprovada. |
| IA-081 | T03 | Reproduzido na fila · P1 | V01–V04. Operação perdida, persistência em namespace errado, recusa ignorada e falha de armazenamento não diferenciada sob mocks. Nenhuma escrita entre contas comprovada. |
| IA-085 | T03 | Pendente | Demais cenários de disputa, retry, persistência e entrega pendentes. |
| F-015 | T03 | Relacionado, pendente | V02 comprova falha da fila ao trocar conta; falta reproduzir gesto de sair, aviso e ciclo da cópia local. |
| F-027 | T03 | Confirmado em parte | V01 confirma perda local na fila; concorrência entre moradores e last-write-wins do backend pendentes. |
| IA-003 | T04 | Confirmado em parte · P0 condicional | [Ficha versionada](../../lojas/ficha.md) e [SDK habilitado](../../src/dados/anuncios.ts#L16); ativação, metadados submetidos e tráfego não verificados. |
| IA-004 | T04 | Confirmado em parte · P1 | [Planos.tsx](../../src/components/eu/Planos.tsx) oferece sete dias sem confirmação individual; sandbox e promessas de gestão/aviso pendentes. |
| IA-008 | T04 | Pendente | StoreKit/RevenueCat sandbox, webhooks e metadados do build pendentes. |
| IA-098 | T04 | Confirmado no predicado/consumidor · P0 condicional | V06 temTeste verifica oferta, não usuário; [Planos.tsx](../../src/components/eu/Planos.tsx) tem fallback e texto fixo. Sandbox bloqueado. |
| IA-099 | T04 | Confirmado no consumidor · P1 | [Planos.tsx](../../src/components/eu/Planos.tsx) exibe preço da loja no total e tabela no equivalente/economia. Storefront e oferta reais pendentes. |
| IA-101 | T04 | Risco condicional · P1 | [Planos.tsx](../../src/components/eu/Planos.tsx) reconsulta e [perfil](../../src/dados/perfil.ts) lê user_plans. Não houve medição de latência do webhook. |
| F-003 | T04 | Confirmado em parte · P0 condicional | [Ficha versionada](../../lojas/ficha.md) e [SDK habilitado](../../src/dados/anuncios.ts#L16); ativação, metadados submetidos e tráfego não verificados. |
| F-007 | T04 | Confirmado em parte · P1 | [Planos.tsx](../../src/components/eu/Planos.tsx) oferece sete dias sem confirmação individual; sandbox e promessas de gestão/aviso pendentes. |
| F-008 | T04 | Confirmado no plano efetivo · decisão de produto | [planoNoAparelho](../../src/dados/regras/planos.ts#L122) força plus na web e esconde oferta; isso não demonstra entitlement no backend. |
| IA-001 | T05 | Reproduzido em componente · P0 | V07 lançou TypeError em Jest e Chromium em [Item.tsx L166](../../src/components/compras/Item.tsx#L166); controle sem histórico passou. Não atribui incidência a produção. |
| IA-009 | T05 | Confirmado no consumidor · P1 | V09 comprova P.up e aviso no planejador; [Registrar L1158](../../src/components/eu/Registrar.tsx#L1158) só aplica P.add. Clique, undo e persistência pendentes. |
| IA-010 | T05 | Pendente | Ainda requer fixture e assert por operação financeira e sua reversão. |
| IA-011 | T05 | Pendente | Ainda requer fixture e assert por operação financeira e sua reversão. |
| IA-013 | T05 | Pendente | Ainda requer fixture e assert por operação financeira e sua reversão. |
| IA-014 | T05 | Pendente | Ainda requer fixture e assert por operação financeira e sua reversão. |
| IA-015 | T05 | Pendente | Ainda requer fixture e assert por operação financeira e sua reversão. |
| IA-016 | T05 | Pendente | Ainda requer fixture e assert por operação financeira e sua reversão. |
| IA-017 | T05 | Pendente | Ainda requer fixture e assert por operação financeira e sua reversão. |
| IA-018 | T05 | Pendente | Ainda requer fixture e assert por operação financeira e sua reversão. |
| IA-019 | T05 | Reproduzido na regra · P1 | V09 seleciona gasto manual coincidente; [compras.ts](../../src/dados/compras.ts#L294) usa o ID encontrado para excluir. Nenhuma exclusão remota. |
| IA-021 | T05 | Pendente | Ainda requer fixture e assert por operação financeira e sua reversão. |
| IA-022 | T05 | Reproduzido com nota sintética · P1 investigação | V09 compara total mostrado de 11 e retorno local de 10; frequência, contrato do parser e persistência pendentes. |
| IA-064 | T05 | Pendente | Ainda requer fixture e assert por operação financeira e sua reversão. |
| IA-083 | T05 | Confirmado em parte · P1 | V09 registra RPC e patch separados; ACK/503/403 simulados distinguem retry transitório e recusa do patch. Commit, atomicidade e idempotência do servidor continuam pendentes. |
| F-001 | T05 | Reproduzido em componente · P0 | V07 lançou TypeError em Jest e Chromium em [Item.tsx L166](../../src/components/compras/Item.tsx#L166); controle sem histórico passou. Não atribui incidência a produção. |
| F-005 | T05 | Pendente | Ainda requer fixture e assert por operação financeira e sua reversão. |
| F-006 | T05 | Pendente | Ainda requer fixture e assert por operação financeira e sua reversão. |
| F-032 | T05 | Pendente | Ainda requer fixture e assert por operação financeira e sua reversão. |
| IA-023 | T06 | Pendente | Validação de vínculo e persistência com contrato de backend pendente. |
| IA-037 | T06 | Pendente | Validação de vínculo e persistência com contrato de backend pendente. |
| IA-043 | T06 | Pendente | Validação de vínculo e persistência com contrato de backend pendente. |
| IA-067 | T06 | Pendente | Validação de vínculo e persistência com contrato de backend pendente. |
| IA-084 | T06 | Pendente | Validação de vínculo e persistência com contrato de backend pendente. |
| F-041 | T06 | Confirmado em parte | V09 cobre plano e incompatibilidade no consumo dieta→compras. Fluxo inverso e proposta com Rotina pendentes. |
| IA-024 | T07 | Pendente | Interação, recorrência e permissões de notificações pendentes. |
| IA-025 | T07 | Pendente | Interação, recorrência e permissões de notificações pendentes. |
| IA-026 | T07 | Pendente | Interação, recorrência e permissões de notificações pendentes. |
| IA-028 | T07 | Pendente | Interação, recorrência e permissões de notificações pendentes. |
| IA-030 | T07 | Pendente | Interação, recorrência e permissões de notificações pendentes. |
| IA-031 | T07 | Pendente | Interação, recorrência e permissões de notificações pendentes. |
| IA-032 | T07 | Pendente | Interação, recorrência e permissões de notificações pendentes. |
| IA-033 | T07 | Pendente | Interação, recorrência e permissões de notificações pendentes. |
| IA-034 | T07 | Pendente | Interação, recorrência e permissões de notificações pendentes. |
| IA-053 | T07 | Pendente | Interação, recorrência e permissões de notificações pendentes. |
| IA-054 | T07 | Pendente | Interação, recorrência e permissões de notificações pendentes. |
| IA-065 | T07 | Refutado no contexto atual · retirar P1 alegado | Teste ctxDe para steps/meta/rotina/save/debt preserva apenas water; não cobre futura mudança de origem. [ctxDe](../../src/dados/habitos.ts#L18). |
| F-019 | T07 | Pendente | Interação, recorrência e permissões de notificações pendentes. |
| F-033 | T07 | Pendente | Interação, recorrência e permissões de notificações pendentes. |
| IA-012 | T08 | Pendente | Validação por domínio, histórico, UX e revisão especializada pendentes. |
| IA-041 | T08 | Pendente | Validação por domínio, histórico, UX e revisão especializada pendentes. |
| IA-042 | T08 | Pendente | Validação por domínio, histórico, UX e revisão especializada pendentes. |
| IA-044 | T08 | Pendente | Validação por domínio, histórico, UX e revisão especializada pendentes. |
| IA-045 | T08 | Pendente | Validação por domínio, histórico, UX e revisão especializada pendentes. |
| IA-046 | T08 | Pendente | Validação por domínio, histórico, UX e revisão especializada pendentes. |
| IA-048 | T08 | Confirmado com ressalva · P1 | V11 confirma transição por relógio. [UI](../../src/components/eu/Registrar.tsx#L1491) explicita que são estimativas, mas mostra etapa atual/horário. Revisão clínica e interação pendentes. |
| IA-049 | T08 | Reproduzido no cliente · P1 | V11 mostra troca de identidade ao inserir horário e linha com vencimento fora do dia selecionado. Persistência, histórico e notificações pendentes. |
| IA-051 | T08 | Reproduzido no cliente · P1 | V11 mostra troca de identidade ao inserir horário e linha com vencimento fora do dia selecionado. Persistência, histórico e notificações pendentes. |
| IA-052 | T08 | Pendente | Validação por domínio, histórico, UX e revisão especializada pendentes. |
| IA-055 | T08 | Pendente | Validação por domínio, histórico, UX e revisão especializada pendentes. |
| IA-056 | T08 | Pendente | Validação por domínio, histórico, UX e revisão especializada pendentes. |
| IA-057 | T08 | Pendente | Validação por domínio, histórico, UX e revisão especializada pendentes. |
| F-029 | T08 | Pendente | Validação por domínio, histórico, UX e revisão especializada pendentes. |
| F-037 | T08 | Pendente | Validação por domínio, histórico, UX e revisão especializada pendentes. |
| IA-039 | T09 | Reproduzido na regra · P1 | V05 conserva 37 de 70 metadados com esta fixture; não mediu registros históricos do banco. |
| IA-040 | T09 | Pendente | Validação de histórico, grande volume e export por conta pendente. |
| IA-059 | T09 | Pendente | Validação de histórico, grande volume e export por conta pendente. |
| IA-062 | T09 | Pendente | Validação de histórico, grande volume e export por conta pendente. |
| IA-068 | T09 | Confirmado no seletor · P1 | [meusDados](../../src/dados/regras/exportar.ts) enumera subconjunto do cache. Export existe; teste de restauração e múltiplas casas pendente. |
| IA-082 | T09 | Confirmado no seletor · P1 | [partes.ts](../../src/dados/partes.ts) aplica limites. A cobertura do cache não implica exclusão no banco. |
| F-028 | T09 | Pendente | Validação de histórico, grande volume e export por conta pendente. |
| IA-058 | T10 | Limitado ao algoritmo · investigação | [kmPorLitro](../../src/dados/regras/carro.ts#L214) usa volume final; efeito depende de qual combustível foi consumido e da mistura residual. Sem ground truth de tanque. |
| IA-060 | T10 | Pendente | Casos de domínio e validação com dados sintéticos pendentes. |
| IA-063 | T10 | Pendente | Casos de domínio e validação com dados sintéticos pendentes. |
| IA-066 | T10 | Pendente | Casos de domínio e validação com dados sintéticos pendentes. |
| IA-087 | T11 | Duplicação confirmada; crash não reproduzido | [Layout](../../src/app/(abas)/_layout.tsx#L36) contém duplicação; [alias web](evidence/visual.log) chega a /rotina. Impacto nativo pendente. |
| IA-088 | T11 | Pendente | Interação e acessibilidade por estado em web/iOS pendentes. |
| IA-089 | T11 | Pendente | Interação e acessibilidade por estado em web/iOS pendentes. |
| IA-090 | T11 | Pendente | Interação e acessibilidade por estado em web/iOS pendentes. |
| IA-091 | T11 | Pendente | Interação e acessibilidade por estado em web/iOS pendentes. |
| IA-092 | T11 | Pendente | Interação e acessibilidade por estado em web/iOS pendentes. |
| IA-093 | T11 | Pendente | Interação e acessibilidade por estado em web/iOS pendentes. |
| IA-094 | T11 | Pendente | Interação e acessibilidade por estado em web/iOS pendentes. |
| IA-095 | T11 | Pendente | Interação e acessibilidade por estado em web/iOS pendentes. |
| IA-096 | T11 | Pendente | Interação e acessibilidade por estado em web/iOS pendentes. |
| IA-097 | T11 | Pendente | Interação e acessibilidade por estado em web/iOS pendentes. |
| F-010 | T11 | Pendente | Interação e acessibilidade por estado em web/iOS pendentes. |
| F-016 | T11 | Pendente | Interação e acessibilidade por estado em web/iOS pendentes. |
| F-017 | T11 | Pendente | Interação e acessibilidade por estado em web/iOS pendentes. |
| F-018 | T11 | Pendente | Interação e acessibilidade por estado em web/iOS pendentes. |
| F-020 | T11 | Pendente | Interação e acessibilidade por estado em web/iOS pendentes. |
| F-021 | T11 | Pendente | Interação e acessibilidade por estado em web/iOS pendentes. |
| F-030 | T11 | Pendente | Interação e acessibilidade por estado em web/iOS pendentes. |
| F-031 | T11 | Pendente | Interação e acessibilidade por estado em web/iOS pendentes. |
| F-034 | T11 | Duplicação confirmada; crash não reproduzido | [Layout](../../src/app/(abas)/_layout.tsx#L36) contém duplicação; [alias web](evidence/visual.log) chega a /rotina. Impacto nativo pendente. |
| F-035 | T11 | Pendente | Interação e acessibilidade por estado em web/iOS pendentes. |
| F-036 | T11 | Pendente | Interação e acessibilidade por estado em web/iOS pendentes. |
| F-042 | T11 | Pendente | Interação e acessibilidade por estado em web/iOS pendentes. |
| F-043 | T11 | Pendente | Interação e acessibilidade por estado em web/iOS pendentes. |
| F-044 | T11 | Pendente | Interação e acessibilidade por estado em web/iOS pendentes. |
| IA-027 | T12 | Pendente | Contratos de backend, permissões e limites da gamificação pendentes. |
| IA-070 | T12 | Risco/hipótese de ativação | [Hook](../../src/dados/moedas.ts) e [rota](../../src/app/(abas)/eu/recompensas.tsx) disponíveis no cliente. Resgate, downgrade e contrato/economia do servidor pendentes. |
| IA-071 | T12 | Risco/hipótese de ativação | [Hook](../../src/dados/moedas.ts) e [rota](../../src/app/(abas)/eu/recompensas.tsx) disponíveis no cliente. Resgate, downgrade e contrato/economia do servidor pendentes. |
| IA-072 | T12 | Limitado no cliente · P1 ativação | [Flag](../../src/dados/moedas.ts#L14) oculta entrada no [perfil](../../src/app/(abas)/voce.tsx#L59). Na web, [SoComPlanos](../../src/components/eu/Plus.tsx#L24) redireciona a rota para /voce. Com planos ativos no nativo, essa proteção difere da flag de moedas. RPC/resgate não verificados. |
| IA-073 | T12 | Pendente | Contratos de backend, permissões e limites da gamificação pendentes. |
| IA-074 | T12 | Pendente | Contratos de backend, permissões e limites da gamificação pendentes. |
| IA-076 | T12 | Risco/hipótese de ativação | [Hook](../../src/dados/moedas.ts) e [rota](../../src/app/(abas)/eu/recompensas.tsx) disponíveis no cliente. Resgate, downgrade e contrato/economia do servidor pendentes. |
| F-025 | T12 | Risco/hipótese de ativação | [Hook](../../src/dados/moedas.ts) e [rota](../../src/app/(abas)/eu/recompensas.tsx) disponíveis no cliente. Resgate, downgrade e contrato/economia do servidor pendentes. |
| F-040 | T12 | Pendente | Contratos de backend, permissões e limites da gamificação pendentes. |
| IA-047 | T13 | Pendente | Pesquisa, demanda e medição de produto independentes pendentes. |
| IA-102 | T13 | Pendente | Pesquisa, demanda e medição de produto independentes pendentes. |
| IA-103 | T13 | Pendente | Pesquisa, demanda e medição de produto independentes pendentes. |
| IA-104 | T13 | Pendente | Pesquisa, demanda e medição de produto independentes pendentes. |
| IA-105 | T13 | Pendente | Pesquisa, demanda e medição de produto independentes pendentes. |
| IA-106 | T13 | Confirmado no plano efetivo · decisão de produto | [planoNoAparelho](../../src/dados/regras/planos.ts#L122) força plus na web e esconde oferta; isso não demonstra entitlement no backend. |
| F-026 | T13 | Pendente | Pesquisa, demanda e medição de produto independentes pendentes. |
| IA-100 | T14 | Confirmado no consumidor · P1 condicional | [Plus.tsx L116](../../src/components/eu/Plus.tsx#L116) mostra o CTA conforme anúncios e usa callback vazio; ativação real pendente. |
| F-004 | T14 | Confirmado na configuração · Android | [app.json](../../app.json#L342) inclui ID de exemplo. Android fora do gate iOS, SDK compartilhado continua relevante. |
| F-024 | T14 | Risco condicional | [SDK](../../src/dados/anuncios.ts) e gating de cliente presentes. Posição e ativação nativas com anúncios de teste pendentes. |
| F-038 | T14 | Confirmado estático | [anuncios.ts](../../src/dados/anuncios.ts) contém comentário antigo e SDK_DE_ANUNCIOS=true. |
| F-012 | T15 | Limitado ao cliente · bloqueado externamente | [erros.ts](../../src/dados/erros.ts) inicializa SDK com filtro. Sem telemetria de teste para confirmar entrega ou descarte; ausência de captura aqui não prova falha do Sentry. |
| F-039 | T15 | Confirmado estático e no manifesto | [telas.js](../../testes-web/telas.js) exclui seis templates sem fixture, entre eles nota canônica e alias. O smoke não validou esses templates. |
