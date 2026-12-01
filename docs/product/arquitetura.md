# Arquitetura atual

> Estado na `main` 35ebd24 (24/11/2026). Números do índice (`npm run index`); diagnóstico em [arquitetura/diagnostico.md](arquitetura/diagnostico.md),
> proposta de evolução em [arquitetura/plano-modularizacao.md](arquitetura/plano-modularizacao.md). Infraestrutura e serviços: [infraestrutura.md](infraestrutura.md).

**Evolução normativa (01/12/2026):** [padrão de engenharia](padroes/engenharia.md), [Homya Core](../evolution/homya-2/arquitetura-core.md) e [reformulação](../evolution/homya-2/reformulacao.md). O inventário abaixo é histórico; não representa a implementação atual inteira. Aplicar G-CODIGO e G-DADOS sem reescrita global.

## Em uma frase
Um app Expo (iOS, Android e web pelo mesmo código), sem servidor próprio: o app fala direto com o Supabase (Postgres com RLS por casa,
RPCs `SECURITY DEFINER` para a escrita sensível), grava tudo por uma fila local que funciona sem internet e relê só as partes que mudaram.

## Camadas (de cima para baixo)

| Camada | Pasta | Tamanho | Papel | Regra |
|---|---|---|---|---|
| Rotas | `src/app/` (Expo Router) | 67 rotas, ~7,5 mil linhas | cada arquivo é uma tela; `(abas)/_layout.tsx` registra as páginas | página nova = uma `Tabs.Screen`; com item, `porItem` |
| Componentes de tela | `src/components/<área>/` | ~27 mil linhas | janelas, páginas e blocos por área (casa, compras, dinheiro, eu, hoje, rotina, tarefas) | usam as peças de `ui` e os hooks de `dados` |
| Peças (design system) | `src/components/ui/` + `src/tema/` | ~3,5 mil linhas | `Tela`, `Grupo`, `Cartao`, `Capa`, `Escolha`, `MaisOpcoes`… e os tokens | cor só por token; peça nova entra em `ui/index.ts` |
| Hooks de dados (gravação) | `src/dados/*.ts(x)` | ~8 mil linhas (sem os tipos gerados) | `useCompras`, `useDinheiro`, `useHabitos`… montam a gravação e chamam a fila | toda gravação por `gravarLinha` / `chamarFuncao` |
| Regras puras | `src/dados/regras/` | ~15 mil linhas | cálculo sem tela e sem rede (datas, somas, montar objetos para gravar) | testadas em `__tests__/`; não importam React nem Supabase (3 exceções no diagnóstico) |
| Sincronização | `src/dados/fila.ts`, `partes.ts`, `dados.tsx`, `regras/leitura.ts` | ~1,7 mil linhas | fila offline, leitura por partes, tempo real, `DadosProvider` | tabela nova = `PARTES` e `TABELA_PARTES`; RPC nova = `RPC_TABELAS` |
| Utilidades | `src/lib/` | — | datas, máscaras, guardado no aparelho, `porItem` | `lib/datas.ts` é o arquivo mais importado depois de `ui/index.ts` |
| Widgets | `src/widgets/` | — | foto do dia (`fotos.ts`) e desenho iOS/Android | mudou o `app.json` dos widgets: build novo |
| Banco | fora do repositório (Supabase) | 75 tabelas, 226 funções | RLS por casa, RPCs, gatilhos, cron, Edge Functions | [banco.md](banco.md) |

## Fluxo de uma gravação
1. A tela chama um membro do hook (ex.: `useCompras.finalizar`).
2. O hook calcula com as regras puras e chama `gravarLinha(tabela, linha, op)` ou `chamarFuncao(rpc, args)` (`src/dados/fila.ts`).
3. A fila aplica na hora na cópia local (a tela muda), guarda no aparelho e envia quando há rede; repete com a mesma chave (`p_op`) sem duplicar.
4. O banco confere (RLS, CHECK, RPC) e avisa pelo tempo real; `dados.tsx` relê só as partes da tabela (`TABELA_PARTES`), sem passar por cima do que ainda está na fila.

## Fluxo de uma leitura
`DadosProvider` abre com a cópia do aparelho, relê do banco ao abrir, ao voltar para o app, no tempo real e quando a fila esvazia.
Telas leem por `useDados()` (129 arquivos importam `dados.tsx`), e cada área tem um seletor (`useDadosDinheiro`…).

## Onde estão as decisões que moldam a arquitetura
- Sem servidor próprio, regra de banco no banco: [decisoes.yaml](catalogos/decisoes.yaml) (filtre por `sync`, `operacao`).
- Índice gerado e não versionado como fonte: [ADR-0001](decisoes/0001-indice-gerado.md).
- Monólito modular por pastas, sem microsserviços: [arquitetura/plano-modularizacao.md](arquitetura/plano-modularizacao.md).

## Mapa dos módulos
[mapa-modulos.md](mapa-modulos.md): integrações de produto (Mermaid) e a matriz de imports entre módulos, gerados.
