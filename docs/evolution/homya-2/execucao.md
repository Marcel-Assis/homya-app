# Homya 2.0: documento vivo de execução

> Estado operacional do Homya 2.0. **Ler primeiro** em toda sessão, depois [mvp.md](mvp.md). Especificação oficial: [especificacao.md](especificacao.md)
> (a seção 20 prevalece). Decisões de arquitetura: ADRs 0005 a 0007 em [docs/product/decisoes](../../product/decisoes/README.md).
> Atualizar ao fim de cada lote, no formato abaixo; não marcar como feito o que só foi planejado; citar SHA, PR, run e evidência.
> O registro do Lab de 29/11 está arquivado em [historico-lab-29-11.md](historico-lab-29-11.md).

## Estado em 30/11/2026
- **Marco:** 1 (auditoria curta e escopo congelado) concluído no PR desta thread; marco 2 (MVP utilizável) começa no lote 1.
- **Responsável técnico:** Claude (pedido do Gus, 30/11). Decisor: Gus; Marcel também aprova layout e banco (AGENTS.md).
- **Hospedeiro:** dentro do app atual, por flag por conta (Gus, 30/11 09:17Z, ADR 0005).
- **IA:** Claude (API da Anthropic), teto US$ 15/mês com corte automático (Gus, 30/11 09:16Z). Chave ainda não criada: até lá, adaptador simulado.
- **Produção:** nada do Homya 2.0 publicado. `main` 0bc2a11. Banco sem migração do 2.0. Nenhum dado real usado.
- **Prontidão do MVP:** 0 de 15 itens validados ([mvp.md](mvp.md)). Falta tudo do fluxo essencial; os módulos que ele usa já existem.

## Próximo passo
Lote 1 (branch nova a partir da `main`): migração aditiva (memória, propostas/execuções, uso de IA), flag no servidor, esquema de intenção,
planejador determinístico com os 7 cenários, RPC `assistente_aplicar` com pgTAP negativos, Edge Function `assistente` com adaptador simulado
e Anthropic, teto de custo. Migração vai ao Gus para o ok antes de aplicar em produção; telas vão com prints antes do merge.

## Pendências com o Gus
| Item | O que precisa | Quando |
|---|---|---|
| Chave da Anthropic | criar a chave e colá-la como segredo `ANTHROPIC_API_KEY` nas Edge Functions do Supabase (passo a passo será enviado) | antes do lote 3 |
| Fonte de pesquisa de compras (M-11) | escolher fonte permitida (custo/termos) | antes do lote 3 |
| Trilha de lançamento (M-15: #238, #240 e candidatos #261–#266) | quem conduz e quando mesclar | quando puder |
| Senha vazada (aviso do Supabase) | ligar no painel do Supabase (Auth > Proteção de senha) | quando puder |
| Cadeia de PRs do Lab (#267–#292) | nada: serão fechados como substituídos quando o código reaproveitado entrar na `main` | lote 1 |

## Registro por lote
Formato: data | responsável | objetivo | decisões | arquivos/PRs | migrações | testes e evidências | riscos/bloqueios | próximos passos.

**30/11/2026 | Claude | Lote 0: auditoria e consolidação documental**
- Decisões: D-01 IA Claude com teto US$ 15/mês; D-02 hospedeiro dentro do app atual por flag (ambas do Gus por cartão); ADR 0006 e 0007 propostas.
- Arquivos: `docs/evolution/homya-2/` (especificacao, auditoria-2026-11-30, mvp, e2ee, execucao, historico-lab-29-11), ADRs 0005–0007,
  `catalogos/decisoes.yaml` (DEC-M-003 a DEC-M-005), AGENTS.md, HOMYA.md, índices. PR: o desta branch (`claude/project-thread-xvcise`).
- Migrações: nenhuma. Produção: só leitura de metadados (migrações, funções, advisors) pelo MCP do Supabase.
- Testes e evidências: `npm run docs:sync` e `docs:check` locais (resultado no PR); CI do PR. Leitura de CI: #289 regressão verde em 357a7c7; #292 verde em e3b47c1.
- Riscos: trilha de lançamento com P0 parada (M-15); sem staging remoto (mitigado por banco local + flag).
- Próximo: lote 1.
