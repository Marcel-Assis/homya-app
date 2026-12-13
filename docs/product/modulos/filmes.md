# Filmes e séries (`filmes`)

> Gerado por `npm run docs:gerar` a partir de [modulos.yaml](../catalogos/modulos.yaml), dos catálogos e do índice do código (main conferida: 35ebd24). Só o trecho "Notas" é escrito à mão.

Palavras que levam aqui: filme, filmes, série, séries, assistir, para assistir, sessão, nota do filme, tmdb, movies. Consulta rápida: `npm run context -- filmes`.

## Notas (escritas à mão)

<!-- manual -->
_Sem notas escritas à mão ainda. O que vale a pena dizer aqui: o porquê das regras, o que costuma dar errado, o que a pessoa espera._
<!-- /manual -->

## Funcionalidades (1)

Catálogo: [casa.yaml](../catalogos/funcionalidades/casa.yaml). Estado = o que existe no código; validação = o que comprova.

| ID | Nome | Onde | Estado | Plano / plataforma |
|---|---|---|---|---|
| `filmes` | Para assistir (filmes e séries) | Casa › Para assistir (/casa/filmes, /casa/filme/[id]) | implementada | todos |

### O que cada uma faz

- **Para assistir (filmes e séries)** (`filmes`): Busca no TMDB, lista para ver, sessões com quem vai, notas de cada um. _Também: filme, série, cinema, tmdb._

### Regras

Estado das regras das 1 funcionalidades: 1 nao-verificado (critérios em [cobertura-semantica.md](../../controle/cobertura-semantica.md)).

## Integrações (2)

| ID | De → para | Estado | Como |
|---|---|---|---|
| `I19` | filmes → hoje | existente | A sessão marcada (quando, quem vai) aparece no Hoje (filmesNoHoje). |
| `I40` | filmes → operacao | existente | A busca de filmes e séries chama a função filmes no banco (Edge Function), que fala com o TMDB. |

## Código (5 arquivos, 801 linhas)

Leia só o trecho: as linhas de cada símbolo estão no índice (`npm run context -- <arquivo>`).

| Arquivo | Linhas | Resumo | Símbolos exportados |
|---|---|---|---|
| `src/components/casa/Filmes.tsx` | 507 | Casa › Para assistir (era Filmes; Gus 10/11: | PaginaFilmes, PaginaDoFilme |
| `src/dados/regras/filmes.ts` | 161 | Os filmes da casa, sem tela e sem rede (testado em __tests__/filmes.test.ts): | GENEROS, DEPOIS_DA_SESSAO, TIPOS, nomeDoTipo, pessoasDo, minhaParte, quemViu, quemVai, media, textoDaMedia, proximas, passadas, semMinhaNota, quando, historico… |
| `src/dados/filmes.ts` | 122 | As gravações dos Filmes da casa: | useFilmes |
| `src/app/(abas)/casa/filme/[id].tsx` | 6 | Casa › Filmes › o filme (a página está em src/components/casa/Filmes.tsx) |  |
| `src/app/(abas)/casa/filmes.tsx` | 5 | Casa › Filmes (a página está em src/components/casa/Filmes.tsx) |  |

## Banco (o que o código deste módulo lê e grava)

Tabelas: `movie_people` (insere), `movies` (altera, exclui, insere).

Regras de linha (RLS), gatilhos e agendamentos: [banco.md](../banco.md).

## Testes

`__tests__/filmes.test.ts`, `__tests__/homya2-blocos.test.ts`, `__tests__/paginas-casa.test.ts`. Rodar: `npx jest __tests__/filmes.test.ts __tests__/homya2-blocos.test.ts __tests__/paginas-casa.test.ts`.

## Problemas conhecidos (4, das auditorias de 24/11)

Estado na main conferido em 35ebd24. Validação = resultado do Codex (FINDING-RESULTS). Nada aqui foi corrigido por esta documentação.

| ID | Prioridade | Estado | Validação | Resumo |
|---|---|---|---|---|
| `F-028` | P2 | parcial | Pendente | Página de item que não existe diz "foi excluído" |
| `IA-060` | P2 | aberto | Pendente | IA-060 — P2, alta — regras/filmes.ts 154–160 marcarVisto presume que quem confirmou going assistiu; dados/filmes.ts 83–98. Confirmar presentes efetivos e horár… |
| `IA-063` | P2 | aberto | Pendente | IA-063 — P2, alta — dados/filmes.ts 83–98 naoVisto limpa watched_by/on/session_at, mas mantém rating em movie_people; regras/filmes.ts 48 quemViu inclui qualqu… |
| `F-044` | P4 | aberto | Pendente | Estrela como caractere nas notas de filmes, não ícone |

## Oportunidades de evolução (8)

Estados: em análise 8. Nada aqui está aprovado só por estar listado. Arquivo: [filmes.yaml](../../evolution/oportunidades/filmes.yaml).

- `EVO-04AVEICULO-001` [em análise] - R006/R007, J081/J082: Filmes.tsx (trechos), dados/filmes.ts e regras/filmes.ts (trechos), fila, sessão,…
- `EVO-04AVEICULO-004` [em análise] Filmes: fila, tipo/gênero, sessão, confirmação, avaliações individuais, histórico
- `EVO-04AVEICULO-006` [em análise] - Trakt https://roadmap.trakt.tv/changelog/rocket-trakt-product-update-november-2026 e…
- `EVO-04AVEICULO-010` [em análise] Free: registro básico de veículo, notas e filmes, histórico próprio suficiente e exportação básica,…
- `EVO-F-028` [em análise; P2] Resolver F-028: Página de item que não existe diz "foi excluído"
- `EVO-F-044` [em análise; P4] Resolver F-044: Estrela como caractere nas notas de filmes, não ícone
- `EVO-IA-060` [em análise; P2] Resolver IA-060: regras/filmes.ts 154–160 marcarVisto presume que quem confirmou going assistiu; dados/filmes.ts 83–98. Confirmar…
- `EVO-IA-063` [em análise; P2] Resolver IA-063: dados/filmes.ts 83–98 naoVisto limpa watched_by/on/session_at, mas mantém rating em movie_people; regras/filmes.ts 48…
