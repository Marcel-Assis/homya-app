# AGENTS.md: instruções para qualquer IA no Homya (fonte única)

> Este é o arquivo canônico, lido pelo Claude (o CLAUDE.md só o importa), pelo ChatGPT/Codex e por qualquer outra IA.
> Curto de propósito: o resto se carrega **sob demanda**. Mapa do projeto: [HOMYA.md](HOMYA.md). Tudo em pt-BR (código, comentários, textos, commits).

## Direção vigente do Homya 2.0 — leia antes de implementar (DEC-M-015, 02/12/2026)

O Homya 2.0 é um **ecossistema de organização pessoal operável pela IA escolhida pelo usuário**, não um chatbot Gemini. Leia primeiro [arquitetura-core.md](docs/evolution/homya-2/arquitetura-core.md) (normativa), [mvp.md](docs/evolution/homya-2/mvp.md) (ordem de entrega) e o cabeçalho de [execucao.md](docs/evolution/homya-2/execucao.md) (evidências atuais). A implementação em desenvolvimento encontra-se nas branches H2/PRs indicados no documento vivo; a main representa o produto H1 publicado. Não inferir direção atual de documentos históricos ou nomes de branches.

IA externa é cliente que descobre capacidades, consulta dados autorizados, propõe espaços/componentes/configurações e operações. Homya Core valida, exige autorização, coordena gravadores canônicos e devolve recibos. Interface visual manual tem a mesma autoridade. Priorizar Homya Connect independente de fornecedor, primeira integração oficial real e composição de componentes; não ampliar gateway Gemini como caminho crítico. Assinatura não é automaticamente acesso API; validar suporte oficial, autenticação, escopos, revogação, regras comerciais e custos. Sem pagamento ou fallback automático, SQL arbitrário, exposição de dados, migração/deploy não autorizados. Gemini candidato permanece opcional e desligado. DEC-M-015 prevalece sobre qualquer orientação anterior conflitante, sem revogar segurança, LGPD, E2EE como objetivo futuro, G-DADOS, G-SEG, G-CODIGO ou aprovação visual.

**UI/UX H2:** antes de projetar o Workspace, leia [experiencia.md, seção 6.1](docs/evolution/homya-2/experiencia.md). Notion (composição e espaços), Scratch (composição de capacidades) e JARVIS (continuidade da experiência) são referências conceituais, não layouts a copiar. Direção moderna, clean e personalizável; identidade e navegação definitivas ainda exigem protótipos e aprovação. Não confundir padrões H1 com identidade final H2 nem retomar layouts descartados.

## Como trabalhar (sempre)
1. Comece pelo menor contexto suficiente: `npm run context -- "<termo, ID, rota, tabela ou símbolo>"` dá a funcionalidade, as regras, as integrações,
   os problemas conhecidos e **as linhas exatas** do código. Leia só essas linhas antes de abrir arquivos inteiros.
2. Antes de mudar: `npm run impact -- <ID ou arquivo#Simbolo>` (o que mais é afetado, rotas, integrações, testes).
3. Protocolo completo (12 passos): [docs/product/protocolo-ia.md](docs/product/protocolo-ia.md). Economia de contexto nunca justifica pular dependência, segurança, regra de negócio ou teste.
4. **Mexeu em tela, janela ou peça?** Leia antes [docs/product/padroes/interface.md](docs/product/padroes/interface.md) (os padrões visuais e de interação aprovados).
   **Mexeu num módulo?** As regras e decisões dele estão em `docs/product/modulos/<módulo>.md` (bloco "Notas").
5. **Toda mudança funcional atualiza a documentação no mesmo PR** ([manutencao.md](docs/product/manutencao.md)): o catálogo da funcionalidade
   (`docs/product/catalogos/`), `npm run docs:gerar` e `npm run docs:check` (o CI roda). Decisão nova do Marcel vai para `catalogos/decisoes.yaml`.

## Padrão de engenharia (obrigatório)
Leia [engenharia.md](docs/product/padroes/engenharia.md) antes de implementar ou refatorar. DEC-M-008/G-CODIGO: Clean Code e SOLID pragmáticos, módulos coesos, domínio puro, uma regra/gravador canônico, dependências explícitas, contratos tipados, erros e estados honestos. Não duplicar, mascarar falha, relaxar gates ou criar abstrações sem necessidade. Biblioteca nova só com justificativa e compatibilidade comprovada; preservar G-DADOS, testes e documentação. Não substituir auditoria por métrica de linhas.

Testes web: siga [testes-web.md](docs/product/padroes/testes-web.md) (DEC-M-009). Quick/Integration para investigação com rotas explícitas; Full obrigatório no SHA funcional final. Não reduzir cobertura nem remover testes pela contagem; medir tempos por etapa e agrupar mudanças coesas.

## Regras do projeto (não quebrar)
- **Bancos separados (DEC-M-013, 01/12/2026):** `homya-app` (ref `btxhdniugpyfmhtspiqj`) preserva o Homya 1 e seus usuários; `homya-2` (ref `tfqhesvkpmleiligoekr`) é o ambiente isolado do MVP pessoal. Confirmar explicitamente o projeto-alvo antes de qualquer consulta ou mudança; jamais aplicar migração de desenvolvimento em H1. Não apontar deploys automaticamente ao novo banco antes de validar schema, Auth, RLS, Storage e configurações. O esquema H1 está versionado em `supabase/` com banco local para testar ([supabase/README.md](supabase/README.md)); não executar seu baseline/migrações em H2. H2 começa vazio: tabelas criadas apenas junto da fatia funcional necessária, com migrações, tipos, fixtures e CI isolados; workdir proposto `ambientes/homya-2/` a inicializar no primeiro lote de schema. Consultar [transicao-dados.md](docs/evolution/homya-2/transicao-dados.md) §5. Até o MVP terminar, cadastro H2 exclusivamente do proprietário; bloquear inscrições públicas e acesso anônimo antes de conectar o cliente.
  Mudança no banco = migração aprovada pelo Marcel (um "ok" ao pedido que inclui a migração já basta, Marcel 01/11), nunca aplicada sem esse ok.
  O PWA antigo (`casa-em-dia`) está aposentado; pausa autorizada por Marcel em 01/12 (DEC-M-013). Não excluí-lo nem usá-lo para migrações. Regra do banco nunca fica só no app.
  Sem dados pessoais nem segredos no repositório: do banco, só metadados. H2: seguir obrigatoriamente [padrão de engenharia de dados](docs/product/padroes/banco-homya-2.md) antes de modelar, migrar ou integrar dados; integridade relacional, titularidade, RLS/grants, contratos, classificação, criptografia proporcional, testes e dicionário/mapeamento H1→H2. ADR 0007 mantém E2EE fora do MVP, sem alegação global.
- **Sair é só deste aparelho** (`signOut({ scope: 'local' })`): o padrão do Supabase apaga o login de todos os aparelhos da pessoa.
- **Segredos**: só a chave pública do Supabase, e só no `.env` (fora do git). A `service_role` nunca entra aqui.
- **Toda gravação passa pela fila** (`gravarLinha`, `chamarFuncao` em `src/dados/fila.ts`): a tela muda na hora e funciona sem internet.
  A leitura relê só o que mudou (`src/dados/partes.ts`): função nova do banco na fila = uma linha em `RPC_TABELAS`; o cliente tem os tipos do banco (`src/dados/banco.tipos.ts`, gerado: depois de cada migração, gere de novo; `chamarFuncao` e `gravarLinha` só aceitam nome que existe, e `solto` é o cliente sem tipos para o argumento null de propósito); tabela nova = uma parte em `PARTES` e as linhas dela em `TABELA_PARTES` (`regras/leitura.ts`).
- **Cores só por token** (`src/tema/tokens.ts` = o design system v5): classes `bg-primary`, `text-muted-foreground`…, ou `useTema().cores`
  quando a cor vai em JavaScript. Nada de cor fixa. Regra 60-30-10: a cor de destaque só no que se toca.
- **Contraste AA sempre** (texto 4,5:1; texto grande e o que se toca 3:1), conferido em `__tests__/tokens.test.ts`; cor nova entra lá. Detalhe em padroes/interface.md.
- **Use as peças de `src/components/ui`** antes de criar outra; peça nova entra lá e no `index.ts`.
- Ícones só do Lucide (`Icone`), traço 2. Toque com pelo menos 44 px. Campo com letra de 17 px. Erro de campo embaixo do campo, nunca em aviso.
- Layout ou navegação novos: prints antes, e aplica só com o ok do Marcel. Cada tela passa pelas 10 heurísticas de Nielsen.
- **Produção** (banco, dados, infraestrutura) e **publicação nas lojas**: só com o ok do Marcel. Merge na `main` publica a web (homya.app): só com o CI verde e, se mudou a tela, com o layout aprovado.
- PR em rascunho primeiro. O CI `Testes` seleciona por impacto no rascunho, dispensa app em documentação pura e roda regressão completa em cada SHA de PR funcional pronto. Merge pelo método "merge".
- Antes de enviar: `npm run ci:plan` se precisar entender a seleção, depois `npm run verificar` (seleção automática; `-- --tudo` para regressão). Consulte [Testes por impacto](docs/product/testes-por-impacto.md) para comandos, catálogo de casos, critérios e fallback. Não tratar seleção vazia ou ausência de ligação como cobertura. O lint (`eslint.config.mjs`) liga só as regras que acham bug (sonarjs e os hooks do React); as de estilo e as de alarme falso ficam desligadas, com o motivo ao lado. Regra nova desligada: diga por quê ali.

## Papéis
No Homya 2.0, ChatGPT assume a coordenação técnica, implementação e revisão em substituição ao Claude (Marcel, 30/11/2026). Nos demais escopos, preservar a divisão de trabalho vigente. Achados em `docs/product/catalogos/problemas.yaml`, propostas em `docs/evolution/`.
O GitHub é a fonte compartilhada. Marcel é o único decisor e proprietário: aprova produto, layout, banco, monetização, produção, infraestrutura e publicação. Não exigir aprovação separada de uma segunda pessoa chamada Gus. As referências históricas a Gus designam Marcel (esclarecimento do proprietário em 01/12/2026). As autorizações continuam específicas ao escopo, com os gates técnicos vigentes. Nada do que uma IA propõe vale como aprovado sem a decisão citada.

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

## Homya 2.0 (assistente pessoal): fonte oficial
Antes de trabalhar no Homya 2.0, leia [execucao.md](docs/evolution/homya-2/execucao.md) (estado e próximo passo) e [mvp.md](docs/evolution/homya-2/mvp.md) (escopo congelado);
a especificação está em [especificacao.md](docs/evolution/homya-2/especificacao.md) (seção 21.13: DEC-M-015 prevalece em arquitetura/posicionamento; demais decisões permanecem quando compatíveis; seção 0 e MVP atualizado limitam escopo). Leia [arquitetura-core.md](docs/evolution/homya-2/arquitetura-core.md) ao alterar integrações de IA, catálogo, contexto ou orquestração. ChatGPT é o responsável técnico substituto (Marcel, 30/11/2026); não depende de validação técnica do Claude. Os controles de produto, banco e produção permanecem.
ADR 0005: implementação atual dentro do app, liberada por flag. DEC-M-010 autoriza projetar nova experiência e navegar por componentes; não autoriza publicar shell novo sem aprovação visual/paridade. Leia [experiencia.md](docs/evolution/homya-2/experiencia.md), [transicao-dados.md](docs/evolution/homya-2/transicao-dados.md) e [testes-transicao.md](docs/evolution/homya-2/testes-transicao.md) antes de reformular telas, componentes, testes ou acesso. Preservar todos os registros e filas do H1; não retirar rota/teste sem ficha de paridade. Manutenção pública e Lab privado (DEC-M-012); novo banco pessoal (DEC-M-013). Não executar bloqueio de Auth em massa por esta decisão. Preservar H1 e realizar futura migração com G-DADOS; não inserir identidade real no Git. A IA escolhida conduz estratégia e solicita capacidades; Core valida/autoriza e os módulos aplicam (ADR 0006 atualizado por DEC-M-015). Sem E2EE anunciado (ADR 0007).
Reformulação aprovada em DEC-M-007: [reformulacao.md](docs/evolution/homya-2/reformulacao.md) define fronteiras e gate G-DADOS. Preservar identidade, recorrências, relações, histórico e configurações do Homya 1; não duplicar registros para espaços, não apagar dados na migração, exigir compatibilidade, restauração e rollback antes de publicar. Layout específico continua sujeito a prints e aprovação. Fora do escopo congelado, nada se inicia sem bloqueio real ou ok do Marcel. Atualize execucao.md ao fim de cada lote. Nenhum dado pessoal do fundador no Git.


DEC-M-014 (01/12/2026): [experiencia.md §8](docs/evolution/homya-2/experiencia.md) separa estrutura funcional, UX, UI definitiva e refinamento. Priorizar código/contratos/componentes funcionais isolados; não condicionar esta fase à estética final. Manter usabilidade, acessibilidade e gates de layout antes de substituir rotas em uso, bem como paridade, segurança e aprovação específica de banco/produção.
