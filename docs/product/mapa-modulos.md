# Mapa dos módulos

> Gerado por `npm run docs:gerar`. Duas visões: as integrações de produto (catálogo, documentadas) e os imports entre módulos (índice, estáticos).

## Integrações de produto

Linha cheia: existe no código. Pontilhada: proposta. O rótulo é o ID em [integracoes.yaml](catalogos/integracoes.yaml).

```mermaid
flowchart LR
  assistente["Mya, a IA do Homya (blocos, conector e chat)"]
  habitos_dieta["Dieta"]
  habitos_treino["Treino e luta"]
  habitos_estudo["Estudo e pomodoro"]
  habitos_saude["Saúde (sono, água, humor, ciclo, jejum, parar de, respirar, peso)"]
  habitos["Hábitos (Pessoal)"]
  remedios["Remédios"]
  agenda["Agenda e compromissos"]
  projetos["Projetos"]
  rotina["Rotina"]
  tarefas["Tarefas"]
  hoje["Hoje"]
  compras["Compras"]
  carro["Carro"]
  dinheiro["Dinheiro"]
  filmes["Filmes e séries"]
  notas["Anotações"]
  gamificacao["Pontos, liga, prêmios, bordas e moedas"]
  casa["Casa"]
  plus["Homya Plus, planos e anúncios"]
  personalizacao["Personalizar e aparência"]
  notificacoes["Avisos e notificações"]
  perfil["Seu perfil, ajustes, conta e ajuda"]
  busca["Criar (+) e busca"]
  sync["Dados, fila offline e sincronização"]
  widgets["Widgets da tela inicial"]
  operacao["Operação (CI, deploy, lojas, backend)"]
  plataforma["Plataformas (iOS, Android, web)"]
  transversal["Transversal (vários módulos)"]
  habitos_dieta -->|I01| compras
  compras -->|I02| dinheiro
  compras -->|I04| habitos_dieta
  compras -->|I05| dinheiro
  habitos -->|I06| tarefas
  tarefas -->|I07| projetos
  projetos -.->|I08| dinheiro
  rotina -->|I09| hoje
  rotina -.->|I10| casa
  tarefas -->|I11| gamificacao
  remedios -->|I12| tarefas
  remedios -.->|I13| compras
  habitos_treino -->|I14| habitos_dieta
  plataforma -.->|I16| habitos
  carro -->|I17| dinheiro
  carro -->|I18| tarefas
  filmes -->|I19| hoje
  notas -->|I20| tarefas
  notas -.->|I21| habitos_estudo
  habitos_saude -->|I23| dinheiro
  habitos -.->|I24| transversal
  casa -.->|I25| tarefas
  personalizacao -->|I26| transversal
  casa -->|I27| transversal
  plus -->|I28| transversal
  sync -->|I29| transversal
  notificacoes -->|I30| transversal
  perfil -->|I31| transversal
  gamificacao -->|I32| plus
  busca -->|I33| transversal
  hoje -->|I34| transversal
  dinheiro -->|I35| compras
  casa -->|I36| tarefas
  rotina -->|I37| transversal
  widgets -->|I38| transversal
  habitos_dieta -->|I39| dinheiro
  filmes -->|I40| operacao
  compras -->|I41| operacao
  agenda -->|I42| plataforma
  tarefas -->|I43| perfil
  assistente -->|I44| operacao
```

## Imports entre módulos (estático)

Quantos imports de arquivos de um módulo (linha) apontam para arquivos de outro (coluna). Só os 12 módulos com mais ligações; o resto em `docs/index/DEPENDENCIES.json` (chave `modulos`).

| de \ para | design-system | habitos | sync | perfil | casa | dinheiro | compras | plus | hoje | assistente | gamificacao | tarefas |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| **design-system** | · |  | 4 | 3 |  |  |  |  | 1 | 1 |  | 1 |
| **habitos** | 77 | · | 12 | 6 | 2 | 2 | 7 | 19 | 9 | 3 |  |  |
| **sync** | 5 | 5 | · | 3 | 3 | 8 | 2 |  | 3 |  | 2 | 2 |
| **perfil** | 107 | 11 | 24 | · | 7 | 4 | 3 | 9 | 2 | 7 | 9 |  |
| **casa** | 73 | 3 | 41 | 16 | · | 5 | 1 | 7 | 7 | 3 | 22 | 6 |
| **dinheiro** | 88 |  | 38 | 10 | 1 | · | 12 | 22 | 12 | 4 |  | 1 |
| **compras** | 73 |  | 27 | 2 | 5 | 5 | · | 11 | 1 | 3 | 1 |  |
| **plus** | 43 |  | 7 | 4 |  | 6 | 1 | · | 1 |  |  |  |
| **hoje** | 16 | 7 | 9 | 3 | 4 | 3 | 2 | 1 | · | 3 | 2 | 3 |
| **assistente** | 46 | 1 | 10 | 2 | 2 | 4 | 1 | 8 | 2 | · |  |  |
| **gamificacao** | 16 |  | 9 | 7 | 12 |  |  | 2 | 1 |  | · |  |
| **tarefas** | 17 | 4 | 6 | 3 | 5 |  | 2 | 4 | 7 |  |  | · |

## Ciclos

Entre arquivos (imports de valor, sem tipos): nenhum.

Entre módulos: 1 ciclo(s); o maior junta 33 módulos (agenda, assistente, auth, busca, carro, casa, compras, design-system, dinheiro, filmes, gamificacao, habitos, habitos.corrida, habitos.dieta, habitos.estudo, habitos.leitura, habitos.saude, habitos.treino, hoje, notas, notificacoes, observabilidade, onboarding, perfil, personalizacao, plus, projetos, remedios, rotina, shell, sync, tarefas, widgets). Motivo principal: `src/dados/dados.tsx` (o provedor de dados de todas as telas) importa regras de quase todos os módulos e quase todos importam ele. Veja [arquitetura/diagnostico.md](arquitetura/diagnostico.md).

