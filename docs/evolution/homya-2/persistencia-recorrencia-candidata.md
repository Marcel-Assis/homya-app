# Persistência candidata de recorrências H2

Esta fatia dá base relacional à projeção já integrada no #310. Não é migração oficial, escrita do usuário nem recurso ativo. Não expõe RPC pública e não altera tarefas avulsas ou compromissos existentes. O modelo é deliberadamente mínimo e privado.

| Entidade/campo | Função e integridade |
|---|---|
| series_tarefas | UUID da série, titular FK Auth, título, primeira data civil normalizada, fim inclusivo, hora, fuso IANA/UTC, regra, revisão. |
| intervalo | 1–90 dias; só na regra dias. |
| mascara_semana | 1–127; bit 0 domingo a bit 6 sábado; só semanal, converter explicitamente opts.w. |
| dia_mensal | 1–31 (ajusta ao último dia em mês curto) ou -1 último dia; só mensal. |
| excecoes_tarefas | PK titular+série+data original; FK composta, dia exibido independente, estado prevista/concluída/pulada, revisão. |
| projetar_serie_h2 | Função interna invoker com gate de sessão/flag e RLS; 31 dias no máximo, mantém entradas e saídas da janela e colisões sem fundir. |

Cardinalidade: titular 1:N séries; série 1:N exceções; ocorrências regulares calculadas, não materializadas. Transferência não muda a regra; conclusão após transferência preserva dia exibido e origem. A regra e identidade não podem ser reescritas nesta candidata. Triggers apenas protegem invariantes (fuso, pertença à série, revisão/identidade); não executam operações de negócio. Nenhum grant de escrita e nenhuma política de mutação foram concedidos; fixtures somente como administrador descartável. Datas 1001–9998 alinham limite atual da prova; fuso registrado, não faz conversão entre fusos. Projeção é interna por série, não contrato de agenda multi-série nem referência à IA.

Classificação: título e horários são dados pessoais privados; minimização e nenhuma telemetria. RLS em ambas as tabelas, papel executor sem login/bypass e leitura restrita ao titular; gate real em cada chamada de projeção. Sem E2EE, sem dados reais. Retenção e exclusão vinculadas à futura política de histórico/privacidade; sem cascata destrutiva.

Mapeamento H1: due_date → primeira, recurrence_days → intervalo quando simples, opts.w → máscara semanal, opts.m → dia mensal, repeat_until → ate. Exceções, completions e regras dependentes de conclusão, semanas alternadas, múltiplos horários, atenção progressiva, rodízio, checklists, prioridades e duração exigem política de mapeamento e fixtures; não converter silenciosamente. A edição de série futura deve versionar a regra sem destruir histórico. Histórico append-only, recibo, comando de criação/edição/conclusão, desfazer, revisão esperada, concorrência, recorte autorizado e integração ao workspace são a próxima fatia; sem autorização de escrita nesta versão.

CI usa CLI 2.58.5 no banco descartável, gera nome de migração via CLI e faz upgrade após a base intacta. Verifica integridade, isolamento, grants, revogação e projeção de transferências, colisão, conclusão, limite e mês bissexto. A candidata fica fora de migrations oficiais; não aplicar o artefato remotamente. Antes de oficializar, conciliar workflow com #312, provar rebuild/upgrade, HTTP e tipos da capacidade pública futura, revisar Advisors e obter aprovação específica. A prova SQL ainda não foi executada nesta sessão.

## Escrita interna de ocorrências — candidata dependente
Após testar o esquema inicial sem grants de escrita, o CI aplica separadamente operacoes_ocorrencias.sql, em ambiente descartável. Operações concluir, pular, reagendar e reabrir exigem revisão esperada (0 para ocorrência implícita), autorização viva e titular. Lock por operação e por ocorrência protege replay e concorrência; fingerprint distingue comandos diferentes. Recibo imutável contém estado/dia anterior e posterior somente para sucesso e não guarda título; FK ao registro de exceção, revisão única e RLS. Reabrir preserva dia exibido; se no dia original, mantém exceção com revisão para não perder histórico. Sem RPC pública, somente executor privado sem login. O namespace de UUID é específico de ocorrência nesta candidata; futura composição global de recibos deve explicitar namespaces. Testes SQL cobrem replay, UUID conflitante, revisão obsoleta, concluir/reabrir após transferência, colisão, isolamento, revogação, grants e histórico. Ainda faltam prova concorrente com dois clientes, criação/edição de série, recorte autorizado, aprovação, contrato público, integração Lab e desfazer genérico (reabrir não equivale a desfazer qualquer operação). Não aplicar remotamente nem afirmar validação antes de CI.

## Prova concorrente de ocorrências
Teste com dois processos psql independentes no container descartável, papel executor efetivo, sessão/flag sintéticas e transações sobrepostas. Verifica replay simultâneo com um recibo, concorrência de revisão entre conclusão/pulo e colisão do mesmo UUID com comandos diferentes. Limpa fixtures ao final. Preparado no CI após os asserts SQL; execução ainda não comprovada. Não substitui os testes de recorte, autorização da interface e HTTP da futura RPC.

## Compensação de ocorrência (candidata)
Desfazer somente a última operação confirmada da mesma ocorrência e titular, com revisão atual e UUID novo; restaura estado e dia anteriores em nova revisão, preservando recibos e exceção. Mesmo namespace de locks (data civil expressa em dias, independente de DateStyle); rejeita alvo trocado, desfazer de desfazer e revisão obsoleta. Replay idêntico devolve o recibo mesmo após alteração posterior, somente enquanto sessão e flag autorizam. Sem exposição pública, sem aprovação implícita ou execução pela IA. FK composta liga o recibo confirmado ao original, sem cascata. Ainda faltam recorte, revisão explícita pelo usuário, API e integração do cliente; não é desfazer universal. Provas SQL ampliadas; somente candidata descartável, CI pendente. A prova anterior de concorrência já passou no #314.

## Prova concorrente específica de compensação
Dois clientes psql com DateStyle diferentes disputam replay do desfazer (um recibo, uma nova revisão) e depois compensação versus reabertura (uma confirmação, um conflito). Usa a mesma stack e fixture concorrente, sem novos containers; fingerprint civil normalizado em dias também para operações normais. Alteração restrita à candidata ainda não oficializada; não substituir fingerprint de recibos já persistidos em produção. CI pendente.
