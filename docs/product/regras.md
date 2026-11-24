# Regras de negócio

As regras não ficam num documento só: cada uma mora **perto da funcionalidade**, para ser lida junto do código.

| Onde | O quê |
|---|---|
| campo `regras` de cada funcionalidade ([catálogo](catalogos/funcionalidades/)) | a regra em uma frase e o símbolo que a aplica |
| [modulos/](modulos/) | as regras do módulo reunidas (gerado) |
| `src/dados/regras/` | o código puro das regras, testado em `__tests__/` |
| banco ([banco.md](banco.md)) | o que o banco garante (RLS, CHECK, RPC, gatilhos, cron): **regra de banco nunca fica só no app** |
| [decisoes.yaml](catalogos/decisoes.yaml) | por que a regra é assim, quem decidiu e quando |

Regras transversais (valem em todo módulo): toda gravação pela fila; o que é pessoal não entra no que a casa vê; escrita sensível só por RPC;
o banco confere o limite do plano; excluir com Desfazer; datas no fuso da pessoa (`lib/datas`).
