# Revisão semântica 06 — Interface, navegação, Casa, Veículos e plataforma

Base `392a23c03fb40f367f549dc2b6a38c88ab499d5a`, 26/11/2026. Ordinais por declaração ou expansão explícita; hashes da fonte. Para investigar uma suíte, `npx jest --ci --runTestsByPath __tests__/<arquivo>`; concluir com `npm run verificar` e gates aplicáveis. Asserções em fixtures não certificam produção, permissões ou segurança.

## 1. ajuda.test.ts — 8 casos

[Fonte](../../../__tests__/ajuda.test.ts) · blob `8e109f4f87b556edae207eb6c5814f6e76ce097f`.

**Quando usar:** Ajuda, FAQ, novidades, avisos e senha.

**Asserções:** 1. Busca por palavras sem ordem/acento e ignora conectivos; múltiplos termos exigidos. 2. Sinônimos apagar/cor/convite/calendário. 3. Caminhos e passos presentes, IDs e perguntas únicas. 4. Avisos iOS gerais e vigentes em ordem recente, exclui audiência individual, futuro, Android e versão web. 5. Versão menor e data de novidade, sem novo quando igual. 6. Resposta ainda não vista conta. 7. Senha curta, só letra ou só número rejeitadas; casa2026 aceita. 8. Identifica moedas e duas perguntas Plus, não pontos.

**Limites:** Não testa autenticação de servidor, envio de avisos, conteúdo factual da FAQ ou qualidade de senha além da regra local.

## 2. analises-real.test.ts — 6 casos

[Fonte](../../../__tests__/analises-real.test.ts) · blob `33c49d1451a44724d6e9c5cac746b37f016ecd18`.

**Quando usar:** Análises de saída efetiva versus previsões, bolsos, contas divididas.

**Asserções:** 1. Outubro real Mercado300/Luz150/Comer fora80=530, sem estimativa, anterior até dia3040, barra atual530. 2. Sobra mantém previsão, saiu 3130. 3. Mês passado igual entre análises e total. 4. Ano e bolso Casa atual530. 5. Outros único agrega 2430 e ordem das fatias. 6. Condomínio parcialmente pago contribui 325, não650.

**Limites:** Não comprova liquidação bancária nem integridade de todas as entradas; cruzar dinheiro, bolsos, histórico, compras, parcelas e pagamentos.

## 3. apertavel.test.tsx — 1 casos

[Fonte](../../../__tests__/apertavel.test.tsx) · blob `55bca9ec75b226941e643069cda0dc7400ead441`.

**Quando usar:** Apertavel, NativeWind, Reanimated, composição de estilo.

**Asserções:** 1. Render simulado preserva borderRadius9999, padding20, alinhamento centro e shadowOpacity0,45 ao combinar classe e style.

**Limites:** Reprodução com mock nativo; não prova gesto, desenho, escala ou hardware real.

## 4. atalhos-casa.test.ts — 5 casos

[Fonte](../../../__tests__/atalhos-casa.test.ts) · blob `4d6d6929608af18b79b5f417b12c36fa1d365464`.

**Quando usar:** Atalhos residenciais e preferências.

**Asserções:** 1. Default tarefas/faxina/moradores. 2. Sem flags retira pontos e mural, notas disponível. 3. Ligar notas e desligar faxina usa a_ e não desliga linha homônima. 4. Ordena atalhos e mantém ordem de linhas, só ativos à vista. 5. Limita ordem a30 chaves.

**Limites:** Ocultar não revoga acesso; limite local não prova persistência nem concorrência de preferências.

## 5. atalhos.test.ts — 5 casos

[Fonte](../../../__tests__/atalhos.test.ts) · blob `7545d20bc7a39f8e5af202830b3dc4baf7606e27`.

**Quando usar:** Atalhos Dinheiro/Pessoal, visões, dependente e ordem.

**Asserções:** 1. Default gastos/análises/plano/extrato/carro, bolsos quando habilitado. 2. Mercado fora de Seu, carro conforme vista/dep, dependente sem novo gasto/conta. 3. Prefixos d_ preservam bloco Hoje separado; renda ligada/plano desligado. 4. Ordens d_/p_ independentes, visíveis conforme configuração. 5. Sem hábitos mostra listas/respirar/notas/tarefas; passados se existentes, respirar não duplica hábito.

**Limites:** Não testa autorização de backend, navegação ou migração de preferências.

## 6. avisos.test.ts — 12 casos

[Fonte](../../../__tests__/avisos.test.ts) · blob `0eec49694bc3f1df11f611f6bcbf06e782816198`.

**Quando usar:** Push, deep link, token, consentimento e pedidos.

**Asserções:** 1. Abas legadas compras/contas/objetivos/placar/tarefas mapeadas. 2. Ausente/desconhecida→Hoje. 3. Casa UUID extraída, inválida null. 4. ExpoPushToken/Exponent aceitos, URL/vazio/null rejeitados. 5. Chave web decodifica 65 bytes, prefixo4. 6. WebPush: iPhone sem instalado pede instalar, com suporte pode, sem suporte não. 7. Desligado sem escolha pede ligar Hoje/perfil. 8. Escolha desligar suprime ambos. 9. Bloqueado→liberar. 10. Instalar só perfil. 11. Ligado/carregando/indisponível sem pedido. 12. Dispensa ontem esconde Hoje, não perfil, após constante+1 volta.

**Limites:** Não prova autorização da casa, entrega, registro real de token, validade criptográfica da chave, agendamento, revogação remota ou limite literal de 14 dias.

## 7. boasvindas.test.ts — 7 casos

[Fonte](../../../__tests__/boasvindas.test.ts) · blob `ec990c720b3e6ae18c5c9c7e9f5f695277fae1bd`.

**Quando usar:** Onboarding, metas, primeiras ações.

**Asserções:** 1. Criar 5 etapas, solo4, convite2. 2. Solo exclui dividir, metas válidas e nome da lista solo. 3. Resumo default game, respostas selecionam amanha/mercado/cinco/tres/game. 4. Solo oculta game por padrão mas override habilita; casal/família e flags respeitadas. 5. Até3 passos por ordem e fallback, exemplos. 6. Filtra incompatíveis e marca compra já existente. 7. Projeto grande só completo com projeto.

**Limites:** Não cria conta/casa nem mede ativação, autorização, persistência ou sucesso do fluxo real.

## 8. bolinhas.test.ts — 3 casos

[Fonte](../../../__tests__/bolinhas.test.ts) · blob `4f95e245c553726838ebba4de184fc8fbb06314b`.

**Quando usar:** Indicadores de novidades nas abas.

**Asserções:** 1. Evento de outro após visita acende Casa, evento próprio não, pagamento antes da visita não. 2. Sino posterior apaga e aba nunca aberta não acende. 3. Hoje só novo dia com tarefa própria.

**Limites:** Não prova entrega/realtime, marcação persistida, privacidade dos eventos ou mudança de fuso.

## 9. busca.test.ts — 7 casos

[Fonte](../../../__tests__/busca.test.ts) · blob `3e4208b25903a1209fe97215b93e94d212717489`.

**Quando usar:** Busca de funções, rotas, separação do Anotar.

**Asserções:** 1. Carro/preço/Pix/tema escuro retornam IDs. 2. Texto multipartes, longo, numérico, gasolina200 e letra isolada não buscam. 3. Filtro de módulos exclui gasolina. 4. Funções dividir/em casa/NFCe/faxina/remédio/respirar/colar e rota faxina. 5. Sete produtos comuns não são funções. 6. Lista pessoal e meu mercado apontam /eu/listas. 7. Filtro sem Plus oculta Plus/recompensas.

**Limites:** Não é busca universal de registros, autorização ou teste de abertura real; cruzar criar-secao e rotas.

## 10. cadastrar-carro.test.ts — 5 casos

[Fonte](../../../__tests__/cadastrar-carro.test.ts) · blob `355a2247bbd85e1b705a9dc0a44d860997312f07`.

**Quando usar:** Wizard veículo, hodômetro, verba e lembretes.

**Asserções:** 1. Cinco etapas e limites. 2. Nome normalizado e vazio erro. 3. 52.340→52340, vazio null, excesso NaN. 4. Verba40L/1200,5 reais, vazio null, inválido/zero NaN. 5. Sugestões marcadas em carro/moto, óleo 6 meses/10000km/7 dias, moto3000, bateria sem km.

**Limites:** Valores de manutenção são defaults do produto, não recomendação do fabricante; sem criação real, permissão ou validade de todos os dados.

## 11. caminho.test.ts — 3 casos

[Fonte](../../../__tests__/caminho.test.ts) · blob `3f5c7117a0c6578dc497a2d58c6aa9f2e630327f`.

**Quando usar:** Histórico de navegação e rolagem.

**Asserções:** 1. Só keys de rotas, undefined vazio. 2. Retorno de detalhe true, entrada, reabertura e troca de aba false. 3. Nome anterior conhecido ou fallback de destino.

**Limites:** Não executa rolagem, router real ou restauração de estado. Complementar voltar-e-versao e web.

## 12. carro.test.ts — 7 casos

[Fonte](../../../__tests__/carro.test.ts) · blob `9133c5a6926f9daa6847deac120939f6af073420`.

**Quando usar:** Veículos, verba, consumo, combustível, vencimento e data.

**Asserções:** 1. Verba40L×6,5=260, gasto semanal120/sobra140; mês300−220=80; sem verba null. 2. Dois tanques cheios e parcial calculam 500/50; trecho com mistura não altera. 3. Sem etanol null, com ambos fallback 70%=4,2 não próprio. 4. Km49000 abaixo de50000 avisa,51000 não,70000 avisa. 5. Óleo vencido10/10, aviso5 dias, sem histórico pede anotação. 6. Datas 10/03 atual, 25/12 anterior, 10/3/25 e 31/02 inválida. 7. Mudança de combustível no fechamento exclui o trecho da média geral e por combustível. O trecho seguinte com registros compatíveis contribui normalmente.

**Limites:** Não prova consumo de todo trecho, preço atual, sensor, conversão de energia, histórico concorrente ou execução de manutenção. Cruzar dinheiro/Hoje e IA-058/059/066.

## 13. cartaoTarefas.test.ts — 3 casos

[Fonte](../../../__tests__/cartaoTarefas.test.ts) · blob `6c162e7e94c09f7a9c09a75b616d0508d66f77bb`.

**Quando usar:** Cartão pessoal de tarefas.

**Asserções:** 1. Abertas próprias até hoje e conclusão própria com task_id: feitas1/total3/atrasada1/próxima Lixo, exclui outro/futura/antiga. 2. Limpeza de frequência e mãe agrupadora não contam atraso. 3. Vazio zeros/null.

**Limites:** Não testa render, autorização, completude histórica nem reatividade.

## 14. casa-pwa.test.ts — 16 casos

[Fonte](../../../__tests__/casa-pwa.test.ts) · blob `b20a928b59233a7d55cb7be81f5407d636451b77`.

**Quando usar:** Paridade histórica do placar, metas e cômodos.

**Asserções:** 1–8. Um caso por semana, em ordem 19/10,12/10,05/10,28/09,21/09,14/09,07/09,31/08 de 2026: total/mtotal/n/pontos por membro/meta/auto/equilíbrio iguais à fixture. 9. Meta fixa300, automática livre/batida/alta e placar conferem. 10–15. Um por cômodo cozinha/sala/banheiro/quartos/serviço/varanda: emDia p/ok/bad só se tarefa aberta, última vez n/late/txt conforme fixture. 16. Cozinha sem tarefa aberta null, com tarefa compara percentual.

**Limites:** Fixture casa-pwa.json blob 8cb20b76e26f7887eb9f0be86354b3f8f0348a3e. Paridade não certifica justiça, privacidade de servidor ou validade universal de pontos.

## 15. comodo.test.ts — 4 casos

[Fonte](../../../__tests__/comodo.test.ts) · blob `4856d2f9d1e8db663f8a5809a8018d613a4e0b0e`.

**Quando usar:** Histórico e contribuição de cômodo.

**Asserções:** 1. Cozinha lista1/2/3 exclui privada, corte outubro deixa1/2 e antes1. 2. Louça eu há1 dia; sem registro null. 3. Divisão ma2/67% e eu1/33%. 4. Varanda nunca cuidada precede banheiro15 dias quando removida.

**Limites:** Corte por data não testa direito comercial, autorização, justiça ou identificação de vínculo após exclusão.

## 16. concluir.test.tsx — 2 casos

[Fonte](../../../__tests__/concluir.test.tsx) · blob `aff92be282aaf28536fab5596211acc58c854e02`.

**Quando usar:** LinhaItem, feedback de conclusão, temporização e desfazer.

**Asserções:** 1. Pressiona, haptic uma vez, checkbox marcado, callback só após avançar450ms. 2. Desmarcar e abreAntes chamam imediatamente sem haptic.

**Limites:** Mocks de animação/hardware; não prova efeito visual de estouro, persistência, prevenção de clique duplo ou duração exata antes de450ms.

## 17. criar-secao.test.ts — 20 casos

[Fonte](../../../__tests__/criar-secao.test.ts) · blob `8f854af2d8e1f9e20722c1604d7ebd69a717b2b6`.

**Quando usar:** Menu Criar, grupos por aba e sugestões.

**Asserções:** 1–5. Uma por hoje/eu/rotina/casa/dinheiro: título e IDs primeiro grupo conforme PRIMEIRO_DA_SECAO, todos IDs sem perda/duplicação e grupos não vazios. 6. Rotina primeiro tarefa, Dinheiro gasto, default contém tarefa/compra/gasto. 7. IDs de cada primeiro grupo existem. 8. Abas reconhecidas e fallback hoje. 9–13. Cada uma das cinco seções tem ≤4 opções. 14–18. Cada seção tem ≤4 sugeridas sem repetir primeiro grupo. 19. Uso treino5/dieta2 prioriza ambos. 20. Default compromisso/hábito/conta/remédio; filtro conta troca por abastecer.

**Limites:** Cinco chaves conferidas na fonte busca.ts; testes não comprovam abertura, autorização, criação real ou aprendizado por uso.

## 18. curadoria-hoje.test.ts — 1 casos

[Fonte](../../../__tests__/curadoria-hoje.test.ts) · blob `62af708c06990453cf87cd1256f423075c2b7a8d`.

**Quando usar:** Onboarding, aviso do dia 2 (não inventário de curadoria).

**Asserções:** 1. Após 31/10 22:15 agenda 01/11 10h e texto com tamanho CINCO; sem lista título Bom dia.

**Limites:** Não executa entrega, opt-in, agendamento persistido ou curadoria documental.

## 19. dicas.test.ts — 10 casos

[Fonte](../../../__tests__/dicas.test.ts) · blob `f8ed685975e3156ae4c587e5ffa234a7b13fac31`.

**Quando usar:** Dicas, guias de onboarding, chaves e início de pontos.

**Asserções:** 1. Dica ausente mostra, vista oculta. 2. Merge conta40/local mantém pvdin e deduplica. 3. Sem perfil carregado não mostra. 4. Veterano/novato e público todos. 5. Chaves minúsculas 1–20 e inválidas rejeitadas. 6. Cinco itens movidos com texto<60. 7. Placar só com conclusão compartilhada. 8. Estima tarefas faltantes pela média/default10 e plural. 9. Resumo localiza módulos e + por último, solo exclui divisão. 10. Chaves de fechamento aceitas, antes de ler não mostra e após vista não volta.

**Limites:** Não executa RPC mark_guide_done, sincronização, navegação ou validação de texto no aparelho.

## 20. erros.test.ts — 5 casos

[Fonte](../../../__tests__/erros.test.ts) · blob `7f99e4dbec81e695ccda50ac4beb71476a2f14e1`.

**Quando usar:** Telemetria Sentry, ambiente e sanitização.

**Asserções:** 1. iOS release liga, Android dev não. 2. Web homya.app liga, localhost/preview não. 3. Teste nunca liga. 4. Mantém ID, remove e-mail/IP e query/headers/cookies. 5. Breadcrumb console descartado, fetch sem query e método preservado.

**Limites:** Não prova ausência de todo dado pessoal em mensagens/stack, consentimento, retenção ou ausência de envio real. ID continua dado pseudônimo; manter regressão e privacidade.

## Síntese

20 suítes, 129 casos por leitura. Alterações em análise real cruzam Dinheiro/Compras/Bolsos; atalhos e telas são preferências, não permissões; avisos e onboarding não comprovam entrega. Nenhuma alteração funcional.
