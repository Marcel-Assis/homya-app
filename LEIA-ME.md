# Homya (app novo)

O app do Homya para iPhone, Android e web, feito em **Expo (React Native) com TypeScript**. Usa o mesmo banco do
PWA de hoje (homya.app, repositório `casa-em-dia`): mesmas contas, mesmas casas, mesmos dados. O plano completo, com
as fases e o passo a passo, está no documento "Homya novo: plano da reconstrução e passo a passo".

## Rodar no seu celular

1. Instale o Node.js (versão LTS) e, no celular, o app **Expo Go**.
2. `npm install`
3. Copie `.env.example` para `.env` e preencha com o endereço e a **chave pública** do Supabase (a mesma do PWA,
   em `config.js` do `casa-em-dia`). O `.env` nunca vai para o git.
4. `npx expo start` e leia o QR com a câmera (iPhone) ou com o Expo Go (Android).

Comandos: `npm test` (testes), `npm run tipos` (confere os tipos), `npx expo export --platform web` (compila a web).

## O que já tem (fase 0)

- Entrar com o cadastro de hoje (e-mail e senha, ou Google), criar cadastro e esqueci a senha.
- Escolher a casa quando a pessoa tem mais de uma (a escolha vale só neste aparelho, como no PWA).
- As cinco abas do conceito novo: Agora, Eu, Compras, Dinheiro e Casa (as telas chegam nas próximas fases).
- Eu: apelido, tema (Automático, Claro, Escuro) e as 6 cores, casa aberta e Sair.
- Fila de gravação: o que a pessoa muda aparece na hora e vai ao banco quando houver internet; sem internet, o selo
  "Sem internet · N mudanças guardadas" mostra o que está esperando.

## Para o Google entrar no celular

No Supabase, em Authentication › URL Configuration › Redirect URLs, adicione `homya://**`. Sem isso, o Google
volta para o homya.app em vez do app. (É uma mudança no projeto de produção: só com o ok do Marcel ou do Gus.)

## Pastas

| Pasta | O que tem |
|---|---|
| `src/app/` | as telas (Expo Router): `entrar`, `casas` e as abas em `(abas)/` |
| `src/components/ui/` | as peças do design system: `Texto`, `Botao`, `Icone`, `Grupo` e `Linha`, `Segmentado`, `Campo`, `Janela`, `Aviso`, `Vazio`, `Tela` |
| `src/tema/` | os tokens do design system (`tokens.ts`) e o `TemaProvider` (tema e paleta) |
| `src/dados/` | Supabase, sessão e casas, entrar, e a fila de gravação (`fila.ts` e as regras em `fila-regras.ts`) |
| `__tests__/` | testes (Jest) |
