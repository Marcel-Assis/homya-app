| Treino e Corrida           | Próxima etapa    |
| Saúde e Sono               | Pendente         |
| Estudos e Leitura          | Pendente         |
| Demais funcionalidades     | Pendente         |
| Gamificação                | Parcial          |
| Personalização             | Parcial          |
| UX/UI transversal          | Pendente         |
| Retenção                   | Parcial          |
| Monetização                | Parcial          |
| Revisão adversarial        | Pendente         |

A auditoria permanece fundamentada na inspeção de código e documentação pública dos concorrentes. Ainda faltam os testes funcionais, a validação do backend, a inspeção visual integral e a reconciliação do inventário. Nenhum módulo foi declarado completamente auditado.

**Próxima etapa — 3A: Hábitos, Treino, Corrida, Saúde, Estudos e Leitura.**

Nessa etapa, investigaremos especialmente Hevy, Strong, Strava, Habitify, Finch, Streaks, Apple Health, Medisafe, Forest e outros aplicativos especializados, buscando fazer com que cada funcionalidade do Homya seja competitiva individualmente e ainda mais valiosa quando integrada às demais.
<!-- FIM AUD-04 -->


---

## AUD-05 — Texto colado (5)(2).txt

<!-- INICIO AUD-05 -->
# **Auditoria independente — Etapa 3A**

## **Hábitos, Treino, Corrida, Estudos e Leitura**

Nesta etapa, ficou evidente uma questão estrutural importante: o Homya utiliza uma arquitetura genérica de hábitos para armazenar funcionalidades especializadas.

Isso facilita a integração entre módulos, mas também impõe limitações que não existem necessariamente nos aplicativos especializados. Um diário de treino, por exemplo, precisa armazenar sessões, exercícios e séries; uma biblioteca de leitura precisa preservar livros durante anos.

**Minha recomendação é manter o conceito integrado de hábitos, mas permitir que cada especialidade possua um modelo de dados adequado à sua complexidade.** O usuário não precisa perceber essa diferença técnica.

## **1. Novos problemas identificados**

**IA-039 — Livros antigos podem desaparecer da estante** P1

O código limita o tamanho da configuração da biblioteca e remove livros concluídos para acomodar novos registros. Também existe um limite de 60 livros na lista armazenada.

Para alguém que pretende substituir Goodreads, StoryGraph ou uma planilha de leitura, perder parte da biblioteca é inaceitável.

[Evidência — leitura.ts, linhas 63–71](https://github.com/Marcel-Assis/homya-app/blob/35ebd247863ca21dfb2acd26e37479aede6a43ea/src/dados/regras/habitos/leitura.ts?utm_source=chatgpt.com#L63-L71).

**IA-040 — Atualização de leitura pode atingir o livro errado** P1

O formulário identifica registros pelo livro e pela data, mas a função genérica utilizada para atualizar o registro procura apenas hábito, usuário e data.

Se houver dois livros registrados no mesmo dia, existe risco de atualizar o registro incorreto.

[Evidência — Registrar.tsx](https://github.com/Marcel-Assis/homya-app/blob/35ebd247863ca21dfb2acd26e37479aede6a43ea/src/components/eu/Registrar.tsx?utm_source=chatgpt.com#L1033-L1043) e [habitos.ts](https://github.com/Marcel-Assis/homya-app/blob/35ebd247863ca21dfb2acd26e37479aede6a43ea/src/dados/habitos.ts?utm_source=chatgpt.com#L97-L105).

**IA-041 — O ritmo de corrida pode ser calculado incorretamente** P1

Corridas realizadas no mesmo dia são agrupadas. Se uma delas não possuir duração registrada, sua distância entra no cálculo, mas seu tempo não.

Exemplo sintético

Primeira corrida

**5 km · 30 min**

Segunda corrida

**5 km · tempo desconhecido**

Pace resultante da agregação

## **3:00/km**

Pace da corrida cronometrada

## **6:00/km**

[Evidência — Registrar.tsx, linhas 435–442](https://github.com/Marcel-Assis/homya-app/blob/35ebd247863ca21dfb2acd26e37479aede6a43ea/src/components/eu/Registrar.tsx?utm_source=chatgpt.com#L435-L442).

**IA-042 — Treinos diferentes no mesmo dia não possuem identidade própria** P2

O registro de musculação utiliza a combinação exercício e dia. Assim, realizar o mesmo exercício em duas sessões diferentes pode resultar na substituição do registro anterior.

Recomendo introduzir sessões independentes, preservando o histórico por treino, exercício e série.

[Evidência — habitos.ts, linhas 154–171](https://github.com/Marcel-Assis/homya-app/blob/35ebd247863ca21dfb2acd26e37479aede6a43ea/src/dados/habitos.ts?utm_source=chatgpt.com#L154-L171).

**IA-043 — Registrar um hábito pode concluir outras tarefas com o mesmo nome** P1

A integração procura tarefas abertas pelo título. Isso permite que atividades distintas, mas com nomes iguais, sejam concluídas simultaneamente.

É o mesmo problema arquitetural identificado anteriormente na integração com Projetos: vínculos por nomes, em vez de identificadores persistentes.

[Evidência — habitos/tarefas.ts, linhas 75–84](https://github.com/Marcel-Assis/homya-app/blob/35ebd247863ca21dfb2acd26e37479aede6a43ea/src/dados/regras/habitos/tarefas.ts?utm_source=chatgpt.com#L75-L84).

Esses problemas foram identificados na leitura do código, sem reprodução na interface do aplicativo.

## **2. Outros achados desta etapa**

| ID     | Problema identificado                                                                                                           | Prioridade |
| ------ | ------------------------------------------------------------------------------------------------------------------------------- | ---------- |
| IA-044 | Uma carga inválida informada no treino pode ser interpretada como zero.                                                         | P1         |
| IA-045 | Informar calorias gastas em apenas uma atividade pode fazer o cálculo desconsiderar outras sessões do mesmo hábito naquele dia. | P1         |
| IA-046 | O cálculo de sono assume um tempo fixo de 15 minutos para adormecer. É necessário distinguir estimativa de medição.             | P2         |
| IA-047 | Existe um limite de dez hábitos ativos no formulário, independentemente da quantidade de especialidades disponíveis.            | P2         |

O IA-047 merece atenção estratégica. Uma pessoa que utiliza o Homya para substituir vários aplicativos poderia facilmente ultrapassar esse limite.

Por exemplo, ao acompanhar água, sono, dieta, treino, corrida, leitura, estudos, peso, humor, respiração e dois hábitos personalizados, já teria doze hábitos ativos.

Precisamos investigar se essa restrição possui uma justificativa técnica ou se foi simplesmente uma decisão histórica.

# **3. Benchmarking — Treino**

Analisei principalmente o Hevy e o Strong, que oferecem funcionalidades especializadas de registro e acompanhamento de musculação.

| Funcionalidade                  | Hevy | Strong | Homya          |
| ------------------------------- | ---- | ------ | -------------- |
| Fichas personalizadas           | ✓    | ✓      | Existente      |
| Modelos de treino               | ✓    | ✓      | Existente      |
| Registro individual de séries   | ✓    | ✓      | Existente      |
| Cronômetro de descanso          | ✓    | ✓      | Existente      |
| Recordes pessoais               | ✓    | ✓      | Existente      |
| Histórico de cargas             | ✓    | ✓      | Existente      |
| Sugestão de progressão          | —    | —      | Existente      |
| Sessões independentes           | ✓    | ✓      | Aprimorar      |
| Superséries                     | ✓    | ✓      | Não verificado |
| RPE — esforço percebido         | ✓    | ✓      | Não verificado |
| Séries de aquecimento           | ✓    | ✓      | Não verificado |
| Biblioteca visual de exercícios | ✓    | ✓      | Não verificado |
| Volume por grupo muscular       | ✓    | ✓      | Não verificado |
| Exportação de registros         | ✓    | ✓      | Não verificado |
| Integração com Apple Health     | ✓    | ✓      | Não verificado |

As referências competitivas foram pesquisadas nas documentações oficiais do Hevy e Strong. Os traços indicam capacidades não confirmadas nesta pesquisa, e não necessariamente ausentes.&#x20;

[image](https://www.google.com/s2/favicons?domain=https://www.hevyapp.com\&sz=32)

hevyapp.com+3



O Homya já apresenta uma base interessante. Minha prioridade seria aprimorar a experiência **durante a execução do treino**, evitando que o usuário precise navegar repetidamente entre telas.

## **Proposta conceitual de registro de treino**

**Treino A — Peito e tríceps**

Exemplo conceitual

32:18

## **Supino reto**

Último treino: 40 kg · 12 repetições

| Série | Anterior | Kg | Reps | Feita |
| ----- | -------- | -- | ---- | ----- |
| 1     | 40 × 12  |    |      |       |
| 2     | 40 × 12  |    |      |       |
| 3     | 40 × 12  |    |      |       |
| 4     | 40 × 12  |    |      |       |

2 de 4 séries concluídas

960 kg de volume

**Evolução de carga**

28 kg32 kg36 kg40 kg44 kg01/1105/1109/1113/1117/1121/11

Essa simulação permite editar cargas, repetições e marcar séries. Não é uma reprodução da interface atual.

Também estudaria os recursos nativos do iOS, como Live Activities, para apresentar o cronômetro de descanso na tela bloqueada do iPhone, semelhante ao Hevy.&#x20;

[image](https://www.google.com/s2/favicons?domain=https://www.hevyapp.com\&sz=32)

Hevy App



# **4. Benchmarking — Corrida**

O Strava oferece registro por GPS, importação de atividades de outros dispositivos, histórico e controle de pausas durante as sessões.&#x20;

[image](https://www.google.com/s2/favicons?domain=https://support.strava.com\&sz=32)

Strava Help Center+2



| Funcionalidade                  | Situação do Homya |
| ------------------------------- | ----------------- |
| Registro de distância           | Existente         |
| Registro de duração             | Existente         |
| Pace médio                      | Corrigir precisão |
| Metas semanais                  | Existente         |
| Evolução de desempenho          | Existente         |
| Calorias gastas                 | Aprimorar cálculo |
| Múltiplas sessões por dia       | Aprimorar         |
| Divisão por quilômetro (splits) | Não verificado    |
| Corrida em esteira ou rua       | Não verificado    |
| Zonas de frequência cardíaca    | Não verificado    |
| Rastreamento por GPS            | Não verificado    |
| Importação do Apple Watch       | Não verificado    |
| Planejamento de corridas        | Não verificado    |

Não começaria implementando um sistema completo de GPS equivalente ao Strava. Para o Homya, inicialmente considero mais vantajoso investigar a importação de atividades pelo Apple Health.

Isso permitiria aproveitar informações coletadas por relógios e dispositivos compatíveis, reduzir registros manuais e alimentar os demais módulos. Essa integração exigirá permissões específicas e cuidados adicionais com privacidade.&#x20;

[image](https://www.google.com/s2/favicons?domain=https://developer.apple.com\&sz=32)

Apple Developer Documentation+2



# **5. Benchmarking — Hábitos**

As principais referências desta passagem foram Habitify e Streaks.

O Habitify permite distinguir hábitos concluídos, ignorados e pausados, além de oferecer lembretes contextuais e associação entre hábitos consecutivos. O Streaks oferece acompanhamento automático de determinadas metas utilizando dados do Saúde da Apple.&#x20;

[image](https://www.google.com/s2/favicons?domain=https://intercom.help\&sz=32)

Habitify: Help Center+3



O Homya já possui sequências, protetores, metas periódicas e pausas. A oportunidade é aprimorar esses mecanismos sem tornar a experiência punitiva.

| Recurso              | Direção recomendada                          |
| -------------------- | -------------------------------------------- |
| Sequências           | Preservar, mas tornar opcionais              |
| Pausas               | Preservar o histórico e facilitar a retomada |
| Dia difícil          | Integrar aos hábitos e metas flexíveis       |
| Hábitos consecutivos | Permitir encadear atividades                 |
| Lembretes            | Adaptar ao contexto e à rotina               |
| Registro automático  | Investigar Apple Health                      |
| Metas                | Permitir diferentes frequências e condições  |
| Agrupamento          | Organizar hábitos por áreas da vida          |

Um conceito particularmente interessante é o *habit stacking* (encadeamento de hábitos).

### **Minha rotina matinal**

1. Ao acordar, registrar o sono.
2. Depois, beber água.
3. Registrar o café da manhã.
4. Consultar as atividades do dia.
5. Iniciar a primeira atividade planejada.

Uma sequência personalizada, integrada à rotina e não dependente de cinco notificações distintas.

# **6. Benchmarking — Estudos**

O módulo de estudos do Homya já apresenta mais recursos do que um simples contador de horas.

| Funcionalidade                  | Situação       |
| ------------------------------- | -------------- |
| Cadastro de matérias            | Existente      |
| Ciclo de estudos                | Existente      |
| Peso das matérias               | Existente      |
| Pomodoro                        | Existente      |
| Registro de questões            | Existente      |
| Percentual de acertos           | Existente      |
| Contagem regressiva para prova  | Existente      |
| Revisões programadas            | Existente      |
| Melhor período do dia           | Existente      |
| Revisão espaçada adaptativa     | Não verificado |
| Flashcards                      | Não verificado |
| Simulados completos             | Não verificado |
| Anotações vinculadas a assuntos | Não verificado |

Pesquisei o Forest como referência em concentração e estatísticas de foco, e o Anki como referência em flashcards e repetição espaçada.&#x20;

[image](https://www.google.com/s2/favicons?domain=https://forestapp.cc\&sz=32)

forestapp.cc+2



Minha recomendação seria evoluir o módulo para um **gerenciador completo de aprendizado**, especialmente útil para estudantes, universitários e concurseiros.

## **Meu plano de estudos**

Exemplo conceitual · Esta semana

Tempo estudado

# **12h 40min**

Meta: 15 horas

Questões realizadas

# **180**

76% de acertos

**Desempenho por matéria**

Português

86%

Matemática

54%

Direito

79%

Informática

92%

**Próximas prioridades**

**Revisar Matemática**

Menor percentual de acertos

**Revisão de Direito**

Programada para hoje

O ciclo poderia opcionalmente considerar não apenas a quantidade de sessões realizadas, mas também o tempo dedicado, a proximidade da prova, os assuntos pendentes e o desempenho do estudante.

# **7. Benchmarking — Leitura**

O StoryGraph oferece estantes, estatísticas, desafios literários, etiquetas e importação de bibliotecas do Goodreads ou de planilhas compatíveis.&#x20;

[image](https://www.google.com/s2/favicons?domain=https://thestorygraph.freshdesk.com\&sz=32)

thestorygraph.freshdesk.com



| Funcionalidade                    | Situação do Homya      |
| --------------------------------- | ---------------------- |
| Livros em leitura                 | Existente              |
| Livros que deseja ler             | Existente              |
| Livros concluídos                 | Corrigir armazenamento |
| Meta anual                        | Existente              |
| Avaliação dos livros              | Existente              |
| Progresso de páginas              | Existente              |
| Previsão de conclusão             | Existente              |
| Cadastro por ISBN                 | Não verificado         |
| Importação de bibliotecas         | Não verificado         |
| Registro de citações              | Não verificado         |
| Anotações por livro               | Não verificado         |
| Releituras                        | Não verificado         |
| Estatísticas por gênero literário | Não verificado         |

A principal prioridade é eliminar o descarte automático de livros. Depois disso, investigaria a integração com anotações, estudos, tarefas e rotina.

# **8. Mudança arquitetural recomendada**

O problema estrutural identificado nesta etapa merece uma proposta própria.

Modelo atual simplificado

**Hábitos**

Configurações e registros genéricos

Treino

Corrida

Leitura

Estudos

Sono

Dieta

Arquitetura proposta para evolução

**Homya — camada integrada**

Hoje, metas, rotina, notificações e relatórios

**Treino**

Sessões, exercícios e séries

**Corrida**

Atividades e métricas

**Leitura**

Livros e sessões

**Estudos**

Matérias e desempenho

**Sono**

Episódios e medições

**Dieta**

Refeições e nutrientes

Não recomendo reescrever todo o aplicativo antes do lançamento. A mudança poderia acontecer progressivamente, conforme os módulos necessitarem de maior profundidade, preservando a compatibilidade dos registros existentes.

# **9. Retenção e monetização**

Esses módulos apresentam grande potencial de retenção porque possuem atividades que naturalmente se repetem durante meses ou anos.

| Funcionalidade | Motivo para retornar                       |
| -------------- | ------------------------------------------ |
| Treino         | Registrar sessões e acompanhar evolução    |
| Corrida        | Acompanhar desempenho e metas              |
| Estudos        | Cumprir planejamento e melhorar resultados |
| Leitura        | Registrar progresso e concluir livros      |
| Hábitos        | Manter e adaptar a rotina                  |
| Sono           | Acompanhar descanso e regularidade         |

Minha hipótese comercial seria manter os registros essenciais gratuitos e concentrar a assinatura Plus em análises avançadas, planejamento, personalização e automações.

O usuário precisa conseguir experimentar uma rotina completa antes de encontrar limitações que inviabilizem a proposta de centralização.

# **10. Progresso acumulado**

Achados acumulados

# **47**

Novos registros

# **9**

Documentos publicados

# **7**

Alterações funcionais

# **0**

[**03A — Hábitos, Treino, Corrida, Estudos e Leitura**](https://github.com/Marcel-Assis/homya-app/blob/docs/independent-audit/docs/independent-audit/modules/03A-habitos-treino-corrida-estudos-leitura.md?utm_source=chatgpt.com)

Relatório publicado com evidências, benchmarking e critérios de aceitação.

[**PROGRESS.md**](https://github.com/Marcel-Assis/homya-app/blob/docs/independent-audit/docs/independent-audit/PROGRESS.md?utm_source=chatgpt.com)

Checkpoint atualizado.

| Frente de auditoria                | Status           |
| ---------------------------------- | ---------------- |
| App Store e pré-lançamento         | Parcial          |
| Compras, Dieta e Finanças          | Análise avançada |
| Tarefas, Projetos, Agenda e Rotina | Análise avançada |
| Organização doméstica              | Análise avançada |
| Hábitos, Treino e Corrida          | Em análise       |
| Estudos e Leitura                  | Em análise       |
| Saúde e Sono                       | Próxima etapa    |
| Demais funcionalidades             | Pendente         |
| Gamificação                        | Parcial          |
| Personalização                     | Parcial          |
| UX/UI transversal                  | Pendente         |
| Retenção e monetização             | Parcial          |
| Revisão adversarial                | Pendente         |

Os 47 registros incluem defeitos, riscos, limitações e hipóteses de produto. Ainda não foram realizados testes nativos, testes de banco ou inspeção visual integral. O benchmarking comprova a oferta de funcionalidades dos concorrentes, mas não sua frequência de utilização.

**Próxima etapa — 3B:** aprofundar Sono, Água, Peso e Medidas, Ciclo Menstrual, Humor, Jejum, Respiração, Luta, Abandono de Maus Hábitos e Medicamentos. Nessa etapa, darei atenção especial à privacidade, precisão dos indicadores, notificações e integração com a saúde do usuário.
<!-- FIM AUD-05 -->


---

## AUD-06 — Texto colado (6)(2).txt

<!-- INICIO AUD-06 -->
# **Auditoria independente — Etapa 3B**

## **Saúde, Sono, Água, Ciclo Menstrual, Jejum e Medicamentos**

Nesta etapa, identifiquei uma distinção importante: os módulos relacionados à saúde exigem critérios mais rigorosos do que os demais.

Um erro em uma lista de tarefas pode causar inconveniência. Um erro em um lembrete de medicamento, em uma previsão menstrual ou em uma informação sobre jejum pode ter consequências mais sérias.

O Homya pode ser bastante completo nessa área, mas precisa distinguir claramente **registros pessoais, estimativas, medições e orientações de saúde**.

## **1. Novos achados prioritários**

**IA-048 — Informações fisiológicas do jejum apresentadas com precisão injustificada** P1 — Pré-lançamento

O código estabelece horários fixos para processos como cetose e autofagia, apresentando inclusive uma previsão de quando a próxima fase começará.

Entretanto, esses processos variam entre indivíduos e não podem ser determinados precisamente apenas pelo tempo transcorrido. A Cleveland Clinic destaca que não existem evidências suficientes para estabelecer o momento ideal de indução da autofagia em humanos.&#x20;

[image](https://www.google.com/s2/favicons?domain=https://my.clevelandclinic.org\&sz=32)

my.clevelandclinic.org



Recomendo preservar o cronômetro, mas remover a representação dessas etapas como acontecimentos fisiológicos confirmados. Também revisaria a promoção de jejuns prolongados.

[Evidência — jejum.ts, linhas 86–107](https://github.com/Marcel-Assis/homya-app/blob/35ebd247863ca21dfb2acd26e37479aede6a43ea/src/dados/regras/habitos/jejum.ts?utm_source=chatgpt.com#L86-L107).

**IA-049 — Horários de medicamentos associados pela posição na lista** P1 — Alto

Ao editar um tratamento, os horários antigos e novos são associados pela posição, não por um identificador permanente de cada horário.

Exemplo hipotético: inserir um horário intermediário

**Antes**

08h — Registro A

20h — Registro B

**Depois**

08h — Registro A

14h — Registro B

20h — Registro C

O identificador anteriormente associado às 20h passa a representar as 14h, podendo comprometer a interpretação do histórico.

Recomendo separar o tratamento, seus horários e os registros individuais de administração.

[Evidência — remedios.ts, linhas 65–90](https://github.com/Marcel-Assis/homya-app/blob/35ebd247863ca21dfb2acd26e37479aede6a43ea/src/dados/remedios.ts?utm_source=chatgpt.com#L65-L90).

**IA-050 — Privacidade inconsistente entre hábitos de saúde** P0 condicional

Humor, ciclo menstrual, jejum e abandono de hábitos são explicitamente privados. Entretanto, outros registros, como sono e peso, podem ser criados como compartilhados em casas com vários moradores, dependendo da configuração escolhida.

Recomendo que informações individuais de saúde sejam privadas por padrão, com compartilhamento específico e consciente.

A exposição efetiva depende das políticas do banco e ainda precisa ser testada.

[Evidência — form.ts, linhas 112–135](https://github.com/Marcel-Assis/homya-app/blob/35ebd247863ca21dfb2acd26e37479aede6a43ea/src/dados/regras/habitos/form.ts?utm_source=chatgpt.com#L112-L135).

## **2. Outros achados desta etapa**

| ID     | Problema identificado                                                                                                                 | Prioridade |
| ------ | ------------------------------------------------------------------------------------------------------------------------------------- | ---------- |
| IA-051 | Um tratamento semanal pode gerar um lembrete em um dia não selecionado quando sua data final antecede a primeira ocorrência prevista. | P1         |
| IA-052 | A análise de humor considera dias sem registros de sono ou água como dias em que as metas não foram atingidas.                        | P1         |
| IA-053 | A solicitação de registro de sono no Hoje está limitada ao período das 4h às 14h, independentemente da rotina do usuário.             | P1         |
| IA-054 | Os lembretes de hidratação não permitem intervalos que atravessem a meia-noite.                                                       | P2         |
| IA-055 | A previsão de término do jejum pode apresentar datas incorretas, e alterações na meta podem afetar indicadores históricos.            | P2         |
| IA-056 | As previsões menstruais precisam comunicar melhor sua margem de incerteza.                                                            | P1         |
| IA-057 | A economia calculada pelo abandono de um hábito pode ser confundida com dinheiro efetivamente economizado.                            | P2         |

Os dez novos registros estão acompanhados de evidências, propostas de correção e critérios de aceitação no relatório técnico.

# **3. Benchmarking — Medicamentos**

As principais referências foram o Medisafe e o próprio aplicativo Saúde da Apple.

[Using a GLP-1 for Weight Loss? These Apps Help You Stay on Track | NewBeauty](https://images.openai.com/static-rsc-4/Msi0AGiTNBRJ2jScUMcqRR3rFHoGDt48IPUtagcqCLYacizY7soeSP-V3De0j-OnhLlGaWzi5-McJCAlgbOOYAhZOEjQPzb_eAfe0NsJLMTRuRtJVVL1h9c1TOKobSlNoqhKw7OzIqpxuNUSfj9yK1rPP6XDMOEFFk57vkblQrg?purpose=inline)

**Medisafe**

Controle de tratamentos, lembretes de reposição e acompanhamento por uma pessoa autorizada.&#x20;

[image](https://www.google.com/s2/favicons?domain=https://help-center.medisafe.com\&sz=32)

Medisafe Help Center+1



[Cómo Apple está empoderando a las personas con su información de salud - Apple (LA)](https://images.openai.com/static-rsc-4/a65EX-d5EDN-g7DIE6LLpHbz5FALWKdUAhbSGPAds5fuHCVyEUKKFCxY5pVhGSJGLYyGv0lvkE9YRvR8PxTQb3V8u5lNk0cj13ZvoG8_w_Xc1mTfw47jDAULkRrVnJARRQiB0tYARn83YoWO4h_yJ8b8RnVTWkJT1UbR-tIxTXs?purpose=inline)

**Saúde da Apple**

Registro de medicamentos tomados ou ignorados, histórico de administração e lembretes adicionais quando não existe confirmação.&#x20;

[image](https://www.google.com/s2/favicons?domain=https://support.apple.com\&sz=32)

Apple Support (UK)+1



| Funcionalidade                                 | Situação no Homya     |
| ---------------------------------------------- | --------------------- |
| Cadastro de medicamentos                       | Existente             |
| Diferentes doses por horário                   | Existente             |
| Tratamentos com prazo final                    | Existente             |
| Recorrência personalizada                      | Existente             |
| Instruções de administração                    | Existente             |
| Interrupção do tratamento                      | Existente             |
| Histórico de doses                             | Aprimorar integridade |
| Controle de estoque                            | Não verificado        |
| Lembrete de reposição                          | Não verificado        |
| Distinção entre dose ignorada e não registrada | Não verificado        |
| Acompanhamento por cuidador autorizado         | Não verificado        |

## **Proposta de integração**

### **Gerenciamento integrado de medicamentos**

1. Cadastro do tratamento e horários prescritos.
2. Registro individual de administração.
3. Atualização do estoque disponível.
4. Identificação da necessidade de reposição.
5. Adição autorizada à lista de compras.
6. Registro da despesa após a compra efetiva.

O usuário conseguiria organizar seus tratamentos, prever despesas e evitar esquecer reposições sem precisar utilizar três ferramentas diferentes.

A integração não deveria alterar automaticamente horários ou doses prescritas, nem expor informações médicas aos moradores da casa.

# **4. Benchmarking — Sono**

[Sleep Cycle — Try Free for 30 Days](https://images.openai.com/static-rsc-4/iiKCpQT762WsGDV-JP6Z2lFSUrvgn2dL6FEQC6oFo5fdwesD4o2Cr2FD4sqyLDANcnSWPA9IY83TyYODkW6GBqPYHlmOHcDHcVkbD3KWlFC48k6xFJ6Hx-NJmYAGbiUz-fs3c2h5TpWCt79RQrs6V_DYrKTEl7NONKEq6W99ltQ?purpose=inline)

**Sleep Cycle**

Acompanhamento do sono, histórico, indicadores e tendências.&#x20;

[image](https://www.google.com/s2/favicons?domain=https://support.sleepcycle.com\&sz=32)

Sleep Cycle+1



[PK Auto Smart](https://images.openai.com/static-rsc-4/9MClATjW3lqxyU2TO4uuUrl0_VpxiaRMyivPPcBAmJj6GiKFkmQepfA6zLCkCT1z68CVgOsWBA3nKob5jPUncM6PctvxNsJULB87HKsfvGdwv4GUzMMR0QaOn8lx52fXviDKOr7SR4JfiB_BteZPaAMfQir-izAZr1x8vU70iCU?purpose=inline)

**Saúde da Apple**

Horários personalizados, metas de sono e informações coletadas por dispositivos compatíveis.&#x20;

[image](https://www.google.com/s2/favicons?domain=https://support.apple.com\&sz=32)

Apple Support



| Funcionalidade                  | Situação no Homya |
| ------------------------------- | ----------------- |
| Meta de horas de sono           | Existente         |
| Horários de dormir e acordar    | Existente         |
| Histórico                       | Existente         |
| Média de sono                   | Existente         |
| Dívida estimada de sono         | Existente         |
| Regularidade                    | Existente         |
| Adaptação a escalas de trabalho | Aprimorar         |
| Múltiplos períodos de sono      | Não verificado    |
| Registro de cochilos            | Não verificado    |
| Qualidade subjetiva do sono     | Não verificado    |
| Importação de dispositivos      | Não verificado    |

Considero a integração entre sono e escala de trabalho um dos diferenciais potenciais do Homya.

Uma pessoa que trabalha em turnos deveria conseguir configurar horários diferentes de descanso conforme cada tipo de dia, sem ser considerada irregular simplesmente por não possuir uma rotina convencional.

# **5. Benchmarking — Água, Humor e Ciclo Menstrual**

[WaterMinder - best water tracker app for your hydration needs!](https://images.openai.com/static-rsc-4/v3dqCuHLGBjIzu2lgtzSE0-qqfReSN9pIY_nYEAKhi1O08FHVS7-MO7KkjfbawBAfZJRhADi9RckCPm9OiKZAbXGQ9aWjFrMJphEx79gFNwEvjObZfTFtuBg0Gugnw9Pltsc1NtK7Gu9y6lDQssrg9y1jobz_WFwi_pPpi9NKNg?purpose=inline)

**WaterMinder**

Personalização de hidratação, lembretes e integração com Apple Watch.

**Aproveitar:** diferentes recipientes, registro rápido e lembretes adaptáveis à rotina.&#x20;

[image](https://www.google.com/s2/favicons?domain=https://waterminder.com\&sz=32)

Best Water Tracker App for Hydration



[Daylio: the most comprehensive mood tracking experience in paid version, good enough in free one - Journaling for Busy People](https://images.openai.com/static-rsc-4/uABnISVzmS4LquLbZqFFuma14CTNG1I0GAyp8v2xd3SOkZeBO4a9GHfP0mJalTYtZ5xJ0kZw4HN_Nt051KW0e0ksWhzJq_Qki7APertDZtGHFeZ8wKWTUVZKbRwojiP87TvEQ4fwNoAH4I1gzUeFXLMgXOId8vS5mnCiZ-hgMHk?purpose=inline)

**Daylio**

Diário de humor, atividades personalizadas, gráficos, estatísticas e exportação.

**Aproveitar:** registros rápidos e análises que relacionam atividades e bem-estar, sem confundir correlação com causalidade.&#x20;

[image](https://www.google.com/s2/favicons?domain=https://daylio.net\&sz=32)

Knowledge Base+1



[Period & Cycle Tracker for iOS and Android | Clue](https://images.openai.com/static-rsc-4/Lv58GYs_V--SqyZUlxYcOjcFXdPDJb31_TcNr4Mf6c68St60Kj2E4DTTZy-RI5-F7ZpJ33zcY6rd4RcfbpfiKMi1FGw8pjyQrOm3g9drE-tR9Lr4I2IuWXo6hxuioNS58n2OdxJOco4b5WDjXaC26aQZyWD2YVDKtbuWaDBVvEs?purpose=inline)

**Clue**

Acompanhamento menstrual, sintomas, previsões e tratamento de ciclos atípicos.

**Aproveitar:** personalização dos sintomas, histórico detalhado e transparência sobre a precisão das previsões.&#x20;

[image](https://www.google.com/s2/favicons?domain=https://support.helloclue.com\&sz=32)

Clue Support+2



## **Uma oportunidade: análises integradas de bem-estar**

O Homya pode relacionar informações que normalmente ficam distribuídas em aplicativos diferentes.

## **Meu bem-estar**

Exemplo conceitual · Últimos 7 dias · Dados fictícios

Sono

## **7h 20min**

Média registrada

Hidratação

## **2,1 L**

Média diária

Humor

## **4,1/5**

Média dos registros

Atividade física

## **4 sessões**

Nesta semana

**Registros de humor**

01,252,53,755SegTerQuaQuiSexSábDom

**Observações**

Ainda não existem registros suficientes para identificar uma associação consistente entre seu sono, atividades e humor.

Informações privadas

A qualidade dessa funcionalidade dependerá mais da confiabilidade dos dados do que da quantidade de gráficos apresentados.

# **6. Respiração, Luta, Jejum e Abandono de Hábitos**

| Módulo              | Referência                              | Evolução recomendada                                                        |
| ------------------- | --------------------------------------- | --------------------------------------------------------------------------- |
| Respiração          | Mindfulness da Apple                    | Ritmo configurável, áudio, vibração e duração personalizada                 |
| Luta                | Boxing Timer                            | Temporizador em segundo plano, modelos reutilizáveis e histórico de sessões |
| Jejum               | Aplicativos de acompanhamento alimentar | Cronômetro neutro, histórico e informações cientificamente responsáveis     |
| Abandono de hábitos | quitSTART                               | Registro de gatilhos, recuperação após recaídas e progresso acumulado       |
| Peso e medidas      | Apple Health e planilhas de evolução    | Múltiplas medidas, tendências, unidades e histórico integrado               |

O Boxing Timer anuncia funcionalidades como alertas sonoros, Live Activities, controle pelo Apple Watch e exportação do histórico. Já o quitSTART, desenvolvido no contexto do National Cancer Institute dos EUA, oferece apoio para retomar o progresso após recaídas.&#x20;

[image](https://www.google.com/s2/favicons?domain=https://apps.apple.com\&sz=32)

App Store+2



## **Abandono de hábitos integrado às finanças**

Essa funcionalidade possui potencial para oferecer um benefício concreto.

## **Economia potencial**

Simulação conceitual de abandono de um hábito que gera despesas.Gasto diário anterior (R$)

Dias sem o hábito

**30 dias**

0

90

180

365

Economia potencial acumulada

# **R$ 450,00**

Equivalente a R$ 5.475,00 em um ano sem esse gasto.

O valor poderia ser direcionado a uma meta financeira mediante confirmação de uma transferência realmente realizada.

Essa integração é particularmente interessante porque transforma uma mudança comportamental em um benefício econômico percebido, sem criar movimentações financeiras fictícias.

# **7. Apple Health como integração estratégica**

Considerando que o lançamento inicial será no iOS, acredito que o HealthKit deveria entrar no roadmap como uma integração transversal, e não como uma funcionalidade isolada.

Arquitetura proposta de importação de informações, condicionada às permissões e aos tipos de dados disponíveis.

Isso reduziria significativamente a necessidade de preenchimento manual. Entretanto, precisaremos tratar duplicidades, origem das medições, permissões e privacidade.

A Apple possui regras específicas sobre o tratamento de informações de saúde, incluindo restrições ao uso desses dados para publicidade.&#x20;

[image](https://www.google.com/s2/favicons?domain=https://developer.apple.com\&sz=32)

Apple Developer



Por isso, considero prioritário revisar a presença de anúncios nessas áreas antes do lançamento.

# **8. Retenção e monetização**

Nos módulos de saúde, adotaria uma estratégia comercial ligeiramente diferente dos demais.

| Funcionalidade                        | Grátis | Plus |
| ------------------------------------- | ------ | ---- |
| Registro básico de saúde              | ✓      | ✓    |
| Lembretes essenciais de medicamentos  | ✓      | ✓    |
| Histórico pessoal básico              | ✓      | ✓    |
| Configurações de privacidade          | ✓      | ✓    |
| Exportação básica dos próprios dados  | ✓      | ✓    |
| Relatórios avançados                  | —      | ✓    |
| Painéis personalizados                | —      | ✓    |
| Análises integradas de tendências     | —      | ✓    |
| Modelos avançados de rotina           | —      | ✓    |
| Automações e conveniências adicionais | —      | ✓    |

Evitaria usar rankings, punições, perda de pontos ou pressão comportamental em atividades relacionadas a medicamentos, peso, jejum e saúde.

Nesses casos, a retenção precisa surgir da confiança, da conveniência e do acompanhamento de resultados reais.

# **9. Progresso acumulado**

Achados acumulados

# **57**

Novos registros

# **10**

Documentos publicados

# **8**

Alterações funcionais

# **0**

[**03B — Saúde, Sono e Medicamentos**](https://github.com/Marcel-Assis/homya-app/blob/docs/independent-audit/docs/independent-audit/modules/03B-saude-sono-medicamentos.md?utm_source=chatgpt.com)

Relatório publicado com evidências, benchmarking e critérios de aceitação.

[**PROGRESS.md**](https://github.com/Marcel-Assis/homya-app/blob/docs/independent-audit/docs/independent-audit/PROGRESS.md?utm_source=chatgpt.com)

Checkpoint atualizado com sucesso.

## **Status geral**

| Frente                             | Status           |
| ---------------------------------- | ---------------- |
| App Store e pré-lançamento         | Parcial          |
| Compras, Dieta e Finanças          | Análise avançada |
| Tarefas, Projetos, Agenda e Rotina | Análise avançada |
| Organização doméstica              | Análise avançada |
| Hábitos, Treino e Corrida          | Análise avançada |
| Estudos e Leitura                  | Análise parcial  |
| Saúde e Medicamentos               | Análise avançada |
| Veículos                           | Pendente         |
| Filmes e séries                    | Pendente         |
| Anotações e metas                  | Pendente         |
| Configurações                      | Pendente         |
| Gamificação                        | Parcial          |
| Personalização                     | Parcial          |
| UX/UI transversal                  | Pendente         |
| Retenção e monetização             | Parcial          |
| Revisão adversarial                | Pendente         |

Continuam pendentes os testes nativos, a validação das permissões do banco, a revisão clínica dos conteúdos de saúde e a inspeção visual integral. Os 57 registros não correspondem necessariamente a 57 defeitos distintos, e nenhum módulo foi certificado como completamente auditado.

**Próxima etapa — 4A:** Veículos, Filmes e Séries, Anotações, Metas e Configurações.

Investigarei especialmente Drivvo, Fuelio, Letterboxd, TV Time, Notion, Google Keep e Apple Notes, buscando possibilidades de aprofundamento funcional e integração com os módulos já analisados.
<!-- FIM AUD-06 -->


---

## AUD-07 — Texto colado (7)(2).txt

<!-- INICIO AUD-07 -->
# **Auditoria independente — Etapa 4A**

## **Veículos, Filmes e Séries, Anotações, Metas e Configurações**

Nesta passagem, identifiquei que o Homya já oferece funcionalidades relativamente sofisticadas em módulos que poderiam parecer secundários.

O gerenciamento de veículos, por exemplo, possui controle de abastecimento, recargas elétricas, manutenção por quilometragem, orçamento e comparação entre gasolina e etanol. Esses recursos merecem ser preservados e aprimorados.

Entretanto, novamente encontrei problemas relacionados à preservação do histórico e à integridade das integrações.

## **1. Novos achados técnicos**

**IA-058 — Consumo de combustível pode ser atribuído ao combustível errado**

P1 — Alto

A função que calcula quilômetros por litro não inclui o tipo de combustível do abastecimento final na verificação de que o trecho utilizou apenas um combustível.

Isso pode distorcer a comparação de rendimento entre gasolina e etanol e, consequentemente, a recomendação de qual compensa financeiramente.

[Evidência — carro.ts, linhas 214–233](https://github.com/Marcel-Assis/homya-app/blob/35ebd247863ca21dfb2acd26e37479aede6a43ea/src/dados/regras/carro.ts?utm_source=chatgpt.com#L214-L233).

**IA-059 — Histórico de despesas veiculares pode ser descartado**

P1 — Alto

O registro de manutenção limita o histórico a 200 lançamentos por item. Quando esse limite é ultrapassado, registros antigos são removidos da estrutura utilizada para calcular despesas.

Além disso, excluir um veículo remove seus abastecimentos e registros de manutenção.

Recomendo permitir arquivar veículos vendidos e preservar suas despesas nos relatórios financeiros históricos.

[Evidência — dinheiro.ts, linhas 669–684](https://github.com/Marcel-Assis/homya-app/blob/35ebd247863ca21dfb2acd26e37479aede6a43ea/src/dados/dinheiro.ts?utm_source=chatgpt.com#L669-L684) e [carro.ts, linhas 58–77](https://github.com/Marcel-Assis/homya-app/blob/35ebd247863ca21dfb2acd26e37479aede6a43ea/src/dados/carro.ts?utm_source=chatgpt.com#L58-L77).

**IA-060 — Confirmar presença em um filme equivale a ter assistido**

P2 — Médio

Ao marcar uma sessão como assistida, o sistema considera que todos os moradores que anteriormente confirmaram presença assistiram efetivamente ao filme.

O ideal é distinguir intenção de participar, presença efetiva e histórico individual.

[Evidência — filmes.ts, linhas 154–160](https://github.com/Marcel-Assis/homya-app/blob/35ebd247863ca21dfb2acd26e37479aede6a43ea/src/dados/regras/filmes.ts?utm_source=chatgpt.com#L154-L160).

**IA-061 — Uma anotação privada pode originar uma tarefa não privada**

P0 condicional — Privacidade

Ao transformar uma anotação em tarefa, a privacidade só é preservada se houver mais de um morador naquele momento.

Caso uma pessoa more sozinha e posteriormente convide outro morador, a tarefa poderá estar configurada como compartilhada, apesar de ter sido originada de uma anotação privada.

O acesso efetivo precisa ser confirmado nas políticas do banco.

[Evidência — notas.ts, linhas 85–103](https://github.com/Marcel-Assis/homya-app/blob/35ebd247863ca21dfb2acd26e37479aede6a43ea/src/dados/notas.ts?utm_source=chatgpt.com#L85-L103).

## **2. Outros achados desta etapa**

| ID     | Problema identificado                                                                                                                   | Prioridade |
| ------ | --------------------------------------------------------------------------------------------------------------------------------------- | ---------- |
| IA-062 | Sair de uma anotação com erro no campo de lembrete ou vencimento pode provocar perda do texto digitado.                                 | P1         |
| IA-063 | Retornar um filme à lista de espera não remove todas as informações relacionadas ao seu estado de assistido.                            | P2         |
| IA-064 | Registrar manualmente o pagamento de uma dívida e pagar sua conta vinculada pode contabilizar o mesmo valor duas vezes na meta.         | P1         |
| IA-065 | A pausa global de hábitos pode afetar outros tipos de registros, como projetos e rotinas, dependendo da composição do contexto.         | P1         |
| IA-066 | Determinados cálculos financeiros consideram apenas o primeiro veículo ativo.                                                           | P2         |
| IA-067 | Transformar repetidamente uma anotação em tarefa pode criar duplicidades, pois não existe um vínculo persistente de origem nesse fluxo. | P2         |

Os achados IA-058, IA-064 e IA-065 ainda exigem validação funcional para confirmar seus efeitos. Os dez registros foram documentados com critérios específicos de aceitação.

# **3. Benchmarking — Veículos**

[Como acessar e usar o Drivvo para calcular gastos do seu carro - Canaltech](https://images.openai.com/static-rsc-4/KqSHxkEgPhOtAs51duaYuxhvgp3oOBy1HPHaO5iz8jdjYgctrvuRqpkcbtBOqpptEYW3_bKVoxgV8KQ2ZIoZwP3vNmd0LPeKzK3LkEVsU-G3cB6QNDWUrnV2shfsj6et48ENe7agZbPqudN_-I7aCQH3OSTMj8DIM5uUbFo_qco?purpose=inline)

**Drivvo**

Controle de abastecimentos, despesas, receitas, manutenção, viagens, custo por quilômetro e múltiplos veículos.&#x20;

[image](https://www.google.com/s2/favicons?domain=https://www.drivvo.com\&sz=32)

drivvo.com+1



[Fuelio | Gas Log, Mileage Tracker & Car Expense Manager](https://images.openai.com/static-rsc-4/FMjF-w6fYlkeAKFPPfcwORKiavbmKrHLQydtX2s_FmldzfFxa7nbRwXHWyCoF0tTrNdzCHNSgSNuUqIsPp6LaLVeiMvE_4TOehxFEYGV6un-xGnmyhnDR4BuvCzAbopI1yNg3XqlB-M3etJHK0JIR9UL27Nb7o4ko7_p5BmJQ8A?purpose=inline)

**Fuelio**

Histórico de abastecimentos, consumo, despesas, relatórios, importação e exportação de planilhas.&#x20;

[image](https://www.google.com/s2/favicons?domain=https://www.fuel.io\&sz=32)

Fuelio+3



| Funcionalidade                    | Situação no Homya     |
| --------------------------------- | --------------------- |
| Cadastro de carro e moto          | Existente             |
| Abastecimentos                    | Existente             |
| Recarga de veículos elétricos     | Existente             |
| Histórico de preços               | Existente             |
| Consumo médio                     | Validar precisão      |
| Comparativo gasolina/etanol       | Existente             |
| Manutenção por quilometragem      | Existente             |
| Manutenção por período            | Existente             |
| Orçamento de combustível          | Existente             |
| Integração financeira             | Aprimorar integridade |
| Múltiplos veículos                | Aprimorar             |
| Custo total por quilômetro        | Não verificado        |
| Arquivamento de veículos vendidos | Não verificado        |
| Controle de documentos            | Não verificado        |
| Importação e exportação CSV       | Não verificado        |
| Registro de viagens               | Não verificado        |

## **Proposta de evolução**

Transformaria o módulo Carro em uma central completa de gerenciamento veicular, integrada ao planejamento financeiro.

## **Meu veículo**

Exemplo conceitual

Despesas neste mês

# **R$ 846,00**

Orçamento mensal: R$ 1.000

Consumo médio

## **12,4 km/L**

Custo total por km

## **R$ 0,85**

Quilometragem

## **68.450 km**

Gasto anual

## **R$ 8.720**

**Despesas por categoria**

Combustível

Estacionamento

Manutenção

Seguro

**Próximas responsabilidades**

Troca de óleo

Em aproximadamente 550 km

Licenciamento

15 de dezembro

Seguro

20 de dezembro

O principal benefício seria integrar manutenção, tarefas, calendário, documentos e orçamento. O usuário teria uma previsão das próximas despesas, não apenas um histórico do que já gastou.

# **4. Benchmarking — Filmes e Séries**

Encontrei uma informação relevante durante a pesquisa: o TV Time anunciou o encerramento de seu serviço em 15 de julho de 2026. Por isso, substituí essa referência competitiva pelo Trakt.&#x20;

[image](https://www.google.com/s2/favicons?domain=https://techcrunch.com\&sz=32)

TechCrunch+1



[Why Letterboxd is still the only iPhone app real movie lovers need | iMore](https://images.openai.com/static-rsc-4/jQ_8xtQ3Y2lmkXJKdGFbRvYtCL2qk7ekpm8EH0KGzi2fmsQye-H2PFCj9nNyEN7ALymG0irTJz6BTltX07VtaNQXjQWXZRPhA5YgzyxjCuYXm7OHzJiKZnztpdWZwE1NhtpDbk6CTJnvVu_rUNiy3GNLNLdkRR5USzVam5Gig3k?purpose=inline)

**Letterboxd**

Diário cinematográfico, avaliações, listas personalizadas e histórico de sessões, incluindo filmes assistidos mais de uma vez.&#x20;

[image](https://www.google.com/s2/favicons?domain=https://support.letterboxd.com\&sz=32)

Letterboxd+1



[Trakt (@trakt) on X](https://images.openai.com/static-rsc-4/TWzpWbZd_BVZwgBwqo57kn3We-JJnd6Q9J-aS0h4eA5DcNMTgLKLIjES01ekb7_kHjIl_152zzYN7WqcB908hSR9OTRHpJoXmTsMT4RF16jhNeUOKAW1TjZmB5irXyxb1dOzi3NmwcMaBzuI8Y5X7A0cvPZ64IkhMuzqilk8STQ?purpose=inline)

**Trakt**

Acompanhamento de temporadas, episódios, próximos lançamentos e histórico individual.&#x20;

[image](https://www.google.com/s2/favicons?domain=https://roadmap.trakt.tv\&sz=32)

November 2026



| Funcionalidade                     | Situação no Homya |
| ---------------------------------- | ----------------- |
| Lista para assistir                | Existente         |
| Histórico de filmes                | Existente         |
| Avaliações individuais             | Existente         |
| Sessões compartilhadas             | Existente         |
| Confirmação de presença            | Existente         |
| Classificação por gênero           | Existente         |
| Integração com agenda              | Existente         |
| Reassistir e registrar nova sessão | Aprimorar         |
| Controle por temporada e episódio  | Não verificado    |
| Catálogo completo de títulos       | Não verificado    |
| Disponibilidade em streaming       | Não verificado    |
| Importação de histórico            | Não verificado    |

## **Proposta conceitual**

## **Meu entretenimento**

Exemplo de uma experiência integrada

[Interstellar Movie (2014) | Release Date, Review, Cast, Trailer, Watch Online at Amazon Prime Video, Apple TV (iTunes), BookMyShow Stream, Google Play Movies, Netflix, YouTube - Gadgets 360](https://images.openai.com/static-rsc-4/fpoua5lKct2OQM7sARvbhcjXrmRN4rFlQQhLqk7NHlQ-DpTbngRESkcXdvBTU2XgYNA5tvh7xqDfreAMvzAiBgypPKYQIf66aK3zZ7Dr6Tk033_KUcAqLC3k2moxBi00GQQfNj6VJrqcgd8znBtX2GWjQ56ictt1GJj0mIdcFUc?purpose=inline)

**Interestelar**

2014 · Filme

Sessão sexta-feira, 20h

2 moradores confirmaram presença

**Continuar assistindo**

[Breaking Bad | Rotten Tomatoes](https://images.openai.com/static-rsc-4/mJTfvbTVO_IuPRkxSnHI9GH0NFFFwPL5eY4fC6Rmv5SLkq8N2qeh8hosGJsGpuVWUasdSOjglnz2nM645Atjd_Dqv3JYFDVKOopz7ka4aV2Ostn1hxgRS0tDPN8HH5skXbPqxnGq8QoQztc8eQkyvWa9A54J6CFnxNvuf0rtx4Y?purpose=inline)

**Breaking Bad**

Temporada 3 · Episódio 5

30 de 62 episódios

## **24**

Filmes assistidos

## **8**

Séries acompanhadas

## **42h**

Lazer neste mês

Não investiria inicialmente na construção de uma rede social cinematográfica. A prioridade seria substituir o controle pessoal de filmes e séries, mantendo a experiência compartilhada entre moradores como diferencial.

# **5. Benchmarking — Anotações**

[Este aplicativo do Google vai tornar seu dia mais produtivo - Canaltech](https://images.openai.com/static-rsc-4/kYGxgzIRt7oB61ExWXydQ8LPtB7taVrjR_ILXIiElvSpjsy3rpmFb5LiM5BVSDXzlSG5A_HsvkTmVglk8nCUApOUGruA61lpQIUbEYD3CJf73ngOUVQKdk0E1mUb9rbKaRyxDIYX1rQQ-GtOMaZaL4mw3PvbSSgalX72LXjJAEQ?purpose=inline)

**Google Keep**

Captura rápida, etiquetas, cores, colaboração, listas e arquivamento.&#x20;

[image](https://www.google.com/s2/favicons?domain=https://support.google.com\&sz=32)

Google Keep Help+2



[How to Scan a Document or Handwritten Note on an iPhone : HelloTech How](https://images.openai.com/static-rsc-4/FZfq7LcB-X1LzjzBvogCbEhLUkaLrwiyl0_CjUYshxXMjTW0FDqyo_lpCvD7gmJ1cMiPdvQKgIrr5N3K4lRcfH2XHhM7jiM8PGBxAiSIkR9xFa7d71BfFbnH_YG_zjjwUHJN5ohpkh4qpL7ZtjmBulL2-hjLQVKJyz-XXApMVvU?purpose=inline)

**Apple Notes**

Anexos, digitalização de documentos, pastas, etiquetas, pesquisa e proteção de anotações.&#x20;

[image](https://www.google.com/s2/favicons?domain=https://apps.apple.com\&sz=32)

App Store+1



[Notion iPhone- / iPad-App - Kostenloser Download - CHIP](https://images.openai.com/static-rsc-4/ZROEyaw2GDOIfORlsQlBDcCFkLkTi2R5DKxo2e4wgpDAZYs3Bg6lJmDGAZcjAEMAiZSQho3hgK7ZpMUr64dlk_YY2eAtBYiqmu8l_Rn45mABGzQlCw62OXG7VFj49PqoV1x1fPqOSjaLP1aMndcJ8XyMg-HsLCxWWfzDyLgJbPY?purpose=inline)

**Notion**

Organização de conhecimento, relacionamento entre informações, documentos, projetos e exportação.&#x20;

[image](https://www.google.com/s2/favicons?domain=https://www.notion.com\&sz=32)

notion.com+2



| Funcionalidade              | Situação no Homya        |
| --------------------------- | ------------------------ |
| Anotações pessoais          | Existente                |
| Anotações compartilhadas    | Existente                |
| Pastas                      | Existente                |
| Checklists                  | Existente                |
| Pesquisa                    | Existente                |
| Lembretes                   | Existente                |
| Vencimentos                 | Existente                |
| Fixar e arquivar            | Existente                |
| Transformar em tarefa       | Aprimorar integração     |
| Salvamento automático       | Aprimorar confiabilidade |
| Etiquetas múltiplas         | Não verificado           |
| Formatação avançada         | Não verificado           |
| Anexos e fotografias        | Não verificado           |
| Digitalização de documentos | Não verificado           |
| Histórico de versões        | Não verificado           |
| Links entre anotações       | Não verificado           |

Também identifiquei limites atuais de 4.000 caracteres por anotação e 50 itens por checklist. Precisamos avaliar se essas restrições são compatíveis com a proposta de substituir ferramentas especializadas.

## **A anotação como elemento universal**

Em vez de simplesmente ampliar o editor de texto, permitiria vincular anotações aos demais módulos.

### **Vincular anotação a...**

Livro

Resumos e citações

Matéria

Conteúdo de estudos

Projeto

Planejamento e documentação

Veículo

Manutenções e documentos

Treino

Observações sobre exercícios

Dieta

Receitas e preparações

Finanças

Planejamento e comprovantes

Casa

Regras e instruções

Isso aproximaria o Homya da capacidade de relacionar informações do Notion, sem exigir que o usuário configure bancos de dados ou relações manualmente.

# **6. Metas — Uma oportunidade transversal**

Pesquisei também os modelos de acompanhamento de metas do Notion e as planilhas financeiras da Vertex42. Ambos oferecem referências interessantes para organizar objetivos, valores, ações e progresso.&#x20;

[image](https://www.google.com/s2/favicons?domain=https://www.notion.com\&sz=32)

notion.com+1



Minha proposta seria investigar uma central de metas de vida capaz de agregar funcionalidades de diferentes módulos.

Exemplo conceitual de meta integrada

# **Comprar meu carro**

Prazo: dezembro de 2027

Reserva financeira

# **R$ 8.500**

Meta: R$ 25.000

34% do valor necessário

Faltam R$ 16.500

**Plano de ação**

~~Definir modelo desejado~~

~~Pesquisar preços~~

Montar reserva financeira

Pesquisar seguro e documentação

Realizar a compra

**Módulos vinculados**

Dinheiro

Tarefas

Anotações

Agenda

A mesma estrutura poderia ser utilizada para passar em um concurso, concluir uma graduação, organizar uma viagem, reformar a casa ou alcançar um objetivo esportivo.

O progresso seria calculado a partir dos registros reais dos módulos vinculados, evitando preenchimento duplicado ou percentuais arbitrários.

# **7. Oportunidade estratégica: migração de outros aplicativos**

Quanto mais avanço na auditoria, mais considero a portabilidade de dados uma prioridade comercial.

| Origem                | Dados que poderiam ser importados    |
| --------------------- | ------------------------------------ |
| Excel e Google Sheets | Finanças, metas, treino e veículos   |
| Fuelio e Drivvo       | Abastecimentos e despesas veiculares |
| Letterboxd            | Histórico cinematográfico            |
| TV Time               | Arquivos anteriormente exportados    |
| Google Keep           | Anotações e listas                   |
| Goodreads             | Biblioteca e histórico de leitura    |
| Notion                | Anotações e informações estruturadas |
| Apple Health          | Medições autorizadas                 |

A viabilidade de cada importação dependerá dos formatos disponíveis, das permissões e das APIs existentes.

**O Homya não deveria exigir que o usuário abandone seu histórico para abandonar os aplicativos concorrentes.**

Uma boa ferramenta de importação pode reduzir a barreira de aquisição, enquanto a possibilidade de exportar os próprios dados aumenta a confiança no produto.

# **8. Retenção e monetização**

| Funcionalidade                               | Grátis | Plus |
| -------------------------------------------- | ------ | ---- |
| Controle veicular básico                     | ✓      | ✓    |
| Histórico de despesas                        | ✓      | ✓    |
| Anotações e checklists                       | ✓      | ✓    |
| Filmes e séries                              | ✓      | ✓    |
| Metas básicas                                | ✓      | ✓    |
| Exportação básica dos próprios dados         | ✓      | ✓    |
| Relatórios veiculares avançados              | —      | ✓    |
| Gerenciamento avançado de múltiplos veículos | —      | ✓    |
| Estatísticas avançadas de entretenimento     | —      | ✓    |
| Modelos e automações de metas                | —      | ✓    |
| Armazenamento adicional de anexos            | —      | ✓    |
| Painéis integrados personalizados            | —      | ✓    |

Essa divisão permanece uma hipótese comercial. A análise definitiva de preços, limites e paywalls será realizada em uma etapa própria.

# **9. Progresso registrado no GitHub**

Achados acumulados

# **67**

Novos registros

# **10**

Documentos publicados

# **9**

Alterações funcionais

# **0**

[**04A — Veículos, Filmes, Notas, Metas e Ajustes**](https://github.com/Marcel-Assis/homya-app/blob/docs/independent-audit/docs/independent-audit/modules/04A-veiculos-filmes-notas-metas-ajustes.md?utm_source=chatgpt.com)

Relatório publicado com evidências e critérios de aceitação.

[**PROGRESS.md**](https://github.com/Marcel-Assis/homya-app/blob/docs/independent-audit/docs/independent-audit/PROGRESS.md?utm_source=chatgpt.com)

Checkpoint atualizado com sucesso.

## **Status geral da auditoria**

| Frente                             | Status           |
| ---------------------------------- | ---------------- |
| App Store e pré-lançamento         | Parcial          |
| Compras, Dieta e Finanças          | Análise avançada |
| Tarefas, Projetos, Agenda e Rotina | Análise avançada |
| Organização doméstica              | Análise avançada |
| Hábitos, Treino e Corrida          | Análise avançada |
| Estudos e Leitura                  | Análise parcial  |
| Saúde e Medicamentos               | Análise avançada |
| Veículos                           | Análise parcial  |
| Filmes e Séries                    | Análise parcial  |
| Anotações e Metas                  | Análise parcial  |
| Configurações e Perfil             | Próxima etapa    |
| Gamificação                        | Próxima etapa    |
| Personalização                     | Próxima etapa    |
| Integrações transversais           | Parcial          |
| UX/UI transversal                  | Pendente         |
| Psicologia comportamental          | Parcial          |
| Retenção e monetização             | Parcial          |
| Revisão adversarial                | Pendente         |

Os 67 registros incluem defeitos, riscos, limitações e hipóteses. Permanecem pendentes a execução do aplicativo, os testes nativos, a validação do backend e a cobertura visual completa.

**Próxima etapa — 4B: Configurações, Perfil, Gamificação e Personalização.**

Nessa etapa, investigarei especialmente a economia de moedas, pontos, níveis, títulos, bordas, recompensas, desafios, ligas e mecanismos de progressão. Também analisarei como tornar a personalização suficientemente profunda para que cada usuário possa transformar o Homya no aplicativo de organização que melhor atende às suas necessidades.
<!-- FIM AUD-07 -->


---

## AUD-08 — Texto colado (8)(2).txt

<!-- INICIO AUD-08 -->
# **Auditoria independente — Etapa 4B**

## **Gamificação, Personalização, Perfil e Conta**

A investigação desta etapa revelou que o Homya possui uma estrutura de gamificação consideravelmente mais elaborada do que a maioria dos aplicativos convencionais de produtividade.

Existem pontos, níveis, títulos, bordas, sequências, missões em dupla, harmonia da casa, ligas, recompensas domésticas, surpresas aleatórias e um programa de moedas associado ao Plus.

Não recomendo eliminar essa estrutura. Recomendo reorganizá-la para que seja **um incentivo à organização, e não uma segunda atividade que o usuário precisa administrar**.

## **1. Novos achados técnicos**

**IA-068 — A exportação de dados é incompleta**

P1 — Alto

Encontrei uma funcionalidade de exportação que anteriormente estava classificada como não verificada: o Homya já permite baixar dados em JSON.

Entretanto, a implementação utiliza os dados carregados da casa atualmente selecionada e exporta apenas determinados campos.

Anotações, veículos, filmes, configurações completas de hábitos, detalhes das séries de musculação e outros registros não estão contemplados integralmente nessa função.

Para um aplicativo que pretende substituir diversas ferramentas e planilhas, essa limitação precisa ser corrigida.

[Evidência — exportar.ts, linhas 27–47](https://github.com/Marcel-Assis/homya-app/blob/35ebd247863ca21dfb2acd26e37479aede6a43ea/src/dados/regras/exportar.ts?utm_source=chatgpt.com#L27-L47).

**IA-069 — O cache das recompensas domésticas não distingue moradores da mesma casa**

P1 — Privacidade e consistência

O cache da loja de recompensas utiliza o identificador da casa, embora o resultado contenha informações como saldo e pedidos de resgate.

Em uma troca de conta no mesmo aparelho, existe risco de reutilizar temporariamente o resultado do usuário anterior. É necessário verificar se o logout já invalida esse cache.

[Evidência — pontos.ts, linhas 143–161](https://github.com/Marcel-Assis/homya-app/blob/35ebd247863ca21dfb2acd26e37479aede6a43ea/src/dados/pontos.ts?utm_source=chatgpt.com#L143-L161).

**IA-070 — Uma tentativa repetida de resgate pode gerar nova operação**

P1 — Integridade da economia de moedas

O resgate de moedas utiliza um identificador para evitar duplicidades, o que é positivo. Entretanto, esse identificador é gerado novamente a cada tentativa.

Se o servidor concluir um resgate, mas o aplicativo perder a resposta por uma falha de conexão, uma nova tentativa poderá ser interpretada como outra operação.

O comportamento definitivo depende das proteções do servidor.

[Evidência — moedas.ts, linhas 67–85](https://github.com/Marcel-Assis/homya-app/blob/35ebd247863ca21dfb2acd26e37479aede6a43ea/src/dados/moedas.ts?utm_source=chatgpt.com#L67-L85).

**IA-071 — Cancelar o Plus pode dificultar o acesso às moedas acumuladas**

P1 — Transparência comercial

O aplicativo informa que o saldo permanece guardado após cancelar o Plus. Entretanto, quando o plano passa a ser gratuito, a tela de recompensas substitui o saldo real por uma demonstração comercial.

Recomendo manter acessíveis o saldo existente, seu vencimento, o extrato e os códigos já resgatados, independentemente da assinatura.

[Evidência — recompensas.tsx, linhas 118–148](https://github.com/Marcel-Assis/homya-app/blob/35ebd247863ca21dfb2acd26e37479aede6a43ea/src/app/\(abas\)/eu/recompensas.tsx?utm_source=chatgpt.com#L118-L148).

**Observação importante:** na versão do código utilizada como referência para esta auditoria, a flag `MOEDAS_LIGADAS` está desativada. Portanto, os riscos desse programa devem ser resolvidos antes de sua ativação, e não necessariamente impedir o lançamento das funcionalidades que já estão disponíveis.

## **2. Outros achados desta etapa**

| ID     | Problema identificado                                                                                                       | Prioridade |
| ------ | --------------------------------------------------------------------------------------------------------------------------- | ---------- |
| IA-072 | A página de moedas possui um modo demonstrativo que precisa ser isolado dos ambientes de produção.                          | P1         |
| IA-073 | Existe uma possível divergência entre o limite diário de pontos para surpresas e os eventos contabilizados pelo aplicativo. | P2         |
| IA-074 | Informações históricas indisponíveis podem ser interpretadas como ausência de progresso na gamificação.                     | P1         |
| IA-075 | Alterações simultâneas de personalização em aparelhos diferentes podem sobrescrever preferências.                           | P2         |
| IA-076 | As regras de moedas precisam de maior clareza sobre limites, marcos, elegibilidade e sustentabilidade financeira.           | P2         |

Os riscos relacionados ao servidor ainda precisam de validação. Todos possuem critérios de aceitação registrados no relatório técnico.

# **3. Benchmarking de gamificação**

| Referência | Estratégia                                 | Aplicação no Homya              |
| ---------- | ------------------------------------------ | ------------------------------- |
| Duolingo   | Sequências, marcos e proteção de progresso | Consistência e retomada         |
| Finch      | Reforço positivo e recompensas emocionais  | Desenvolvimento pessoal         |
| Habitica   | RPG, recompensas e missões coletivas       | Cooperação doméstica            |
| Todoist    | Karma, níveis e metas de produtividade     | Gamificação discreta e opcional |

O Duolingo utiliza mecanismos de proteção de sequências; o Finch associa pequenas ações a recompensas e marcos; o Habitica oferece missões coletivas; e o Todoist permite configurar metas, celebrações e pausas na gamificação.&#x20;

[image](https://www.google.com/s2/favicons?domain=https://blog.duolingo.com\&sz=32)

blog.duolingo.com+3



O Homya pode aproveitar aspectos dos quatro modelos, sem necessariamente replicar suas identidades ou mecânicas.

# **4. Avaliação da gamificação existente**

| Funcionalidade           | Direção recomendada      |
| ------------------------ | ------------------------ |
| Pontos                   | Manter e simplificar     |
| Níveis                   | Manter                   |
| Títulos                  | Manter                   |
| Bordas de perfil         | Manter                   |
| Sequências               | Tornar mais flexíveis    |
| Protetores de sequência  | Manter                   |
| Recuperação de sequência | Aprimorar                |
| Missões em dupla         | Expandir                 |
| Harmonia da casa         | Revisar critérios        |
| Ligas entre casas        | Tornar opcionais         |
| Recompensas domésticas   | Expandir                 |
| Surpresas aleatórias     | Revisar                  |
| Moedas do Plus           | Validar antes de ativar  |
| Cupons e vales           | Validar sustentabilidade |

## **Uma arquitetura mais compreensível**

Separaria a gamificação em três sistemas, cada um com uma finalidade claramente definida.

**Progresso pessoal**

Minha evolução

Experiência, níveis, conquistas, títulos, bordas e consistência.

Disponível gratuitamente.

**Cooperação doméstica**

Nossa evolução

Pontos domésticos, missões coletivas, responsabilidades, desafios e recompensas definidas pelos moradores.

Disponível gratuitamente.

**Benefícios Plus**

Recompensas comerciais

Moedas, cupons, benefícios de parceiros e recompensas promocionais.

Condicionado à validação econômica e operacional.

Essa separação evitaria que o usuário precisasse entender simultaneamente diversos tipos de pontos, saldos, níveis e recompensas.

# **5. Gamificação personalizada**

Nem todos os usuários respondem positivamente aos mesmos estímulos.

Proponho investigar quatro modos de experiência, permitindo alternar entre eles sem perder o histórico.

## **Como você prefere acompanhar seu progresso?**

Simulação interativa de personalização

**Minimalista** — Apenas minhas informações e atividades.

**Evolução pessoal** — Níveis, conquistas e metas individuais.

**Cooperativo** — Objetivos compartilhados e progresso coletivo.

**Competitivo** — Rankings, ligas e desafios.

Prévia da experiência

## **Nível 12**

24 atividades realizadas nesta semana

750 de 1.000 XP

Um usuário que deseja apenas controlar suas finanças não deveria ser obrigado a lidar com rankings. Da mesma forma, alguém que gosta de RPG e progressão deveria poder explorar uma experiência mais elaborada.

# **6. Avaliação econômica das moedas do Plus**

Encontrei as seguintes regras no código:

| Regra                 | Recompensa   |
| --------------------- | ------------ |
| Dia ativo             | 5 moedas     |
| Semana completa       | 15 moedas    |
| Desafio semanal       | 20 moedas    |
| Desafio mensal        | 50 moedas    |
| Sequência de 30 dias  | 100 moedas   |
| Sequência de 100 dias | 300 moedas   |
| Sequência de 365 dias | 1.000 moedas |

Também estão previstos um teto mensal de 400 moedas, liberação após sete dias e validade de 12 meses.

Antes de ativar esse programa, precisamos descobrir quanto ele custará efetivamente ao Homya.

## **Simulador de sustentabilidade**

## **Economia de recompensas**

Projeção hipotética mensal, com valores ajustáveis

Assinantes Plus

**1.000**

Mensalidade (R$)

Custo por moeda (R$)

Média de moedas por assinante

**300**

Percentual de moedas resgatadas

**50%**

Receita bruta mensal

# **R$ 14.900,00**

Custo estimado das recompensas

# **R$ 3.000,00**

20.1% da receita bruta comprometida com recompensas

Receita restante antes dos demais custos

# **R$ 11.900,00**

Não inclui comissão da App Store, impostos, infraestrutura, atendimento, reembolsos ou custos operacionais.

Minha recomendação é lançar inicialmente a assinatura pelo valor das funcionalidades, e não pela promessa de recompensas financeiras.

O programa de moedas poderia se tornar um diferencial posteriormente, especialmente mediante parcerias comerciais que subsidiem parte dos benefícios.

Também será necessária uma análise das regras da Apple sobre itens aleatórios adquiridos mediante pagamento, cupons digitais e programas promocionais, conforme o enquadramento efetivo do programa.&#x20;

[image](https://www.google.com/s2/favicons?domain=https://developer.apple.com\&sz=32)

Apple Developer



# **7. Personalização profunda do Homya**

O aplicativo já possui personalização individual de seções, atalhos, visibilidade de funcionalidades e aparência.

Minha proposta é evoluir essa estrutura para quatro níveis independentes.

| Nível           | O que o usuário personaliza             |
| --------------- | --------------------------------------- |
| Funcionalidades | Quais módulos utiliza                   |
| Navegação       | Quais módulos aparecem no menu          |
| Conteúdo        | Cartões, indicadores, filtros e ordem   |
| Aparência       | Tema, cores, densidade e acessibilidade |

## **Configurações iniciais por perfil**

Em vez de apresentar todas as funcionalidades no primeiro acesso, poderíamos oferecer configurações iniciais completamente editáveis.

## **Configure seu Homya**

Protótipo de configuração inicialOrganização pessoal

Tarefas

Rotina

Hábitos

Anotações

Finanças

Casa

Compras

Agenda

Filmes

Estudos

Leitura

Treino

Dieta

Corrida

Água

Sono

Veículos

Metas

5 funcionalidades selecionadas

Todas

Qualquer funcionalidade pode ser ativada ou desativada posteriormente, sem excluir informações.

Isso permitiria que uma pessoa começasse utilizando o Homya exclusivamente como gerenciador financeiro e, gradualmente, descobrisse os demais recursos.

É também uma alternativa à proposta anterior do Claude de restringir o posicionamento do aplicativo à organização doméstica.

**Podemos simplificar a experiência sem reduzir a abrangência do produto.**

# **8. Roadmap preliminar desta etapa**

| Melhoria                                    | Impacto             | Esforço estimado |
| ------------------------------------------- | ------------------- | ---------------- |
| Exportação integral dos próprios dados      | Muito alto          | Alto             |
| Separar pontos, experiência e moedas        | Alto                | Médio            |
| Modos de gamificação                        | Alto                | Médio            |
| Configuração inicial por perfil             | Muito alto          | Médio            |
| Navegação personalizável                    | Alto                | Alto             |
| Gamificação cooperativa                     | Alto                | Médio            |
| Correção dos caches por usuário             | Muito alto          | Médio            |
| Preservação de preferências entre aparelhos | Alto                | Médio            |
| Validação econômica das moedas              | Muito alto          | Alto             |
| Parcerias para recompensas                  | Potencialmente alto | Alto             |

# **9. Progresso acumulado**

Achados acumulados

# **76**

Novos registros

# **9**

Documentos publicados

# **10**

Alterações funcionais

# **0**

[**04B — Gamificação, Personalização e Conta**](https://github.com/Marcel-Assis/homya-app/blob/docs/independent-audit/docs/independent-audit/modules/04B-gamificacao-personalizacao-conta.md?utm_source=chatgpt.com)

Relatório publicado com evidências, propostas e critérios de aceitação.

[**PROGRESS.md**](https://github.com/Marcel-Assis/homya-app/blob/docs/independent-audit/docs/independent-audit/PROGRESS.md?utm_source=chatgpt.com)

Checkpoint atualizado.

## **Status geral**

| Frente                              | Status           |
| ----------------------------------- | ---------------- |
| App Store e pré-lançamento          | Parcial          |
| Compras, Dieta e Finanças           | Análise avançada |
| Tarefas, Projetos, Agenda e Rotina  | Análise avançada |
| Organização doméstica               | Análise avançada |
| Hábitos, Treino e Corrida           | Análise avançada |
| Estudos e Leitura                   | Análise parcial  |
| Saúde e Medicamentos                | Análise avançada |
| Veículos, Filmes, Anotações e Metas | Análise parcial  |
| Gamificação                         | Análise avançada |
| Configurações e Perfil              | Análise parcial  |
| Personalização                      | Análise parcial  |
| Integrações transversais            | Próxima etapa    |
| UX/UI e acessibilidade              | Pendente         |
| Psicologia comportamental           | Parcial          |
| Retenção e monetização              | Parcial          |
| Revisão adversarial                 | Pendente         |

Continuam pendentes a execução do aplicativo, a validação do backend, a inspeção visual e a reconciliação completa do inventário. Os 76 registros não equivalem a 76 bugs distintos.

**Próxima etapa — 5A: Integrações transversais e arquitetura de dados.**

Essa será uma das etapas mais importantes para a proposta do Homya. Investigarei as relações entre todos os módulos, identificadores, duplicidades, sincronização, funcionamento offline, permissões e consistência dos registros, além de estruturar uma matriz de integrações existentes e potenciais.
<!-- FIM AUD-08 -->


---

## AUD-09 — Texto colado (9)(1).txt

<!-- INICIO AUD-09 -->
# **Auditoria independente — Etapa 5A**

## **Integrações transversais e arquitetura de dados**

Esta é uma das etapas mais importantes para a proposta comercial do Homya.

Até agora, encontramos problemas específicos em cada módulo. Entretanto, vários deles possuem a mesma origem: registros que deveriam estar relacionados são vinculados por nomes, datas ou valores, em vez de identificadores permanentes.

Também identifiquei problemas na estrutura responsável pela sincronização offline que merecem prioridade antes do lançamento.

## **1. Novos achados estruturais**

**IA-077 — O cache de dados não separa usuários da mesma casa**

P0 condicional — Privacidade

A cópia local dos dados utiliza apenas o identificador da casa, embora possa conter informações pessoais, financeiras e de saúde do usuário conectado.

Se dois moradores utilizarem o mesmo aparelho alternadamente, existe risco de carregar informações armazenadas durante a sessão anterior.

A separação deveria considerar simultaneamente a conta, a casa e a sessão. A exposição efetiva ainda precisa ser reproduzida.

[Evidência — dados.tsx, linhas 190–212](https://github.com/Marcel-Assis/homya-app/blob/35ebd247863ca21dfb2acd26e37479aede6a43ea/src/dados/dados.tsx?utm_source=chatgpt.com#L190-L212).

**IA-078 — Trocar de conta durante uma sincronização pode comprometer operações pendentes**

P1 — Integridade crítica

A fila de gravação utiliza variáveis globais. Quando uma conta é trocada, a fila é substituída, mas uma operação anterior pode continuar aguardando a resposta do servidor.

Quando essa resposta chega, a função remove o primeiro elemento da fila atual, que pode já pertencer à nova conta.

[Evidência — fila.ts, linhas 48–57 e 118–153](https://github.com/Marcel-Assis/homya-app/blob/35ebd247863ca21dfb2acd26e37479aede6a43ea/src/dados/fila.ts?utm_source=chatgpt.com#L118-L153).

**IA-079 — Alterações realizadas durante o envio podem ser descartadas**

P1 — Alto

A fila combina alterações consecutivas no mesmo registro, uma otimização válida para reduzir requisições. Entretanto, essa combinação não protege explicitamente a operação que já está sendo enviada.

Exemplo do cenário identificado

1. Usuário altera a quantidade de um produto para 2.
2. O aplicativo começa a enviar essa alteração.
3. Antes da resposta, o usuário altera a quantidade para 3.
4. A fila combina as alterações no mesmo elemento.
5. O servidor confirma a primeira alteração, e o elemento combinado é removido.

Quantidade esperada

**3**

Quantidade potencialmente persistida

2

[Evidência — fila-regras.ts, linhas 27–41](https://github.com/Marcel-Assis/homya-app/blob/35ebd247863ca21dfb2acd26e37479aede6a43ea/src/dados/fila-regras.ts?utm_source=chatgpt.com#L27-L41).

**IA-080 — Uma gravação recusada pode ser interpretada como bem-sucedida**

P1 — Alto

Atualmente, qualquer resposta HTTP 409 recebida durante uma inserção é tratada como sucesso.

Entretanto, esse código também pode representar uma violação de chave estrangeira, e não apenas um registro que já existe. A documentação oficial do Supabase confirma essa distinção.&#x20;

[image](https://www.google.com/s2/favicons?domain=https://supabase.com\&sz=32)

Supabase Docs



Isso pode fazer o aplicativo descartar uma operação que nunca foi persistida.

[Evidência — fila.ts, linhas 130–131](https://github.com/Marcel-Assis/homya-app/blob/35ebd247863ca21dfb2acd26e37479aede6a43ea/src/dados/fila.ts?utm_source=chatgpt.com#L130-L131).

Esses riscos estão fundamentados no código da aplicação. Não estou afirmando que já ocorreram com usuários reais.

## **2. Outros achados estruturais**

| ID     | Problema identificado                                                                                                                                   | Prioridade      |
| ------ | ------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------- |
| IA-081 | Falhas no armazenamento local podem deixar operações pendentes sem persistência, sem um aviso adequado ao usuário.                                      | P1              |
| IA-082 | Limites de carregamento podem comprometer a precisão de relatórios históricos e exportações.                                                            | P1              |
| IA-083 | Finalização de compras, classificação financeira e descontos são processados em operações separadas, permitindo inconsistências quando uma delas falha. | P1              |
| IA-084 | Concluir tarefas, atualizar projetos e registrar hábitos envolve gravações que podem apresentar resultados parcialmente bem-sucedidos.                  | P1              |
| IA-085 | Nem todas as operações possuem mecanismos de prevenção de duplicidade explicitamente identificados no cliente.                                          | P1 — investigar |
| IA-086 | A seleção da casa depende de um contexto enviado ao servidor, exigindo validação rigorosa das políticas de autorização.                                 | P1 — investigar |

### **Simulações realizadas**

Realizei três simulações isoladas reproduzindo trechos da lógica atual.

| Cenário                                 | Resultado                         |
| --------------------------------------- | --------------------------------- |
| Alteração durante sincronização         | Segunda alteração descartada      |
| Troca de conta durante envio            | Operação da nova conta descartada |
| Inserção recusada por chave estrangeira | Classificada como sucesso         |

Essas simulações reforçam os achados IA-078, IA-079 e IA-080. Ainda não representam testes executados dentro do aplicativo completo.

# **3. Limitações de histórico**

Outro ponto preocupante para um aplicativo que pretende acompanhar a vida do usuário durante anos são os limites encontrados nas consultas ao banco.

| Informação                    | Limite de carregamento identificado  |
| ----------------------------- | ------------------------------------ |
| Compras realizadas            | 80 registros                         |
| Despesas                      | Últimos 4 meses, até 3.000 registros |
| Tarefas concluídas            | Últimos 90 dias                      |
| Registros de conclusões       | Últimos 120 dias                     |
| Pagamentos                    | Últimos 12 meses                     |
| Filmes e séries               | 500 títulos                          |
| Anotações                     | 1.000 registros                      |
| Entradas de hábitos paginadas | 20.000 registros                     |

Esses limites não significam necessariamente que as informações são excluídas do banco. São limites nas consultas analisadas.

Entretanto, quando relatórios são calculados sobre os dados carregados no aparelho, precisamos garantir que não apresentem resultados incompletos como se fossem definitivos.

Minha recomendação é utilizar paginação para os históricos e consultas agregadas no servidor para os relatórios extensos.

# **4. Mapa de integrações do Homya**

Consolidei 32 relações entre funcionalidades no relatório técnico. Abaixo está uma representação simplificada da arquitetura que considero mais promissora.

Os módulos preservam suas funcionalidades especializadas, mas compartilham registros e relacionamentos quando necessário.

## **Matriz das principais integrações**

| Origem       | Destino             | Situação           |
| ------------ | ------------------- | ------------------ |
| Dieta        | Compras             | Aprimorar          |
| Compras      | Dinheiro            | Aprimorar          |
| Compras      | Histórico de preços | Aprimorar          |
| Estoque      | Dieta               | Proposta           |
| Hábitos      | Tarefas             | Aprimorar          |
| Tarefas      | Projetos            | Aprimorar          |
| Projetos     | Dinheiro            | Proposta           |
| Projetos     | Compras             | Proposta           |
| Rotina       | Hoje                | Existente, revisar |
| Rotina       | Disponibilidade     | Proposta           |
| Tarefas      | Gamificação         | Existente, revisar |
| Medicamentos | Hoje e tarefas      | Existente, revisar |
| Medicamentos | Compras             | Proposta           |
| Treino       | Dieta               | Aprimorar          |
| Corrida      | Dieta               | Aprimorar          |
| Sono         | Humor               | Aprimorar          |
| Veículos     | Dinheiro            | Aprimorar          |
| Filmes       | Agenda              | Existente, revisar |
| Anotações    | Tarefas             | Aprimorar          |
| Anotações    | Estudos             | Proposta           |
| Anotações    | Leitura             | Proposta           |
| Contas       | Metas financeiras   | Aprimorar          |
| Mural        | Agenda e tarefas    | Proposta           |
| Apple Health | Saúde e atividades  | Proposta a validar |

O relatório no GitHub inclui também as integrações transversais de permissões, notificações, assinatura, sincronização, exportação e gamificação.

# **5. O princípio central: registrar uma vez**

Recomendo estabelecer uma regra arquitetural para todo desenvolvimento futuro do Homya:

**Uma informação deve ser registrada uma única vez, independentemente de quantos módulos precisam utilizá-la.**

Por exemplo, ao realizar um treino:

**Treino concluído**

Um único registro de origem

60 minutos · 6 exercícios · 24 séries

**Treino**

Atualiza evolução

**Rotina**

Registra execução

**Tarefas**

Conclui atividade vinculada

**Dieta**

Atualiza gasto estimado

**Relatórios**

Atualiza indicadores

**Gamificação**

Atualiza progresso elegível

O mesmo princípio deve valer para compras, pagamentos, estudos, leitura, projetos e atividades domésticas.

Se o registro original for corrigido ou excluído, os módulos vinculados precisam refletir essa alteração de maneira consistente, respeitando as regras de histórico e privacidade.

# **6. Arquitetura atual versus proposta**

**Padrão encontrado em alguns fluxos**

Registro principal

Busca por nome, data ou valor

Gravações separadas

Risco de duplicidades e inconsistências.

**Arquitetura proposta**

Registro com ID único

Vínculos explícitos

Transação consistente

Rastreabilidade e integridade.

## **Precisamos mudar de tecnologia?**

**Não.** Minha recomendação permanece utilizar a infraestrutura existente.

| Tecnologia                   | Recomendação                  |
| ---------------------------- | ----------------------------- |
| React Native                 | Manter                        |
| Expo                         | Manter                        |
| Supabase                     | Manter                        |
| PostgreSQL                   | Manter                        |
| Cloudflare                   | Manter conforme necessidade   |
| RevenueCat                   | Manter                        |
| Arquitetura offline-first    | Manter e corrigir             |
| Modelo genérico de registros | Especializar progressivamente |

O PostgreSQL possui recursos suficientes para implementar relacionamentos, transações, restrições de integridade e funções de banco. O Supabase também oferece políticas de segurança por linha (RLS), fundamentais para a separação entre informações individuais e compartilhadas.&#x20;

[image](https://www.google.com/s2/favicons?domain=https://supabase.com\&sz=32)

Supabase Docs+1



Não vejo justificativa, nesta etapa, para reescrever todo o Homya ou introduzir uma infraestrutura de microsserviços.

# **7. Nova experiência de sincronização**

O funcionamento offline pode ser um diferencial importante, desde que o usuário saiba exatamente o estado de suas informações.

## **Sincronização**

Simulação dos estados propostos

Sincronizado

Sem internet

Sincronizando

Conflito entre aparelhos

Falha ao salvar

**Alterações salvas neste aparelho**

3 alterações aguardando conexão.

A interface precisa diferenciar uma informação salva localmente de uma informação efetivamente confirmada pelo servidor.

Isso se torna especialmente importante em ambientes compartilhados, nos quais vários moradores podem modificar a mesma lista, tarefa ou despesa.

# **8. Plano de testes estruturado**

Registrei sete grupos de validação para execução posterior em ambiente isolado.

| Grupo | Validação                                                     |
| ----- | ------------------------------------------------------------- |
| G1    | Sincronização, perda de conexão e troca de contas             |
| G2    | Privacidade, permissões, administradores e dependentes        |
| G3    | Integrações, duplicidades e operações parcialmente concluídas |
| G4    | Histórico, grandes volumes de dados e exportação              |
| G5    | Recorrências, escalas, horários e notificações                |
| G6    | Assinatura, cancelamento, restauração e limites               |
| G7    | Interface, acessibilidade e recuperação de erros              |

Os testes deverão incluir moradores de uma mesma casa, usuários de casas diferentes, contas com permissões distintas e dois aparelhos realizando alterações simultaneamente.

Não considero adequado executar esses cenários utilizando dados reais de produção.

# **9. Priorização estrutural**

1

**Isolamento de dados e sessões**

Privacidade entre contas e casas.

2

**Correção da fila offline**

Prevenir perda de registros e operações.

3

**Integridade das integrações**

Identificadores únicos, transações e prevenção de duplicidades.

4

**Preservação do histórico**

Paginação, relatórios, exportação e versionamento.

5

**Expansão das integrações**

Aumentar o valor percebido do ecossistema.

6

**Automações avançadas**

Reduzir progressivamente o trabalho manual do usuário.

Antes de acrescentarmos dezenas de funcionalidades competitivas, considero essencial fortalecer essa base. Caso contrário, cada nova integração poderá multiplicar os problemas existentes.

# **10. Progresso acumulado**

Achados acumulados

# **86**

Novos registros

# **10**

Integrações mapeadas

# **32**

Documentos publicados

# **11**

[**05A — Integrações, Arquitetura e Sincronização**](https://github.com/Marcel-Assis/homya-app/blob/docs/independent-audit/docs/independent-audit/integrations/05A-integracoes-arquitetura-sync.md?utm_source=chatgpt.com)

Relatório publicado com matriz de integrações, arquitetura proposta e plano de testes.

[**PROGRESS.md**](https://github.com/Marcel-Assis/homya-app/blob/docs/independent-audit/docs/independent-audit/PROGRESS.md?utm_source=chatgpt.com)

Checkpoint atualizado com sucesso.

## **Status geral da auditoria**

| Frente                              | Status                   |
| ----------------------------------- | ------------------------ |
| App Store e pré-lançamento          | Parcial                  |
| Compras, Dieta e Finanças           | Análise avançada         |
| Tarefas, Projetos, Agenda e Rotina  | Análise avançada         |
| Organização doméstica               | Análise avançada         |
| Hábitos, Treino e Corrida           | Análise avançada         |
| Estudos e Leitura                   | Análise parcial          |
| Saúde e Medicamentos                | Análise avançada         |
| Veículos, Filmes, Anotações e Metas | Análise parcial          |
| Gamificação                         | Análise avançada         |
| Configurações e Perfil              | Análise parcial          |
| Personalização                      | Análise parcial          |
| Integrações transversais            | Análise avançada         |
| Arquitetura e sincronização         | Análise avançada         |
| UX/UI e acessibilidade              | Próxima etapa            |
| Psicologia comportamental           | Parcial                  |
| Retenção                            | Pendente de consolidação |
| Monetização                         | Pendente de consolidação |
| Revisão adversarial                 | Pendente                 |

Os 86 registros incluem problemas, riscos, limitações e hipóteses. Nesta etapa, não foram realizadas alterações funcionais, consultas ao banco de produção ou testes nativos. O inventário anterior de 67 rotas e 93 janelas foi confirmado documentalmente, mas ainda não reconciliado de forma independente com a árvore completa do repositório.

**Próxima etapa — 5B: UX/UI, Design System, Acessibilidade e Navegação.**

Nela, questionarei as decisões visuais existentes, a hierarquia das informações, a identidade do Homya, a arquitetura de navegação, a carga cognitiva e a experiência de utilização, aplicando heurísticas de Nielsen, princípios de Gestalt, leis de UX e as diretrizes de interface da Apple.
<!-- FIM AUD-09 -->


---

## AUD-10 — Texto colado (10)(1).txt

<!-- INICIO AUD-10 -->
# **Auditoria independente — Etapa 5B**

## **UX/UI, Design System, Acessibilidade e Navegação**

Nesta etapa, analisei os componentes reutilizáveis que determinam a experiência visual e funcional de grande parte do Homya.

Minha avaliação preliminar é que **não precisamos abandonar a identidade visual existente, mas precisamos elevar o design system de um conjunto de padrões estéticos para um sistema completo de interação**.

O código já apresenta características positivas: tipografia padronizada, seis paletas de cores, modos claro e escuro, opções para daltonismo, animações, componentes reutilizáveis e suporte inicial a recursos de acessibilidade.

Entretanto, seguir um design system não garante, por si só, uma boa experiência de utilização.

## **1. Novos achados técnicos**

| ID     | Problema identificado                                                                                          | Prioridade   |
| ------ | -------------------------------------------------------------------------------------------------------------- | ------------ |
| IA-087 | Existem declarações duplicadas de rotas de Rotina e Metas na configuração da navegação.                        | P1 — validar |
| IA-088 | O contraste dos textos de exemplo nos campos está abaixo da referência de 4,5:1 para texto comum.              | P2           |
| IA-089 | O botão flutuante Criar pode permanecer na árvore de acessibilidade mesmo quando visualmente oculto.           | P1 — validar |
| IA-090 | Avisos de desfazer desaparecem após seis segundos e podem ser substituídos por outros avisos.                  | P1           |
| IA-091 | A reordenação de elementos depende de arrastar para usuários que não utilizam as ações do leitor de tela.      | P2           |
| IA-092 | Áreas de toque de gráficos podem se sobrepor quando existem muitos pontos.                                     | P2           |
| IA-093 | Informações secundárias de determinados componentes de lista não integram seu rótulo de acessibilidade padrão. | P1           |
| IA-094 | Componentes com alturas fixas e textos truncados apresentam riscos com fontes ampliadas.                       | P1 — validar |
| IA-095 | Tutoriais são considerados visualizados assim que abrem, mesmo quando não são concluídos.                      | P2           |
| IA-096 | Alguns estados semânticos dos controles não refletem integralmente seu estado funcional.                       | P2           |
| IA-097 | A captura universal perdeu o campo de texto, reduzindo a possibilidade de descoberta e registro rápido.        | P2 — produto |

São 11 novos registros, incluindo riscos de acessibilidade e hipóteses de melhoria da experiência.

## **2. Teste de contraste**

Calculei o contraste de algumas combinações reais encontradas nos tokens do Homya, utilizando a fórmula de luminância relativa do WCAG.

Combinações de cores existentes — referência índigo

Texto principal · Claro

17.94:1

Exemplo de texto

Texto principal · Escuro

17.16:1

Exemplo de texto

Botão base · Claro

5.17:1

Exemplo de texto

Texto de exemplo · Claro

3.20:1

Exemplo de texto

Texto de exemplo · Escuro

4.24:1

Exemplo de texto

Referência WCAG AA: 4,5:1 para texto comum. Os resultados não representam uma certificação de todas as paletas, gradientes e estados.

O contraste dos textos principais é excelente nessas combinações. Os textos de exemplo dos campos, entretanto, precisam de ajuste.

[Arquivo de tokens utilizado no cálculo](https://github.com/Marcel-Assis/homya-app/blob/35ebd247863ca21dfb2acd26e37479aede6a43ea/src/tema/tokens.ts?utm_source=chatgpt.com#L96-L129).

A Apple também recomenda adaptação a tamanhos ampliados de texto e áreas de interação confortáveis, preferencialmente de 44 × 44 pontos no iOS.&#x20;

[image](https://www.google.com/s2/favicons?domain=https://www.w3.org\&sz=32)

w3.org+3



# **3. Aplicação das dez heurísticas de Nielsen**

| Heurística                           | Principal melhoria recomendada                                 |
| ------------------------------------ | -------------------------------------------------------------- |
| Visibilidade do estado do sistema    | Indicar claramente sincronização, carregamento e falhas.       |
| Correspondência com o mundo real     | Utilizar conceitos e terminologias familiares ao usuário.      |
| Controle e liberdade                 | Permitir desfazer, restaurar, arquivar e cancelar alterações.  |
| Consistência e padrões               | Unificar filtros, formulários, navegação e comportamentos.     |
| Prevenção de erros                   | Apresentar consequências de alterações antes da confirmação.   |
| Reconhecimento em vez de memorização | Busca universal, atalhos e descoberta de funcionalidades.      |
| Flexibilidade e eficiência           | Personalização, captura rápida e edição em lote.               |
| Estética e minimalismo               | Priorizar informações relevantes sem eliminar funcionalidades. |
| Recuperação de erros                 | Preservar dados digitados e oferecer soluções específicas.     |
| Ajuda e documentação                 | Orientações contextuais e exemplos interativos.                |

As heurísticas foram relacionadas aos achados técnicos das etapas anteriores, seguindo a metodologia de avaliação de usabilidade do Nielsen Norman Group.&#x20;

[image](https://www.google.com/s2/favicons?domain=https://www.nngroup.com\&sz=32)

NN/G



# **4. Revisão da arquitetura de navegação**

Atualmente, o Homya apresenta cinco abas principais, com o perfil no topo e o botão Criar flutuante.

Identifiquei três alternativas que merecem ser consideradas.

## **Alternativas de navegação**

ConservadoraPersonalizávelOrientada à ação

## **Hoje**

Seu dia

# **3 de 5 atividades**

Registrar almoço

Concluir treino

Revisar orçamento

Hoje

Treino

Dinheiro

Tarefas

Explorar

O usuário escolhe seus três módulos favoritos. Os demais ficam disponíveis em Explorar.

Risco de mudança

**Médio**

Esforço estimado

**Médio**

Minha preferência preliminar é a **navegação personalizável**, pois atende diretamente à proposta de centralizar diversos aplicativos sem obrigar todas as pessoas a utilizarem a mesma organização.

Entretanto, manteria a navegação atual para o lançamento, corrigindo seus problemas, e validaria as alternativas antes de implementar uma mudança estrutural.

# **5. Retorno da captura universal**

Recomendo reconsiderar a decisão de remover o campo de texto do antigo Anotar.

O botão Criar poderia funcionar simultaneamente como mecanismo de registro rápido e descoberta de funcionalidades.

## **O que você deseja registrar?**

Possível ação identificada

**Novo gasto**

Dinheiro

**Criar manualmente**

Tarefa

Compromisso

Gasto

Compra

Hábito

Anotação

Treino

Projeto

Protótipo interativo com reconhecimento simples de palavras. Não utiliza IA nem registra informações reais.

Experimente digitar frases como:

- Gastei 35 reais no mercado.
- Comprar leite e ovos.
- Treinar amanhã.
- Reunião amanhã.

A identificação da intenção deveria apenas sugerir o formulário correspondente, permitindo revisar todas as informações antes de salvar.

# **6. Direção estética do Homya**

Minha recomendação não é simplesmente aplicar gradientes, efeitos de vidro ou seguir tendências visuais. O Homya precisa possuir uma identidade reconhecível e funcional.

A paleta índigo atual pode continuar representando a marca, enquanto outras cores auxiliam na identificação das áreas.

### **Sistema visual conceitual**

Marca

\#545CE7

Finanças

\#2563EB

Organização

\#16835D

Estudos

\#8B5CF6

Casa

\#C47720

Bem-estar

\#087E8B

**Cores semânticas independentes**

Concluído

Atenção

Problema

Essa é uma proposta de direção visual, não uma paleta integralmente validada. As cores precisariam ser testadas nos diferentes temas e contextos.

Também evitaria transformar cada módulo em um aplicativo visualmente diferente. A distinção por área deve facilitar a orientação, sem comprometer a unidade da marca.

# **7. Densidade de informações personalizável**

Uma dificuldade natural de aplicativos muito completos é atender simultaneamente usuários iniciantes e avançados.

Proponho investigar dois níveis de apresentação.

SimplificadoDetalhado

# **Dinheiro**

Novembro de 2026 · Dados fictícios

Disponível neste mês

# **R$ 1.240,00**

Receitas

## **R$ 3.800**

Despesas

## **R$ 2.560**

**Últimos lançamentos**

Supermercado

− R$ 185,00

Internet

− R$ 99,90

Transporte

− R$ 45,00

Os dois modos utilizariam exatamente os mesmos dados. A diferença estaria na quantidade de informações apresentadas inicialmente.

# **8. Psicologia aplicada à interface**

| Princípio              | Aplicação no Homya                                                  |
| ---------------------- | ------------------------------------------------------------------- |
| Lei de Hick            | Priorizar ações frequentes e agrupar opções secundárias.            |
| Lei de Fitts           | Facilitar o alcance dos botões e evitar áreas de toque sobrepostas. |
| Lei de Jakob           | Preservar padrões familiares aos usuários de iPhone.                |
| Lei de Tesler          | Transferir a complexidade das integrações para o sistema.           |
| Gestalt                | Agrupar informações relacionadas por proximidade e semelhança.      |
| Carga cognitiva        | Evitar apresentar todos os indicadores simultaneamente.             |
| Divulgação progressiva | Mostrar configurações avançadas quando necessárias.                 |
| Reconhecimento         | Exibir sugestões, registros recentes e opções familiares.           |
| Efeito de progresso    | Demonstrar resultados concretos alcançados pelo usuário.            |
| Prevenção de perda     | Preservar rascunhos, histórico e possibilidade de recuperação.      |

Esses princípios orientam as propostas, mas seus efeitos sobre retenção e conversão ainda precisam ser medidos.

# **9. Padrões obrigatórios para os componentes**

Recomendo estabelecer um contrato de qualidade para cada componente reutilizável.

| Componente   | Requisitos                                                                |
| ------------ | ------------------------------------------------------------------------- |
| Botões       | Estados normal, pressionado, carregando, desabilitado e foco.             |
| Formulários  | Validação, ajuda contextual, preservação de dados e teclado adequado.     |
| Janelas      | Fechamento previsível, confirmação de alterações e foco acessível.        |
| Listas       | Títulos legíveis, estados identificáveis e ações alternativas aos gestos. |
| Gráficos     | Período, unidade, valores completos e alternativa textual.                |
| Avisos       | Mensagens específicas, recuperação de erros e desfazer.                   |
| Telas vazias | Explicar o benefício e apresentar uma ação inicial.                       |
| Carregamento | Diferenciar espera, falha, ausência de dados e modo offline.              |
| Paywalls     | Preço transparente, condições da oferta e fechamento fácil.               |

Corrigir esses componentes na origem pode melhorar dezenas de telas simultaneamente.

# **10. Progresso acumulado**

Achados acumulados

# **97**

Novos registros

# **11**

Documentos publicados

# **12**

Alterações funcionais

# **0**

[**05B — UX, Design System e Acessibilidade**](https://github.com/Marcel-Assis/homya-app/blob/docs/independent-audit/docs/independent-audit/ux-ui/05B-ux-design-system-acessibilidade.md?utm_source=chatgpt.com)

Relatório publicado com evidências, heurísticas, alternativas e critérios de aceitação.

[**PROGRESS.md**](https://github.com/Marcel-Assis/homya-app/blob/docs/independent-audit/docs/independent-audit/PROGRESS.md?utm_source=chatgpt.com)

Checkpoint atualizado.

## **Status geral da auditoria**

| Frente                              | Status                         |
| ----------------------------------- | ------------------------------ |
| App Store e pré-lançamento          | Análise parcial                |
| Compras, Dieta e Finanças           | Análise avançada               |
| Tarefas, Projetos, Agenda e Rotina  | Análise avançada               |
| Organização doméstica               | Análise avançada               |
| Hábitos, Treino e Corrida           | Análise avançada               |
| Estudos e Leitura                   | Análise parcial                |
| Saúde e Medicamentos                | Análise avançada               |
| Veículos, Filmes, Anotações e Metas | Análise parcial                |
| Gamificação                         | Análise avançada               |
| Configurações e Perfil              | Análise parcial                |
| Personalização                      | Análise avançada               |
| Integrações e arquitetura           | Análise avançada               |
| UX/UI e Design System               | Análise estática avançada      |
| Acessibilidade                      | Aguardando validação funcional |
| Psicologia comportamental           | Próxima etapa                  |
| Retenção                            | Próxima etapa                  |
| Monetização                         | Próxima etapa                  |
| Revisão adversarial                 | Pendente                       |

**Limitações:** os 97 registros não representam necessariamente 97 bugs distintos. Os protótipos apresentados são propostas conceituais. Ainda faltam a inspeção visual independente de todas as páginas, testes nativos, VoiceOver, Dynamic Type e validação com usuários reais.

**Próxima etapa — 5C: Posicionamento, Retenção e Monetização.**

Nessa etapa, aprofundarei:

- Onboarding e ativação de novos usuários.
- Estratégias de retenção diária, semanal e mensal.
- Psicologia comportamental aplicada ao produto.
- Conversão de usuários gratuitos em assinantes.
- Preços, limites, benefícios e paywalls do Plus.
- Viabilidade de anúncios e recompensas.
- Estratégias de crescimento orgânico e indicação.

Será a etapa que reunirá toda a profundidade funcional analisada até agora em uma estratégia comercial coerente para o Homya.
<!-- FIM AUD-10 -->


---

## AUD-11 — Texto colado (11)(1).txt

<!-- INICIO AUD-11 -->
# **Auditoria independente — Etapa 5C**

## **Posicionamento, Retenção, Crescimento e Monetização**

Após analisar os módulos individuais, suas integrações e a experiência de utilização, considero que o principal diferencial comercial do Homya deve ser a **capacidade de organizar diferentes áreas da vida sem duplicar trabalho ou informações**.

Não posicionaria o Homya exclusivamente como aplicativo de organização doméstica, nem como um simples conjunto de ferramentas de produtividade.

A proposta comercial precisa comunicar o benefício da integração, enquanto permite que cada pessoa comece pela funcionalidade que mais necessita.

## **1. Novos achados comerciais e técnicos**

| ID     | Achado                                                                                                                                            | Prioridade               |
| ------ | ------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------ |
| IA-098 | O teste gratuito pode ser anunciado para pessoas que já não são elegíveis à oferta introdutória.                                                  | P0 — se assinatura ativa |
| IA-099 | O preço anual equivalente e a economia anunciada utilizam valores fixos, mesmo quando a loja fornece preços diferentes.                           | P1                       |
| IA-100 | O botão de assistir a um vídeo para liberar uma análise possui uma ação vazia no componente inspecionado.                                         | P1 — se anúncios ativos  |
| IA-101 | A confirmação da assinatura pode anteceder a atualização efetiva dos benefícios no aplicativo.                                                    | P1 — validar             |
| IA-102 | Os primeiros passos podem ser considerados concluídos por registros existentes de outros moradores ou por dados iniciais criados automaticamente. | P2                       |
| IA-103 | O onboarding pode preencher os três espaços de tarefas recorrentes gratuitas com sugestões iniciais.                                              | P2                       |
| IA-104 | A medição de interesse na assinatura não distingue adequadamente intenção, início da compra, teste gratuito e pagamento confirmado.               | P1                       |
| IA-105 | A fila de eventos analíticos possui limitações de persistência e separação de sessões.                                                            | P2                       |
| IA-106 | O limite do histórico gratuito ao mês atual pode prejudicar a percepção de valor acumulado.                                                       | P2 — hipótese comercial  |

### **Problema crítico: teste gratuito do Plus**

A função `temTeste` verifica se o produto possui uma oferta introdutória gratuita, mas não verifica se o usuário atual pode utilizá-la.

A RevenueCat disponibiliza uma API específica para consultar a elegibilidade individual no iOS. A Apple permite que a oferta introdutória seja utilizada uma vez por grupo de assinaturas, conforme a elegibilidade do cliente.&#x20;

[image](https://www.google.com/s2/favicons?domain=https://www.revenuecat.com\&sz=32)

In-App Subscriptions Made Easy – RevenueCat+2



Portanto, a interface poderia anunciar sete dias grátis mesmo para uma pessoa que já utilizou o benefício. Essa é uma extensão importante dos problemas de transparência comercial identificados anteriormente.

[Evidência — regras/loja.ts, linhas 25–29](https://github.com/Marcel-Assis/homya-app/blob/35ebd247863ca21dfb2acd26e37479aede6a43ea/src/dados/regras/loja.ts?utm_source=chatgpt.com#L25-L29).

# **2. Posicionamento comercial**

Minha proposta de comunicação para o Homya seria:

# **Homya**

# **Sua vida organizada, em um só lugar.**

Tarefas, finanças, hábitos, compras e rotina conectados, do seu jeito.

Finanças

Tarefas

Compras

Treino

Rotina

Casa

Dieta

Estudos

Metas

Proposta conceitual de comunicação da marca.

O posicionamento deve vender o resultado, não simplesmente a quantidade de funcionalidades.

A mensagem central é que o usuário pode abandonar progressivamente aplicativos e planilhas independentes, utilizando um único ambiente personalizado.

# **3. Benchmarking de preços**

Pesquisei os valores de assinaturas listados na App Store brasileira.

Hevy

R$ 12,90

Homya Plus

R$ 14,90

TickTick Premium

R$ 14,90

FamilyWall Premium

R$ 19,90

Todoist Pro Legacy

R$ 24,90

Mensalidades listadas. Homya: preço previsto no código. Todoist: plano legado, não necessariamente disponível para novos assinantes.

[image](https://www.google.com/s2/favicons?domain=https://apps.apple.com\&sz=32)

Treino de Academia – App Store+3

| Aplicativo | Mensal   | Anual     |
| ---------- | -------- | --------- |
| Homya Plus | R$ 14,90 | R$ 119,90 |
| TickTick   | R$ 14,90 | R$ 137,90 |
| FamilyWall | R$ 19,90 | R$ 129,90 |

[image](https://www.google.com/s2/favicons?domain=https://apps.apple.com\&sz=32)

App Store+2

**Manteria inicialmente os preços planejados do Homya.** A mensalidade é competitiva em relação às referências pesquisadas. Entretanto, a disposição dos usuários para pagar dependerá da qualidade e da profundidade das funcionalidades, não apenas de quantas estão disponíveis.

# **4. Reestruturação do plano gratuito**

Considero os limites atuais excessivamente restritivos para a proposta de um aplicativo multifuncional.

| Recurso              | Grátis atual | Grátis proposto          |
| -------------------- | ------------ | ------------------------ |
| Hábitos ativos       | 3            | 10 ou mais               |
| Tarefas pendentes    | 30           | 100                      |
| Gastos mensais       | 60           | 200                      |
| Tarefas recorrentes  | 3            | 10                       |
| Contas recorrentes   | 3            | 10                       |
| Listas adicionais    | 1            | 3                        |
| Histórico financeiro | Mês atual    | Consulta básica completa |
| Análises avançadas   | Bloqueadas   | Plus                     |

Os novos limites são hipóteses para validação, não decisões definitivas.

Imagine uma pessoa que deseja controlar água, dieta, sono e musculação. Atualmente, ela ultrapassaria o limite gratuito de hábitos antes mesmo de experimentar essas quatro funcionalidades juntas.

Isso enfraquece justamente a principal proposta comercial do Homya.

A assinatura deveria ser motivada principalmente pelo desejo de obter mais benefícios, não pela impossibilidade de continuar utilizando o aplicativo.

# **5. Estrutura comercial recomendada**

## **Grátis**

# **R$ 0**

Organização essencial

Todos os módulos essenciais

Integrações básicas

Histórico pessoal

Compartilhamento doméstico

Lembretes essenciais

Gamificação básica

Exportação básica

## **Homya Plus**

# **R$ 14,90**

/mês

Organização avançada

Tudo do Grátis

Relatórios aprofundados

Limites ampliados

Automações avançadas

Modelos reutilizáveis

Planejamento integrado

Personalização avançada

Proposta de evolução comercial. Alguns benefícios dependerão de desenvolvimento e validação antes de serem anunciados.

## **Possibilidade futura: Homya Plus Casa**

Também investigaria um plano compartilhado, evitando que cada integrante de um casal ou família precise pagar uma assinatura individual.

| Plano           | Mensalidade sugerida |
| --------------- | -------------------- |
| Plus individual | R$ 14,90             |
| Plus Casa       | R$ 19,90 a R$ 24,90  |

Não lançaria os dois planos simultaneamente sem validar a demanda. Começaria com o individual e avaliaria posteriormente a disposição de pagamento das casas compartilhadas.

# **6. Freemium ou assinatura obrigatória?**

O relatório State of Subscription Apps 2026, da RevenueCat, apresenta uma diferença significativa entre os modelos comerciais.

### **Conversão mediana de download em assinante pagante até o 35º dia**

Freemium

**2,1%**

Assinatura obrigatória

**10,7%**

Fonte: RevenueCat, 2026. Medianas agregadas de diferentes aplicativos, categorias e mercados.

Apesar dessa diferença, o próprio relatório destaca a importância do freemium quando usuários gratuitos contribuem para indicações, efeitos de rede e crescimento da marca.&#x20;

[image](https://www.google.com/s2/favicons?domain=https://www.revenuecat.com\&sz=32)

RevenueCat



**Manteria o modelo freemium no Homya**, principalmente porque a colaboração entre moradores e a descoberta gradual de funcionalidades podem contribuir para a aquisição orgânica.

Essas taxas de conversão não devem ser interpretadas como previsões para o Homya.

# **7. Onboarding orientado à primeira experiência de valor**

O onboarding existente já pergunta sobre necessidades, configuração da casa e preferências. Essa estrutura é aproveitável.

Minha proposta seria torná-lo mais orientado à execução imediata de uma ação útil.

Simulação interativa de onboarding

# **O que você quer melhorar primeiro?**

Organizar minhas finanças

Organizar minha rotina

Organizar minha casa

Treinar e cuidar de mim

Organizar meus estudos

Primeira experiência sugerida

## **Registrar meu primeiro gasto**

Veja quanto ainda pode gastar neste mês.

As outras funcionalidades podem ser descobertas posteriormente.

A primeira experiência de valor, também chamada de *aha moment*, precisa acontecer o mais rapidamente possível.

Minha meta inicial de usabilidade seria permitir que a pessoa realize sua primeira ação útil em até três minutos após o cadastro. Esse é um objetivo proposto para testes, não um desempenho já medido.

# **8. Estratégia de retenção**

A retenção não deve depender exclusivamente de notificações, recompensas ou sequências.

O Homya possui a oportunidade de criar diversos ciclos naturais de utilização.

Ciclo contínuo de utilização baseado em benefícios reais.

| Período         | Experiência de retenção                          |
| --------------- | ------------------------------------------------ |
| Primeiro acesso | Realizar uma ação útil imediatamente             |
| Dia seguinte    | Retomar uma atividade planejada                  |
| Primeira semana | Visualizar resultados e integrações              |
| Segunda semana  | Reutilizar planejamentos anteriores              |
| Primeiro mês    | Consultar evolução, histórico e resultados       |
| Meses seguintes | Acompanhar metas e automatizar responsabilidades |

A lógica é fazer com que o aplicativo se torne progressivamente mais útil à medida que o usuário o utiliza, sem dificultar a saída ou a exportação dos seus dados.

# **9. Psicologia comportamental aplicada**

| Princípio                 | Aplicação recomendada                                        |
| ------------------------- | ------------------------------------------------------------ |
| Reforço positivo          | Celebrar ações realmente concluídas.                         |
| Efeito de progresso       | Demonstrar evolução desde o início.                          |
| Efeito de dotação         | Permitir personalização e construção de um ambiente próprio. |
| Viés do presente          | Entregar benefícios imediatamente após cada registro.        |
| Autonomia                 | Permitir escolher metas, módulos e notificações.             |
| Competência               | Demonstrar resultados e desenvolvimento de habilidades.      |
| Pertencimento             | Incentivar cooperação voluntária entre moradores.            |
| Redução de atrito         | Automatizar registros relacionados e reutilizar informações. |
| Intenção de implementação | Associar atividades a horários e contextos reais.            |

Evitaria mecanismos de culpa, urgência artificial, punições por ausência, ofertas comerciais enganosas e dificuldades de cancelamento.

A estratégia comportamental precisa fortalecer a relação do usuário com sua própria organização, e não criar dependência de recompensas digitais.

# **10. Paywall recomendado**

A oferta comercial deveria demonstrar um benefício específico que o usuário já compreende.

## **Homya Plus**

# **Entenda melhor sua evolução.**

Transforme seus registros em planejamento, análises e decisões mais inteligentes.

R$ 0R$ 350R$ 700R$ 1 milR$ 1,4 milJunJulAgoSetOutNov

Exemplo demonstrativo de relatório financeiro.

Relatórios avançados de todos os módulos

Planejamento e personalização ampliados

Mais possibilidades de automação

Sem anúncios, caso sejam ativados

AnualR$ 119,90/anoEquivalente a R$ 9,99/mês · Economia de 33%MensalR$ 14,90/mês

Assinar plano anual

Renovação automática. Teste gratuito somente quando disponível e elegível. Cancelamento pelos ajustes da App Store.

Restaurar compras · Termos · Privacidade

Protótipo conceitual, não conectado a pagamentos. Os preços reais devem ser obtidos da loja.

A Apple recomenda apresentar claramente o valor total da assinatura anual, mantendo o equivalente mensal e a economia em posição secundária.&#x20;

[image](https://www.google.com/s2/favicons?domain=https://developer.apple.com\&sz=32)

Apple Developer



# **11. Estratégia de anúncios**

Minha recomendação é **não ativar anúncios no lançamento inicial**.

Os anúncios podem comprometer a percepção de qualidade, especialmente em módulos de saúde, finanças e produtividade. Também acrescentam complexidade operacional e de privacidade.

| Fonte de receita     | Estratégia inicial        |
| -------------------- | ------------------------- |
| Homya Plus           | Priorizar                 |
| Anúncios nativos     | Adiar                     |
| Vídeos premiados     | Adiar até validar         |
| Moedas               | Manter desativadas        |
| Parcerias comerciais | Investigar posteriormente |
| Plano familiar       | Validar demanda           |

Depois de conhecer a retenção natural do aplicativo, poderemos avaliar se a receita adicional dos anúncios compensa eventuais perdas de usuários e assinantes.

# **12. Simulador de receita do Homya**

## **Projeção financeira mensal**

Simulação ajustável, não previsão de faturamento.Usuários ativos mensais

Percentual de usuários pagantes

**3%**

Mensalidade (R$)

Anuidade (R$)

Assinantes no plano anual

**50%**

Comissão hipotética (%)15%

Demais custos mensais (R$)

Assinantes

# **300**

Receita média por assinante/mês

# **R$ 12,45**

MRR bruto equivalente

# **R$ 3.733,75**

Comissão estimada

# **R$ 560,06**

Resultado após comissão e custos informados

# **R$ 2.673,69**

Não inclui impostos, reembolsos e outras despesas que não tenham sido inseridas. Anuidades são distribuídas em 12 meses para calcular o MRR equivalente.

O programa Small Business da Apple oferece comissão reduzida de 15% sob condições de elegibilidade e adesão. A taxa efetivamente aplicável ao Homya precisa ser confirmada nos termos da conta e do mercado brasileiro.&#x20;

[image](https://www.google.com/s2/favicons?domain=https://developer.apple.com\&sz=32)

Apple Developer+1



# **13. Métricas essenciais**

O Homya precisa evoluir da simples medição de acessos para a medição de resultados.

| Indicador     | O que mede                                             |
| ------------- | ------------------------------------------------------ |
| Ativação      | Usuários que realizam sua primeira ação útil           |
| Retenção D1   | Usuários que retornam e realizam ações no dia seguinte |
| Retenção D7   | Usuários ativos significativamente após sete dias      |
| Retenção D30  | Usuários ativos significativamente após 30 dias        |
| Uso integrado | Usuários que aproveitam integrações entre módulos      |
| Conversão     | Usuários que efetivamente pagam                        |
| Trial-to-paid | Testes gratuitos convertidos em assinaturas            |
| Churn         | Perda de assinantes                                    |
| MRR           | Receita recorrente mensal equivalente                  |
| CAC           | Custo de aquisição de clientes                         |
| LTV           | Valor econômico do cliente ao longo do relacionamento  |

## **Metas iniciais para investigação**

Ativação nas primeiras 24h

**50%**

Retenção D7

**25%**

Retenção D30

**12%**

Uso de integrações entre ativos semanais

**20%**

Metas experimentais propostas. Não representam métricas atuais nem benchmarks garantidos.

Inicialmente, com poucos usuários, priorizaria entrevistas e observação das dificuldades reais. Testes A/B exigem volume suficiente para produzir resultados confiáveis.

# **14. Estratégia de aquisição orgânica**

O Homya pode utilizar sua abrangência para criar diferentes portas de entrada para o mesmo produto.

| Público                   | Conteúdo de aquisição                          |
| ------------------------- | ---------------------------------------------- |
| Pessoas endividadas       | Organização de contas e despesas               |
| Casais                    | Divisão de responsabilidades domésticas        |
| Estudantes                | Planejamento de estudos e revisões             |
| Praticantes de musculação | Controle de treino e alimentação               |
| Trabalhadores por turnos  | Rotinas adaptadas a escalas                    |
| Famílias                  | Compras, orçamento e calendário compartilhados |
| Usuários de planilhas     | Centralização e importação de dados            |

A App Store permite utilizar páginas de produto personalizadas, com diferentes screenshots, textos promocionais e apresentações. Isso poderia ajudar o Homya a comunicar benefícios específicos para cada público, sem precisar criar aplicativos separados.&#x20;

[image](https://www.google.com/s2/favicons?domain=https://developer.apple.com\&sz=32)

Apple Developer+1



# **15. Plano comercial para os primeiros 90 dias**

**Pré**

Lançamento

**Confiabilidade e preparação**

Corrigir problemas críticos, validar assinaturas, privacidade, onboarding, eventos analíticos e recuperação de erros.

**1–30**

Dias

**Ativação e aprendizado**

Acompanhar os primeiros usuários, identificar abandono, realizar entrevistas e corrigir dificuldades de utilização.

**31–60**

Dias

**Retenção e conversão**

Validar limites gratuitos, revisão semanal, ofertas contextuais e percepção de valor do Plus.

**61–90**

Dias

**Crescimento**

Aprimorar as integrações mais utilizadas, otimizar aquisição orgânica e avaliar o plano Casa.

Esse cronograma é relativo ao lançamento e condicionado à resolução dos problemas críticos, não um compromisso com datas fixas.

# **16. Progresso acumulado da auditoria**

Achados acumulados

# **106**

Novos registros

# **9**

Documentos publicados

# **13**

Alterações funcionais

# **0**

[**05C — Posicionamento, Retenção e Monetização**](https://github.com/Marcel-Assis/homya-app/blob/docs/independent-audit/docs/independent-audit/monetization/05C-posicionamento-retencao-monetizacao.md?utm_source=chatgpt.com)

Relatório publicado com oito experimentos comerciais, estratégia de aquisição, métricas e critérios de aceitação.

[**PROGRESS.md**](https://github.com/Marcel-Assis/homya-app/blob/docs/independent-audit/docs/independent-audit/PROGRESS.md?utm_source=chatgpt.com)

Checkpoint atualizado com sucesso.

## **Status geral**

| Frente                      | Status                            |
| --------------------------- | --------------------------------- |
| App Store e pré-lançamento  | Análise parcial                   |
| Módulos especializados      | Análise estática avançada         |
| Gamificação                 | Análise avançada                  |
| Personalização              | Análise avançada                  |
| Integrações                 | Análise avançada                  |
| Arquitetura e sincronização | Análise avançada                  |
| UX/UI                       | Análise estática avançada         |
| Acessibilidade              | Aguardando testes                 |
| Posicionamento              | Estratégia preliminar documentada |
| Psicologia comportamental   | Estratégia preliminar documentada |
| Retenção                    | Estratégia preliminar documentada |
| Monetização                 | Estratégia preliminar documentada |
| Revisão adversarial         | Próxima etapa                     |
| Roadmap consolidado         | Próxima etapa                     |

**Limitações:** não tive acesso nesta etapa aos dashboards do RevenueCat, App Store Connect, faturamento ou métricas atualizadas do Homya. As projeções, preços sugeridos e metas são hipóteses comerciais. Nenhuma alteração funcional foi realizada.

# **Próxima etapa — 6: Consolidação e revisão adversarial**

Essa etapa reunirá todo o trabalho realizado até agora. O objetivo será cruzar os 106 registros da auditoria independente com os achados anteriores do Claude, eliminar redundâncias, questionar as próprias recomendações e organizar o desenvolvimento conforme prioridades e dependências.

O resultado deverá separar claramente:

- Correções indispensáveis antes do lançamento.
- Melhorias importantes para as primeiras versões.
- Funcionalidades necessárias para competir com aplicativos especializados.
- Integrações que constituem diferenciais do Homya.
- Estratégias de retenção e monetização.
- Propostas experimentais que precisam ser validadas.
- Testes e partes da auditoria que ainda não puderam ser executados.

Assim teremos um roadmap consolidado para orientar o Codex ou o Claude, sem simplesmente entregar uma lista desorganizada de centenas de sugestões e sem declarar a auditoria integral concluída enquanto existirem lacunas de cobertura.
<!-- FIM AUD-11 -->


---

## AUD-12 — Texto colado (12)(1).txt

<!-- INICIO AUD-12 -->
# **Auditoria independente — Etapa 6**

## **Consolidação, revisão adversarial e roadmap**

Após cruzar os relatórios das etapas anteriores com a auditoria do Claude, minha conclusão é que o Homya possui uma base funcional promissora, mas sua prioridade imediata precisa mudar de **expansão de funcionalidades para consolidação da confiabilidade**.

Isso não significa reduzir a abrangência do produto. Significa garantir que sua proposta de centralizar diferentes áreas da vida funcione sem perda de informações, duplicidades, inconsistências financeiras ou exposição indevida de dados.

## **1. Diagnóstico consolidado**

Registros da auditoria independente

# **106**

Achados anteriores do Claude

# **44**

Integrações mapeadas

# **32**

Alterações no código funcional

# **0**

Os 150 registros das duas auditorias não equivalem a 150 defeitos distintos. Existem sobreposições, riscos condicionais, hipóteses comerciais e oportunidades de evolução.

Confirmei também que a `main` permanece exatamente no commit utilizado como base da auditoria. A branch independente contém apenas documentação.

## **2. Parecer de lançamento**

Não liberar ainda

Publicação na App Store

Não recomendo enviar a versão atual para publicação sem resolver ou refutar os riscos críticos.

O motivo não é a ausência de funcionalidades dos concorrentes. Os principais riscos estão na recuperação de acesso, isolamento entre contas, sincronização, integridade de registros e transparência da assinatura.

As melhorias competitivas mais extensas não precisam impedir o lançamento. Já os riscos relacionados à privacidade, perda de dados e cobrança merecem tratamento prioritário.

# **3. Roadmap consolidado por frentes**

Organizei todos os registros em 15 frentes de trabalho, evitando que o mesmo problema seja corrigido separadamente em vários módulos.

| Frente | Área de atuação                          | Prioridade |
| ------ | ---------------------------------------- | ---------- |
| T01    | Autenticação e exclusão de conta         | Crítica    |
| T02    | Privacidade e permissões                 | Crítica    |
| T03    | Sincronização e funcionamento offline    | Crítica    |
| T04    | App Store e assinaturas                  | Crítica    |
| T05    | Compras, dieta e finanças                | Alta       |
| T06    | Integridade das integrações              | Alta       |
| T07    | Rotina, agenda e notificações            | Alta       |
| T08    | Saúde, treino e precisão dos indicadores | Alta       |
| T09    | Histórico e exportação de dados          | Alta       |
| T10    | Veículos e entretenimento                | Média      |
| T11    | UX/UI e acessibilidade                   | Alta       |
| T12    | Gamificação                              | Média      |
| T13    | Retenção e monetização                   | Alta       |
| T14    | Publicidade                              | Adiar      |
| T15    | Monitoramento e testes                   | Crítica    |

Cada frente possui referências aos achados das duas auditorias, critérios de aceitação e dependências.

# **4. Ordem recomendada de desenvolvimento**

**Fase 1**

Segurança

**Fortalecer a infraestrutura**

Privacidade, isolamento de contas, autenticação, sincronização, prevenção de perda de dados e recuperação de erros.

**Fase 2**

Estabilidade

**Corrigir os fluxos essenciais**

Compras, finanças, tarefas, dieta, medicamentos, histórico e integrações existentes.

**Fase 3**

Lançamento

**Preparar a versão comercial**

Assinaturas, onboarding, acessibilidade, monitoramento de erros, documentação e testes no iOS.

**Fase 4**

Profundidade

**Elevar os módulos especializados**

Implementar as funcionalidades competitivas que realmente permitam substituir outros aplicativos e planilhas.

**Fase 5**

Integração

**Expandir os diferenciais do Homya**

Automações, planejamento integrado, metas compostas, personalização avançada e análises entre módulos.

**Fase 6**

Crescimento

**Escalar comercialmente**

Otimizar retenção, conversão, aquisição, plano Casa, parcerias e recompensas conforme os resultados reais.

As fases representam dependências técnicas, não prazos rígidos. Algumas melhorias poderão ser realizadas paralelamente.

# **5. Revisão adversarial das propostas do Claude**

Reavaliei as 12 propostas estratégicas apresentadas na auditoria anterior.

| Proposta                                        | Meu parecer           |
| ----------------------------------------------- | --------------------- |
| Reposicionar o Homya para organização doméstica | Discordo              |
| Remover Pessoal da navegação principal          | Testar alternativas   |
| Simplificar a gamificação                       | Concordo parcialmente |
| Priorizar assinatura da casa                    | Validar demanda       |
| Recuperar o Anotar                              | Concordo              |
| Reestruturar o Hoje                             | Concordo              |
| Aprimorar onboarding contextual                 | Concordo              |
| Reduzir a personalização                        | Discordo da redução   |
| Revisar identidade visual                       | Testar alternativas   |
| Simplificar terminologias                       | Concordo              |
| Criar ambiente de testes                        | Concordo              |
| Questionar decisões anteriores                  | Concordo              |

Minha principal divergência permanece sendo a interpretação das métricas iniciais.

O relatório anterior registra apenas 15 usuários ativos mensais, quatro semanais e 40 cadastros. Além disso, 18 das 28 casas possuíam apenas um morador.

Não considero essa amostra suficiente para justificar a eliminação ou redução dos módulos pessoais.

**Simplificar a experiência é diferente de simplificar as capacidades do produto.**

# **6. Revisão das minhas próprias recomendações**

Também questionei as propostas apresentadas durante esta auditoria.

| Proposta                                              | Decisão consolidada                                               |
| ----------------------------------------------------- | ----------------------------------------------------------------- |
| Reconstruir a arquitetura                             | Evoluir progressivamente, sem reescrita completa.                 |
| Implementar todas as funcionalidades dos concorrentes | Priorizar jornadas completas e relevantes, não quantidade.        |
| Integrar todos os módulos automaticamente             | Integrar quando houver benefício concreto e autorização adequada. |
| Desenvolver rastreamento GPS próprio                  | Investigar importação de atividades primeiro.                     |
| Implementar Open Finance                              | Validar demanda, custos e viabilidade regulatória.                |
| Criar um sistema completo de flashcards               | Validar necessidade antes de competir diretamente com o Anki.     |
| Alterar toda a navegação                              | Manter inicialmente e testar protótipos.                          |
| Ampliar os limites gratuitos                          | Testar impacto sobre retenção, custos e conversão.                |
| Criar assinatura familiar                             | Validar antes de lançar.                                          |
| Ativar moedas e recompensas comerciais                | Adiar até comprovar sustentabilidade.                             |

Isso evita transformar uma auditoria de produto em um projeto de desenvolvimento interminável.

# **7. Roadmap funcional dos módulos**

| Módulo          | Prioridade funcional                                                   |
| --------------- | ---------------------------------------------------------------------- |
| Finanças        | Integridade financeira, contas, transferências, histórico e previsões. |
| Compras         | Quantidades, unidades, preços, estoque e orçamento.                    |
| Dieta           | Diário alimentar, receitas, histórico nutricional e custos.            |
| Tarefas         | Recorrências, prioridades, filtros e vínculos.                         |
| Projetos        | Dependências, etapas, orçamento e cronogramas.                         |
| Rotina          | Escalas, disponibilidade e replanejamento.                             |
| Casa            | Cooperação, responsabilidades e manutenção.                            |
| Treino          | Sessões independentes, biblioteca e análises de evolução.              |
| Corrida         | Precisão dos registros e importação de atividades.                     |
| Hábitos         | Flexibilidade, personalização e automações.                            |
| Saúde           | Privacidade, confiabilidade e integração autorizada.                   |
| Estudos         | Planejamento, desempenho e revisões.                                   |
| Leitura         | Biblioteca permanente, anotações e histórico.                          |
| Veículos        | Histórico, manutenção e custo total.                                   |
| Filmes e séries | Sessões, episódios e histórico individual.                             |
| Anotações       | Vínculos, rascunhos, anexos e organização.                             |
| Metas           | Integração entre objetivos, ações e recursos financeiros.              |

Os relatórios individuais contêm matrizes competitivas muito mais detalhadas para orientar o desenvolvimento de cada módulo.

# **8. Decisões estratégicas recomendadas**

**Posicionamento**

Organização integrada da vida pessoal e da casa.

**Tecnologia**

Manter React Native, Expo, Supabase, PostgreSQL e RevenueCat.

**Navegação**

Preservar inicialmente; investigar personalização profunda.

**Monetização**

Freemium com assinatura Plus.

**Preço inicial**

R$ 14,90/mês ou R$ 119,90/ano, como hipótese.

**Anúncios**

Não ativar inicialmente.

**Moedas**

Manter desativadas até validação.

**Gamificação**

Opcional, pessoal, cooperativa ou competitiva.

**Histórico**

Preservar e permitir acesso aos próprios registros.

**Expansão**

Priorizar integrações e profundidade funcional.

**Lançamento**

iOS primeiro, Android posteriormente.

# **9. Checklist obrigatório antes do lançamento**

Preparei dez grupos de validação que precisam ser concluídos ou justificados como não aplicáveis.

## **Prontidão para lançamento**

**0/10**

Ambiente reproduzível, build e testes automatizados

Estabilidade, login e recuperação de senha

Isolamento de usuários, casas e permissões

Sincronização e integridade das operações

Fluxos financeiros e integrações críticas

Segurança dos módulos de saúde e histórico

Exclusão de conta e revogação de credenciais

Assinatura, elegibilidade, cancelamento e restauração

Usabilidade e acessibilidade no iOS

Metadados, privacidade, monitoramento e distribuição

Checklist interativo para acompanhamento manual. Marcar uma opção aqui não executa testes nem altera o GitHub.

A revisão inclui as diretrizes atuais da Apple sobre exclusão de contas, revogação de tokens do Sign in with Apple, assinaturas, privacidade e informações necessárias para análise do aplicativo.&#x20;

[image](https://www.google.com/s2/favicons?domain=https://developer.apple.com\&sz=32)

Apple Developer Documentation+4



# **10. A auditoria está completamente finalizada?**

**A consolidação documental está concluída. A auditoria integral, não.**

Não quero repetir o problema que motivou esta auditoria independente: declarar o trabalho completo sem ter analisado efetivamente todas as páginas, componentes e estados.

| Método                                | Auditoria Claude       | Auditoria independente     |
| ------------------------------------- | ---------------------- | -------------------------- |
| Inventário estrutural                 | 160 elementos          | Reconciliação provisória   |
| Inspeção de código                    | Realizada              | Aprofundada                |
| Capturas de interface web             | 306                    | Não executada              |
| Testes de interação web               | 20 roteiros            | Não executados             |
| Simulações isoladas de lógica         | —                      | 6 realizadas               |
| Contraste de cores                    | Analisado              | 5 combinações recalculadas |
| Testes nativos iOS                    | Pendentes              | Pendentes                  |
| Testes de permissões e concorrência   | Incompletos            | Pendentes                  |
| Benchmarking funcional                | Realizado parcialmente | Ampliado                   |
| Benchmarking prático dos concorrentes | Incompleto             | Pendente                   |
| Estratégia comercial                  | Realizada              | Ampliada                   |

Ainda não temos evidências suficientes para certificar todas as 67 rotas e 93 janelas do inventário anterior. Também não foi possível comprovar quais funcionalidades específicas dos concorrentes são efetivamente as mais utilizadas.

Essas lacunas estão explicitamente registradas.

# **11. Documentação consolidada no GitHub**

Documentos publicados

# **18**

Commits de documentação

# **30**

Registros consolidados

# **150**

Alterações funcionais

# **0**

[**FINAL-REPORT.md**](https://github.com/Marcel-Assis/homya-app/blob/docs/independent-audit/docs/independent-audit/FINAL-REPORT.md?utm_source=chatgpt.com)

Parecer consolidado e revisão adversarial.

[**FINDINGS.md**](https://github.com/Marcel-Assis/homya-app/blob/docs/independent-audit/docs/independent-audit/FINDINGS.md?utm_source=chatgpt.com)

Todos os 106 registros independentes e os 44 achados do Claude, agrupados em 15 frentes.

[**ROADMAP.md**](https://github.com/Marcel-Assis/homya-app/blob/docs/independent-audit/docs/independent-audit/ROADMAP.md?utm_source=chatgpt.com)

Ordem de desenvolvimento, dependências, prioridades e critérios de aceitação.

[**PRE-LAUNCH.md**](https://github.com/Marcel-Assis/homya-app/blob/docs/independent-audit/docs/independent-audit/PRE-LAUNCH.md?utm_source=chatgpt.com)

Critérios obrigatórios para liberar o aplicativo.

[**COVERAGE.md**](https://github.com/Marcel-Assis/homya-app/blob/docs/independent-audit/docs/independent-audit/COVERAGE.md?utm_source=chatgpt.com)

Matriz provisória dos 160 elementos e suas pendências de validação.

[**PROGRESS.md**](https://github.com/Marcel-Assis/homya-app/blob/docs/independent-audit/docs/independent-audit/PROGRESS.md?utm_source=chatgpt.com)

Histórico atualizado de todas as etapas.

[**Acessar toda a documentação da auditoria independente**](https://github.com/Marcel-Assis/homya-app/tree/docs/independent-audit/docs/independent-audit?utm_source=chatgpt.com)

Confirmei novamente, após publicar os documentos, que a `main` permanece intacta e que todas as alterações da branch independente são exclusivamente documentais.

# **12. Próxima etapa: validação com o Codex**

Neste momento, considero mais produtivo utilizar o Codex como executor da validação prática, pois ele pode trabalhar em um ambiente com acesso ao código, dependências, builds e testes automatizados.

Não precisamos repetir toda a auditoria ou copiar os 18 documentos manualmente. O GitHub passa a ser nossa fonte compartilhada de informações.

A divisão de responsabilidades que recomendo é:

| Responsável | Função                                                            |
| ----------- | ----------------------------------------------------------------- |
| ChatGPT     | Estratégia, auditoria independente e revisão crítica.             |
| Codex       | Reprodução dos problemas, execução de testes e validação técnica. |
| Claude      | Desenvolvimento e aprimoramento do aplicativo.                    |
| GitHub      | Centralização das evidências, decisões e progresso.               |
| Você        | Aprovação das decisões relevantes de produto e lançamento.        |

Não tenho acesso direto para comandar uma sessão do Codex nesta conversa. Também não consegui executar o aplicativo nativo ou validar o backend implantado. Portanto, o próximo trabalho precisa ocorrer em um ambiente que ofereça essas capacidades.

**Minha recomendação é não iniciar ainda a implementação indiscriminada das melhorias.** Primeiro, precisamos validar os achados, fechar as lacunas da auditoria e transformar os problemas confirmados em tarefas de desenvolvimento com testes de regressão.

Assim, teremos uma evolução estruturada do Homya, em vez de sucessivas alterações feitas por diferentes IAs sem uma visão centralizada do produto.
<!-- FIM AUD-12 -->


---

## IV.4 — Relato de validação prática e revisão do Codex

# Validação prática — Primeira rodada

Transcrição estruturada da mensagem colada nesta remessa. Formatação das tabelas e títulos normalizada; conteúdo histórico, não revalidação atual. Os links são os fornecidos no texto. Os prompts abaixo são registros históricos, não instruções para execução nesta recuperação.

Consegui avançar além da inspeção estática: executei funções extraídas diretamente do código original do Homya, utilizando dependências simuladas para controlar as respostas do servidor e as falhas de armazenamento.

**Cinco problemas foram reproduzidos nessa execução isolada.** Isso aumenta consideravelmente a confiança nos achados anteriores, embora ainda não substitua os testes no aplicativo completo.

## 1. Resultados obtidos

| ID | Teste realizado | Resultado |
|---|---|---|
| IA-078 | Trocar de conta durante uma sincronização | Falhou |
| IA-079 | Editar um registro enquanto ele está sendo enviado | Falhou |
| IA-080 | Simular inserção recusada pelo banco | Falhou |
| IA-081 | Simular falha no armazenamento local | Falhou |
| IA-039 | Armazenar uma biblioteca de 70 livros | Falhou |
| Controle | Combinar alterações antes de iniciar o envio | Passou |

Também executei a função que identifica a oferta de teste gratuito do Plus (IA-098). Confirmei que ela não recebe a elegibilidade individual do assinante como parâmetro. O comportamento da compra real continua pendente.

## 2. Evidências dos problemas reproduzidos

**IA-078 — Perda de operação após troca de conta**

Conta A inicia sincronização → usuário entra na conta B → servidor confirma operação de A.

Operações pendentes esperadas na conta B: **1**. Operações restantes na conta B: **0**.

A confirmação da operação anterior eliminou a operação pendente da nova conta no ambiente simulado.

**IA-079 — Alteração descartada durante sincronização**

Valor inicialmente enviado: **2**. Novo valor informado: **3**. Último valor efetivamente enviado: **2**.

A fila ficou vazia sem enviar a segunda alteração.

**IA-080 — Erro tratado como sucesso**

Resposta simulada: HTTP 409 · PostgreSQL 23503 (violação de chave estrangeira).

O registro foi removido da fila sem acionar a função responsável por avisar o usuário sobre a recusa.

**IA-081 — Armazenamento local indisponível**

A fila informou uma operação pendente, apesar de o armazenamento simulado ter recusado a gravação. Não houve sinalização específica dessa falha.

**IA-039 — Descarte de livros da biblioteca**

Resultado da execução da função original cfgDosLivros com registros fictícios.

Livros preservados: **34**. 70 livros inicialmente cadastrados. 36 descartados.

A função removeu 36 livros da configuração para permanecer dentro do limite de armazenamento. Isso não comprova a exclusão de todos os registros relacionados no banco.

Esses resultados estão registrados no [VALIDATION-RESULTS.md](https://github.com/Marcel-Assis/homya-app/blob/docs/independent-audit/docs/independent-audit/VALIDATION-RESULTS.md?utm_source=chatgpt.com), incluindo os identificadores dos arquivos originais, as entradas de teste e os resultados.

## 3. Preparação do Codex

Publiquei um roteiro específico para que o Codex continue a validação sem precisar repetir toda a auditoria.

O documento contém:

- 12 cenários iniciais de reprodução.
- Comandos de testes existentes no projeto.
- Reconciliação do inventário de páginas e componentes.
- Testes de regressão, permissões e sincronização.
- Critérios de aprovação para lançamento.
- Instruções para registrar evidências e bloqueios.

[CODEX-HANDOFF.md — Roteiro completo de validação](https://github.com/Marcel-Assis/homya-app/blob/docs/independent-audit/docs/independent-audit/CODEX-HANDOFF.md?utm_source=chatgpt.com)

## 4. Prompt para iniciar o Codex (histórico)

Abra uma tarefa no Codex vinculada ao repositório `Marcel-Assis/homya-app` e envie apenas este prompt:

> Execute a validação técnica independente da auditoria do Homya.
>
> A documentação completa está na branch `docs/independent-audit`, no diretório `docs/independent-audit/`.
>
> Comece pelo arquivo `CODEX-HANDOFF.md` e siga integralmente suas instruções. Consulte também MASTER-SPEC.md, FINAL-REPORT.md, FINDINGS.md, COVERAGE.md, ROADMAP.md, PRE-LAUNCH.md e VALIDATION-RESULTS.md.
>
> Trabalhe autonomamente em uma branch separada. Reconcilie o inventário, execute os testes existentes, reproduza os achados, investigue possíveis falsos positivos e registre evidências verificáveis.
>
> Caso alguma validação esteja bloqueada por limitações do ambiente, documente o impedimento e continue com as demais.
>
> Não implemente correções funcionais nesta etapa. Não altere a main, não utilize dados de produção, não faça deploy e não realize compras reais.
>
> Publique os resultados no GitHub, conforme os entregáveis definidos no CODEX-HANDOFF.md, preservando a rastreabilidade dos identificadores IA e F. Não declare a auditoria integralmente concluída enquanto existirem lacunas de cobertura.

Não será necessário transportar manualmente os relatórios entre o ChatGPT, Claude e Codex. O GitHub continuará sendo nossa fonte compartilhada de informações.

## 5. Progresso atual (histórico)

Documentos publicados: 20. Registros consolidados: 150. Problemas reproduzidos nesta rodada: 5. Alterações funcionais: 0.

| Etapa | Status |
|---|---|
| Auditoria estática | Realizada parcialmente |
| Benchmarking | Documentado, com lacunas |
| Estratégia de produto | Consolidada |
| Roadmap | Publicado |
| Validação isolada | Iniciada |
| Validação com Codex | Aguardando execução |
| Implementação | Não iniciada |
| Testes nativos | Pendentes |
| Liberação para lançamento | Não aprovada |

**Limitação:** os testes desta rodada executaram a lógica original com adaptações de sintaxe TypeScript e dependências simuladas. Não executei a suíte Jest completa, o React Native ou o Supabase real. Também não iniciei uma sessão do Codex remotamente.

Assim que o Codex publicar seus resultados no GitHub, poderei consultá-los diretamente, avaliar as evidências e organizar a implementação das melhorias por prioridade, sem que você precise ficar intermediando toda a comunicação.

# Revisão da validação do Codex (continuação da mensagem original)

Conferi diretamente no GitHub a entrega do Codex, na branch `audit/independent-validation`. **Ele executou corretamente a etapa de validação solicitada**, respeitou as restrições e preservou a `main`.

Inclusive, consultei os testes, os logs de execução, a matriz de cobertura e os critérios de lançamento. Não estou me baseando somente no resumo apresentado na imagem.

## 1. Resultado da validação

Testes existentes aprovados: **936**. Regressões reproduzidas: **10**. Rotas reconciliadas: **67**. Janelas reconciliadas: **93**.

| Validação | Resultado |
|---|---|
| TypeScript | Aprovado |
| Lint | Aprovado |
| Compilação web | Aprovado |
| Suíte original de testes | 111 suítes aprovadas |
| Novos testes de auditoria | 10 falhas, 9 aprovações |
| Smoke test web | 150 visitas aprovadas |
| Backend e permissões | Bloqueado |
| iOS e acessibilidade | Pendente |
| Assinaturas reais em sandbox | Pendente |

O smoke test abrangeu 61 das 67 rotas, com 75 endereços concretos em dois temas. Portanto, não significa que todas as funcionalidades e seus estados foram testados.

[Consultar relatório de execução do Codex](https://github.com/Marcel-Assis/homya-app/blob/audit/independent-validation/docs/independent-audit/VALIDATION-RUN.md?utm_source=chatgpt.com)

## 2. O que foi efetivamente reproduzido

| Achado | Problema |
|---|---|
| IA-001 | Travamento ao abrir produto sem preço. |
| IA-078 | Perda de operação durante troca de conta. |
| IA-079 | Perda de alteração durante sincronização. |
| IA-080 | Recusa do banco interpretada como sucesso. |
| IA-081 | Falha de armazenamento sem sinalização adequada. |
| IA-019 | Seleção do gasto errado para exclusão. |
| IA-022 | Divergência de valores em nota fiscal sintética. |
| IA-039 | Descarte de livros da biblioteca. |
| IA-049 | Alteração indevida da identidade dos horários de medicamentos. |
| IA-051 | Geração de dose em dia fora da recorrência configurada. |

O travamento de Compras também foi reproduzido no Chromium. Os demais casos possuem evidências de execução isolada com dados fictícios e dependências simuladas.

O Codex também refutou o IA-065: no fluxo atual, a pausa global de hábitos não atinge projetos, metas e rotinas, pois existe um filtro anterior que os exclui.

Esse é precisamente o benefício de realizar uma validação independente antes de modificar o código: evitar correções desnecessárias.

## 3. Encontrei uma possibilidade de desbloquear os testes do backend

O Codex informou que não encontrou as migrações SQL e as funções do servidor no repositório `homya-app`.

Investiguei o repositório anterior, `Marcel-Assis/casa-em-dia`, e encontrei:

- Migrações do Supabase.
- Regras de segurança e permissões.
- Funções relacionadas à finalização de compras.
- Função de exclusão de conta.
- Testes SQL existentes.

[Consultar migrações do Supabase](https://github.com/Marcel-Assis/casa-em-dia/tree/main/supabase/migrations?utm_source=chatgpt.com)

Precisamos confirmar se esse backend corresponde à versão utilizada pelo Homya atualmente. Caso corresponda, poderemos utilizá-lo para preparar um ambiente descartável e executar parte dos testes que ficaram bloqueados.

## 4. Próxima fase: começar as correções (recomendação histórica)

Já temos evidências suficientes para iniciar correções pontuais, sem precisar esperar pela conclusão de todos os testes.

Minha ordem recomendada é:

| Ordem | Trabalho |
|---|---|
| 1 | Corrigir o travamento de Compras. |
| 2 | Preparar o ambiente de testes do backend. |
| 3 | Validar privacidade e isolamento de contas. |
| 4 | Corrigir a fila de sincronização. |
| 5 | Corrigir autenticação e recuperação de senha. |
| 6 | Corrigir inconsistências financeiras. |
| 7 | Corrigir problemas de histórico e medicamentos. |
| 8 | Validar assinaturas e preparação para lançamento. |
| 9 | Iniciar as melhorias competitivas dos módulos. |

Publiquei essa revisão no [CODEX-REVIEW.md](https://github.com/Marcel-Assis/homya-app/blob/docs/independent-audit/docs/independent-audit/CODEX-REVIEW.md?utm_source=chatgpt.com) e atualizei o acompanhamento da auditoria.

## 5. Envie este prompt na mesma conversa do Codex (registro histórico)

> A validação foi revisada pelo ChatGPT diretamente no GitHub.
>
> Consulte o novo documento CODEX-REVIEW.md, disponível em docs/independent-audit/ na branch docs/independent-audit.
>
> Está autorizada a implementação da primeira correção funcional: IA-001/F-001, referente ao travamento ao abrir um item de Compras sem preço quando existe histórico de compras.
>
> Crie uma branch específica a partir da main, implemente a correção, preserve as funcionalidades existentes e incorpore o teste de regressão correspondente à suíte permanente. Execute os testes automatizados, TypeScript, lint e a reprodução no Chromium. Publique um pull request para revisão, sem realizar merge ou deploy.
>
> Em paralelo, investigue a possibilidade de utilizar o backend existente no repositório Marcel-Assis/casa-em-dia, que contém migrações SQL, funções Supabase e testes de banco. Verifique sua compatibilidade com o homya-app e a possibilidade de preparar um ambiente descartável para os testes de autorização, sem acessar ou modificar dados de produção.
>
> Não corrija o IA-065, pois foi refutado.
>
> Registre resultados, decisões, bloqueios e próximos passos no GitHub. Não implemente as demais correções funcionais nesta rodada.

## 6. Como vamos trabalhar daqui em diante (recomendação histórica)

Recomendo utilizar o **Codex como executor principal das correções técnicas** e manter esta conversa como central de estratégia, revisão e acompanhamento do produto.

Não precisamos envolver o Claude simultaneamente nas mesmas correções. Isso reduzirá retrabalho, conflitos entre branches e consumo desnecessário de tokens.

O parecer de lançamento continua sendo NO-GO, mas finalmente estamos avançando da identificação dos problemas para sua resolução com testes verificáveis.


---

# Parte V — Novos textos originais da segunda curadoria (v0.5)


<a id="doc-23"></a>

## DOC-23 — Curadoria aprofundada — Patrimônio, inventário e manutenção preventiva

Fonte: `Texto colado(4).txt` · SHA-256: `e83de7657a51233684c19270377d42349dcb9c89025859b14356e8bc9598de2c`

Curadoria aprofundada — Patrimônio, inventário e manutenção preventiva
Lote 6 de 12 — Casa, Moradores e Manutenção

Nesta etapa, vamos analisar uma oportunidade de expansão do Homya: administrar não apenas as atividades realizadas dentro de casa, mas também os bens, equipamentos e instalações que precisam ser conservados ao longo dos anos.

O objetivo será substituir controles dispersos de garantias, notas fiscais, manuais, empréstimos, reparos e manutenções periódicas.

Esse ecossistema poderá atender tanto proprietários de imóveis quanto pessoas que moram de aluguel, sozinhas ou em residências compartilhadas.
1. Posicionamento dentro do Homya
Módulo	Responsabilidade
Casa	Residências e ambientes
Patrimônio	Bens duráveis e equipamentos
Manutenção	Conservação, inspeções e reparos
Compras	Aquisições e materiais
Dinheiro	Custos e planejamento financeiro
Tarefas	Execução das manutenções
Projetos	Reformas e melhorias
Anotações	Documentos, instruções e referências
Agenda	Vencimentos e serviços agendados

Minha recomendação inicial é manter Patrimônio e Manutenção como capacidades especializadas dentro de Casa, sem criar novas abas no menu inferior.

A arquitetura de navegação definitiva continuará reservada para a etapa de UX/UI.
2. Benchmarking competitivo
Referência	O que devemos aproveitar
HomeZada	Inventário residencial, manutenção periódica, reformas, documentação e custos de propriedade.  HomeZada+1
Sortly	Organização por localização, fotografias, campos personalizados, etiquetas, códigos QR e alertas.  Sortly+1
Centriq	Organização de eletrodomésticos, manuais e planos de manutenção. A plataforma original encerrou suas atividades, sendo uma referência histórica.  Home Management App
HomeKeep	Geração de planos de manutenção conforme os equipamentos e sistemas cadastrados na residência.  homekeep.com

O HomeZada é a referência mais próxima da proposta que poderíamos incorporar ao Homya.

Entretanto, não recomendo reproduzir sua orientação exclusiva à gestão imobiliária. Nosso público também inclui pessoas que moram de aluguel e que possuem poucos bens.
3. O que precisamos substituir das planilhas
Controle tradicional	Capacidade desejada
Inventário residencial	Cadastro organizado dos bens
Controle de eletrodomésticos	Ficha individual de equipamentos
Planilha de garantias	Vencimentos e documentação
Pasta de notas fiscais	Comprovantes vinculados
Controle de manutenção	Calendário preventivo
Diário de reparos	Histórico de serviços
Lista de objetos emprestados	Controle de devoluções
Planilha de patrimônio	Valores de aquisição e estimativas
Controle de reformas	Projetos, etapas e orçamento
Lista de bens para mudança	Organização por ambientes e caixas
Agenda de prestadores	Contatos e histórico de serviços
Vistoria de imóvel alugado	Registro de condições e ocorrências

4. Relação com a auditoria anterior
A auditoria de 24/11/2026 mostra que o uso real do Homya ainda está concentrado em tarefas, contas e compras, com uma base pequena de usuários. 
PROPOSTAS.md

Por isso, embora Patrimônio e Manutenção sejam expansões coerentes com o produto, não recomendo que sejam requisitos para o lançamento inicial.

Devemos primeiro consolidar a confiabilidade dos módulos existentes e utilizar suas estruturas para introduzir essas capacidades progressivamente.
5. Inventário atual e oportunidades de expansão
Reconsultei três documentos do repositório:
- Documentação de Casa.
- Catálogo de oportunidades de Casa.
- Catálogo geral de integrações.
A busca nesses documentos não identificou um sistema especializado de patrimônio residencial. Entretanto, existem mecanismos que poderão ser reaproveitados.
Capacidade	Situação
Cadastro de residências	Existente
Cadastro de ambientes	Existente
Responsáveis por atividades	Existente
Tarefas recorrentes	Existente
Histórico de compras	Existente
Registro de despesas	Existente
Projetos e etapas	Existente
Anotações	Existente
Manutenção de veículos	Catalogada
Inventário de bens duráveis	Nova proposta
Controle de garantias	Nova proposta
Histórico de reparos residenciais	Nova proposta
Empréstimos de objetos	Nova proposta
Vistorias residenciais	Nova proposta
Documentação patrimonial	Nova proposta

Portanto, não precisamos construir um ecossistema completamente isolado. Boa parte de suas capacidades poderá surgir da integração entre funcionalidades existentes.
6. Curadoria aprofundada — propostas para Patrimônio e Manutenção
Inventário patrimonial
ID	Proposta	Ação	Prioridade
PA01	Cadastro individual de bens	Acrescentar	P2
PA02	Categorias patrimoniais	Acrescentar	P2
PA03	Categorias personalizadas	Acrescentar	P2
PA04	Identificadores estáveis	Acrescentar	P2
PA05	Associação a residências	Integrar	P2
PA06	Associação a cômodos	Integrar	P2
PA07	Localização física detalhada	Acrescentar	P2
PA08	Identificação de proprietário	Acrescentar	P2
PA09	Bens pessoais e compartilhados	Acrescentar	P2
PA10	Marca e fabricante	Acrescentar	P2
PA11	Modelo do equipamento	Acrescentar	P2
PA12	Número de série	Acrescentar	P2
PA13	Data de aquisição	Acrescentar	P2
PA14	Estado de conservação	Acrescentar	P2
PA15	Fotografias dos bens	Acrescentar	P2
PA16	Campos personalizados	Acrescentar	P3
PA17	Etiquetas e filtros	Acrescentar	P2
PA18	Histórico de movimentações	Acrescentar	P2
PA19	Arquivamento de bens	Acrescentar	P2
PA20	Identificação por QR Code	Investigar	P3

Garantias e documentação
ID	Proposta	Ação	Prioridade
PA21	Registro de garantias	Acrescentar	P2
PA22	Data de início e término	Acrescentar	P2
PA23	Diferentes coberturas de garantia	Acrescentar	P2
PA24	Lembretes de vencimento	Integrar	P2
PA25	Notas fiscais vinculadas	Integrar	P2
PA26	Comprovantes de aquisição	Acrescentar	P2
PA27	Manuais de instruções	Acrescentar	P2
PA28	Links para documentação oficial	Acrescentar	P2
PA29	Registro de assistência técnica	Acrescentar	P2
PA30	Histórico de acionamento de garantia	Acrescentar	P2
PA31	Contratos e documentos relacionados	Acrescentar	P2
PA32	Exportação documental autorizada	Acrescentar	P2

Manutenção preventiva
ID	Proposta	Ação	Prioridade
PA33	Plano de manutenção por equipamento	Acrescentar	P2
PA34	Manutenções recorrentes	Integrar	P2
PA35	Intervalos após última execução	Integrar	P2
PA36	Manutenções baseadas em utilização	Acrescentar	P3
PA37	Biblioteca de modelos preventivos	Acrescentar	P2
PA38	Personalização de frequências	Acrescentar	P2
PA39	Instruções do fabricante	Acrescentar	P2
PA40	Materiais necessários	Integrar	P2
PA41	Responsável pela manutenção	Integrar	P2
PA42	Serviço próprio ou terceirizado	Acrescentar	P2
PA43	Agendamento de serviços	Integrar	P2
PA44	Histórico de manutenções	Acrescentar	P2
PA45	Registro de manutenção parcial	Acrescentar	P2
PA46	Próxima manutenção prevista	Acrescentar	P2
PA47	Indicadores de manutenção pendente	Acrescentar	P2
PA48	Pausas e exceções de planejamento	Integrar	P2

Reparos e ocorrências
ID	Proposta	Ação	Prioridade
PA49	Registro de defeitos	Acrescentar	P2
PA50	Histórico de ocorrências	Acrescentar	P2
PA51	Fotografias de problemas	Acrescentar	P2
PA52	Classificação de urgência	Acrescentar	P2
PA53	Acompanhamento de reparos	Acrescentar	P2
PA54	Registro de orçamentos recebidos	Acrescentar	P2
PA55	Comparação de orçamentos	Acrescentar	P3
PA56	Cadastro de prestadores	Acrescentar	P2
PA57	Histórico de serviços por prestador	Acrescentar	P2
PA58	Garantia de serviço realizado	Acrescentar	P2
PA59	Vinculação de custos efetivos	Integrar	P2
PA60	Histórico de substituição de componentes	Acrescentar	P3

Empréstimos, mudanças e destinação
ID	Proposta	Ação	Prioridade
PA61	Empréstimo de bens	Acrescentar	P2
PA62	Prazo de devolução	Integrar	P2
PA63	Histórico de empréstimos	Acrescentar	P2
PA64	Transferência entre residências	Acrescentar	P2
PA65	Inventário para mudanças	Acrescentar	P3
PA66	Organização por caixas	Acrescentar	P3
PA67	Registro de venda de bens	Integrar	P2
PA68	Registro de doações e descarte	Acrescentar	P2
PA69	Vistoria de entrada e saída de imóvel	Acrescentar	P3
PA70	Histórico de condições do imóvel	Acrescentar	P3

Finanças, análises e integrações
ID	Proposta	Ação	Prioridade
PA71	Valor de aquisição	Integrar	P2
PA72	Valor estimado de reposição	Acrescentar	P2
PA73	Valor estimado de revenda	Acrescentar	P3
PA74	Custo acumulado de manutenção	Integrar	P2
PA75	Custo total de propriedade	Acrescentar	P2
PA76	Planejamento financeiro de manutenção	Integrar	P2
PA77	Reservas para futuras substituições	Integrar	P2
PA78	Comparação entre reparo e substituição	Acrescentar	P3
PA79	Integração com reformas e Projetos	Integrar	P2
PA80	Relatórios patrimoniais	Acrescentar	P3
PA81	Importação e exportação CSV	Acrescentar	P2
PA82	Relatório patrimonial PDF	Acrescentar	P3
PA83	Extração de dados de documentos	Investigar	P3
PA84	Diagnóstico automatizado de equipamentos	Investigar	P4

Total: 84 propostas provisórias para Patrimônio e Manutenção.

Diferentemente dos módulos existentes, utilizei predominantemente P2 e P3 porque estamos avaliando uma expansão funcional, e não uma correção indispensável ao lançamento.
7. Arquitetura funcional do patrimônio
O bem deverá constituir a entidade central deste ecossistema.
Arquitetura conceitual, sem definição de interface ou estrutura definitiva do banco.
Uma geladeira, por exemplo, poderá possuir uma compra original, diversas manutenções, comprovantes, garantias e registros financeiros.

Essas informações deverão permanecer vinculadas ao mesmo bem, sem duplicação de cadastros.
8. Separação entre patrimônio e estoque
Precisamos diferenciar bens duráveis de materiais consumíveis.
Patrimônio	Estoque
Geladeira	Alimentos
Máquina de lavar	Sabão em pó
Aspirador	Sacos e filtros
Computador	Materiais de escritório
Furadeira	Parafusos
Impressora	Cartuchos
Bicicleta	Lubrificantes

Um equipamento pode possuir materiais de consumo vinculados.

Quando determinado material precisar de reposição, a integração com Compras poderá sugerir sua aquisição. O próprio equipamento continuará registrado como patrimônio.

Essa separação será particularmente importante para evitar confusão entre quantidade disponível, valor patrimonial e histórico de consumo.
9. Cadastro simplificado de equipamentos
O cadastro não deverá exigir o preenchimento de dezenas de campos.

Máquina de lavar
Exemplo fictício · Lavanderia


Aquisição
15/03/2025

Valor pago
R$ 1.899,00

Propriedade
Compartilhada

Conservação
Boa, conforme registro

Garantia informada
Até 15/03/2027

Manutenções registradas
3


Documentação vinculada
Nota fiscal e manual

Plano de manutenção
2 atividades programadas


O usuário poderá cadastrar inicialmente apenas o nome do equipamento e complementar suas informações posteriormente.

A apresentação acima é uma demonstração dos dados funcionais, não uma proposta visual para aprovação.
10. Integração automática com Compras
Esta é uma oportunidade com potencial para reduzir significativamente o esforço de cadastro.

Imagine que o usuário registre a compra de um micro-ondas.
1. Compras
   
   Aquisição do micro-ondas registrada.
2. Dinheiro
   
   Despesa confirmada e vinculada à compra.
3. Patrimônio
   
   Homya oferece a opção de cadastrar o equipamento como bem durável.
4. Documentação
   
   Usuário informa garantia e vincula o comprovante disponível.
5. Manutenção
   
   Usuário configura atividades conforme as instruções do equipamento.
6. Hoje
   
   Próximos vencimentos e atividades relevantes passam a aparecer quando necessário.

Não devemos cadastrar automaticamente todos os itens comprados como patrimônio.

O sistema deverá identificar uma possibilidade de integração e solicitar confirmação quando necessário.
11. Controle de garantias
A funcionalidade poderá evitar que informações importantes sejam esquecidas depois da compra.
Exemplo fictício — acompanhamento de garantiasTelevisão

Prazo cadastrado encerrado



Geladeira

18 dias restantes



Máquina de lavar

Prazo em andamento



Notebook

Prazo em andamento



Proporção ilustrativa do prazo cadastrado. Não determina direitos legais ou cobertura efetiva.
O sistema deverá distinguir garantia informada pelo fabricante, garantia estendida, cobertura de reparos e outras modalidades cadastradas.

O encerramento de um prazo registrado não deverá ser apresentado como determinação automática de que o consumidor perdeu todos os seus direitos.
12. Motor de manutenção preventiva
Assim como na organização doméstica, podemos utilizar diferentes mecanismos de recorrência.
Tipo	Aplicação
Calendário fixo	Inspeções anuais programadas
Intervalo após execução	Limpeza periódica de equipamentos
Tempo de utilização	Substituição conforme horas registradas
Quantidade de ciclos	Equipamentos com contador disponível
Condição observada	Reparos ou verificações necessárias
Evento específico	Preparação para mudança ou vistoria

As frequências deverão ser configuráveis e baseadas, preferencialmente, nas instruções do fabricante ou de profissionais qualificados.
Exemplos de atividades possíveis
Equipamento ou instalação	Atividade cadastrável
Ar-condicionado	Limpeza e revisão
Máquina de lavar	Higienização conforme manual
Filtro de água	Substituição do elemento filtrante
Geladeira	Verificação das condições de funcionamento
Computador	Limpeza e conservação
Caixa-d'água	Serviço de limpeza
Instalações hidráulicas	Inspeção de vazamentos
Instalações elétricas	Inspeção profissional
Aquecedores	Revisão profissional
Extintores	Verificação e serviço especializado

O Homya deverá organizar e lembrar essas atividades, não certificar a segurança das instalações.

Serviços que exigem conhecimento técnico não deverão ser apresentados indiscriminadamente como tarefas domésticas comuns.
13. Calendário de manutenção
Exemplo fictício — planejamento trimestralDatas ilustrativas e configuráveis. Não representam frequências técnicas recomendadas para esses equipamentos.
O calendário deverá aproveitar as estruturas existentes de Agenda, Tarefas e Rotina.

Não será necessário desenvolver um calendário exclusivo de manutenção.
14. Histórico de reparos
Cada equipamento poderá possuir uma linha do tempo própria.
Histórico fictício — Geladeira
1. 10/02/2024Aquisição
   
   Valor pago: R$ 2.400,00
2. 15/08/2024Manutenção registrada
   
   Custo: R$ 120,00
3. 03/04/2025Reparo realizado
   
   Custo: R$ 280,00
4. 22/09/2026Inspeção técnica
   
   Custo: R$ 150,00

Total de manutenção e reparos
R$ 550,00


Os custos deverão estar vinculados às despesas efetivamente registradas em Dinheiro.

Excluir o vínculo entre uma despesa e um reparo não deverá necessariamente excluir a movimentação financeira original.
15. Comparação entre reparar e substituir
Considero essa uma ferramenta interessante para o Plus, pois combina patrimônio, manutenção e planejamento financeiro.
Simulador — comparação de custos
Orçamento do reparo atual
R$ 450,00




Preço de equipamento substituto
R$ 2.200,00




Reparos anteriores acumulados
R$ 550,00





Reparo em relação ao preço novo20%

Histórico de reparos, incluindo o orçamentoR$ 1.000,00

Diferença imediata entre substituir e repararR$ 1.750,00


Comparação financeira simplificada. Não considera vida útil futura, eficiência, garantia, revenda ou segurança do equipamento. Reparos anteriores são custos já incorridos.
Não recomendo estabelecer uma regra universal determinando que um equipamento deve ser substituído quando o reparo ultrapassar determinada porcentagem de seu preço.

O aplicativo poderá organizar as informações necessárias para a decisão, deixando a avaliação técnica e econômica com o usuário.
16. Planejamento financeiro de substituições
O Homya poderá ajudar o usuário a reservar recursos para futuras aquisições.
Simulador — reserva para substituição
Valor previsto do equipamento
R$ 3.000




Valor já reservado
R$ 600




Prazo desejado
12 meses






20% do valor previsto reservadoReserva mensal necessáriaR$ 200,00
Projeção sem rendimentos, inflação ou alterações futuras de preço.
Essa funcionalidade deverá reaproveitar os objetivos financeiros do Homya.

Não será necessário criar um sistema separado de reservas patrimoniais.
17. Inventário econômico da residência
O usuário poderá visualizar os valores cadastrados de seus bens por categoria.
Exemplo fictício — valores de aquisição registradosR$ 26.800,00

R$ 0R$ 2,5 milR$ 5 milR$ 7,5 milR$ 10 milEletrônicosEletrodomésticosMóveisInformáticaFerramentas















Valores históricos de aquisição. Não representam avaliação de mercado ou patrimônio líquido atual.
Indicadores que deverão permanecer separados
Indicador	Significado
Valor de aquisição	Quanto foi pago originalmente
Valor de reposição	Estimativa para adquirir um substituto
Valor de revenda	Estimativa informada de venda
Custo de manutenção	Despesas efetivamente registradas
Custo de propriedade	Aquisição e custos associados
Reserva financeira	Recursos efetivamente separados

Não recomendo calcular depreciação automática utilizando uma porcentagem universal para todos os equipamentos.
18. Controle universal de empréstimos
Na análise de Leitura, identificamos a oportunidade de acompanhar livros emprestados.

Agora podemos ampliar o mecanismo para outros objetos.
Tipo de bem	Aplicação
Livros	Empréstimos pessoais
Ferramentas	Objetos emprestados a conhecidos
Equipamentos	Utilização temporária por terceiros
Jogos	Controle de devolução
Eletrônicos	Cessão temporária
Objetos domésticos	Empréstimos entre residências

Exemplo fictício — empréstimos em andamento
Furadeira
Emprestado para Pessoa ADevolução prevista em 3 dias



Livro de programação
Emprestado para Pessoa BSem prazo definido



Controle de videogame
Emprestado para Pessoa CPrazo registrado vencido



Uma estrutura universal de empréstimos poderá atender Leitura, Patrimônio e outros módulos sem duplicar regras.
19. Gestão de imóveis alugados
Esta é uma oportunidade especialmente adequada ao público que não possui imóvel próprio.

O Homya poderá ajudar na organização de informações sobre a residência, preservando a distinção entre bens do morador e bens disponibilizados pelo proprietário.
Capacidade	Utilidade
Inventário inicial	Registrar objetos existentes
Fotografias datadas	Documentar condições observadas
Registro de ocorrências	Acompanhar problemas
Histórico de comunicação	Preservar referências
Manutenções solicitadas	Organizar pendências
Documentos vinculados	Centralizar registros
Vistoria de saída	Comparar condições registradas
Controle de mudança	Planejar etapas e despesas

Não recomendo transformar o Homya em uma plataforma de administração imobiliária.

A proposta será oferecer ferramentas de organização para o próprio morador, sem determinar automaticamente responsabilidades jurídicas entre locador e locatário.
20. Reformas e melhorias
Projetos já oferece uma base adequada para organizar reformas.

Não precisamos desenvolver um sistema independente de gerenciamento de obras.
Exemplo fictício — Projeto de reforma do quarto
Orçamento planejadoR$ 3.500

Despesas registradasR$ 1.850




52,9% do orçamento utilizado
Planejamento

Pesquisa de preços

Compra de materiais

Execução dos serviços

Organização final


Projeto vinculado ao cômodo, às compras, às despesas e aos bens adquiridos.
Ao concluir a reforma, os novos equipamentos e móveis poderão ser associados ao patrimônio, enquanto os registros do projeto permanecerão disponíveis.
21. Gestão de mudanças residenciais
Uma funcionalidade complementar poderá utilizar os mecanismos existentes de Projetos, Listas, Casa e Patrimônio.
Etapa	Capacidade
Preparação	Checklist de atividades
Inventário	Seleção dos bens que serão transportados
Empacotamento	Agrupamento por caixa
Transporte	Planejamento de despesas e serviços
Nova residência	Cadastro de ambientes
Organização	Reatribuição dos bens aos cômodos
Encerramento	Arquivamento das pendências

O usuário poderá transferir um bem para outra residência sem perder seu histórico de aquisição, garantia ou manutenção.

Essa operação deverá respeitar a propriedade do bem e as permissões envolvidas.
22. Infraestrutura de documentos e fotografias
A introdução de arquivos exige atenção especial, pois pode aumentar significativamente o custo operacional.
Tipo de informação	Estratégia recomendada
Metadados	Banco estruturado
Links de manuais	Referências externas
Fotografias	Compressão e armazenamento privado
Notas fiscais	Aproveitar mecanismos existentes quando compatíveis
Contratos	Armazenamento privado autorizado
Miniaturas	Geração e cache
Documentos compartilhados	Autorização específica
Arquivos excluídos	Política de retenção e remoção definida

Controle de armazenamento
Simulador — volume de armazenamento
Usuários com documentos
1.000




Arquivos por usuário
20




Tamanho médio por arquivo
0,5 MB





Quantidade total de arquivos20.000

Armazenamento estimado10 GB


Estimativa decimal de armazenamento bruto. Não inclui backups, miniaturas, tráfego, versões ou outros custos.
Minha recomendação é evitar hospedagem de manuais públicos quando um link oficial atende à necessidade.

Isso diminuirá custos de armazenamento e reduzirá a necessidade de manter documentos de terceiros atualizados.
23. Privacidade e segurança patrimonial
Um inventário residencial pode revelar informações sensíveis sobre os bens de uma pessoa.
Informação	Proteção necessária
Valores dos bens	Acesso autorizado
Número de série	Visibilidade restrita
Fotografias internas	Privacidade por padrão
Localização dos objetos	Restrição por residência
Notas fiscais	Proteção de dados pessoais
Contratos	Compartilhamento seletivo
Dados de prestadores	Coleta mínima necessária
Exportações	Seleção explícita dos campos

Um morador não deverá receber automaticamente acesso aos bens particulares de outro integrante da casa.

Códigos QR, caso implementados, deverão identificar o bem sem expor publicamente seu proprietário, endereço, valor ou documentação.

Também precisamos aproveitar as correções de permissões e sincronização já identificadas na auditoria, particularmente F-009 e F-027. 
FINDINGS.md
FINDINGS.md

24. Integrações com o restante do Homya
Módulo	Benefício
Casa	Localização dos bens
Moradores	Propriedade e responsabilidades
Compras	Cadastro a partir de aquisições
Dinheiro	Custos de aquisição e manutenção
Tarefas	Execução de serviços
Rotina	Disponibilidade para manutenções
Agenda	Vencimentos e agendamentos
Projetos	Reformas e mudanças
Anotações	Documentação e instruções
Leitura	Motor de empréstimos
Veículos	Motor de manutenção compartilhado
Objetivos financeiros	Reservas para substituição
Hoje	Manutenções e garantias relevantes
Notificações	Avisos configuráveis

A integração com Veículos merece atenção especial. Não devemos construir duas estruturas totalmente independentes de manutenção se ambas podem aproveitar históricos, recorrências, custos e documentação.
25. Reaproveitamento técnico
Mecanismo	Origem	Aplicação
Recorrências	Produtividade	Manutenção periódica
Identificadores estáveis	Transversal	Bens e equipamentos
Histórico versionado	Lotes anteriores	Alterações patrimoniais
Controle financeiro	Recursos pessoais	Aquisições e reparos
Objetivos financeiros	Recursos pessoais	Reservas
Controle de estoque	Compras	Materiais e peças
Empréstimos	Leitura	Objetos pessoais
Projetos e etapas	Produtividade	Reformas e mudanças
Anotações	Transversal	Documentação
Permissões granulares	Moradores	Propriedade e acesso
Sincronização	Transversal	Colaboração doméstica

A maior oportunidade técnica deste módulo está justamente em utilizar capacidades compartilhadas.
26. Complexidade e custos operacionais
Funcionalidade	Complexidade	Custo operacional
Cadastro de bens	Média	Baixo
Categorias e filtros	Baixa	Muito baixo
Garantias e lembretes	Média	Muito baixo
Manutenção recorrente	Média	Muito baixo
Histórico de reparos	Média	Baixo
Empréstimos	Média	Baixo
Relatórios econômicos	Média	Muito baixo
Importação CSV	Média	Baixo
Fotografias	Média	Variável
Documentos anexados	Média/alta	Variável
QR Code	Média	Muito baixo
Vistorias detalhadas	Média/alta	Variável
Extração automatizada de documentos	Alta	Variável
Diagnóstico por IA	Alta	Potencialmente alto

A maior parte das capacidades poderá funcionar utilizando regras determinísticas, sem APIs pagas.

O custo adicional mais relevante tende a estar no armazenamento e tráfego de arquivos, e não nos cálculos de manutenção.
27. Monetização proposta
Grátis	Plus — hipótese
Cadastro de bens	Relatórios patrimoniais avançados
Identificação e localização	Campos personalizados avançados
Garantias	Automações de acompanhamento
Manutenções essenciais	Planejamento preventivo avançado
Histórico essencial	Comparações entre períodos
Empréstimos	Análises de custos
Exportação básica	Relatórios PDF personalizados
Documentação com limites razoáveis	Armazenamento ampliado
Integração financeira essencial	Planejamento de substituições
Segurança e privacidade	Conveniências adicionais

Não considero adequado impedir o acesso aos documentos já cadastrados quando o usuário cancelar o Plus.

Os limites comerciais deverão controlar novas utilizações de recursos pagos, sem provocar perda arbitrária de informações existentes.
28. Critérios de aceitação
Cenário	Resultado esperado
Renomear um equipamento	Preservar identidade e histórico
Alterar sua localização	Preservar registros anteriores
Transferir entre residências	Validar propriedade e permissões
Arquivar um bem	Preservar documentos e histórico
Registrar compra vinculada	Não duplicar despesa
Cadastrar garantia sem comprovante	Identificar informação autodeclarada
Encerrar prazo de garantia	Não inferir perda automática de direitos
Alterar frequência de manutenção	Preservar atividades anteriores
Concluir manutenção	Atualizar próxima ocorrência corretamente
Registrar serviço terceirizado	Diferenciar agendamento e execução
Corrigir custo de reparo	Atualizar relatórios pertinentes
Emprestar um objeto	Preservar sua propriedade
Remover morador	Revogar acesso não autorizado
Excluir documento	Aplicar política de retenção
Registrar atividade offline	Sincronizar sem duplicação
Importar inventário repetidamente	Identificar possíveis duplicidades
Cancelar Plus	Preservar dados essenciais

29. Estratégia de implementação futura
0

Fase 0 — Fundação existente
Confiabilidade de Casa, permissões, Tarefas, Compras e Dinheiro.

1

Fase 1 — Inventário essencial
Cadastro, categorias, propriedade e localização.

2

Fase 2 — Garantias e manutenção
Prazos, recorrências, lembretes e histórico.

3

Fase 3 — Integração financeira
Aquisições, reparos, custos e reservas.

4

Fase 4 — Documentação e empréstimos
Arquivos privados, comprovantes e devoluções.

5

Fase 5 — Planejamento avançado
Reformas, mudanças, vistorias e relatórios.

6

Fase 6 — Recursos experimentais
QR Code e extração automatizada de documentos, conforme demanda.


Essa sequência não altera o roadmap atual de estabilização.
30. Retenção e indicadores comerciais
O patrimônio possui uma característica diferente de Tarefas e Hábitos: sua utilização tende a ser menos frequente, mas seus registros podem permanecer úteis durante muitos anos.
Momento	Valor entregue
Primeira aquisição	Cadastro integrado
Primeira manutenção	Organização preventiva
Vencimento de garantia	Recuperação de informações
Ocorrência de defeito	Consulta ao histórico
Planejamento financeiro	Reserva para substituição
Reforma	Integração patrimonial
Mudança residencial	Organização dos bens
Longo prazo	Histórico permanente

Os indicadores prioritários deverão ser adoção do inventário, tempo de cadastro, aquisições vinculadas, manutenções realizadas, consultas a documentos, utilização das reservas financeiras e retenção de longo prazo.

Não devemos avaliar o sucesso desse módulo apenas pela quantidade de acessos diários.
31. O que recomendo não desenvolver agora
Funcionalidade	Motivo
Marketplace de prestadores	Novo modelo operacional
Avaliação imobiliária automatizada	Dependência de dados externos
Catálogo mundial de eletrodomésticos	Manutenção excessiva
Diagnóstico de defeitos por câmera	Precisão e segurança
Previsão exata de vida útil	Confiabilidade insuficiente
Plataforma de seguros	Complexidade comercial
Administração de contratos imobiliários	Desvio de escopo
Hospedagem ilimitada de documentos	Custo operacional
Integração universal com IoT	Fragmentação tecnológica
Assistente técnico generativo	Custo e responsabilidade

32. Avaliação estratégica
Critério	Avaliação preliminar
Frequência potencial de utilização	Média
Retenção de longo prazo	Muito alta
Monetização isolada	Média
Monetização integrada	Alta
Diferenciação competitiva	Alta
Reaproveitamento técnico	Muito alto
Complexidade inicial	Média
Dependência de APIs pagas	Muito baixa
Valor para casas compartilhadas	Alto
Prioridade para lançamento	Baixa
Prioridade de evolução futura	Alta


Progresso da segunda curadoria
Casa e organização72
Propostas
Moradores e convivência84
Propostas
Patrimônio e manutenção84
Propostas
Subtotal do lote 6240
Propostas


Total bruto acumulado1.376 propostas

090180270360Recursos pessoaisProdutividadeSaúde e hábitosEsportesAprendizagemCasa
















Andamento do lote 6
Casa e organização doméstica
Analisado
Moradores e convivência
Analisado
Patrimônio e manutenção
Analisado
Consolidação do ecossistema
Próximo
Contagem preliminar anterior à deduplicação e aprovação.
Conclusão
Recomendo incorporar futuramente Patrimônio e Manutenção ao Homya, fundamentando essa expansão em cinco capacidades:
- Inventário pessoal e doméstico.
- Garantias e documentação.
- Manutenção preventiva e histórico de reparos.
- Integração financeira e planejamento de substituições.
- Empréstimos, reformas e mudanças residenciais.
Essa expansão poderá tornar o Homya uma ferramenta de administração residencial mais completa, sem exigir inicialmente serviços externos pagos.

As 84 propostas permanecem preliminares. Nesta rodada, consultei três documentos do repositório, a auditoria anterior e referências públicas dos concorrentes. Não realizei uma varredura integral do código, testes de regressão, validações jurídicas ou medições de infraestrutura.

A inclusão de Patrimônio dentro de Casa e sua classificação como expansão posterior ao lançamento são recomendações minhas, ainda não decisões definitivas.

Nenhum código, design ou documento do GitHub foi alterado.

Próxima etapa: consolidação do ecossistema Casa + Moradores + Patrimônio + Manutenção, agrupando as 240 propostas em frentes funcionais compartilhadas e concluindo a primeira metade da segunda curadoria do Homya.

---


<a id="doc-24"></a>

## DOC-24 — Curadoria aprofundada — Veículos e gestão automotiva

Fonte: `Texto colado (2)(4).txt` · SHA-256: `3ea3de01a337d852809f71dbdb05d27034ad095b40b88d78a44bea9ee3db2a97`

Curadoria aprofundada — Veículos e gestão automotiva
Lote 7 de 12 — Veículos

O módulo Carro poderá evoluir para uma ferramenta completa de administração de veículos pessoais e compartilhados, permitindo acompanhar abastecimentos, consumo, manutenção, documentação e custos.

A oportunidade estratégica não está em competir com aplicativos de navegação, mas em substituir os controles financeiros e operacionais que proprietários de veículos mantêm em planilhas, aplicativos especializados e documentos dispersos.

Também poderemos reaproveitar diretamente o motor de manutenção preventiva e as estruturas patrimoniais definidos no lote anterior.

Minha recomendação inicial é ampliar conceitualmente Carro para Veículos, contemplando automóveis, motocicletas, veículos elétricos, híbridos e, futuramente, bicicletas.
1. Inventário atual do Homya
Consultei diretamente a documentação de Carro, o catálogo de oportunidades, as regras de negócio e o catálogo de integrações.

O módulo possui sete funcionalidades catalogadas, duas integrações existentes, três problemas conhecidos e cinco registros de oportunidades.
Capacidade	Situação atual
Cadastro de automóveis	Existente
Cadastro de motocicletas	Existente
Combustão, flex e elétrico	Existente
Registro de abastecimentos	Existente
Registro de recargas elétricas	Existente
Preço por litro ou kWh	Existente
Histórico de abastecimentos	Existente
Registro de quilometragem	Existente
Estimativa de quilometragem atual	Existente
Consumo por tanque cheio	Existente, com limitações
Comparação entre etanol e gasolina	Existente
Orçamento de combustível	Existente
Orçamento semanal, quinzenal e mensal	Existente
Manutenção por data	Existente
Manutenção por quilometragem	Existente
Previsão de despesas	Existente
Integração com Dinheiro	Existente
Integração com Hoje	Existente
Múltiplos veículos	Limitado pelas regras de seleção
Histórico de veículos vendidos	Limitação estrutural
Registro de deslocamentos	Não identificado
Documentação especializada	Não identificada
Custo total de propriedade	Não identificado
Controle de pneus	Parcial
Controle de seguros	Parcial
Rentabilidade para motoristas	Não identificado

O Homya já possui uma base funcional relevante. Especialmente interessante é a integração entre manutenção, previsão financeira e despesas efetivamente realizadas.
2. Problemas identificados diretamente no código
IA-058 — Integridade do cálculo de consumo
A função kmPorLitro utiliza o método de abastecimentos com tanque cheio.

Esse método depende da existência de registros completos e comparáveis entre dois abastecimentos.
Exemplo fictício de intervalo válidoTanque cheio
10.000 km
400 km percorridos
Tanque cheio
10.400 km


Combustível reposto40 L

Consumo calculado10 km/L



O problema está no tratamento de combustíveis diferentes, abastecimentos incompletos e informações ausentes.

Na implementação atual, a quantidade do abastecimento final entra no cálculo, mas seu tipo de combustível não é acrescentado ao conjunto de tipos antes da validação.

Além disso, um abastecimento sem preço pode contribuir com zero litro calculado, mesmo que tenha ocorrido.

Não devemos corrigir isso simplesmente adicionando o combustível final ao conjunto. É necessário estabelecer a semântica correta de cada intervalo de abastecimento, considerando o combustível residual e as informações disponíveis.
IA-059 — Preservação do histórico
O catálogo registra limitações importantes:
- Histórico de determinados gastos limitado aos últimos 200 registros.
- Exclusão de veículo acompanhada da remoção de registros associados.
- Relatórios mensais considerando somente o primeiro veículo ativo.
- Gastos históricos associados a itens de manutenção desativados podendo deixar de aparecer nos cálculos.
A leitura atual de carro.ts, na camada de regras, confirma a seleção do primeiro veículo ativo e a utilização dos itens ativos no cálculo mensal. Os demais caminhos de gravação e exclusão permanecem fundamentados no catálogo anterior, não foram revalidados nesta rodada.

A venda de um veículo não deverá alterar retroativamente o histórico financeiro do usuário.
IA-066 — Orçamento e múltiplos veículos
O sistema converte o orçamento em litros para reais utilizando o último preço registrado.

Isso é válido como estimativa de custo, mas não representa necessariamente um limite financeiro fixo.
Informação	Tratamento recomendado
Orçamento de R$ 500	Limite monetário
Meta de 80 litros	Limite de volume
Preço atual informado	Referência de preço
Custo previsto de 80 litros	Estimativa variável
Gasto efetivamente realizado	Despesa real

Esses indicadores deverão permanecer separados.
3. Benchmarking competitivo
Concorrente	O que devemos aproveitar
Drivvo	Abastecimentos, despesas, serviços, receitas, deslocamentos, recargas e custo por quilômetro.  drivvo.com+1
Fuelio	Método de tanque cheio, histórico de consumo, registros de deslocamentos, categorias financeiras e exportação.  Fuelio+1
AUTOsist	Histórico detalhado de serviços, inspeções, manutenção preventiva e importação de registros.  autosist.com+1

Drivvo e Fuelio são as referências mais relevantes para o público individual. AUTOsist oferece uma referência complementar de profundidade no gerenciamento de manutenção.

Não recomendo seguir a expansão desses concorrentes em direção ao gerenciamento empresarial de frotas. O Homya deverá permanecer centrado na organização pessoal e doméstica.

Simply Auto e CARFAX Car Care ficam como referências complementares ainda não aprofundadas nesta rodada.
4. O que precisamos substituir das planilhas
Controle tradicional	Capacidade desejada
Planilha de abastecimentos	Histórico de combustível
Controle de consumo	km/L e km/kWh
Planilha de quilometragem	Registros do hodômetro
Controle de troca de óleo	Manutenção preventiva
Controle de pneus	Utilização e substituições
Calendário de IPVA	Vencimentos e despesas
Pasta de documentos	Documentação vinculada
Controle de seguro	Coberturas e renovação
Planilha de multas	Ocorrências e pagamentos
Controle de pedágios	Despesas por deslocamento
Calculadora de viagem	Previsão de custos
Planilha de motorista de aplicativo	Receitas e rentabilidade
Controle de financiamento	Parcelas e despesas
Histórico de oficina	Serviços e reparos
Comparação de veículos	Custo total de propriedade

5. Curadoria aprofundada — propostas para Veículos
Cadastro e organização
ID	Proposta	Ação	Prioridade
VE01	Múltiplos veículos ativos	Melhorar	P1
VE02	Automóveis e motocicletas	Melhorar	P1
VE03	Veículos elétricos	Melhorar	P1
VE04	Veículos híbridos	Acrescentar	P2
VE05	Bicicletas e bicicletas elétricas	Investigar	P3
VE06	Marca, modelo e ano	Acrescentar	P1
VE07	Identificação opcional de placa	Acrescentar	P2
VE08	Tipo de motorização	Melhorar	P1
VE09	Capacidade dos tanques	Acrescentar	P2
VE10	Capacidade nominal da bateria	Acrescentar	P2
VE11	Veículos particulares e compartilhados	Melhorar	P1
VE12	Arquivamento de veículos vendidos	Acrescentar	P1
VE13	Histórico de propriedade	Acrescentar	P2
VE14	Transferência autorizada de registros	Investigar	P3

Abastecimentos e recargas
ID	Proposta	Ação	Prioridade
VE15	Registro rápido de abastecimento	Melhorar	P1
VE16	Quantidade abastecida explícita	Melhorar	P1
VE17	Preço unitário	Melhorar	P1
VE18	Valor efetivamente pago	Melhorar	P1
VE19	Abastecimentos parciais	Melhorar	P1
VE20	Abastecimentos esquecidos	Acrescentar	P1
VE21	Validação de intervalos de consumo	Melhorar	P1
VE22	Tratamento de combustíveis misturados	Melhorar	P1
VE23	Suporte a GNV	Acrescentar	P2
VE24	Separação entre litros, m³ e kWh	Melhorar	P1
VE25	Consumo em km/L	Melhorar	P1
VE26	Consumo em L/100 km	Acrescentar	P2
VE27	Consumo em km/kWh	Melhorar	P1
VE28	Consumo em kWh/100 km	Acrescentar	P2
VE29	Registro de recargas domésticas	Acrescentar	P2
VE30	Registro de recargas públicas	Acrescentar	P2
VE31	Identificação de postos e estações	Acrescentar	P2
VE32	Comparação histórica de preços	Acrescentar	P2

Quilometragem e deslocamentos
ID	Proposta	Ação	Prioridade
VE33	Histórico independente do hodômetro	Melhorar	P1
VE34	Validação de quilometragem	Melhorar	P1
VE35	Correção de registros incorretos	Melhorar	P1
VE36	Quilometragem estimada	Melhorar	P1
VE37	Distinção entre leitura real e estimada	Melhorar	P1
VE38	Registro manual de deslocamentos	Acrescentar	P2
VE39	Classificação de deslocamentos	Acrescentar	P2
VE40	Distâncias recorrentes	Acrescentar	P2
VE41	Previsão de custo de viagem	Acrescentar	P2
VE42	Pedágios e estacionamentos	Integrar	P2
VE43	Identificação opcional de motorista	Acrescentar	P2
VE44	Rastreamento GPS voluntário	Investigar	P4

Manutenção preventiva e reparos
ID	Proposta	Ação	Prioridade
VE45	Motor compartilhado de manutenção	Integrar	P1
VE46	Manutenção por data	Melhorar	P1
VE47	Manutenção por quilometragem	Melhorar	P1
VE48	Critério do primeiro vencimento	Melhorar	P1
VE49	Intervalos específicos por veículo	Melhorar	P1
VE50	Modelos conforme motorização	Melhorar	P1
VE51	Histórico individual de serviços	Melhorar	P1
VE52	Registro de peças substituídas	Acrescentar	P2
VE53	Registro de oficinas	Acrescentar	P2
VE54	Orçamentos de reparos	Acrescentar	P2
VE55	Comparação de orçamentos	Acrescentar	P3
VE56	Garantia de peças e serviços	Integrar	P2
VE57	Histórico de pneus	Acrescentar	P2
VE58	Rodízio de pneus	Acrescentar	P2
VE59	Histórico de baterias	Acrescentar	P2
VE60	Registro de inspeções	Acrescentar	P2

Documentação e obrigações
ID	Proposta	Ação	Prioridade
VE61	Controle de IPVA	Melhorar	P1
VE62	Controle de licenciamento	Acrescentar	P1
VE63	Controle de seguros	Melhorar	P1
VE64	Renovação de seguros	Acrescentar	P2
VE65	Registro de multas	Acrescentar	P2
VE66	Registro de pagamentos	Integrar	P1
VE67	Documentos privados vinculados	Integrar	P2
VE68	Histórico de ocorrências	Acrescentar	P2
VE69	Lembretes personalizados	Melhorar	P1
VE70	Vencimentos conforme jurisdição	Investigar	P3

Finanças e análises
ID	Proposta	Ação	Prioridade
VE71	Orçamento monetário de combustível	Melhorar	P1
VE72	Orçamento por volume ou energia	Melhorar	P1
VE73	Histórico de orçamentos	Acrescentar	P1
VE74	Custo mensal por veículo	Melhorar	P1
VE75	Custo por quilômetro	Acrescentar	P1
VE76	Custo por categoria	Acrescentar	P2
VE77	Custo total de propriedade	Acrescentar	P2
VE78	Financiamentos e parcelas	Integrar	P2
VE79	Reservas para manutenção	Integrar	P2
VE80	Previsão anual de despesas	Acrescentar	P2
VE81	Comparação personalizada etanol × gasolina	Melhorar	P1
VE82	Comparação combustão × elétrico	Acrescentar	P2
VE83	Comparação entre veículos	Acrescentar	P2
VE84	Registro de receitas relacionadas	Integrar	P2
VE85	Rentabilidade operacional	Acrescentar	P3
VE86	Rateio de custos entre moradores	Integrar	P2

Integrações e expansão
ID	Proposta	Ação	Prioridade
VE87	Integração com Dinheiro	Melhorar	P1
VE88	Integração com Tarefas e Agenda	Melhorar	P1
VE89	Integração com Patrimônio	Integrar	P2
VE90	Integração com Compras	Integrar	P2
VE91	Integração com Rotina	Integrar	P2
VE92	Importação e exportação CSV	Acrescentar	P1
VE93	Relatório de histórico veicular	Acrescentar	P2
VE94	Consulta externa de preços	Investigar	P3
VE95	Integração com dispositivos OBD-II	Investigar	P4
VE96	Diagnóstico automotivo por IA	Investigar	P4

Total: 96 propostas provisórias para Veículos.
6. Separar veículo, motorização e propriedade
Atualmente, precisamos ampliar a estrutura para representar corretamente diferentes tipos de veículos.
Dimensão	Exemplos
Tipo de veículo	Automóvel, motocicleta, bicicleta
Motorização	Combustão, elétrica, híbrida
Combustível	Gasolina, etanol, diesel, GNV
Energia	Eletricidade
Propriedade	Próprio, financiado, alugado, compartilhado
Finalidade	Pessoal, profissional ou mista
Estado	Ativo, temporariamente indisponível, arquivado

Uma motocicleta pode ser elétrica. Um automóvel pode ser híbrido. Um veículo financiado pode ser compartilhado.

Essas informações não devem disputar um único campo de classificação.

Também identifiquei uma oportunidade na função soEletrico: atualmente, ela infere se o veículo é elétrico a partir da existência exclusiva de registros de recarga.

Minha recomendação é utilizar a motorização explicitamente cadastrada, evitando que o histórico incompleto determine as características do veículo.
7. Registro de múltiplos veículos
O usuário deverá conseguir administrar diferentes veículos sem misturar informações.
Exemplo fictício — garagem pessoal
Automóvel
64.250 km · Compartilhado
R$ 850
Gastos no mês



Motocicleta
18.450 km · Particular
R$ 240
Gastos no mês



Veículo elétrico
12.300 km · Particular
R$ 180
Gastos no mês


Total dos veículos

R$ 1.270


O relatório global deverá respeitar os filtros de privacidade, residência, veículo e período.

Um morador não deverá visualizar automaticamente os gastos de um veículo particular pertencente a outro integrante da casa.
8. Cálculo confiável do consumo
Simulador de abastecimento
Distância percorrida
420 km




Combustível reposto
40 L




Preço por litro
R$ 6,20





Eficiência10,50 km/L

Custo por quilômetroR$ 0,59

Valor do abastecimentoR$ 248,00

Consumo por 100 km9,52 L


Simulação válida sob a hipótese de um intervalo completo de consumo comparável.
Regras obrigatórias
Situação	Tratamento
Abastecimento completo	Pode estabelecer uma referência
Abastecimento parcial	Acumular quantidade quando pertinente
Abastecimento esquecido	Invalidar ou sinalizar intervalo incompleto
Combustível misturado	Não atribuir consumo exclusivamente a um combustível
Quilometragem ausente	Não inventar distância
Preço ausente	Preservar quantidade quando conhecida
Quantidade ausente	Calcular somente quando houver dados suficientes
Recarga elétrica	Utilizar unidade energética própria

O consumo médio deverá ser calculado pela distância total dos intervalos válidos dividida pela quantidade total correspondente.

Não devemos utilizar simplesmente a média aritmética dos resultados individuais.
9. Comparador etanol versus gasolina
O Homya já possui essa funcionalidade, incluindo uma comparação baseada no consumo do próprio veículo.

Precisamos aprofundá-la e tornar as hipóteses transparentes.
Simulador — preços e consumos ilustrativosPreço da gasolina
R$ 6,20




Preço do etanol
R$ 4,30




Consumo com gasolina
12,0 km/L




Consumo com etanol
8,5 km/L





Gasolina

R$ 0,52/km




Etanol

R$ 0,51/km





Menor custo estimado por quilômetroEtanol
Diferença estimada a cada 1.000 km: R$ 10,78.Preço de equilíbrio do etanol: R$ 4,39/L.
O cálculo personalizado é mais interessante do que utilizar exclusivamente uma proporção fixa de 70%.

Entretanto, depende da qualidade e comparabilidade dos registros de consumo do próprio veículo.

Quando não houver amostras suficientes, o aplicativo deverá identificar claramente que está utilizando uma estimativa genérica.
10. Veículos elétricos e híbridos
O módulo já aceita recargas elétricas, mas suas métricas precisam ser aprofundadas.
Informação	Combustão	Elétrico
Quantidade abastecida	Litros ou m³	kWh
Eficiência	km/L ou km/m³	km/kWh
Custo energético	R$/L ou R$/m³	R$/kWh
Capacidade	Tanque	Bateria
Autonomia	Estimada pelo combustível	Estimada pela energia
Histórico	Abastecimentos	Recargas

Comparador de custo energético
Distância mensal
1.000 km




Preço do combustível
6,2 R$/L




Eficiência a combustão
12 km/L




Preço da energia
1 R$/kWh




Eficiência elétrica
6 km/kWh





CombustãoR$ 516,67

ElétricoR$ 166,67


Combustão


Elétrico


