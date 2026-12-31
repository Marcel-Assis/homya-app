# Cobertura semântica dos catálogos

> Gerado por `npm run docs:gerar` a partir dos catálogos. Complementa o [COVERAGE.json](COVERAGE.json), que mede o **estrutural** (cada arquivo, rota, tabela e
> função ligado a uma funcionalidade); aqui se mede o **semântico**: quanto do que cada funcionalidade e integração faz está escrito e conferido no código.

## Critérios

| Estado das regras (`regras_estado`) | Quer dizer | O docs:check exige |
|---|---|---|
| `lido-no-codigo` | as regras foram escritas lendo o corpo do código | toda regra com `evidencia` (arquivo#Símbolo que o índice conhece, teste ou decisão) |
| `parcial` | parte lida no código, parte vinda de decisão, memória ou comentário | ao menos uma regra com evidência; a sem evidência diz de onde veio |
| `nao-verificado` | ninguém leu o código para escrever regras; texto solto, se houver, não foi conferido | nenhuma regra com evidência |
| `nos-filhos` | agrupador (a tela ou a seção): as regras estão nas funcionalidades filhas | existir ao menos uma filha |

Integrações que existem: `verificacao` diz, para `como`, `gatilho`, `falha`, `offline` e `desfazer`, se foi `lido`, `parcial`, `nao-verificado` (campo vazio, o que **não** quer
dizer que o comportamento não existe) ou `nao-se-aplica` (cálculo na tela, sem gravação). Campo escrito exige `lido` ou `parcial`; `nao-verificado` exige o campo vazio.

Módulos priorizados na revisão de 24/11 (completados primeiro): `compras`, `habitos.dieta`, `dinheiro`, `sync`, `auth`, `privacidade`, `habitos.saude`, `plus`. Os outros ficam `nao-verificado` até alguém mexer neles
(regra de [manutencao.md](../product/manutencao.md): quem implementa escreve as regras com evidência no mesmo PR).

## Funcionalidades por módulo

| Módulo | Funcionalidades | Com descrição | Com "onde" | Com plano | Com plataforma | `lido-no-codigo` | `parcial` | `nao-verificado` | `nos-filhos` | Regras com evidência | Regras sem evidência |
|---|---|---|---|---|---|---|---|---|---|---|---|
| **auth** | 1 | 0 | 0 | 0 | 0 | 0 | 1 | 0 | 0 | 9 | 0 |
| **compras** | 27 | 27 | 16 | 5 | 2 | 18 | 2 | 6 | 1 | 72 | 2 |
| **dinheiro** | 32 | 32 | 16 | 4 | 0 | 19 | 5 | 7 | 1 | 78 | 4 |
| **habitos.dieta** | 5 | 1 | 1 | 0 | 0 | 3 | 2 | 0 | 0 | 9 | 2 |
| **habitos.saude** | 7 | 1 | 0 | 0 | 0 | 7 | 0 | 0 | 0 | 12 | 0 |
| **plus** | 4 | 4 | 1 | 0 | 3 | 2 | 0 | 2 | 0 | 28 | 0 |
| **privacidade** | 1 | 0 | 0 | 0 | 0 | 1 | 0 | 0 | 0 | 4 | 0 |
| **sync** | 3 | 2 | 0 | 0 | 1 | 3 | 0 | 0 | 0 | 14 | 0 |
| agenda | 1 | 1 | 1 | 0 | 0 | 0 | 0 | 1 | 0 | 0 | 0 |
| assistente | 7 | 7 | 6 | 0 | 0 | 5 | 0 | 1 | 1 | 81 | 0 |
| busca | 3 | 2 | 1 | 1 | 1 | 1 | 0 | 1 | 1 | 5 | 0 |
| carro | 7 | 5 | 2 | 0 | 0 | 0 | 0 | 6 | 1 | 0 | 0 |
| casa | 16 | 13 | 3 | 0 | 0 | 4 | 0 | 11 | 1 | 14 | 0 |
| design-system | 3 | 3 | 3 | 3 | 3 | 3 | 0 | 0 | 0 | 37 | 0 |
| filmes | 1 | 1 | 1 | 0 | 0 | 0 | 0 | 1 | 0 | 0 | 0 |
| gamificacao | 5 | 5 | 2 | 1 | 1 | 1 | 0 | 3 | 1 | 3 | 0 |
| habitos | 15 | 9 | 8 | 2 | 0 | 6 | 1 | 7 | 1 | 27 | 0 |
| habitos.corrida | 1 | 0 | 0 | 0 | 0 | 0 | 0 | 1 | 0 | 0 | 0 |
| habitos.estudo | 1 | 0 | 0 | 0 | 0 | 0 | 0 | 1 | 0 | 0 | 0 |
| habitos.leitura | 1 | 1 | 0 | 0 | 0 | 0 | 0 | 1 | 0 | 0 | 0 |
| habitos.treino | 2 | 2 | 0 | 0 | 0 | 0 | 0 | 2 | 0 | 0 | 0 |
| hoje | 10 | 9 | 4 | 0 | 1 | 4 | 0 | 6 | 0 | 14 | 0 |
| notas | 1 | 1 | 1 | 0 | 0 | 0 | 0 | 1 | 0 | 0 | 0 |
| notificacoes | 3 | 3 | 2 | 0 | 0 | 2 | 0 | 1 | 0 | 4 | 0 |
| observabilidade | 1 | 0 | 0 | 0 | 0 | 0 | 0 | 1 | 0 | 0 | 0 |
| onboarding | 7 | 5 | 1 | 0 | 0 | 1 | 0 | 5 | 1 | 6 | 0 |
| perfil | 10 | 8 | 5 | 0 | 2 | 4 | 1 | 4 | 1 | 26 | 0 |
| personalizacao | 6 | 4 | 0 | 0 | 0 | 0 | 0 | 6 | 0 | 0 | 0 |
| projetos | 1 | 1 | 1 | 0 | 0 | 0 | 0 | 1 | 0 | 0 | 0 |
| remedios | 2 | 1 | 1 | 0 | 0 | 0 | 0 | 2 | 0 | 0 | 2 |
| rotina | 7 | 2 | 1 | 0 | 0 | 0 | 0 | 7 | 0 | 0 | 1 |
| shell | 1 | 1 | 0 | 0 | 0 | 0 | 0 | 1 | 0 | 0 | 0 |
| tarefas | 10 | 7 | 3 | 1 | 0 | 1 | 0 | 8 | 1 | 2 | 0 |
| widgets | 1 | 1 | 0 | 0 | 1 | 0 | 0 | 1 | 0 | 0 | 0 |
| **Total** | 203 | 159 | 80 | 17 | 15 | 85 | 12 | 95 | 11 | 445 | 11 |

Plano e plataforma vazios valem "todos" e "todas" (o esquema em docs/product/funcionalidades.md: só se escreve quando não vale em todos); só a exceção se escreve, então contagem baixa nessas colunas não é falta.

Nos módulos priorizados: 55 de 80 funcionalidades com regras lidas no código (ou agrupadoras), 10 parciais e
15 não verificadas: `compras.ritmo`, `compras.lista.emcasa`, `compras.mercado.escolher`, `compras.codigodebarras`, `compras.historico`, `compras.precos.compartilhar`, `dinheiro.conferir`, `dinheiro.cotacoes`, `dinheiro.dividas-rota`, `dinheiro.caminho`, `dinheiro.checkup`, `dinheiro.parcelas-cartao`, `dinheiro.coach-negociar`, `plus.anuncios`, `plus.video`.

## Integrações (existentes)

36 integrações existentes de 43 (as outras são propostas).

| Campo | `lido` | `parcial` | `nao-verificado` | `nao-se-aplica` |
|---|---|---|---|---|
| como | 36 | 0 | 0 | 0 |
| gatilho | 2 | 0 | 34 | 0 |
| falha | 6 | 0 | 26 | 4 |
| offline | 6 | 0 | 26 | 4 |
| desfazer | 3 | 2 | 27 | 4 |

Lidas em falha, offline e desfazer: `I03`, `I04`, `I05`, `I14`, `I22`, `I23`, `I29`.

