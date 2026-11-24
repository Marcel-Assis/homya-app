# Navegação

> Regras vigentes em [padroes/interface.md](padroes/interface.md) (menu de baixo, página ou janela) e em [modulos/perfil.md](modulos/perfil.md) (Seu perfil pela foto); rotas e janelas no [inventario.md](inventario.md) (gerado).

## Estrutura
- **Menu de baixo** (`src/components/MenuBrilho.tsx`): Hoje · Pessoal · Casa · Compras · Dinheiro (Gus 16/11). O Hoje é sempre a página inicial; a rota `/eu` é a aba Pessoal.
- **Seu perfil** abre pela foto no alto de toda aba (`VoceTopo`), não pelo menu: ajustes, aparência, ajuda, conta, Plus.
- **O +** flutua acima do menu e abre o Criar (`CriarJanela.tsx`): 4 opções da seção onde a pessoa está, o resto em Mais opções e "Sugeridas para você".
- **Rotina, Tarefas e Agenda** moram no Hoje, em fichas logo abaixo da capa.

## Página ou janela
- **Página** (rota própria em `src/app/(abas)`, com `Tela`, voltar com o nome de onde veio, `aba` que acende): o que a pessoa acompanha e a que volta (hábito, projeto, conta, Pontos, Para assistir).
- **Janela**: criar, mudar, pagar ou confirmar num passo. Janela que fecha fica montada com `aberta={false}`.
- Página nova = uma `Tabs.Screen` em `src/app/(abas)/_layout.tsx`; com item, `porItem(Pagina, 'id')`; exemplo em `EXEMPLOS` de `testes-web/telas.js`.

## Inventário
- 67 rotas, todas ligadas a uma funcionalidade ([COVERAGE.json](../controle/COVERAGE.json)); 112 janelas, 93 ligadas e 19 justificadas.
- Para achar a tela de uma rota: `npm run context -- /mercado`.

## Achados das auditorias sobre navegação
`npm run context -- shell` lista os problemas e as oportunidades do módulo `shell` (menu, Criar, voltar).
