# ADR 0006: a IA interpreta, o código planeja, o banco aplica

- **Estado:** proposta técnica do Claude (30/11/2026), reversível, dentro da autonomia da [§16](../../evolution/homya-2/especificacao.md).
  Fornecedor e teto aprovados pelo Gus (Claude/Anthropic, US$ 15/mês, DEC-M-003).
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
  3. **Aplicar** (RPC `assistente_aplicar`, `SECURITY INVOKER`, pela fila): lista fechada de operações, revalida versão e dono, transação única,
     chave de idempotência por proposta+operação, registra execução e o necessário para desfazer.
- **Consequências:** a IA nunca grava nem lê o banco; trocar de modelo não muda o domínio; testes cobrem quase tudo sem IA; o custo por pedido é
  pequeno (entrada curta). Limite: pedidos fora das intenções conhecidas viram "não sei fazer isso ainda" com alternativa, nunca sucesso simulado.
- **Revisar quando:** se as intenções conhecidas não cobrirem os pedidos reais do dogfooding, ou se o custo por resolução passar do teto.
