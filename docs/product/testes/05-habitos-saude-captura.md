# Revisão semântica 05 — Hábitos, saúde, captura e contratos transversais

Base `89f322abadef9b0f7cdd67a83185bd6905d323be`, 26/11/2026. Formato compacto: ordinais na ordem da fonte ou expansão indicada; uma descrição por caso, agrupadas somente quando parametrizadas. A fonte executável continua canônica; os hashes permitem conferir alterações. Para investigar: `npx jest --ci --runTestsByPath __tests__/<arquivo>`; concluir com `npm run verificar` e gates aplicáveis. Nenhuma descrição clínica, financeira ou comercial constitui autorização de produto ou recomendação médica.

## 1. dieta-compra.test.ts — 6 caso(s)

[Fonte](../../../__tests__/dieta-compra.test.ts) · blob `9bb617e533a92ed9876dabeb8f72db6c7d070eb3`.

**Quando usar:** Dieta → Compras: conversão, pacote e aplicação do plano, I01/I04 e IA-009.

**Asserções por caso:** 1. Leite em 12 un, consumo semanal gera 2 caixas de 1 L. 2. Sete pães comprados por kg geram cerca de 350 g. 3. Batata-doce a granel sem pacote e arroz com pacote de 5 kg. 4. Aplica inclusão e aumento de quantidade, mostra atualização e desfaz em ordem inversa. 5. A atualização recusada pelo aplicador fica fora do aviso de sucesso e não gera desfazer. 6. Preserva o carrinho, o estoque e quantidades incompatíveis.

**Limites:** A aplicação usa callbacks simulados. O teste não confirma gravação no servidor, quantidade efetivamente comprada, estoque real, preço ou lançamento financeiro.

## 2. dieta-medida.test.ts — 3 caso(s)

[Fonte](../../../__tests__/dieta-medida.test.ts) · blob `5d8cc814697bb8b751d0f7983e35ed8eba7a7dcc`.

**Quando usar:** Medidas caseiras, formulário, peso e unidades.

**Asserções por caso:** 1. Feijão concha 90 g, arroz esc 90 g, fallback Pão/cs 15. 2. Duas conchas armazenam 180 g e mq 2, exibem 2 conchas; copo de leite 200 ml. 3. Quantidade da medida vazia aponta q.

**Limites:** Pesos são aproximações do catálogo, não aferição real. Não prova nutrição ou custo.

## 3. dieta-passos.test.ts — 2 caso(s)

[Fonte](../../../__tests__/dieta-passos.test.ts) · blob `bd1de119ed17ac5278583d5dd5e6d333240af301`.

**Quando usar:** Wizard de dieta, roteamento de validação.

**Asserções por caso:** 1. Cinco etapas, perguntas terminam em ?, frases ≤90 caracteres. 2. q/add→0, wd→1, kg/kt→2, bud→3.

**Limites:** Não renderiza wizard, não garante foco, acessibilidade ou recuperação de edição.

## 4. energia.test.ts — 8 caso(s)

[Fonte](../../../__tests__/energia.test.ts) · blob `2a64e8efddddec23700d0fd00620828dc24d4ab7`.

**Quando usar:** Alvos, macros, gasto estimado, dieta e refeições no Hoje (I14/I34).

**Asserções por caso:** 1. Fórmula/limites históricos da fixture: 1950 manutenção, 1500/1200 perder, alvo digitado prevalece, corpo incompleto null. 2. Arroz 150 g proteína 3,75, frango >20; soma arredondada. 3. Treino 93/corrida 350/total 443 com 70 kg; sem peso zero. 4. Corrida manual 410 e luta estimada 175, sem peso só manual 410. 5. Média só dias com comida (1500) ou treino (400), dois de cada. 6. Persiste corpo completo, erro cm ausente/kt 300. 7. Refeição Almoço 12:30 aparece, sem hora e jantar registrado não. 8. Dois ovos p13,3/c0,6/g9,5, whey 30 g p24, alvo p112 e energia calculada >1990.

**Limites:** Valores e limites não são recomendação clínica. Não testa gasto real, todos os alimentos, calorias manuais parciais, privacidade/consentimento ou todos os tipos de ausência. IA-045 mantém necessidade de prova específica.

## 5. jejum.test.ts — 4 caso(s)

[Fonte](../../../__tests__/jejum.test.ts) · blob `b199bd6b54b46f53e46dbe22661c87d665ed0115`.

**Quando usar:** Cronômetro, registros, janela e rótulos de jejum.

**Asserções por caso:** 1. 20h→09:20 dá 13h20, termina 12h ou amanhã às 12h; sem início null. 2. Encerrar 16,5 h; só duas de três entradas atingem janela de 16h; meta 5, anel ativo 13h. 3. Configura 18h/3 dias, privado e on null; janela 4h rejeitada. 4. Rótulo Digestão em 2h, em 13,3 próxima Cetose e falta 2,7, 60h sem próxima.

**Limites:** Rótulos por tempo não medem estado metabólico nem validam segurança clínica; não prova persistência, encerramento concorrente ou exclusão. Não inferir benefício médico, manter privacidade.

## 6. humor-pagina.test.ts — 1 caso(s)

[Fonte](../../../__tests__/humor-pagina.test.ts) · blob `1cc0dc612ade7980cf6e083524a3ef46ff702e52`.

**Quando usar:** Agregação de fatores de humor.

**Asserções por caso:** 1. Últimos 30 dias: Trabalho n2/m3, Sono n1/m2, Amigos n1/m5; registro antigo excluído.

**Limites:** Associação não é causalidade, diagnóstico ou prova de sigilo de servidor.

## 7. sono-pagina.test.ts — 2 caso(s)

[Fonte](../../../__tests__/sono-pagina.test.ts) · blob `87589604e32e59dd5d89173cc0c1e2c1920892df`.

**Quando usar:** Histórico semanal, dívida e regularidade.

**Asserções por caso:** 1. Sete dias decrescentes, quatro com noite. 2. Déficit 2,5h, variação de deitar 35 min/23:25, duas noites insuficientes; médias por dia, ausência null.

**Limites:** Não mede qualidade real do sono, não testa sensor, turnos, fusos ou equivalência de hora registrada e sono efetivo.

## 8. parar.test.ts — 5 caso(s)

[Fonte](../../../__tests__/parar.test.ts) · blob `fceee82018e6241a9a030f597b077c281727e106`.

**Quando usar:** Abstinência registrada, recaída, economia, edição de início (I23).

**Asserções por caso:** 1. Sem recaída 40 dias, pct1, economia600. 2. Duas recaídas dão 11 dias/recorde19/economia38×15. 3. Guardado100 reduz livre600→500. 4. Alvo90/custo12,5/desde e privado, zero rejeitado. 5. Novo since preservado, omitido mantém anterior, recaída anterior excluída, 12 dias/recorde/economia180.

**Limites:** Contagem baseada em registros não prova abstinência, recuperação clínica, transferência bancária ou retenção de histórico.

## 9. pausa.test.ts — 2 caso(s)

[Fonte](../../../__tests__/pausa.test.ts) · blob `70c0a5a6ac71719937fe8887b1c903b3f8e4f3d2`.

**Quando usar:** Pausa de pontos/doméstica, set_away.

**Asserções por caso:** 1. Intervalo 22–28/10 ativo dia25, não dia29. 2. Retomar fecha ontem, pausa iniciada hoje some e anterior encerrada preservada.

**Limites:** Não executa RPC, não testa sobreposição, autorização, todas as sequências ou pausa de qualquer hábito.

## 10. remedios.test.ts — 15 caso(s)

[Fonte](../../../__tests__/remedios.test.ts) · blob `8ff7c8babf94614c295f4da2edf8e022b0b6f8fd`.

**Quando usar:** Agenda de medicação, recorrência, dose digitada, Hoje e quota (I12).

**Asserções por caso:** 1. Intervalos 2/3/4 horários cruzam meia-noite. 2. Prazo7 inclui início, contínuo vazio e rótulos. 3. Três tarefas ordenadas, privadas, diária, fim22/11, grupo/dose e aviso0. 4. Horas passadas hoje permanecem hoje; início amanhã gera todas amanhã e contínuo sem fim. 5. Agrupa por g1, restaura formulário; novo horário vazio. 6. Nome, hora inválida, duplicidade normalizada e válido. 7. Hoje mostra três ocorrências, dose ou prazo. 8. Não consome quota rotinas Free da fixture. 9. Dias seg/qui começam hoje, ter/sex terça, opts e formulário, sem dias erro. 10. Intervalo3 fix true, restaura, intervalo1 rejeitado. 11. Dose por horário substitui padrão, detalhe como tomar, volta no form. 12. Próximo horário no maior intervalo, vazio 08:00. 13. Reconhece 3/2/1 horários regulares, irregular e vazio null; valida vazio.

**Regressões IA-051:** prazo semanal sem ocorrência até o fim é recusado e não cria tarefa. Ocorrência no último dia fica válida.

**Limites:** Agenda organizacional não prescreve dose/intervalo. Não testa administração real, interações, alarmes do sistema, estoque, confirmação clínica, gravação em lote ou RLS. Cruzar tarefas, hoje, avisos e planos; regressão e banco se aplicável.

## 11. habitos-pwa.test.ts — 22 caso(s)

[Fonte](../../../__tests__/habitos-pwa.test.ts) · blob `49f3951459c1d9470ce5860b8019238ce6c91343`.

**Quando usar:** Paridade de progresso, desempenho e perfil histórico.

**Asserções por caso:** 1–11 (um por item de prog na fixture, ordem): study b48b5710, water hw, read hr, run hc, gym hg, sleep hs, mood hm, habit hh, count hn, calm hk, habit hp; val/de/falta/pct arredondado ×1000. 12–21 (um por chave perf): study, water, read, run, gym, mood, habit hh, count, calm, habit hp; faixas da fixture, para cada faixa compara barras, alvo, média, melhor/no alvo ou null. 22. Para dois perfis, nível, percentual, título, borda, títulos liberados.

**Limites:** Fixture habitos-pwa.json blob bf086e79b3722244bf5a658a9bb72c74c8be70dc: 11 prog, 10 perf, 2 perfis em um caso. Sono não tem perf na fixture. Paridade histórica não prova correção geral; não atualizar baseline para esconder falha.

## 12. treino.test.ts — 4 caso(s)

[Fonte](../../../__tests__/treino.test.ts) · blob `521c380a524b1e9a859c34c69ebcd6055b9893fd`.

**Quando usar:** Registro por série, carga e evolução.

**Asserções por caso:** 1. Default 3×10 vazio, última sessão preenche 40×10/42,5×8 sem marcar. 2. Uma série hoje marcada de três planejadas. 3. Sem peso retorna zero, filtro feitas exclui outras, repetição vazia aponta índice/campo. 4. Recorde50 ou45 excluindo atual, pontos40/45/50, relógio65s=1:05.

**Limites:** Não prova validação de todas as entradas inválidas, múltiplas sessões no dia, volume ou registro concluído (IA-042/043/044).

## 13. treino-tarefas.test.ts — 5 caso(s)

[Fonte](../../../__tests__/treino-tarefas.test.ts) · blob `55554e4603c8a5dc9ce3b5c1cc08017f3fc64a36`.

**Quando usar:** Integração treino e tarefas geradas, I06.

**Asserções por caso:** 1. Só irmã de Karatê do titular, não Superiores/outro/tarefa sem hábito. 2. Supino fora do dia gera Superiores, @k Karatê. 3. Treino único com registro de exercício conta feito. 4. Recorrente sem opts mantém semanal/data/opts null após ida/volta. 5. Identifica tarefa gerada que virou compartilhada, não avulsa homônima.

**Limites:** Não executa alteração/exclusão de tarefas, fechamento sem gravação (caso4 só colunas), idempotência, autorização ou completude de séries. Vínculo por título/agenda não prova ID estável.

## 14. tarefaHabito.test.ts — 2 caso(s)

[Fonte](../../../__tests__/tarefaHabito.test.ts) · blob `ec107a0ff7ed9d4f774cc40c6e11679a417efd10`.

**Quando usar:** Detalhe do hábito associado à tarefa.

**Asserções por caso:** 1. Treino Superiores encontra exercícios, última carga Supino 3×10/40kg, Remada vazia; tarefa alheia null. 2. Correr mapeia corrida, ciclo matéria Matemática, hábito de outro excluído.

**Limites:** Não comprova gravação, identidade por ID ou conclusão de todos os passos.

## 15. leitura.test.ts — 13 caso(s)

[Fonte](../../../__tests__/leitura.test.ts) · blob `710653f4dfb7db0df219e1a7147e3828cd9f0910`.

**Quando usar:** SINCRONIZAÇÃO: partes de dados, eco e revisões; não leitura de livros.

**Asserções por caso:** 1. Partes catalogadas equivalem às lidas e perfil. 2. shopping_items→compras, completions→conclusoes/perfil, vazio→vazio. 3. Tabela/RPC desconhecida relê tudo. 4. set_tela→perfil, feedback_seen→vazio, notes→notas. 5. Varredura regex de chamarFuncao literal em src: >10 funções, todas em RPC_TABELAS. 6. Tabelas de listas têm partes. 7. UPDATE equivalente normaliza número/data e ignora colunas não guardadas. 8. UPDATE alterado/INSERT/DELETE de existente não eco. 9. DELETE ausente eco. 10. Lista desconhecida nunca eco. 11. Igualdade de 12,5/string, null/undefined e objeto; distingue a/b e 0/null. 12. Revisões tasks alteradas incluem tarefas/perfil/sem contador, não contas/compras. 13. Base ou contador ausente retorna null (tudo).

**Limites:** Varredura regex não detecta chamadas dinâmicas; não testa realtime real, ACK atrasado, conflito, RLS, cache entre contas ou ordenação. Cruzar fila, privacidade e banco. Manter regressão.

## 16. estante.test.ts — 4 caso(s)

[Fonte](../../../__tests__/estante.test.ts) · blob `9a4a84f1c17300ef9ea4181ecb848b1141750cbf`.

**Quando usar:** Leitura de livros: estante, estado e progresso.

**Asserções por caso:** 1. Quero ler entra primeiro com q1/at0 sem substituir atual, mesmo cur inválido. 2. Classifica quero/lendo/lidos; começar tira q e move fim. 3. Terminar marca data e última página, nota5, remoção por ID. 4. Livro a soma90 páginas/3 dias, 20–23/10, 30/dia; um lido 2026, zero 2025; meta12/default0.

**Limites:** Não testa edição/obra/experiência separadas, releitura, exclusão de sessões ou persistência.

## 17. estudo-pagina.test.ts — 2 caso(s)

[Fonte](../../../__tests__/estudo-pagina.test.ts) · blob `7abc1acaa29eefcc59f030c9b7d22cf7810c8643`.

**Quando usar:** Sessões por matéria, questões e prova.

**Asserções por caso:** 1. Duas sessões positivas da matéria em ordem recente, 20 questões/14 acertos/0,7, zero sem taxa, Crase e noite80 min. 2. Prova futura10 dias, hoje0, passada/ausente null.

**Limites:** Não prova qualidade de aprendizado, ausência de sobreposição de sessões, integração com Pomodoro ou armazenamento.

## 18. pomodoro.test.ts — 2 caso(s)

[Fonte](../../../__tests__/pomodoro.test.ts) · blob `b8555b10cb542a7ac1cd5919a07b9a71b8d23073`.

**Quando usar:** Fases e tempo de foco.

**Asserções por caso:** 1. 10 min foco resta15, 27 min pausa resta3 e foco25, 40 min ciclo2/foco35. 2. Pausado em10 mantém foco10 aos90; aos300 encerrado.

**Limites:** Não testa limite exato 240, background, recuperação, persistência, dupla gravação ou alertas (IA-034).

## 19. cronometro.test.ts — 2 caso(s)

[Fonte](../../../__tests__/cronometro.test.ts) · blob `751b913010e3ad61df01d6551abe08849f4ec2cc`.

**Quando usar:** Temporizador de tarefa e duração média.

**Asserções por caso:** 1. 125 s→2:05/2min, alvo10 resta7:55, encerra em9 adicionais, nunca negativo, vazio registra mínimo1. 2. Louça normalizada média15, sem histórico null.

**Limites:** Mocks de avisos/armazenamento; mínimo1 não prova tempo efetivo; sem background/retomada/deduplicação.

## 20. revisao.test.ts — 2 caso(s)

[Fonte](../../../__tests__/revisao.test.ts) · blob `ecd041b350e141cdf2450356f74d50d8dea146bf`.

**Quando usar:** Dinheiro: revisão de gasto ou conta e sino, não revisão de estudos.

**Asserções por caso:** 1. ask registra by/to/at, mensagem espera, note normalizada, seen retorna null. 2. Sino de destinatário responder, autor recebe ok; privado excluído.

**Limites:** Não executa money_review, autorização, privacidade de servidor, notificação ou modificação do gasto.

## 21. anotar-habitos.test.ts — 14 caso(s)

[Fonte](../../../__tests__/anotar-habitos.test.ts) · blob `5a04c0c34adad76f988bea75f91468606ff13572`.

**Quando usar:** Captura de texto para hábitos, escolha, correção e agrupamento (I33).

**Asserções por caso:** 1. Coxinha1/232kcal ou2/464, arroz300g/384. 2. Alimento desconhecido pede kcal, aceita180. 3. Reais ou ausência de dieta não gera registro de comida. 4. Água ml/L/copos, default250, soma750+500 exibida1,3L. 5. Corrida5km/30min/6:00, distância sem tempo min0, parser 90/90/45/32,5. 6. Livro atual:20 páginas ou até150=32; página400 excede264. 7. Sono 7h, intervalo23–7, 7:30, ja true para noite existente. 8. Estudo História40 e geral90. 9. Meditar marca/ja existente, peso80,5, sem número e louça não reconhecidos. 10. Tipo hábito/compras/conta, troca só quando válido, reais gasto, falta kcal. 11. Junta alimentos e água800 por hábito, ignora incompleto na fixture. 12. E meia não separa; 90min/5km/10p. 13. Override quantidade/kcal/tempo/distância/matéria atualiza candidato. 14. Escolha entre dois hábitos e dois livros; um hábito sem escolhas.

**Limites:** Candidato de gravação, não escrita/consentimento/segurança do fluxo. Não prova 16 destinos, confiança geral, dedupe real, identidade, reversão ou proteção de dado sensível. Min0 não é duração medida. Cruzar anotar, módulos de destino, fila e privacidade.

## 22. anotar.test.ts — 12 caso(s)

[Fonte](../../../__tests__/anotar.test.ts) · blob `e1ff087b6e60c5000e144aef0e4f2f762005c987`.

**Quando usar:** Captura universal: classificação, prazos, quantidade e limites (I33).

**Asserções por caso:** 1. Separação preserva vírgula decimal/dias da semana. 2. Classifica compras, contas, compromisso, tarefa pelos exemplos. 3. Amanhã 20h, semanal7, título Faxina do sábado sem data, 2h não horário, dia10 próximo mês. 4. Batata2kg/ovos30 un/arroz tipo1 sem qtd. 5. Lote compra existente, conta150,5 dia30 e tarefa amanhã20h. 6. Gasto vs conta vs compra; gasolina sem carro gasto, com carro abastecer. 7. Farmácia47,8 ontem e Uber30 hoje. 8. Gasolina200 com preço6,2, etanol40L/180=>4,5, sem preço pede informação. 9. Validação de gasto e abastecer, tipo disponível só com carro. 10. Limite de tarefa/gasto exclui índices previstos, compras/conta não; Infinity nenhum. 11. Recorrência excedente vira avulsa nos casos indicados. 12. Prefixo ideia/nota captura texto privado integral ou parte, vazio não cria; sem prefixo tarefa; troca tipo nota disponível.

**Limites:** Não executa escrita, limites de servidor, confirmação, revisão em lote ou undo. Conversão de recorrência excedente é regra existente, não licença para alteração silenciosa. Não incluir dados reais nas fixtures.

## 23. metricas-do-assunto.test.ts — 5 caso(s)

[Fonte](../../../__tests__/metricas-do-assunto.test.ts) · blob `7c0a0f7fb0f14b923b62d81dd8c8d4828ea5027f`.

**Quando usar:** Métricas numéricas, peso, jejum e dieta inicial.

**Asserções por caso:** 1. Número exige start/target, count target. 2. Sem entradas mostra traço; atual80,5/target75/falta5,5; sem alvo pct0/−1,5 desde início. 3. Último valor diário prevalece, série84→80,2, queda3,8/semana0,4, ritmo≈−0,5, previsão14/01; alvo contrário null, sinais formatados. 4. Jejum semana2 média15,8, 30d3 média16,5 maior18 e duas na janela. 5. Dieta privada target28 e plano vazio.

**Limites:** Previsões não são orientação clínica nem garantia; não testa mutação de histórico, privacidade ou todas as unidades.

## 24. passo-tempo.test.ts — 2 caso(s)

[Fonte](../../../__tests__/passo-tempo.test.ts) · blob `499d11e5ac6ca42f251e4d18427104bc22b717e8`.

**Quando usar:** Tempo por subtarefa.

**Asserções por caso:** 1. Marca a aos300s, b aos1500 com duração1200 e texto20min. 2. Sem cronômetro só done, desmarcar retira tempo; 30s sem rótulo.

**Limites:** Não testa concorrência, pausas, edição de ordem, persistência ou efeito da conclusão.

## 25. passo.test.ts — 7 caso(s)

[Fonte](../../../__tests__/passo.test.ts) · blob `be33b17a408d09d9e95124be5b791c48a1c70aea`.

**Quando usar:** Trilha de onboarding e recompensa Estreia.

**Asserções por caso:** 1. Oito IDs em ordem, primeira tarefa ou concluir. 2. Oculta contas/avisos/hábitos não aplicáveis, mantém hábito já marcado. 3. Conclusões e guias completam passos, paraMarcar só novos. 4. Morar sozinho completa convite. 5. Tudo feito eleva etapa2 uma vez. 6. Casa criada conta 1 e total+1. 7. Rota convite abre janela, anotar sem rota direta.

**Limites:** Não executa onboarding, persistência de conta, prêmio no servidor, conclusão por uso efetivo ou navegação real.

## 26. cor-do-habito.test.ts — 4 caso(s)

[Fonte](../../../__tests__/cor-do-habito.test.ts) · blob `d5f5926afdb890551ae2c1ae78fdcd4a1cfc028d`.

**Quando usar:** Cor do cartão, tokens e contraste.

**Asserções por caso:** 1. cfg.cor grafico-2 volta no formulário. 2. Vazio/destructive/hex não permitido retorna automático. 3–4. Claro/escuro indigo: cada cor disponível tem contraste ≥3 com card, mistura suave e background.

**Limites:** Não é certificação WCAG; mede tokens/combinações específicas, não texto, tamanho, renderização ou todos os temas.

## 27. linhaDoTempo.test.ts — 9 caso(s)

[Fonte](../../../__tests__/linhaDoTempo.test.ts) · blob `5999ad6da2c4bff21e36fd26a8eb19bff2b261ca`.

**Quando usar:** Linha do tempo do Hoje, rotina, próximo item e concluídos.

**Asserções por caso:** 1. Ordena 9h/agora/15h. 2. Atrasado e sem hora fora de temHora. 3. Bloco turno antes de item mesma hora, antes de dormir omitido, dormir incluído. 4. Agora no fim após todos, sem horário vazio. 5. Próximo ainda elegível aos20min após início, aos40 passa ao seguinte, depois Dentista. 6. Sem futuro prioriza atrasada, sem hora tem s null, só compromisso não vira próxima ação. 7. Rótulos em20min/4h50/agora/há40. 8. Remove hora duplicada do detalhe. 9. Feitos: medicação com hora prevista e tomada8h10, tarefa sem hora com feito9h, hábito, filha omitida; linha só horário/agora/futuro.

**Limites:** Não renderiza timeline, não testa todas as fronteiras (30 min exatos), persistência, lembrete, autorização ou confirmação de dose. Cruzar hoje, rotina, remedios, tarefas, amanha.

## Síntese

27 suítes, 154 casos expandidos por leitura; nenhuma mudança de produto ou teste executado neste lote. Atenção a nomes enganosos: leitura é sincronização; estante é livro; revisao é revisão financeira; pausa é pausa doméstica; passo é onboarding. habitos-pwa expande 22 casos, cor-do-habito 4. Dependências candidatas: captura → destino + fila + limites/privacidade; treino → tarefas/agenda/Hoje/energia; dieta → compras/energia/Hoje; medicação → tarefas/Hoje/avisos/planos; sincronização → fila/privacidade/RPC/banco; cronômetro → passos/tarefas/rotina; cor → tokens/acessibilidade. Não reduzir regressão por este mapa sem validar os contratos.