# Pré-lançamento: o que precisa estar pronto

Lista curta para decidir o lançamento. Detalhe de cada item em `FINDINGS.md`.

## Indispensável antes de enviar às lojas (P0)

| # | O quê | Achado | Esforço | Quem |
|---|---|---|---|---|
| 1 | Corrigir a quebra ao abrir um item das Compras sem preço por mercado, com teste | F-001 | uma linha + teste | thread |
| 2 | Recuperar senha de ponta a ponta (link, tela de nova senha, app abre o link) | F-002 | baixo a médio | thread; teste no TestFlight |
| 3 | Ficha das lojas e respostas de privacidade iguais ao app (anúncios, compras no app, dados do AdMob, RevenueCat e Sentry; promocional sem o Anotar; caminho de excluir o cadastro) | F-003 | texto | thread escreve; Gus ou Marcel enviam nas lojas |

## Resolver antes de lançar (P1)

| # | O quê | Achado | Esforço | Quem |
|---|---|---|---|---|
| 4 | ID real do AdMob no Android, ou anúncios desligados no Android | F-004 | baixo | Gus ou Marcel no AdMob |
| 5 | Barra de verba e limite estourados em vermelho | F-005 | baixo | thread (correção) |
| 6 | Mesmo bolso e mesmos números em todas as páginas de Dinheiro | F-006 | médio | thread; ok do Gus no print |
| 7 | Textos do Plus que prometem aviso de teste e cancelar no site | F-007 | baixo | thread |
| 8 | Decidir o Plus na web depois do lançamento | F-008 | decisão | Gus |
| 9 | Rebaixar um adulto pede confirmação e avisa a pessoa | F-009 | baixo | thread; ok do Gus |
| 10 | Testar letra grande do sistema no simulador | F-010 | médio | thread com aparelho ou simulador |
| 11 | Consentimento para ciclo, humor e remédios; política atualizada | F-011 | baixo | thread + leitura jurídica |
| 12 | Sentry recebendo os erros da web e do app, com alerta | F-012 | baixo | thread |

## Roteiro de teste no aparelho (BLOQUEADO aqui, 15 a 30 minutos no TestFlight e no Play interno)

1. Instalar, entrar com Apple, com Google e com e-mail; pedir nova senha e definir.
2. Criar casa, convidar pelo link num segundo aparelho, entrar.
3. Concluir tarefa deslizando e tocando; arrastar para ordenar; voltar do Android.
4. Abrir campos com o teclado em janelas (Concluir aparece; nada fica atrás do teclado).
5. Letra do sistema no maior tamanho: Hoje, Tarefas, Compras, Dinheiro, Seu perfil.
6. VoiceOver e TalkBack: concluir uma tarefa e adicionar um item.
7. Comprar o Plus na conta de teste, cancelar, ver o Grátis voltar; restaurar compra.
8. Grátis depois de 7 dias com anúncio de teste em cada aba.
9. Receber push de lembrete e de pedido da casa.
10. Ler código de barras e nota fiscal.
11. Modo avião: criar, editar, excluir e desfazer; voltar a internet e conferir no outro aparelho.

## Pode ficar para depois do lançamento

P2 (primeiras semanas): F-013 a F-028 (dependente, sair com fila, Ajuda e Novidades, + sobre valores, Tarefas mais simples, "Em dia", Análises no Grátis,
compartilhar preços, avisos de segurança do banco, posição do anúncio, moedas no Grátis, funil e convite, conflito entre moradores, item que não existe).
P3 e P4: F-029 a F-044. A ordem sugerida está em `ROADMAP.md`.

## Critério de "pronto para lançar"

- Os 3 itens P0 feitos e conferidos no aparelho.
- Os itens P1 feitos ou com decisão escrita do Gus (8 e 10 podem ser decisão).
- Roteiro de teste no aparelho passado sem quebra.
- CI verde (tipos, lint, 936 testes e telas da web).
