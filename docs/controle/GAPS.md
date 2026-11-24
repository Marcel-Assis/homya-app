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
| D1 | Regras de negócio lidas no código só nos módulos priorizados pela revisão (compras, dinheiro, dieta, saúde, sync, auth, privacidade, Plus): 47 de 60 com evidência em toda regra, 11 parciais, 2 não verificadas (`compras.mercado.escolher`, `compras.historico`); os outros 94 estão `nao-verificado` ou `nos-filhos`, com o estado explícito | tempo: priorizei o que a revisão pediu; regra sem leitura do código não ganha evidência | completar ao mexer em cada módulo (manutencao.md); números em [cobertura-semantica.md](cobertura-semantica.md) |
| D2 | Falha, offline e desfazer das integrações lidos (ou não aplicáveis) em 8 das 36 existentes; gatilho escrito em 2; o resto `nao-verificado` em `verificacao` (vazio não quer dizer que não existe) | cobertura honesta em vez de texto inventado | completar ao tocar cada integração; números em [cobertura-semantica.md](cobertura-semantica.md) |
| D3 | Não ligados a uma funcionalidade: 19 janelas, 42 tabelas (32 justificadas, 10 só pelo módulo), 125 funções do banco (103 justificadas, 22 só pelo módulo) e 215 arquivos (133 justificados, 82 só pelo módulo) em [COVERAGE.json](COVERAGE.json); "só pelo módulo" é cobertura fraca, não justificativa | são internos (peças de janela, tabelas só do servidor, funções de gatilho) ou ainda sem funcionalidade | ligar ou justificar ao mexer; o arquivo novo sem funcionalidade já trava no docs:check |
| D4 | 248 das 525 oportunidades ligam só pelo módulo (sem funcionalidade, arquivo, integração, problema ou relação); eram 239 antes de as referências internas das fontes (G0, V05, R0…) saírem de `relacionadas` para `ids_da_fonte` | o texto das auditorias nem sempre cita o código | ligar ao promover a oportunidade a `aprovada` |
| D5 | Classificação de temas e de "sem proposta" por palavra-chave: dos 1.406 trechos sem proposta, 287 são estruturais (249 linhas de índice que só citam IDs já catalogados, 22 cabeçalhos, 12 trechos curtos, 4 blocos de log) e 1.119 ficaram de fora por não ter verbo de ação; desses, os 59 com marcador de proposta ou lacuna foram revisados um a um (35 cobertos, 21 contexto, 1 lacuna, 2 novas); os 1.060 sem marcador seguem lexicais, e a revisão dos 59 foi feita por IA (conferência humana pendente) | importação automática de 2.268 trechos | conferência humana amostral; [revisao-sem-proposta.md](../evolution/revisao-sem-proposta.md) e [revisao-cobertura.md](../evolution/revisao-cobertura.md) |
| D6 | Pedido falava em `vocabulario.yaml`; o vocabulário ficou nos `aliases` de cada funcionalidade e nos `termos` dos módulos | uma fonte por informação (o sinônimo mora junto do item) | — (decisão; rever se a busca precisar de sinônimos globais) |
| D7 | Medição de tempo e qualidade com IAs reais não feita (só arquivos, caracteres e acertos) | custa execução e precisa do ok do Gus | experimento proposto em [medicao-contexto.md](../product/medicao-contexto.md) |
| D8 | O índice não segue rotas e nomes em string; uso por JSX entra no impacto só pelo texto do importador (rotulado "por texto"), não como chamada no grafo | limite da análise estática | declarado na saída das ferramentas (LIMITES) |
| D9 | Páginas dos módulos com o bloco "Notas" vazio em 27 dos 38 módulos | notas manuais só onde havia regra no CLAUDE.md | escrever ao mexer no módulo |
| D10 | Histórico de PRs só a partir de 02/11 (o clone começa ali) | profundidade do clone | `git log` completo numa máquina com o histórico |
| D11 | Campos das oportunidades que a fonte não diz ficam em `a_definir`: benefício 515, dependências 510, impacto 481, riscos 471, esforço 459, aceitação 438, prioridade 339 (de 525); só 87 têm critério de aceitação escrito na fonte | não inventar o que a auditoria não disse | preencher ao priorizar (quem promove a oportunidade a `aprovada`) |
