# AGENTS.md: instruções para qualquer IA no Homya (fonte única)

> Este é o arquivo canônico, lido pelo Claude (o CLAUDE.md só o importa) e por qualquer outra IA que o Gus ou o Marcel chamar.
> Curto de propósito: o resto se carrega **sob demanda**. Mapa do projeto: [HOMYA.md](HOMYA.md). Tudo em pt-BR (código, comentários, textos, commits).

## Como trabalhar (sempre)
1. Comece pelo menor contexto suficiente: `npm run context -- "<termo, ID, rota, tabela ou símbolo>"` dá a funcionalidade, as regras, as integrações,
   os problemas conhecidos e **as linhas exatas** do código. Leia só essas linhas antes de abrir arquivos inteiros.
2. Antes de mudar: `npm run impact -- <ID ou arquivo#Simbolo>` (o que mais é afetado, rotas, integrações, testes).
3. Protocolo completo (12 passos): [docs/product/protocolo-ia.md](docs/product/protocolo-ia.md). Economia de contexto nunca justifica pular dependência, segurança, regra de negócio ou teste.
4. **Mexeu em tela, janela ou peça?** Leia antes [docs/product/padroes/interface.md](docs/product/padroes/interface.md) (os padrões visuais e de interação aprovados).
   **Mexeu num módulo?** As regras e decisões dele estão em `docs/product/modulos/<módulo>.md` (bloco "Notas").
5. **Toda mudança funcional atualiza a documentação no mesmo PR** ([manutencao.md](docs/product/manutencao.md)): o catálogo da funcionalidade
   (`docs/product/catalogos/`), `npm run docs:gerar` e `npm run docs:check` (o CI roda). Decisão nova do Gus ou do Marcel vai para `catalogos/decisoes.yaml`.
   **Conector e Mya** (DEC-M-204): toda funcionalidade diz no campo `mcp` se o conector cobre (coberto, parcial, pendente ou fora, com o motivo); funcionalidade nova
   nasce com o bloco em `supabase/functions/homya-mcp` ou com o motivo, e tabela nova lida pelo app entra em `__tests__/mcp-cobertura.test.ts`.

## Regras do projeto (não quebrar)
- **O banco é o Supabase de produção do app novo** (projeto `homya-app`), sem staging; o esquema está versionado em `supabase/` com banco local para testar ([supabase/README.md](supabase/README.md)).
  Mudança no banco = migração aprovada pelo Marcel ou pelo Gus (um "ok" ao pedido que inclui a migração já basta, Gus 01/11), nunca aplicada sem esse ok.
  O PWA antigo (`casa-em-dia`) está aposentado: não se mexe nele, nem para migrações (Gus 01/11). Regra do banco nunca fica só no app.
  Sem dados pessoais nem segredos no repositório: do banco, só metadados.
- **Sair é só deste aparelho** (`signOut({ scope: 'local' })`): o padrão do Supabase apaga o login de todos os aparelhos da pessoa.
- **Segredos**: só a chave pública do Supabase, e só no `.env` (fora do git). A `service_role` nunca entra aqui.
- **Toda gravação passa pela fila** (`gravarLinha`, `chamarFuncao` em `src/dados/fila.ts`): a tela muda na hora e funciona sem internet.
  A leitura relê só o que mudou (`src/dados/partes.ts`): função nova do banco na fila = uma linha em `RPC_TABELAS`; o cliente tem os tipos do banco (`src/dados/banco.tipos.ts`, gerado: depois de cada migração, gere de novo; `chamarFuncao` e `gravarLinha` só aceitam nome que existe, e `solto` é o cliente sem tipos para o argumento null de propósito); tabela nova = uma parte em `PARTES` e as linhas dela em `TABELA_PARTES` (`regras/leitura.ts`).
- **Identidade visual: Homya Seda** (Gus, 04/12/2026, DEC-M-020; guia em [padroes/interface.md](docs/product/padroes/interface.md#homya-seda-a-identidade-nova-gus-04122026-dec-m-020)).
  Toda tela nova ou redesenhada segue a Seda à risca: cores de `src/tema/seda.ts` (`useSeda().cores`) e as peças `FundoLuz`, `CartaoVidro`, `CampoIA`,
  `Pilula`, `LinhaAgenda` e `MenuVidro`. **Só a Seda** (DEC-M-249): o estilo Caderno, a cor da casa, o fundo e o ícone saíram da Aparência (fica o Tema);
  os ramos `caderno` das peças ficam até serem limpos, e peça nova não precisa mais deles. **Seda mais limpa**: linhas com título 18 e linha de baixo 14, fundo liso. As telas antigas seguem no Suave (`src/tema/tokens.ts`: classes `bg-primary`… ou `useTema().cores`) até passarem,
  uma a uma, com prints e ok. **Cores só por token**: nada de cor fixa. A cor só em status, categoria e morador; o botão é invertido.
- **A Mya é a cara da IA** (Gus, 10/12/2026, DEC-M-069): onde a IA aparece, usa a peça `Mya` (`src/components/ui/mya`), nunca outro ícone; partes novas
  entram pelo catálogo `partes.ts`, sem mexer nas telas. Guia: [padroes/mya.md](docs/product/padroes/mya.md); fontes do desenho em `docs/design/mya/`.
  A Mya é a 5ª aba do menu de baixo, com as estrelinhas do Lucide só ali (exceção à DEC-M-069, DEC-M-250); no alto ficam o "homya.", o troféu, o sino e a foto (abre Você);
  o campo fino da Mya fica no alto da aba (em Finanças, logo abaixo do cartão principal) e abre o chat pronto para escrever (DEC-M-252); a sugestão dele convida para o que daria trabalho à mão, nunca o que a tela já mostra; o + fica embaixo à direita. Em todo texto que a pessoa lê, a IA do Homya
  se chama **Mya** (DEC-M-071); "IA" só para outras IAs (Conectar a sua IA) e nos nomes do código. A Mya e toda análise são só do Plus (DEC-M-062, DEC-M-064).
- **Ordem de toda aba** (Gus, 10/12/2026, DEC-M-066; sem título desde a DEC-M-252): o campo da Mya (em Compras, o campo do alto é o Anotar item, DEC-M-269; só Finanças tem antes o cartão principal: Hoje, Casa e Compras abrem direto na lista, nada de resumo que repete o que vem embaixo, DEC-M-260), a ideia da Mya numa linha, "Precisa de atenção"
  só quando há, a lista e "Mais de <aba>"; na lista, só a bolinha de marcar e, na tarefa, a do cronômetro no Plus (DEC-M-259); tocar na linha abre o resto, e o que já foi feito fica recolhido. Menu: Casa · Compras · Hoje · Finanças · Mya, cada ícone na cor da área (DEC-M-250, DEC-M-251).
- **Só o essencial da casa** (Gus, 27/12/2026, DEC-M-249): o Homya responde quanto a casa gasta e quem paga, o que fazer e quem faz, o que falta comprar e quem mora. Coisa nova que não responde a uma dessas perguntas pede o ok do Gus ou do Marcel antes.
- **No Homya tudo é da casa** (Gus, 22/12/2026, DEC-M-228): tudo é compartilhado entre quem mora junto; o que é individual vai para o Nivo, o app pessoal. Nada nasce "Só eu"; o filtro `soDaCasa` (`src/dados/regras/soCasa.ts`) tira da vista o que é só da pessoa, sem apagar no banco.
- **Contraste AA sempre** (texto 4,5:1; texto grande e o que se toca 3:1), conferido em `__tests__/seda.test.ts` (Seda) e `__tests__/tokens.test.ts` (Suave); cor nova entra lá. Detalhe em padroes/interface.md.
- **Use as peças de `src/components/ui`** antes de criar outra; peça nova entra lá e no `index.ts`.
- Ícones só do Lucide (`Icone`), traço 2. Toque com pelo menos 44 px. Campo com letra de 17 px. Erro de campo embaixo do campo, nunca em aviso.
- Layout ou navegação novos: prints antes, e aplica só com o ok do Marcel ou do Gus. Cada tela passa pelas 10 heurísticas de Nielsen.
- **Produção** (banco, dados, infraestrutura) e **publicação nas lojas**: só com o ok do Gus ou do Marcel. Merge na `main` publica a web (homya.app): só com o CI verde e, se mudou a tela, com o layout aprovado.
- **PR já pronto, com um envio só** (Gus, 14/12/2026, DEC-M-192): feche o lote, rode `npm run verificar` local, envie uma vez e abra o PR pronto para revisão (não em rascunho). O CI roda uma vez por commit; marcar como pronto não repete, então cada envio a mais é uma rodada a mais. **Lotes grandes e só os testes pertinentes** (Gus, 04/12/2026, DEC-M-021): junte o trabalho num lote e envie ao GitHub uma vez; o CI `Testes` seleciona por impacto (mexeu no Hoje, testes do Hoje), dispensa app em documentação pura e só roda a regressão completa para arquivo crítico (fila, dados, tema, peças compartilhadas, configuração), diff incerto ou acionamento manual; só `eas.json`/envio às lojas não roda a regressão. Merge pelo método "merge".
- Antes de enviar: `npm run ci:plan` se precisar entender a seleção, depois `npm run verificar` (seleção automática; `-- --tudo` para regressão). Consulte [Testes por impacto](docs/product/testes-por-impacto.md) para comandos, catálogo de casos, critérios e fallback. Não tratar seleção vazia ou ausência de ligação como cobertura. O lint (`eslint.config.mjs`) liga só as regras que acham bug (sonarjs e os hooks do React); as de estilo e as de alarme falso ficam desligadas, com o motivo ao lado. Regra nova desligada: diga por quê ali.

## Papéis
O Claude conduz o projeto inteiro: estratégia, especificação, documentação, desenvolvimento, testes e publicação (Gus, 03/12/2026, DEC-M-016).
Outra IA (ChatGPT, Codex, Gemini) só entra quando o Gus ou o Marcel pedir, como revisão independente: achados em `docs/product/catalogos/problemas.yaml`,
propostas em `docs/evolution/`, e o Claude confere antes de aplicar. O GitHub é a fonte compartilhada.
O Gus e o Marcel decidem com o mesmo peso: o ok de qualquer um dos dois aprova produto, layout, banco, produção e publicação (Gus, 03/12/2026, DEC-M-016).
Nada do que uma IA propõe vale como aprovado sem a decisão citada (quem, quando, onde).
Decisões gravadas só em branch que não entrou na `main` não valem (ex.: DEC-M-006 a DEC-M-014 e a DEC-M-015 de 02/12 do PR #328).

## Economia de tokens (o limite do plano das IAs é o custo real)
Cada chamada ao modelo relê o contexto inteiro: o que mais gasta é o **número de chamadas × o tamanho do contexto**, não a saída de um comando ([economia-de-tokens.md](docs/product/economia-de-tokens.md)).
- Agrupe numa resposta as chamadas independentes; não releia um arquivo só para confirmar a edição (a ferramenta já confirma).
- Verificar = **`npm run verificar`**, guiado pelo plano de impacto, com relatório compacto. Use `npm run test:catalog -- <termo>` ou `npm run test:module -- <ID>` para investigação direcionada. Não substitui os workflows aplicáveis no SHA final antes do merge.
- Região já conhecida: `npm run context -- <id> --compacto` (arquivo:linha) ou `rg -n` direto, e leia o intervalo; o `context` completo é para o que ainda não se conhece.
  Leia o arquivo inteiro quando o símbolo é o arquivo ou a mudança exige; não releia o que ainda está no contexto.
- Saída longa (log, JSON, teste): filtre na própria chamada (`| tail -20`, `--json` + resumo). Duas falhas seguidas no mesmo ponto: leia a causa antes de tentar de novo.
- Uma tarefa por thread. Subagente só quando o trabalho é grande e paralelo de verdade (ele carrega o contexto fixo de novo). Expo, EAS e rotas: [docs/product/padroes/expo.md](docs/product/padroes/expo.md) (sob demanda).

## Documentação derivada — sincronização automática

Catálogos YAML e notas manuais continuam fontes de verdade. Antes de verificar ou enviar, use `npm run docs:sync` (índice + documentos); não edite manualmente os derivados. O CI regenera antes de validar, sem dispensar referências, cobertura nova ou determinismo. Alterações geradas podem ser sincronizadas junto ao PR; não bloquear a regressão apenas por uma cópia derivada antiga. Nunca usar isso para omitir mudanças nos catálogos ou ignorar falhas do gerador.

## Foco do produto: a casa
Rumo vigente (Gus, 04/12/2026, DEC-M-019 e [ADR 0009](docs/product/decisoes/0009-foco-na-casa.md)): o Homya é para quem mora junto organizar a casa:
contas (quem paga, aviso quando alguém pagou), o orçamento doméstico do mês (no lugar da planilha), tarefas e compras. Prioridade nas telas da Casa, de Finanças e das Compras.
A IA é o **motor** que cria e configura as coisas por frase: só pelos blocos de `supabase/functions/homya-mcp` (conector da IA da pessoa e chat com a IA do Homya),
com o RLS da pessoa, atrás da flag `app_metadata.homya_2` enquanto está em testes ([módulo](docs/product/modulos/assistente.md)). A identidade é a Homya Seda (acima); a área escura `/h2`
e o assistente da v190 saíram. `docs/evolution/homya-2/`, o banco `homya-2` e os PRs #267 a #328 são só histórico. O lado pessoal fica como está; nada dele sai sem o ok
do Gus ou do Marcel. Nenhum dado pessoal no Git (nem e-mail).
