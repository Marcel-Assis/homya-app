# Boas-vindas, prévias e dicas (`onboarding`)

> Gerado por `npm run docs:gerar` a partir de [modulos.yaml](../catalogos/modulos.yaml), dos catálogos e do índice do código (main conferida: 35ebd24). Só o trecho "Notas" é escrito à mão.

Palavras que levam aqui: boas-vindas, começo, primeiros passos, como funciona, prévia, dica, dicas, tutorial, onboarding. Consulta rápida: `npm run context -- onboarding`.

## Notas (escritas à mão)

<!-- manual -->
- Entrada na Seda (lote 8, Gus 04/12/2026): a tela inicial já mostra que a IA tira dúvidas e monta estratégias (`ExemploDaIa`); os exemplos nunca usam nome de pessoa.
- As boas-vindas não têm campo de frase: quem chega ainda não tem a IA liberada (flag `homya_2`). Com ela, a 1ª vez no Hoje abre "Peça ao Homya" (`PecaAoHomya`, guardado no aparelho).
<!-- /manual -->

## Funcionalidades (5)

Catálogo: [hoje.yaml](../catalogos/funcionalidades/hoje.yaml), [perfil.yaml](../catalogos/funcionalidades/perfil.yaml). Estado = o que existe no código; validação = o que comprova.

| ID | Nome | Onde | Estado | Plano / plataforma |
|---|---|---|---|---|
| · `hoje.oquemudou` | O que mudou de lugar | — | removida | todos |
| · `hoje.primeirospassos` | Primeiros passos e Próximo passo | — | implementada | todos |
| `onboarding` | Boas-vindas e nova casa | — | implementada | todos |
| · `onboarding.dicas` | Dicas de uma vez | — | implementada | todos |
| · `onboarding.previas` | Como funciona (prévia de cada seção) | — | implementada | todos |

### O que cada uma faz

- **O que mudou de lugar** (`hoje.oquemudou`): Saiu na limpeza do layout novo (Gus, 04/12/2026: aprovou a lista da limpeza).

### Regras

Estado das regras das 5 funcionalidades: 4 nao-verificado, 1 nos-filhos (critérios em [cobertura-semantica.md](../../controle/cobertura-semantica.md)).

## Código (10 arquivos, 1440 linhas)

Leia só o trecho: as linhas de cada símbolo estão no índice (`npm run context -- <arquivo>`).

| Arquivo | Linhas | Resumo | Símbolos exportados |
|---|---|---|---|
| `src/components/eu/BoasVindas.tsx` | 401 | Boas-vindas de quem ainda não tem casa (renderOnboarding do PWA): | BoasVindas |
| `src/components/previas/Previas.tsx` | 274 | As prévias de cada seção (a peça Previa, em components/ui): | PREVIAS, useComoFunciona, PreviaDaSecao |
| `src/dados/regras/boasvindas.ts` | 193 | Boas-vindas de quem ainda não tem casa (renderOnboarding, ONB_* e doOnboard em js/auth.js do PWA): | COM_QUEM, METAS, metasDe, metasLigadas, PRIMEIRO_PASSO, ONDE_FICA, ondeFica, RESUMO, NOTA_PONTOS, resumoDe, ligadoNoResumo, passosDe, NOMES_CASA, NOMES_SOZINHO… |
| `src/components/eu/NovaCasa.tsx` | 131 | Criar casa ou entrar com o código de convite (create_household e join_household, as mesmas funções do banco q… | NovaCasa |
| `src/dados/boasvindas.ts` | 113 | Boas-vindas: | chaveMetas, comecarCasa |
| `src/components/entrada/ExemploDaIa.tsx` | 109 | A tela inicial na Homya Seda (lote 8, Gus 04/12/2026, prints v38-entrada): | EXEMPLOS_DA_ENTRADA, ExemploDaIa |
| `src/dados/regras/passo.ts` | 70 | O Próximo passo (G16 do PWA: | STEP_BORDER, TRILHA_FEITA, trilha, ROTA_DO_PASSO, PP_FECHADO, PP_FIM, progressoDaTrilha, paraMarcar, novaEtapa |
| `src/components/entrada/PecaAoHomya.tsx` | 58 | A primeira vez no Hoje com a IA liberada (lote 8, Gus 04/12/2026, prints v38-entrada): | PECA_VISTO, EXEMPLOS_DA_IA, PecaAoHomya |
| `src/dados/dicas.ts` | 58 | As dicas de uma vez e as prévias "Como funciona": | useDicas |
| `src/dados/regras/dicas.ts` | 33 | As dicas de uma vez (DicaUmaVez) e o "O que mudou" de quem vem do site (homya.app), sem tela e sem rede (test… | NOVATO, O_QUE_MUDOU, CHAVE_DICA, ehVeterano, mostraDica, juntarVistas, MUDOU_DE_LUGAR |

## Banco (o que o código deste módulo lê e grava)

Tabelas: `households` (altera), `shopping_items` (insere), `tasks` (insere).

Funções do banco: `create_household`, `get_orders`, `get_prefs`, `join_household`, `mark_guide_done`, `set_hide`, `set_tela`.

Regras de linha (RLS), gatilhos e agendamentos: [banco.md](../banco.md).

## Testes

`__tests__/boasvindas.test.ts`, `__tests__/curadoria-hoje.test.ts`, `__tests__/dicas.test.ts`, `__tests__/passo.test.ts`, `__tests__/previas.test.tsx`. Rodar: `npx jest __tests__/boasvindas.test.ts __tests__/curadoria-hoje.test.ts __tests__/dicas.test.ts __tests__/passo.test.ts __tests__/previas.test.tsx`.

## Problemas conhecidos (1, das auditorias de 24/11)

Estado na main conferido em 35ebd24. Validação = resultado do Codex (FINDING-RESULTS). Nada aqui foi corrigido por esta documentação.

| ID | Prioridade | Estado | Validação | Resumo |
|---|---|---|---|---|
| `IA-103` | P2 | aberto | Pendente | IA-103 — P2 — regras/boasvindas.ts 75–94,119–124 e boasvindas.ts 83–105: 3 tarefas prontas recorrentes, opção começa ligada quando aplicável; regras/planos.ts … |

## Oportunidades de evolução (2)

Estados: em análise 2. Nada aqui está aprovado só por estar listado. Arquivo: [onboarding.yaml](../../evolution/oportunidades/onboarding.yaml).

- `EVO-FINALREPOR-008` [em análise] P-07 onboarding
- `EVO-IA-103` [em análise; P2] Resolver IA-103: regras/boasvindas.ts 75–94,119–124 e boasvindas.ts 83–105: 3 tarefas prontas recorrentes, opção começa ligada quando…
