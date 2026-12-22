# Visão do produto

> Fonte: pedido do Gus de 24/11/2026 (seção 2), CLAUDE.md e as decisões registradas em [decisoes.yaml](catalogos/decisoes.yaml).

## O que o Homya é
Um app para **organizar a vida pessoal e a da casa num lugar só**, substituindo aos poucos os apps separados e as planilhas que a pessoa usa hoje
(lista de compras, controle de gastos, tarefas, hábitos, treino, dieta, agenda…). "Casa" aqui é o lar onde a pessoa mora, sozinha ou com até 6
pessoas: o Homya começa pelo que é **seu** ("o que eu faço agora?") e deixa o que é da casa a um toque.

**Rumo desde 04/12/2026** (DEC-M-019, [ADR 0009](decisoes/0009-foco-na-casa.md)): o foco é quem mora junto organizar a casa (contas e quem paga,
o orçamento do mês no lugar da planilha, tarefas e compras), com a Mya, a IA do Homya, criando e arrumando as coisas por frase no Plus. O lado pessoal fica como está.

**Desde 22/12/2026** (DEC-M-230, [ADR 0010](decisoes/0010-dois-produtos.md)): o Homya vai ficar só com a casa, e a vida pessoal (Planos, hábitos, rotina) vira um app separado.
O destino de cada função e as regras da transição estão em [estrategia-dois-produtos.md](estrategia-dois-produtos.md); nenhuma função pessoal nova entra no Homya.

## Princípios
1. **Profundidade por módulo.** Cada área precisa ser boa o bastante para substituir o app especialista ou a planilha que a pessoa usa
   (as auditorias comparam com os líderes de cada área: [docs/evolution](../evolution/README.md)).
2. **Integração entre módulos.** O valor do Homya está no que um app isolado não faz: a dieta vira lista de compras, a compra vira gasto, o
   gasto do carro vira conta, o hábito põe tarefa no Hoje ([integracoes.yaml](catalogos/integracoes.yaml), [mapa-modulos.md](mapa-modulos.md)).
3. **Personalização sem perder capacidade.** A pessoa esconde o que não usa e reordena o que usa; nada que ela esconde apaga dados ou
   desliga regras ([personalizacoes.yaml](catalogos/personalizacoes.yaml)).
4. **Você primeiro, depois a casa.** Toda tela responde primeiro "o que eu faço agora?".
5. **Funciona sem internet.** Toda gravação passa pela fila local; a tela muda na hora.
6. **Simples para o leigo.** Palavras do dia a dia, uma pergunta por tela, desfazer em vez de confirmar, as 10 heurísticas de Nielsen.

## Domínios e onde estão

| Domínio | Módulo | Estado |
|---|---|---|
| Finanças pessoais e da casa (aba Finanças) | `dinheiro` (bolsos, contas, gastos, renda, plano, guardar e quitar, análises) | implementado |
| Tarefas | `tarefas` | implementado |
| Projetos | `projetos` | implementado |
| Hábitos | `habitos` | implementado |
| Rotina | `rotina` | implementado |
| Agenda | `agenda` | implementado |
| Compras | `compras` | implementado |
| Alimentação | `habitos.dieta` | implementado |
| Musculação e luta | `habitos.treino` | implementado |
| Corrida | `habitos.corrida` | implementado |
| Saúde (sono, água, humor, ciclo, jejum, peso, respirar, parar de) | `habitos.saude`, `remedios` | implementado |
| Estudos | `habitos.estudo` | implementado |
| Leitura | `habitos.leitura` | implementado |
| Veículos | `carro` | implementado |
| Entretenimento | `filmes` | implementado (filmes e séries) |
| Anotações | `notas` | implementado |
| Metas | — | **saiu em 13/11** (Gus): projeto, objetivo de dinheiro e hábito ocupam o lugar |
| Casa (moradores, cômodos, faxina, mural, votos, pontos, liga) | `casa`, `gamificacao` | implementado |
| A Mya, a IA do Homya (cria e arruma por frase, ideias em cada aba, chat) | `assistente` | implementado, só no Plus (DEC-M-062, 069) |

Lista completa: [modulos.yaml](catalogos/modulos.yaml) (39 módulos, incluindo os técnicos).

## Para onde vai
O rumo de produto, UX e crescimento (público inicial, promessa, monetização, funil, prioridades e critérios de sucesso) está em
[estrategia.md](estrategia.md), o filtro de toda funcionalidade nova.
O roadmap de estabilização antes das lojas (R0–R14) e as oportunidades por módulo estão em [roadmap.md](roadmap.md) e [docs/evolution](../evolution/README.md).
Nada do que está em evolução está aprovado só por ter sido sugerido.
