# Revisão semântica 03 — Tarefas, Projetos, Agenda, Rotina e Hoje

Base de leitura: `45cab081a925356e5867cc4d0dceb595eb94096b`, 26/11/2026. Ordinais locais por ordem de declaração, não IDs de produto. Descrição das asserções, não validação de implementação integral. Execute uma suíte para investigação com `npx jest --ci --runTestsByPath __tests__/<arquivo>`; para concluir, `npm run verificar` e gates aplicáveis. Mudança de recorrência, autoria, privacidade, integração ou conclusão exige regressão conservadora e banco descartável quando o contrato de servidor mudar.

## 1. tarefas.test.ts — regras de tarefas e calendário (38 casos)

[Fonte](../../../__tests__/tarefas.test.ts) · blob `98e9e5e14e9f2b15ee444cf14ed577af8761679e`.

Quando usar: prazo, repetição, tarefa-mãe, passos, rodízio, formulário, agenda, modelos domésticos, estimativas e histórico de conclusão. Cruzar com Hoje, Amanhã, projetos, hábitos/agenda, casa, pontos, compras e RPC de conclusão conforme o contrato alterado.

| Caso | Asserções reais |
|---|---|
| 1 | Agrupa em Atrasadas, Hoje, Amanhã, Próximos dias, Depois; primeiro grupo marcado atrasado. |
| 2 | Atrasada comum exibe venceu ontem/data; limpeza por frequência aparece Hoje com pede atenção. |
| 3 | Mãe com filha vencida vai a Atrasadas; filha de hoje mantém Hoje. |
| 4 | Tarefa com hora precede sem hora no mesmo dia. |
| 5 | Próxima data: dias da semana, alternância quinzenal, dia 10 mensal, dia 31 limitado a fevereiro, último dia do mês, intervalo de três dias e âncora fixa após atraso. |
| 6 | Projeção de quarta semanal e intervalo de dois dias; terça fora, avulsa não repete. |
| 7 | Rótulos para sem repetição, dias úteis, fim de semana, dias específicos ordenados, domingo, quinzena, mês, último dia, diário e após conclusão. |
| 8 | Ida/volta do formulário preserva opts w/n/r/c/cs, intervalo 14 e data original. |
| 9 | Normaliza título; primeira sexta, próximas segunda/sexta segundo regra. |
| 10 | Desativar repetição e tornar privada elimina rodízio/opts, assigned_to null e private true. |
| 11 | Título vazio e hora 25:00 produzem erro no campo; título válido passa. |
| 12 | Agenda de hoje inclui atraso primeiro; em 28/10 inclui ocorrência prevista e compromisso; compromisso privado de b só aparece para b. |
| 13 | Grade de outubro inicia segunda com três espaços vazios, múltiplo de sete e 31 datas. |
| 14 | Comprar desinfetante vira Desinfetante, saco de lixo capitalizado; Comprar isolado permanece. |
| 15 | Flag shop do passo sobrevive à conversão formulário/colunas. |
| 16 | Rodízio exclui membro ausente, calcula próximo a e apresenta sua vez/depois conforme observador. |
| 17 | Revezamento grava ordem e responsável inicial; avulsa/privada remove opts; um membro gera erro. |
| 18 | Tarefa privada exibe só eu; passos têm precedência no detalhe. |
| 19 | Um de dois passos concluídos aparece como 1 de 2. |
| 20 | Agrupar retira filhas da lista solta, antecipa data da mãe à primeira filha; mãe vazia conserva prazo. |
| 21 | Sessão de filme às 21:00 e duração 166 termina 23:46; filme sem sessão omitido. |
| 22 | Frequências 30/90, busca cômodo, detecção de ideia por título e criação de tarefa com dia/flag frequência. |
| 23 | Semana inicia 19/10; total 60 min, próprio 50, +50% vs trecho anterior, resumo por título, sete dias, 3 com tempo/4 feitas e formato 1 h 35 min. |
| 24 | Lista incorpora compromisso e mercado em dias próprios, omite compromisso privado de outro; cria agrupamento de extras. |
| 25 | Formulário persiste fim, dois avisos (inclusive zero), após feita, frequência, cômodos, fim da repetição; sem hora retira fim/avisos, sem repetir retira vigência; quinzena preservada. |
| 26 | Fim anterior ao início e data final anterior ao dia geram erro; previsão inclui apenas 21 e 22 até o limite. |
| 27 | Dois cômodos geram dois passos marcados r e preservam passo manual; reduzir a um remove passos gerados no cenário. |
| 28 | Histórico aproxima títulos normalizados (dois registros, último de ma); nova sem histórico null; sugestões para lav, não para l nem título exato varrer. |
| 29 | Extrai sexta 18h e pessoa por nome, terça recorrente; frase sem informação reconhecida retorna null. |
| 30 | Atrasadas em lote incluem apenas tarefa própria editável da fixture, excluem a de outro, mãe e hoje. |
| 31 | Previsão usa média 15 min por título normalizado; cronômetro 300 s reduz para 10; sem média retorna null. |
| 32 | Ideia em dois cômodos gera sexta/segunda com rodízio alternado; longa frequência permite atribuída ou sem responsável. |
| 33 | Acompanhamento: duas próprias, contribuição doméstica 1/3 sem privada, barras 0/3/2, média 1,5. |
| 34 | quandoVolta diária feita hoje retorna amanhã. |
| 35 | Sem repetição retorna null. |
| 36 | Atrasada que também cai hoje retorna hoje (contrato histórico v173). |
| 37 | Repetição semanal quarta retorna próxima quarta. |
| 38 | Se próxima ultrapassa repeat_until, retorna null. |

Limites: testes de funções puras, não executam complete_task, cron, push, gravação, rollback, RLS, concorrência, atomicidade da criação de filhas ou integração real de Compras. IA-065 (refutado no contexto anterior) permanece referência de regressão, não defeito reproduzido. Uso de título normalizado no histórico e de opts.in no agrupamento não garante identidade única por ID; revisar colisões e renomeação. Caso 27 não demonstra preservação do progresso de todos os passos gerados ao editar cômodo. Caso 33 verifica zero em uma janela da fixture, não prova histórico completo nem justiça. Testar calendários/fusos, DST e datas-limite adicionais quando aplicável.

## 2. projetos.test.ts — etapas, progresso e ligação a tarefas (10 casos)

[Fonte](../../../__tests__/projetos.test.ts) · blob `189132c7e3520f3992cba165da40106263eb3510`.

Quando usar: etapa, status, prazo, projeto privado, progresso, previsão, vinculação de tarefa e projeção no Hoje.

| Caso | Asserções reais |
|---|---|
| 1 | Etapa manual por entrada retorna uid/data; conclusão por título antes da ligação não conta, depois conta mesmo com caixa diferente. |
| 2 | Uma de duas etapas e tudo feito quando as duas têm entrada. |
| 3 | Lista filtra kind, oculta projeto privado de outro e ordena aberto antes de feito. |
| 4 | Nome obrigatório, mínimo dois passos, ID novo truncado e ID existente preservado quando título normalizado coincide. |
| 5 | Prazo, responsável e doing preservados na etapa de mesmo título; fixture não renomeia essa etapa apesar do título do teste. |
| 6 | Quadro a fazer/fazendo/feito por IDs; mudar doing para null remove o campo s. |
| 7 | Prazo vazio, hoje, amanhã, ontem, vencido com data e data futura. |
| 8 | Corte histórico conta uma etapa anterior e mostra c; ritmo 0,25/semana, falta uma, fim 22/11; sem progresso não prevê fim. |
| 9 | Busca projeto aberto com vínculo por título; fechado ou título não correspondente null. |
| 10 | Etapas abertas até hoje, próprias ou sem responsável; filtra outra pessoa, futura, já feita e projeto encerrado; atrasadas primeiro. |

Limites: não testa renomear etapa mantendo ID, conclusão ligada por identificador estável, colisão de títulos, exclusão do vínculo, permissão de edição, persistência ou avanço concorrente. O recorte de três meses é contrato histórico do código, não nova aprovação comercial. Cruzar com hoje.test.ts (caso 21), tarefas, notas e banco se contrato mudar; não inferir integração de orçamento ou captura por existir projeto.

## 3. rotina.test.ts — escalas, blocos e exceções (20 casos)

[Fonte](../../../__tests__/rotina.test.ts) · blob `caedbfc6b35df2c1787e38b6d1990a8e959a2ecf`.

Quando usar: tipo de dia, escala 12x36/5x2/6x1, turnos, blocos, troca de dia, atraso, vigência e descanso. Complementar rotinaFoco, Hoje, agenda e notificações conforme efeito.

| Caso | Asserções reais |
|---|---|
| 1 | 12x36 alterna trabalho/folga/trabalho a partir da âncora; antes da escala null (não extrapola para trás, apesar do título). |
| 2 | 5x2: sábado folga, sexta trabalho. |
| 3 | Próximos quatro dias alternam nomes. |
| 4 | Linha com acordar 6h, turno 7h–19h, antes 21h45 e dormir 22h30. |
| 5 | Dormir meia-noite representado por 24h no fim. |
| 6 | 6h30 entre blocos => agora null, depois turno; 12h => turno. |
| 7 | Atraso 30 min desde 6h30 move início do turno, não acordar/dormir. |
| 8 | Momentos antes/turno/depois, rótulo 7h–19h, 18h30 turno e 15h folga tarde. |
| 9 | 21h50 faltam 40 min para dormir, amanhã folga, sono projetado 9h30; às 15h não é noite. |
| 10 | Dia livre sem noite. |
| 11 | Exceção hoje muda para folga sem alterar dia 15; restaurar tipo elimina troca. |
| 12 | Troca dois dias trabalho/folga no cenário. |
| 13 | Registra atraso 30 min desde 06:30; limpa troca de agosto; atraso zero remove registro. |
| 14 | Nova escala a partir de 01/12 preserva dia antigo e exceção 20/11; 01/12 Plantão, 07/12 Folga. |
| 15 | Tipo antigo Trabalho preserva quatro blocos; ativos Folga e Plantão. |
| 16 | tamanho(c) menor que 2500 na fixture. |
| 17 | Parser 7/19:30 válido, 25 inválido; 15/11 válido e 31/02 inválido. |
| 18 | Turno 19:00–07:00 dura 720 min; TODO_DIA gera um tipo. |
| 19 | Meu dia sem turno; não alterna, escala 12x36 alterna. |
| 20 | Faixa inclui Dentista/Passear, exclui fora do dia e Acordar; Dentista e Mercado próximos agrupados. |

Limites: não testa troca entre usuários, concordância, turnos consecutivos seguros, contrato de descanso legal, persistência, fusos em todos os blocos, execução de notificações ou projeção bidirecional completa. tamanho(c) na fixture não comprova limite de coluna real. Título do caso 1 é mais abrangente que a asserção anterior à escala; preservar null. Limpeza de exceção antiga e preservação de escala histórica têm escopos distintos; testar retenção de histórico antes de alterar. Não presumir que disponibilidade autoriza reagendamento automático (I10 proposta).

## 4. agenda-habito.test.ts — projeção de hábitos em tarefas (3 casos)

[Fonte](../../../__tests__/agenda-habito.test.ts) · blob `0b6abf1a58c747d7a2cef8ddd966ee7b5aae0107`.

Quando usar: agenda de treino/corrida/luta/estudo, criação/edição de plano, geração semanal de tarefas e reconciliação (I06).

| Caso | Asserções reais |
|---|---|
| 1 | Treino Pernas em terça/sexta, ignora plano sem dias; gera duas tarefas privadas recorrentes em 27 e 30/10. |
| 2 | Plano antigo reconhecido; tirar sexta propõe delete t5, renomear terça gera patch t2, não propõe insert; plano vazio propõe remover ambas. |
| 3 | Títulos Correr, Jiu-jítsu, Estudar Inglês; matéria sem dias não entra; ciclo de estudos tem sete dias. |

Limites: plano de operações não é execução transacional, não prova idempotência real, isolamento de dois hábitos com mesmo título, confirmação de conclusão, preservação de tarefas editadas manualmente ou cotas Free. Testar IA-043 e IA-103 quando vínculo/ativação mudar; origem, instância e tarefa não equivalem por título.

## 5. hoje.test.ts — composição operacional do dia (22 casos)

[Fonte](../../../__tests__/hoje.test.ts) · blob `2a1f71b72289f412f466e93b7030abf31c8c959f`.

Quando usar: inclusão, filtros, ordem e contadores do Hoje, Agora, tarefas, contas, compras, projetos, hábitos, filmes e conclusão de blocos. Integrações I02/I06/I07/I09/I19/I22/I34 pertinentes por contrato, não herança automática.

| Caso | Asserções reais |
|---|---|
| 1 | Inclui tarefa atribuída ao titular e sem responsável; exclui de outro. |
| 2 | Atraso, horas 8/15/18, sem hora; Agora atraso, detalhe venceu ontem. |
| 3 | Sem atraso seleciona tarefa 8h40 às 9h, não 7h nem 14h. |
| 4 | Conta vencida e de hoje entram; paga, atribuída a outro e futura não. |
| 5 | Limpeza por frequência vencida normal; repetição comum atrasada com data. |
| 6 | Nove tarefas => resto zero; 12 => resto quatro. Não verifica diretamente preservação de itens com hora/atraso descrita no título. |
| 7 | Conta USD mostra 19,9 e não simples; conta local sem moeda explícita é simples. Não verifica valor efetivamente pago em reais apesar do título. |
| 8 | Sessão de filme às 21h, convite sem RSVP, entra entre tarefa 8h e sem hora; quem respondeu não vai é excluído. |
| 9 | Variável sem valor mostra pagamento anterior 164,3 marcado estimativa, não simples. |
| 10 | Condomínio 640 dividido gera 320 para titular; sua parte paga remove item. |
| 11 | Duas contas antigas agregadas desde 12/09 em 759,8; outra permanece em linha; nAtrasadas 5. |
| 12 | Faxina conta só passos próprios (1/3) e hora 9h. |
| 13 | Resumo retorna feitas 2, total 6, venceu 1, próxima Dentista e rótulo correspondente. Não isola contagem do compromisso do restante da fixture. |
| 14 | Mensagens para nada feito, tudo feito e dia livre. |
| 15 | Filha atrasada aparece separada; mãe agrega aberta de hoje e conclusão compartilhada de outro, bloco todo feito não vira Agora; conclusão privada de outro omitida no cenário. |
| 16 | Última filha avulsa concluída fecha mãe avulsa; não fecha com irmã aberta, recorrente feita ou mãe recorrente. |
| 17 | Mercado amanhã estima 76 para dois itens; acima de verba 50 mostra 27 e alerta; dia vencido rotulado, lista só marcada retorna null. |
| 18 | Dia livre com futuras leva a Tarefas; dependente sem criação recebe explicação; só compromisso mostra Nenhuma tarefa hoje e anotar. |
| 19 | Dentro de grupos, tarefa atribuída a mim precede sem atribuição, inclusive atraso. |
| 20 | Dois hábitos feitos, com conclusão Correr só um adicional; pagamento corrente de hoje por titular conta, adiantado ou de outro não. |
| 21 | Etapa vencida/hoje com nome do projeto, exclui futura/feita; conta conclusão do titular, não de outro; etapa ligada não duplica tarefa. |
| 22 | Conta atrasada em dois meses agrega 238 em uma linha; Guardar: Viagem vira Viagem com flag guardar, título comum não. |

Limites: agrega fixtures em memória, não demonstra autorização no servidor, cobertura completa, navegação, confirmação de pagamento, cálculo cambial real, atualização reativa, entrega de avisos ou dedupe universal. Casos 6/7/13 têm cobertura mais estreita que a redação do título. Caso 20 não garante identidade estável de conclusão de hábito. IA-043/095 e integridade de registros privados exigem testes próprios. Não tratar Agora, Hoje e contador como fonte canônica de execução. Mudança em qualquer origem deve verificar efeitos desta projeção e de resumo-hoje/amanha/dia-escolhido/pedidos quando aplicável.

## 6. amanha.test.ts — previsão do próximo dia (5 casos)

[Fonte](../../../__tests__/amanha.test.ts) · blob `bf5dbdf422f8ce464b3e395d1117a6d3ba311b13`.

Quando usar: preview de amanhã, recorrência prevista, filtro de contas e tarefas, janela de exibição e tarefa-mãe.

| Caso | Asserções reais |
|---|---|
| 1 | Inclui própria, sem atribuição e Luz; exclui hoje e outros responsáveis; resumo 2 tarefas/1 conta. |
| 2 | Diária e ter/qui aparecem amanhã, semanal fora e repeat_until hoje excluídos; recorrente marcada repete; semanal cai em 25/10. |
| 3 | Conta já paga e compromisso privado de outro omitidos; compromisso 9h30 antes de sem hora, resumo 1/1. |
| 4 | 19h não mostra, 20h mostra se houver algo; vazio não às 21h. |
| 5 | Tarefa-mãe agrupadora não aparece no JSON; filha aparece. |

Limites: previsão não cria ocorrência, não confirma conclusão, nem prova exclusão de duplicatas em todos os cenários, fuso ou envio de notificação. Cruzar com tarefas, hoje e recorrência do servidor.

## 7. resumo-hoje.test.ts — passos e cartões agregados (5 casos)

[Fonte](../../../__tests__/resumo-hoje.test.ts) · blob `ce0c3695e3b22619667e51de95b9078a02b28efe`.

Quando usar: detalhes de passos, cartões de resumo do Hoje, módulos ocultos, alertas e estados vazios.

| Caso | Asserções reais |
|---|---|
| 1 | Passos próprios ou sem atribuição, inclusive r, aparecem; outro usuário, vazio e null excluídos. |
| 2 | Treino às 18h com 1/3 passos gera detalhe correspondente. |
| 3 | Ordem Tarefas/Hábitos/Compras/Dinheiro/Casa, valores e textos, percentual 0,25; entrada base só Tarefas. |
| 4 | Atrasos e verba excedida alertam; contas de hoje sem atraso não alertam. |
| 5 | Zero tarefas tudo em dia; 3/3 hábitos todos feitos, 0/0 sem cartão; lista vazia, mercado hoje e zero contas tudo pago. |

Limites: não testa toggles de interface nem origem dos dados, conclusão de passo por interação, sincronização, contraste real ou privacidade de backend. null/zero têm significados locais; ausência de dado não comprova ausência de obrigação.

## 8. rotinaFoco.test.ts — passo a passo e dia difícil (3 casos)

[Fonte](../../../__tests__/rotinaFoco.test.ts) · blob `6f33ab97615f4a85b6721e41579c680b6f4bf94c`.

Quando usar: passo atual, pular passo, duração, mínimos do dia difícil e restauração da rotina.

| Caso | Asserções reais |
|---|---|
| 1 | Primeiro pendente, depois segundo/terceiro ignorando pulado, tudo concluído null; bloco soma 25 min e tem passo a passo, bloco de um item não. |
| 2 | 10 min menos 4 => 6 min e pct 0,6; 30 s restantes texto menos de 1 min; 13 min passou 3; sem meta 5 min decorrido. |
| 3 | Dia difícil preserva acordar/manhã/antes/dormir, reduz manhã a mínimo, remove jantar, esvazia passos de antes; amanhã normal, restaurar tt funciona. |

Limites: não testa cronômetro em segundo plano, retomada, persistência, efeitos de pular no histórico, autorização de automação ou benefício clínico. Não confundir modo mínimo voluntário com meta cumprida; texto de medicação é fixture, não prescrição.

## 9. dia-escolhido.test.ts — projeção histórica/futura e regras financeiras (5 casos)

[Fonte](../../../__tests__/dia-escolhido.test.ts) · blob `7b36bed8e8ab78f365fe4e93208e34bdd2317c65`.

Quando usar: dia passado/futuro no Hoje, histórico e projeção de recorrências, desativar divisão do orçamento e data padrão de novo gasto.

| Caso | Asserções reais |
|---|---|
| 1 | 30/10 passado mostra duas conclusões próprias ordenadas, pagamento 2400 e hábito agregado; exclui conclusão de outro; tarefa própria aberta e resumo 4 feitas/1 pendente. |
| 2 | 03/11 futuro contém Dentista, Lixo previsto e revisão; conta Luz sem valor conhecido, não conta de outro; resumo 4 coisas/1 conta. |
| 3 | Passado vazio diz Nada marcado como feito; futuro vazio Nada marcado ainda. |
| 4 | Sem plano preserva divisão anterior e limite; escolher divisão nova reativa e mantém limite; null não significa sem plano. |
| 5 | Novo gasto em mês passado usa último dia (setembro 30/fevereiro 28); atual, futuro e undefined usam hoje. |

Limites: arquivo reúne três responsabilidades; não selecionar somente para calendário. Não testa consistência de histórico mutável, projeção de passado com edição posterior, fusos, ano bissexto do gasto ou persistência financeira. Cruzar com plano.test.ts, plano-pwa.test.ts e Dinheiro quando alterar os casos 4/5.

## Síntese e lacunas

9 suítes, 111 casos declarados, nenhum parametrizado adicional neste lote. Nenhum teste alterado ou reexecutado individualmente. Descrições corrigem interpretação excessiva de títulos de testes sem modificar o contrato atual. Seleção transversal candidata: recorrências => tarefas/hoje/amanha/dia-escolhido/agenda-habito/projetos e rotina quando afetada; origem de tarefas => hoje/resumo-hoje/pedidos e pontos quando aplicável; rotina => rotinaFoco/hoje; financeiro => dia-escolhido/plano/plano-pwa/hoje. Não reduzir regressão em fonte compartilhada apenas por esta revisão; integrar mapa de dependências após revisar escopos, inclusive imports dinâmicos e RPC. Não aprovar fusão automática de requisitos, alteração de limites ou comportamento de produto.
