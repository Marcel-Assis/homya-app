# Inventário mestre — 3.1.2: índice de fontes

**Checkpoint 26/11/2026 | Estado: indexação documental e cobertura primária concluídas; cruzamento individual de evidências e revisão semântica pendentes; não deduplicado nem aprovado.**

Retomada de [DOC-47](../../acervo/v0.11/parte-11.md#L1117-L1759). Esta camada não é um segundo catálogo técnico nem backlog. Catálogos oficiais continuam em [módulos](../../../catalogos/modulos.yaml), [integrações](../../../catalogos/integracoes.yaml), [oportunidades](../../../../evolution/oportunidades/) e [auditoria](../../../../audit/FINDINGS.md).

Fontes oficiais reabertas em main: módulos blob cd939ded5a2c1159ca97825c1e6ee3160fd925ed, **38 IDs** (DOC-47 dizia 37, mas listava 27 + 11); integrações blob b063966a2786e5558323c0e0cfe38908ad23fffd, 43 IDs; FINDINGS blob a337c7f7009ba8e48031d521021271c2250ec596, 44 cabeçalhos F; ROADMAP blob 6fb29ee0499d8e40d89421617411d548c6f31fc5. A divergência 37/38 é correção de contagem, não novo domínio. Estados de código, produção, validação e execução não revalidados nesta rodada.

## Cobertura

| Lote | Tema | Originais | Reconstruídos | Frentes originais | Frentes contextuais | Relações VE/RPR mapeadas |
|---|---|---:|---:|---:|---:|---:|
| [01](lote-01-propostas.csv) | Dieta, Compras e Dinheiro | 139 | 0 | 18 | 0 | 0 |
| [02](lote-02-propostas.csv) | Tarefas, Projetos, Agenda e Rotina | 209 | 0 | 22 | 0 | 0 |
| [03](lote-03-propostas.csv) | Hábitos, Saúde e Bem-estar | 326 | 0 | 28 | 0 | 0 |
| [04](lote-04-propostas.csv) | Musculação, Corrida e Luta | 218 | 0 | 24 | 0 | 0 |
| [05](lote-05-propostas.csv) | Estudos, Leitura e Concentração | 244 | 0 | 26 | 0 | 0 |
| [06](lote-06-propostas.csv) | Casa, Moradores e Manutenção | 240 | 0 | 32 | 0 | 0 |
| [07](lote-07-propostas.csv) | Veículos | 96 | 0 | 0 | 20 | 96 |
| [08](lote-08-propostas.csv) | Entretenimento | 156 | 0 | 24 | 0 | 0 |
| [09](lote-09-propostas.csv) | Anotações, Listas e Captura | 254 | 0 | 36 | 0 | 0 |
| [10](lote-10-propostas.csv) | Personalização e experiência global | 320 | 0 | 40 | 0 | 0 |
| [11](lote-11-propostas.csv) | Gamificação e retenção | 328 | 0 | 36 | 0 | 0 |
| [12](lote-12-propostas.csv) | Monetização e crescimento | 400 | 72 | 48 | 0 | 72 |
| Total | | 2930 | 72 | 334 | 20 | 168 |

[Frentes — 354 linhas](frentes.csv) · [Manifesto das fontes e blobs](manifesto.json) · [Variante Patrimônio — 82 registros fora da contagem](variantes-patrimonio.csv).

A seleção nominal contém 2.930 propostas originais e 72 RPR novos (não os 72 PR históricos perdidos); 334 frentes originais e 20 EV de reconstrução contextual revisada. Os 82 PM de DOC-22 não entram na contagem nominal do lote 6, que usa PA de DOC-23, conforme acervo. Não presumir equivalência entre variantes: comparar semântica. Exportações alternativas DOC-50/52/53/55/56 permanecem no acervo sem duplicação na contagem. Não há recuperação literal da seção final de Veículos ou da etapa 3.1.2 histórica. Nenhum novo ID de funcionalidade oficial foi criado.

## Esquema de registros de fonte

- Chave composta Lxx:DOC-xx:ID original; para complementos L12:R12.4:RPRxx e L07:REV07:EVxx. Não usar ID curto isolado: PM, PC, PA, PR e F podem colidir. A chave de fonte não é ID de requisito consolidado.
- Título, ação e prioridade vêm da linha de fonte; aparar espaços de tabela e separadores é normalização de extração, não reescrita. Caminho desde a raiz, linha 1-based e SHA do blob permitem conferir a fonte imutável; a transcrição integral permanece no acervo. Campo vazio significa não informado/não atribuído, nunca prioridade zero. Ações ausentes em tabelas de três colunas permanecem vazias. GP47/GP48: coluna prioridade contém "Melhorar", sem prioridade numérica; preservada no campo bruto, não convertida em prioridade ou ação. ON05 e PL70: prioridade condicional literal.
- Origem distingue original, reconstrução analítica, reconstrução contextual revisada e variante fora da contagem. Indicadores conta_original/conta_complemento distinguem contagens; variante vale 0 nos dois.
- Domínios candidatos são agrupamento preliminar de documento/lote; não constituem proprietário final nem implicam existência de Jogos, Patrimônio ou listas estruturadas como módulos oficiais. Para frentes de lote 1/2, modulos_texto_original conserva texto explícito da tabela.
- Frente primária preenchida somente quando existe mapeamento no complemento publicado: VE→EV no lote 07 (96) e RPR→CE no 12.4 (72). Demais 2.834 propostas nominais têm campo vazio; relações não foram inferidas por semelhança textual. As 168 relações provisórias passaram na conferência de existência dos IDs de frente no mesmo lote, não em revisão semântica global.
- As 16 fundações FT01–FT16 permanecem em DOC-47: recorrências, disponibilidade, metas, temporizadores, modelos, notificações, permissões, sincronização/desfazer, automações, análises, captura, pesquisa, benefícios, eventos elegíveis, instrumentação, portabilidade. Preservar como candidatas; não inferir arquitetura física.

## Próxima camada — requisitos mestres

Após rastreabilidade e deduplicação, criar IDs mestres estáveis, título, descrição, fontes relacionadas (lista de chaves acima), domínio responsável/beneficiados, classificação e decisão com justificativa, estado técnico e evidência (documentado/localizado/estático/reproduzido/validado/não verificado/conflitante), prioridade original e consolidada separadas, dependências, aceitação, escopo comercial, risco, esforço, estado de execução, última verificação e responsável pela decisão. Não preencher desconhecidos por padrão; usar nulo/a definir. Relações são muitos-para-muitos: uma proposta pode gerar requisitos distintos; um requisito pode consolidar várias fontes. Reutilizar IDs oficiais I, IA, F e EVO; não sobrescrever documentação ou código existente.

## Validação e checkpoint

Foram extraídas linhas por documento, prefixo e sequência esperada, excluindo tabelas de referência que repetem IDs sem representar novas propostas. Releitura no GitHub dos 14 CSVs confirmou 3.002 registros na seleção nominal (2.930 originais + 72 novos), 354 frentes, 82 registros alternativos separados, unicidade das chaves, largura das linhas, referências de fonte e existência das 168 relações cadastradas. Não equivale a 3.002 requisitos únicos, aprovação, implementação ou validação da aplicação. Não houve testes de aplicativo ou nova inspeção de produção.

A primeira auditoria histórica (106 IA + 44 F) e o catálogo EVO continuam fontes relacionadas; inventário de evidências e relacionamento individual ainda pendentes. **Próximo checkpoint 3.1.3:** completar relações proposta→frente nos demais lotes, cruzar inventário com IA/F/EVO e catálogos, explicitar conflitos e cobertura antes de 3.2 (deduplicação). Conservar as fontes. Não aprovar funcionalidades nem retomar design nesta etapa.

## 3.1.3 — Progresso incremental (26/11/2026)

A indexação 3.1.2 acima é o checkpoint histórico; relações novas são uma camada separada, não sobrescrita das fontes. Lote 01: [139 relações primárias e 87 secundárias](relacoes/lote-01-frentes.csv), [cruzamento por frente, evidências e conflitos](relacoes/lote-01-cruzamento.md). Total nominal com primária: **307/3.002** (168 anteriores + 139 novas); **2.695 pendentes**. A contagem original de 168 no índice histórico continua correta para 3.1.2. Vínculos candidatos não são requisitos aprovados. Cruzamento individual e validação técnica continuam pendentes. Próximo: lote 02 (209 propostas, 22 frentes). Não iniciar 3.2 antes da cobertura e revisão semântica.

Lote 02 (26/11/2026): [209 relações primárias e 192 secundárias](relacoes/lote-02-frentes.csv), [cruzamento por frente, evidências e conflitos](relacoes/lote-02-cruzamento.md). Total nominal com primária: **516/3.002**; **2.486 pendentes**. Todas as 22 frentes cobertas por primárias candidatas. O relatório independente 02A não está no caminho tentado em main; consultados catálogo de problemas IA-023–032 e oportunidades oficiais, sem nova validação de código. Próximo: lote 03 (326 propostas, 28 frentes). Cruzamento individual permanece pendente.

Lote 03 (26/11/2026): [326 relações primárias e 539 secundárias](relacoes/lote-03-frentes.csv), [cruzamento por frente, evidências e critérios de segurança](relacoes/lote-03-cruzamento.md). Total nominal com primária: **842/3.002**; **2.160 pendentes**. Todas as 28 frentes receberam primárias candidatas. IA-050 registrado corrigido com validação de backend bloqueada; IA-065 refutado no contexto atual. Ações de remoção/exclusão JE11–13 preservadas; nenhum recurso aprovado. Próximo: lote 04 (218 propostas, 24 frentes). Cruzamento individual e validação técnica continuam pendentes.

Lote 04 (26/11/2026): [218 relações primárias e 381 secundárias](relacoes/lote-04-frentes.csv), [cruzamento por frente e conflitos esportivos](relacoes/lote-04-cruzamento.md). Total nominal com primária: **1.060/3.002**; **1.942 pendentes**. Todas as 24 frentes receberam primárias candidatas. IA-041/043/044/045 P1 e IA-042 P2 condicional preservados; IA-034 identificado apenas como risco análogo de cronômetro. Próximo: lote 05 (244 propostas, 26 frentes). Cruzamento individual e validação técnica permanecem pendentes.

Lote 05 (26/11/2026): [244 relações primárias e 412 secundárias](relacoes/lote-05-frentes.csv), [cruzamento por frente e conflitos de aprendizagem](relacoes/lote-05-cruzamento.md). Total nominal com primária: **1.304/3.002**; **1.698 pendentes**. Todas as 26 frentes receberam primárias candidatas. IA-039 reproduzido na regra P1; IA-034/040/043 P1 pendentes; F-039 P3 confirmado estático/manifesto. Estados históricos não revalidados. Próximo: lote 06 (240 propostas, 32 frentes). Cruzamento individual e validação técnica continuam pendentes.

Lote 06 (26/11/2026): [240 relações primárias e 544 secundárias](relacoes/lote-06-frentes.csv), [cruzamento por frente e conflitos domésticos](relacoes/lote-06-cruzamento.md), [conciliação das 82 variantes patrimoniais](relacoes/lote-06-variantes-patrimonio.csv). Total nominal com primária: **1.544/3.002**; **1.458 pendentes**. Todas as 32 frentes receberam primárias candidatas. Variantes PM: 45 correspondências diretas candidatas, 26 sobreposições parciais e 11 detalhes sem correspondência direta na seleção PA; todas fora da contagem nominal. Lote 07 já possui 96 relações VE→EV, sujeito à revisão global sem dupla contagem. Próximo lote pendente: 08 — Entretenimento (156 propostas, 24 frentes). Cruzamento individual IA/F/EVO, revisão de equivalências e validação técnica continuam pendentes.

Lote 08 (26/11/2026): [156 relações primárias e 420 secundárias](relacoes/lote-08-frentes.csv), [cruzamento por frente e conflitos de entretenimento](relacoes/lote-08-cruzamento.md). Total nominal com primária: **1.700/3.002**; **1.302 pendentes**. Todas as 24 frentes receberam primárias candidatas. IA-060/063 P2 pendentes; IA-068/082 P1 confirmados no seletor; estados históricos não revalidados. Jogos e lazer mantidos como domínios candidatos, sem novos módulos oficiais. Próximo: lote 09 (254 propostas, 36 frentes). Cruzamento individual e validação técnica continuam pendentes.

Lote 09 (26/11/2026): [254 relações primárias e 653 secundárias](relacoes/lote-09-frentes.csv), [cruzamento por frente e conflitos de captura e notas](relacoes/lote-09-cruzamento.md). Total nominal com primária: **1.954/3.002**; **1.048 pendentes**. Todas as 36 frentes receberam primárias candidatas. IA-061 corrigido no catálogo, backend bloqueado; IA-062/067/097 pendentes; IA-068/082 confirmados no seletor. IDs oficiais de módulos e integrações relidos. Listas e captura permanecem capacidades candidatas, sem novos módulos aprovados. Próximo: lote 10 (320 propostas, 40 frentes). Cruzamento individual e validação técnica continuam pendentes.

Lote 10 (26/11/2026): [320 relações primárias e 820 secundárias](relacoes/lote-10-frentes.csv), [cruzamento por frente e conflitos de experiência transversal](relacoes/lote-10-cruzamento.md). Total nominal com primária: **2.274/3.002**; **728 pendentes**. Todas as 40 frentes receberam primárias candidatas. IA-033/034 e achados de acessibilidade pendentes; IA-065 preservado como refutado; IA-077 corrigido no catálogo com backend bloqueado; IA-078–081 reproduzidos na fila; IA-082 confirmado no seletor. Próximo: lote 11 (328 propostas, 36 frentes); lote 12 mantém 400 propostas sem primária. Cruzamento individual, revisão semântica e validação técnica continuam pendentes.

Lote 11 (26/11/2026): [328 relações primárias e 993 secundárias](relacoes/lote-11-frentes.csv), [cruzamento por frente e conflitos de gamificação e retenção](relacoes/lote-11-cruzamento.md). Total nominal com primária: **2.602/3.002**; **400 pendentes**. Todas as 36 frentes receberam primárias candidatas. IA-035/069 corrigidos no catálogo com backend bloqueado; IA-070/071/072/076 preservados como riscos/gates de ativação; IA-074 e IA-104/105 pendentes. XP, pontos domésticos e moedas comerciais mantidos conceitualmente separados, sem aprovar nova economia ou ativação. Próximo: lote 12 (472 nominais, 72 RPR já relacionados, 400 restantes, 48 frentes). Cruzamento individual, revisão semântica e validação técnica continuam pendentes.

Lote 12 (26/11/2026): [472 relações primárias (400 novas + 72 RPR preservadas) e 1.643 secundárias](relacoes/lote-12-frentes.csv), [cruzamento comercial por frente](relacoes/lote-12-cruzamento.md). Total nominal com primária: **3.002/3.002**; **0 pendentes de primária**. 48 frentes com primária; complementos 12.4 e 12.7 reconciliados, preços e cenários preservados como hipóteses, não aprovação comercial.

[Gate de cobertura primária](relacoes/gate-cobertura-primaria.md): todos os 12 lotes reabertos e conferidos; 3.002 chaves únicas, 6.684 relações secundárias registradas, 353 frentes com primária e 354 com pelo menos uma relação (E18 do lote 01 tem seis secundárias e nenhuma primária). Lote 07 tem 96 primárias na fonte, sem secundárias na mesma convenção. Nenhum erro de cobertura, ID ou duplicidade nos controles estruturais realizados. **3.1.3 ainda aberta**: próximo passo uniformizar lote 07 e cruzamento por frente, validar IDs oficiais em todos os cruzamentos e completar relações individuais IA/F/EVO/FT antes de 3.2. Nenhuma proposta aprovada, nenhuma venda ou código alterado.

Uniformização do lote 07 (26/11/2026): [96 primárias preservadas e 449 secundárias novas](relacoes/lote-07-frentes.csv), [cruzamento das 20 EV contextuais](relacoes/lote-07-cruzamento.md). Releitura e validação de chaves, frentes e correspondência exata das primárias; nenhuma nova proposta ou frente. Total atualizado: **3.002/3.002 primárias, 7.133 secundárias, 354/354 frentes relacionadas** (353 com primária). [Gate atualizado](relacoes/gate-cobertura-primaria.md). As 12 matrizes seguem a mesma convenção. Próximo passo: auditoria sistemática de IDs oficiais IA/F/EVO/I e módulos nos cruzamentos dos 12 lotes, corrigindo referências inválidas ou ambíguas e preservando proveniência; depois cruzamento individual IA/F/EVO/FT. Etapa 3.1.3 permanece aberta. Nenhum código alterado.
