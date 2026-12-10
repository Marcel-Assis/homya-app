# Estratégia de produto, UX e crescimento (documento vivo)

> **Estado: proposta, aguardando o Gus.** Nada aqui está aprovado só por estar escrito. O que o Gus ou o Marcel aprovarem vira `DEC-M-nnn`
> em [decisoes.yaml](catalogos/decisoes.yaml) (o porquê) e entra no roadmap; o que ficar para depois continua aqui, com o estado ao lado.
> Escrito em 10/12/2026 pela thread "Revisar a estratégia de produto e crescimento", a partir de dois levantamentos do ChatGPT pedidos pelo Gus,
> tratados como hipóteses. Conferido contra o código da `main` (5df9688) e as decisões até a DEC-M-058.

**Para que serve.** É o filtro de tudo o que se constrói no Homya: antes de começar uma funcionalidade, a pergunta é "qual frente desta página ela
move, e como vamos saber se moveu?". Se não move nenhuma, não entra.

**Como manter.** Uma fonte por informação ([manutencao.md](manutencao.md)): preço e regra do Plus ficam no módulo [plus](modulos/plus.md) e no código
(`src/dados/regras/planos.ts`); decisões em `decisoes.yaml`; oportunidades antigas em [docs/evolution](../evolution/README.md). Aqui fica só o
**rumo**, a **ordem** e os **critérios de sucesso**, com links para o resto. Quando uma iniciativa `EST-nn` for aprovada, ela ganha a DEC e muda de
estado na tabela da [seção 10](#10-matriz-de-priorização). Revisar este documento a cada 30 dias depois das lojas, com os números do painel.

**Parte 2 (10/12/2026):** [estrategia-experiencia.md](estrategia-experiencia.md) avalia a experiência de cada área (telas reais), a IA ideal, a
jornada até a assinatura e traz as EST-34 a EST-50 com protótipos. Esta parte 1 foi revista por ela (teto da IA, EST-17, matriz, roadmap, métricas).

---

## 1. Resumo em dez linhas

1. O Homya já tem quase tudo o que os levantamentos pedem. **O problema agora não é falta de funcionalidade: é não saber o que funciona.**
2. A base é muito pequena (40 cadastros e 4 pessoas ativas na semana em 24/11, [auditoria](../audit/FINAL-REPORT.md)). Teste A/B e RICE com "alcance" não
   dão resultado com esse volume: a validação tem de ser **conversa com pessoas reais + um funil simples medido**.
3. O público inicial recomendado é **o casal que mora junto e divide contas**, que é exatamente quem elogiou o app (aviso de conta paga, quem paga cada conta,
   quanto a casa gastou). Famílias pequenas vêm em seguida; repúblicas e quem mora sozinho ficam atendidos, mas sem esforço de aquisição.
4. A promessa deve vender o resultado ("adeus brigas e planilhas"), não a lista de módulos. O lado pessoal fica, mas não aparece na vitrine.
5. **Risco mais urgente, antes de vender:** o teto geral de custo da IA no código é de US$ 4 por mês para todo mundo (cerca de 800 pedidos).
   Três casas no Plus usando a cota cheia pausam a IA de todos. O teto precisa crescer com a receita.
6. **Segundo risco:** textos que contradizem os planos aprovados (DEC-M-052): a ficha das lojas ainda fala em R$ 19,90, 500 pedidos e 7 dias grátis;
   o app ainda diz "7 dias grátis" e "cancele no site".
7. O funil quase existe (painel do admin: canal, ativação, segunda semana, porta do Plus), mas **não conta o presente de 14 dias**, não sabe quando a casa
   teve o primeiro resultado útil, nem se a proposta da IA foi aplicada, desfeita ou descartada.
8. Monetização: manter preços e cotas; a conta fecha com folga no mensal e fica apertada no anual do Plus Casa se a casa usar a cota inteira (seção 6).
9. Crescimento: o laço que importa é **o convite do segundo morador**. Indicação com prêmio, marketplace de modelos e anúncio pago ficam para depois.
10. Decisões que precisam do Gus estão na [seção 14](#14-decisões-que-precisam-do-gus).

---

## 2. Diagnóstico estratégico

### 2.1 O que o Homya é hoje (conferido no código e nas decisões)

| Frente | Como está | Fonte |
|---|---|---|
| Foco | A casa de quem mora junto: contas, orçamento do mês, tarefas e compras. A IA é o motor que cria por frase. | DEC-M-019, [ADR 0009](decisoes/0009-foco-na-casa.md) |
| Visual | Homya Seda nas telas novas; contraste AA testado no código. | DEC-M-020, [interface.md](padroes/interface.md) |
| Planos | Plus Casa R$ 24,90/mês ou R$ 219,90/ano, 300 pedidos à IA por mês para a casa; Plus Só Eu R$ 14,90 ou R$ 129,90, 100 pedidos; pacote +50 por R$ 4,90; busca na web vale 3 pedidos. | DEC-M-052; `PLAN_MONEY`, `PLAN_IA` em `src/dados/regras/planos.ts`; `PEDIDOS_*` em `supabase/functions/homya-mcp/chat.ts` |
| Grátis | Lista do mercado, agenda e tarefas livres; 3 contas e 3 tarefas que se repetem, 3 hábitos, 30 tarefas por fazer, 60 gastos/mês; **Finanças inteira é do Plus**; IA só no Plus, sem pedidos no Grátis (DEC-M-062; o presente de 14 dias tem 10). | `PLAN_LIMITS`; DEC-M-043, DEC-M-047, v202 |
| Experimentar | Presente de 14 dias de Plus Casa, sem cartão, com 10 pedidos à IA, só no app das lojas, uma vez por pessoa e por casa. O teste de 7 dias da loja saiu. | DEC-M-052, `abrirPresente`, `presenteQueAcabou` |
| Venda dentro do app | Prévia real com os dados da casa no fim de cada aba (`CartaoDoResultado`), a caixa "O que fica de fora no Grátis" (`perdasDoGratis`), o cartão "Seu plano" no perfil e o fim do presente no Hoje. | DEC-M-036, DEC-M-051, DEC-M-052 |
| IA | 82 blocos no `homya-mcp` (ler e mudar quase todo o app), propostas em cartão com Aplicar e Desfazer, campos editáveis na proposta, busca na web, memória de preferências, 600 letras por mensagem, Haiku 5.5. | `supabase/functions/homya-mcp/blocos.ts`, `MAX_LETRAS` |
| Semana com IA | Só no Plus, em lote no domingo, teto próprio de US$ 1/mês. | DEC-M-054 (mudada 07/12) |
| Boas-vindas | Cinco cartões antes de entrar, entrar, nome, tarefas da semana, "o que quer resolver agora", montando a casa, avisos, convite, "como conheceu" e "tudo pronto". | DEC-M-037 |
| Avisos | No máximo 4 por pessoa por dia e 3 lembretes, silêncio das 22h às 7h, concluídas em resumo. | [notificacoes-automacoes.md](notificacoes-automacoes.md) |
| Medição | `usage_events` (abrir, aba, abriu o Plus e por onde, tocou em assinar); origem do cadastro; painel do admin com uso por dia, semana e mês, canal, ativação, segunda semana, porta do Plus, compras das lojas e coortes por casa, com contagens pequenas escondidas. | `src/dados/uso.ts`, `admin_growth`, `admin_retention` |
| Lojas | Play em teste fechado desde 07/12 (conta pessoal: 12 testadores por 14 dias seguidos); Apple e RevenueCat por configurar. | [lancamento-lojas.md](lancamento-lojas.md) |

### 2.2 O que já está forte

- **Integração de verdade**: a compra vira gasto, a conta dividida vira "quem deve para quem", o rodízio põe a tarefa na vez de cada um. É o que um app isolado não faz.
- **Confiança**: funciona sem internet, Desfazer em tudo, IA que só muda depois do Aplicar, dados da casa só da casa, sem anúncios.
- **Venda honesta**: prévia com o dado real, a perda dita sem culpa, "Agora não, sigo no Grátis".
- **Custo baixo**: a IA mais barata (Haiku 5.5 a US$ 0,10 e US$ 0,50 por milhão de tokens de entrada e saída) e um banco só.

### 2.3 Lacunas principais

**Produto e UX**
1. As boas-vindas são longas (cerca de 12 telas) antes do primeiro resultado. A NN/g recomenda evitar cartões de apresentação e ensinar no contexto
   ([Kendrick, 2020](https://www.nngroup.com/articles/mobile-app-onboarding/)). Não sabemos em que tela as pessoas desistem.
2. O que a casa mais elogiou (o aviso quando alguém paga a conta) é do Plus. Quem cria a casa pela web ou depois do presente nunca vê isso funcionando.
   Isso pode ser bom para converter (o presente mostra o valor) ou ruim para ativar (o Grátis não tem o "uau"). Só o funil vai dizer.
3. As sugestões do campo da IA trocam a cada 1,5 s (`TROCA_DA_SUGESTAO_MS`). Respeita o "reduzir movimento" do sistema, mas não tem como pausar,
   o que a WCAG pede para conteúdo que se atualiza sozinho ao lado de outro ([2.2.2](https://www.w3.org/WAI/WCAG22/Understanding/pause-stop-hide.html)).
4. Muitas portas para o Plus ao mesmo tempo (cartão por aba, prévia, perda, Seu plano, fim do presente). Ainda não há dado de qual porta converte.

**Negócio**
5. Teto geral da IA em US$ 4 por mês (`HOMYA_CHAT_TETO_GLOBAL_MICRO`, padrão `4_000_000` em `homya-mcp/index.ts`). Conferir o valor em produção.
6. Textos desalinhados com a DEC-M-052: [lojas/ficha.md](../../lojas/ficha.md) (R$ 19,90, R$ 179,90, 500 pedidos, 7 dias, "5 pedidos por mês" no Grátis),
   `PLAN_TRIAL = 7` e as perguntas do Plus em `planos.ts` ("nos 7 dias grátis", "no site, em Homya Plus"), o botão "Experimentar 7 dias grátis" (DEC-M-041),
   [monetizacao.md](monetizacao.md) (corrigida neste PR) e o resumo do alto de [lancamento-lojas.md](lancamento-lojas.md) (corrigido neste PR).
7. Não há página de venda: homya.app é o próprio app na web. Não há onde mandar quem vem de um vídeo ou de uma busca.

**Medição**
8. O presente de 14 dias não entra no funil do painel (o painel só conta o teste da loja, que saiu).
9. Não se mede: o primeiro resultado útil, o convite enviado e aceito, a tela das boas-vindas em que a pessoa saiu, as propostas da IA aplicadas,
   editadas, desfeitas ou descartadas, nem a abertura de avisos.
10. A função `revenuecat` ainda não foi publicada (vai no dia das lojas): sem ela não há receita, renovação nem cancelamento no painel.

### 2.4 Premissas dos levantamentos que não se confirmam

| Premissa | O que o código e as decisões mostram |
|---|---|
| "O menu desaparece ao rolar" | Só o + e o campo da IA somem; o menu de baixo fica. Eles voltam 0,7 s depois que a rolagem para (DEC-M-033, `rolagem.ts`). |
| "Faltam paywall contextual, prévia, experimentação e preço anual por mês" | Já existem: prévia real por aba, a perda, o presente de 14 dias, "meses grátis no anual" e o preço por pessoa (DEC-M-036, 041, 051, 052). |
| "Falta controle de privacidade da IA" | Há janela de consentimento antes do primeiro pedido e a chave para desligar em Seu perfil (regra 5.1.2 da Apple). |
| "Ditado por voz exige construir" | O teclado do iPhone e do Android já tem o microfone. Basta dizer isso na tela da IA; um reconhecimento próprio é custo sem ganho claro. |
| "Processar local o que é simples barateia a IA" | Um pedido custa cerca de R$ 0,03. O ganho de custo é pequeno; o ganho real seria velocidade, e o + já cria sem IA. |
| "Teste com 5 pessoas por segmento" | Cinco segmentos dariam 25 entrevistas antes de vender. Começar com 5 casais e 3 pessoas de outros perfis é o possível agora. |
| "Validar com RevenueCat" | As medianas servem de régua, não de previsão: o Homya é freemium com presente sem cartão, no Brasil, com base pequena. |
| "Cinco vídeos por semana" | Não cabe na capacidade atual (Gus e Marcel). Ritmo menor e constante vale mais que um pico que para. |

---

## 3. Posicionamento e segmentação

### 3.1 Segmentos comparados

Notas de 1 a 3, por julgamento a partir das conversas já registradas e das fontes; **nenhuma é medida**. Servem para escolher onde começar, não para prever.

| Segmento | Dor que se repete | Disposição a pagar | Fácil de alcançar | Retenção provável | Encaixe no Homya hoje | Comentário |
|---|---|---|---|---|---|---|
| **Casal que mora junto e divide contas** | 3 | 3 | 2 | 3 | 3 | Planilha + WhatsApp + app de banco. É quem testou e elogiou. Dois usuários por assinatura. |
| Família com filhos pequenos | 3 | 2 | 2 | 3 | 2 | Muita carga mental; o Homya tem dependentes, mas a agenda de família é mais fraca que a do FamilyWall. |
| República / dividir apartamento | 2 | 1 | 2 | 1 | 2 | Divide contas, mas o Splitwise grátis resolve o básico; rotatividade alta. |
| Mora sozinho | 1 | 2 | 3 | 2 | 2 | Vira app de finanças pessoais, onde Mobills e Organizze são fortes. O Só Eu atende sem esforço de aquisição. |
| Entusiasta de produtividade | 1 | 2 | 2 | 1 | 1 | Compara com Todoist e Notion; puxa o produto para o lado pessoal, contra o foco da DEC-M-019. |

**Recomendação:** começar pelo casal que mora junto e divide contas, com rotina corrida, que hoje usa planilha, WhatsApp e app do banco.
Famílias pequenas são o segundo passo (mesma promessa, mais pessoas). Os outros perfis continuam bem atendidos, mas sem conteúdo nem anúncio próprio.
Limitação: casal é um público grande e genérico; a mensagem precisa ser específica ("quem paga cada conta, sem briga") para não virar "organize sua vida".

### 3.2 Contra quem o Homya compete de verdade

A alternativa principal é **gratuita**: uma planilha do Google, um grupo de WhatsApp e o app do banco. Os apps especialistas cobram em dólar e fazem uma parte só:

| Alternativa | O que faz bem | Preço de referência | Onde o Homya ganha |
|---|---|---|---|
| Planilha + WhatsApp | Grátis, flexível, todo mundo sabe usar | R$ 0 | Faz a conta sozinho, avisa quando alguém paga, repete todo mês, junta tarefas e compras |
| Splitwise | Dividir e acertar | Pro ~US$ 4,99/mês ou US$ 39,99/ano; Grátis limita lançamentos por dia ([fonte](https://getfinny.app/blog/splitwise-pricing-2026)) | Orçamento do mês e a casa inteira, não só a dívida |
| Cupla | Agenda e listas do casal | US$ 4,99/mês ou US$ 44,99/ano, 14 dias grátis ([fonte](https://toolguide.io/en/tool/cupla/)) | Dinheiro da casa e compras com preço |
| FamilyWall | Agenda e listas da família | US$ 7,99/mês ou US$ 44,99/ano ([fonte](https://www.apppricinglab.com/iap/apple/496889629)) | Finanças da casa, em português, pensado no Brasil |
| Mobills / Organizze | Finanças pessoais completas | Mobills R$ 99,90/ano; Organizze R$ 39 a 79/mês (levantamento de 07/12 da thread do Plus) | A divisão entre moradores, tarefas e compras |
| Tody, AnyList, Todoist | Faxina, lista, tarefas | — | Um lugar só, com a integração entre eles |

Conclusão: a diferença do Homya é **a integração para quem divide a casa**, em português. "Organizador doméstico inteligente" sozinho é genérico;
"o dinheiro e as tarefas da casa, sem planilha e sem cobrar ninguém" é específico.

### 3.3 Mensagem

- Proposta do levantamento: "A casa em ordem. A cabeça mais leve." É boa como **linha de marca** (site, vídeo), mas não diz o que o app faz.
- Já em uso pelo Gus na Play: "Adeus brigas & planilhas". É mais concreta e combina com o público inicial.
- **Recomendação:** nas lojas, o resultado concreto primeiro (o título "Homya: a casa em dia" + "Adeus brigas e planilhas"); no site e nos vídeos, a linha de marca
  embaixo. Testar as duas nas entrevistas (seção 12), perguntando "o que você acha que esse app faz?".
- Vender o resultado, nesta ordem: (1) quem paga cada conta e quem deve para quem, sem cobrar ninguém; (2) o mês da casa sem planilha;
  (3) as tarefas da casa divididas sem uma pessoa ter de lembrar os outros; (4) a lista de compras com o preço da última vez; (5) peça em uma frase.
- Evitar: "IA" como promessa principal (é o meio), número de módulos e qualquer prova social inventada.

---

## 4. Avaliação crítica das propostas

Legenda do veredito: **Aproveitar** (fazer como está) · **Adaptar** (fazer de outro jeito) · **Testar** (só com pesquisa ou dado) ·
**Já existe** (manter e medir) · **Adiar** · **Descartar**. "EST" aponta para a iniciativa na [seção 10](#10-matriz-de-priorização).

### 4.1 Princípios de UX

| Proposta | Situação no Homya | Veredito |
|---|---|---|
| Reconhecimento em vez de memorização, menos carga, menos toques, desfazer | Já são princípios da [visão](visao.md) e das heurísticas de Nielsen exigidas no AGENTS.md | Já existe |
| Divulgação progressiva | Seções com "Mais de Finanças", páginas por bloco (DEC-M-022, 043 F) | Já existe; conferir no teste de UX |
| Interfaces híbridas IA + controles | Cartões da IA com campos editáveis, + manual ao lado do campo da IA (DEC-M-030) | Já existe |
| Personalização sem perder descoberta | `personalizacoes.yaml`: esconder não apaga | Já existe |
| Preservar a Seda | Regra do AGENTS.md | Aproveitar: nenhuma iniciativa aqui pede redesenho |

### 4.2 Navegação e componentes

| Proposta | Situação | Veredito |
|---|---|---|
| Menu, campo da IA e botões somem ao rolar | Só o + e o campo somem; voltam ao parar (DEC-M-033) | Já existe e foi decisão do Gus; manter. Observar no teste se alguém procura o + |
| Velocidade das sugestões animadas | 1,5 s, sem pausa | **Testar** sugestão fixa e contextual (EST-08) |
| Descoberta por títulos, cartões e números | Cada bloco abre a página dele (DEC-M-022) | Testar se as pessoas percebem que o número é tocável (roteiro da seção 12) |
| Filtros que alternam a cada toque | Não achei esse padrão no código; os filtros da Seda são abas sublinhadas | Pedir o print a quem viu; entra no roteiro de teste |
| Menos cartões e redundância | Cada aba mostra só o que é dela; Hoje só hoje e amanhã | Adaptar: medir antes de cortar, e começar pelas portas do Plus (EST-10) |
| Estados vazios, erro, carregamento | Vazios que ensinam, erro embaixo do campo, Desfazer | Já existe; revisar no teste |
| Consistência entre telas | Telas antigas ainda no Suave até migrarem | Já planejado (migração tela a tela com prints) |

### 4.3 Hoje

| Proposta | Situação | Veredito |
|---|---|---|
| Priorizar o que exige atenção | Seu dia primeiro, avisos abaixo (DEC-M-033) | Já existe |
| Diferenciar pessoal e compartilhado | "Só eu" nasce no Pessoal (DEC-M-045); marcação na lista do Hoje é discreta | **Testar** se a pessoa sabe dizer o que é dela e o que é da casa |
| Recolher concluídas | Feitas de hoje riscadas no grupo | Testar; só mudar com queixa real |
| Próxima ação | O Seu dia mostra a ordem | Já existe |
| Agenda e próximos dias | Botão de calendário no alto (DEC-M-056) | Já existe |
| Evitar repetir outras abas | Regra da Seda | Já existe |

### 4.4 Casa

| Proposta | Situação | Veredito |
|---|---|---|
| Antecipar, planejar, distribuir, acompanhar | Rodízio, quem faz, Quem fez o quê, mural | Já existe em parte |
| Divisão por esforço, não só por quantidade | Equilíbrio por contagem (IA-027) | **Testar** antes: perguntar aos casais se "pesos" ajudam ou viram briga (EST-12) |
| Configurar rotinas fácil | Boas-vindas perguntam as tarefas da semana; IA monta a escala | Já existe |
| IA acha o que está sem dono | Não existe | **Aproveitar** como cartão simples "sem dono" (EST-11): é o "antecipar e monitorar" de Daminger ([2019](https://inequality.hks.harvard.edu/publications/cognitive-dimension-household-labor)) |
| Evitar competição | Harmonia e placar saíram de vista (DEC-M-034, 035) | Já existe |
| Um morador não administrar os outros | Rodízio e avisos | Medir: quantas tarefas da casa são criadas por uma pessoa só |

### 4.5 Finanças

| Proposta | Situação | Veredito |
|---|---|---|
| Responder "quanto tenho, quanto falta, quanto posso, para onde foi, quem deve" | O mês numa tela, sobra prevista, quem deve para quem (DEC-M-043 A) | Já existe |
| Realizado × previsto × disponível | Análises só com o que já saiu; previsto no mês | Já existe; testar se as palavras são entendidas |
| Análise em camada secundária | Análises separadas (DEC-M-050) | Já existe |
| Clareza de categorias, bolsos, divisões | Bolsos fixos e do Plus | Testar no roteiro ("onde está o gasto da farmácia?") |
| Menos esforço para registrar | IA por frase, colar extrato, compra que vira gasto | Já existe |
| Abrir Finanças no Grátis | Gus decidiu manter fechado (DEC-M-043, confirmado na DEC-M-053) | **Não reabrir agora.** Definir o critério para rever com dado (decisão D-07) |

### 4.6 Compras

| Proposta | Situação | Veredito |
|---|---|---|
| Planejar × executar no mercado | Para comprar, carrinho fixo, check que pergunta o preço (DEC-M-038, 058) | Já existe |
| Uma mão, alvos grandes, sem internet | Toque de 44 px, fila offline | **Testar** numa ida real ao mercado (EST-14) |
| Categorização, histórico, preço por mercado | Existe (preço desde a última vez, por mercado) | Já existe |
| Integração alimentação → compras → finanças | Dieta vira lista, compra vira gasto | Já existe |
| Evitar duplicados | A IA lê antes de criar; a lista junta o mesmo item? | Conferir no teste; registrar como problema se duplicar |
| Economia com os preços | Variação de preço no Plus | Adaptar: mostrar "você pagou X a menos que da última vez" só com dado real |

### 4.7 Pessoal

| Proposta | Situação | Veredito |
|---|---|---|
| Priorizar o que a pessoa usa, ligar e desligar módulos | Personalização existe; o lado pessoal fica como está (AGENTS.md) | Já existe |
| Não sobrecarregar | Módulos aparecem por uso | Já existe |
| Preservar profundidade | Regra vigente | Aproveitar: nada sai sem o ok |

### 4.8 Boas-vindas (onboarding)

| Proposta | Situação | Veredito |
|---|---|---|
| Menos tempo até o primeiro resultado; contar as etapas | Cerca de 12 telas (DEC-M-037) | **Medir primeiro** (EST-03), depois testar a versão curta (EST-06) |
| Entrada pela necessidade (casa, finanças, compras, rotina) | "O que você quer resolver agora?" já existe | Já existe; testar se as opções batem com o que as pessoas dizem |
| Valor antes de permissões e convite | Avisos explicados antes do pedido do sistema | Adaptar: o convite pode vir depois do primeiro resultado (o Plus Casa e o presente valem para a casa toda) |
| Ensinar no contexto | Guia curto por aba na primeira visita (DEC-M-040) | Já existe |
| Primeiro benefício em 60 s | Não medido | Adaptar a meta: "primeiro resultado útil em até 2 minutos" e medir |

### 4.9 Avisos

| Proposta | Situação | Veredito |
|---|---|---|
| Só o acionável, resumo do resto, controle | Limite diário, silêncio, resumo, escolha do que receber | Já existe |
| Push × aviso interno | Sino interno + push | Adaptar: medir abertura antes de mexer (EST-20) |
| Sequência do presente por push | — | **Descartar** como sequência; no máximo um aviso antes do fim (EST-09) |

### 4.10 Inteligência artificial

| Proposta | Situação | Veredito |
|---|---|---|
| Respostas em cartões editáveis, seletores, propostas | Existe (cartão com Aplicar, Desfazer, campos editáveis) | Já existe |
| Mudar parâmetros sem reescrever | Campos editáveis por cartão | Adaptar: edição em lote (todas as tarefas de uma rotina) só se o teste mostrar a falta (EST-17) |
| Aproveitar os blocos e integrações | 82 blocos | Já existe |
| Determinístico para o simples | Tudo vai ao Haiku | **Adiar** (custo baixo; o + já faz sem IA). Rever se a demora incomodar (EST-18) |
| Menos demora e custo | Haiku, cache, teto | Medir o tempo de resposta antes de otimizar |
| Voz | O teclado do sistema dita | **Adaptar**: dica na tela da IA, sem construir reconhecimento próprio (EST-15) |
| Sugestões contextuais, não invasivas | Sugestões no Hoje e no campo | Testar fixa × girando (EST-08) |
| Recuperar proposta não concluída | Não existe | **Aproveitar** (EST-16), barato |
| Clareza do que muda e do que é usado | Proposta mostra o que muda; consentimento diz o que vai à Anthropic | Já existe |
| Duplicidade e reversibilidade | Desfazer; a IA lê antes de criar | Medir: quantas propostas são desfeitas (EST-03) |
| Contexto, memória, raciocínio | Resumo de 7 dias, memória de preferências, "pensa" (#408) | Já existe; avaliar com as propostas desfeitas |
| Limite de 600 letras | `MAX_LETRAS` | Manter: colar planilha e extrato têm caminho próprio. Rever se aparecer pedido cortado |
| O que a IA ainda não controla | Lista em [assistente.md](modulos/assistente.md) | Manter a lista viva lá |
| Automações proativas | Semana com IA no Plus | Adiar outras até medir se a semana é lida e aplicada |

### 4.11 Posicionamento, monetização, crescimento, lojas e métricas

| Proposta | Veredito | Por quê |
|---|---|---|
| Assistente inteligente de organização doméstica | Adaptar | A IA é o meio; a promessa é o resultado da casa (seção 3.3) |
| Casais como público inicial | Aproveitar | Seção 3.1 |
| Manter preços e melhorar o valor percebido | Aproveitar | Preços aprovados há 4 dias, sem nenhuma venda ainda: mudar agora é mudar sem dado |
| Benefícios em vez de cotas | Já existe | A tela do Plus abre pelo resultado; a cota está na tabela |
| Vantagem da assinatura compartilhada e preço por morador | Já existe | Preço por pessoa na tela do Plus |
| Anual com equivalente mensal | Já existe | `mesesGratisNoAnual` |
| Reabrir Finanças no Grátis | Não agora (D-07) | Decisão recente do Gus; definir o critério de revisão |
| Experimentação premium limitada | Já existe | Presente de 14 dias |
| Paywall contextual, dado real, sem manipulação | Já existe | DEC-M-036, 041, 051; medir as portas antes de criar outras |
| Só Eu × Casa com diferença suficiente | Aproveitar | A diferença (casa toda × só você; 300 × 100) é clara; o Só Eu fica fora da venda até o servidor separar (`SO_EU_A_VENDA`) |
| Sustentabilidade das cotas | **Adaptar com urgência** | O teto geral é o gargalo, não a cota por casa (seção 6.3) |
| Jornada do presente de 14 dias | Adaptar | Sem sequência de pushes; pontos de contato dentro do app (EST-09) |
| Convite melhor entre moradores | **Aproveitar, prioridade alta** | É o laço de crescimento e a regra do Plus Casa (EST-07; F-026) |
| Links para importar rotinas, listas, cardápios | Adiar | Validar convite e retenção primeiro |
| Indicação com prêmio | Adiar | Base pequena e risco de abuso; o convite do morador já é indicação |
| Marketplace | Descartar por ora | Sem demanda comprovada |
| Páginas por necessidade | Adaptar | Uma página de venda primeiro (EST-22); depois uma por pilar |
| Ferramentas grátis (6 ideias) | Adaptar | Uma só, a calculadora de divisão de contas pela renda (EST-23), estática, sem guardar dados |
| Instagram, TikTok, Shorts, WhatsApp, microinfluenciadores | Adaptar | 2 ou 3 vídeos por semana em 2 pilares; microinfluenciador só depois de a conversão ser medida |
| Tráfego pago só depois de validar | Aproveitar | Seção 6.5 dá o limite de custo por instalação |
| Nome, subtítulo, palavras-chave, ordem dos prints | Adaptar | A ficha já segue essa linha; corrigir preços e conferir a busca (EST-21) |
| Pesquisar volume de palavras antes de escolher | Aproveitar | Sem ferramenta paga: usar a busca das lojas e o Google Trends; anotar o resultado aqui |
| Métricas de UX e negócio do levantamento | Adaptar | Começar pelas que dá para medir com o que já existe (seção 13) |
| "Necessidades resolvidas por casa por semana" como métrica central | **Aproveitar** | Dá para medir com as tabelas que o painel já lê (seção 13) |
| Plano de 90 dias | Adaptar | Começa quando as lojas abrirem, não hoje (seção 11) |

### 4.12 Prints do ChatGPT e ideias do Gus (10/12)

O Gus mandou 16 prints de telas sugeridas pelo ChatGPT e três ideias próprias. Avaliação:

| Proposta | Veredito | Por quê |
|---|---|---|
| Hoje como centro de decisão (progresso do dia, "Precisa da sua atenção", feitas recolhidas) | Já existe | Seu dia vem primeiro (DEC-M-033) e as feitas já ficam riscadas e recolhidas |
| "Ver agenda" no Hoje | Já existe | O botão do calendário (DEC-M-056) |
| Casa com estado "Em dia", contas pendentes, próximas responsabilidades | Já existe em parte | A Casa já mostra "% feito"; o cartão "sem dono" é o EST-11 |
| Divisão da semana por esforço (55/45 %) | Testar | É o EST-12; sem competição (DEC-M-034/035) |
| Finanças: disponível depois das contas, entradas, já pago, a pagar | Já existe | "O mês numa tela" (DEC-M-043) |
| Acerto "ver como foi calculado" | **Testar** (novo) | Mostra de onde vem o "R$85 a receber"; ajuda a confiança sem custo de IA |
| Compras: modo "Iniciar compra" com total estimado × total real | **Testar** (novo) | Complementa o carrinho (DEC-M-038/058); medir uso antes de crescer |
| Pessoal com hábitos de hoje e "Explorar ferramentas" | Adaptar | O Pessoal fica como está sem ok do Gus; só a ordem pode mudar |
| Proposta da IA com tempo estimado por tarefa | **Testar** (novo) | Alimenta a divisão por esforço (EST-12) |
| Microfone no campo da IA | Adaptar | Botão que abre o ditado do sistema (EST-15), sem transcrição paga |
| Níveis de processamento (regra local antes da IA) | Adiar | É o EST-18 |
| Cartão "A IA pode resolver" no Hoje (Gus não gostou) | Adaptar | Sai o cartão; a sugestão mais urgente vira a frase fixa do campo da IA (EST-08) |
| Dívida que vai completando a cada pagamento (Gus) | Já existe | "Quitar dívida" em Guardar e quitar, ligada a uma conta ou com "Paguei"; falta aparecer (EST-27) e a IA criar (EST-28) |

Casos do cartão de sugestão da IA (EST-31), todos com dados que o app já tem: **Hoje** conta vencendo, tarefas atrasadas, a mesma tarefa que sempre atrasa, dia lotado; **Casa** tarefas sem dono, divisão desigual pelo tempo, tarefa que ninguém faz há semanas, morador novo sem tarefa, casa sem rotina de limpeza; **Finanças** conta acima da média, gasto que se repete e não é conta, limite perto de estourar, sobra negativa, dívida que dá para adiantar, acerto parado; **Compras** item de toda semana, preço que subiu, mercado mais barato, lista vazia perto do dia de costume; **Pessoal** treino abaixo do plano, sequência em risco, sono curto, objetivo de guardar atrasado. Cada toque é medido para saber quais convertem.

Acerto de contas (Gus 10/12: "muito confuso"): proposta de regra única da casa (meio a meio, pela renda ou cada um as suas), só "Quem pagou?" por conta, acerto do mês em três linhas e "Acertamos" fechando o mês. Aguarda o Gus.


---

## 5. Jornadas que a estratégia precisa que funcionem

As 15 jornadas da auditoria continuam em [jornadas.md](jornadas.md). Estas cinco são as que **decidem a venda**; cada uma vira um roteiro de teste (seção 12).

| # | Jornada | Começa | Termina bem quando | Mede-se por |
|---|---|---|---|---|
| E1 | Primeira hora | Instalou | A casa tem uma conta que se repete com quem paga, ou um rodízio com dois nomes | Evento "primeiro resultado útil" (EST-03) |
| E2 | O segundo morador | O primeiro mandou o convite | O segundo entrou e marcou algo em até 7 dias | Convite enviado, aceito, segundo ativo |
| E3 | O primeiro mês | Dia 1 do mês | A casa vê "o mês fechou" com a sobra e quem deve | Casa com o mês fechado visto |
| E4 | O fim do presente | Dia 12 do presente | A casa decide, sabendo o que perde | Assinou, ficou no Grátis, voltou na semana seguinte |
| E5 | Pedir à IA | Tocou no campo | Aplicou a proposta e não desfez | Aplicada, editada, desfeita, descartada |

---

## 6. Monetização

### 6.1 O que está vigente

Planos, cotas e regras: [modulos/plus.md](modulos/plus.md) e DEC-M-052. Este documento não repete os números além do que a conta abaixo precisa.

### 6.2 A conta por assinatura (ordem de grandeza, não previsão)

Premissas, todas explícitas:
- Loja: 15% (Apple com o Small Business Program; Google cobra 15% nas assinaturas fora dos EUA, EEE, Reino Unido, Japão e Austrália, até US$ 1 milhão por ano: [Google](https://support.google.com/googleplay/android-developer/answer/112622)).
- Imposto: **6% da receita, só como exemplo**. O número real depende de como o Homya recebe (CPF, MEI, empresa) e precisa de um contador.
- IA: R$ 0,03 por pedido no uso comum e R$ 0,05 no pior caso realista (estimativa da thread do Plus, a partir de `custoMicro` em `chat.ts` com os preços
  do Haiku 5.5 e US$ 10 por mil buscas). "Uso típico" = a casa usa 25% da cota; "cota cheia" = usa tudo no pior caso.

| Plano | Preço por mês | Depois da loja e do imposto | IA no uso típico | Sobra no uso típico | IA com a cota cheia | Sobra com a cota cheia |
|---|---|---|---|---|---|---|
| Casa mensal | R$ 24,90 | R$ 19,90 | R$ 2,25 | **R$ 17,65** | R$ 15,00 | R$ 4,90 |
| Casa anual | R$ 18,33 | R$ 14,64 | R$ 2,25 | **R$ 12,39** | R$ 15,00 | **−R$ 0,36** |
| Só Eu mensal | R$ 14,90 | R$ 11,91 | R$ 0,75 | **R$ 11,16** | R$ 5,00 | R$ 6,91 |
| Só Eu anual | R$ 10,83 | R$ 8,65 | R$ 0,75 | **R$ 7,90** | R$ 5,00 | R$ 3,65 |
| Pacote +50 | R$ 4,90 (uma vez) | R$ 3,92 | — | — | R$ 2,50 | R$ 1,42 |
| Presente 14 dias | R$ 0 | R$ 0 | até R$ 0,50 por casa | −R$ 0,50 | — | — |

Leitura: os preços se pagam com folga no uso esperado. O único ponto apertado é o **Plus Casa anual com a cota usada inteira no pior caso**.
Não é motivo para mudar o preço agora: é motivo para medir o uso real por casa (o painel do Plus já mostra os pedidos) e rever a cota se a média passar de 50%.
Custos fixos (Apple US$ 99/ano, Supabase, Cloudflare, domínio) ainda são pequenos; conferir o plano do Supabase antes de crescer.

### 6.3 O teto geral da IA (risco número 1)

O `homya-mcp` pausa a IA **de todo mundo** quando o gasto do mês passa de `HOMYA_CHAT_TETO_GLOBAL_MICRO` (padrão US$ 4, decidido quando havia US$ 5 de
crédito, DEC-M-031). A cerca de US$ 0,005 por pedido, são uns 800 pedidos por mês para a base inteira. Uma casa no Plus pode usar 300.
Com o Plus à venda, o teto fixo faz o pagante perder o que pagou por causa de outros.

**Proposta (EST-02, revista em 10/12 pela parte 2):** **dois cofres.** A cota de quem paga nunca é bloqueada pelo teto geral: o limite de uma casa
paga é a própria cota (300 ou 100 pedidos), e o custo dela já está na fatia de IA do preço (seção 6.6). O teto geral passa a valer **só para o Grátis
e o presente**, com um valor fixo por mês pago pela fatia de marketing (cada pedido grátis é custo de aquisição). A primeira versão ("parte da receita
do mês anterior") falhava no primeiro mês (receita zero ou atrasada pela loja) e no mês em que muita gente assina. Não muda preço nem cota.
Precisa da decisão do Gus (D-02 / D-16).

### 6.4 Grátis, presente e Finanças

- Referência externa: no relatório da RevenueCat de 2026, o paywall duro converte cerca de 10,7% em 35 dias e o freemium 2,1%; testes de 17 a 32 dias
  convertem 42,5% contra 25,5% dos de até 4 dias; depois de um ano, a retenção dos dois modelos fica parecida
  ([RevenueCat](https://www.revenuecat.com/blog/growth/subscription-app-trends-benchmarks-2026)). São medianas de apps no mundo todo, com cartão na maioria
  dos testes: **correlação, não causa**, e não valem para o Homya sem medir.
- O desenho atual já é um meio-termo bom: freemium para entrar sem barreira, presente de 14 dias com tudo (o "teste reverso") e o Grátis com prévia real.
- O ponto a acompanhar é a DEC-M-043: quem não ativou o Finanças durante o presente nunca viu o valor dele. **Critério proposto para rever (D-07):**
  depois de 60 dias de lojas, se menos de 1 em cada 10 casas que ativaram no presente virar pagante, e se as entrevistas mostrarem "não deu tempo de ver o mês",
  testar uma parte pequena das contas no Grátis (por exemplo, 3 contas da casa com aviso de pagamento). Até lá, nada muda.

### 6.5 Quanto se pode pagar para trazer alguém

Por 1.000 instalações, com 70% Casa e 30% Só Eu, 75% mensal (perto dos 77% que a RevenueCat vê em produtividade) e o uso típico de IA, a sobra média por assinante
fica perto de **R$ 14,50 por mês**.

| Cenário | Instalação → assinante | Assinantes | Sobra por mês | Se 12% saem por mês: valor de um assinante | Custo máximo por assinante (1/3 do valor) | Custo máximo por instalação |
|---|---|---|---|---|---|---|
| Baixo | 1% | 10 | R$ 145 | R$ 121 | R$ 40 | R$ 0,40 |
| Base | 2% | 20 | R$ 290 | R$ 121 | R$ 40 | R$ 0,80 |
| Alto | 4% | 40 | R$ 580 | R$ 121 | R$ 40 | R$ 1,60 |

A saída mensal de 12% é hipótese: a RevenueCat mostra que apps com IA perdem assinantes mais rápido. A regra prática que sai daqui:
**anúncio pago só depois de medir a conversão, e só se a instalação custar menos que o "custo máximo por instalação" do cenário medido**, com retorno em até 3 meses.

### 6.6 Divisão da receita de cada assinatura (proposta do Gus, 10/12/2026)

Ideia do Gus: cada real que entra de um assinante já nasce dividido em fatias fixas (lojas, impostos, IA, marketing, servidor e o que fica para
o Gus e o Marcel), e a **cota de IA de cada plano sai da fatia da IA**. Esta é a tabela de referência para saber quanto separar de cada assinante.
Estado: **proposta, aguardando o Gus** (cartão "Adoto as fatias do preço e a cota que sai delas?"). Mudou uma porcentagem? Atualize esta tabela,
a DEC e, se a cota mudar, `PLAN_IA` (`src/dados/regras/planos.ts`) e `PEDIDOS_*` (`supabase/functions/homya-mcp/chat.ts`).

**As fatias (porcentagem do preço que a pessoa paga):**

| Fatia | Só Eu | Casa | Observação |
|---|---|---|---|
| Lojas (Apple e Google) | 15% | 15% | Fixa: a loja desconta antes de pagar |
| Impostos | 6% | 6% | **Exemplo.** A alíquota real depende de como o Homya recebe (CPF, MEI, empresa): confirmar com contador |
| IA | 20% | 24% | Define a cota. O Casa tem mais para a cota dele nunca ficar abaixo de 2× a do Só Eu |
| Marketing | 15% | 15% | Vídeos, página de venda, anúncios quando a conversão for medida |
| Servidor e reserva | 5% | 5% | Supabase, Cloudflare, domínio, contas de desenvolvedor, imprevistos |
| Gus e Marcel (lucro) | 39% | 35% | O que sobra. Também recebe o que a IA não gastar |

**Em reais, por assinante, por mês:**

| Plano | Pago por mês | Lojas | Impostos | IA | Marketing | Servidor | Gus e Marcel |
|---|---|---|---|---|---|---|---|
| Casa mensal | R$ 24,90 | R$ 3,74 | R$ 1,49 | R$ 5,98 | R$ 3,74 | R$ 1,25 | **R$ 8,72** |
| Casa anual (R$ 219,90 ÷ 12) | R$ 18,33 | R$ 2,75 | R$ 1,10 | R$ 4,40 | R$ 2,75 | R$ 0,92 | **R$ 6,41** |
| Só Eu mensal | R$ 14,90 | R$ 2,24 | R$ 0,89 | R$ 2,98 | R$ 2,24 | R$ 0,75 | **R$ 5,81** |
| Só Eu anual (R$ 129,90 ÷ 12) | R$ 10,83 | R$ 1,62 | R$ 0,65 | R$ 2,17 | R$ 1,62 | R$ 0,54 | **R$ 4,22** |

**Como a cota sai da fatia da IA** (pedido médio de R$ 0,03, do custo medido em `chat.ts`): Casa R$ 5,98 ÷ R$ 0,03 ≈ **200 pedidos por mês**;
Só Eu R$ 2,98 ÷ R$ 0,03 ≈ **100 pedidos por mês**. A cota é a mesma no mensal e no anual (a do mensal): quem paga o ano adianta o dinheiro e
cancela menos. Se um assinante anual usar a cota inteira, a diferença (até R$ 1,60 no Casa) sai do que a IA não gastou nos outros e, se faltar, do lucro.

**Pacote +50 pedidos (R$ 4,90, uma vez):** lojas R$ 0,74, impostos R$ 0,29, IA até R$ 2,50 (50 pedidos no pior caso), o resto (R$ 1,37) para o lucro;
marketing e servidor não levam fatia, porque o pacote é a própria IA.

**Duas regras que acompanham as fatias:**
1. **Teto geral da IA = soma das fatias de IA** dos assinantes do mês anterior, mais um piso pequeno para o Grátis e o presente (substitui o teto fixo
   de US$ 4; é a EST-02 e a decisão D-02).
2. **A cota do Casa nunca fica abaixo de 2× a do Só Eu**, para o casal nunca perder IA ao escolher o Casa no lugar de dois Só Eu.

**Revisar** depois de 60 dias de vendas com o uso medido (painel do Plus: pedidos e custo por casa), ou antes se o pedido médio passar de R$ 0,05,
se o imposto real for maior que 6%, ou se o modelo da IA mudar.

---

## 7. Aquisição, ativação, conversão e retenção

| Etapa | O que fazer | O que não fazer agora |
|---|---|---|
| Aquisição | Lojas com a ficha certa (EST-21); uma página de venda (EST-22); 2 ou 3 vídeos por semana em 2 pilares (Dinheiro da casa e Carga mental), formato problema → reconhecimento → o Homya fazendo → resultado → "experimente"; a calculadora de divisão pela renda (EST-23); os 29 testadores e as redes do Gus e do Marcel | Anúncio pago, cinco vídeos por semana, seis ferramentas, influenciador pago |
| Ativação | Primeiro resultado útil em até 2 minutos (EST-06); convite do segundo morador com prévia do que ele vai ver (EST-07); cartão "sem dono" (EST-11) | Tour de cartões, pedido de permissões antes do valor |
| Conversão | Presente de 14 dias com pontos de contato no app (EST-09); medir as portas do Plus e podar as que não convertem (EST-10) | Contagem regressiva, pop-up a cada abertura, desconto relâmpago |
| Retenção | "O mês fechou" (E3); Semana com IA no Plus; avisos de conta paga; medir "necessidades resolvidas por semana" | Pontos e competição de volta, notificação para "voltar ao app" |
| Indicação | O convite do morador é a indicação | Programa com prêmio (adiado) |

Conteúdo: medir **cadastros e assinantes vindos de cada vídeo** pelo link com `utm` que o painel já lê (origem do cadastro), não visualizações.
Nada pessoal, financeiro ou de conversa com a IA vai para ferramenta de marketing.

---

## 8. Melhorias técnicas e funcionais sugeridas

Pequenas e ligadas a uma frente. Cada uma precisa do ok antes de começar; as visuais, de prints antes.

| ID | O quê | Frente | Banco? |
|---|---|---|---|
| EST-01 | Alinhar todos os textos com a DEC-M-052 (ficha das lojas, perguntas do Plus, `PLAN_TRIAL`, botão "7 dias") | Conversão, confiança | não |
| EST-02 | Teto geral da IA proporcional à receita | Sustentabilidade | talvez (a receita vem de `store_events`) |
| EST-03 | Eventos novos, só agregados: primeiro resultado útil, convite enviado e aceito, tela das boas-vindas, proposta da IA (aplicada, editada, desfeita, descartada), aviso aberto; presente no funil do painel | Medição | sim (função do painel) |
| EST-04 | Publicar a função `revenuecat` (já planejado para o dia das lojas) | Medição, receita | não |
| EST-08 | Campo da IA com sugestão fixa e contextual, trocando só ao voltar à tela; pausa ao toque | UX, acessibilidade | não |
| EST-11 | Cartão "sem dono": contas e tarefas da casa sem responsável, com "eu pego" e "revezar" | Ativação, carga mental | não |
| EST-15 | Dica "toque no microfone do teclado para falar" na tela da IA | IA | não |
| EST-16 | Guardar no aparelho a proposta da IA não aplicada e oferecer de volta | IA | não |
| EST-22 | Página de venda estática em homya.app (o que faz, preço, prints, lojas) | Aquisição | não |
| EST-23 | Calculadora de divisão de contas pela renda, estática, sem login e sem guardar nada | Aquisição | não |
| EST-27 | Linha fina com a barrinha da dívida ativa no cartão do topo de Finanças (a mais perto de acabar, "+N" se houver mais) | Retenção, Finanças | não |
| EST-28 | A IA cria "quitar dívida" por frase (hoje `criar_meta` só tem guardar, número e contar) | IA | não |
| EST-29 | "Ver como foi calculado" no acerto do mês | Confiança, Finanças | não |
| EST-30 | Modo "Iniciar compra" no mercado, com total estimado × real | Compras | não |
| EST-31 | Cartão de sugestão da IA no fim de cada tela, montado por regras (sem gastar pedido para aparecer): um por tela, o mais urgente; "Agora não" esconde por 30 dias; Grátis mostra o contador e, sem pedidos, vira convite do Plus com a perda; uns 25 casos (lista na 4.12). Gus gostou 10/12 | IA, conversão | não |
| EST-32 | Proposta da IA com escolhas editáveis no cartão (quando, quem, marca por item, minutos, total). **Aprovada pelo Gus 10/12** para tudo o que for pertinente | IA | não |
| EST-33 | Campo da IA mais leve: + dentro do campo, some ao rolar para baixo, folga no fim das listas, sem frases trocando | UX | não |

---

## 9. Riscos

| Risco | Onde | Cuidado |
|---|---|---|
| IA pausa para todos | Teto fixo de US$ 4 | EST-02 antes de abrir a venda |
| Reclamação ou rejeição por texto errado | Ficha e textos do Plus | EST-01 antes do envio |
| Medir demais | Eventos novos | Só nome do evento e contagens; nada do conteúdo; o painel já esconde contagens pequenas |
| Muitas portas para o Plus cansam | Cartões em toda aba | Podar pela porta que não converte (EST-10) |
| Decidir com número pequeno | Base de dezenas de casas | Olhar tendência e conversa, não porcentagem de 5 pessoas |
| Escopo que cresce | Ideias novas | Toda ideia nova passa pela pergunta do topo deste documento |

---

## 10. Matriz de priorização

**Por que não RICE:** o "alcance" exige uso medido, e hoje há 4 pessoas ativas por semana. Usamos **ICE adaptado**: Impacto (1 a 3), Confiança na
evidência (1 a 3), Facilidade (3 = fácil), e o produto dos três; custo de operação e risco aparecem ao lado e podem vetar. As notas são julgamento,
revisto a cada 30 dias com dado.

| ID | Iniciativa | Frente | Impacto | Confiança | Facilidade | Nota | Custo de operação | Depende de | Quando | Estado |
|---|---|---|---|---|---|---|---|---|---|---|
| EST-01 | Textos alinhados com a DEC-M-052 | Confiança, conversão | 3 | 3 | 3 | 27 | nenhum | — | Agora | proposta |
| EST-02 | Teto da IA pela receita | Sustentabilidade | 3 | 3 | 2 | 18 | reduz risco | EST-04 | Agora | proposta |
| EST-03 | Funil completo e agregado | Medição | 3 | 3 | 2 | 18 | baixo | migração com ok | Agora | proposta |
| EST-04 | Função `revenuecat` no ar | Receita, medição | 3 | 3 | 3 | 27 | nenhum | segredos do Gus | Dia das lojas | planejada |
| EST-05 | Entrevistas com 5 casais + 3 outros perfis | Todas | 3 | 3 | 2 | 18 | tempo | recrutamento | 2 semanas após lojas | proposta |
| EST-07 | Convite do segundo morador com prévia | Ativação, aquisição | 3 | 2 | 2 | 12 | nenhum | prints | Próximo | proposta |
| EST-06 | Boas-vindas curtas até o primeiro resultado | Ativação | 3 | 2 | 2 | 12 | nenhum | EST-03, EST-05, prints | Próximo | proposta |
| EST-09 | Jornada do presente dentro do app | Conversão | 2 | 2 | 3 | 12 | nenhum | EST-03 | Próximo | proposta |
| EST-21 | Ficha e prints pelo resultado | Aquisição | 2 | 2 | 3 | 12 | nenhum | EST-01 | Agora | em andamento (lojas) |
| EST-11 | Cartão "sem dono" na Casa | Ativação, retenção | 2 | 2 | 3 | 12 | nenhum | prints | Próximo | proposta |
| EST-08 | Sugestão fixa no campo da IA | UX, acessibilidade | 1 | 2 | 3 | 6 | nenhum | prints, teste | Próximo | proposta |
| EST-10 | Podar as portas do Plus que não convertem | Conversão, UX | 2 | 1 | 3 | 6 | nenhum | 30 dias de dado | Depois | proposta |
| EST-22 | Página de venda | Aquisição | 2 | 2 | 2 | 8 | nenhum | prints | Próximo | proposta |
| EST-16 | Recuperar proposta da IA | IA | 1 | 2 | 3 | 6 | nenhum | — | Próximo | proposta |
| EST-15 | Dica do ditado | IA | 1 | 2 | 3 | 6 | nenhum | — | Próximo | proposta |
| EST-24 | Vídeos curtos, 2 pilares | Aquisição | 2 | 1 | 2 | 4 | tempo | EST-22 | Depois | proposta |
| EST-23 | Calculadora de divisão | Aquisição | 2 | 1 | 2 | 4 | nenhum | EST-22 | Depois | proposta |
| EST-12 | Divisão por esforço | Casa | 2 | 1 | 1 | 2 | nenhum | EST-05 | Depois | testar |
| EST-14 | Teste numa ida ao mercado | Compras | 1 | 2 | 3 | 6 | tempo | EST-05 | Próximo | proposta |
| EST-20 | Medir abertura dos avisos | Retenção | 1 | 2 | 2 | 4 | nenhum | EST-03 | Depois | proposta |
| EST-17 | Edição em lote na proposta | IA | — | — | — | — | — | — | — | **absorvida pela EST-32** (10/12) |
| EST-18 | Determinístico antes da IA | IA | 1 | 1 | 1 | 1 | reduz pouco | — | Adiado | adiada |
| EST-25 | Indicação com prêmio | Aquisição | 2 | 1 | 1 | 2 | risco de abuso | conversão medida | Adiado | adiada |
| EST-26 | Modelos compartilháveis | Aquisição | 2 | 1 | 1 | 2 | baixo | retenção medida | Adiado | adiada |
| EST-27 | Linha da dívida no topo de Finanças | Retenção | 2 | 3 | 3 | 18 | nenhum | — | Agora | **aprovada** (Gus 10/12), PR #419 |
| EST-28 | IA cria "quitar dívida" | IA | 2 | 3 | 3 | 18 | nenhum | — | Agora | **aprovada** (Gus 10/12), PR #419 |
| EST-29 | "Como foi calculado" no acerto | Confiança | 3 | 3 | 2 | 18 | nenhum | — | Agora | entra na EST-36/37 |
| EST-30 | Modo "No mercado" | Retenção | 2 | 2 | 2 | 8 | nenhum | teste com testadores | Antes de L+60 | proposta |
| EST-31 | Cartão de sugestão da IA no fim das telas | IA, conversão | 3 | 2 | 2 | 12 | nenhum | — | Agora | **aprovada** (Gus 10/12), PR #419 |
| EST-32 | Proposta da IA com escolhas editáveis | IA | 3 | 3 | 2 | 18 | nenhum | — | Agora | **aprovada** (Gus 10/12), PR #419 |
| EST-33 | Campo da IA leve (+ dentro, some ao rolar) | UX | 2 | 2 | 2 | 8 | nenhum | junto com EST-38 | Antes de L | proposta |
| EST-34 | Casa de exemplo antes do cadastro | Aquisição | — | — | — | — | — | — | — | **descartada** (Gus 10/12: "casa de exemplo não quero") |
| EST-35 | "Precisa de você" no Hoje | Retenção | 3 | 3 | 2 | 18 | nenhum | prints | Antes de L | proposta |
| EST-36 | Finanças em três perguntas, números coerentes | Ativação, confiança | 3 | 3 | 2 | 18 | nenhum | prints | Antes de L | proposta |
| EST-37 | Acerto pela regra da casa | Retenção, conversão | 3 | 1 | 1 | 3 | nenhum | migração | Adiado | **adiada** (Gus 10/12: focar em outras coisas; só corrigir números incoerentes) |
| EST-38 | Um campo só, que entende na hora (Anotar + IA) | IA, ativação | 3 | 2 | 1 | 6 | reduz IA | EST-33 | L+30 a L+60 | proposta |
| EST-39 | Kit de peças da IA e conversa vazia com exemplos | IA | 2 | 2 | 2 | 8 | nenhum | — | Antes de L (vazia) | proposta |
| EST-40 | Confirmação do tamanho do risco | IA, segurança | 2 | 3 | 2 | 12 | nenhum | — | Antes de L | proposta |
| EST-41 | IA só no Plus, vendida por sugestões e automações (no lugar de "Grátis com o mês de Finanças") | Conversão | 3 | 2 | 3 | 18 | reduz IA | — | Agora | **aprovada** (Gus 10/12 02:22Z), código na thread do #419 |
| EST-42 | Presente que começa com a casa completa | Conversão | 2 | 2 | 2 | 8 | nenhum | migração | L+60 a L+90 | proposta |
| EST-43 | Convite com prévia da casa | Aquisição | 3 | 2 | 1 | 6 | baixo | função pública | L+30 a L+60 | proposta |
| EST-44 | Seu plano: valor do mês e saída que escuta | Retenção | 2 | 2 | 2 | 8 | nenhum | revenuecat | L a L+30 | proposta |
| EST-45 | Correções objetivas (grupo A da parte 2) | Confiança | 3 | 3 | 3 | 27 | nenhum | — | Agora | proposta |
| EST-46 | Auditoria dos avisos no aparelho | Retenção | 2 | 1 | 2 | 4 | nenhum | testadores | L a L+30 | proposta |
| EST-47 | Resumo do mês no dia 1 | Retenção, conversão | 3 | 2 | 2 | 12 | nenhum | — | L a L+30 | proposta |
| EST-48 | Roteiro de teste com os 29 testadores | Pesquisa | 3 | 3 | 3 | 27 | nenhum | — | Agora | proposta |
| EST-49 | Métrica "necessidade resolvida" | Medição | 3 | 3 | 2 | 18 | nenhum | EST-03 | Agora | proposta |
| EST-50 | Aviso único de volta para quem parou | Retenção | 1 | 1 | 2 | 2 | nenhum | dados | Depois de L+90 | proposta |
| — | Marketplace, voz própria, anúncio pago | — | — | — | — | — | — | — | — | descartada por ora |

---

## 11. Roadmap integrado

Datas relativas ao dia em que as duas lojas aceitarem a venda (o "dia L"). A Play só sai do teste fechado depois de 14 dias seguidos com 12 testadores.

| Fase | Produto e UX | Crescimento | Medição | Sai da fase quando |
|---|---|---|---|---|
| **Agora (até o dia L)** | EST-01, EST-45 (correções), EST-27/28/31/32 (#419); prints e teste de EST-35, 36, 38 com os testadores (EST-48); EST-35, 36, 39 (conversa vazia), 40 se passarem | Os 29 testadores da Play usando desde já; recrutar mais casais | EST-02 (dois cofres), EST-03, EST-49, EST-04 | Ficha certa, teto em dois cofres, funil com o presente, roteiro rodado com 5 casais |
| **L a L+30** | Entrevistas (EST-05); corrigir o que travar as jornadas E1 e E2; EST-44, EST-46, EST-47 | Os 10 primeiros assinantes reais, vindos de gente conhecida | Primeira leitura do funil, sem mudar nada por 2 semanas | Sabemos onde as pessoas param |
| **L+30 a L+60** | EST-06, EST-07, EST-09, EST-11 (com prints); EST-38 (+33), EST-30, EST-43 | Página de venda (EST-22) e 2 ou 3 vídeos por semana | Segunda leitura; conversão do presente | A ativação subiu ou sabemos por que não |
| **L+60 a L+90** | EST-10 (podar portas); EST-41 como decidida (IA, Finanças e análises só no Plus, Gus 10/12) e experimento EST-42 (D-15); peças Comparar, Explicar, Escolher (EST-39) | Calculadora (EST-23); se o custo por instalação couber na seção 6.5, um teste pequeno de anúncio | Custo de IA por casa paga, saída mensal | Decidir o próximo trimestre com dado |

---

## 12. Plano de experimentação e validação

Com a base atual, "experimento" quer dizer **teste com pessoas** e **antes e depois no funil**, sempre com a hipótese escrita antes.

| Hipótese | Como testar | Dá certo se | Custo |
|---|---|---|---|
| H1. O casal entende o Homya em 30 s pela ficha | Mostrar a ficha a 5 casais e perguntar "o que esse app faz e para quem?" | 4 de 5 dizem "contas e tarefas da casa" | 1 tarde |
| H2. As boas-vindas curtas levam mais casas ao primeiro resultado | Funil por tela antes; versão curta depois | Mais casas com primeiro resultado em 24 h, sem cair o convite | Prints + 2 semanas |
| H3. A sugestão fixa e contextual é mais usada que a girando | 5 pessoas usam cada versão; depois, toques no campo por pessoa ativa | Mais toques e mais propostas aplicadas | Prints + 2 semanas |
| H4. O convite com prévia traz mais segundos moradores | Convites aceitos por convite enviado, antes e depois | Sobe a taxa de aceite | Prints + 3 semanas |
| H5. O presente converte porque mostra o mês | Entrevista no fim do presente com quem assinou e quem não | Quem assinou cita contas/mês; quem não, cita tempo ou preço | 5 conversas |
| H6. "Sem dono" diminui a cobrança entre moradores | Entrevista 2 semanas depois | Pelo menos 3 de 5 casais dizem que cobram menos | Prints + 2 semanas |

**Roteiro do teste de UX** (sem ensinar antes, uma pessoa por vez, gravação só com consentimento): cadastrar a luz que se repete, dividida entre dois;
dizer o que tem para hoje; pedir à IA uma rotina de limpeza da semana; convidar o morador; fazer uma compra no mercado; achar quanto foi gasto com mercado;
mudar o dia de uma conta que se repete; desfazer o que a IA fez; dizer o que o Plus dá a mais; achar uma coisa do app que ainda não conhecia.
Em cada tarefa: conseguiu sozinho?, quantos toques?, onde hesitou?, o que disse em voz alta?, e as 10 heurísticas de Nielsen como checklist da equipe.

---

## 13. Critérios de sucesso por frente

Os números são **metas de partida** para revisar depois dos primeiros 30 dias de dado, não promessas. Tudo agregado, sem conteúdo pessoal.

| Frente | Métrica | Já dá para medir? | Meta de partida |
|---|---|---|---|
| Métrica central | Necessidades resolvidas por casa ativa por semana (conta paga marcada, tarefa da casa feita, compra finalizada, proposta da IA aplicada) | Quase: as tabelas que o painel lê já trazem os tipos; falta a proposta (EST-03) | Medir a base no primeiro mês; depois, subir mês a mês |
| Ativação | Casas com o primeiro resultado útil em 24 h | Não (EST-03) | 50% das casas novas |
| Ativação | Casas com 2 ou mais moradores ativos em 7 dias | Sim (`admin_retention`) | 40% das casas novas (eram 10 de 28 casas no total em 24/11) |
| UX | Tarefas do roteiro feitas sem ajuda | Entrevista | 8 de 10, por 4 de 5 pessoas |
| IA | Propostas aplicadas e não desfeitas | Não (EST-03) | 70% das propostas mostradas |
| Conversão | Casas que viram pagantes depois do presente | Não (EST-03, EST-04) | 10% das casas que ativaram no presente |
| Retenção | Casas ativas na segunda semana | Sim (`admin_growth`, `w2`) | 40% |
| Retenção | Assinantes que renovam o primeiro mês | Depois do EST-04 | 80% |
| Negócio | Primeiros assinantes reais | Depois do EST-04 | 10 até L+30 |
| Custo | Custo de IA por casa paga por mês | Sim (painel do Plus, `ai_usage`) | Até R$ 5, e nunca mais que 30% da receita líquida |
| Aquisição | Assinantes por canal (orgânico, vídeo, convite, loja) | Sim (origem do cadastro) | Saber o canal de 80% dos assinantes |

| Qualidade | Propostas da IA desfeitas em 24 h | Não (EST-03) | Abaixo de 10% |
| Qualidade | Pedido repetido com outras palavras logo depois (sinal de que a IA não entendeu) | Não (EST-03) | Abaixo de 15% |
| Qualidade | "Isso resolveu?" depois do acerto e da proposta (sim/não, um toque) | Não | 80% sim |
| Qualidade | Teste de 5 segundos: "quanto falta pagar? quem deve a quem?" | Teste com testadores | 4 de 5 acertam |
| Qualidade | Frases resolvidas sem IA com Desfazer abaixo de 5% (EST-38) | Depois da EST-38 | 60% das frases curtas |

**Atividade não é necessidade resolvida (EST-49).** Abrir, tocar e criar contam como atividade. Contam como necessidade resolvida: conta paga até o
vencimento, acerto do mês fechado, compra finalizada, proposta aplicada e não desfeita em 24 h, tarefa da casa feita no prazo. A métrica central usa só estas.

O que fica fora de propósito: tempo de tela, instalações sozinhas, seguidores e visualizações.

---

## 14. Decisões que precisam do Gus

| ID | Decisão | Recomendação |
|---|---|---|
| D-01 | Adotar este documento como referência de produto e crescimento | Sim, revisto a cada 30 dias |
| D-02 | Teto geral da IA ligado à receita (EST-02) | Piso pequeno para o Grátis e o presente + 30% da receita líquida do mês anterior |
| D-03 | Corrigir todos os textos de preço, cota e teste (EST-01), incluindo a ficha das lojas | Sim, antes do envio às lojas |
| D-04 | Medir o funil com eventos novos e o presente no painel (EST-03), com migração | Sim; SQL para colar, como sempre |
| D-05 | Público inicial: casais que moram juntos e dividem contas | Sim; famílias pequenas em seguida |
| D-06 | Frase: "Adeus brigas e planilhas" nas lojas e "A casa em ordem. A cabeça mais leve." como linha de marca | Testar as duas nas entrevistas antes de fixar |
| D-07 | Critério para rever o Finanças só no Plus (DEC-M-043) | Manter fechado; rever só com o critério da seção 6.4 |
| D-08 | Entrevistas com 5 casais e 3 pessoas de outros perfis | Gus e Marcel recrutam; o roteiro está na seção 12 |
| D-09 | Ordem do "Próximo" (EST-06, 07, 09, 11, 08, 22), cada uma com prints antes | Começar pelo convite (EST-07) e pelas boas-vindas (EST-06) |
| D-10 | Ritmo de conteúdo: 2 ou 3 vídeos por semana em 2 pilares; quem grava | Começar depois da página de venda |
| D-11 | Adiar indicação com prêmio, modelos compartilháveis, voz própria, IA determinística e anúncio pago; descartar marketplace | Sim |
| D-12 a D-17 | Grátis com o mês corrente, acerto pela regra da casa, campo único, presente pela casa completa, teto em dois cofres, casa de exemplo | Ver a [parte 2, seção 10](estrategia-experiencia.md#10-decisões-para-o-gus) |

> Nota (10/12): a D-11 dizia adiar a "IA determinística". A parte 2 revê: o campo único (EST-38) usa o Anotar que já existe, por velocidade, offline e previsibilidade, não só pelo custo.

---

## 15. Consolidação dos dois levantamentos

| Tratamento | Propostas |
|---|---|
| **Aproveitadas** | Casal como público inicial; vender resultado; manter preços; convite entre moradores; métrica de necessidades resolvidas por semana; entrevistas sem ensinar antes; heurísticas de Nielsen nas jornadas; cartão "sem dono" (IA achando responsabilidade sem dono); recuperar proposta da IA; tráfego pago só depois de validar; não confundir instalação, tempo de tela e funcionalidade com sucesso |
| **Adaptadas** | Assistente doméstico → promessa de resultado com a IA como meio; 60 s → 2 minutos e medido; 5 por segmento → 5 casais + 3 outros; 5 vídeos → 2 ou 3; 4 pilares → 2 no começo; 6 ferramentas → 1; páginas por necessidade → uma página de venda primeiro; jornada do presente → dentro do app, sem sequência de pushes; voz → ditado do teclado; sugestões animadas → teste com sugestão fixa; plano de 90 dias → contado a partir das lojas; sustentabilidade das cotas → teto geral pela receita |
| **Já existiam** | Paywall contextual com dado real; experimentação premium; anual com equivalente mensal; preço por pessoa; benefícios antes da cota; cartões da IA editáveis com Desfazer; consentimento da IA; avisos com limite e silêncio; Hoje com só o que importa; Finanças com o mês numa tela; carrinho e preço no mercado; personalização sem apagar; harmonia e placar fora de vista |
| **Adiadas** | Divisão por esforço (até as entrevistas); edição em lote na proposta; processamento determinístico; indicação com prêmio; modelos compartilháveis e importação; microinfluenciadores; automações proativas além da Semana com IA |
| **Descartadas por ora** | Marketplace; reconhecimento de voz próprio; anúncio pago antes de medir a conversão; reabrir o Finanças no Grátis sem critério; sequência de pushes no presente; qualquer pressão artificial (contagem regressiva, desconto relâmpago) |

---

## 16. Fontes

Internas: [decisoes.yaml](catalogos/decisoes.yaml) (DEC-M-019 a DEC-M-058), [modulos/plus.md](modulos/plus.md), [auditoria de 24/11](../audit/FINAL-REPORT.md),
[lancamento-lojas.md](lancamento-lojas.md), [lojas/ficha.md](../../lojas/ficha.md), `src/dados/regras/planos.ts`, `src/dados/uso.ts`, `src/tema/seda.ts`,
`src/components/ui/rolagem.ts`, `supabase/functions/homya-mcp/` (`index.ts`, `chat.ts`, `blocos.ts`), migrações v202 e linha de base (`admin_growth`, `admin_retention`).

Externas (consultadas em 10/12/2026):
- RevenueCat, State of Subscription Apps 2026: [benchmarks](https://www.revenuecat.com/blog/growth/subscription-app-trends-benchmarks-2026) e [produtividade](https://www.revenuecat.com/state-of-subscription-apps-2026-productivity)
- Google Play, taxas de serviço: [support.google.com](https://support.google.com/googleplay/android-developer/answer/112622)
- NN/g: [onboarding em apps (Kendrick, 2020)](https://www.nngroup.com/articles/mobile-app-onboarding/) e [divulgação progressiva](https://www.nngroup.com/articles/progressive-disclosure/)
- W3C, WCAG 2.2, critério 2.2.2: [Pause, Stop, Hide](https://www.w3.org/WAI/WCAG22/Understanding/pause-stop-hide.html)
- Microsoft Research, [Guidelines for Human-AI Interaction (Amershi et al., 2019)](https://www.microsoft.com/en-us/research/publication/guidelines-for-human-ai-interaction/)
- Daminger, A. (2019). The Cognitive Dimension of Household Labor. *American Sociological Review* 84(4): 609–633. [Harvard](https://inequality.hks.harvard.edu/publications/cognitive-dimension-household-labor)
- Concorrentes: [Splitwise](https://getfinny.app/blog/splitwise-pricing-2026), [Cupla](https://toolguide.io/en/tool/cupla/), [FamilyWall](https://www.apppricinglab.com/iap/apple/496889629)

Não usadas como evidência, e por quê: o framework HEART (Google) e as diretrizes da Apple serviram de checklist, sem número; nenhuma média de mercado foi
usada como previsão do Homya.
