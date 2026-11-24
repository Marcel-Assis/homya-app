# Design system

> As regras vivas estão em [padroes/interface.md](padroes/interface.md) (identidade "Suave", cores, contraste, espaço, letras, movimento), vindas do CLAUDE.md em 24/11. Esta página só aponta onde estão no código.

| Assunto | Onde |
|---|---|
| Tokens (cores, paletas, famílias, letras, espaço) | `src/tema/tokens.ts`; o AA de cada par em `__tests__/tokens.test.ts` |
| Tema e paleta da pessoa | `src/tema/TemaProvider.tsx` (`coresDe`, `PALETAS`) |
| Peças | `src/components/ui/` (lista em `ui/index.ts`): `Tela`, `Grupo`, `Linha`, `LinhaItem`, `Escolha`, `MaisOpcoes`, `Cartao`, `Capa`, `Divisoria`, `Fichas`, `Atalhos`, `Graficos`, `Etapas`, `Previa`, `Excluir`, `Movimento`, `Comemorar` |
| Ícones | só Lucide, pelo `Icone` |
| Máscaras de número | `src/lib/mascaras.ts` |

Página do módulo (o que usa cada peça, problemas e oportunidades): [modulos/design-system.md](modulos/design-system.md).
Auditoria do design system de 24/11: [docs/audit/DESIGN-SYSTEM.md](../audit/DESIGN-SYSTEM.md).
