# Lacunas (GAPS) — 24/11/2026

O que ficou de fora, incompleto ou bloqueado, com o motivo e o que resolve. Nada aqui foi escondido no relatório final.

## Do produto e da operação (achados durante a documentação)
| # | Lacuna | Evidência | Quem resolve | Ligação |
|---|---|---|---|---|
| G1 | **Não há a função `revenuecat` no Supabase de produção**: a assinatura comprada no celular não chegaria ao `user_plans` | lista de Edge Functions de produção em [banco.md](../product/banco.md) | Gus (decide); depois uma thread versiona e publica a função | gate R6, IA-003/004/008 |
| G2 | **Registro de migrações de produção sem 8 versões** (v166, 169, 172, 174, 176, 177, 179, 180) e **SQL do banco fora de qualquer repositório** | `supabase_migrations` × memória do projeto ([banco.md](../product/banco.md#divergências)) | Gus aprova a [ADR 0003](../product/decisoes/0003-backend-versionado.md) | R0 |
| G3 | Sem ambiente de banco de teste: toda mudança vai direto à produção | [infraestrutura.md](../product/infraestrutura.md#ambientes) | idem G2 | R0 |
| G4 | Widgets, leitura da nota fiscal no app instalado (#146) e compra pela loja **sem teste no aparelho** | memória do projeto; auditoria 24/11 (BLOQUEADO) | Gus/Marcel com TestFlight | R8 |
| G5 | Android da loja sem `google-services.json` (push nativo) | memória do projeto | Gus/Marcel | — |
| G6 | Água e notificações sem nenhum teste que importe o código | [testes-reconhecimento.md](../product/testes-reconhecimento.md) | thread de funcionalidade | — |
| G7 | 56 exports sem uso (ex.: `FormTarefaDaMeta`, `useDegradeDoMais`) | [diagnóstico](../product/arquitetura/diagnostico.md) | thread de limpeza (fora do escopo: não remover código agora) | — |
| G8 | **Conexão lenta** só verificada lendo o código (`esperaDaFila`: espera crescente entre tentativas); a auditoria marcou "Bloqueado" e nenhum teste simula rede lenta | `main:docs/audit/COVERAGE.md#L59` (achado na revisão dos trechos sem proposta, [revisao-sem-proposta.md](../evolution/revisao-sem-proposta.md)) | thread de testes (rede lenta simulada na web; no aparelho junto com G4) | R8 |

## Da documentação (deste trabalho)
| # | Lacuna | Por quê | Como fechar |
|---|---|---|---|
| D1 | Só parte das 154 funcionalidades tem o campo `regras` escrito (4 dos 12 casos de reconhecimento) | tempo: priorizei IDs, símbolos e integrações verificáveis | preencher por módulo ao mexer nele (regra de [manutencao.md](../product/manutencao.md)) |
| D2 | Campos detalhados das integrações (gatilho, falha, offline, desfazer) preenchidos só onde o código foi lido; vazio = não verificado | cobertura honesta em vez de texto inventado | completar ao tocar cada integração |
| D3 | 19 janelas, 42 tabelas, 125 funções do banco e 215 arquivos não ligados a uma funcionalidade, cada um com justificativa em [COVERAGE.json](COVERAGE.json) | são internos (peças de janela, tabelas só do servidor, funções de gatilho) | revisar a justificativa quando virarem funcionalidade |
| D4 | 239 das 523 oportunidades ligam só pelo módulo (sem funcionalidade, arquivo ou integração) | o texto das auditorias nem sempre cita o código | ligar ao promover a oportunidade a `aprovada` |
| D5 | Classificação de temas e de "sem proposta" por palavra-chave; proposta sem verbo de ação pode ter escapado | importação automática de 2.268 trechos | conferência humana amostral em [revisao-cobertura.md](../evolution/revisao-cobertura.md) |
| D6 | Pedido falava em `vocabulario.yaml`; o vocabulário ficou nos `aliases` de cada funcionalidade e nos `termos` dos módulos | uma fonte por informação (o sinônimo mora junto do item) | — (decisão; rever se a busca precisar de sinônimos globais) |
| D7 | Medição de tempo e qualidade com IAs reais não feita (só arquivos, caracteres e acertos) | custa execução e precisa do ok do Gus | experimento proposto em [medicao-contexto.md](../product/medicao-contexto.md) |
| D8 | O índice não segue uso por JSX como chamada, nem rotas e nomes em string (só "por texto") | limite da análise estática | declarado na saída das ferramentas |
| D9 | Páginas dos módulos com o bloco "Notas" vazio em 27 dos 38 módulos | notas manuais só onde havia regra no CLAUDE.md | escrever ao mexer no módulo |
| D10 | Histórico de PRs só a partir de 02/11 (o clone começa ali) | profundidade do clone | `git log` completo numa máquina com o histórico |
