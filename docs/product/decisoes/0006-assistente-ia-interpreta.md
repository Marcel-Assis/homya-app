# ADR 0006: histórico da separação de autoridade entre IA e Homya

> **Atualização normativa DEC-M-015 (02/12/2026):** a IA escolhida pelo usuário não se limita a interpretar texto: conduz estratégia, consulta capacidades e propõe configuração de componentes, espaços e operações tipadas. Core valida e executa com autorização; o planejador determinístico é uma capacidade, não o cérebro obrigatório. Gateway Gemini opcional, desligado e fora do caminho crítico. Teto US$5 somente se gateway pago autorizado. Priorizar Connect H2 oficial, descoberta escopada, execução segura e revogação. [Arquitetura vigente](../../evolution/homya-2/arquitetura-core.md). As seções seguintes registram a evolução histórica; não prevalecem sobre DEC-M-015.

- **Estado:** proposta técnica do Claude (30/11/2026), reversível, dentro da autonomia da [§16](../../evolution/homya-2/especificacao.md).
  Fornecedor e teto aprovados pelo Marcel (Claude/Anthropic, US$ 15/mês, DEC-M-003).
- **Contexto:** a especificação pede SQL/backend calculando e IA interpretando (§19.3), ferramentas autorizadas, contexto mínimo, sem acesso
  irrestrito ao banco, idempotência e degradação sem IA (F15). O app não tem servidor próprio além das Edge Functions do Supabase e do Worker estático.
- **Alternativas:** (a) IA com acesso a ferramentas que leem e gravam direto; (b) IA gera o plano inteiro e o app só aplica; (c) IA só converte o
  pedido numa **intenção tipada**; o planejador determinístico monta a proposta com os dados que o app já tem; o banco aplica numa RPC transacional.
- **Decisão:** (c).
  1. **Interpretar** (Edge Function `assistente`, `verify_jwt`): confere a flag no servidor, monta contexto mínimo (data, fuso, itens de hoje com
     IDs efêmeros e títulos só quando o pedido cita algum), chama o adaptador (Anthropic ou simulado), valida a saída contra o esquema versionado e
     devolve a intenção. Teto global e por conta antes de chamar; registra tokens, custo e latência, nunca o texto.
  2. **Planejar** (regras puras em `src/dados/regras/assistente/`, testadas): compromissos rígidos travados, janela afetada só, versão mínima,
     diferenças manter/mover/reduzir/adiar/adicionar, conflitos visíveis. Também roda sem IA, a partir do formulário de imprevisto.
  3. **Aplicar** (no app, pelas gravações que já existem: `useTarefas`, compromissos, compras, planos): cada operação aprovada chama a mesma
     função que a tela usa, pela fila e com o RLS de sempre, com id gerado no aparelho (repetir não duplica) e o Desfazer que ela já devolve.
     A execução fica registrada em `assistant_runs` (v190) sem texto, com id idempotente. Revisado em 30/11 no lote 1: uma RPC própria
     de aplicar duplicaria as regras de cada módulo, o que a §20 proíbe.
- **Consequências:** a IA nunca grava nem lê o banco; trocar de modelo não muda o domínio; testes cobrem quase tudo sem IA; o custo por pedido é
  pequeno (entrada curta). Limite: pedidos fora das intenções conhecidas viram "não sei fazer isso ainda" com alternativa, nunca sucesso simulado.
- **Revisar quando:** se as intenções conhecidas não cobrirem os pedidos reais do dogfooding, ou se o custo por resolução passar do teto.


## Revisão aprovada em 30/11/2026 — implementação incremental
A decisão original permanece quanto à separação de autoridade: modelo não lê/grava banco, código valida e planeja, pessoa aprova, módulos existentes executam. Marcel aprovou Gemini Flash como candidato, orçamento de reservas global US$5/mês, investigação/orientação e capacidades composáveis (ver revisão Gemini e D-01/D-03 no MVP). ChatGPT substitui Claude na coordenação técnica. As referências anteriores a fornecedor e teto ficam como histórico, não configuração vigente.
- Orientação tipada de leitura, sem ferramenta ou registro de gravação: resumo, possibilidades não confirmadas e próximos passos. Pode acompanhar operações aprováveis do catálogo, não as autoriza. Sem pesquisa confirmada, a tela declara essa limitação.
- Pesquisa Google separada, explícita, sem memória/IDs ou contexto pessoal; exige observância dos termos e apresentação conjunta das sugestões/fontes. Não copiar resultados para memória automatizada nem usar links para coleta. Metadados de consultas não comprovam cobrança integral. Grounding permanece desabilitado até validação de custo, privacidade e exibição. Ver execução de 01/12.
- Modelo pago a validar com benchmark sintético antes de qualquer ativação. Limite interno não é garantia de fatura externa. Sem mudança de produção por este ADR.


## Revisão arquitetural 01/12/2026 (DEC-M-006)
Marcel aprovou Homya Core/Components/Connect/Workspace como fronteiras lógicas, não serviços novos. A IA conduz conversa e estratégia; Homya mantém contexto operacional e oferece catálogo versionado de capacidades, validação, revisão e execução pelos módulos existentes. O catálogo inicial deriva do schema de proposta v1; a descoberta remota, consultas por escopo e conversa em múltiplos turnos vêm incrementalmente. MCP é adaptador planejado, não autoridade sobre operações. Ver [arquitetura](../../evolution/homya-2/arquitetura-core.md). Prova local ChatGPT não autoriza distribuição comercial nem substitui os gates de segurança.
