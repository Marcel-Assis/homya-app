# AGENTS.md: instruções para qualquer IA no Homya (fonte única)

> Este é o arquivo canônico, lido pelo Claude (o CLAUDE.md só o importa), pelo ChatGPT/Codex e por qualquer outra IA.
> Curto de propósito: o resto se carrega **sob demanda**. Mapa do projeto: [HOMYA.md](HOMYA.md). Tudo em pt-BR (código, comentários, textos, commits).

## Como trabalhar (sempre)
1. Comece pelo menor contexto suficiente: `npm run context -- "<termo, ID, rota, tabela ou símbolo>"` dá a funcionalidade, as regras, as integrações,
   os problemas conhecidos e **as linhas exatas** do código. Leia só essas linhas antes de abrir arquivos inteiros.
2. Antes de mudar: `npm run impact -- <ID ou arquivo#Simbolo>` (o que mais é afetado, rotas, integrações, testes).
3. Protocolo completo (12 passos): [docs/product/protocolo-ia.md](docs/product/protocolo-ia.md). Economia de contexto nunca justifica pular dependência, segurança, regra de negócio ou teste.
4. **Mexeu em tela, janela ou peça?** Leia antes [docs/product/padroes/interface.md](docs/product/padroes/interface.md) (os padrões visuais e de interação aprovados).
   **Mexeu num módulo?** As regras e decisões dele estão em `docs/product/modulos/<módulo>.md` (bloco "Notas").
5. **Toda mudança funcional atualiza a documentação no mesmo PR** ([manutencao.md](docs/product/manutencao.md)): o catálogo da funcionalidade
   (`docs/product/catalogos/`), `npm run docs:gerar` e `npm run docs:check` (o CI roda). Decisão nova do Gus vai para `catalogos/decisoes.yaml`.

## Regras do projeto (não quebrar)
- **O banco é o Supabase de produção do app novo** (projeto `homya-app`), fora deste repositório e sem staging ([docs/product/banco.md](docs/product/banco.md)).
  Mudança no banco = migração aprovada pelo Marcel ou pelo Gus (um "ok" ao pedido que inclui a migração já basta, Gus 01/11), nunca aplicada sem esse ok.
  O PWA antigo (`casa-em-dia`) está aposentado: não se mexe nele, nem para migrações (Gus 01/11). Regra do banco nunca fica só no app.
  Sem dados pessoais nem segredos no repositório: do banco, só metadados.
- **Sair é só deste aparelho** (`signOut({ scope: 'local' })`): o padrão do Supabase apaga o login de todos os aparelhos da pessoa.
- **Segredos**: só a chave pública do Supabase, e só no `.env` (fora do git). A `service_role` nunca entra aqui.
- **Toda gravação passa pela fila** (`gravarLinha`, `chamarFuncao` em `src/dados/fila.ts`): a tela muda na hora e funciona sem internet.
  A leitura relê só o que mudou (`src/dados/partes.ts`): função nova do banco na fila = uma linha em `RPC_TABELAS`; o cliente tem os tipos do banco (`src/dados/banco.tipos.ts`, gerado: depois de cada migração, gere de novo; `chamarFuncao` e `gravarLinha` só aceitam nome que existe, e `solto` é o cliente sem tipos para o argumento null de propósito); tabela nova = uma parte em `PARTES` e as linhas dela em `TABELA_PARTES` (`regras/leitura.ts`).
- **Cores só por token** (`src/tema/tokens.ts` = o design system v5): classes `bg-primary`, `text-muted-foreground`…, ou `useTema().cores`
  quando a cor vai em JavaScript. Nada de cor fixa. Regra 60-30-10: a cor de destaque só no que se toca.
- **Contraste AA sempre** (texto 4,5:1; texto grande e o que se toca 3:1), conferido em `__tests__/tokens.test.ts`; cor nova entra lá. Detalhe em padroes/interface.md.
- **Use as peças de `src/components/ui`** antes de criar outra; peça nova entra lá e no `index.ts`.
- Ícones só do Lucide (`Icone`), traço 2. Toque com pelo menos 44 px. Campo com letra de 17 px. Erro de campo embaixo do campo, nunca em aviso.
- Layout ou navegação novos: prints antes, e aplica só com o ok do Marcel ou do Gus. Cada tela passa pelas 10 heurísticas de Nielsen.
- **Produção** (banco, dados, infraestrutura) e **publicação nas lojas**: só com o ok do Gus. Merge na `main` publica a web (homya.app): só com o CI verde e, se mudou a tela, com o layout aprovado.
- PR em rascunho primeiro; ao marcar como pronto, o CI (`Testes`) roda uma vez. Merge pelo método "merge".
- Antes de enviar: `npm run tipos`, `npm run lint` e `npm test`. O lint (`eslint.config.mjs`) liga só as regras que acham bug (sonarjs e os hooks do React); as de estilo e as de alarme falso ficam desligadas, com o motivo ao lado. Regra nova desligada: diga por quê ali.

## Papéis
Claude implementa. ChatGPT faz estratégia e revisão independente (achados em `docs/product/catalogos/problemas.yaml`, propostas em `docs/evolution/`).
O GitHub é a fonte compartilhada. O Gus decide; o Marcel também aprova layout e banco. Nada do que uma IA propõe vale como aprovado sem a decisão citada.

## Expo (regras do template, válidas para todas as IAs)

This is an Expo/React Native mobile application. Prioritize mobile-first patterns, performance, and cross-platform compatibility.

## Expo has changed — do not trust your training data

Expo ships breaking changes every SDK release. APIs you remember are likely renamed, moved, or removed. Before writing any code that touches an Expo, EAS, or React Native API:

1. Read the major version of the `expo` package in `package.json`.
2. Fetch the matching versioned docs: `https://docs.expo.dev/versions/v<major>.0.0/`
3. For anything else, fetch https://docs.expo.dev/llms.txt — an index of all Expo docs with corrections to common LLM misconceptions. Follow its links to the specific page you need; never answer from memory.

## Commands

Use `bunx` instead of `npx` if the project uses bun (`bun.lock` present).

```bash
npx expo install <package>  # ALWAYS use instead of npm/yarn/pnpm/bun add — resolves SDK-compatible versions
npx expo start              # start the dev server
npx expo lint               # lint
npx tsc --noEmit            # typecheck
npx expo-doctor             # diagnose dependency and config issues
npx expo install --fix      # fix incompatible package versions
```

Run lint and typecheck before declaring any task done.

## Navigation & Routing

- Use **Expo Router** for all navigation. Routes live in `src/app/` — every file there is a screen, `_layout.tsx` files define navigators. Keep non-route code (components, hooks, utils) outside `src/app/`.
- Import `Link`, `router`, and `useLocalSearchParams` from `expo-router`.
- Docs: https://docs.expo.dev/router/introduction.md

## Building with EAS

Use EAS to build, sign, and submit the app in the cloud (`eas build`, `eas submit`) and to ship over-the-air updates (`eas update`) — no local Xcode or Android Studio required. Run EAS CLI as `bunx eas-cli <command>` in Bun projects, or `npx eas-cli@latest <command>` otherwise; substitute that for bare `eas` in docs examples.
Docs: https://docs.expo.dev/eas/index.md

## Rules

- If `ios/` and `android/` directories do not exist, they are generated (Continuous Native Generation). Never create or edit them by hand — configure native behavior in `app.json` and config plugins.
- Expo Go only includes its bundled native modules. After adding a library with native code, the app needs a development build: `npx expo run:ios|android` locally, or `eas build --profile development`.
- Prefer recommended Expo modules over third-party libraries, and check your available skills before adding dependencies. Docs: https://docs.expo.dev/versions/latest/index.md
