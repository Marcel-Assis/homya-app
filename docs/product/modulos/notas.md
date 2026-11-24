# Anotações (`notas`)

> Gerado por `npm run docs:gerar` a partir de [modulos.yaml](../catalogos/modulos.yaml), dos catálogos e do índice do código (main conferida: 35ebd24). Só o trecho "Notas" é escrito à mão.

Palavras que levam aqui: anotação, anotações, nota, notas, ideia, lembrete, checklist, pasta, notes. Consulta rápida: `npm run context -- notas`.

## Notas (escritas à mão)

<!-- manual -->
_Sem notas escritas à mão ainda. O que vale a pena dizer aqui: o porquê das regras, o que costuma dar errado, o que a pessoa espera._
<!-- /manual -->

## Funcionalidades (1)

Catálogo: [casa.yaml](../catalogos/funcionalidades/casa.yaml). Estado = o que existe no código; validação = o que comprova.

| ID | Nome | Onde | Estado | Plano / plataforma |
|---|---|---|---|---|
| `notas` | Anotações | + › Anotação; Pessoal › Anotações (/notas, /nota/[id]) | implementada | todos |

### O que cada uma faz

- **Anotações** (`notas`): Anotações da casa e só suas, com pasta, vence em, lembrete, itens e transformar em tarefa. _Também: nota, anotação, lembrete, bloco de notas._

### Regras

Estado das regras das 1 funcionalidades: 1 nao-verificado (critérios em [cobertura-semantica.md](../../controle/cobertura-semantica.md)).

## Integrações (2)

| ID | De → para | Estado | Como |
|---|---|---|---|
| `I20` | notas → tarefas | existente | paraTarefa cria a tarefa (com passos dos itens) e liga a nota a ela. |
| `I21` | notas → habitos.estudo | proposta | referência estável; exportação; sem duplicar sessões |

## Código (8 arquivos, 1341 linhas)

Leia só o trecho: as linhas de cada símbolo estão no índice (`npm run context -- <arquivo>`).

| Arquivo | Linhas | Resumo | Símbolos exportados |
|---|---|---|---|
| `src/components/casa/Notas.tsx` | 770 | Anotações, como js/notas.js do PWA, numa página (Gus, 25/10), na raiz (/notas): | origemDas, PaginaNotas, PaginaDaNota, LinhaNota |
| `src/dados/regras/notas.ts` | 272 | As anotações da casa, sem tela e sem rede (testado em __tests__/notas.test.ts), como js/notas.js do PWA. | NOTA_MAX, PASTA_MAX, ITENS_MAX, PASTA_CASA, VENCE_LOGO, VENCE_HOJE, tituloDa, restoDa, itensDa, quandoMudou, separarNota, juntarNota, pastasDe, pastaNova, text… |
| `src/dados/regras/paginaDaNota.ts` | 168 | A página da NFC-e (consulta pública da Sefaz) lida no próprio celular. | lerPaginaDaNota, proximoEndereco, HTTP_LIBERADO, doGoverno, notaPeloCelular, paginaBloqueada, passoDaPagina |
| `src/dados/notas.ts` | 101 | As gravações das Anotações, como noteCommit, notearch, notedel e noteto do PWA (js/notas.js): | useNotas |
| `src/app/(abas)/casa/nota/[id].tsx` | 11 | o endereço antigo da anotação (antes de ir para a raiz, 26/10): |  |
| `src/app/(abas)/casa/notas.tsx` | 8 | o endereço antigo das Anotações (antes de irem para a raiz, 26/10): | NotasAntigas |
| `src/app/(abas)/nota/[id].tsx` | 6 | a anotação (a página está em src/components/casa/Notas.tsx) |  |
| `src/app/(abas)/notas.tsx` | 5 | Anotações (a página está em src/components/casa/Notas.tsx): |  |

## Banco (o que o código deste módulo lê e grava)

Tabelas: `notes` (altera, exclui, insere), `tasks` (exclui, insere).

Regras de linha (RLS), gatilhos e agendamentos: [banco.md](../banco.md).

## Testes

`__tests__/ligacoes.test.tsx`, `__tests__/notas.test.ts`, `__tests__/paginaDaNota.test.ts`, `__tests__/r1-privacidade.test.ts`. Rodar: `npx jest __tests__/ligacoes.test.tsx __tests__/notas.test.ts __tests__/paginaDaNota.test.ts __tests__/r1-privacidade.test.ts`.

## Problemas conhecidos (3, das auditorias de 24/11)

Estado na main conferido em 35ebd24. Validação = resultado do Codex (FINDING-RESULTS). Nada aqui foi corrigido por esta documentação.

| ID | Prioridade | Estado | Validação | Resumo |
|---|---|---|---|---|
| `IA-061` | P0 | corrigido | Bloqueado no backend | IA-061 — P0 condicional, alta estática — dados/notas.ts 85–103 paraTarefa private=!!n.private && dados.membros.length>1. Nota privada de pessoa sozinha gera ta… |
| `IA-062` | P1 | aberto | Pendente | IA-062 — P1, risco de integridade — Notas.tsx 171–204: ao sair com erro em lembrete/vencimento, avisa que não salvou e permite sair; não há persistência explíc… |
| `IA-067` | P2 | aberto | Pendente | IA-067 — P2, alta — dados/notas.ts 85–103 paraTarefa gera novo ID e opts:null, não grava vínculo de origem; repetir ação pode criar duplicatas e mudanças no ch… |

## Oportunidades de evolução (4)

Estados: em análise 4. Nada aqui está aprovado só por estar listado. Arquivo: [notas.yaml](../../evolution/oportunidades/notas.yaml).

- `EVO-04AVEICULO-002` [em análise] - R060/R061, J078/J088: Notas.tsx, dados/notas.ts, regras/notas.ts (trechos); criar/editar/sair, checklist,…
- `EVO-IA-061` [em análise; P0] Resolver IA-061: dados/notas.ts 85–103 paraTarefa private=!!n.private && dados.membros.length>1. Nota privada de pessoa sozinha gera…
- `EVO-IA-062` [em análise; P1] Resolver IA-062: Notas.tsx 171–204: ao sair com erro em lembrete/vencimento, avisa que não salvou e permite sair; não há persistência…
- `EVO-IA-067` [em análise; P2] Resolver IA-067: dados/notas.ts 85–103 paraTarefa gera novo ID e opts:null, não grava vínculo de origem; repetir ação pode criar…
