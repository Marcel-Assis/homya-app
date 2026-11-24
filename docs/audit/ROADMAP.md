# Roteiro sugerido

Ordem por impacto e esforço. Itens com mudança de layout precisam do print e do ok do Gus antes de ir para a `main`.

## Agora: antes de enviar às lojas (1 a 2 semanas)

1. F-001 quebra em Compras (correção + teste) e F-039 dados de exemplo no CI para que quebras assim apareçam.
2. F-012 Sentry com alerta, para o lançamento não ficar cego.
3. F-002 recuperar senha.
4. F-003 ficha das lojas e privacidade; F-038 corrigir a documentação do AdMob.
5. F-004 AdMob no Android.
6. F-005 barra de limite; F-007 textos do Plus.
7. F-009 confirmar ao rebaixar um adulto; F-011 consentimento de saúde.
8. F-006 números de Dinheiro (print para o Gus).
9. Decisões do Gus: F-008 (Plus na web), F-024 (posição do anúncio), F-033 (padrão "O Homya mostra primeiro").
10. Roteiro de teste no aparelho (`PRE-LAUNCH.md`) e F-010 letra grande.

## Logo depois (primeiras 4 semanas)

- F-026 eventos de funil e painel; convite com recompensa simbólica.
- F-016 Ajuda e Novidades; F-013 e F-014 dependente; F-015 sair com fila; F-023 segurança do banco.
- F-017 espaço do +; F-018 Tarefas mais simples (print); F-019 "Em dia" único; F-021 Análises do mês no Grátis; F-022 compartilhar preços por escolha; F-025 moedas no Grátis; F-028 item que não existe.

## Próximo ciclo

- F-027 conflito entre moradores; F-030 rodapé do Mercado; F-031 Personalizar com lista única; F-032 Novo bolso; F-020 e F-029 vocabulário; F-034 rotas repetidas; F-035 Prévia sem internet; F-036 e F-037 textos; F-042 régua de espaço.

## Ideias para depois (P4)

- F-040 dia livre da sequência (Duolingo: +0,38% de ativos diários com o congelamento).
- F-041 compras a partir das refeições da semana.
- F-043 token de sombra; F-044 ícone de nota em Filmes.
- Plus da casa (um paga, todos usam), como o Cozi Gold; plano anual primeiro na venda.
- "Enquanto você estava fora" para quem volta depois de parar (bloco novo no Hoje: pede ok do Gus).
- Perfil de criança com recompensas da casa (OurHome), quando houver famílias usando dependentes.

## Como medir

| Métrica | Hoje | Alvo depois do lançamento |
|---|---|---|
| Ativos em 7 dias / ativos em 30 dias | 4 / 15 (27%) | acima de 40% |
| Casas com 2 ou mais moradores | 10 de 28 (36%) | acima de 50% |
| Cadastro → casa → primeira tarefa → segundo morador | sem medida | medido por semana (F-026) |
| Erros de tela por semana | só no `client_errors` | no Sentry, com alerta, perto de zero |
| Grátis → Plus em 35 dias | sem assinaturas | referência freemium: 2,1% (RevenueCat 2026) |
