# ADR 0007: E2EE fica fora do MVP e não é anunciado

- **Estado:** proposta do Claude (30/11/2026), seguindo §19.4 e §20 da especificação ("não anunciar E2EE global"; "não bloquear dogfooding seguro por cofre avançado").
- **Contexto:** hoje os dados ficam no Supabase com TLS, criptografia em repouso do provedor e RLS; não há chave no aparelho. O assistente envia
  trechos ao provedor de IA, o que por definição não é E2EE.
- **Alternativas:** (a) implementar cofre E2EE já; (b) documentar modelo de ameaças e desenho, implementar depois do MVP com verificação; (c) ignorar.
- **Decisão:** (b). Modelo de ameaças, chaves, recuperação, limites da IA remota e gates em [e2ee.md](../../evolution/homya-2/e2ee.md).
- **Consequências:** nenhuma tela, loja ou texto de venda diz "criptografia de ponta a ponta"; a central de privacidade descreve o que existe.
- **Revisar quando:** depois do dogfooding, antes do beta comercial.
