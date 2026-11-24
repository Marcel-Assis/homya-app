# Acessibilidade

- **Contraste AA sempre** (Gus 01/11): texto 4,5:1, texto grande 3:1, o que se toca ou desenha informação 3:1. Conferido par a par em `__tests__/tokens.test.ts`.
- Toque com pelo menos 44 px; campo com letra de 17 px; erro do campo embaixo dele, nunca só em aviso.
- Movimento respeita "reduzir movimento" (Reanimated; `useMenosMovimento`).
- Daltonismo: desligado no app novo (`TemaProvider`), existia no PWA.
- Leitor de tela: `accessibilityLabel` nas peças; a auditoria de 24/11 achou fluxos sem rótulo e sem teste com VoiceOver/TalkBack (gate R7: IA-024/033/034/087/089/090/093/094, F-005/009/010/017/019).
- Consultas: `npm run context -- acessibilidade` ou por ID de problema.
