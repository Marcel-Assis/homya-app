# Design system

> As regras vivas estão em [padroes/interface.md](padroes/interface.md) (a identidade nova **Homya Seda** no alto; o "Suave", cores, contraste, espaço, letras, movimento abaixo), vindas do CLAUDE.md em 24/11. Esta página só aponta onde estão no código.

| Assunto | Onde |
|---|---|
| **Homya Seda** (a identidade nova, DEC-M-020; guia: [design system Homya Seda](https://claude.ai/artifact/5KguJ1Af3G3fhkGKGbCmTd)) | `src/tema/seda.ts` (`coresSeda`, `CORES_DA_CASA`, `luzDoFundo`); `useSeda()` no `TemaProvider`; peças `FundoLuz` e `Seda.tsx` (`CartaoVidro`, `CampoIA`, `Pilula`, `LinhaAgenda`, `MenuVidro`); o AA em `__tests__/seda.test.ts` |
| Tokens do Suave (até cada tela passar para a Seda) | `src/tema/tokens.ts`; o AA de cada par em `__tests__/tokens.test.ts` |
| Tema e paleta da pessoa | `src/tema/TemaProvider.tsx` (`coresDe`, `PALETAS`) |
| Peças | `src/components/ui/` (lista em `ui/index.ts`): `Tela`, `Grupo`, `Linha`, `LinhaItem`, `Escolha`, `MaisOpcoes`, `Cartao`, `Capa`, `Divisoria`, `Fichas`, `Atalhos`, `Graficos`, `Etapas`, `Previa`, `Excluir`, `Movimento`, `Comemorar` |
| Ícones | só Lucide, pelo `Icone` |
| Máscaras de número | `src/lib/mascaras.ts` |

Página do módulo (o que usa cada peça, problemas e oportunidades): [modulos/design-system.md](modulos/design-system.md).
Auditoria do design system de 24/11: [docs/audit/DESIGN-SYSTEM.md](../audit/DESIGN-SYSTEM.md).
