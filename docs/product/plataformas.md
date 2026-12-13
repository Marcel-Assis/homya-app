# Plataformas

| | iOS | Android | Web (homya.app) |
|---|---|---|---|
| Distribuição | TestFlight / App Store (EAS `producao`) | teste fechado da Play (EAS `producao`), APK de teste | Cloudflare Workers, a cada merge na `main` |
| Entrar | e-mail, Apple, Google | e-mail, Google | e-mail, Apple, Google, com captcha (Turnstile) |
| Plus | pela loja (RevenueCat) | pela loja | escondido e liberado |
| Anúncios | quando o SDK entrar | idem | nunca |
| Push | Expo push | Expo push (falta `google-services.json`) | web push (service worker) |
| Nota fiscal | itens direto do celular | idem | só pelo total |
| Widgets | sim (`src/widgets/ios.tsx`) | sim (`android.tsx`) | — |
| Ícone alternativo | sim | sim | — |
| Vibração | sim | sim | só Android pelo navegador |

Arquivos por plataforma usam o sufixo `.web.tsx` (ex.: `Captcha.web.tsx`, `admob.web.ts`). O campo `plataforma` de cada funcionalidade no catálogo diz quando ela não vale em todas.
Módulo: [modulos/plataforma.md](modulos/plataforma.md).
