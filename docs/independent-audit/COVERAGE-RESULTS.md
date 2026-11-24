# Cobertura da validação independente

Base auditada `35ebd247863ca21dfb2acd26e37479aede6a43ea`. O manifesto é recursivo por arquivo versionado. As tabelas verificam existência e pontos de entrada. A execução web verifica erros, rota inválida e estouro horizontal no estado sintético da suíte. Ela não valida conteúdo esperado para toda rota, ações ou autorização.

| Área | Arquivos |
|---|---:|
| `src/app/` | 69 |
| `src/components/` | 177 |
| `src/dados/` | 160 |
| `__tests__/` | 122 |
| `testes-web/` | 3 |
| `scripts/` | 2 |
| `public/` | 24 |
| `.github/workflows/` | 1 |

O checkout contém tipos gerados do Supabase e código cliente. O manifesto não encontrou migrations SQL nem funções de servidor versionadas neste repositório.

[Manifesto por arquivo](evidence/inventory-files.txt) · [Ocorrências de superfícies sobrepostas](evidence/window-callsites.tsv) · [Resultados dos testes](VALIDATION-RUN.md)

Reconciliação de 67 rotas históricas e 93 janelas. A árvore tem 67 rotas e 2 layouts, incluindo 5 redirecionamentos de compatibilidade. Os IDs históricos são preservados. Endereços concretos de filhos dinâmicos podem expandir o denominador do smoke.

## Rotas

| ID | Rota | Fonte | Estado e método | Evidência / lacuna |
|---|---|---|---|---|
| R001 | `/` | [fonte](../../src/app/(abas)/index.tsx) | árvore: rota; web: Passou no smoke | [log](evidence/web-telas.log); CRUD, vazio/erro/offline, papéis, teclado, VoiceOver/Dynamic Type, abaixo da dobra e variantes por plano conforme aplicáveis |
| R002 | `/analises` | [fonte](../../src/app/(abas)/analises.tsx) | árvore: rota; web: Passou no smoke | [log](evidence/web-telas.log); CRUD, vazio/erro/offline, papéis, teclado, VoiceOver/Dynamic Type, abaixo da dobra e variantes por plano conforme aplicáveis |
| R003 | `/carro` | [fonte](../../src/app/(abas)/carro.tsx) | árvore: rota; web: Passou no smoke | [log](evidence/web-telas.log); CRUD, vazio/erro/offline, papéis, teclado, VoiceOver/Dynamic Type, abaixo da dobra e variantes por plano conforme aplicáveis |
| R004 | `/casa` | [fonte](../../src/app/(abas)/casa.tsx) | árvore: rota; web: Passou no smoke | [log](evidence/web-telas.log); CRUD, vazio/erro/offline, papéis, teclado, VoiceOver/Dynamic Type, abaixo da dobra e variantes por plano conforme aplicáveis |
| R005 | `/casa/atividade` | [fonte](../../src/app/(abas)/casa/atividade.tsx) | árvore: rota; web: Passou no smoke | [log](evidence/web-telas.log); CRUD, vazio/erro/offline, papéis, teclado, VoiceOver/Dynamic Type, abaixo da dobra e variantes por plano conforme aplicáveis |
| R006 | `/casa/filme/[id]` | [fonte](../../src/app/(abas)/casa/filme/[id].tsx) | árvore: filho parametrizado; web: sem fixture no smoke | [log](evidence/web-telas.log); CRUD, vazio/erro/offline, papéis, teclado, VoiceOver/Dynamic Type, abaixo da dobra e variantes por plano conforme aplicáveis |
| R007 | `/casa/filmes` | [fonte](../../src/app/(abas)/casa/filmes.tsx) | árvore: rota; web: Passou no smoke | [log](evidence/web-telas.log); CRUD, vazio/erro/offline, papéis, teclado, VoiceOver/Dynamic Type, abaixo da dobra e variantes por plano conforme aplicáveis |
| R008 | `/casa/liga` | [fonte](../../src/app/(abas)/casa/liga.tsx) | árvore: rota; web: Passou no smoke | [log](evidence/web-telas.log); CRUD, vazio/erro/offline, papéis, teclado, VoiceOver/Dynamic Type, abaixo da dobra e variantes por plano conforme aplicáveis |
| R009 | `/casa/morador/[id]` | [fonte](../../src/app/(abas)/casa/morador/[id].tsx) | árvore: filho parametrizado; web: Passou no smoke | [log](evidence/web-telas.log); CRUD, vazio/erro/offline, papéis, teclado, VoiceOver/Dynamic Type, abaixo da dobra e variantes por plano conforme aplicáveis |
| R010 | `/casa/moradores` | [fonte](../../src/app/(abas)/casa/moradores.tsx) | árvore: rota; web: Passou no smoke | [log](evidence/web-telas.log); CRUD, vazio/erro/offline, papéis, teclado, VoiceOver/Dynamic Type, abaixo da dobra e variantes por plano conforme aplicáveis |
| R011 | `/casa/mural` | [fonte](../../src/app/(abas)/casa/mural.tsx) | árvore: rota; web: Passou no smoke | [log](evidence/web-telas.log); CRUD, vazio/erro/offline, papéis, teclado, VoiceOver/Dynamic Type, abaixo da dobra e variantes por plano conforme aplicáveis |
| R012 | `/casa/nota/[id]` | [fonte](../../src/app/(abas)/casa/nota/[id].tsx) | árvore: alias → /nota/[id]; web: sem fixture no smoke | [log](evidence/web-telas.log); CRUD, vazio/erro/offline, papéis, teclado, VoiceOver/Dynamic Type, abaixo da dobra e variantes por plano conforme aplicáveis |
| R013 | `/casa/notas` | [fonte](../../src/app/(abas)/casa/notas.tsx) | árvore: alias → /notas; web: Passou no smoke | [log](evidence/web-telas.log); CRUD, vazio/erro/offline, papéis, teclado, VoiceOver/Dynamic Type, abaixo da dobra e variantes por plano conforme aplicáveis |
| R014 | `/casa/pontos` | [fonte](../../src/app/(abas)/casa/pontos.tsx) | árvore: rota; web: Passou no smoke | [log](evidence/web-telas.log); CRUD, vazio/erro/offline, papéis, teclado, VoiceOver/Dynamic Type, abaixo da dobra e variantes por plano conforme aplicáveis |
| R015 | `/casa/quem-fez` | [fonte](../../src/app/(abas)/casa/quem-fez.tsx) | árvore: rota; web: Passou no smoke | [log](evidence/web-telas.log); CRUD, vazio/erro/offline, papéis, teclado, VoiceOver/Dynamic Type, abaixo da dobra e variantes por plano conforme aplicáveis |
| R016 | `/casas` | [fonte](../../src/app/casas.tsx) | árvore: rota; web: Passou no smoke | [log](evidence/web-telas.log); CRUD, vazio/erro/offline, papéis, teclado, VoiceOver/Dynamic Type, abaixo da dobra e variantes por plano conforme aplicáveis |
| R017 | `/comodo/[id]` | [fonte](../../src/app/(abas)/comodo/[id].tsx) | árvore: filho parametrizado; web: Passou no smoke | [log](evidence/web-telas.log); CRUD, vazio/erro/offline, papéis, teclado, VoiceOver/Dynamic Type, abaixo da dobra e variantes por plano conforme aplicáveis |
| R018 | `/compras` | [fonte](../../src/app/(abas)/compras.tsx) | árvore: rota; web: Passou no smoke | [log](evidence/web-telas.log); CRUD, vazio/erro/offline, papéis, teclado, VoiceOver/Dynamic Type, abaixo da dobra e variantes por plano conforme aplicáveis |
| R019 | `/compras/compra/[id]` | [fonte](../../src/app/(abas)/compras/compra/[id].tsx) | árvore: filho parametrizado; web: Passou no smoke | [log](evidence/web-telas.log); CRUD, vazio/erro/offline, papéis, teclado, VoiceOver/Dynamic Type, abaixo da dobra e variantes por plano conforme aplicáveis |
| R020 | `/compras/lista/[k]` | [fonte](../../src/app/(abas)/compras/lista/[k].tsx) | árvore: filho parametrizado; web: Passou no smoke | [log](evidence/web-telas.log); CRUD, vazio/erro/offline, papéis, teclado, VoiceOver/Dynamic Type, abaixo da dobra e variantes por plano conforme aplicáveis |
| R021 | `/compras/mercado-da-casa` | [fonte](../../src/app/(abas)/compras/mercado-da-casa.tsx) | árvore: rota; web: Passou no smoke | [log](evidence/web-telas.log); CRUD, vazio/erro/offline, papéis, teclado, VoiceOver/Dynamic Type, abaixo da dobra e variantes por plano conforme aplicáveis |
| R022 | `/compras/produto/[k]` | [fonte](../../src/app/(abas)/compras/produto/[k].tsx) | árvore: filho parametrizado; web: Passou no smoke | [log](evidence/web-telas.log); CRUD, vazio/erro/offline, papéis, teclado, VoiceOver/Dynamic Type, abaixo da dobra e variantes por plano conforme aplicáveis |
| R023 | `/conta/[id]` | [fonte](../../src/app/(abas)/conta/[id].tsx) | árvore: filho parametrizado; web: Passou no smoke | [log](evidence/web-telas.log); CRUD, vazio/erro/offline, papéis, teclado, VoiceOver/Dynamic Type, abaixo da dobra e variantes por plano conforme aplicáveis |
| R024 | `/dinheiro` | [fonte](../../src/app/(abas)/dinheiro.tsx) | árvore: rota; web: Passou no smoke | [log](evidence/web-telas.log); CRUD, vazio/erro/offline, papéis, teclado, VoiceOver/Dynamic Type, abaixo da dobra e variantes por plano conforme aplicáveis |
| R025 | `/dinheiro/bolsos` | [fonte](../../src/app/(abas)/dinheiro/bolsos.tsx) | árvore: rota; web: Passou no smoke | [log](evidence/web-telas.log); CRUD, vazio/erro/offline, papéis, teclado, VoiceOver/Dynamic Type, abaixo da dobra e variantes por plano conforme aplicáveis |
| R026 | `/dinheiro/categoria/[k]` | [fonte](../../src/app/(abas)/dinheiro/categoria/[k].tsx) | árvore: filho parametrizado; web: Passou no smoke | [log](evidence/web-telas.log); CRUD, vazio/erro/offline, papéis, teclado, VoiceOver/Dynamic Type, abaixo da dobra e variantes por plano conforme aplicáveis |
| R027 | `/dinheiro/gastos` | [fonte](../../src/app/(abas)/dinheiro/gastos.tsx) | árvore: rota; web: Passou no smoke | [log](evidence/web-telas.log); CRUD, vazio/erro/offline, papéis, teclado, VoiceOver/Dynamic Type, abaixo da dobra e variantes por plano conforme aplicáveis |
| R028 | `/dinheiro/objetivo/[id]` | [fonte](../../src/app/(abas)/dinheiro/objetivo/[id].tsx) | árvore: filho parametrizado; web: Passou no smoke | [log](evidence/web-telas.log); CRUD, vazio/erro/offline, papéis, teclado, VoiceOver/Dynamic Type, abaixo da dobra e variantes por plano conforme aplicáveis |
| R029 | `/entrar` | [fonte](../../src/app/entrar.tsx) | árvore: rota; web: Passou no smoke | [log](evidence/web-telas.log); CRUD, vazio/erro/offline, papéis, teclado, VoiceOver/Dynamic Type, abaixo da dobra e variantes por plano conforme aplicáveis |
| R030 | `/eu` | [fonte](../../src/app/(abas)/eu.tsx) | árvore: rota; web: Passou no smoke | [log](evidence/web-telas.log); CRUD, vazio/erro/offline, papéis, teclado, VoiceOver/Dynamic Type, abaixo da dobra e variantes por plano conforme aplicáveis |
| R031 | `/eu/ajuda` | [fonte](../../src/app/(abas)/eu/ajuda.tsx) | árvore: rota; web: Passou no smoke | [log](evidence/web-telas.log); CRUD, vazio/erro/offline, papéis, teclado, VoiceOver/Dynamic Type, abaixo da dobra e variantes por plano conforme aplicáveis |
| R032 | `/eu/ajustes` | [fonte](../../src/app/(abas)/eu/ajustes/index.tsx) | árvore: rota; web: Passou no smoke | [log](evidence/web-telas.log); CRUD, vazio/erro/offline, papéis, teclado, VoiceOver/Dynamic Type, abaixo da dobra e variantes por plano conforme aplicáveis |
| R033 | `/eu/ajustes/avisos` | [fonte](../../src/app/(abas)/eu/ajustes/avisos.tsx) | árvore: rota; web: Passou no smoke | [log](evidence/web-telas.log); CRUD, vazio/erro/offline, papéis, teclado, VoiceOver/Dynamic Type, abaixo da dobra e variantes por plano conforme aplicáveis |
| R034 | `/eu/ajustes/pausa` | [fonte](../../src/app/(abas)/eu/ajustes/pausa.tsx) | árvore: rota; web: Passou no smoke | [log](evidence/web-telas.log); CRUD, vazio/erro/offline, papéis, teclado, VoiceOver/Dynamic Type, abaixo da dobra e variantes por plano conforme aplicáveis |
| R035 | `/eu/aparencia` | [fonte](../../src/app/(abas)/eu/aparencia.tsx) | árvore: rota; web: Passou no smoke | [log](evidence/web-telas.log); CRUD, vazio/erro/offline, papéis, teclado, VoiceOver/Dynamic Type, abaixo da dobra e variantes por plano conforme aplicáveis |
| R036 | `/eu/beneficios` | [fonte](../../src/app/(abas)/eu/beneficios.tsx) | árvore: rota; web: Passou no smoke | [log](evidence/web-telas.log); CRUD, vazio/erro/offline, papéis, teclado, VoiceOver/Dynamic Type, abaixo da dobra e variantes por plano conforme aplicáveis |
| R037 | `/eu/casas` | [fonte](../../src/app/(abas)/eu/casas.tsx) | árvore: rota; web: Passou no smoke | [log](evidence/web-telas.log); CRUD, vazio/erro/offline, papéis, teclado, VoiceOver/Dynamic Type, abaixo da dobra e variantes por plano conforme aplicáveis |
| R038 | `/eu/listas` | [fonte](../../src/app/(abas)/eu/listas.tsx) | árvore: rota; web: Passou no smoke | [log](evidence/web-telas.log); CRUD, vazio/erro/offline, papéis, teclado, VoiceOver/Dynamic Type, abaixo da dobra e variantes por plano conforme aplicáveis |
| R039 | `/eu/mensagens` | [fonte](../../src/app/(abas)/eu/mensagens.tsx) | árvore: rota; web: Passou no smoke | [log](evidence/web-telas.log); CRUD, vazio/erro/offline, papéis, teclado, VoiceOver/Dynamic Type, abaixo da dobra e variantes por plano conforme aplicáveis |
| R040 | `/eu/moedas` | [fonte](../../src/app/(abas)/eu/moedas.tsx) | árvore: rota; web: Passou no smoke | [log](evidence/web-telas.log); CRUD, vazio/erro/offline, papéis, teclado, VoiceOver/Dynamic Type, abaixo da dobra e variantes por plano conforme aplicáveis |
| R041 | `/eu/novidades` | [fonte](../../src/app/(abas)/eu/novidades.tsx) | árvore: rota; web: Passou no smoke | [log](evidence/web-telas.log); CRUD, vazio/erro/offline, papéis, teclado, VoiceOver/Dynamic Type, abaixo da dobra e variantes por plano conforme aplicáveis |
| R042 | `/eu/perfil` | [fonte](../../src/app/(abas)/eu/perfil/index.tsx) | árvore: rota; web: Passou no smoke | [log](evidence/web-telas.log); CRUD, vazio/erro/offline, papéis, teclado, VoiceOver/Dynamic Type, abaixo da dobra e variantes por plano conforme aplicáveis |
| R043 | `/eu/perfil/bordas` | [fonte](../../src/app/(abas)/eu/perfil/bordas.tsx) | árvore: rota; web: Passou no smoke | [log](evidence/web-telas.log); CRUD, vazio/erro/offline, papéis, teclado, VoiceOver/Dynamic Type, abaixo da dobra e variantes por plano conforme aplicáveis |
| R044 | `/eu/perfil/titulo` | [fonte](../../src/app/(abas)/eu/perfil/titulo.tsx) | árvore: rota; web: Passou no smoke | [log](evidence/web-telas.log); CRUD, vazio/erro/offline, papéis, teclado, VoiceOver/Dynamic Type, abaixo da dobra e variantes por plano conforme aplicáveis |
| R045 | `/eu/personalizar` | [fonte](../../src/app/(abas)/eu/personalizar/index.tsx) | árvore: rota; web: Passou no smoke | [log](evidence/web-telas.log); CRUD, vazio/erro/offline, papéis, teclado, VoiceOver/Dynamic Type, abaixo da dobra e variantes por plano conforme aplicáveis |
| R046 | `/eu/personalizar/[secao]` | [fonte](../../src/app/(abas)/eu/personalizar/[secao].tsx) | árvore: filho parametrizado; web: Passou no smoke | [log](evidence/web-telas.log); CRUD, vazio/erro/offline, papéis, teclado, VoiceOver/Dynamic Type, abaixo da dobra e variantes por plano conforme aplicáveis |
| R047 | `/eu/plus` | [fonte](../../src/app/(abas)/eu/plus.tsx) | árvore: rota; web: Passou no smoke | [log](evidence/web-telas.log); CRUD, vazio/erro/offline, papéis, teclado, VoiceOver/Dynamic Type, abaixo da dobra e variantes por plano conforme aplicáveis |
| R048 | `/eu/recompensas` | [fonte](../../src/app/(abas)/eu/recompensas.tsx) | árvore: rota; web: Passou no smoke | [log](evidence/web-telas.log); CRUD, vazio/erro/offline, papéis, teclado, VoiceOver/Dynamic Type, abaixo da dobra e variantes por plano conforme aplicáveis |
| R049 | `/eu/rotina` | [fonte](../../src/app/(abas)/eu/rotina/index.tsx) | árvore: alias → /rotina; web: Passou no smoke | [log](evidence/web-telas.log); CRUD, vazio/erro/offline, papéis, teclado, VoiceOver/Dynamic Type, abaixo da dobra e variantes por plano conforme aplicáveis |
| R050 | `/eu/semana` | [fonte](../../src/app/(abas)/eu/semana.tsx) | árvore: rota; web: Passou no smoke | [log](evidence/web-telas.log); CRUD, vazio/erro/offline, papéis, teclado, VoiceOver/Dynamic Type, abaixo da dobra e variantes por plano conforme aplicáveis |
| R051 | `/habito/[id]` | [fonte](../../src/app/(abas)/habito/[id]/index.tsx) | árvore: filho parametrizado; web: Passou no smoke | [log](evidence/web-telas.log); CRUD, vazio/erro/offline, papéis, teclado, VoiceOver/Dynamic Type, abaixo da dobra e variantes por plano conforme aplicáveis |
| R052 | `/habito/[id]/[ex]` | [fonte](../../src/app/(abas)/habito/[id]/[ex].tsx) | árvore: filho parametrizado; web: Passou no smoke | [log](evidence/web-telas.log); CRUD, vazio/erro/offline, papéis, teclado, VoiceOver/Dynamic Type, abaixo da dobra e variantes por plano conforme aplicáveis |
| R053 | `/habito/[id]/corrida/[dia]` | [fonte](../../src/app/(abas)/habito/[id]/corrida/[dia].tsx) | árvore: filho parametrizado; web: sem fixture no smoke | [log](evidence/web-telas.log); CRUD, vazio/erro/offline, papéis, teclado, VoiceOver/Dynamic Type, abaixo da dobra e variantes por plano conforme aplicáveis |
| R054 | `/habito/[id]/livro/[livro]` | [fonte](../../src/app/(abas)/habito/[id]/livro/[livro].tsx) | árvore: filho parametrizado; web: Passou no smoke | [log](evidence/web-telas.log); CRUD, vazio/erro/offline, papéis, teclado, VoiceOver/Dynamic Type, abaixo da dobra e variantes por plano conforme aplicáveis |
| R055 | `/habito/[id]/materia/[sid]` | [fonte](../../src/app/(abas)/habito/[id]/materia/[sid].tsx) | árvore: filho parametrizado; web: sem fixture no smoke | [log](evidence/web-telas.log); CRUD, vazio/erro/offline, papéis, teclado, VoiceOver/Dynamic Type, abaixo da dobra e variantes por plano conforme aplicáveis |
| R056 | `/historico` | [fonte](../../src/app/(abas)/historico.tsx) | árvore: rota; web: Passou no smoke | [log](evidence/web-telas.log); CRUD, vazio/erro/offline, papéis, teclado, VoiceOver/Dynamic Type, abaixo da dobra e variantes por plano conforme aplicáveis |
| R057 | `/hoje/editar` | [fonte](../../src/app/(abas)/hoje/editar.tsx) | árvore: alias → /eu/personalizar/hoje; web: Passou no smoke | [log](evidence/web-telas.log); CRUD, vazio/erro/offline, papéis, teclado, VoiceOver/Dynamic Type, abaixo da dobra e variantes por plano conforme aplicáveis |
| R058 | `/mercado` | [fonte](../../src/app/(abas)/mercado.tsx) | árvore: rota; web: Passou no smoke | [log](evidence/web-telas.log); CRUD, vazio/erro/offline, papéis, teclado, VoiceOver/Dynamic Type, abaixo da dobra e variantes por plano conforme aplicáveis |
| R059 | `/metas` | [fonte](../../src/app/(abas)/metas.tsx) | árvore: alias → /rotina; web: Passou no smoke | [log](evidence/web-telas.log); CRUD, vazio/erro/offline, papéis, teclado, VoiceOver/Dynamic Type, abaixo da dobra e variantes por plano conforme aplicáveis |
| R060 | `/nota/[id]` | [fonte](../../src/app/(abas)/nota/[id].tsx) | árvore: filho parametrizado; web: sem fixture no smoke | [log](evidence/web-telas.log); CRUD, vazio/erro/offline, papéis, teclado, VoiceOver/Dynamic Type, abaixo da dobra e variantes por plano conforme aplicáveis |
| R061 | `/notas` | [fonte](../../src/app/(abas)/notas.tsx) | árvore: rota; web: Passou no smoke | [log](evidence/web-telas.log); CRUD, vazio/erro/offline, papéis, teclado, VoiceOver/Dynamic Type, abaixo da dobra e variantes por plano conforme aplicáveis |
| R062 | `/plano` | [fonte](../../src/app/(abas)/plano.tsx) | árvore: rota; web: Passou no smoke | [log](evidence/web-telas.log); CRUD, vazio/erro/offline, papéis, teclado, VoiceOver/Dynamic Type, abaixo da dobra e variantes por plano conforme aplicáveis |
| R063 | `/projeto/[id]` | [fonte](../../src/app/(abas)/projeto/[id].tsx) | árvore: filho parametrizado; web: sem fixture no smoke | [log](evidence/web-telas.log); CRUD, vazio/erro/offline, papéis, teclado, VoiceOver/Dynamic Type, abaixo da dobra e variantes por plano conforme aplicáveis |
| R064 | `/rotina` | [fonte](../../src/app/(abas)/rotina.tsx) | árvore: rota; web: Passou no smoke | [log](evidence/web-telas.log); CRUD, vazio/erro/offline, papéis, teclado, VoiceOver/Dynamic Type, abaixo da dobra e variantes por plano conforme aplicáveis |
| R065 | `/rotina/[tipo]` | [fonte](../../src/app/(abas)/rotina/[tipo].tsx) | árvore: filho parametrizado; web: Passou no smoke | [log](evidence/web-telas.log); CRUD, vazio/erro/offline, papéis, teclado, VoiceOver/Dynamic Type, abaixo da dobra e variantes por plano conforme aplicáveis |
| R066 | `/tarefas` | [fonte](../../src/app/(abas)/tarefas.tsx) | árvore: rota; web: Passou no smoke | [log](evidence/web-telas.log); CRUD, vazio/erro/offline, papéis, teclado, VoiceOver/Dynamic Type, abaixo da dobra e variantes por plano conforme aplicáveis |
| R067 | `/voce` | [fonte](../../src/app/(abas)/voce.tsx) | árvore: rota; web: Passou no smoke | [log](evidence/web-telas.log); CRUD, vazio/erro/offline, papéis, teclado, VoiceOver/Dynamic Type, abaixo da dobra e variantes por plano conforme aplicáveis |
| LX001 | layout | [fonte](../../src/app/(abas)/_layout.tsx) | infraestrutura de navegação | configurações, reset e deep links nativos pendentes |
| LX002 | layout | [fonte](../../src/app/_layout.tsx) | infraestrutura de navegação | configurações, reset e deep links nativos pendentes |

Páginas HTML operacionais fora do Expo Router também constam do manifesto, incluindo painel, termos e caminhos de exclusão. O smoke do Expo Router não verifica essas páginas.

## Janelas e páginas componentes

| ID | Componente | Fonte | Estado e método | Evidência / lacuna |
|---|---|---|---|---|
| J001 | EscolherAtalhosDaSecao | [fonte](../../src/components/comum/AtalhosEditaveis.tsx#L39) | código: declaração L39 | Abertura condicional, filhos, CRUD, cancelamento, permissões, estados de erro e comportamento nativo conforme aplicável. |
| J002 | EscolherAtalhos | [fonte](../../src/components/casa/AtalhosDaCasa.tsx#L104) | código: declaração L104 | Abertura condicional, filhos, CRUD, cancelamento, permissões, estados de erro e comportamento nativo conforme aplicável. |
| J003 | EscolherCasa | [fonte](../../src/components/casa/Mais.tsx#L82) | código: declaração L82 | Abertura condicional, filhos, CRUD, cancelamento, permissões, estados de erro e comportamento nativo conforme aplicável. |
| J004 | EscolherCompras | [fonte](../../src/components/comum/Personalizar.tsx#L48) | código: declaração L48 | Abertura condicional, filhos, CRUD, cancelamento, permissões, estados de erro e comportamento nativo conforme aplicável. |
| J005 | EscolherPaleta | [fonte](../../src/components/EscolherPaleta.tsx#L10) | código: declaração L10 | Abertura condicional, filhos, CRUD, cancelamento, permissões, estados de erro e comportamento nativo conforme aplicável. |
| J006 | EscolherResumo | [fonte](../../src/components/hoje/Resumo.tsx#L151) | código: declaração L151 | Abertura condicional, filhos, CRUD, cancelamento, permissões, estados de erro e comportamento nativo conforme aplicável. |
| J007 | EscolherRotina | [fonte](../../src/components/rotina/PersonalizarRotina.tsx#L29) | código: declaração L29 | Abertura condicional, filhos, CRUD, cancelamento, permissões, estados de erro e comportamento nativo conforme aplicável. |
| J008 | Etapas | [fonte](../../src/components/ui/Etapas.tsx#L35) | código: declaração L35 | Abertura condicional, filhos, CRUD, cancelamento, permissões, estados de erro e comportamento nativo conforme aplicável. |
| J009 | FormDieta | [fonte](../../src/components/eu/FormDieta.tsx#L67) | código: declaração L67 | Abertura condicional, filhos, CRUD, cancelamento, permissões, estados de erro e comportamento nativo conforme aplicável. |
| J010 | FormHabito | [fonte](../../src/components/eu/FormHabito.tsx#L54) | código: declaração L54 | Abertura condicional, filhos, CRUD, cancelamento, permissões, estados de erro e comportamento nativo conforme aplicável. |
| J011 | FormObjetivo | [fonte](../../src/components/dinheiro/Guardar.tsx#L324) | código: declaração L324 | Abertura condicional, filhos, CRUD, cancelamento, permissões, estados de erro e comportamento nativo conforme aplicável. |
| J012 | FormTarefaDaMeta | [fonte](../../src/components/tarefas/JanelaTarefa.tsx#L125) | código: declaração L125 | Abertura condicional, filhos, CRUD, cancelamento, permissões, estados de erro e comportamento nativo conforme aplicável. |
| J013 | JanelaAbastecer | [fonte](../../src/components/dinheiro/Carro.tsx#L162) | código: declaração L162 | Abertura condicional, filhos, CRUD, cancelamento, permissões, estados de erro e comportamento nativo conforme aplicável. |
| J014 | JanelaBanco | [fonte](../../src/components/dinheiro/Banco.tsx#L15) | código: declaração L15 | Abertura condicional, filhos, CRUD, cancelamento, permissões, estados de erro e comportamento nativo conforme aplicável. |
| J015 | JanelaBeneficio | [fonte](../../src/components/eu/Beneficios.tsx#L25) | código: declaração L25 | Abertura condicional, filhos, CRUD, cancelamento, permissões, estados de erro e comportamento nativo conforme aplicável. |
| J016 | JanelaBloco | [fonte](../../src/components/rotina/JanelaBloco.tsx#L25) | código: declaração L25 | Abertura condicional, filhos, CRUD, cancelamento, permissões, estados de erro e comportamento nativo conforme aplicável. |
| J017 | JanelaCadastro | [fonte](../../src/components/dinheiro/Carro.tsx#L90) | código: declaração L90 | Abertura condicional, filhos, CRUD, cancelamento, permissões, estados de erro e comportamento nativo conforme aplicável. |
| J018 | JanelaCarroFeito | [fonte](../../src/components/dinheiro/Janelas.tsx#L1562) | código: declaração L1562 | Abertura condicional, filhos, CRUD, cancelamento, permissões, estados de erro e comportamento nativo conforme aplicável. |
| J019 | JanelaCodigo | [fonte](../../src/components/compras/CodigoDeBarras.tsx#L16) | código: declaração L16 | Abertura condicional, filhos, CRUD, cancelamento, permissões, estados de erro e comportamento nativo conforme aplicável. |
| J020 | JanelaComodo | [fonte](../../src/components/casa/Janelas.tsx#L214) | código: declaração L214 | Abertura condicional, filhos, CRUD, cancelamento, permissões, estados de erro e comportamento nativo conforme aplicável. |
| J021 | JanelaCompromisso | [fonte](../../src/components/tarefas/JanelaCompromisso.tsx#L18) | código: declaração L18 | Abertura condicional, filhos, CRUD, cancelamento, permissões, estados de erro e comportamento nativo conforme aplicável. |
| J022 | JanelaConta | [fonte](../../src/components/dinheiro/Janelas.tsx#L97) | código: declaração L97 | Abertura condicional, filhos, CRUD, cancelamento, permissões, estados de erro e comportamento nativo conforme aplicável. |
| J023 | JanelaConvidarAgora | [fonte](../../src/components/casa/ConvidarAgora.tsx#L10) | código: declaração L10 | Abertura condicional, filhos, CRUD, cancelamento, permissões, estados de erro e comportamento nativo conforme aplicável. |
| J024 | JanelaDivisao | [fonte](../../src/components/dinheiro/Plano.tsx#L65) | código: declaração L65 | Abertura condicional, filhos, CRUD, cancelamento, permissões, estados de erro e comportamento nativo conforme aplicável. |
| J025 | JanelaDoItem | [fonte](../../src/components/eu/Moedas.tsx#L19) | código: declaração L19 | Abertura condicional, filhos, CRUD, cancelamento, permissões, estados de erro e comportamento nativo conforme aplicável. |
| J026 | JanelaEditarCasa | [fonte](../../src/components/casa/EditarCasa.tsx#L18) | código: declaração L18 | Abertura condicional, filhos, CRUD, cancelamento, permissões, estados de erro e comportamento nativo conforme aplicável. |
| J027 | JanelaEditarObjetivo | [fonte](../../src/components/dinheiro/Guardar.tsx#L250) | código: declaração L250 | Abertura condicional, filhos, CRUD, cancelamento, permissões, estados de erro e comportamento nativo conforme aplicável. |
| J028 | JanelaEditarPerfil | [fonte](../../src/components/eu/Perfil.tsx#L136) | código: declaração L136 | Abertura condicional, filhos, CRUD, cancelamento, permissões, estados de erro e comportamento nativo conforme aplicável. |
| J029 | JanelaEmCasa | [fonte](../../src/components/compras/EmCasa.tsx#L15) | código: declaração L15 | Abertura condicional, filhos, CRUD, cancelamento, permissões, estados de erro e comportamento nativo conforme aplicável. |
| J030 | JanelaEntrada | [fonte](../../src/components/dinheiro/Janelas.tsx#L1412) | código: declaração L1412 | Abertura condicional, filhos, CRUD, cancelamento, permissões, estados de erro e comportamento nativo conforme aplicável. |
| J031 | JanelaEtapa | [fonte](../../src/components/tarefas/Etapa.tsx#L15) | código: declaração L15 | Abertura condicional, filhos, CRUD, cancelamento, permissões, estados de erro e comportamento nativo conforme aplicável. |
| J032 | JanelaExcluir | [fonte](../../src/components/eu/Conta.tsx#L42) | código: declaração L42 | Abertura condicional, filhos, CRUD, cancelamento, permissões, estados de erro e comportamento nativo conforme aplicável. |
| J033 | JanelaExcluir | [fonte](../../src/components/ui/Excluir.tsx#L49) | código: declaração L49 | Abertura condicional, filhos, CRUD, cancelamento, permissões, estados de erro e comportamento nativo conforme aplicável. |
| J034 | JanelaFale | [fonte](../../src/components/eu/Ajuda.tsx#L175) | código: declaração L175 | Abertura condicional, filhos, CRUD, cancelamento, permissões, estados de erro e comportamento nativo conforme aplicável. |
| J035 | JanelaFaxina | [fonte](../../src/components/casa/Janelas.tsx#L313) | código: declaração L313 | Abertura condicional, filhos, CRUD, cancelamento, permissões, estados de erro e comportamento nativo conforme aplicável. |
| J036 | JanelaGastos | [fonte](../../src/components/dinheiro/Janelas.tsx#L766) | código: declaração L766 | Abertura condicional, filhos, CRUD, cancelamento, permissões, estados de erro e comportamento nativo conforme aplicável. |
| J037 | JanelaGasto | [fonte](../../src/components/dinheiro/Janelas.tsx#L978) | código: declaração L978 | Abertura condicional, filhos, CRUD, cancelamento, permissões, estados de erro e comportamento nativo conforme aplicável. |
| J038 | JanelaHabito | [fonte](../../src/components/eu/JanelaHabito.tsx#L37) | código: declaração L37 | Abertura condicional, filhos, CRUD, cancelamento, permissões, estados de erro e comportamento nativo conforme aplicável. |
| J039 | JanelaIdeias | [fonte](../../src/components/eu/JanelaIdeias.tsx#L21) | código: declaração L21 | Abertura condicional, filhos, CRUD, cancelamento, permissões, estados de erro e comportamento nativo conforme aplicável. |
| J040 | JanelaIdeias | [fonte](../../src/components/tarefas/Ideias.tsx#L21) | código: declaração L21 | Abertura condicional, filhos, CRUD, cancelamento, permissões, estados de erro e comportamento nativo conforme aplicável. |
| J041 | JanelaInstalar | [fonte](../../src/components/hoje/Instalar.tsx#L72) | código: declaração L72 | Abertura condicional, filhos, CRUD, cancelamento, permissões, estados de erro e comportamento nativo conforme aplicável. |
| J042 | JanelaItem | [fonte](../../src/components/compras/Item.tsx#L19) | código: declaração L19 | [V07 falhou](evidence/jest-regressions.log) com histórico sem preço; controle sem histórico passou. CRUD e gestos pendentes. |
| J043 | JanelaItem | [fonte](../../src/components/dinheiro/Carro.tsx#L468) | código: declaração L468 | Abertura condicional, filhos, CRUD, cancelamento, permissões, estados de erro e comportamento nativo conforme aplicável. |
| J044 | JanelaKm | [fonte](../../src/components/dinheiro/Carro.tsx#L419) | código: declaração L419 | Abertura condicional, filhos, CRUD, cancelamento, permissões, estados de erro e comportamento nativo conforme aplicável. |
| J045 | JanelaLancar | [fonte](../../src/components/dinheiro/Guardar.tsx#L242) | código: declaração L242 | Abertura condicional, filhos, CRUD, cancelamento, permissões, estados de erro e comportamento nativo conforme aplicável. |
| J046 | JanelaLimite | [fonte](../../src/components/dinheiro/Plano.tsx#L196) | código: declaração L196 | Abertura condicional, filhos, CRUD, cancelamento, permissões, estados de erro e comportamento nativo conforme aplicável. |
| J047 | JanelaMercado | [fonte](../../src/components/compras/Mercado.tsx#L23) | código: declaração L23 | Abertura condicional, filhos, CRUD, cancelamento, permissões, estados de erro e comportamento nativo conforme aplicável. |
| J048 | JanelaMeta | [fonte](../../src/components/casa/Janelas.tsx#L50) | código: declaração L50 | Abertura condicional, filhos, CRUD, cancelamento, permissões, estados de erro e comportamento nativo conforme aplicável. |
| J049 | JanelaMudarDia | [fonte](../../src/components/rotina/JanelaMudarDia.tsx#L25) | código: declaração L25 | Abertura condicional, filhos, CRUD, cancelamento, permissões, estados de erro e comportamento nativo conforme aplicável. |
| J050 | JanelaNota | [fonte](../../src/components/compras/NotaFiscal.tsx#L26) | código: declaração L26 | V09 com nota sintética; scanner, parser de serviço e NFC-e isolada pendentes. |
| J051 | JanelaNovaLista | [fonte](../../src/components/compras/Outras.tsx#L273) | código: declaração L273 | Abertura condicional, filhos, CRUD, cancelamento, permissões, estados de erro e comportamento nativo conforme aplicável. |
| J052 | JanelaNovoBolso | [fonte](../../src/components/dinheiro/Bolso.tsx#L143) | código: declaração L143 | Abertura condicional, filhos, CRUD, cancelamento, permissões, estados de erro e comportamento nativo conforme aplicável. |
| J053 | JanelaObjetivo | [fonte](../../src/components/dinheiro/Guardar.tsx#L72) | código: declaração L72 | Abertura condicional, filhos, CRUD, cancelamento, permissões, estados de erro e comportamento nativo conforme aplicável. |
| J054 | JanelaPagar | [fonte](../../src/components/dinheiro/Janelas.tsx#L582) | código: declaração L582 | Abertura condicional, filhos, CRUD, cancelamento, permissões, estados de erro e comportamento nativo conforme aplicável. |
| J055 | JanelaParte | [fonte](../../src/components/dinheiro/Plano.tsx#L167) | código: declaração L167 | Abertura condicional, filhos, CRUD, cancelamento, permissões, estados de erro e comportamento nativo conforme aplicável. |
| J056 | JanelaPix | [fonte](../../src/components/dinheiro/Janelas.tsx#L1511) | código: declaração L1511 | Abertura condicional, filhos, CRUD, cancelamento, permissões, estados de erro e comportamento nativo conforme aplicável. |
| J057 | JanelaPlanos | [fonte](../../src/components/eu/Planos.tsx#L22) | código: declaração L22 | Predicado V06 executado; elegibilidade, indisponibilidade, restore e compra sandbox bloqueados. |
| J058 | JanelaPreco | [fonte](../../src/components/compras/Preco.tsx#L22) | código: declaração L22 | Abertura condicional, filhos, CRUD, cancelamento, permissões, estados de erro e comportamento nativo conforme aplicável. |
| J059 | JanelaProjetos | [fonte](../../src/components/tarefas/Projetos.tsx#L19) | código: declaração L19 | Abertura condicional, filhos, CRUD, cancelamento, permissões, estados de erro e comportamento nativo conforme aplicável. |
| J060 | JanelaRegistrar | [fonte](../../src/components/compras/Registrar.tsx#L25) | código: declaração L25 | Abertura condicional, filhos, CRUD, cancelamento, permissões, estados de erro e comportamento nativo conforme aplicável. |
| J061 | JanelaRemedio | [fonte](../../src/components/tarefas/JanelaRemedio.tsx#L41) | código: declaração L41 | [V11 falhou](evidence/jest-regressions.log) em horário e vigência, por hook/regra; formulário e histórico nativo pendentes. |
| J062 | JanelaRendaDoBolso | [fonte](../../src/components/dinheiro/Bolso.tsx#L180) | código: declaração L180 | Abertura condicional, filhos, CRUD, cancelamento, permissões, estados de erro e comportamento nativo conforme aplicável. |
| J063 | JanelaRenda | [fonte](../../src/components/dinheiro/Janelas.tsx#L1271) | código: declaração L1271 | Abertura condicional, filhos, CRUD, cancelamento, permissões, estados de erro e comportamento nativo conforme aplicável. |
| J064 | JanelaSenha | [fonte](../../src/components/eu/Conta.tsx#L89) | código: declaração L89 | Abertura condicional, filhos, CRUD, cancelamento, permissões, estados de erro e comportamento nativo conforme aplicável. |
| J065 | JanelaSobra | [fonte](../../src/components/dinheiro/Sobra.tsx#L33) | código: declaração L33 | Abertura condicional, filhos, CRUD, cancelamento, permissões, estados de erro e comportamento nativo conforme aplicável. |
| J066 | JanelaSuporte | [fonte](../../src/components/eu/Suporte.tsx#L13) | código: declaração L13 | Abertura condicional, filhos, CRUD, cancelamento, permissões, estados de erro e comportamento nativo conforme aplicável. |
| J067 | JanelaTarefa | [fonte](../../src/components/tarefas/JanelaTarefa.tsx#L76) | código: declaração L76 | Abertura condicional, filhos, CRUD, cancelamento, permissões, estados de erro e comportamento nativo conforme aplicável. |
| J068 | JanelaVerba | [fonte](../../src/components/dinheiro/Carro.tsx#L325) | código: declaração L325 | Abertura condicional, filhos, CRUD, cancelamento, permissões, estados de erro e comportamento nativo conforme aplicável. |
| J069 | JanelaVoto | [fonte](../../src/components/casa/Janelas.tsx#L144) | código: declaração L144 | Abertura condicional, filhos, CRUD, cancelamento, permissões, estados de erro e comportamento nativo conforme aplicável. |
| J070 | JanelasDoCriar | [fonte](../../src/components/Criar.tsx#L60) | código: declaração L60 | Abertura condicional, filhos, CRUD, cancelamento, permissões, estados de erro e comportamento nativo conforme aplicável. |
| J071 | Janela | [fonte](../../src/components/ui/Janela.tsx#L25) | código: declaração L25 | Abertura condicional, filhos, CRUD, cancelamento, permissões, estados de erro e comportamento nativo conforme aplicável. |
| J072 | MontarCasa | [fonte](../../src/components/casa/MontarCasa.tsx#L31) | código: declaração L31 | Abertura condicional, filhos, CRUD, cancelamento, permissões, estados de erro e comportamento nativo conforme aplicável. |
| J073 | MontarMes | [fonte](../../src/components/dinheiro/MontarMes.tsx#L33) | código: declaração L33 | Abertura condicional, filhos, CRUD, cancelamento, permissões, estados de erro e comportamento nativo conforme aplicável. |
| J074 | MontarRotina | [fonte](../../src/components/rotina/MontarRotina.tsx#L70) | código: declaração L70 | Abertura condicional, filhos, CRUD, cancelamento, permissões, estados de erro e comportamento nativo conforme aplicável. |
| J075 | PaginaBordas | [fonte](../../src/components/eu/Perfil.tsx#L312) | código: declaração L312 | Abertura condicional, filhos, CRUD, cancelamento, permissões, estados de erro e comportamento nativo conforme aplicável. |
| J076 | PaginaCompra | [fonte](../../src/components/compras/UmaCompra.tsx#L21) | código: declaração L21 | Abertura condicional, filhos, CRUD, cancelamento, permissões, estados de erro e comportamento nativo conforme aplicável. |
| J077 | PaginaDaLiga | [fonte](../../src/components/casa/Liga.tsx#L30) | código: declaração L30 | Abertura condicional, filhos, CRUD, cancelamento, permissões, estados de erro e comportamento nativo conforme aplicável. |
| J078 | PaginaDaNota | [fonte](../../src/components/casa/Notas.tsx#L112) | código: declaração L112 | Abertura condicional, filhos, CRUD, cancelamento, permissões, estados de erro e comportamento nativo conforme aplicável. |
| J079 | PaginaDividirGasto | [fonte](../../src/components/dinheiro/Dividir.tsx#L414) | código: declaração L414 | Abertura condicional, filhos, CRUD, cancelamento, permissões, estados de erro e comportamento nativo conforme aplicável. |
| J080 | PaginaDividir | [fonte](../../src/components/dinheiro/Dividir.tsx#L115) | código: declaração L115 | Abertura condicional, filhos, CRUD, cancelamento, permissões, estados de erro e comportamento nativo conforme aplicável. |
| J081 | PaginaDoFilme | [fonte](../../src/components/casa/Filmes.tsx#L52) | código: declaração L52 | Abertura condicional, filhos, CRUD, cancelamento, permissões, estados de erro e comportamento nativo conforme aplicável. |
| J082 | PaginaFilmes | [fonte](../../src/components/casa/Filmes.tsx#L42) | código: declaração L42 | Abertura condicional, filhos, CRUD, cancelamento, permissões, estados de erro e comportamento nativo conforme aplicável. |
| J083 | PaginaMercadoDaCasa | [fonte](../../src/components/compras/MercadoDaCasa.tsx#L19) | código: declaração L19 | Abertura condicional, filhos, CRUD, cancelamento, permissões, estados de erro e comportamento nativo conforme aplicável. |
| J084 | PaginaMoradores | [fonte](../../src/components/casa/Moradores.tsx#L15) | código: declaração L15 | Abertura condicional, filhos, CRUD, cancelamento, permissões, estados de erro e comportamento nativo conforme aplicável. |
| J085 | PaginaMorador | [fonte](../../src/components/casa/Morador.tsx#L23) | código: declaração L23 | Abertura condicional, filhos, CRUD, cancelamento, permissões, estados de erro e comportamento nativo conforme aplicável. |
| J086 | PaginaMural | [fonte](../../src/components/casa/Mural.tsx#L52) | código: declaração L52 | Abertura condicional, filhos, CRUD, cancelamento, permissões, estados de erro e comportamento nativo conforme aplicável. |
| J087 | PaginaNaCasa | [fonte](../../src/components/casa/NaCasa.tsx#L23) | código: declaração L23 | Abertura condicional, filhos, CRUD, cancelamento, permissões, estados de erro e comportamento nativo conforme aplicável. |
| J088 | PaginaNotas | [fonte](../../src/components/casa/Notas.tsx#L90) | código: declaração L90 | Abertura condicional, filhos, CRUD, cancelamento, permissões, estados de erro e comportamento nativo conforme aplicável. |
| J089 | PaginaPerfil | [fonte](../../src/components/eu/Perfil.tsx#L84) | código: declaração L84 | Abertura condicional, filhos, CRUD, cancelamento, permissões, estados de erro e comportamento nativo conforme aplicável. |
| J090 | PaginaPontos | [fonte](../../src/components/casa/Pontos.tsx#L54) | código: declaração L54 | Abertura condicional, filhos, CRUD, cancelamento, permissões, estados de erro e comportamento nativo conforme aplicável. |
| J091 | PaginaProduto | [fonte](../../src/components/compras/Produto.tsx#L13) | código: declaração L13 | Abertura condicional, filhos, CRUD, cancelamento, permissões, estados de erro e comportamento nativo conforme aplicável. |
| J092 | PaginaQuemFez | [fonte](../../src/components/casa/QuemFez.tsx#L42) | código: declaração L42 | Abertura condicional, filhos, CRUD, cancelamento, permissões, estados de erro e comportamento nativo conforme aplicável. |
| J093 | PaginaTitulo | [fonte](../../src/components/eu/Perfil.tsx#L294) | código: declaração L294 | Abertura condicional, filhos, CRUD, cancelamento, permissões, estados de erro e comportamento nativo conforme aplicável. |

## Superfícies complementares

O índice de ocorrências abaixo é uma busca por tags JSX. Uma ocorrência pode reutilizar janela já inventariada, representar um filho ou ser apenas infraestrutura. São candidatas à inspeção e interação, sem crédito automático de cobertura.

| ID | Tag | Ocorrências | Revisão |
|---|---|---:|---|
| JX001 | `BarraDaJanela` | 2 | chrome da janela, infraestrutura; [pontos de entrada](evidence/window-callsites.tsv) |
| JX002 | `JanelaCriar` | 1 | candidata; condições, filhos e permissões pendentes; [pontos de entrada](evidence/window-callsites.tsv) |
| JX003 | `JanelaDePontos` | 1 | candidata; condições, filhos e permissões pendentes; [pontos de entrada](evidence/window-callsites.tsv) |
| JX004 | `JanelaEditar` | 2 | candidata; condições, filhos e permissões pendentes; [pontos de entrada](evidence/window-callsites.tsv) |
| JX005 | `JanelaLiberar` | 1 | candidata; condições, filhos e permissões pendentes; [pontos de entrada](evidence/window-callsites.tsv) |
| JX006 | `JanelasDosAvisos` | 1 | candidata; condições, filhos e permissões pendentes; [pontos de entrada](evidence/window-callsites.tsv) |

### Filhos, permissões e estados localizados

| ID | Superfície | Evidência e escopo |
|---|---|---|
| JX007 | J042 → Repetir na lista | [Fonte](../../src/components/compras/Item.tsx#L103); tela condicional. Testar prazo livre, retorno, salvar e desfazer. |
| JX008 | J042 → Seção do mercado | [Fonte](../../src/components/compras/Item.tsx#L137); mutação compartilhada. Testar segundo membro e autorização no banco de teste. |
| JX009 | J042 → Anotar preço | [Fonte](../../src/components/compras/Item.tsx#L136); depende do item e histórico. V07 interrompe um dos pontos de entrada. Testar salvar preço, campo inválido e voltar. |
| JX010 | Compras → scanner e permissão | [Ponto de entrada](../../src/app/(abas)/compras.tsx#L297); câmera nativa, negação, cancelamento e scanner web pendentes. |
| JX011 | J061 → vigência e regras semanais | [Componente](../../src/components/tarefas/JanelaRemedio.tsx); V11 cobre regra, formulário, permissão de notificação, histórico e persistência pendentes. |

A busca por tags não enumera todos os estados internos, diálogos com outros nomes ou prompts do sistema.

A cobertura permanece aberta para interação web fora da rolagem exercitada, evidência visual recursiva, todas as variantes e acessibilidade nativa, e autorização com banco isolado.
