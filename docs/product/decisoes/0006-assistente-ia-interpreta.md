# ADR 0006: a IA interpreta, o código planeja, o banco aplica

> **Substituída pela [ADR 0009](0009-foco-na-casa.md) (Gus, 04/12/2026):** o Homya volta ao foco da casa; o assistente da v190 saiu e a IA ficou só como motor de blocos (conector e chat). Mantida só como histórico.

> **Escopo reduzido pela [ADR 0008](0008-homya-2-conector.md) (03/12/2026):** vale para o assistente interno da v190, que ficou congelado.
> No conector, a IA é a da pessoa e só alcança os blocos do `homya-mcp`; o princípio "a IA não grava direto no banco" continua.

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
  3. **Aplicar** (no app, pelas gravações que já existem: `useTarefas`, compromissos, compras, planos): cada operação aprovada chama a mesma
     função que a tela usa, pela fila e com o RLS de sempre, com id gerado no aparelho (repetir não duplica) e o Desfazer que ela já devolve.
     A execução fica registrada em `assistant_runs` (v190) sem texto, com id idempotente. Revisado em 30/11 no lote 1: uma RPC própria
     de aplicar duplicaria as regras de cada módulo, o que a §20 proíbe.
- **Consequências:** a IA nunca grava nem lê o banco; trocar de modelo não muda o domínio; testes cobrem quase tudo sem IA; o custo por pedido é
  pequeno (entrada curta). Limite: pedidos fora das intenções conhecidas viram "não sei fazer isso ainda" com alternativa, nunca sucesso simulado.
- **Revisar quando:** se as intenções conhecidas não cobrirem os pedidos reais do dogfooding, ou se o custo por resolução passar do teto.
