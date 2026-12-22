# Dois produtos: o Homya (casa) e o app novo de planos

> Rumo do Gus em 22/12/2026 (DEC-M-224). Escolhas de arquitetura, MVP, preço e ordem: **proposta** ([ADR 0010](decisoes/0010-dois-produtos.md)) até o ok do Gus ou do Marcel.
> Versão completa, com a análise crítica e as contas: documento "Homya e o novo app de planos: estratégia da separação" (https://claude.ai/artifact/YTjJyQ9AQeQsxkTfDd2niZ).

## Promessas
| | Homya | App novo (nome a definir) |
|---|---|---|
| Promessa | A casa em dia sem ninguém virar o cobrador | Diga onde quer chegar; o app monta o caminho e ajusta quando a vida muda |
| Para quem | Quem mora junto e quem mora sozinho e quer a casa sob controle | Quem tem um objetivo pessoal e desiste de apps que pedem muito cadastro |
| A IA | Mya: arruma a casa por frase | Motor do produto: entrevista, monta, acompanha e replaneja |
| Assinatura | Por casa | Por pessoa |

**Onde fica uma função:** no Homya se serve para administrar a casa, os recursos ou a convivência (mesmo de uma pessoa só); no app novo se serve a um
objetivo da própria pessoa. Se serve aos dois, um é o dono e o outro recebe por integração, nunca por cópia.

## Destino das funcionalidades (resumo)
| Destino | Funcionalidades |
|---|---|
| Homya | casa, moradores, convites, quem mexe, tarefas da casa e revezamento, compras, nota fiscal, preços, ritmo de compra, Finanças da casa (contas, acerto, orçamento), cardápio e receitas da casa, mural, pets, Liga e pontos, Mya |
| App novo | Planos Pessoais (v183–v188), hábitos pessoais, dieta, treino, corrida, estudo, leitura, saúde, remédios da pessoa, rotina pessoal e escalas, projetos, anotações e listas pessoais, finanças pessoais (depois) |
| Ambos (separados) | agenda, login e conta, Plus e RevenueCat, avisos, widgets, painel do admin, conector MCP, revisões (manhã, fechar o dia, semana) |
| Biblioteca comum (copiar agora, extrair depois) | Homya Seda e peças de `ui`, fila offline e leitura por partes, regras de datas e recorrência, motor de IA (provedores, cota, custo) |
| Integração futura | hábitos em dupla, ingredientes do plano para a lista da casa, disponibilidade para o revezamento, despesas da casa no plano financeiro |
| Congelar ou descontinuar | Carro (congelar), Filmes e séries (descontinuar), funções pessoais novas no Homya (congelar) |

## Regras enquanto a separação não termina
- Nenhuma função pessoal nova no Homya; só correção de erro.
- Nada sai do Homya, das telas ou do banco, até o app novo estar nas lojas. Depois: convite com exportação e importação consentidas; dado da casa nunca vai para o app pessoal.
- O app novo não usa o banco do Homya nem recebe migração nele. Repositório, projeto Supabase e domínio novos só com o ok do Gus ou do Marcel.
- A IA propõe, o código valida e grava: cálculo, recorrência, carga, permissão e conflito nunca dependem da IA.
- Nenhum texto promete criptografia de ponta a ponta ([ADR 0007](decisoes/0007-e2ee-sem-alegacao.md)).

## Fases (proposta)
0. Decidir (ADR 0010). 1. Validar o ciclo do plano com 5 a 10 pessoas (portão: metade segue na semana 3). 2. Fundação do app novo sem IA.
3. IA do ciclo (entrevista, prévia, memória, carga). 4. Acompanhar e replanejar, beta fechado. 5. Lançar com Plus. 6. Ampliar tipos de plano e integrar com o Homya.

## Custo da IA no app novo (estimativa de 22/12)
Haiku 5.5 no dia a dia (R$ 0,01 a 0,03 por vez), Sonnet 5.6 para criar plano (cerca de R$ 1,50) e replanejar grande (cerca de R$ 0,55); assinante típico cerca de
R$ 4,90 por mês sem cache, contra R$ 23,89 líquidos de R$ 29,90. Meta: IA até 15% da receita, com cache, teste do Haiku na criação e uso justo
(3 planos criados, 10 replanejamentos grandes e 300 mensagens por mês no Plus; 1 plano e 20 mensagens no Grátis).
