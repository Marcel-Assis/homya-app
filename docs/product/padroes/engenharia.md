# Padrão de engenharia do Homya

**Normativo — DEC-M-008, 01/12/2026.** Aplica-se a todo código novo ou alterado, incluindo Homya 1 e evolução 2.0. Marcel autorizou padrões e bibliotecas tecnicamente necessários, não novos gastos, alterações de produção ou migrações sem os controles vigentes. Exceções legadas são registradas, não justificativa para aumentar a dívida.

## 1. Princípios

- Clean Code, SOLID pragmático, KISS, DRY, YAGNI e arquitetura modular. Preferir funções puras e composição a hierarquias de classes. Não confundir código conciso com código comprimido: clareza e comportamento explícito antes de quantidade de linhas.
- Uma responsabilidade coesa por módulo; extrair quando há motivo concreto (mudança independente, duplicação de regra, dificuldade de teste ou fronteira de efeitos). Não criar arquivo, interface ou camada apenas por padrão. Evitar mega-hooks, componentes monolíticos, arquivos util.ts genéricos e barrels que criam ciclos.
- Uma fonte de verdade por regra, entidade e efeito; UI manual e IA usam o mesmo caso de uso. Não copiar regra para prompt, tela, outro fornecedor ou novo executor. O contrato do servidor/banco protege integridade e autorização independentemente do cliente.
- Nomes de domínio claros em pt-BR, verbos para ações, unidades e formatos explícitos. Comentários explicam motivo, invariantes e restrições, não repetem código. Funções exportadas têm contrato compreensível e comportamento de erro documentado quando não evidente.
- Não deixar placeholder com aparência funcional, retorno fictício, operação silenciosamente ignorada, TODO sem encaminhamento, duplicação temporária sem data/condição de remoção, exceção vazia que mascara erro ou promessa de sucesso não confirmado. Compatibilidade temporária explícita pode ser necessária para preservar usuários; registrar razão, teste, dono e condição de retirada.

## 2. Fronteiras de responsabilidade e dependências

Preservar organização existente, evoluir por fatia vertical. Não mover todas as pastas ou introduzir serviços sem ganho comprovado. Core, Components, Connect e Workspace são responsabilidades lógicas, não quatro repositórios.

| Fronteira | Localização atual ou alvo incremental | Responsabilidade |
|---|---|---|
| Workspace / rotas | src/app/ | Navegação, composição da tela e ciclo de vida; código não relacionado a rotas fora da pasta |
| Workspace / componentes | src/components/<domínio>/ e ui/ | Apresentação, acessibilidade, estado transitório de interface; sem acesso direto ao banco |
| Casos de uso | src/dados/<domínio>.ts, hooks e extrações específicas | Orquestrar regras, leitura, gravação e retorno; uma implementação para interação manual e IA |
| Core / domínio | src/dados/regras/<domínio>/ | Tipos, regras puras, validação, composição e cálculo, sem dependência de React, UI, Supabase, rede, relógio global ou fornecedor; receber entradas explícitas |
| Contratos e catálogo | supabase/functions/assistente/contrato.ts e módulos compartilháveis | Schemas, tipos e capacidades versionadas; portáveis Expo/Deno/Node; sem SDK, segredos ou importação de UI |
| Connect / infraestrutura | adaptadores locais, Edge Functions, fila, persistência | Transporte, autenticação, timeout, limites, erros, idempotência, sincronização; sem reproduzir regras de produto |
| Banco | supabase/migrations/, testes e tipos gerados | Dados canônicos, constraints, RLS, transações e regras que exigem autoridade do servidor |

Dependências seguem de UI para casos de uso e regras; adaptadores recebem contratos do domínio, nunca o contrário. Usar dependências explícitas e pequenas interfaces apenas nas fronteiras necessárias. Evitar ciclos. Isolar SDKs de IA e recursos de plataforma: nenhum fornecedor define o contrato do produto. Não introduzir novos imports de React/rede em regras puras; exceções existentes (incluindo adaptadores em pasta legada) ficam no inventário até extração comprovadamente segura. Não alterar APIs de consumidores de forma incompatível sem plano de transição.

## 3. Tipagem, composição e comportamento

- Manter TypeScript strict. Preferir unknown em entradas externas e validação em runtime antes de usar; tipos gerados de banco não são validação de resposta externa. Não adicionar any, as unknown as T, !, @ts-ignore ou @ts-nocheck para calar falha; exceção estreita, justificada, testada e registrada (interoperabilidade real). Não relaxar tsconfig ou lint para passar.
- Modelar variantes por união discriminada, estados explícitos e tratamento exaustivo. Desconhecido, vazio, zero, indisponível, pendente e confirmado são distintos. Não inventar valor ou duração ausente; estimativas declaradas.
- Validar formato, datas/fuso, limites, unidades, compatibilidade, referências, versão, escopo e permissões nas fronteiras. IA propõe, Core verifica, usuário aprova, executor e servidor revalidam. Nenhum campo extra habilita operação. Catálogo apenas capacidades existentes, não promessas; alterações de schema exigem testes de compatibilidade, versão e documentação.
- Tratar eventos repetidos, duplo toque, corrida, troca de conta/casa, operação obsoleta, timeout e falha parcial. Escrita sensível usa idempotência e estado esperado onde aplicável; não repetir automaticamente operação de resultado incerto sem mecanismo seguro. Diferenciar confirmação local de confirmação do servidor.
- Interface deve ter estados de carregamento, vazio, erro, indisponibilidade, sucesso confirmado e recuperação; controles estáveis, toque acessível, tema por tokens. Seguir padrão visual aprovado, sem mudança definitiva de navegação sem prints e aprovação.

## 4. Dados, segurança e compatibilidade

Aplicar G-DADOS e G-SEG: nenhum recadastro obrigatório, preservar IDs, recorrências, histórico, configuração, relacionamentos e escopo. Espaços são referências/visualizações, não cópias. Novas migrações aditivas e reversíveis quando possível; compatibilidade com clientes anteriores, teste de leitura/escrita, fila pendente, rollback de flag e restauração verificada. Nenhuma exclusão ou migração de produção sem autorização. Nunca usar dados pessoais reais como fixture ou incluir segredo, prompt, token ou conteúdo pessoal em log/telemetria. Falhar fechado quando não há identidade, permissão ou versão compatível. Autorização do servidor não depende de UI ou IA. Ver [reformulação](../../evolution/homya-2/reformulacao.md) e [protocolo](../protocolo-ia.md).

## 5. Dependências e ferramentas

Reutilizar ferramentas existentes antes de adicionar outra: TypeScript strict, ESLint/SonarJS/hooks, Jest, pgTAP, CI por impacto e índice/catálogos. Escolher nova biblioteca somente quando resolve necessidade real com custo/risco inferior à implementação manual. Registrar alternativas, licença, manutenção, compatibilidade com Expo/React Native/web/Deno/Node conforme fronteira, segurança transitiva, impacto de bundle, build, migração e saída; verificar documentação oficial da versão e avisos de segurança. Para Expo usar fluxo de instalação compatível definido em [expo.md](expo.md). Versionar lockfile; testar ambientes afetados. Sem SDK desnecessário, duplicação de bibliotecas, dependência abandonada, alteração de lockfile sem razão ou novo serviço pago sem autorização. Remover dependências comprovadamente sem uso após verificar imports estáticos, dinâmicos e configuração.

## 6. Verificação e definição de pronto (G-CODIGO)

Antes: ler AGENTS.md, usar context/impact, verificar consumidores, regras de módulo, alterações de banco, riscos e CI atual. Reproduzir defeito ou definir critério de aceitação; preservar comportamento antes de refatorar. Durante: alteração pequena em responsabilidade, lote abrangente por fluxo, não misturar formatação global com correção funcional, não editar arquivos gerados à mão.

| Evidência | Exigência proporcional ao risco |
|---|---|
| Tipos e lint | sem erros novos, sem supressão para esconder problema |
| Domínio | testes de comportamento, limites e regressão; casos negativos |
| Contrato/integração | schema, catálogo, executor e adaptadores concordam; inválido/versão antiga rejeitados |
| Dados/banco | pgTAP, RLS, integridade, concorrência, fila, compatibilidade e restauração conforme impacto |
| UI | fluxos principais, estados adversos, acessibilidade e aprovação visual quando aplicável |
| Documentação | símbolos e caminhos reais no catálogo, decisões e problemas atualizados, docs:sync/docs:check |
| Dependências | motivo e compatibilidade registrados; sem ciclo novo não justificado, código morto ou duplicação de regra introduzidos |
| Release | workflows aplicáveis verdes no SHA final, regressão integral funcional, gates G-DADOS/G-SEG/G-MVP e autorização existente |

Não confundir teste preparado com executado, CI cancelado com aprovado, revisão estática com auditoria completa. Não alterar expectativas de teste para esconder comportamento incorreto; atualizar somente quando regra de negócio mudou justificadamente. Nenhuma aprovação automática por contagem de testes ou cobertura. Lint de estilo ou limite arbitrário de linhas não substitui revisão de arquitetura. Se não houver checkout local, declarar limitação e usar CI como evidência; não alegar execução de comandos. Se o CI falhar, diagnosticar logs e corrigir causa, sem contornar gates.

Para navegador, aplicar [testes-web.md](testes-web.md) (DEC-M-009): cobertura explícita, prontidão verificável, paralelismo limitado, regressão Full final. Otimizar custo por etapa medido, não quantidade de testes. Não retirar testes sem equivalência semântica ou remoção comprovada da funcionalidade.

## 7. Código compreensível por outras IAs

AGENTS.md é entrada obrigatória curta; o índice e os catálogos mapeiam funcionalidade, símbolo, regra, consumidor, teste, integrações e decisão. Cada alteração preserva IDs estáveis e atualiza as referências reais. Documentar contratos públicos, efeitos, restrições e casos de falha; manter detalhe no módulo certo em vez de replicar instruções por fornecedor. ADR/decisão para mudança estrutural, não comentários espalhados. Documento vivo registra estado comprovado, bloqueio e próximo passo, sem dados pessoais. Um agente novo deve localizar a regra canônica e seus testes sem depender de uma conversa antiga.

## 8. Aplicação gradual

Não reescrever app inteiro para atingir conformidade estética. Inventariar dívida por módulo, classificar P0 integridade/segurança, P1 bloqueio do MVP, P2 manutenção e P3 exploração. Corrigir dívida comprovada na fatia afetada; nova dívida exige justificativa, responsável e condição de retirada. G-CODIGO se aplica desde já às mudanças; mecanismos adicionais de fiscalização automática só após baseline, evitar bloquear legado por métrica arbitrária. A ausência de bugs não pode ser garantida; exigir evidência, transparência e correção contínua. Nenhuma nova biblioteca obrigatória neste lote documental.
