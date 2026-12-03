# Revisão histórica do MVP pessoal — 30/11/2026

> **SUPERADO como direção de fornecedor pela DEC-M-015 (02/12/2026).** Este documento registra a fase anterior; não implementar Gemini como padrão, requisito ou prioridade. A IA escolhida pelo usuário opera o ecossistema Homya via Connect e capacidades autorizadas. Consulte [arquitetura-core.md](arquitetura-core.md), [mvp.md](mvp.md) e [execucao.md](execucao.md). Preservam-se os princípios de segurança, composição e contexto mínimo; gateway pago opcional desligado.

Marcel aprovou no ChatGPT a recomendação de iniciar com Gemini Flash, Google Search integrado e arquitetura híbrida simples. Este registro é insumo para revisão de D-01/D-03 e ADR 0006; não substitui silenciosamente o escopo congelado nem a aprovação de produção do Gus.

## Direção
- Um único fornecedor inicial, adaptador substituível, modelo Flash estável a selecionar por benchmark. Modalidade paga para dados pessoais, após verificar termos e retenção.
- IA compreende problemas, investiga quando necessário e propõe soluções e ações tipadas. Planejador determinístico existente continua como validador/fallback; executor fechado, aprovação humana, fila, RLS e desfazer permanecem.
- Pesquisa Google sob demanda, fontes e datas visíveis, sem inventar preço ou disponibilidade; consultas sem identificadores pessoais. Conteúdo externo não autoriza ferramentas nem altera memória. Validar compatibilidade entre grounding e saída estruturada; separar chamadas se necessário.
- Memória Supabase independente do fornecedor. Não enviar contexto integral; minimizar dados e confirmar inferências.
- Orçamento do MVP pessoal aprovado por Marcel em 30/11: US$ 5/mês global (reservas); configuração pode reduzir, nunca elevar sem nova decisão; contabilizar tokens e buscas, inclusive falhas e chamadas adicionais. Sem chave no cliente ou repositório.

## Próximo lote
1. ChatGPT reconciliar D-01/D-03, especificação e ADR; manter documento vivo atualizado. Executar context/impact conforme AGENTS.
2. Adaptador Gemini no gateway existente; preservar contrato, simulador e fallback. Testar schema, timeout, erros, orçamento e ausência de conteúdo nos logs.
3. Benchmark sintético dos sete cenários existentes mais problema cotidiano aberto (clareza, causas possíveis, pesquisa, plano e ações). Medir qualidade, custo e latência; comparar com baseline disponível sem dados reais.
4. Conectar atividades de plano e resolver duração de compromisso conforme autorização de migração. Pesquisa de compras com fontes verificáveis; métricas e privacidade conforme M-11–14.
5. G-SEG e G-MVP antes de ativar conta pessoal. Sem deploy, migração, chave ou ativação por este documento.

Fora do lote: multiagentes, roteamento entre fornecedores, hospedagem própria, treinamento e pesquisa autônoma contínua. Não iniciar implementação concorrente com Claude sem coordenação.

## Capacidades composáveis — aprovado por Marcel, 30/11/2026

Princípio arquitetural: interface manual e assistente usam a mesma lógica de negócio. Inspirado nos blocos do Scratch, sem exigir editor visual nem reescrita dos módulos no MVP. A composição é declarativa, tipada, versionada e independente do fornecedor. Gemini propõe; Homya seleciona contexto, valida, coordena e executa após autorização.

### Contratos
- Entidades: tarefa, hábito, atividade de plano, compromisso, compra, objetivo. Expor apenas operações realmente suportadas.
- Componentes reutilizáveis: recorrência, horário/fuso, duração, prazo, prioridade, lembrete, checklist, métrica. Condições relativas à escala e dependências entre ações são extensões, não promessas de suporte atual.
- Catálogo fechado de operações por entidade: parâmetros obrigatórios/opcionais, defaults, compatibilidade, versão, permissões, efeitos e reversibilidade. Não expor SQL, código arbitrário ou ferramenta genérica irrestrita.
- Uma proposta pode conter várias operações com referências temporárias e dependências explícitas. Validar ciclos, limites, conflitos, datas, recorrência e autorização antes de executar; aprovação parcial não executa dependentes sem pré-requisitos. Idempotência, fila, RLS e desfazer existentes permanecem.
- Contexto pessoal selecionado por relevância; fatos, preferências e inferências diferenciados. Não enviar perfil completo nem dados sensíveis a buscas externas. Resultados externos são dados não confiáveis.

### Entrega incremental
1. Inventariar contratos reais dos módulos e regras de recorrência/horário via context e impact. Identificar lacunas sem alterar banco.
2. Expor primeiro tarefa, compra, compromisso e memória já integrados; acrescentar parâmetros existentes com testes de paridade manual/IA. Integrar atividades de plano quando executor suportar.
3. Usar schemas compartilhados e adaptadores pequenos; catálogo filtrado por contexto e capacidade do modelo, sem duplicar regras ou enviar todas as ferramentas a cada chamada.
4. Testar parâmetros inválidos, campos desconhecidos, incompatibilidades, dependências, autorização parcial, repetição, offline e isolamento. Cenário sintético: hábito de corrida com horário, duração, recorrência e métrica; declarar lacunas em vez de simular sucesso.
5. Adiar editor visual de blocos, DSL arbitrária, motor universal de automação e migração ampla de dados. Expandir somente por necessidade observada no dogfooding.

Critério de aceite: mesma operação e mesmos parâmetros suportados produzem resultado equivalente pela interface manual e pelo assistente; nenhuma capacidade inexistente é anunciada como executável. O escopo congelado e ADRs ainda precisam ser reconciliados pelo responsável técnico antes de merge. Nenhuma alteração de produção autorizada por este registro.

## Transferência de coordenação — 30/11/2026

Marcel designou explicitamente o ChatGPT como coordenador técnico substituto do Claude. A coordenação, implementação, revisão, testes e manutenção dos documentos passam ao ChatGPT; não há dependência de aprovação técnica do Claude. Esta decisão substitui as referências anteriores à necessidade de coordenação com Claude neste documento e no inventário. Preservar aprovações de produto, segurança, banco e publicação previstas em AGENTS. Reconciliar os documentos canônicos no PR antes de merge; verificar trabalho concorrente e não sobrescrever alterações alheias.
