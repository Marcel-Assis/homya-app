# Seu perfil, ajustes, conta e ajuda (`perfil`)

> Gerado por `npm run docs:gerar` a partir de [modulos.yaml](../catalogos/modulos.yaml), dos catálogos e do índice do código (main conferida: 35ebd24). Só o trecho "Notas" é escrito à mão.

Palavras que levam aqui: perfil, seu perfil, ajustes, conta, cadastro, apelido, foto, sair, excluir conta, exportar, ajuda, suporte, novidades, pausa, férias, minhas casas, trocar de casa, admin. Consulta rápida: `npm run context -- perfil`.

## Notas (escritas à mão)

<!-- manual -->
**Regras e decisões vigentes** (vieram do CLAUDE.md em 24/11/2026, sem mudança de conteúdo; valem como antes):

- **Painel do admin** (`public/admin.html`, 10/11): o do PWA, no banco novo; só para quem está em `app_admins`. O `config.js` dele é gravado no build da web (`scripts/config-do-painel.js`).
- **Chaves do admin** (`src/dados/chavesDoAdmin.ts`, só para `ADMINS_DE_TESTE`, no grupo "Só para o admin" de Seu perfil): "Ver anúncios neste
  aparelho" (os blocos de teste do Google) e "Liberar tudo" (Gus 01/11: todas as bordas, títulos e enfeites da casa; `tudo` em `CtxPerfil` e
  `Liberados`; o banco deixa por `private.enfeites_livres`, v167, separado de `app_admins`). Chave nova do admin: um `chaveDoAdmin` ali.
- **Pedir avaliação nas lojas** (Gus 01/11): só a janela de estrelas do sistema (`expo-store-review`), num momento bom (depois de marcar uma tarefa feita) e pelas regras de `regras/avaliar.ts`; nunca uma janela própria antes ("Gostou do app?"), nunca em troca de pontos ou prêmios (as lojas proíbem). Momento novo de pedir: chame `tarefaFeita` ou uma função irmã em `dados/avaliar.ts`, que respeita os mesmos limites.
- **Seu perfil pela foto** (Gus 30/10; de novo em 16/11, depois de um dia como aba Você, que ficou extensa): o perfil, os ajustes, a aparência, a ajuda e a conta
  moram em Seu perfil (`/voce`), que abre pela sua foto no alto de toda aba (`VoceTopo`, 36 px, com a borda), ao lado do sino; o Pessoal fica só com o que é seu
  no dia a dia. Linha nova de ajuste ou de conta entra lá, nunca no Pessoal. Nenhuma aba do menu é foto: todas têm ícone.
<!-- /manual -->

## Funcionalidades (7)

Catálogo: [perfil.yaml](../catalogos/funcionalidades/perfil.yaml). Estado = o que existe no código; validação = o que comprova.

| ID | Nome | Onde | Estado | Plano / plataforma |
|---|---|---|---|---|
| `perfil` | Seu perfil | foto no alto (/voce) | implementada | todos |
| · `perfil.acesso_temporario_h1` | Acesso temporário durante manutenção | — | escondida | todos |
| · `perfil.admin` | Só para o admin (chaves de teste e painel) | — | implementada | todos |
| · `perfil.ajuda` | Ajuda, Novidades e Fale com a gente | — | implementada | todos |
| · `perfil.ajustes` | Ajustes | — | implementada | todos |
| · `perfil.avaliar` | Pedir avaliação nas lojas | — | implementada | celular |
| · `perfil.pausa` | Pausar por uns dias (férias) | — | implementada | todos |

### O que cada uma faz

- **Seu perfil** (`perfil`): Abre pela foto no alto de toda aba; perfil, ajustes, aparência, ajuda, casas e conta.
- **Acesso temporário durante manutenção** (`perfil.acesso_temporario_h1`): Candidato de login existente com verificação de identidade no Worker antes de carregar dados; somente build web explicitamente preparado no apex.

### Regras

Estado das regras das 7 funcionalidades: 1 nos-filhos, 1 lido-no-codigo, 5 nao-verificado (critérios em [cobertura-semantica.md](../../controle/cobertura-semantica.md)).

- Somente o build explicitamente habilitado no domínio original usa a autorização temporária. (`perfil.acesso_temporario_h1`; evidência: `src/dados/acessoTemporarioH1.ts#entradaTemporariaH1`)
- A identidade confirmada pelo Worker deve corresponder ao identificador da sessão e falhas de rede não autorizam. (`perfil.acesso_temporario_h1`; evidência: `src/dados/acessoTemporarioH1.ts#verificarAcessoH1`)
- Chamadas do transporte de dados oficial exigem o token que foi autorizado. (`perfil.acesso_temporario_h1`; evidência: `src/dados/acessoTemporarioH1.ts#transporteH1Permitido`)

## Personalizações (2)

| ID | Nome | Padrão | Guardado | Escopo | Entre aparelhos |
|---|---|---|---|---|---|
| `P-PAUSA` | Pausar por uns dias | — | banco, função set_away (até a data) | pessoa | sim |
| `P-ADMIN-CHAVES` | Chaves do admin (Ver anúncios neste aparelho, Liberar tudo) | — | aparelho (anúncios) e banco private.enfeites_livres (Liberar tudo) | aparelho / pessoa | — |

## Integrações (2)

| ID | De → para | Estado | Como |
|---|---|---|---|
| `I31` | perfil → transversal | existente | Baixar meus dados (meusDados) no Seu perfil; a importação do PWA foi pela função importar-pwa. |
| `I43` | tarefas → perfil | existente | tarefaFeita conta as conclusões e, pelas regras de avaliar.ts, pede a janela de estrelas do sistema. |

## Código (24 arquivos, 2701 linhas)

Leia só o trecho: as linhas de cada símbolo estão no índice (`npm run context -- <arquivo>`).

| Arquivo | Linhas | Resumo | Símbolos exportados |
|---|---|---|---|
| `src/components/eu/Perfil.tsx` | 540 | Você no Eu (o perfil do PWA): | CartaoPerfil, PaginaPerfil, JanelaEditarPerfil, EMOJIS_DO_PERFIL, PaginaTitulo, PaginaBordas |
| `src/dados/regras/perfil.ts` | 300 | O perfil, sem tela (js/house.js, js/bordas.js e js/core.js do PWA): | LEVELS, EMOJIS_VOCE, BORDERS, STEP_TITLE, STEP_BORDER, STAGE3_TITLE, STAGE4_BORDER, GIFT_GOAL, GIFT_DAY, GIFT_STEP, SEQ_BORDERS, GIFT_RARITY, GIFT_BORDERS, gif… |
| `src/dados/regras/ajuda.ts` | 294 | Ajuda, "Como faço…" e Novidades do app novo (help.js, guide.js e o CHANGELOG do PWA, com textos próprios: | normalizar, palavras, acha, doPlus, COMO_FACO, FAQ, NOVIDADES, versaoMenor, temNovidade, avisosParaMim, TIPOS, perguntaDo, naoVistas, SENHA_DICA, problemaDaSen… |
| `src/components/eu/Ajustes.tsx` | 249 | Ajustes (SHEETS.prefs do PWA) e Aparência. | Ajustes, PausarDias, OQueAvisar, Aparencia |
| `src/components/eu/Ajuda.tsx` | 245 | Seu perfil › Ajuda, Novidades, Fale com a gente e Mensagens da equipe (SHEETS.help, news, feedback e replies … | Ajuda, Novidades, JanelaFale, Mensagens |
| `src/components/eu/Casas.tsx` | 159 | Seu perfil › Minhas casas (SHEETS.houses e addhouse do PWA): | MinhasCasas |
| `src/components/eu/Conta.tsx` | 135 | Seu perfil › Sua conta: | abrirPainel, abrirPrivacidade, useBaixarDados, abrirTermos, JanelaExcluir, JanelaSenha |
| `src/app/(abas)/voce.tsx` | 128 | Seu perfil (o SHEETS.settings do PWA): | SeuPerfil |
| `src/dados/perfil.ts` | 122 | O perfil e o plano, com as gravações (saveProfile, saveBorder, open_gift, set_hide do PWA). | usePerfil |
| `src/dados/foto.ts` | 89 | A foto de perfil (v155): | useFoto, useTrocarFoto |
| `src/components/eu/Suporte.tsx` | 61 | Código de suporte (SHEETS.supportcode do PWA): | JanelaSuporte |
| `src/dados/avaliar.ts` | 52 | Pedir a avaliação nas lojas: | tarefaFeita, abrirAvaliacao |
| `src/dados/regras/avaliar.ts` | 51 | Pedir a avaliação nas lojas (Gus, 01/11: | DIAS_ANTES_DE_PEDIR, FEITAS_ANTES_DE_PEDIR, DIAS_ENTRE_PEDIDOS, PEDIDOS_POR_ANO, ESPERA_DO_PEDIDO_MS, ESTADO_INICIAL, podePedirAvaliacao, contarFeita, marcarPe… |
| `src/dados/regras/exportar.ts` | 49 | Baixar meus dados (exportData do PWA, portabilidade da LGPD): | meusDados |
| `src/dados/chavesDoAdmin.ts` | 41 | As chaves do admin (só ehAdminDeTeste, em regras/anuncios.ts), guardadas no aparelho e lidas por todas as tel… | testeDoAdminLigado, useTesteDeAnuncios, useLiberarTudo |
| `src/components/Avatar.tsx` | 36 | A pessoa: | Avatar |
| `src/dados/conta.ts` | 28 | Excluir cadastro exige confirmação do servidor. | excluirCadastro |
| `src/app/(abas)/eu/perfil/index.tsx` | 26 | Seu perfil › Perfil: | Pagina |
| `src/components/VoceTopo.tsx` | 25 | Você, no alto de toda tela, ao lado do sino: | VoceTopo |
| `src/app/(abas)/eu/novidades.tsx` | 20 | Seu perfil › Novidades: | Pagina |
| `src/app/(abas)/eu/ajustes/pausa.tsx` | 15 | Seu perfil › Ajustes › Pausar por uns dias: | Pagina |
| `src/app/(abas)/eu/ajuda.tsx` | 12 | Seu perfil › Ajuda: | Pagina |
| `src/app/(abas)/eu/ajustes/index.tsx` | 12 | Seu perfil › Ajustes: | Pagina |
| `src/app/(abas)/eu/casas.tsx` | 12 | Seu perfil › Minhas casas | Pagina |

## Banco (o que o código deste módulo lê e grava)

Tabelas: `members` (altera).

Funções do banco: `open_gift`, `set_away`, `set_hide`, `set_photo`.

Regras de linha (RLS), gatilhos e agendamentos: [banco.md](../banco.md).

## Testes

`__tests__/ajuda.test.ts`, `__tests__/avaliar.test.ts`, `__tests__/exportar.test.ts`, `__tests__/habitos-pwa.test.ts`, `__tests__/morador.test.ts`, `__tests__/perfil.test.ts`. Rodar: `npx jest __tests__/ajuda.test.ts __tests__/avaliar.test.ts __tests__/exportar.test.ts __tests__/habitos-pwa.test.ts __tests__/morador.test.ts __tests__/perfil.test.ts`.

## Problemas conhecidos (6, das auditorias de 24/11)

Estado na main conferido em 35ebd24. Validação = resultado do Codex (FINDING-RESULTS). Nada aqui foi corrigido por esta documentação.

| ID | Prioridade | Estado | Validação | Resumo |
|---|---|---|---|---|
| `F-003` | P0 | aberto | Confirmado em parte · P0 condicional | Ficha das lojas e respostas de privacidade contradizem o app (anúncios e compras no app) |
| `IA-068` | P1 | aberto | Confirmado no seletor · P1 | IA-068 — P1 — Conta.tsx 20–38 usa dados locais da casa aberta; regras/exportar.ts 8–24,27–47 lista campos limitados. Não inclui notas, filmes, carro, configura… |
| `F-016` | P2 | aberto | Pendente | Ajuda aponta caminhos antigos; Novidades paradas na versão 0.1 de 21/10 |
| `F-022` | P2 | corrigido | Bloqueado no backend | Compartilhar preços das notas vem ligado |
| `IA-073` | P2 | aberto | Pendente | IA-073 — P2 — regras/perfil.ts 260–293 barra usa 15 por tipo/dia, teto 90, mas usosDe produz apenas tasks/goals/shop/bills (máximo 60/dia a partir da função); … |
| `IA-075` | P2 | aberto | Pendente | IA-075 — P2 — dados/telas.ts 13–20 envia configuração completa da seção, dados/perfil.ts 109–117 envia array completo ocultos. Risco last-write-wins com aparel… |

## Oportunidades de evolução (9)

Estados: em análise 9. Nada aqui está aprovado só por estar listado. Arquivo: [perfil.yaml](../../evolution/oportunidades/perfil.yaml).

- `EVO-04AVEICULO-011` [em análise] Testes pendentes: combustível misto/EV, custo de veículo vendido, 201 manutenções,…
- `EVO-04BGAMIFIC-004` [em análise] Manter MOEDAS_LIGADAS=false até validação de ledger, expiração, idempotência, reversão, elegibilidade,…
- `EVO-CBENCHMARK-003` [em análise] S8
- `EVO-F-003` [em análise; P0] Resolver F-003: Ficha das lojas e respostas de privacidade contradizem o app (anúncios e compras no app)
- `EVO-F-016` [em análise; P2] Resolver F-016: Ajuda aponta caminhos antigos; Novidades paradas na versão 0.1 de 21/10
- `EVO-F-022` [em análise; P2] Resolver F-022: Compartilhar preços das notas vem ligado
- `EVO-IA-068` [em análise; P1] Resolver IA-068: Conta.tsx 20–38 usa dados locais da casa aberta; regras/exportar.ts 8–24,27–47 lista campos limitados. Não inclui…
- `EVO-IA-073` [em análise; P2] Resolver IA-073: regras/perfil.ts 260–293 barra usa 15 por tipo/dia, teto 90, mas usosDe produz apenas tasks/goals/shop/bills (máximo…
- `EVO-IA-075` [em análise; P2] Resolver IA-075: dados/telas.ts 13–20 envia configuração completa da seção, dados/perfil.ts 109–117 envia array completo ocultos. Risco…

## Decisões do proprietário (5)

Decisão tem dono e data e pode ser revista com evidência (pelo proprietário).

- `DEC-020` Gus, 01/11/2026: Benefícios (Gus 01/11): o catálogo das moedas é cadastrado pelo admin do app (`app_admins`, `useAdminDoApp`) em Seu perfil › Só para o admin › (main:CLAUDE.md#L79)
- `DEC-046` Gus, 01/11/2026: Pedir avaliação nas lojas (Gus 01/11): só a janela de estrelas do sistema (`expo-store-review`), num momento bom (depois de marcar uma tarefa feita) e pelas regras de `regras/avaliar.ts`; nunca uma janela própria antes ("Gostou do app?"), … (main:CLAUDE.md#L146)
- `DEC-050` Gus, 30/10/2026: Seu perfil pela foto (Gus 30/10; de novo em 16/11, depois de um dia como aba Você, que ficou extensa): o perfil, os ajustes, a aparência, a ajuda e a conta (main:CLAUDE.md#L157)
- `DEC-065` Gus, 01/11/2026: Avaliar o Homya (Gus 01/11): a linha em Seu perfil abre a loja em escrever a avaliação (`StoreReview.storeUrl()`, que lê (ID Apple 6828663701) (main:LEIA-ME.md#L177)
- `DEC-066` Gus, 12/11/2026: Desligadas sem a pessoa ter escolhido (Gus, 12/11): um aviso no alto do Hoje (o X esconde 14 dias) e do Seu perfil liga num toque (main:LEIA-ME.md#L207)
