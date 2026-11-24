# Progresso da auditoria

Última atualização: 24/11/2026. Para retomar, comece por aqui.

## Estado

| Passada | Situação |
|---|---|
| 1. Inventário | concluída (`INVENTORY.md`: 67 rotas, 93 janelas e páginas, peças, Criar, 17 hábitos, integrações, condições) |
| 2. Páginas | concluída na web (182 prints do cenário cheio no claro 375 e escuro 344; 8 em 320 px) |
| 3. Estados | concluída na web (novo, sem casa, deslogado, Grátis, anúncio, sem renda, carrinho, Hoje cheio, erro de tela); estados nativos bloqueados |
| 4. Fluxos e integração | concluída (20 roteiros de toque, 15 jornadas, 14 ligações entre módulos) |
| 5. Benchmarking e comportamento | concluída (16 fontes abertas, 8 categorias) |
| 6. Consistência visual, design system, acessibilidade | concluída no código e nos prints; leitor de tela e letra grande bloqueados |
| 7. Retenção, monetização, posicionamento | concluída (`BENCHMARK.md`, `USER-JOURNEYS.md`, `FINAL-REPORT.md`) |
| 8. Revisão adversarial | concluída (tabela em `FINAL-REPORT.md`; F-017 e F-020 corrigidos) |
| Seção 15. Questionar decisões | concluída (`PROPOSTAS.md`: 12 temas, três abordagens, diretriz contrariada, uso real do banco) |
| 9. Consolidação | concluída (`PRE-LAUNCH.md`, `ROADMAP.md`, `FINAL-REPORT.md`) |

## Cobertura

| Tipo | % | Conta |
|---|---|---|
| Estrutural (rotas e janelas inventariadas) | 100% | 160 de 160 |
| Visual (rotas vistas na tela) | 100% das rotas; 79% completas | 67 vistas; 53 completas e 14 parciais |
| Visual (janelas vistas por toque ou pela rota) | 40% | 37 completas, 53 só no código, 3 bloqueadas |
| Funcional (roteiros de toque) | 95% | 19 de 20 (pagar conta não achou o texto nos dados) |
| Funcional nativo (aparelho) | 0% | bloqueado; roteiro pronto em `PRE-LAUNCH.md` |

## Bloqueado (precisa de aparelho, loja ou ambiente de teste)

Compra e cancelamento do Plus; anúncio real; push; letra grande e leitor de tela; gestos e teclado nativos; entrar com Google e Apple; e-mail de recuperação;
dependente real e conflito entre moradores; Prévia com internet; conexão lenta; câmera e nota fiscal; widgets.

## Evidências

- `evidencias/evidencias-01-hoje-rotina-tarefas.pdf` (Hoje, Rotina, Tarefas, janelas do Criar e do sino)
- `evidencias/evidencias-02-pessoal-habitos.pdf` (Pessoal, 11 hábitos, anotações, Grátis)
- `evidencias/evidencias-03-casa.pdf` (Casa, moradores, mural, liga, votação, convite)
- `evidencias/evidencias-04-compras.pdf` (Compras, Mercado, Histórico, a quebra F-001)
- `evidencias/evidencias-05-dinheiro.pdf` (Dinheiro, contas, Plano, Análises, Carro, sem renda, Grátis)
- `evidencias/evidencias-06-perfil-ajustes-plus.pdf` (Seu perfil, Ajustes, Personalizar, Plus, Entrar, sem casa)
- `evidencias/evidencias-07-estados.pdf` (primeiro acesso, sem casa, deslogado, anúncio, 320 px, Grátis)
- Banco (somente leitura): contagens de uso, `client_errors`, políticas e avisos de segurança, consultados em 24/11/2026.

## Próximo passo

Resolver os P0 de `PRE-LAUNCH.md` e rodar o roteiro no aparelho. Ao retomar a auditoria, refazer os prints com `testes-web/telas.js`
depois das correções e marcar cada achado como resolvido aqui:

| Achado | Situação |
|---|---|
| F-001 a F-044 | abertos em 24/11/2026 |
