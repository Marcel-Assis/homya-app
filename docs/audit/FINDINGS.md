# Achados da auditoria de lançamento

Auditoria de 24/11/2026, feita sobre a `main` do `homya-app` (commit da branch `claude/project-thread-jxnte6`).
Cada achado tem os 16 campos pedidos. As evidências `Exx-nnn` são prints dentro dos PDFs de `docs/audit/evidencias/`
(o número antes do traço é o PDF: 01 Hoje, 02 Pessoal, 03 Casa, 04 Compras, 05 Dinheiro, 06 Perfil, 07 Estados).

**Como ler o tipo de cada achado**
- **Comprovado**: reproduzido na tela, no banco ou no código com o caminho exato.
- **Hipótese**: o código ou o comportamento sugere o problema, mas falta um teste com pessoas ou num aparelho.
- **Preferência**: opinião de design sem dano medido; fica registrada, nunca como prioridade alta.

**Prioridades**: P0 impede o lançamento · P1 resolver antes de lançar · P2 logo depois (primeiras semanas) · P3 próximo ciclo · P4 ideia para depois.
**Classificações**: MANTER, MELHORAR, REDESENHAR, REMOVER, SIMPLIFICAR, ACRESCENTAR, INTEGRAR, INVESTIGAR.
Quando um achado toca algo que o Gus já decidiu (está no `CLAUDE.md`), isso está dito no campo Riscos. Pela seção 15 do pedido, essas decisões
foram tratadas como hipóteses: onde a evidência pede, a recomendação contraria a decisão e diz por quê. As propostas maiores (escopo, navegação, jogo, monetização) estão em `PROPOSTAS.md`.

## Resumo

| ID | Prioridade | Classe | Tipo | Achado |
|---|---|---|---|---|
| F-001 | P0 | MELHORAR | Comprovado | Abrir um item das Compras sem preço por mercado quebra a tela (em produção desde 02/11) |
| F-002 | P0 | REDESENHAR | Comprovado | "Esqueci a senha" não leva a lugar nenhum: não há tela de nova senha |
| F-003 | P0 | MELHORAR | Comprovado | Ficha das lojas e respostas de privacidade contradizem o app (anúncios e compras no app) |
| F-004 | P1 | MELHORAR | Comprovado | Android com o ID de exemplo do AdMob na configuração |
| F-005 | P1 | MELHORAR | Comprovado | Barra que passa de 100% fica verde (verba estourada parece "tudo certo") |
| F-006 | P1 | REDESENHAR | Comprovado | Números de Dinheiro mudam de uma página para outra sem dizer o filtro |
| F-007 | P1 | MELHORAR | Comprovado | Textos do Plus prometem o que o app não faz (aviso 2 dias antes; cancelar no site) |
| F-008 | P1 | INVESTIGAR | Comprovado | Na web todo mundo é Plus de graça; precisa de decisão para o lançamento |
| F-009 | P1 | MELHORAR | Comprovado | Um responsável rebaixa outro adulto a dependente num toque, sem aviso nem desfazer |
| F-010 | P1 | INVESTIGAR | Hipótese | Letra ampliada do sistema (Dynamic Type) não foi conferida e há alturas fixas |
| F-011 | P1 | INVESTIGAR | Hipótese | Dados sensíveis (ciclo, humor, remédios) sem consentimento próprio (LGPD art. 11) |
| F-012 | P1 | INVESTIGAR | Comprovado | Erros da web não chegam ao Sentry (só um erro de teste lá; o erro F-001 está só no banco) |
| F-013 | P2 | MELHORAR | Comprovado | Dependente vê a aba Dinheiro, mas o banco devolve tudo vazio |
| F-014 | P2 | INVESTIGAR | Hipótese | Dependente não consegue excluir o próprio gasto |
| F-015 | P2 | MELHORAR | Comprovado | Sair é um toque só, sem avisar do que ainda não subiu, e deixa a cópia no aparelho |
| F-016 | P2 | MELHORAR | Comprovado | Ajuda aponta caminhos antigos; Novidades paradas na versão 0.1 de 21/10 |
| F-017 | P2 | MELHORAR | Comprovado | O + cobre o valor à direita em várias páginas e duplica o "Novo gasto" |
| F-018 | P2 | SIMPLIFICAR | Comprovado | Tarefas com três camadas de filtro |
| F-019 | P2 | MELHORAR | Comprovado | "Em dia" mostra 88% na Casa e 96% em Quem fez o quê |
| F-020 | P3 | SIMPLIFICAR | Comprovado | "Sequência" quer dizer duas coisas (dias no app e hábito) |
| F-021 | P2 | MELHORAR | Comprovado | Análises inteiras borradas no Grátis: a pessoa não vê nem o próprio mês |
| F-022 | P2 | INVESTIGAR | Comprovado | Compartilhar preços das notas vem ligado |
| F-023 | P2 | MELHORAR | Comprovado | Avisos de segurança do banco (senha vazada, search_path, tabelas sem regra) |
| F-024 | P2 | INVESTIGAR | Comprovado | Anúncio acima do cartão principal do Hoje |
| F-025 | P2 | INVESTIGAR | Comprovado | Grátis vê "Como ganhar moedas" com progresso (moedas são só do Plus) |
| F-026 | P2 | ACRESCENTAR | Comprovado | Sem convite com recompensa nem medição do funil |
| F-027 | P2 | ACRESCENTAR | Comprovado | Conflito entre moradores: a última gravação vence sem aviso |
| F-028 | P2 | MELHORAR | Comprovado | Página de item que não existe diz "foi excluído" |
| F-029 | P3 | MELHORAR | Comprovado | "Meta" na Dieta, contra o glossário |
| F-030 | P3 | MELHORAR | Comprovado | Rodapé translúcido do Mercado sobre a lista |
| F-031 | P3 | SIMPLIFICAR | Comprovado | Personalizar repete a lista (ordem e chaves) |
| F-032 | P3 | ACRESCENTAR | Comprovado | Página Bolsos não cria bolso |
| F-033 | P3 | MELHORAR | Comprovado | "O Homya mostra primeiro" começa em "A casa toda", contra o "você primeiro" |
| F-034 | P3 | REMOVER | Comprovado | Rotas repetidas no menu de abas (`rotina` e `metas` duas vezes) |
| F-035 | P3 | INVESTIGAR | Hipótese | Prévia "Como funciona" não apareceu no primeiro acesso sem internet |
| F-036 | P3 | MELHORAR | Comprovado | Análises vazias pedem "use a seta" |
| F-037 | P3 | MELHORAR | Comprovado | Sono "0 de 7 noites" ambíguo |
| F-038 | P3 | MELHORAR | Comprovado | Comentário de `anuncios.ts` diz que o SDK não entrou (entrou) |
| F-039 | P3 | ACRESCENTAR | Comprovado | CI de telas não tem dados para corrida, matéria, projeto, nota e filme |
| F-040 | P4 | ACRESCENTAR | Hipótese | Dia livre da sequência no app novo |
| F-041 | P4 | INTEGRAR | Hipótese | Lista de compras a partir da Dieta e da Rotina no Hoje |
| F-042 | P3 | MELHORAR | Comprovado | Margem de 20 px fora da régua de espaço (107 lugares) |
| F-043 | P4 | MELHORAR | Comprovado | Sombra com cor fixa na semana do Hoje |
| F-044 | P4 | MELHORAR | Comprovado | Estrela como caractere nas notas de filmes, não ícone |
| M-001 a M-010 | — | MANTER | Comprovado | O que funciona bem e deve ficar (fim do arquivo) |

---

## P0: impedem o lançamento

### F-001 · P0 · MELHORAR · Comprovado
- **Localização**: Compras › tocar no nome de um item da lista (janela Item).
- **Arquivo**: `src/components/compras/Item.tsx:166`.
- **Situação atual**: a condição abre o grupo "Preço por mercado" quando `lojas.length || dados.idas.length`, e logo lê `lojas[0].suf`.
- **Problema**: se a casa já fez alguma compra (`idas` tem algo) e o item não tem preço em nenhum mercado (`lojas` vazio), `lojas[0]` é `undefined` e a tela quebra com "Cannot read properties of undefined (reading 'suf')".
- **Evidência**: E04-020, E04-021, E04-022 (Pão de forma, Ração do Thor, Tomate: tela "Esta tela não abriu"); E04-019 (Leite, com preço, abre). No banco de produção, `client_errors` tem o mesmo erro em 14/11/2026. A linha veio do PR #162 (02/11).
- **Consequência**: toda casa com histórico de compras quebra ao abrir um item novo da lista, que é o fluxo mais usado de Compras. A pessoa vê a tela de erro e perde o contexto.
- **Fundamento**: Nielsen 9 (erro que explica) e 3 (saída fácil); confiabilidade básica.
- **Referência competitiva**: Bring! e AnyList abrem o item sempre, com o preço como campo opcional (anylist.com/features).
- **Solução**: trocar a condição por `lojas.length ? … : null` para a nota, ou ler `lojas[0]?.suf`; acrescentar teste com item sem preço numa casa com idas.
- **Justificativa**: uma linha corrige; o caso é o comum.
- **Impacto**: alto. **Esforço**: muito baixo. **Confiança**: alta.
- **Riscos**: nenhum.
- **Prioridade**: P0.
- **Critério de aceitação**: abrir qualquer item da lista, com e sem preço por mercado, com e sem histórico, sem tela de erro; teste novo em `__tests__` ou em `testes-web`.

### F-002 · P0 · REDESENHAR · Comprovado
- **Localização**: Entrar › Esqueci a senha.
- **Arquivo**: `src/dados/entrar.ts:46` (`resetPasswordForEmail(email, { redirectTo: 'https://homya.app/' })`), `src/dados/sessao.tsx:58` (sem tratar `PASSWORD_RECOVERY`), `public/.well-known/apple-app-site-association` (só casa `/?convite=`).
- **Situação atual**: o e-mail leva para a página inicial da web; o app abre a sessão de recuperação como uma entrada comum e não pede a senha nova. No celular, o link não abre o app.
- **Problema**: a pessoa que esqueceu a senha não consegue definir uma nova pelo caminho que o app oferece. Ela entra uma vez pelo link e, na próxima, continua sem senha.
- **Evidência**: código citado; não há tela de "nova senha" em `src/app` (inventário R001–R067). O envio real do e-mail não foi testado (BLOQUEADO: e-mail e captcha de produção).
- **Consequência**: quem esquece a senha fica preso; vira chamado de suporte ou abandono. No lançamento, com gente nova, é o fluxo de recuperação mais procurado.
- **Fundamento**: Nielsen 3 e 9; Apple HIG (contas): recuperar acesso sem atrito.
- **Referência competitiva**: Todoist e Cozi levam o link a uma página de nova senha e depois ao app.
- **Solução**: `redirectTo` para `https://homya.app/nova-senha`; tratar o evento `PASSWORD_RECOVERY` em `sessao.tsx` abrindo a janela de nova senha (já existe `JanelaSenha`, J064); incluir o caminho no `apple-app-site-association` e nos intent filters do Android.
- **Justificativa**: reaproveita a janela de senha que já existe.
- **Impacto**: alto. **Esforço**: baixo a médio. **Confiança**: alta no código; média no fluxo do e-mail (não enviado).
- **Riscos**: mexe na entrada; testar no TestFlight antes.
- **Prioridade**: P0.
- **Critério de aceitação**: pedir recuperação, tocar no link no celular e no computador, definir senha nova e entrar com ela depois de sair.

### F-003 · P0 · MELHORAR · Comprovado
- **Localização**: textos das lojas e respostas de privacidade.
- **Arquivo**: `lojas/ficha.md`; `app.json` (plugin `react-native-google-mobile-ads`); `src/dados/anuncios.ts` (`SDK_DE_ANUNCIOS = true`); `src/dados/loja.ts` (RevenueCat).
- **Situação atual**: a ficha diz "Sem anúncios" (`lojas/ficha.md:59`), "sem SDK de propaganda" (`:77`) e classifica "sem compras com dinheiro real dentro do app por enquanto" (`:10`); o promocional (`:21`) abre com "Anote 'leite, luz dia 10, lixo terça'" (o campo Anotar saiu do Criar em 16/11); o caminho para excluir o cadastro está como "Seu perfil › Sua conta › Excluir cadastro" (`:79`) (fica no fim de Ajustes, `Ajustes.tsx:55`).
- **Problema**: o app leva o SDK do AdMob e as compras do Plus. A Apple pede que as respostas de privacidade e a ficha batam com o app; o AdMob declara identificador do aparelho, dados de publicidade, diagnóstico e localização aproximada (página do Google atualizada em 23/11/2026).
- **Evidência**: arquivos citados; `notas-bench` item 7 e 8 (BENCHMARK.md).
- **Consequência**: rejeição na revisão (Guideline 5.1.2 e 2.3) ou remoção depois; promessa falsa para a pessoa.
- **Fundamento**: App Store Review Guidelines 2.3.1 (metadados precisos), 3.1.2(c) (dizer o que a assinatura dá antes de pedir), 5.1.1; Google Play Data safety.
- **Referência competitiva**: Cozi declara anúncios no Free e vende o Gold sem anúncios (cozi.com compare plans).
- **Solução**: reescrever a ficha com Plus, anúncios no Grátis e compras no app; refazer as respostas de privacidade das duas lojas com o que o AdMob, o RevenueCat e o Sentry coletam; atualizar o promocional para o fluxo atual (linha do tempo do Hoje e o +); corrigir o caminho de excluir o cadastro.
- **Justificativa**: é texto, sem código.
- **Impacto**: alto. **Esforço**: baixo. **Confiança**: alta.
- **Riscos**: se o Gus decidir lançar sem anúncios, o caminho é tirar o SDK do build, não só o texto.
- **Prioridade**: P0.
- **Critério de aceitação**: cada frase da ficha confere com uma tela do app; questionário de privacidade das duas lojas lista os dados de AdMob, RevenueCat e Sentry.

## P1: resolver antes de lançar

### F-004 · P1 · MELHORAR · Comprovado
- **Localização**: configuração do app Android.
- **Arquivo**: `app.json` (`androidAppId: ca-app-pub-3940256099942544~3347511713`, o ID de exemplo do Google); `src/dados/regras/anuncios.ts` (blocos só do iOS).
- **Situação atual**: iOS tem o ID real; Android usa o de exemplo e não tem blocos.
- **Problema**: build de produção do Android com ID de exemplo não gera receita e pode ser marcado pelo AdMob.
- **Evidência**: arquivos citados.
- **Consequência**: Grátis no Android sem receita de anúncio; risco de conta.
- **Fundamento**: política do AdMob (IDs de teste só em desenvolvimento).
- **Referência competitiva**: não se aplica.
- **Solução**: criar o app Android no AdMob, trocar o ID e os blocos; ou deixar `mostraAnuncio` falso no Android até lá.
- **Justificativa**: evita lançar com configuração de teste.
- **Impacto**: médio. **Esforço**: baixo (depende do Gus ou do Marcel no AdMob). **Confiança**: alta.
- **Riscos**: nenhum.
- **Prioridade**: P1.
- **Critério de aceitação**: `app.json` sem IDs `3940256099942544`; blocos Android em `BLOCO`.

### F-005 · P1 · MELHORAR · Comprovado
- **Localização**: barras de progresso (verba das Compras, limites do Dinheiro, verba da Dieta, bloco extra da Rotina).
- **Arquivo**: `src/components/ui/Graficos.tsx:301` (`backgroundColor: p >= 1 ? cores.success : cores[cor]`); usos em `compras.tsx:257`, `dinheiro.tsx:543`, `eu/Registrar.tsx:1203`, `rotina/FazerBloco.tsx:72`.
- **Situação atual**: qualquer barra que chega a 100% fica verde.
- **Problema**: para verba e limite, passar de 100% é ruim. O cartão das Compras mostra "Passa R$ 44,12 da verba" com a barra verde.
- **Evidência**: E04-001 (Compras, barra verde e "Passa R$ 44,12 da verba").
- **Consequência**: a cor diz "deu certo" quando a pessoa estourou; contradiz a regra do `CLAUDE.md` (verde só para feito).
- **Fundamento**: Nielsen 1 e 4; Gestalt (cor como significado); viés de reforço errado.
- **Referência competitiva**: Mobills e Organizze mostram limite por categoria em vermelho ao passar (organizze: limites por categoria).
- **Solução**: prop `sentido="limite"` na `Barra`: acima de 100% usa `destructive`; o verde fica para metas de juntar e hábitos.
- **Justificativa**: uma prop, quatro usos.
- **Impacto**: médio. **Esforço**: baixo. **Confiança**: alta.
- **Riscos**: mudança visual pequena; é correção de algo quebrado, pode ir direto pelo `CLAUDE.md`.
- **Prioridade**: P1.
- **Critério de aceitação**: verba e limite acima de 100% em vermelho, nos dois temas, com o AA conferido.

### F-006 · P1 · REDESENHAR · Comprovado
- **Localização**: Dinheiro (capa), Dinheiro › Gastos, Plano e Análises.
- **Arquivo**: `src/app/(abas)/dinheiro/gastos.tsx:39` (`vista` cai em `'tudo'` sem parâmetro); a página não tem o filtro à vista; "Conferir com o banco" soma a casa inteira.
- **Situação atual**: na capa de Dinheiro (filtro Pessoal) aparece "Saiu até hoje R$ 601,80"; ao abrir Gastos, "Saiu em novembro R$ 1.430,25, sobrou R$ 10.869,75". Sem renda, "Contas do mês R$ 119" ao lado de "Falta pagar R$ 1.807,40".
- **Problema**: o mesmo mês tem números diferentes conforme a página, e a página não diz que mudou o filtro.
- **Evidência**: E05-013 e E05-019 (cheio); E05-028 e E05-029 (sem renda); E05-032 (Grátis, Gastos R$ 4.055,35: números do roteiro Grátis diferem do cheio; INVESTIGAR se é só a fixture).
- **Consequência**: perda de confiança no Dinheiro, a aba que decide assinatura em apps de finanças.
- **Fundamento**: Nielsen 1 e 4; consistência de dados; carga cognitiva.
- **Referência competitiva**: Organizze e Mobills mantêm o mesmo filtro de conta em todas as telas e mostram o filtro no topo.
- **Solução**: levar o bolso escolhido na capa para todas as páginas de Dinheiro (`useFiltroDeBolso` em Gastos, Categoria, Plano e Análises) e mostrar as fichas do filtro no alto de cada uma; "Conferir com o banco" respeita o bolso.
- **Justificativa**: o `CLAUDE.md` já pede "Lugar novo que soma dinheiro: respeite o bolso".
- **Impacto**: alto. **Esforço**: médio. **Confiança**: alta.
- **Riscos**: mexe em layout (fichas no alto): precisa do ok do Gus com print.
- **Prioridade**: P1.
- **Critério de aceitação**: para o mesmo bolso e mês, "saiu", "sobra" e "falta pagar" iguais em Dinheiro, Gastos, Plano e Análises; teste em `__tests__/bolsos.test.ts`.

### F-007 · P1 · MELHORAR · Comprovado
- **Localização**: Plus › Perguntas.
- **Arquivo**: `src/dados/regras/planos.ts:68` ("Avisamos 2 dias antes") e `:72` ("no site, em Homya Plus no seu perfil").
- **Situação atual**: não há aviso de fim de teste no app nem no banco; na web o Plus fica escondido.
- **Problema**: promessa que não se cumpre; caminho de cancelar que não existe.
- **Evidência**: busca no código por aviso de teste: nenhum agendamento; `planoNoAparelho` (web).
- **Consequência**: cobrança sem o aviso prometido gera reembolso, nota baixa e reclamação; a Apple pede clareza (3.1.2).
- **Fundamento**: Nielsen 2 e 9; padrão escuro "surpresa na cobrança" a evitar.
- **Referência competitiva**: RevenueCat 2026: 55,4% dos cancelamentos de teste de 3 dias acontecem no dia 0; avisar antes reduz reclamação, não conversão.
- **Solução**: ou implementar o aviso (push e e-mail 2 dias antes, pelo `trial_end` do RevenueCat) ou trocar o texto por "A loja avisa antes da cobrança" e "Cancele nos ajustes da App Store ou do Google Play".
- **Justificativa**: o texto pode mudar hoje; o aviso pode vir depois.
- **Impacto**: médio. **Esforço**: baixo (texto) ou médio (aviso). **Confiança**: alta.
- **Riscos**: nenhum.
- **Prioridade**: P1.
- **Critério de aceitação**: cada resposta do `PLAN_FAQ` corresponde a algo que acontece de fato.

### F-008 · P1 · INVESTIGAR · Comprovado
- **Localização**: web (homya.app).
- **Arquivo**: `src/dados/regras/planos.ts` (`planoNoAparelho`: web devolve Plus para todos e planos desligados).
- **Situação atual**: decisão do Gus de 01/11: na web o Plus fica escondido e liberado "até sair nas lojas".
- **Problema**: no lançamento das lojas, quem usar pelo navegador tem tudo do Plus sem pagar; quem paga no celular pode se sentir lesado.
- **Evidência**: código; memória do projeto (TROCA FEITA, 01/11).
- **Consequência**: canibaliza a assinatura e torna a régua de limites incoerente entre aparelhos da mesma pessoa.
- **Fundamento**: monetização e justiça percebida (equidade).
- **Referência competitiva**: Todoist e Cozi valem o mesmo plano na web e no app (todoist pricing; cozi compare plans).
- **Solução**: decidir antes do lançamento: (a) na web, o plano do cadastro (o mesmo do RevenueCat), sem venda; ou (b) manter liberado por um prazo anunciado.
- **Justificativa**: é decisão de produto do Gus; a auditoria só aponta a data.
- **Impacto**: alto. **Esforço**: baixo a médio. **Confiança**: alta.
- **Riscos**: contraria a decisão de 01/11. A recomendação independente é (a): o mesmo plano em todo aparelho a partir do lançamento; liberar na web tira o motivo de assinar e não traz dado de conversão (ver P-04 em `PROPOSTAS.md`).
- **Prioridade**: P1.
- **Critério de aceitação**: decisão escrita no `CLAUDE.md`; a web mostra o mesmo plano que o celular, ou o prazo está à vista.

### F-009 · P1 · MELHORAR · Comprovado
- **Localização**: Casa › Quem mora › morador › Nível de acesso.
- **Arquivo**: `src/components/casa/Morador.tsx:80`; `src/dados/morador.ts` (`useMudarAcesso`); no banco, `set_member_access` só confere se quem chama é responsável e se fica ao menos um.
- **Situação atual**: tocar em "Dependente" rebaixa o outro adulto na hora, sem desfazer e sem avisar a pessoa.
- **Problema**: um responsável tira o acesso do outro (contas, configurações) num toque; quem perdeu o acesso não sabe por quê.
- **Evidência**: E03-039 (janela do morador com o segmentado); código citado.
- **Consequência**: conflito na casa (casal, república); suporte; sensação de controle abusivo.
- **Fundamento**: Nielsen 3 e 5; SDT (autonomia); regra do `CLAUDE.md` do PWA: decisão que vale para a casa passa por votação.
- **Referência competitiva**: OurHome separa pais e filhos no convite; Google Family exige confirmação para mudar o papel.
- **Solução**: rebaixar um adulto pede confirmação (`askConfirm`, é ação sem volta para o outro) e avisa a pessoa no sino; ou passa por votação dos responsáveis.
- **Justificativa**: protege a relação na casa, que é o diferencial do app.
- **Impacto**: médio. **Esforço**: baixo. **Confiança**: alta.
- **Riscos**: o padrão é "desfazer em vez de confirmar"; aqui o dano é para outra pessoa. A regra deveria ganhar a exceção "o que afeta outra pessoa" (P-12 em `PROPOSTAS.md`).
- **Prioridade**: P1.
- **Critério de aceitação**: rebaixar um adulto pede confirmação e gera aviso para ele; ação aparece em Na casa.

### F-010 · P1 · INVESTIGAR · Hipótese
- **Localização**: todo o app.
- **Arquivo**: `tailwind.config.js` (tamanhos fixos); nenhum uso de `allowFontScaling` ou `fontScale`; alturas fixas em `Cartao` (132 px mínimo), `AnuncioDaTela` (altura fixa), barra de 44 pt.
- **Situação atual**: o RN escala o texto com o ajuste do sistema por padrão, mas não há teste com letra grande.
- **Problema**: com letra ampliada (iOS Dynamic Type, Android fonte grande), textos podem cortar em cartões e linhas de altura fixa.
- **Evidência**: BLOQUEADO para print (a web não simula o ajuste do sistema). Código citado.
- **Consequência**: pessoas com baixa visão (público de casa, inclusive pais e avós) não conseguem ler.
- **Fundamento**: WCAG 1.4.4 (redimensionar texto até 200%); Apple HIG (Dynamic Type).
- **Referência competitiva**: Lembretes e Saúde da Apple reorganizam as linhas com letra grande.
- **Solução**: testar no simulador com o maior tamanho de acessibilidade; limitar com `maxFontSizeMultiplier` só onde quebra (números grandes) e trocar alturas fixas por mínimas.
- **Justificativa**: risco de acessibilidade alto e barato de conferir.
- **Impacto**: médio. **Esforço**: médio. **Confiança**: média.
- **Riscos**: nenhum.
- **Prioridade**: P1.
- **Critério de aceitação**: prints das 5 abas com a maior letra do sistema sem texto cortado.

### F-011 · P1 · INVESTIGAR · Hipótese
- **Localização**: hábitos de ciclo, humor e remédios; privacidade.
- **Arquivo**: `src/dados/regras/habitos/tipos.ts` (kinds `cycle`, `mood`), `src/dados/regras/remedios.ts`.
- **Situação atual**: dados de saúde guardados como "Só eu", sem consentimento específico.
- **Problema**: a LGPD (art. 11) trata dado de saúde como sensível: pede consentimento destacado para a finalidade. As lojas pedem declarar "Saúde e condicionamento".
- **Evidência**: código citado; a política de privacidade publicada não foi lida nesta auditoria (fora do repositório).
- **Consequência**: risco legal e de rejeição na loja.
- **Fundamento**: LGPD art. 11, I; Apple 5.1.1 e 5.1.3 (saúde).
- **Referência competitiva**: Flo e Clue pedem consentimento próprio para dados do ciclo.
- **Solução**: na primeira vez em ciclo, humor ou remédio, uma frase de consentimento com "Aceitar" (`askConfirm` com termo, já previsto no padrão); citar na política e nas respostas da loja.
- **Justificativa**: barato e reduz risco.
- **Impacto**: médio. **Esforço**: baixo. **Confiança**: média (precisa de leitura jurídica).
- **Riscos**: nenhum.
- **Prioridade**: P1.
- **Critério de aceitação**: consentimento registrado por pessoa antes do primeiro registro de saúde; política atualizada.

### F-012 · P1 · INVESTIGAR · Comprovado
- **Localização**: monitoramento de erros.
- **Arquivo**: `src/dados/erros.ts`, `src/dados/regras/erros.ts` (`sentryLigado`), `src/components/comum/ErroDaTela.tsx`.
- **Situação atual**: o Sentry (org homya, projeto homya-app) só tem o erro de teste HOMYA-APP-1; o erro de F-001 aparece em `client_errors` (14/11), mas não no Sentry.
- **Problema**: o canal principal de erros parece não receber os da web.
- **Evidência**: consulta ao Sentry e ao banco em 24/11/2026.
- **Consequência**: o lançamento fica cego para quebras; F-001 passou 3 semanas sem ninguém ver.
- **Fundamento**: operação (observabilidade).
- **Referência competitiva**: não se aplica.
- **Solução**: conferir o DSN no build web, o `sentryLigado` com o domínio real e o envio do `mandarErro` no `ErrorBoundary`; criar um alerta de "erro novo" para o Gus.
- **Justificativa**: sem isso, o resto da auditoria envelhece sem aviso.
- **Impacto**: alto. **Esforço**: baixo. **Confiança**: média (pode ser filtro do Sentry).
- **Riscos**: nenhum.
- **Prioridade**: P1.
- **Critério de aceitação**: um erro forçado em homya.app aparece no Sentry em minutos e gera alerta.

## P2: primeiras semanas depois do lançamento

### F-013 · P2 · MELHORAR · Comprovado
- **Localização**: menu de baixo, para dependente.
- **Arquivo**: `src/components/MenuBrilho.tsx:152` (esconde Dinheiro só por `perfil.ocultos`); banco: políticas `RESTRICTIVE` com `my_perm('bills')` em `bills`, `expenses`, `incomes`, `bill_payments`; `PERMISSOES` com `bills` desligado para dependente.
- **Situação atual**: o dependente vê a aba Dinheiro, mas tudo vem vazio, e o vazio ensina a criar.
- **Problema**: a tela convida a criar algo que o banco vai recusar.
- **Evidência**: código e políticas (consulta ao banco); não há dependente real em produção (0 linhas), então não foi visto na tela.
- **Consequência**: frustração e recusas na fila ("Não foi salvo").
- **Fundamento**: Nielsen 5 (prevenir erro) e 8.
- **Referência competitiva**: OurHome mostra ao filho só as abas dele.
- **Solução**: esconder Dinheiro (ou mostrar um vazio "Quem cuida das contas é o responsável") quando `!can('bills')`.
- **Impacto**: médio. **Esforço**: baixo. **Confiança**: alta.
- **Riscos**: nenhum.
- **Prioridade**: P2.
- **Critério de aceitação**: dependente sem `bills` não vê a aba nem o atalho de Novo gasto.

### F-014 · P2 · INVESTIGAR · Hipótese
- **Localização**: Dinheiro › gasto › Excluir, para dependente com `bills` ligado.
- **Arquivo**: política `expenses_dep_del` (exige `is_house_admin`).
- **Problema**: o dependente pode criar o gasto mas talvez não consiga excluir o próprio; a fila recusaria e a tela voltaria.
- **Evidência**: leitura das políticas; não testado com conta real (BLOQUEADO: criar dependente em produção).
- **Consequência**: Desfazer e Excluir que não funcionam.
- **Fundamento**: Nielsen 3.
- **Solução**: conferir num banco de teste; se confirmado, permitir excluir o que a própria pessoa criou.
- **Impacto**: baixo. **Esforço**: baixo. **Confiança**: média.
- **Riscos**: migração (ok do Gus).
- **Prioridade**: P2.
- **Critério de aceitação**: dependente com `bills` exclui o próprio gasto e desfaz.
- **Referência competitiva**: não se aplica. **Justificativa**: coerência com "só quem criou muda".

### F-015 · P2 · MELHORAR · Comprovado
- **Localização**: Seu perfil › Sair.
- **Arquivo**: `src/dados/sessao.tsx:138`; `src/app/(abas)/voce.tsx:107`.
- **Situação atual**: sai num toque; mudanças ainda na fila e as cópias `homya-dados-<casa>` e `homya-fila-<uid>` ficam no aparelho.
- **Problema**: quem sai sem internet perde o que não subiu (a fila só volta se a mesma pessoa entrar); num aparelho emprestado, os dados ficam.
- **Evidência**: código citado.
- **Consequência**: perda de dados silenciosa; privacidade em aparelho compartilhado.
- **Fundamento**: Nielsen 1, 3 e 5.
- **Referência competitiva**: Todoist avisa "Há mudanças não sincronizadas" ao sair.
- **Solução**: se `pendentes > 0`, perguntar antes ("3 mudanças ainda não foram enviadas"); ao sair, apagar as cópias locais daquela pessoa.
- **Impacto**: médio. **Esforço**: baixo. **Confiança**: alta.
- **Riscos**: nenhum.
- **Prioridade**: P2.
- **Critério de aceitação**: sair com fila cheia avisa; depois de sair, nada da pessoa fica no armazenamento.
- **Justificativa**: protege dados com custo baixo.

### F-016 · P2 · MELHORAR · Comprovado
- **Localização**: Seu perfil › Ajuda e Novidades.
- **Arquivo**: `src/dados/regras/ajuda.ts:78-94` ("Casa › Lista de compras", "Casa › Lista de compras › Editar", "Metas" nos atalhos) e `:242` (`NOVIDADES` só com a versão 0.1 de 21/10).
- **Situação atual**: Compras virou aba própria em 16/11; Metas saiu em 13/11; Novidades não conta nada depois de 21/10.
- **Problema**: a Ajuda manda a pessoa a lugares que não existem; Novidades dá impressão de app parado.
- **Evidência**: E06-005, E06-023; código citado.
- **Consequência**: Nielsen 10 falha justamente quando a pessoa pede ajuda.
- **Fundamento**: Nielsen 10; regra do `CLAUDE.md` "Algo mudou de lugar".
- **Referência competitiva**: Todoist mantém a central de ajuda por versão.
- **Solução**: revisar cada `onde`; um teste que confere se o `ir` e o `onde` batem com as abas atuais; nota de versão do lançamento.
- **Impacto**: médio. **Esforço**: baixo. **Confiança**: alta.
- **Riscos**: nenhum.
- **Prioridade**: P2 (P1 se a Ajuda for citada na ficha da loja).
- **Critério de aceitação**: nenhum `onde` cita Casa › Lista de compras ou Metas; Novidades com a versão de lançamento.
- **Justificativa**: texto, sem risco.

### F-017 · P2 · MELHORAR · Comprovado
- **Localização**: Carro, Dieta, Cômodo (Feito aqui), Dinheiro › Categoria.
- **Arquivo**: `src/components/MenuBrilho.tsx` (`SEM_MAIS`).
- **Situação atual**: o + flutuante fica sobre o valor à direita da última linha visível; em Categoria há "Novo gasto" na página e o + que faz o mesmo.
- **Evidência**: E05-003 (Carro), E03-027 (Cômodo: o + cobre "Você, …" e a data), E02-011 (Dieta); E05-017 (Categoria).
- **Problema**: valor escondido e dois caminhos para a mesma ação.
- **Consequência**: Nielsen 8; ruído; toque errado (Fitts: o + é o alvo maior).
- **Fundamento**: lei de Fitts, Nielsen 4 e 8; regra "Um caminho para criar por tela".
- **Referência competitiva**: Lembretes da Apple reserva espaço no fim da lista para o botão.
- **Solução**: espaço no fim da rolagem igual à altura do + em toda `Tela` com o +; pôr Carro e Categoria em `SEM_MAIS`.
- **Impacto**: baixo. **Esforço**: baixo. **Confiança**: alta.
- **Riscos**: nenhum.
- **Prioridade**: P2.
- **Critério de aceitação**: rolando até o fim, nenhum valor fica sob o +.
- **Justificativa**: correção visual simples.

### F-018 · P2 · SIMPLIFICAR · Comprovado
- **Localização**: Tarefas.
- **Arquivo**: `src/app/(abas)/tarefas.tsx`.
- **Situação atual**: segmentado de vista, fichas de filtro (Pessoal · Casa · …) e filtro Hoje, empilhados antes da lista.
- **Evidência**: E01-017 (Lista · Semana · Mês; Todas · Hoje; Seu · Da casa · Tudo), E01-025 (320 px).
- **Problema**: três camadas antes da primeira tarefa, duas delas com a mesma peça de fichas; em 320 px a primeira tarefa desce.
- **Consequência**: lei de Hick; a pergunta "o que faço agora?" demora.
- **Fundamento**: Hick, carga cognitiva, revelação progressiva; zonas do `CLAUDE.md` (até 1 linha de período ou filtro).
- **Referência competitiva**: Todoist usa uma vista por vez com filtros salvos fora da lista.
- **Solução**: juntar filtro de quem e de quando numa fileira só; o resto em "Mais".
- **Impacto**: médio. **Esforço**: médio. **Confiança**: média.
- **Riscos**: layout: precisa do ok do Gus.
- **Prioridade**: P2.
- **Critério de aceitação**: no iPhone SE, a primeira tarefa aparece sem rolar com a vista padrão.
- **Justificativa**: Tarefas é das telas mais abertas.

### F-019 · P2 · MELHORAR · Comprovado
- **Localização**: Casa (capa) e Casa › Quem fez o quê.
- **Situação atual**: "Em dia 88%" na Casa; "Casa em dia 96%" em Quem fez o quê, com os mesmos dados.
- **Evidência**: E03-001 e E03-023; texto das telas no log.
- **Problema**: a mesma medida com dois valores.
- **Consequência**: desconfiança no placar, que sustenta a gamificação.
- **Fundamento**: Nielsen 4.
- **Referência competitiva**: Sweepy mostra um só índice de limpeza da casa.
- **Solução**: uma função só para "Em dia" usada nos dois lugares (ou nomes diferentes se medem coisas diferentes).
- **Arquivo**: `src/components/casa/QuemFez.tsx` e a capa da Casa (`ResumoDaCasa`).
- **Impacto**: médio. **Esforço**: baixo. **Confiança**: alta.
- **Riscos**: nenhum.
- **Prioridade**: P2.
- **Critério de aceitação**: o mesmo número nos dois lugares, coberto por teste.
- **Justificativa**: consistência.

### F-020 · P3 · SIMPLIFICAR · Comprovado
- **Localização**: Casa › Pontos e prêmios ("Sua sequência"), página do hábito (bloco "Sequência") e Recompensas ("Sequência", dias ativos seguidos).
- **Arquivo**: `src/components/casa/Pontos.tsx:93,124`; `src/app/(abas)/habito/[id]/index.tsx:178`; `src/dados/regras/moedas.ts:25`.
- **Situação atual**: duas medidas diferentes (dias seguidos usando o app e períodos seguidos cumprindo um hábito) usam a mesma palavra; a pessoa vê "Sua sequência 3" na Casa e "Sequência 0" no hábito no mesmo dia.
- **Problema**: a mesma palavra para coisas diferentes; parece erro.
- **Evidência**: E03-021 (Pontos), PDF 02 (páginas de hábito, bloco Sequência); código citado.
- **Consequência**: a aversão à perda só motiva quando a pessoa entende o que perde.
- **Fundamento**: Nielsen 2 e 4; glossário do projeto (uma palavra para cada coisa).
- **Referência competitiva**: Duolingo usa uma palavra só para a sequência de dias (blog, 31/01/2022).
- **Solução**: "Dias seguidos no Homya" para a do app; "Sequência" fica só no hábito; acrescentar ao glossário do `CLAUDE.md`.
- **Justificativa**: texto.
- **Impacto**: baixo. **Esforço**: baixo. **Confiança**: alta.
- **Riscos**: nenhum.
- **Prioridade**: P3.
- **Critério de aceitação**: cada palavra com um só significado em todas as telas.

### F-021 · P2 · MELHORAR · Comprovado
- **Localização**: Dinheiro › Análises no Grátis.
- **Situação atual**: a página inteira fica borrada com o convite.
- **Evidência**: E05-036.
- **Problema**: o `CLAUDE.md` diz que no Grátis "o progresso do dia e da semana é livre, o histórico é o mês atual". As Análises do mês atual também ficam borradas.
- **Consequência**: a pessoa não vê valor antes de pagar (benchmark: freemium converte por mostrar valor).
- **Fundamento**: efeito de dotação; reciprocidade; RevenueCat 2026 (freemium precisa mostrar valor cedo).
- **Referência competitiva**: Todoist mostra a produtividade da semana no Free; Cozi deixa o essencial livre.
- **Solução**: mês atual aberto; borrar comparação, evolução e meses de antes.
- **Arquivo**: `src/app/(abas)/analises.tsx` (`PreviaPlus`).
- **Impacto**: médio. **Esforço**: baixo. **Confiança**: média.
- **Riscos**: contraria em parte a decisão de 25/10 ("gráfico, média, evolução, comparação atrás do Plus"): o resumo do mês atual passa a ser livre, porque sem ver valor a pessoa não tem o que comprar.
- **Prioridade**: P2.
- **Critério de aceitação**: no Grátis, "Para onde foi o dinheiro" do mês atual legível; gráficos de evolução borrados.
- **Justificativa**: mostra valor sem dar o Plus.

### F-022 · P2 · INVESTIGAR · Comprovado
- **Localização**: Ajustes › Compartilhar os preços das notas.
- **Situação atual**: vem ligado.
- **Problema**: compartilhar dado de compra por padrão (mesmo anônimo) pede opção clara; padrão é o viés mais forte.
- **Evidência**: E06-007 (Ajustes).
- **Consequência**: risco de privacidade percebida; LGPD (finalidade e transparência).
- **Fundamento**: viés do padrão; LGPD art. 6.
- **Referência competitiva**: Google Maps pede permissão para contribuir.
- **Solução**: perguntar na primeira nota lida, com a frase do que é compartilhado.
- **Arquivo**: `src/components/eu/Ajustes.tsx`.
- **Impacto**: baixo. **Esforço**: baixo. **Confiança**: média.
- **Riscos**: menos preços na comparação.
- **Prioridade**: P2.
- **Critério de aceitação**: escolha explícita registrada.
- **Justificativa**: privacidade.

### F-023 · P2 · MELHORAR · Comprovado
- **Localização**: banco (Supabase homya-app).
- **Situação atual**: os avisos do Supabase listam: proteção contra senha vazada desligada; 2 funções com `search_path` mutável; 19 tabelas com RLS ligado e sem política (nível informativo: ninguém lê, que é seguro, mas vale conferir se é de propósito).
- **Evidência**: `get_advisors` de 24/11/2026.
- **Problema**: senha conhecida em vazamento passa no cadastro.
- **Consequência**: contas fáceis de invadir.
- **Fundamento**: OWASP ASVS 2.1.7.
- **Solução**: ligar "Leaked password protection" no painel; migração fixando `search_path` nas 2 funções.
- **Arquivo**: configuração do Supabase; migração nova (ok do Gus).
- **Impacto**: médio. **Esforço**: muito baixo. **Confiança**: alta.
- **Riscos**: nenhum.
- **Prioridade**: P2 (P1 se houver tempo: é um clique).
- **Critério de aceitação**: avisos de segurança zerados ou justificados.
- **Referência competitiva**: não se aplica. **Justificativa**: barato.

### F-024 · P2 · INVESTIGAR · Comprovado
- **Localização**: alto de toda seção no Grátis do celular (`AnuncioDaTela`).
- **Situação atual**: o anúncio fica entre o título e a capa Próxima do Hoje.
- **Evidência**: E07-009 (Hoje com anúncio), E07-010 a E07-012.
- **Problema**: o primeiro bloco de cada aba é a resposta "o que faço agora?"; o anúncio empurra a resposta. Na posição serial, o primeiro item é o mais lembrado.
- **Consequência**: pior experiência no Grátis e, por cegueira de banner, pouca receita.
- **Fundamento**: efeito de posição serial; Nielsen 8.
- **Referência competitiva**: Cozi põe o anúncio no rodapé das listas.
- **Solução**: medir; testar o anúncio depois da capa ou no fim da lista.
- **Impacto**: médio. **Esforço**: baixo. **Confiança**: média.
- **Riscos**: contraria a decisão do Gus (01/11, "no alto de toda seção"). A recomendação independente vai além: lançar sem anúncios e voltar a eles só com base grande e medição de retenção (P-04 em `PROPOSTAS.md`).
- **Prioridade**: P2.
- **Critério de aceitação**: decisão registrada com dados de toque e receita das duas posições.
- **Arquivo**: `src/components/ui/Tela.tsx` e `regras/anuncios.ts`. **Justificativa**: o Hoje é a tela inicial.

### F-025 · P2 · INVESTIGAR · Comprovado
- **Localização**: Seu perfil › Recompensas › Como ganhar moedas, no Grátis.
- **Situação atual**: no roteiro Grátis (build de teste com planos ligados), a página mostra "230 de 400 moedas" e "Ainda dá para ganhar 170".
- **Evidência**: E06-057 (Grátis) e texto do log.
- **Problema**: o `CLAUDE.md` diz que moedas são só de quem paga. Ou é convite intencional (mostrar o que perderia), ou é vazamento de regra.
- **Consequência**: confusão sobre o que o Grátis ganha.
- **Fundamento**: clareza da oferta (3.1.2 c).
- **Solução**: decidir: se for convite, dizer "No Plus você ganharia…"; se não, esconder.
- **Arquivo**: `src/app/(abas)/eu/moedas.tsx`.
- **Impacto**: baixo. **Esforço**: baixo. **Confiança**: média (a fixture pode ter dado moedas a quem não tem plano).
- **Riscos**: nenhum.
- **Prioridade**: P2.
- **Critério de aceitação**: Grátis vê texto que deixa claro que moedas são do Plus.
- **Referência competitiva**: Duolingo mostra gemas a todos, mas o Super só remove limites. **Justificativa**: coerência.

### F-026 · P2 · ACRESCENTAR · Comprovado
- **Localização**: convite e medição.
- **Situação atual**: `usage_events` em produção: 15 pessoas ativas em 30 dias, 4 em 7 dias; 40 cadastros, 28 casas, 10 com 2 ou mais moradores, 0 dependentes, 0 assinaturas. Não há evento de funil (cadastro → casa → primeira tarefa → convite → segundo morador) nem convite com recompensa.
- **Evidência**: consultas de 24/11/2026.
- **Problema**: sem funil, o lançamento não diz onde a pessoa desiste; o valor do app cresce com o segundo morador, e nada incentiva convidar.
- **Consequência**: decisões no escuro; crescimento só orgânico.
- **Fundamento**: Fogg (gatilho), efeito de rede; Growth (loop de convite).
- **Referência competitiva**: Cozi ("uma assinatura cobre a família"); Splitwise cresce porque cada despesa dividida convida alguém.
- **Solução**: 6 eventos de funil em `track` e um painel no admin; convite com recompensa simbólica (borda da casa quando o segundo morador entra), sem dinheiro.
- **Arquivo**: `src/dados/medir*.ts`, `public/admin.html`.
- **Impacto**: alto. **Esforço**: médio. **Confiança**: alta.
- **Riscos**: nenhum dado de conteúdo no evento.
- **Prioridade**: P2 (os eventos de funil poderiam ser P1: sem eles, o lançamento não mede nada).
- **Critério de aceitação**: painel com conversão de cada passo por semana.
- **Justificativa**: o crescimento do Homya depende da casa.

### F-027 · P2 · ACRESCENTAR · Comprovado
- **Localização**: gravações da fila.
- **Arquivo**: `src/dados/fila.ts:115-150`, `fila-regras.ts:45`.
- **Situação atual**: cada mudança vai como patch; não há conferência de versão (`updated_at`). Duas pessoas mudando a mesma tarefa: vence a última a chegar, sem aviso.
- **Problema**: na casa com várias pessoas offline, o que uma fez some sem explicação.
- **Evidência**: código; não testado com duas contas (BLOQUEADO: produção).
- **Consequência**: raro, mas confuso (ex.: valor da conta).
- **Fundamento**: Nielsen 1.
- **Referência competitiva**: Google Keep mostra a mudança do colaborador em tempo real (support.google.com/keep).
- **Solução**: registrar em Na casa quando um campo muda por outra pessoa; conflito de valor em conta pede escolha.
- **Impacto**: baixo. **Esforço**: médio. **Confiança**: alta no código.
- **Riscos**: nenhum.
- **Prioridade**: P3 se nada aparecer no suporte; P2 se aparecer.
- **Critério de aceitação**: teste com duas contas offline mostra o que aconteceu.
- **Justificativa**: a casa é o diferencial.

### F-028 · P2 · MELHORAR · Comprovado
- **Localização**: páginas com `[id]` (conta, objetivo, filme, nota).
- **Situação atual**: endereço com id que não existe diz "foi excluído" / "Tirado da lista".
- **Evidência**: E05-005 (conta/a2), E03-005 (filme/1).
- **Problema**: um link antigo ou de outra casa diz que algo foi excluído quando só não está nesta casa.
- **Fundamento**: Nielsen 9.
- **Solução**: "Não encontramos isto nesta casa" com o botão de voltar; "foi excluído" só quando houver registro de exclusão.
- **Arquivo**: páginas em `src/app/(abas)/*/[id].tsx`.
- **Impacto**: baixo. **Esforço**: baixo. **Confiança**: alta.
- **Riscos**: nenhum.
- **Prioridade**: P3.
- **Critério de aceitação**: id inexistente mostra a frase neutra.
- **Consequência**: susto ("quem excluiu?"). **Referência competitiva**: não se aplica. **Justificativa**: texto.

## P3 e P4

### F-029 · P3 · MELHORAR · Comprovado
- **Localização**: hábito Dieta. **Arquivo**: `src/components/eu/Registrar.tsx` e `FormDieta.tsx`.
- **Situação atual**: usa "Meta" para o alvo de calorias e verba. **Problema**: o glossário reserva "meta" para a casa e "alvo" para o número do hábito.
- **Evidência**: E02-011 (página da dieta). **Consequência**: vocabulário confuso. **Fundamento**: Nielsen 2 e 4.
- **Referência competitiva**: não se aplica. **Solução**: trocar por "Alvo". **Justificativa**: glossário. **Impacto**: baixo. **Esforço**: muito baixo. **Confiança**: alta. **Riscos**: nenhum. **Prioridade**: P3. **Critério de aceitação**: nenhuma "Meta" fora da Casa.

### F-030 · P3 · MELHORAR · Comprovado
- **Localização**: Compras › Mercado. **Arquivo**: `src/app/(abas)/mercado.tsx`.
- **Situação atual**: rodapé com total e Finalizar fica translúcido sobre a lista. **Problema**: o nome do último item fica sob o rodapé e com contraste baixo.
- **Evidência**: E04-015, E04-018 (Mercado com carrinho). **Consequência**: leitura difícil no mercado (luz forte). **Fundamento**: WCAG 1.4.3; Fitts.
- **Referência competitiva**: Bring! fixa a barra com fundo sólido. **Solução**: fundo sólido e espaço no fim da lista. **Justificativa**: uso em pé, com uma mão. **Impacto**: baixo. **Esforço**: baixo. **Confiança**: alta. **Riscos**: nenhum. **Prioridade**: P3. **Critério de aceitação**: último item legível acima do rodapé.

### F-031 · P3 · SIMPLIFICAR · Comprovado
- **Localização**: Seu perfil › Ajustes › Personalizar › seção. **Arquivo**: `src/app/(abas)/eu/personalizar/[secao].tsx`.
- **Situação atual**: a mesma lista aparece duas vezes (uma para a ordem, outra com as chaves). **Evidência**: E06-035, E06-037, E06-039.
- **Problema**: duplicação. **Consequência**: tela longa. **Fundamento**: Nielsen 8; padrão do Lembretes (Editar: chave e alça na mesma linha).
- **Referência competitiva**: Saúde da Apple, "Editar Resumo". **Solução**: uma lista com chave e alça. **Justificativa**: menos rolagem. **Impacto**: baixo. **Esforço**: médio. **Confiança**: alta. **Riscos**: layout, ok do Gus. **Prioridade**: P3. **Critério de aceitação**: cada item aparece uma vez.

### F-032 · P3 · ACRESCENTAR · Comprovado
- **Localização**: Dinheiro › Bolsos. **Arquivo**: `src/app/(abas)/dinheiro/bolsos.tsx`.
- **Situação atual**: a página lista e renomeia, mas criar bolso fica em outro caminho (`JanelaNovoBolso`). **Evidência**: E05-015.
- **Problema**: a pessoa procura "criar" onde estão os bolsos. **Fundamento**: Nielsen 6; reconhecimento.
- **Solução**: linha "Novo bolso" (Plus) no fim da lista. **Impacto**: baixo. **Esforço**: baixo. **Confiança**: alta. **Riscos**: nenhum. **Prioridade**: P3. **Critério de aceitação**: criar bolso a partir da página. **Consequência**: bolso extra é venda do Plus; escondido vende menos. **Referência competitiva**: Organizze cria conta na lista de contas. **Justificativa**: venda e clareza.

### F-033 · P3 · MELHORAR · Comprovado
- **Localização**: Personalizar › O que você usa › "O Homya mostra primeiro". **Arquivo**: `src/dados/telas.ts:29` (`focoEu` falso).
- **Situação atual**: padrão "A casa toda"; o rótulo não diz o efeito. **Problema**: contraria "primeiro a pessoa, depois a casa".
- **Evidência**: E06-047. **Fundamento**: viés do padrão; decisão do Gus (18/10). **Solução**: decidir o padrão e trocar o rótulo por "Nas listas, mostrar primeiro: O que é meu | Tudo". **Impacto**: baixo. **Esforço**: baixo. **Confiança**: média. **Riscos**: contraria o padrão atual; a recomendação é "O que é meu" por padrão, coerente com "primeiro a pessoa" (ou o contrário, se P-01 for adotado). **Prioridade**: P3. **Critério de aceitação**: padrão documentado. **Consequência**: listas cheias para quem mora com muitos. **Referência competitiva**: não se aplica. **Justificativa**: coerência.

### F-034 · P3 · REMOVER · Comprovado
- **Localização**: `src/app/(abas)/_layout.tsx`. **Situação atual**: `Tabs.Screen` de `rotina` e `metas` aparecem duas vezes. **Problema**: código duplicado; risco de opção divergente. **Evidência**: arquivo. **Consequência**: nenhuma visível hoje. **Fundamento**: manutenção. **Solução**: manter uma de cada. **Impacto**: baixo. **Esforço**: muito baixo. **Confiança**: alta. **Riscos**: nenhum. **Prioridade**: P3. **Critério de aceitação**: uma entrada por rota; CI de telas verde. **Referência competitiva**: não se aplica. **Justificativa**: limpeza.

### F-035 · P3 · INVESTIGAR · Hipótese
- **Localização**: primeira visita a cada seção (`Previa`). **Situação atual**: no roteiro "novo" sem internet, a prévia "Como funciona" não abriu. **Evidência**: E01-021 e E07-001. **Problema**: talvez dependa de `perfil.guias` vindo do banco. **Consequência**: quem instala sem sinal não vê a explicação. **Fundamento**: Nielsen 10. **Solução**: conferir online; se depender do banco, guardar no aparelho. **Impacto**: baixo. **Esforço**: baixo. **Confiança**: baixa. **Riscos**: nenhum. **Prioridade**: P3. **Critério de aceitação**: prévia abre na primeira visita com e sem internet. **Arquivo**: `src/components/ui/Previa.tsx`. **Referência competitiva**: não se aplica. **Justificativa**: primeira impressão.

### F-036 · P3 · MELHORAR · Comprovado
- **Localização**: Análises sem dados. **Evidência**: E05-027, Q novo (E05-039). **Situação atual**: o vazio pede "use a seta" para outro mês. **Problema**: o vazio não ensina o que gera dados. **Fundamento**: padrão de vazio (`vazio` que ensina). **Solução**: "Anote um gasto para ver para onde vai o dinheiro" com o botão Novo gasto. **Arquivo**: `analises.tsx`. **Impacto**: baixo. **Esforço**: baixo. **Confiança**: alta. **Riscos**: nenhum. **Prioridade**: P3. **Critério de aceitação**: vazio com ação. **Consequência**: primeira impressão fraca. **Referência competitiva**: Mobills. **Justificativa**: ativação.

### F-037 · P3 · MELHORAR · Comprovado
- **Localização**: hábito Sono. **Evidência**: E02-031. **Situação atual**: "0 de 7 noites". **Problema**: não diz se é meta ou registro. **Solução**: "Nenhuma noite registrada nesta semana". **Arquivo**: `regras/habitos`. **Fundamento**: Nielsen 2. **Impacto**: baixo. **Esforço**: muito baixo. **Confiança**: média. **Riscos**: nenhum. **Prioridade**: P3. **Critério de aceitação**: texto claro. **Consequência**: dúvida. **Referência competitiva**: Saúde da Apple. **Justificativa**: texto.

### F-038 · P3 · MELHORAR · Comprovado
- **Localização**: `src/dados/anuncios.ts` (comentário do alto diz que o SDK não entrou; `SDK_DE_ANUNCIOS = true`) e o `CLAUDE.md` ("O SDK do AdMob ainda não entrou"). **Problema**: documentação errada leva a decisões erradas (F-003 nasceu disso). **Solução**: corrigir os dois textos. **Impacto**: baixo. **Esforço**: muito baixo. **Confiança**: alta. **Riscos**: nenhum. **Prioridade**: P3. **Critério de aceitação**: textos batem com o código. **Situação atual**, **Evidência**: arquivos. **Consequência**: ficha da loja errada. **Fundamento**: manutenção. **Referência competitiva**: não se aplica. **Justificativa**: barato.

### F-039 · P3 · ACRESCENTAR · Comprovado
- **Localização**: `testes-web/dados.js` e `testes-web/telas.js`. **Situação atual**: corrida, matéria, projeto, nota e filme abrem com id de exemplo sem dados (`/projeto/x`, `/casa/filme/1`). **Evidência**: E01-009, E02-009, E02-035, E03-005. **Problema**: o CI confirma que não quebra, mas não o caso cheio. **Solução**: dados de exemplo para cada página com item e um teste de toque para as janelas principais (os 20 fluxos usados nesta auditoria podem virar teste). **Impacto**: médio. **Esforço**: médio. **Confiança**: alta. **Riscos**: tempo de CI. **Prioridade**: P3. **Critério de aceitação**: toda página com `[id]` aberta com um item real da fixture. **Consequência**: quebras como F-001 passam no CI. **Fundamento**: qualidade. **Referência competitiva**: não se aplica. **Justificativa**: F-001 teria sido pego.

### F-040 · P4 · ACRESCENTAR · Hipótese
- **Localização**: sequências de hábitos e tarefas. **Situação atual**: o PWA tinha "dia livre da sequência" (`streak_state`); no app novo não há proteção visível. **Problema**: quebrar a sequência por um dia derruba a motivação (efeito "what the hell"). **Referência competitiva**: Duolingo: o congelamento aumentou 0,38% os ativos diários; 7 dias seguidos = 3,6 vezes mais chance de concluir o curso (blog do Duolingo, 31/01/2022). Finch não pune quem falta (relato de usuário na App Store). **Solução**: 1 dia livre por semana, automático, com aviso. **Fundamento**: aversão à perda, efeito de progresso dotado. **Impacto**: médio. **Esforço**: médio. **Confiança**: média. **Riscos**: pode virar recurso do Plus; cuidado com padrão escuro de culpa. **Prioridade**: P4. **Critério de aceitação**: sequência não zera por um dia, e a pessoa vê por quê. **Arquivo**: `regras/habitos`. **Evidência**: código. **Consequência**: retenção. **Justificativa**: barato e medido.

### F-041 · P4 · INTEGRAR · Hipótese
- **Localização**: Dieta, Rotina, Compras, Hoje. **Situação atual**: a Dieta já põe itens na lista; a Rotina mostra blocos no Hoje. Falta o caminho inverso: comprar o que falta para as refeições da semana com um toque, e lembrar a lista no Hoje do dia do mercado. **Referência competitiva**: AnyList junta receitas, calendário de refeições e lista (anylist.com/premium). **Solução**: linha "Faltam 4 itens para as refeições da semana" no Resumo do Hoje. **Fundamento**: Fogg (gatilho no momento certo). **Impacto**: médio. **Esforço**: médio. **Confiança**: baixa. **Riscos**: mais um item no Hoje (pede ok do Gus). **Prioridade**: P4. **Critério de aceitação**: protótipo aprovado. **Arquivo**: `regras/resumo-hoje.ts`. **Evidência**: inventário. **Consequência**: integração entre módulos. **Justificativa**: diferencial "vida e casa num app só".

### F-042 · P3 · MELHORAR · Comprovado
- **Localização**: várias peças e telas. **Arquivo**: 107 usos de `-5`, `-7`, `-10`, `-14` em margens; `mb-5` em 78 (ex.: `src/components/ui/Etapas.tsx:90`, `ui/Excluir.tsx:29`).
- **Situação atual**: 20 px entre blocos em parte das telas. **Problema**: a régua aprovada (Gus 01/11) é 4 · 8 · 12 · 16 · 24 · 32. **Evidência**: varredura do código. **Consequência**: ritmo vertical irregular entre telas. **Fundamento**: Gestalt (proximidade), padrão do projeto. **Referência competitiva**: Ajustes do iPhone (vãos fixos). **Solução**: trocar por 16 ou 24 conforme o papel; regra no lint. **Justificativa**: consistência barata. **Impacto**: baixo. **Esforço**: baixo. **Confiança**: alta. **Riscos**: mudança visual pequena (correção de padrão, pode ir direto pelo `CLAUDE.md`). **Prioridade**: P3. **Critério de aceitação**: nenhum espaço fora da régua; lint avisa.

### F-043 · P4 · MELHORAR · Comprovado
- **Localização**: Hoje, semana, dia escolhido. **Arquivo**: `src/app/(abas)/index.tsx:536` (`shadowColor: '#3C3C6E'`). **Situação atual**: sombra com cor fixa. **Problema**: regra "nada de cor fixa"; no escuro a sombra não muda. **Evidência**: código. **Consequência**: mínima. **Fundamento**: padrão de tokens. **Referência competitiva**: não se aplica. **Solução**: token de sombra. **Justificativa**: padrão. **Impacto**: baixo. **Esforço**: muito baixo. **Confiança**: alta. **Riscos**: nenhum. **Prioridade**: P4. **Critério de aceitação**: zero cor fixa fora de `src/tema`, logotipos e bordas.

### F-044 · P4 · MELHORAR · Comprovado
- **Localização**: Casa › Para assistir (notas). **Arquivo**: `src/components/casa/Filmes.tsx:221,257,331,388`. **Situação atual**: "★ 4,5" como texto. **Problema**: o padrão é ícone do Lucide; o leitor de tela lê "estrela preta". **Evidência**: código. **Consequência**: pequena inconsistência e leitura estranha. **Fundamento**: padrão de ícones; WCAG 1.1.1. **Referência competitiva**: não se aplica. **Solução**: `Icone` `Star` com rótulo "nota". **Justificativa**: padrão. **Impacto**: baixo. **Esforço**: baixo. **Confiança**: alta. **Riscos**: nenhum. **Prioridade**: P4. **Critério de aceitação**: nenhuma "★" em texto.

## MANTER: o que funciona e deve ficar

| ID | O quê | Por quê | Evidência |
|---|---|---|---|
| M-001 | Fila de gravação offline com Desfazer, selo "Sem internet" e "Entre de novo para enviar" | Nada se perde sem sinal; espera crescente evita sobrecarga; 401 espera a pessoa entrar | `fila.ts`, `SeloRede.tsx` |
| M-002 | Vazios que ensinam no primeiro acesso | Todas as telas do roteiro "novo" dizem o que fazer e oferecem o toque | E01-021, E01-022, PDF 07 |
| M-003 | Tokens com teste de contraste AA | Cada par de cor conferido em `__tests__/tokens.test.ts` | DESIGN-SYSTEM.md |
| M-004 | Papéis de acessibilidade | 223 de 224 `Pressable` com `accessibilityRole`; 269 rótulos | varredura do código |
| M-005 | Excluir o cadastro dentro do app | Atende a Apple 5.1.1(v) | E06-066 |
| M-006 | Entrar com Apple | Atende a Apple 4.8 | E06-003 |
| M-007 | CI que abre todas as telas da web | Nenhuma rota quebra sem dados; 182 prints sem erro e sem rolagem lateral | PDF 01 a 06 |
| M-008 | Cabe em 320, 344 e 375 px | Nenhuma página mais larga que a tela | E07-013 a E07-020 |
| M-009 | Tema escuro | Todas as rotas no escuro em 344 px sem texto ilegível | PDFs, prints pares |
| M-010 | "Esta tela não abriu" com Tentar de novo e Ir para o Hoje | A quebra não deixa a pessoa presa | E04-020 |
