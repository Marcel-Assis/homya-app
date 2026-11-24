# Rastro de `main:docs/audit/FINAL-REPORT.md`

Autor: Claude (auditoria de lançamento, PR #227). Branches que têm o arquivo: docs/independent-audit, audit/independent-validation, fix/ia-001-compras-sem-preco, audit/operacao-ci-cd, audit/backend-r0-r1, claude/project-thread-jxnte6, main.

| Linha | Tipo | Trecho | Destino |
|---|---|---|---|
| 3 | paragrafo | 24/11/2026 · app novo do Homya (`homya-app`), web em homya.app e builds das lojas. Documentos: `INVENTORY.md` (o que existe), `COVERAGE.md`… | EVO-CFINALREPOR-001 |
| 10 | paragrafo | O Homya está maduro no desenho e na engenharia, mas **não está pronto para as lojas hoje**: há uma quebra em Compras que já acontece em… | sem proposta: contexto, evidência ou método (sem ação proposta) |
| 17 | tabela | ¦ Usabilidade ¦ 4 ¦ uma pergunta por tela, vazios que ensinam, Desfazer em tudo; Tarefas e Dinheiro com camadas e números que confundem ¦ | sem proposta: contexto, evidência ou método (sem ação proposta) |
| 18 | tabela | ¦ Interface e design system ¦ 4 ¦ tokens com AA testado, régua de espaço, Lucide, tema escuro sólido; pequenas fugas (20 px, sombra fixa) ¦ | sem proposta: contexto, evidência ou método (sem ação proposta) |
| 19 | tabela | ¦ Experiência e microcopy ¦ 4 ¦ linguagem do dia a dia; textos antigos na Ajuda e promessas do Plus sem lastro ¦ | sem proposta: contexto, evidência ou método (sem ação proposta) |
| 20 | tabela | ¦ Interação ¦ 4 ¦ retorno ao concluir, gestos com rolagem primeiro; nativo ainda não conferido no aparelho ¦ | sem proposta: contexto, evidência ou método (sem ação proposta) |
| 21 | tabela | ¦ Acessibilidade ¦ 3 ¦ papéis e rótulos quase completos; letra grande e leitor de tela reais não testados ¦ | sem proposta: contexto, evidência ou método (sem ação proposta) |
| 22 | tabela | ¦ Comportamento e retenção ¦ 3 ¦ anéis, ligas, Dia fechado; sequência sem rede de proteção e sem funil medido ¦ | sem proposta: contexto, evidência ou método (sem ação proposta) |
| 23 | tabela | ¦ Performance percebida ¦ 4 ¦ abre com a cópia do aparelho, fila offline; conexão lenta não simulada ¦ | sem proposta: contexto, evidência ou método (sem ação proposta) |
| 24 | tabela | ¦ Produto e integração ¦ 4 ¦ o diferencial é real: compras viram gasto, rotina organiza o Hoje, remédios viram tarefas ¦ | sem proposta: contexto, evidência ou método (sem ação proposta) |
| 25 | tabela | ¦ Monetização ¦ 2 ¦ Plus bem desenhado no papel, mas sem nenhuma assinatura, web liberada, textos de teste e cancelamento errados, Android… | sem proposta: contexto, evidência ou método (sem ação proposta) |
| 26 | tabela | ¦ Confiabilidade e operação ¦ 3 ¦ CI forte (936 testes, todas as telas), mas uma quebra passou 3 semanas e o Sentry não mostra erros reais ¦ | sem proposta: contexto, evidência ou método (sem ação proposta) |
| 30 | item | - **Lojas**: bloqueada pelos P0 (F-001, F-002, F-003). Com eles e os P1 resolvidos, pronta. | sem proposta: contexto, evidência ou método (sem ação proposta) |
| 31 | item | - **Venda do Plus**: preço de R$ 119,90/ano fica entre o Mobills (R$ 99,90) e o Organizze (R$ 359,90), acima de apps de lista (AnyList US$… | sem proposta: contexto, evidência ou método (sem ação proposta) |
| 33 | item | - **Crescimento**: depende do segundo morador; hoje 10 de 28 casas têm mais de uma pessoa e nada incentiva o convite (F-026). | sem proposta: contexto, evidência ou método (sem ação proposta) |
| 34 | item | - **Base atual**: 40 cadastros e 4 pessoas ativas na semana. O lançamento é, na prática, o primeiro contato com o público. | sem proposta: contexto, evidência ou método (sem ação proposta) |
| 38 | item | 1. **Vida pessoal e casa num lugar só**, com um Hoje que junta rotina, tarefas, remédios, contas e compras numa linha do tempo. | sem proposta: contexto, evidência ou método (sem ação proposta) |
| 39 | item | 2. **Integração de verdade entre módulos**: compra → preço → gasto → plano; dieta → lista; hábito → tarefas; tarefa → pontos → liga. | sem proposta: contexto, evidência ou método (sem ação proposta) |
| 40 | item | 3. **Funciona sem internet** com Desfazer em tudo: raro em apps brasileiros de casa e finanças. | sem proposta: contexto, evidência ou método (sem ação proposta) |
| 41 | item | 4. **Liga entre casas pela média por morador**, justa para quem mora sozinho. | sem proposta: contexto, evidência ou método (sem ação proposta) |
| 42 | item | 5. **Cuidado com acessibilidade e contraste** testado no código. | sem proposta: contexto, evidência ou método (sem ação proposta) |
| 46 | item | 1. Confiabilidade percebida: uma quebra no fluxo mais usado de Compras (F-001) e números de Dinheiro que mudam entre páginas (F-006). | sem proposta: contexto, evidência ou método (sem ação proposta) |
| 47 | item | 2. Recuperação de acesso incompleta (F-002). | sem proposta: contexto, evidência ou método (sem ação proposta) |
| 48 | item | 3. Monetização sem validação e com textos que prometem o que não existe (F-007, F-008). | sem proposta: contexto, evidência ou método (sem ação proposta) |
| 49 | item | 4. Observabilidade: erros sem alerta (F-012) e funil sem medida (F-026). | sem proposta: contexto, evidência ou método (sem ação proposta) |
| 50 | item | 5. Partes nativas não testadas (letra grande, leitor de tela, compra, push, gestos). | sem proposta: contexto, evidência ou método (sem ação proposta) |
| 54 | item | 1. Plus da casa, anual primeiro (referência Cozi Gold, "uma assinatura cobre a família"). | sem proposta: contexto, evidência ou método (sem ação proposta) |
| 55 | item | 2. Convite do segundo morador como momento central da ativação. | sem proposta: contexto, evidência ou método (sem ação proposta) |
| 56 | item | 3. Dia livre da sequência (efeito medido pelo Duolingo). | sem proposta: contexto, evidência ou método (sem ação proposta) |
| 57 | item | 4. Mostrar no Grátis o valor do mês antes de pedir o Plus (Análises do mês abertas). | EVO-CFINALREPOR-002 |
| 58 | item | 5. Mensagem de lançamento centrada na integração, não em cada função. | sem proposta: contexto, evidência ou método (sem ação proposta) |
| 62 | paragrafo | Avaliado sem compromisso com as decisões anteriores (do Gus e do próprio Claude), o ponto central é de produto, não de tela: **o Homya faz… | EVO-CFINALREPOR-003 |
| 66 | item | 1. **Escolher o centro**: a casa que divide o trabalho (tarefas, compras, contas), com a vida pessoal como camada enxuta (P-01). | sem proposta: contexto, evidência ou método (sem ação proposta) |
| 67 | item | 2. **Navegação pela intenção**: Hoje · Tarefas · Compras · Dinheiro · Casa, com "Só eu" como filtro (P-02). | sem proposta: contexto, evidência ou método (sem ação proposta) |
| 68 | item | 3. **Um placar só**, o da casa; liga entre casas só com base grande; moedas e vídeo premiado em pausa (P-03). | sem proposta: contexto, evidência ou método (sem ação proposta) |
| 69 | item | 4. **Plus da casa, anual em destaque, 14 dias de teste e sem anúncios no lançamento** (P-04). | sem proposta: contexto, evidência ou método (sem ação proposta) |
| 70 | item | 5. **O Anotar de volta** como entrada universal; com IA, como diferencial do Plus (P-05). | sem proposta: contexto, evidência ou método (sem ação proposta) |
| 71 | item | 6. **Hoje em três blocos** para quem não vive por horário (P-06); **sem Prévia**, com um próximo passo por vez e o convite em primeiro… | sem proposta: contexto, evidência ou método (sem ação proposta) |
| 73 | paragrafo | Essas propostas contrariam decisões registradas no `CLAUDE.md` (menu de 16/11, ligas e moedas de 01/11, anúncios de 01/11, Criar sem texto… | EVO-CFINALREPOR-004 |
| 79 | paragrafo | Cada achado P0 e P1 foi questionado. O que mudou depois da revisão: | sem proposta: contexto, evidência ou método (sem ação proposta) |
| 83 | tabela | ¦ F-001 ¦ É só a fixture? ¦ Não: o mesmo erro está no `client_errors` de produção (14/11) e a condição no código é clara ¦ | EVO-F-001 |
| 84 | tabela | ¦ F-002 ¦ Há outra tela de nova senha? ¦ Só a `JanelaSenha` dentro do perfil, que exige estar logado; nada trata o evento de recuperação ¦ | EVO-F-002 |
| 85 | tabela | ¦ F-003 ¦ A ficha foi atualizada em outro lugar? ¦ `lojas/ficha.md` é a fonte usada; o texto real nas lojas não foi aberto (pode estar… | EVO-F-003 |
| 86 | tabela | ¦ F-006 ¦ É erro ou filtro? ¦ É filtro escondido: a capa usa Pessoal e Gastos usa Tudo; o número da página Grátis (R$ 4.055,35) pode ser só… | EVO-F-006 |
| 87 | tabela | ¦ F-008 ¦ Contraria decisão do Gus? ¦ Sim; por isso fica como pergunta com data, não como mudança ¦ | EVO-F-008 |
| 88 | tabela | ¦ F-012 ¦ O Sentry pode estar filtrando? ¦ Possível; confiança média ¦ | EVO-F-012 |
| 89 | tabela | ¦ F-020 ¦ "Constância" era o problema? ¦ Não: "Constância" é nome de título e etapa da casa; o problema real é "Sequência" com dois… | EVO-F-020 |
| 90 | tabela | ¦ F-017 ¦ Tarefas tem valor sob o +? ¦ Não no print; o caso confirmado é Cômodo, Carro, Dieta e Categoria. Texto corrigido ¦ | EVO-F-017 |
| 91 | tabela | ¦ F-024 e F-033 ¦ São decisões do Gus? ¦ Sim; ficaram como INVESTIGAR com o motivo ¦ | EVO-F-024 |
| 93 | paragrafo | Limites desta auditoria: tudo foi visto na web, sem internet, com dados de exemplo; nada foi escrito no banco de produção; o comportamento… | sem proposta: contexto, evidência ou método (sem ação proposta) |
| 98 | paragrafo | Não lançar nesta semana. Resolver os 3 P0 (poucos dias), os P1 que são texto e configuração (F-004, F-005, F-007, F-011, F-012) e passar o… | EVO-CFINALREPOR-005 |
