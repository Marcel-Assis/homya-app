# Revisão semântica 07 — Integrações, ferramentas, conteúdos e plataforma

Base `392a23c03fb40f367f549dc2b6a38c88ab499d5a`, 26/11/2026. Ordinais por fonte ou expansão explícita; TODO não tem asserções. Para investigar, `npx jest --ci --runTestsByPath __tests__/<arquivo>`; concluir com `npm run verificar` e gates aplicáveis. Nenhuma descrição de fixtures comprova produção, conformidade, segurança ou aprovação comercial.

## 1. contexto.test.ts — 29 casos

[Fonte](../../../__tests__/contexto.test.ts) · blob `c6e78e9b589248893c5823645e4e2baac20bdde9`.

**Quando usar:** Ferramentas de contexto/impacto, integridade de catálogos e verificação.

**Asserções:** 1. AST acha hook exportado e linhas4–10. 2. Membros salvar/fechar capturam tabela/insert e RPC. 3. Resolve alias @ e import tipo. 4–9. Busca por seis consultas: compras.finalizar, erro ao finalizar compra→compras.finalizar; financas.pagamento, alteração de pagamento→dinheiro.contas.pagar; registro de água→habitos.saude.agua; custo mensal da dieta→habitos.dieta.custo. 10. Dieta resolve módulo. 11. IDs problema/tabela/rota classificados. 12. Código de finalizar tem linhas e RPC finish_purchase. 13. docs:check sem erros e >100 funcionalidades. 14. Símbolo tirarTocadas com linhas mesmo com arquivo já incluído. 15. Impacto Grupo via barril chega /compras nível2. 16. Cópia temporária com rota nova acusa duas lacunas e não inventa outras. 17. Símbolo/membro inexistente travam. 18. Evolução com relação inexistente/linha impossível/ID fora de registro ou espaço falha; manual válido não. 19. Evidência inexistente, regra sem evidência, verificação de desfazer incoerente e revisão F-999 falham. 20. Gerar documentos --conferir não lança. 21. Amostra determinística de20 textos únicos localiza linha±1. 22. Amostra10 mensagens setErro localiza linha. 23. Símbolo homônimo JanelaItem apresenta alternativa e avisos nos dois comandos. 24. JSX SeloRede retorna ao menos consumidor nível1, texto correspondente. 25. Consulta arquivo:linha compacta, enviar, <2500 chars. 26. Helper legado arquivosMudados falha sem base/diff e retorna arquivos quando válido. 27. Parser tipos falha spawn/interrupção/código não zero e extrai diagnóstico; sucesso reconhecido. 28. Docs/lint exigem status e saída válida; docs erros formatados. 29. Jest sem relatório falha, zero é nenhum, falha resumida sem stack, código não zero não vira verde.

**Limites:** Exercita ferramentas reais com cópia temporária e mocks de resultado, não prova todos os símbolos/dinâmicas, seleção exaustiva, proteção de branch ou CI real. Alterar ferramentas requer regressão, indexação e docs regenerados; testar seletor separadamente.

## 2. exportar.test.ts — 1 casos

[Fonte](../../../__tests__/exportar.test.ts) · blob `358b1a881848fc6f75fbf1ce25820296dc37e34d`.

**Quando usar:** Exportação pessoal e escopo da casa.

**Asserções:** 1. Export contém conta/email/apelido/avatar, casa ativa e2 pessoas, tarefa compartilhada Lixo, exclui privada alheia Remédio e inclui gasto privado próprio Padaria.

**Limites:** Não prova exportação integral, todas as tabelas, permissão de servidor, outras casas, arquivo baixado ou portabilidade legal.

## 3. filmes.test.ts — 8 casos

[Fonte](../../../__tests__/filmes.test.ts) · blob `4ea4fdcb28f4d1aab136703ff75dbd9220877c6b`.

**Quando usar:** Filmes, fila, sessão, avaliação e histórico.

**Asserções:** 1. Notas4/5 média4,5 e quemViu união, outro filme sem nota null. 2. Sessão futura sem resposta, passada em assistiram, fila na ordem, histórico mês, nVistos1/nQuerem5; solo marcada. 3. Próxima sessão hoje20h, fila2, vazio, amanhã21:30. 4. Duplicidade por título normalizado/ano, ano distinto não; sessão passada rejeitada, futura ISO. 5. Marcar visto usa data da sessão e going true, sem sessão hoje/titular. 6. Ano opcional título, 2099 e 1917 preservados quando não reconhecidos. 7. Histórico recente, agrupamento por mês e ano anterior, fila fora. 8. Rótulos série/anime/teatro/novela, filme/outro/ausente vazios.

**Limites:** RSVP não prova presença; nota não é confirmação independente de ter visto. Regras não demonstram TMDB, licenciamento, convite, agenda real, privacidade ou gravação. IA-060/063 exigem testes próprios.

## 4. icone.test.ts — 4 casos

[Fonte](../../../__tests__/icone.test.ts) · blob `7be43d1fdccc5b62746cced5e9134daa2bad4365`.

**Quando usar:** Ícone alternativo, manifesto nativo, Plus e busca.

**Asserções:** 1. Plugin existe, nomes equivalem a catálogo, caminho iOS e fundo Android. 2. Preto default, SuaveIndigo→Índigo claro, removido→Preto. 3. Free Preto/Branco, Plus todos e frase Plus. 4. Busca acha ícone.

**Limites:** Não comprova presença física de todos PNG, troca nativa, direito comercial ou downgrade.

## 5. instalar.test.ts — 5 casos

[Fonte](../../../__tests__/instalar.test.ts) · blob `6ca575f2aaec4cc871943d6f12e95b8fb2cc6e0d`.

**Quando usar:** Instalação PWA, ícone e dispensas.

**Asserções:** 1. UA iPhone, Mac touch5 simula iPad, Mac0 outro, Android. 2. Manifest start_url e id /. 3. iPhone instalado sem marca ícone antigo, novo e Android não. 4. Web móvel pede instalar, desktop/nativo não. 5. Dispensa instalar10d esconde/31d volta, antigo3d esconde/8d volta.

**Limites:** Não testa fronteiras exatas, instalação, service worker, migração de ícone ou persistência real.

## 6. leitorDeCodigos.test.ts — 2 casos

[Fonte](../../../__tests__/leitorDeCodigos.test.ts) · blob `26adf78d6ced8d5b87155deb54a274715c984cc9`.

**Quando usar:** WASM do leitor de QR/código e CSP.

**Asserções:** 1. Binário público não vazio e igual ao zxing-wasm instalado. 2. _headers contém wasm-unsafe-eval em script-src.

**Limites:** Não abre câmera nem lê QR real, não testa CSP efetiva, permissões, vulnerabilidades ou demais diretivas.

## 7. ligacoes.test.tsx — 22 casos

[Fonte](../../../__tests__/ligacoes.test.tsx) · blob `00b738c53a4cffe1abd6ead0dc77d19e9bdeec83`.

**Quando usar:** Integração de cliente via DadosProvider, fila, banco simulado e releitura; priorizar alterações transversais.

**Asserções:** 1. Anotar4 partes→shopping_items/bills/tasks/events, após enviar Leite/Luz150, projeções Lixo/Dentista/Luz e meta20. 2. Compra existente omitida, cria Pão/tarefa, desfazer restaura fila vazia e Leite; não testa duplicidade financeira apesar do título. 3. Almoço35 ontem e gasolina200/6,25 gravados nas tabelas certas, gasto35, carro450. 4. Hoje ordena atraso, Dentista, Internet, louça, exclui tarefa de outro e Agora atraso. 5. Pagar no Hoje remove item e total pago120 após enviar. 6. Carro vencido/tarefa Correr/Meditar, sem duplicar hábito por tarefa, marcar Meditar e manutenção os remove. 7. Finalizar compra40,7/2 preços via RPC finish_purchase, retira marcados, deixa Café, dinheiro40,7/verba459,3/histórico11,8/dieta src hist antes e após enviar, pontos12. 8. Colar lista importa Arroz/Batata, ignora Leite/Café riscado, duas operações, envia e desfaz depois, uma linha retorna null. 9. Concluir compartilhada +15 no prazo, privada não soma, Hoje ambas feitas, placar igual após enviar. 10. Desfazer pré-envio tira pontos e fila. 11. Ocultar game desliga jogo/liga. 12. Nota compartilhada cria tarefa vencimento23/10, só passo aberto, Hoje e meta20. 13. Nota privada mantém private, Hoje e meta0. 14. TODO sem asserções: passo ligado a compra ou conta, janela ainda ausente conforme título. 15. Concluir treino gera entrada0/@p1 e RPC/goal_entries; desfazer limpa e reabre. 16. Estudar Inglês com 25min gera25/s1, concluir corrida sem km não inventa entrada. 17. Exercício40kg/1×10 conclui treino, sem entrada extra, desfazer reabre e limpa. 18. Corrida ontem não fecha tarefa, hoje fecha, estudo30 fecha e não duplica tempo; após enviar permanecem fechadas. 19. Subscrições incluem 11 tabelas listadas (shopping_items, bills, bill_payments, tasks, completions, events, purchases, notes, expenses, goal_entries, fuel_logs). 20. Anotar leite e ideia gera 2 operações em shopping_items/notes, nota privada após enviar aparece no Hoje, desfazer remove nota (não afirma explicitamente compra removida no final).

**Regressões IA-049:** inserir 14h preserva ID e hora das 20h após releitura, e Desfazer remove apenas o novo horário. Editar 08h para 22h conserva o ID da linha editada e não muda a outra.

**Limites:** 21 casos ativos e 1 TODO. RPCs finish_purchase/complete_task são funções simuladas, não PostgreSQL real. Testa efeitos locais/releitura sob cenários escolhidos, não autorização/RLS, concorrência, retry, falhas parciais, entrega realtime, transações de servidor nem todos os destinos do Anotar. Mudança em contratos de integração deve rodar esta suíte e regras de origem/destino, regressão completa e pgTAP aplicável.

## 8. linhas-casa.test.ts — 2 casos

[Fonte](../../../__tests__/linhas-casa.test.ts) · blob `70b521ed46054d674073de38fab5a6c212776897`.

**Quando usar:** Linhas da Casa e preferências.

**Asserções:** 1. Flags jogo/mural/quem incluem notas/pontos/mural/filmes/análises ou só notas/filmes. 2. Ordem preferida filmes/notas precede pontos/mural, liga ausente removida; ordem vazia default.

**Limites:** Não revoga permissões nem testa persistência ou edição simultânea.

## 9. mascaras.test.ts — 12 casos

[Fonte](../../../__tests__/mascaras.test.ts) · blob `d63a6032e2fc29862e0191ba5efe7f1dd7017f1c`.

**Quando usar:** Máscaras de digitação e parsers de valores/tempo.

**Asserções:** 1. Digitar5/52/520→0,05/0,52/5,20. 2. 123456→1.234,56 e parsers1234,56. 3. Apagar retrocede e pode esvaziar. 4. Zeros iniciais não acumulam. 5. Vírgula/ponto permitem decimal livre, 5,2 reconhecido. 6. Limpar volta à máscara. 7. Valor inicial1500 editável livre, 12,5/12,50 com delete diferem conforme modo. 8. 32 min. 9. 32:30→32,5,1:05:00→65. 10. Apagar3230→3:23. 11. Hora7/7:30/19:30, excedente não entra. 12. Data15/15/03/15/03/2027 e retrocesso.

**Limites:** Não valida datas/horas semanticamente nem teclado real, colagem, cursor/seleção ou acessibilidade. Cruzar compras, dinheiro, hábitos e entrada de tempo.

## 10. montar-casa.test.ts — 7 casos

[Fonte](../../../__tests__/montar-casa.test.ts) · blob `861ad559f23f9877a51667d37a041de1c24ce48d`.

**Quando usar:** Wizard residencial, cômodos, sugestões, rodízio e limites.

**Asserções:** 1. Etapas por flags convivência/jogo e limites de navegação. 2. Ideias comuns marcadas, forno não, louça existente omitida. 3. Quarto similar herda cama, escritório não. 4. Novo nome limpo/id8, duplicado/vazio null. 5. Distribui três dias desde sábado6,0,1. 6. Rodízio a/b/a, opts c/r/w, data domingo, Eu faço atribui a, inválidos vazios, chave cozinha:louca. 7. Quota30−25=5, excesso0, ilimitado Infinity.

**Limites:** Não cria tarefas/cômodos de verdade nem garante distribuição justa, consentimento, transação, unicidade ou quota de servidor.

## 11. montar-mes.test.ts — 6 casos

[Fonte](../../../__tests__/montar-mes.test.ts) · blob `07436a50ba9493b2d05153e0ec899961a905d80f`.

**Quando usar:** Wizard financeiro, contas, mês inicial, previsão.

**Asserções:** 1. Aluguel dia5 fixo, Luz variável sem valor válida, Faculdade10. 2. Fixo exige valor numérico, dia32 erro, 2400 válido. 3. Parser4.500/99,90/R$1.234,56/vazio/inválido. 4. Conta Internet119,9 recorrente casa; vencimento passado vai mês seguinte e dezembro vira janeiro; variável null. 5. Renda5000−contas2500−mercado800=1700, renda ausente null; verba semanal200→860 e quinzenal400→800. 6. Cinco etapas, pula valores quando nenhuma conta, limites.

**Limites:** Não grava contas, não confirma pagamentos, não evita duplicidade real nem prova previsão exata; cruzar dinheiro-sobra/planos.

## 12. notas.test.ts — 11 casos

[Fonte](../../../__tests__/notas.test.ts) · blob `625f56bbcff4803f8ac82fcb5cb6a49fbb729cce`.

**Quando usar:** Notas, visibilidade, prazo, checklist, texto e Hoje.

**Asserções:** 1. Primeira linha como título/default, prévia sem marcadores, máscara de senha em duas fixtures, separar/juntar. 2. Pasta primeiro emoji/nome, vazio null. 3. Vence hoje/amanhã/ontem/10d/data ano seguinte e estados atraso/atenção/normal. 4. Grupos vence logo/fixadas/pasta/sem pasta, arquivo separado, contadores. 5. House/mine filtram; busca senha consulta ambas entradas fornecidas. 6. Prazo futuro/atraso/ausente e passos abertos não vazios, texto exporta marcados e branco. 7. Parser datas completas, ano2 dígitos, inválida e amanhã null. 8. Hoje ordena prazo/fixada/própria, total5, limite maior inclui velha, lembrete sobe e vazio. 9. Sem título preserva prefixo newline, texto volta intacto, título de lista inferido, vazio. 10. Texto separa parágrafo/tópico/número e um vão. 11. Vazio sem blocos, começo sem vão, hífen sem espaço parágrafo.

**Limites:** Máscara de prévia não criptografa segredo nem testa compartilhamento. A busca opera em dados fornecidos e não comprova autorização; cruzar r1-privacidade, ligacoes, anotar, pedidos e banco.

## 13. paginaDaNota.test.ts — 5 casos

[Fonte](../../../__tests__/paginaDaNota.test.ts) · blob `ae2242fe374dc9b1203a00e4b44ee7cd64233a7e`.

**Quando usar:** Parser HTML de NFC-e, redirecionamento e falhas (I41), não página de nota pessoal.

**Asserções:** 1–2. Fixtures sp-padrao/mg-portalsped: itens nome/qtd/unidade/total e mercado/data, pago se definido; SP agrupa detergente duplicado em2/5,96. 3. Frame RJ decodifica &amp;, sem frame null, bloqueio não inventa itens. 4. Fetch simulado segue URL relativa RJ HTTP, SP sobe HTTPS, falha cert RJ tenta HTTP, rejeita destino externo/rede/origem externa. 5. Detecta bloqueio RJ/SP, parser com3 itens, frame relativo válido, externo/carregando null.

**Limites:** Fixture __tests__/apoio/notas.ts blob 98c51bd7ee7628ee464c090c93c7fdaf6b7ac97d, duas notas. Sem rede real; não prova segurança de todos redirects/SSRF, autenticação fiscal ou sucesso de consulta. Fallback HTTP registrado como contrato existente, não recomendação de transporte inseguro. Cruzar compras e consentimento.

## 14. paginas-casa.test.ts — 4 casos

[Fonte](../../../__tests__/paginas-casa.test.ts) · blob `79388b77ba56d7aed944586907abe413260661a0`.

**Quando usar:** Análises de filmes e contribuição residencial, rotas.

**Asserções:** 1. Corte julho mantém outubro/setembro, antigos2, vistos5; sem corte inclui abril/dezembro. 2. Seis meses maio–out com0/0/0/0/2/1, gênero Comédia em empate, notas por pessoa e ano4. 3. Semana ma3/30 e eu1/10, títulos frequentes; mês3 cada. 4. Busca rotas filmes/mural/pontos/notas mine e atalho nova nota.

**Limites:** Corte explícito não verifica entitlement; contagem não mede esforço; não testa navegação real, privacidade ou dados históricos completos.

## 15. perfil.test.ts — 5 casos

[Fonte](../../../__tests__/perfil.test.ts) · blob `991ca16e31bb55de1997bc10d7a136d431d979b3`.

**Quando usar:** Perfil, bordas, surpresa, quotas e direito comercial.

**Asserções:** 1. 400pts nível4 Mão amiga/prox600/pct17;9999 nível10. 2. Deduplica uso por parte/dia, 15 por parte, teto90, carry20; pronta ao exceder150 e não após abrir hoje. 3. Bordas4/103 liberadas,5/104 não, escolha válida/fallback4, catálogo e próxima. 4. Flags planos desligados ilimitados; Free goals3/others1/bills3/rotinas3/tasks30/gastos60/events/notes ilimitados; Plus por pessoa, max legado, expiração; usados goals2 inclui pausado, exclui meta, recorrências/tarefas de titular e frases. 5. Liberar tudo dá bordas/títulos só ao admin da fixture,999 não, outro não, default nem todas.

**Limites:** Testes locais, não executam private.gift_points ou RLS de planos. Teto90 não comprova equivalência a quatro áreas reais; quotas históricas não nova política. Cruzar loja, webhook, moedas, pwa, tarefas/medicamentos e IA-073/106.

## 16. previas.test.tsx — 4 casos

[Fonte](../../../__tests__/previas.test.tsx) · blob `f673c0f7bfef51aff03dc2a998bd820bd15b1cc7`.

**Quando usar:** Conteúdo de prévias e guias.

**Asserções:** 1. Chaves válidas/únicas. 2. Eu mostra após leitura e antes de marcar, não após vista. 3. Cada prévia3 páginas, título≤32, texto≤140. 4. Ação começa com verbo permitido.

**Limites:** Não renderiza, não garante legibilidade, conteúdo correto, percurso de ação ou persistência.

## 17. pwa.test.ts — 6 casos

[Fonte](../../../__tests__/pwa.test.ts) · blob `907288af451369b746db7d36f216dd9f78f7722d`.

**Quando usar:** Arquivos públicos, instalação, atualização, políticas e planos web.

**Asserções:** 1. ABAS extraído do sw igual mapeamento app. 2. Manifest id/, standalone e arquivos de ícone existem. 3. HTML liga manifesto/ícone Apple/pt-BR. 4. Strings de abertura/loading/nova-versao/script/15000 e filtro HTML no sw. 5. Privacidade/termos/excluir-conta existem com title. 6. Web planos desligados e Plus, nativo conforme flag/Free/Plus.

**Limites:** Inspeção de arquivos não prova cache, recarga real, conformidade legal, exclusão efetiva ou direito de compra. Executar build/browser e testes de dispositivo.

## 18. telas.test.ts — 2 casos

[Fonte](../../../__tests__/telas.test.ts) · blob `9bbfa8ff62f511bcd26f34926f28973600490afc`.

**Quando usar:** Preferências de tela e compatibilidade do PWA.

**Asserções:** 1. Default ligado, desligar grava off e at, religar remove override. 2. Importa on/off/order/at, adiciona passo off preservando demais.

**Limites:** Ocultar não equivale a concluir ou revogar acesso; não prova sync, migração, persistência ou conflito.

## 19. tokens.test.ts — 93 casos

[Fonte](../../../__tests__/tokens.test.ts) · blob `540c3f2575af2c7ec304128f44d03594c9b485fa`.

**Quando usar:** Sistema de design, paletas, contraste e daltonismo.

**Asserções:** 1. Lista Tailwind igual CORES. 2–13. Cada combinação de claro/escuro × indigo/verde/rosa/azul/violeta/grafite (12 casos): tokens hex válidos, destaque correto, pares texto/destaque/primary ≥4,5:1 e chave ≥3:1. 14–15. Cada modo, brasões liga0–9 ≥3:1 sobre fundo e card em indigo. 16–75. Para cada uma das mesmas 12 combinações, cinco casos consecutivos: texto normal foreground/muted sobre fundos e luzes ≥4,5; nome grande ≥3; borda input ≥3; cores gráfico/pessoa/prêmio/brilho sobre fundos/trilha ≥3; + de gráfico sobre mistura14%/18% ≥3. 76–81. Cada modo × off/rg/by (6 casos): estados sobre fundo/card e texto destructive ≥4,5, três estados distintos; off igual base e outro modo altera success. 82–93. Cada modo × seis paletas: primary/ring/grafico1/pessoa1 iguais destaque, nome/brilhos nas não-indigo, estados/fundo/card/foreground iguais base, degradê igual destaque.

**Limites:** Matrizes verificadas em src/tema/tokens.ts (6 paletas,3 modos CVD). São 93 testes, não oito. Contraste de tokens não é conformidade WCAG integral, não testa leitor de tela, foco, layout, texto efetivo ou distinção perceptual completa.

## 20. uso.test.ts — 6 casos

[Fonte](../../../__tests__/uso.test.ts) · blob `6f30771b623fd8aac58d30e6d4aa0fe872f20b72`.

**Quando usar:** Instrumentação, classificação de uso/erros, origens e Plus.

**Asserções:** 1. Rotas mapeadas ao painel home/bills/shop/placar/eu/mercado. 2. Versão app-1.0.3/app-? e plataforma app-ios/app-android. 3. Agente iPhone/Android. 4. Erro repetido bloqueado e máximo5 no Set. 5. Porta Plus menu/hist/tasks/gastos/contas/rotinas/habitos/listas/charts por frase. 6. Origem UTM source/medium/campaign e loja, sem link null e convite classificado.

**Limites:** Não comprova entrega, consentimento, anonimização, sessão, retenção, funil, atribuição de aquisição ou métricas financeiras. Não expor conteúdo sensível em telemetria.

## 21. widgets.test.ts — 11 casos

[Fonte](../../../__tests__/widgets.test.ts) · blob `95034a0312b8a8395a263ecfae5d2a7e60d62e74`.

**Quando usar:** Widgets Hoje/Hábito/Compras/Dinheiro, tokens, layouts e deep links.

**Asserções:** 1. Hoje foto dia qua21/out, falta3, atraso1, próximo Lixo20h, linhas/rota. 2. Dia livre sem linhas. 3. Nove itens limitam6, mais3. 4. Hábito água pct0,625/texto/rota, treino feito, principal pendente, vazio rota eu. 5. Compras exclui marcado, n7, seis nomes e mais1. 6. Dinheiro oculto padrão, atraso antes de próxima, mostrar formata1240, vence hoje e tudo pago. 7. Tokens claro/escuro e data curta. 8–9. iOS/Android: quatro layouts executam isolados com mocks, fotos cheias/vazias/sem foto, temas e famílias iOS; peças existem e Android na allowlist, exemplo de dinheiro oculto não mostra R$80 nos formatos cobertos. 10. Deep links iOS Dinheiro e Android Compras presentes. 11. Inspeção textual >20 Text iOS com lineLimit/minimumScaleFactor e >10 Android com maxLines.

**Limites:** Execução simulada de layout e texto não prova renderização nativa, lock screen, dados sensíveis em todos os formatos, refresh, atualização em background ou toque efetivo. Widgets são projeção de leitura (I38), não ação de escrita.

## Síntese

21 suítes, 243 casos identificados, incluindo um TODO sem execução. O total de casos é derivado de leitura e expansão de matrizes, não execução nova. Não confundir catálogo de títulos com asserções, nem mocks de banco com banco real. Mudanças em integração exigem ligacoes, suítes das origens/destinos e regressão/pgTAP aplicável. Telemetria/privacidade, seleção de testes, configuração, tokens, navegação e widgets permanecem transversais. Nenhuma alteração funcional.


## 22. uso-sessao.test.tsx — 4 casos

[Fonte](../../../__tests__/uso-sessao.test.tsx) · blob `93e1b5f8b5ea699d275670cae3c02344ce892a45`.

**Quando usar:** Isolamento da telemetria entre contas e ciclos de sessão.

**Asserções:** 1. A troca de conta descarta os eventos antigos e envia a nova abertura com credencial correspondente. 2. Uma resposta de rede atrasada não reinsere eventos do primeiro ciclo quando a conta volta. 3. Origem de navegação atrasada da conta anterior é descartada. 4. O lote não é enviado se a sessão do cliente já divergiu.

**Limites:** Sessões e transporte simulados. Essa suíte não mede entrega ou observabilidade de produção.
