# VALIDATION-RESULTS — primeira execução isolada

Data 2026-11-24. Base 35ebd247863ca21dfb2acd26e37479aede6a43ea.

As funções foram extraídas do código original obtido no GitHub, removendo manualmente somente anotações TypeScript/imports/exports para execução JS. Dependências de rede, armazenamento, temporizadores, NetInfo e tabelasDaOp simuladas; biblioteca com TextEncoder equivalente restrito a ASCII. Sem Jest, React Native, API ou banco real. Primeiro ensaio interrompido por TextEncoder indisponível; repetido com fixture ASCII e encoder restrito. Não é teste ponta a ponta e não certifica gate. Nenhum código funcional alterado.

## Evidências

```json
{
  "sources": [
    "3d9a0ed7f22045d1c5129f314a2cfceab14ee037",
    "58f9c5a40ecbcc13523f472a254ecde9b8c57065",
    "6b8062df78935bccc07ce77db9ce900cd34a15b1",
    "c5514af1515dd764493d0d0784e48564dc116318"
  ],
  "method": "Original source fetched at pinned base; manual type/import/export stripping, injected mocks; ASCII-only equivalent encoder for library; no RN/Supabase/Jest runtime",
  "outputs": [
    {
      "id": "IA-079",
      "expected": "second patch remains or sent",
      "actual": {
        "sent": [
          {
            "kind": "patch",
            "t": "tasks",
            "p": {
              "title": "2"
            },
            "m": {
              "id": "t"
            }
          }
        ],
        "pending": 0,
        "stored": null
      },
      "reproduced": true
    },
    {
      "id": "IA-078",
      "expected": "B operation survives A acknowledgement",
      "actual": {
        "sent": [
          {
            "kind": "patch",
            "t": "tasks",
            "p": {
              "title": "A"
            },
            "m": {
              "id": "a"
            }
          }
        ],
        "storedB": null,
        "pending": 0
      },
      "reproduced": true
    },
    {
      "id": "IA-080",
      "expected": "recusal callback",
      "actual": {
        "refusals": 0,
        "pending": 0
      },
      "reproduced": true
    },
    {
      "id": "IA-081",
      "expected": "storage failure distinguished",
      "actual": {
        "stored": false,
        "state": {
          "pendentes": 1,
          "semRede": false,
          "semLogin": false
        },
        "refusals": 0
      },
      "reproduced": true
    },
    {
      "id": "control",
      "actual": {
        "combined": [
          {
            "t": "tasks",
            "m": {
              "id": "t"
            },
            "casa": "c",
            "em": "now",
            "patch": {
              "a": 1,
              "b": 2
            }
          }
        ],
        "desfecho409": "recusada",
        "desfecho401": "sem-login",
        "desfecho503": "sem-rede"
      },
      "pass": true
    },
    {
      "id": "IA-039",
      "expected": 70,
      "actual": {
        "books": 34,
        "bytes": 1654,
        "firstId": "b36"
      },
      "reproduced": true
    },
    {
      "id": "IA-098",
      "expected": "offer existence alone cannot establish user eligibility",
      "actual": {
        "offer": true,
        "eligibilityInput": "not part of function"
      },
      "reproduced": "predicate only; real purchase not tested"
    }
  ]
}
```

## Interpretação
IA-078, 079, 080 e 081 reproduzidos no módulo fila.ts com mocks, além de IA-039 no corpo de cfgDosLivros. O controle de compactação antes do envio passou e desfecho(409,true) isolado devolve recusada, demonstrando que o desvio vem da função enviar. IA-098 somente confirmação do predicado, elegibilidade real e pagamento pendentes. Não afirmar exposição entre contas ou perda real em produção. Próximo: portar casos para Jest com mocks reais do projeto, preservar regressões e executar todos os gates em ambiente isolado. 
