# Navegação

> Regras vigentes em [padroes/interface.md](padroes/interface.md) (menu de baixo, página ou janela) e em [modulos/perfil.md](modulos/perfil.md) (Seu perfil pela foto); rotas e janelas no [inventario.md](inventario.md) (gerado).

## Estrutura
- **Menu de baixo** (`src/components/MenuBrilho.tsx`, `ORDEM`): Casa · Compras · Hoje · Finanças · Pessoal (Homya Seda, Gus 04/12/2026; Finanças desde 06/12; esta ordem e os ícones broto e carteira desde 14/12, DEC-M-179). O Hoje fica no meio e é sempre a página inicial; a rota `/eu` é a aba Pessoal e `/financas` é Finanças (o `/dinheiro` antigo leva para lá).
- **Seu perfil** abre pela foto no alto de toda aba, não pelo menu: Sua Mya, Sua casa, Você (Aparência, Avisos), Ajuda, Privacidade e conta, Plus (DEC-M-067).
- **O +** flutua logo acima do menu e abre o Criar: o campo da Mya e 6 quadradinhos (Tarefa, Conta, Gasto, Compra, Anotação, Agenda), o resto em pílulas (DEC-M-068).
- **A Mya** fica no alto das 5 abas, ao lado do troféu, e abre a conversa (DEC-M-222; Sua Mya, `/eu/mya`, fica em Pessoal › Mais do Pessoal); o campo da Mya, abaixo do título, abre o chat (`/pedir`) pronto para escrever (o microfone, já ouvindo); o + fica embaixo à direita (DEC-M-171); a conversa continua se a última foi há menos de 1 hora. Não há botão de IA no menu.
- **Ordem de toda aba** (DEC-M-066): título, cartão principal, a ideia da Mya numa linha, "Precisa de atenção" só quando há, a lista e "Mais de <aba>"; o ? e o calendário saíram do alto (o guia abre sozinho na 1ª vez) e o aviso de notificações é o ponto no sino.
- **Rotina, Tarefas e Agenda** moram no Hoje (só hoje e amanhã); o mês e o acerto ficam em Finanças, a semana na Casa.

## Página ou janela
- **Página** (rota própria em `src/app/(abas)`, com `Tela`, voltar com o nome de onde veio, `aba` que acende): o que a pessoa acompanha e a que volta (hábito, projeto, conta, Pontos, Para assistir).
- **Janela**: criar, mudar, pagar ou confirmar num passo. Janela que fecha fica montada com `aberta={false}`.
- Página nova = uma `Tabs.Screen` em `src/app/(abas)/_layout.tsx`; com item, `porItem(Pagina, 'id')`; exemplo em `EXEMPLOS` de `testes-web/telas.js`.

## Inventário
- 69 rotas e 111 janelas, páginas montadas e formulários (contagem do [inventario.md](inventario.md), gerado; ligações em [COVERAGE.json](../controle/COVERAGE.json)).
- Para achar a tela de uma rota: `npm run context -- /mercado`.

## Achados das auditorias sobre navegação
`npm run context -- shell` lista os problemas e as oportunidades do módulo `shell` (menu, Criar, voltar).
