# AGENTS.md: instruções para qualquer IA no Homya (fonte única)

> Este é o arquivo canônico, lido pelo Claude (o CLAUDE.md só o importa), pelo ChatGPT/Codex e por qualquer outra IA.
> Curto de propósito: o resto se carrega **sob demanda**. Mapa do projeto: [HOMYA.md](HOMYA.md). Tudo em pt-BR (código, comentários, textos, commits).

## Como trabalhar (sempre)
1. Comece pelo menor contexto suficiente: `npm run context -- "<termo, ID, rota, tabela ou símbolo>"` dá a funcionalidade, as regras, as integrações,
   os problemas conhecidos e **as linhas exatas** do código. Leia só essas linhas antes de abrir arquivos inteiros.
2. Antes de mudar: `npm run impact -- <ID ou arquivo#Simbolo>` (o que mais é afetado, rotas, integrações, testes).
3. Protocolo completo (12 passos): [docs/product/protocolo-ia.md](docs/product/protocolo-ia.md). Economia de contexto nunca justifica pular dependência, segurança, regra de negócio ou teste.
4. **Mexeu em tela, janela ou peça?** Leia antes [docs/product/padroes/interface.md](docs/product/padroes/interface.md) (os padrões visuais e de interação aprovados).
   **Mexeu num módulo?** As regras e decisões dele estão em `docs/product/modulos/<módulo>.md` (bloco "Notas").
5. **Toda mudança funcional atualiza a documentação no mesmo PR** ([manutencao.md](docs/product/manutencao.md)): o catálogo da funcionalidade
   (`docs/product/catalogos/`), `npm run docs:gerar` e `npm run docs:check` (o CI roda). Decisão nova do Gus vai para `catalogos/decisoes.yaml`.

## Regras do projeto (não quebrar)
- **O banco é o Supabase de produção do app novo** (projeto `homya-app`), sem staging; o esquema está versionado em `supabase/` com banco local para testar ([supabase/README.md](supabase/README.md)).
  Mudança no banco = migração aprovada pelo Marcel ou pelo Gus (um "ok" ao pedido que inclui a migração já basta, Gus 01/11), nunca aplicada sem esse ok.
  O PWA antigo (`casa-em-dia`) está aposentado: não se mexe nele, nem para migrações (Gus 01/11). Regra do banco nunca fica só no app.
  Sem dados pessoais nem segredos no repositório: do banco, só metadados.
- **Sair é só deste aparelho** (`signOut({ scope: 'local' })`): o padrão do Supabase apaga o login de todos os aparelhos da pessoa.
- **Segredos**: só a chave pública do Supabase, e só no `.env` (fora do git). A `service_role` nunca entra aqui.
- **Toda gravação passa pela fila** (`gravarLinha`, `chamarFuncao` em `src/dados/fila.ts`): a tela muda na hora e funciona sem internet.
  A leitura relê só o que mudou (`src/dados/partes.ts`): função nova do banco na fila = uma linha em `RPC_TABELAS`; o cliente tem os tipos do banco (`src/dados/banco.tipos.ts`, gerado: depois de cada migração, gere de novo; `chamarFuncao` e `gravarLinha` só aceitam nome que existe, e `solto` é o cliente sem tipos para o argumento null de propósito); tabela nova = uma parte em `PARTES` e as linhas dela em `TABELA_PARTES` (`regras/leitura.ts`).
- **Cores só por token** (`src/tema/tokens.ts` = o design system v5): classes `bg-primary`, `text-muted-foreground`…, ou `useTema().cores`
  quando a cor vai em JavaScript. Nada de cor fixa. Regra 60-30-10: a cor de destaque só no que se toca.
- **Contraste AA sempre** (texto 4,5:1; texto grande e o que se toca 3:1), conferido em `__tests__/tokens.test.ts`; cor nova entra lá. Detalhe em padroes/interface.md.
- **Use as peças de `src/components/ui`** antes de criar outra; peça nova entra lá e no `index.ts`.
- Ícones só do Lucide (`Icone`), traço 2. Toque com pelo menos 44 px. Campo com letra de 17 px. Erro de campo embaixo do campo, nunca em aviso.
- Layout ou navegação novos: prints antes, e aplica só com o ok do Marcel ou do Gus. Cada tela passa pelas 10 heurísticas de Nielsen.
- **Produção** (banco, dados, infraestrutura) e **publicação nas lojas**: só com o ok do Gus. Merge na `main` publica a web (homya.app): só com o CI verde e, se mudou a tela, com o layout aprovado.
- PR em rascunho primeiro. O CI `Testes` seleciona por impacto no rascunho, dispensa app em documentação pura e roda regressão completa em cada SHA de PR funcional pronto. Merge pelo método "merge".
- Antes de enviar: `npm run ci:plan` se precisar entender a seleção, depois `npm run verificar` (seleção automática; `-- --tudo` para regressão). Consulte [Testes por impacto](docs/product/testes-por-impacto.md) para comandos, catálogo de casos, critérios e fallback. Não tratar seleção vazia ou ausência de ligação como cobertura. O lint (`eslint.config.mjs`) liga só as regras que acham bug (sonarjs e os hooks do React); as de estilo e as de alarme falso ficam desligadas, com o motivo ao lado. Regra nova desligada: diga por quê ali.

## Papéis
Claude, ChatGPT e Codex podem implementar, planejar e revisar conforme ferramentas disponíveis e autorização do usuário (Marcel, 29/11/2026). Revisão independente quando possível; achados em `docs/product/catalogos/problemas.yaml`, propostas em `docs/evolution/`. Não declarar execução de comandos sem evidência.
O GitHub é a fonte compartilhada. O Gus decide; o Marcel também aprova layout e banco. Nada do que uma IA propõe vale como aprovado sem a decisão citada.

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

## Homya 2.0 — fluxo experimental
Trabalhar em homya-2/desenvolvimento, consultar docs/evolution/homya-2/execucao.md e atualizar por lote. Código novo concentrado em src/homya2; adaptadores mínimos no legado. Sem dados reais ou efeitos externos no Lab inicial. Quando o agente não tiver shell, pode preparar alterações isoladas na branch experimental após inspeção manual de dependências, registrando context/impact/verificar como pendentes; antes de integrar ou publicar, executar esses comandos em checkout ou CI e resolver falhas. Não dispensar gates de main, autorização de banco, layout ou produção. Agrupar alterações e testes por lote; não abrir PR ou publicar a cada edição. Não inserir segredos ou identificadores pessoais no código. Esta exceção de preparação não autoriza merge sem validação.

### Validação em lotes
Autorizado pelo Marcel em 29/11/2026: evitar verificações integrais a cada edição. Usar npm run lab:check no fechamento do lote (base PR no CI; local, branch v2 como base). npm run lab:release para pré-validação web descartável antes de uma entrega Lab; nunca confundir com publicação. O comando inclui a descoberta relacionada e todas as suítes Lab quando seletivo isolado; fallback integral para alterações críticas/mistas, diff incerto ou seleção inválida. Não reduzir cobertura para obter verde. CI completo em PR pronto e gates de main continuam obrigatórios. Validação de release no navegador usa fixture e não faz deploy. Ver docs/product/testes-por-impacto.md. Medir duração por etapa, registrar no documento vivo; otimizar somente com evidência.


### Missão prioritária — MVP pessoal (30/11/2026)
Antes de planejar ou implementar Homya 2.0, leia [mvp-pessoal.md](docs/evolution/homya-2/mvp-pessoal.md). Decisão do Marcel: validar com um único usuário o ciclo de compreensão, investigação, decisão, composição, execução e acompanhamento de necessidades reais. Priorizar fatias verticais utilizáveis, reutilizar recursos existentes, registrar feedback e custo por resolução. Marketplace, comunidade, criadores, monetização e integrações comerciais não bloqueiam o MVP. Preservar todos os gates de segurança, dados, layout e publicação acima. O documento vivo registra execução; a missão define escopo. Não confundir proposta com implementação.
