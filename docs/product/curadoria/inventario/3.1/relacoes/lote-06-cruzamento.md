# 3.1.3 — Lote 06: Casa, Moradores e Manutenção

Checkpoint 26/11/2026. Relações temáticas candidatas e cruzamento documental inicial por frente; variantes patrimoniais conciliadas preliminarmente. Não deduplicado, aprovado ou certificado tecnicamente.

## Método e cobertura

- [Relações individuais](lote-06-frentes.csv), blob d716a407b4f64be69f9813090a7888089a12e6b5: 240 primárias (72 CA + 84 MO + 84 PA), 544 secundárias; 240 chaves únicas e 32 frentes com primárias.
- [Conciliação de variantes](lote-06-variantes-patrimonio.csv), blob bb1f6458b350b16f3b115211f60d6715020eb027: 82 PM, 45 correspondências candidatas diretas, 26 sobreposições parciais e 11 detalhes sem correspondência direta. Todas têm conta_nominal=0; não são 82 novas propostas nem equivalências aprovadas.
- Cobertura, IDs e unicidade verificados antes de publicar; releitura e contagem após publicação. [Propostas](../lote-06-propostas.csv), [frentes](../frentes.csv) e [variantes originais](../variantes-patrimonio.csv) preservadas. PA de DOC-23 segue seleção nominal, PM de DOC-22 é variante. Classificação manual pelo título e função central; relações secundárias indicam interfaces/temas, não dependências confirmadas. Patrimônio permanece domínio candidato, não módulo oficial criado.

## Cruzamento documental inicial por frente

| Frente | Primárias | Domínios candidatos | Integrações relacionadas | IA/F relacionados | EVO relacionados (seleção) |
|---|---:|---|---|---|---|
| ED01 Estrutura residencial | 2 | casa, auth | I27 | IA-077 | EVO-02ATAREFAS-014 |
| ED02 Ambientes | 8 | casa, tarefas | I36 | IA-037 | EVO-IA-037 |
| ED03 Atividades domésticas | 10 | casa, tarefas | I36 | IA-037 | EVO-02ATAREFAS-014 |
| ED04 Frequências | 8 | casa, tarefas, rotina | I10, I36 | IA-024/030 | EVO-02ATAREFAS-009 |
| ED05 Necessidade doméstica | 6 | casa | I36 | F-019 | EVO-F-019, EVO-02BHOJEROT-003 |
| ED06 Faxinas | 9 | casa, tarefas, rotina | I10, I36 | IA-026 | EVO-02ATAREFAS-014 |
| ED07 Disponibilidade | 5 | casa, rotina, tarefas, agenda, projetos | I07, I09/10, I36/37 | IA-026/027/031 | EVO-02BHOJEROT-006 |
| ED08 Materiais e estoque | 7 | casa, compras | I03, I08 | — | EVO-INT-I03 |
| ED09 Histórico de atividades e serviços | 12 | casa, tarefas, dinheiro | I29, I31, I36 | IA-029, F-019 | EVO-IA-029, EVO-F-019 |
| ED10 Participação dos moradores | 7 | casa, auth | I27 | IA-006/036/038/077 | EVO-IA-006/036/038 |
| ED11 Papéis e permissões | 11 | casa, privacidade, auth | I27 | IA-036, F-009/013/014 | EVO-IA-036, EVO-F-009 |
| ED12 Convites e revogação | 5 | casa, auth, privacidade | I27 | IA-038 | EVO-IA-038 |
| ED13 Responsabilidades integrais | 12 | casa, tarefas | I10, I36 | IA-027/029 | EVO-IA-027/029 |
| ED14 Capacidade e esforço | 10 | casa, rotina, tarefas | I10 | IA-026/027/029 | EVO-IA-027, EVO-02BHOJEROT-006 |
| ED15 Revezamento | 3 | casa, tarefas | I10, I36 | IA-027 | EVO-IA-027 |
| ED16 Ausências e substituições | 2 | casa, rotina, tarefas | I10 | IA-031 | EVO-IA-031 |
| ED17 Trocas de tarefas | 2 | casa, tarefas | I10, I27 | F-027 | EVO-02ATAREFAS-009 |
| ED18 Acordos versionados | 7 | casa, notas | I27 | F-027 | EVO-05AINTEGRA-006 |
| ED19 Votações e decisões | 4 | casa | I27 | — | — |
| ED20 Comunicação | 9 | casa, tarefas, agenda, notificacoes | I25, I30 | — | EVO-INT-I25 |
| ED21 Participação | 6 | casa, tarefas | I11 | IA-027/029, F-019 | EVO-IA-027/029, EVO-F-019 |
| ED22 Cooperação e gamificação | 3 | casa, gamificacao | I11, I32 | IA-027/035 | EVO-IA-027, EVO-CBENCHMARK-006 |
| ED23 Despesas e rateios | 2 | dinheiro, casa | I27, I35 | IA-015, F-013/014/032 | EVO-IA-015, EVO-F-032 |
| ED24 Inventário patrimonial | 19 | casa, dinheiro, compras | I03 (estoque como analogia), I36 (referência de ambiente) | IA-037 | EVO-IA-037 |
| ED25 Garantias e documentação | 12 | casa, notas, notificacoes | I30, I31 | — | — |
| ED26 Manutenção preventiva | 12 | casa, tarefas, agenda | I18 (analogia de veículos), I30, I36 | IA-024/030 | EVO-02ATAREFAS-009 |
| ED27 Reparos e serviços | 16 | casa, projetos, dinheiro, agenda | I08, I30 | — | — |
| ED28 Empréstimos e movimentação | 7 | casa, privacidade | I27 | IA-037 | EVO-IA-037 |
| ED29 Custos e reservas | 8 | casa, dinheiro | I08, I22 | IA-064 | EVO-04AVEICULO-005 |
| ED30 Reformas e mudanças | 5 | casa, projetos, compras, dinheiro | I07, I08, I36 | IA-023/037 | EVO-INT-I08, EVO-IA-037 |
| ED31 Privacidade e integridade | 7 | casa, privacidade, sync, perfil | I27, I29, I31 | IA-029/036/038/077–081, F-027 | EVO-CCOVERAGE-006, EVO-BACKENDR0R-006, EVO-ROAD-R2 |
| ED32 Recursos experimentais | 4 | casa, plataforma, operacao | — | — | — |

Barras repetem prefixos; traço = vínculo não atribuído nesta passagem. Integrações com Patrimônio e manutenção são candidatas, não fluxos existentes comprovados. I18 pertence a veículos; não inferir disponibilidade do motor para bens. EVO são referências temáticas, não equivalências.

## Conciliação das variantes de Patrimônio

A matriz separada cobre PM01–82 individualmente. Correspondência direta significa proximidade temática pelo título, não identidade de requisitos ou cobertura de critérios de aceitação. Sobreposição parcial exige revisão da granularidade. Os 11 detalhes sem correspondência direta devem ser preservados para 3.2:

| PM | Detalhe a preservar |
|---|---|
| PM09 | Quantidade agregada de objetos equivalentes versus cadastro de exemplar individual |
| PM19 | Estabelecimento de aquisição |
| PM29 | Cadastro de peças e acessórios, separado de substituições realizadas |
| PM36 | Registro de horas/ciclos de utilização |
| PM37 | Gatilho de manutenção por condição informada |
| PM44 | Duração efetiva do serviço |
| PM59 | Eventos de perda ou dano |
| PM68 | Histórico de melhorias residenciais |
| PM77 | Código de barras versus QR individual |
| PM80 | Busca automatizada de manuais |
| PM81 | Integração com dispositivos inteligentes (cruzar CA72) |

PM20 (compra vinculada), PM30 (seguro), PM39 (lembrete antecipado), PM49 (checklist), PM57/58 (doação/descarte), PM66/67 (orçamento e materiais por projeto) também exigem detalhes próprios na revisão de sobreposições. Não aprovar esses detalhes nem criar IDs mestres nesta etapa. Cruzar F43–45 (propostas de Dinheiro, não achados F-xxx), PR25–33 e LE66–73, Veículos (EV/VE) na deduplicação. PM81 não é novo recurso se CA72 cobrir a semântica; preservar relação candidata.

## Conflitos e critérios candidatos

1. **Identidade da residência e ambientes:** CA01–12, MO02/24, PA05–07/64. Casa, ambiente, endereço, titular e participação são entidades distintas. Cômodo renomeado não muda ID; exclusão exige visualizar referências, oferecer arquivamento/reatribuição e preservar histórico (IA-037). Múltiplos cômodos do mesmo tipo não podem colidir.
2. **Atividades e recorrências:** CA13–38, PA33–48. Reutilizar semântica de recorrência fixa, após conclusão, por uso e condição; distinguir tarefa sugerida de necessidade efetivamente observada. CA32 é estimativa; não afirmar que ambiente está sujo sem dado. Dados insuficientes não equivalem a atraso ou ambiente limpo. F-019 exige mesma metodologia, denominador e filtros para indicadores comparáveis.
3. **Faxinas:** CA39–52. Plano de faxina, sessão, tarefa e conclusão são entidades distintas. Dependência, simultaneidade, disponibilidade e esforço não são equivalentes. Sessão parcial ou interrompida preserva atividades realizadas e tempo; não concluir pendências nem duplicar pontos. Reutilizar fundamentos EP/ES/ET/EA sem decidir arquitetura.
4. **Materiais e serviços:** CA53–60 e PA40/42–43/54–60. Estoque de consumíveis não equivale a inventário de bens duráveis. Reposição cria demanda em Compras, consumo reduz estoque conforme confirmação; serviço e pagamento são eventos distintos. Custos de limpeza e manutenção devem referenciar despesa efetiva sem lançar novamente.
5. **Participação e autorização:** MO01–24. Papel, permissão por operação, titularidade e contexto de casa são independentes. Acesso temporário deve expirar/revogar no backend, inclusive sessão/cache/assinaturas. Proteger último administrador, transferência consentida, revisão de efeitos e confirmação; F-009 e IA-036 relacionados. IA-038 é investigação, não convite vulnerável comprovado. Saída de residência não equivale a exclusão de conta.
6. **Responsabilidades e justiça:** MO25–52, CA17/18/44. Responsável por planejar e executar, esforço previsto/realizado, carga mental declarada, preferências e capacidade autorizada são dimensões distintas. Igualdade de quantidade não comprova justiça (IA-027). Não impor redistribuição ou exposição de restrições privadas. Revezamento, substituição e troca precisam preservar atribuições históricas, aceitação, revogação e concorrência.
7. **Acordos e decisões:** MO53–63. Acordo versionado não equivale a tarefa ou nota; confirmação individual não equivale a voto; prazo, quórum, abstenção, elegibilidade e alteração exigem regra explícita. Votação não deve conceder acesso a dados privados nem substituir autorização individual. Não tratar como contrato legal validado.
8. **Comunicação:** MO64–72. Mural, aviso dirigido, confirmação de leitura, pedido de colaboração e notificação são eventos distintos. Transformar recado em tarefa/compromisso usa referência de origem (I25), não duplicação de texto ou permissão automática. Preferências e urgência não autorizam ignorar descanso.
9. **Análises e cooperação:** MO73–81, CA65–69. Medir contribuição conforme acordos, cobertura e escopo; excluir atividades privadas de estatística doméstica (IA-029, backend bloqueado). Evitar punição, ranking compulsório e exposição pública. IA-035 registrado corrigido com validação backend bloqueada; não declarar certificação da liga.
10. **Finanças compartilhadas:** MO82–84, PA59/71–78, lote 01. Distinguir despesa, obrigação, rateio, pagamento e acerto; autorização financeira não decorre de participação na casa. Valores de aquisição, reposição e revenda são conceitos diferentes; reserva e previsão não são gastos realizados. Não somar custo de aquisição e manutenção duas vezes.
11. **Bens e documentação:** PA01–32. Separar categoria, modelo/SKU, exemplar, número de série, proprietário e localização. Histórico de bens pessoais não fica automaticamente disponível aos moradores. Fotos, notas fiscais, documentos, garantias e QR exigem permissões próprias; QR não deve revelar dados privados em link público. Garantia de fabricante e de serviço têm vigências distintas.
12. **Manutenção, reparos e mudanças:** PA33–70/79. Plano preventivo, defeito, serviço, orçamento, reparo, componente, mudança e vistoria não são o mesmo registro. Prioridade não é diagnóstico técnico; não sugerir intervenções perigosas. Transferir bem entre casas não concede acesso a documentos antigos. Projetos de reforma reutilizam tarefas, materiais e despesas sem criar outro livro financeiro.
13. **Integridade e privacidade:** MO24/84, CA08–12/70, PA80–82. IA-077 corrigido no catálogo com backend bloqueado; IA-078/079/081 reproduzidos na fila; F-027 confirmado em parte (não certifica concorrência remota). Escopo por residência e usuário, operações imutáveis, persistência durável, aviso de conflito, exportação seletiva autorizada. ED31 recebe exportações e relatórios patrimoniais como candidato transversal de portabilidade; não significa que exportação seja apenas privacidade.
14. **Experimentação:** CA71/72 e PA83/84. Automação determinística exige confirmação quando altera tarefas, estoque, acesso ou orçamento; dispositivos, extração documental e diagnóstico automatizado dependem de viabilidade, privacidade, licenciamento e segurança. Diagnóstico não substitui técnico qualificado. Não presumir integrações, APIs ou custo.
15. **Escopo e monetização:** não criar módulo Patrimônio separado por inferência. Definir propriedade de bens, custo financeiro e estoque na deduplicação; não transformar colaboração essencial, segurança, acesso próprio e correção de registros em bloqueio comercial. Plus Casa permanece hipótese a avaliar.

## Evidências e limitações

- main: módulos cd939ded5a2c1159ca97825c1e6ee3160fd925ed; integrações b063966a2786e5558323c0e0cfe38908ad23fffd; problemas.yaml 177177463ea79dd8ab9c31d093179556c2930784.
- main: oportunidades/casa.yaml 9258ea8875357e13f6fa80ff2be69747fe3c866a; privacidade.yaml deb6a16bf1bb04e4afb1b27ed1ec4cd24fb908ef. Referências transversais consultadas nos checkpoints anteriores.
- IA-027/037 e F-009/019 pendentes; IA-029/036/038 e F-013/014 bloqueados no backend. IA-035/077 corrigidos no catálogo com validação backend bloqueada. F-027 confirmado em parte. Estados históricos não reavaliados. Nenhuma inspeção nova de código, teste de RLS/backend, validação jurídica ou verificação de API externa. Mapeamento individual IA/F/EVO continua pendente. Conciliação PM/PA preliminar pelo título e escopo, não deduplicação final.

## Continuidade

1.544/3.002 propostas nominais com primária (1.304 anteriores + 240 novas); 1.458 pendentes. PM01–82 permanecem fora do denominador. Lote 07 já tem 96 relações primárias VE→EV na reconstrução anterior; requer revisão de cobertura no gate global, não nova contagem. Próximo lote pendente 08: Entretenimento (156 propostas, 24 frentes). Não iniciar 3.2 antes da cobertura e revisão de conflitos. Nenhum código alterado.
