# Homya 2.0: E2EE, modelo de ameaças e gates

> Estado: **desenho, não implementado** (30/11/2026). Decisão: [ADR 0007](../../product/decisoes/0007-e2ee-sem-alegacao.md).
> Nada neste arquivo pode ser usado em loja, site ou tela como alegação de proteção. Referências de método: OWASP ASVS, OWASP LLM Top 10, NIST SP 800-57 (sem alegar conformidade).

## O que existe hoje (verificado)
- TLS em todo tráfego; criptografia em repouso do Supabase (gerenciada pelo provedor, o servidor consegue ler).
- RLS por pessoa e por casa, testada com pgTAP (R1, 24/11); `service_role` só no servidor.
- Cópia local por pessoa+casa no aparelho, apagada ao sair (`src/dados/copiaLocal.ts`); AsyncStorage/localStorage **não são cifrados**.
- Backup diário no R2 (`homya-backups`), legível por quem administra a conta Cloudflare/Supabase.

## Ativos e classificação
| Classe | Exemplos | Proteção alvo no MVP | Alvo pós-MVP (cofre) |
|---|---|---|---|
| Segredos | chave da IA, `service_role`, tokens de push | só no servidor (segredos do Supabase), nunca no app/log | igual, com rotação |
| Altamente restrito | saúde (dieta, remédios, ciclo, humor), memória marcada sensível | RLS "só eu", fora da IA salvo liberação explícita | cofre E2EE |
| Confidencial | memória pessoal, planos, finanças pessoais | RLS, minimização no contexto da IA | cofre E2EE opcional |
| Pessoal | tarefas, compras, agenda da casa | RLS por casa | — (precisa ser compartilhado) |

## Ameaças e respostas
| Ameaça | No MVP |
|---|---|
| Outra conta lê meus dados | RLS + testes negativos para cada tabela/função nova; gateway usa o JWT do usuário |
| Admin/operador do banco lê memória | **não mitigado no MVP** (sem E2EE); minimizar o que se grava; acesso administrativo restrito e auditado |
| Provedor de IA retém ou treina com o pedido | endpoint pago sem treino; contexto mínimo sem identidade; avisar o usuário; E2EE não se aplica a esse caminho |
| Prompt injection pelo texto, por página de loja ou documento importado | saída só como intenção tipada validada; lista fechada de operações; conteúdo externo nunca muda política |
| Roubo de sessão / aparelho perdido | sessões revogáveis do Supabase; sair só deste aparelho; apagar cópia local ao sair |
| Vazamento por logs/telemetria/Sentry | eventos sem conteúdo; supressão na rota do assistente; teste que falha se texto livre aparecer |
| Cadeia de dependências (código cliente) | lockfile, CI, revisão de dependência nova; CSP no Worker (P2) |

## Desenho do cofre E2EE (pós-MVP)
- **Chaves:** chave mestra por pessoa gerada no aparelho; chaves de dados por registro (envelope), AES-256-GCM com nonce único, bibliotecas auditadas
  (libsodium/WebCrypto), nada de criptografia própria. No iOS/Android em Keychain/Keystore (SecureStore); na web, chave não exportável no
  IndexedDB (limitação: o código servido pode ser trocado; a web tem garantia menor que o app das lojas).
- **Vários aparelhos:** cada aparelho tem par de chaves; a chave mestra é embrulhada para cada aparelho autorizado; novo aparelho aprovado por um antigo.
- **Recuperação:** frase de recuperação gerada no aparelho (o usuário guarda) ou chave embrulhada por senha forte com KDF (Argon2id).
  Perder aparelhos e frase = perder o cofre: isso precisa ser dito antes de ativar.
- **Compartilhamento com a casa:** chave da casa embrulhada para cada morador; sair da casa exige rotação.
- **Metadados:** datas, tamanhos e quem gravou continuam visíveis ao servidor.
- **IA:** dado do cofre só vai à IA com liberação explícita por pedido (ou processamento local); dado liberado sai do E2EE nesse momento.
- **Busca e cálculos no servidor** (somas, recorrências, notificações) deixam de funcionar sobre dados do cofre: o cofre é para o que não precisa disso.

## Gates antes de qualquer alegação
1. Revisão do desenho por segunda IA e, antes da comercialização, por especialista humano.
2. Testes: servidor não consegue ler (teste com dump do banco), troca de aparelho, recuperação, revogação, rotação, corrupção.
3. Texto público revisado: diz o que é cifrado de ponta a ponta e o que não é (IA, metadados, dados compartilhados com a casa).
