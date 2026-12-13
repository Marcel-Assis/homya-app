# Mapa dos módulos

> Gerado por `npm run docs:gerar`. Duas visões: as integrações de produto (catálogo, documentadas) e os imports entre módulos (índice, estáticos).

## Integrações de produto

Linha cheia: existe no código. Pontilhada: proposta. O rótulo é o ID em [integracoes.yaml](catalogos/integracoes.yaml).

```mermaid
flowchart LR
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
```

## Imports entre módulos (estático)

Quantos imports de arquivos de um módulo (linha) apontam para arquivos de outro (coluna). Só os 12 módulos com mais ligações; o resto em `docs/index/DEPENDENCIES.json` (chave `modulos`).

| de \ para | design-system | dinheiro | sync | habitos | casa | perfil | compras | plus | hoje | assistente | onboarding | gamificacao |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| **design-system** | · |  | 4 |  |  | 3 |  |  | 1 | 2 | 3 | 1 |
| **dinheiro** | 189 | · | 59 |  | 1 | 10 | 19 | 24 | 15 | 5 | 1 |  |
| **sync** | 5 | 8 | · | 7 | 5 | 3 | 4 |  | 3 |  |  | 2 |
| **habitos** | 84 | 2 | 14 | · | 2 | 9 | 7 | 21 | 9 | 3 | 1 |  |
| **casa** | 91 | 6 | 45 | 3 | · | 16 | 3 | 8 | 12 | 4 | 2 | 22 |
| **perfil** | 122 | 4 | 28 | 14 | 7 | · | 3 | 17 | 3 | 7 | 3 | 9 |
| **compras** | 82 | 5 | 30 | 3 | 6 | 2 | · | 12 | 1 | 3 | 1 | 1 |
| **plus** | 63 | 6 | 10 |  |  | 5 | 1 | · | 1 | 1 | 1 |  |
| **hoje** | 38 | 3 | 15 | 8 | 6 | 3 | 4 | 2 | · | 3 | 9 | 3 |
| **assistente** | 41 | 4 | 10 | 1 | 2 | 2 | 1 | 8 | 2 | · |  |  |
| **onboarding** | 30 | 4 | 12 |  | 3 | 2 |  | 1 | 3 |  | · |  |
| **gamificacao** | 16 |  | 9 |  | 12 | 7 |  | 2 | 1 |  |  | · |

## Ciclos

Entre arquivos (imports de valor, sem tipos): nenhum.

Entre módulos: 1 ciclo(s); o maior junta 33 módulos (agenda, assistente, auth, busca, carro, casa, compras, design-system, dinheiro, filmes, gamificacao, habitos, habitos.corrida, habitos.dieta, habitos.estudo, habitos.leitura, habitos.saude, habitos.treino, hoje, notas, notificacoes, observabilidade, onboarding, perfil, personalizacao, plus, projetos, remedios, rotina, shell, sync, tarefas, widgets). Motivo principal: `src/dados/dados.tsx` (o provedor de dados de todas as telas) importa regras de quase todos os módulos e quase todos importam ele. Veja [arquitetura/diagnostico.md](arquitetura/diagnostico.md).

