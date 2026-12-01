# Homya 2.0: escopo congelado do MVP

> Congelado em 30/11/2026 pelo Claude, a partir da [especificação](especificacao.md) (seções 0, 19.7 e 20) e da [auditoria](auditoria-2026-11-30.md).
> **Regra:** requisito novo só entra se resolver bloqueio real ou com ok explícito do Marcel, registrado aqui com data. O que não está aqui é P2/P3.
> Estados: `proposto` · `aprovado` · `em execução` · `validado` · `bloqueado` · `adiado`. Responsável técnico: ChatGPT (substituição aprovada por Marcel em 30/11). Decisor: Marcel.

## Decisões que valem para o MVP
| ID | Decisão | Quem / quando | Estado |
|---|---|---|---|
| D-01 | IA: adaptador trocável, Gemini Flash como candidato inicial, teto global de reservas **US$ 5/mês**; fallback local sem cobrança. Modelo definitivo depende de benchmark e modalidade paga confirmada. | Marcel, 30/11 09:16Z (original US$15/Claude); Marcel, 30/11 (Gemini e redução para US$5, ChatGPT) | aprovada como direção do MVP; ativação de produção pendente |
| D-02 | Hospedeiro: assistente dentro do app atual, liberado por flag por conta; do Lab só portão, privacidade e orçamento | Marcel, 30/11 09:17Z (cartão) | aprovada ([ADR 0005](../../product/decisoes/0005-homya-2-hospedeiro.md)) |
| D-03 | IA compreende problemas, orienta e propõe intenções tipadas; pesquisa explícita separada e sujeita a fontes/termos/custo. Código valida e planeja, pessoa aprova, executor fechado usa gravações existentes e RLS. Orientação não grava. | Claude, 30/11 (original); Marcel, 30/11 (revisão Gemini e capacidades composáveis) | direção aprovada, entrega incremental ([ADR 0006](../../product/decisoes/0006-assistente-ia-interpreta.md)) |
| D-04 | E2EE fora do MVP; modelo de ameaças documentado; nada anunciado | Claude, 30/11, conforme §19.4 e §20 | [ADR 0007](../../product/decisoes/0007-e2ee-sem-alegacao.md) |

**Revisão arquitetural 01/12/2026 (DEC-M-006, aprovada por Marcel):** [Homya Core](arquitetura-core.md) é o núcleo independente de fornecedor; IA conduz conversa e estratégia, Homya disponibiliza componentes, contexto operacional e execução autorizada. Catálogo versionado, descoberta e adaptadores comuns. Prova local ChatGPT priorizada; Gemini opcional. Preservar módulos e gates. MCP comercial e expansão do catálogo não bloqueiam o primeiro teste pessoal.

**DEC-M-007 (Marcel, 01/12):** reformulação incremental, preservação obrigatória de dados do Homya 1 e relato voluntário de lacunas. Aplicar G-DADOS antes de publicar; ver [reformulacao.md](reformulacao.md). Não bloquear primeiro teste pessoal por redesign integral.

**G-CODIGO (DEC-M-008, 01/12):** toda alteração segue o [padrão de engenharia](../../product/padroes/engenharia.md); evidência proporcional ao risco, compatibilidade dos contratos, testes e documentação, sem relaxar G-DADOS/G-SEG/G-MVP. Não exige reescrever legado antes do uso pessoal.

**DEC-M-010 (Marcel, 01/12):** [experiência](experiencia.md), [transição de dados e acesso](transicao-dados.md) e [testes de transição](testes-transicao.md) orientam o trabalho. Priorizar definição UX e fatias verticais com paridade antes de otimizar telas que serão retiradas. O novo shell é proposta; ADR 0005/flag e autorizações permanecem até aprovação. DEC-M-012: manutenção pública e acesso privado ao Lab configurados e funcionamento confirmado pelo proprietário. DEC-M-013: projeto Supabase H2 separado, inicialmente vazio; schema novo por capacidade, conta exclusiva do proprietário após configuração Auth, sem clonar schema H1. Preservar dados e filas H1 e mapear migração final. O Lab existente ainda não está conectado ao H2; validar segurança e primeira fatia antes de trocar.

**DEC-M-014 (01/12/2026):** Marcel aprovou separar quatro fases: (1) estrutura funcional, banco, Core, componentes, integrações; (2) UX aprofundada, navegação e jornadas; (3) identidade visual e layouts definitivos; (4) uso pessoal e refinamento. O protótipo atual é funcional, não identidade final. Na fase 1, manter padrões atuais, acessibilidade, clareza, estados honestos e testes; não bloquear contratos, código isolado e componentes funcionais pela aprovação estética definitiva. Aprovação visual específica continua obrigatória antes de substituir navegação/rotas em uso ou publicar novo shell. Não altera escopo, autorizações de banco/produção, segurança, paridade ou migração. Ver [experiencia.md](experiencia.md) §8.

## Fluxo essencial (critério de saída do MVP)
Pedido em texto → intenção entendida (ou pergunta só do indispensável) → proposta do dia com diferenças (manter, mover, reduzir, adiar, adicionar)
→ revisão (aprovar tudo ou escolher) → execução real nos módulos existentes → Hoje atualizado → feedback (resolveu / em parte / não)
→ replanejamento diante de imprevisto. Funciona com os cenários: escala alternada, pouco sono, compromisso inesperado, "hoje não consigo",
visita chegando, "comprei X", "não quero mais essa rotina". Compromissos protegidos nunca são mexidos. O oitavo cenário sintético aprovado na revisão Gemini é um problema cotidiano aberto: clareza, possibilidades, próximos passos e ações opcionais, sem confundir orientação não pesquisada com fonte verificada.

## Itens do MVP
| ID | Item | Prio | Requisitos da espec. | Critério verificável | Estado |
|---|---|---|---|---|---|
| M-01 | Flag por conta (deny by default) verificada no servidor; entrada "Assistente" no Hoje só para quem tem | P0 | §6, §20 | conta sem flag: entrada some, rota direta negada, função recusa (teste) | em execução: flag no banco, na função e na tela (atalho no Hoje e rota só com a flag; lote 2) |
| M-02 | Memória pessoal editável: ver, corrigir, apagar, fonte e data; fato × preferência × inferência; temporário expira | P1 | F03, F11, §19.2 | criar/editar/apagar por tela; inferência só vira fato com confirmação; RLS só o dono (pgTAP) | em execução: v190 + pgTAP; tela "O que o assistente lembra" (lote 2) |
| M-03 | Intenção tipada (schema versionado) + interpretação pela IA no servidor, com contexto mínimo | P1 | F01, §5.3 | esquema rejeita campo/ferramenta desconhecida; IA nunca recebe e-mail, nome, endereço ou valores; testes com IA simulada | em execução: contrato, intérprete e tela de pedido (lote 2); IA real aguarda a chave |
| M-04 | Planejador determinístico do dia (janela afetada, compromissos rígidos, sono/energia declarados, versão mínima) | P1 | F05, F06, §3.3 | testes unitários dos 7 cenários; sem conflito; sem apagar nem esconder itens | em execução: 8 cenários testados |
| M-05 | Revisão da proposta (diferenças agrupadas, aprovar tudo ou itens, motivo) | P1 | F13, §4 | e2e web: aprovar parcial aplica só o escolhido | em execução: tela com chave por mudança (lote 2) |
| M-06 | Executor: lista fechada de operações aplicadas pelas gravações existentes (fila + RLS), ids do aparelho (idempotente), Desfazer de cada módulo, execução registrada | P0 | F07, §5.4 | repetir a mesma proposta não duplica; outra conta não aplica (RLS, pgTAP); falha parcial mostrada | em execução: executor pelas gravações das telas (lote 2) |
| M-07 | Ferramentas iniciais: reagendar/adiar/pular tarefa e atividade de plano, criar tarefa, criar item de compra, registrar compromisso, salvar memória | P1 | F04, F07 | cada uma testada com o executor; usa as RPCs/tabelas atuais | em execução: tarefa, compromisso, compra e memória ligadas; plano e atividade viram observação (lote 2) |
| M-08 | Feedback contextual após execução (resolveu / em parte / não, motivo opcional), com limite de frequência | P1 | I01 | gravado sem texto livre obrigatório; pode dispensar | em execução: "Isso resolveu?" depois de aplicar (lote 2) |
| M-09 | Degradação: sem IA ou sem rede, "Imprevisto" rápido por formulário gera a mesma intenção e o planejador funciona | P1 | F15 | teste com gateway indisponível | em execução: intérprete local responde sem rede ou sem IA (lote 2) |
| M-10 | Gateway de IA no servidor: teto global e por conta, timeout, sem conteúdo em logs, telemetria de tokens/latência/custo | P0 | §8, D-01 | corte no teto testado; log sem texto do usuário | em execução: função publicada (30/11), sem chave ainda |
| M-11 | Compras: necessidade com especificação, quantidade, prioridade e orçamento; pesquisa real em fonte permitida com URL, preço, data e lacunas; link de compra; registro manual | P1 | S01–S04 (parcial), §0 | nenhuma oferta inventada; fonte e data visíveis; sem fonte = diz que não achou | proposto (fonte a escolher) |
| M-12 | Visão geral simples (o que foi resolvido, adiado, feedback, custo do assistente) | P1 | §19.7, I04 | números só com denominador; sem nota universal | proposto |
| M-13 | Eventos mínimos do assistente (proposta criada/aprovada/rejeitada, execução, falha, desfazer, feedback) sem conteúdo | P1 | I03 | catálogo versionado; teste garante ausência de texto livre | proposto |
| M-14 | Privacidade: o assistente lista que dados usa, permite revogar e apagar memória e histórico | P1 | §6, I08 | apagar memória remove do banco (teste) | em execução: ver e apagar a memória (lote 2); falta histórico |
| M-15 | Correções P0 da trilha de lançamento: fila em envio (IA-079, #238), recuperar senha (#240) | P0 | §0 (persistência, recuperação) | mescladas na `main` com CI verde | em execução: Claude conduz (sinal verde do Marcel, 30/11) |

## Gates
- **G-SEG (antes de ligar a flag na conta real do Marcel):** pgTAP de isolamento das tabelas novas; testes negativos da função (sem login, sem flag,
  outra conta, ferramenta desconhecida, injeção no texto); nenhum segredo no cliente; logs sem conteúdo; teto de custo ativo; backup diário conferido;
  rollback por flag testado; migração só aditiva aprovada pelo Marcel.
- **G-MVP:** fluxo essencial nos 7 cenários com dados sintéticos e depois na conta do Marcel; nenhum conflito crítico, ação não autorizada,
  vazamento entre contas ou duplicação conhecidos; regressão completa verde; prints aprovados pelo Marcel antes do merge de telas na `main`.
- **Dogfooding:** 14 dias como hipótese; métricas: resolução útil, desfazer/ajustes, custo por resolução, latência, falhas.

## Fora do MVP (registrado, não iniciar sem pedido)
P2: WhatsApp premium, widgets novos, monitoramento de preço, voz, importação de conversas longas (F02 completo), proatividade além de lembretes atuais,
painel administrativo de insights, revisão da telemetria antiga. P3: plugins, Studio, Store, comunidade, criadores, créditos, local-first com
IndexedDB/SQLite, E2EE do cofre, Open Finance, checkout e pedidos (S05–S09), experimentos A/B.

## Lotes
| Lote | Conteúdo | Depende de | Estado |
|---|---|---|---|
| 0 | Auditoria, especificação no repositório, este escopo, ADRs | — | concluído no PR desta thread |
| 1 | M-01, M-02, M-03, M-04, M-06, M-07, M-10 (IA simulada) + migração aditiva + testes | D-02 | mesclado (#294); v190 e função em produção |
| 2 | Telas M-05, M-08, M-09, M-14 + prints para o Marcel | lote 1 | PR aberto; prints aguardam o ok do Marcel |
| 3 | M-11, M-12, M-13; IA real (chave do Marcel) | lote 2, fonte de compras | — |
| 4 | G-SEG, flag na conta do Marcel, dogfooding | lotes 1–3 | — |
