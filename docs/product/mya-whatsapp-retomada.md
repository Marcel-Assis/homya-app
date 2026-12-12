# Retomada: piloto da Mya no WhatsApp

> Para quem continuar (Claude ou ChatGPT). Guia de configuração e decisões: [mya-whatsapp.md](mya-whatsapp.md). Decisão: DEC-M-086 (Gus, 12/12/2026).

## Onde está
- **Branch:** `claude/project-thread-zu6gqv`, saída da `main` em `db9b2e8`. PR em rascunho no `Marcel-Assis/homya-app` (o SHA do último commit está no PR).
- **Estado:** só **simulação** (testes locais). Função **não publicada**, migração **não aplicada**, nenhuma mensagem real, nada de cobrança, sem merge. Tudo isso depende do ok do Gus.
- **Autorização decidida (Gus, 12/12 02:56Z):** permissão delegada pelo OAuth do Supabase Auth ("Permissão própria do WhatsApp"), já é o que o código faz; a integração real fica isolada em `delegacao.ts`.

## O que foi feito (etapas)
1. **Motor sem duplicar regras:** `homya-mcp/index.ts` teve o "aplicar proposta" movido, sem mudar nada, para `homya-mcp/aplicar.ts`; `chat.ts` ganhou dois opcionais em `conversar` (`so`: lista de blocos permitidos; `canal`: instrução extra). O contrato do MCP e o chat do app não mudaram.
2. **Função `supabase/functions/homya-whatsapp/`:**
   - `meta.ts`: assinatura HMAC em tempo constante, verificação GET, leitura do lote (BSUID e telefone), mensagens de saída (texto, botões, lista), janela de 24 h.
   - `seguranca.ts`: código de conexão (8 caracteres sem ambíguos), impressões HMAC com pimenta, PKCE, cofre AES-GCM.
   - `armazem.ts`: interface das tabelas `wa_*` e a ligação com o banco.
   - `delegacao.ts`: OAuth (trocar código, renovar com rotação, revogar).
   - `motor.ts`: 6 blocos do piloto, limpeza do que a IA manda, prévia, contexto mínimo, cota do livro de custo.
   - `conversa.ts`: o fluxo inteiro (vínculo, comandos, casas, propostas, Desfazer, limites).
   - `conexao.ts`: rotas do app (criar código, estado, confirmar, listar, desconectar, casa de sempre) e a volta do OAuth.
   - `index.ts`: rotas HTTP, envio à Meta, montagem das dependências reais.
3. **Banco (proposta):** `supabase/migrations/20261212030000_v213_whatsapp_piloto.sql` + `supabase/tests/46_whatsapp_piloto.test.sql`. Reversão comentada no fim da migração.
4. **App:** `src/dados/whatsapp.ts` e o cartão `src/components/eu/MyaNoWhatsApp.tsx` em Sua Mya (só com `homya_2`). **Layout ainda sem prints nem ok do Gus.**
5. **Configuração:** `supabase/config.toml` (`verify_jwt = false`), workflow `Publicar função` com a opção `homya-whatsapp` e conferência pós-publicação, tipos `wa_*` em `banco.tipos.ts` (à mão, iguais à migração).
6. **Catálogos:** funcionalidade `assistente.whatsapp`, integração I44, decisão DEC-M-086, módulo `assistente` com os arquivos novos, nota manual em `modulos/assistente.md`.

## Ambiente usado
- Container de nuvem do Claude Code, Node 22, Deno para `deno check`, Postgres 16 local (o `supabase db start` não baixou a imagem por limite de dados; usei um Postgres puro com os esquemas mínimos e um pgTAP simplificado, então o teste do banco **não** rodou sobre o esquema real do Supabase).
- Nenhum acesso ao Supabase de produção foi usado para gravar.

## Testes executados (o que realmente passou)
| O quê | Resultado |
|---|---|
| `__tests__/whatsapp-piloto.test.ts` (Meta e Auth simuladas, usuários fictícios): assinatura inválida, GET de verificação, lote, conexão completa, código vencido/de outra conta, sem vínculo não revela nada, só BSUID, desconectar pelo WhatsApp e pelo app, revogado no Auth, 30 dias sem uso, sem flag, leitura, confirmar/repetir/Desfazer, mensagem duplicada, cancelar, proposta vencida, marca forjada/de outra pessoa, falha depois de gravar, falha parcial, várias casas, botão de casa alheia, perdeu acesso antes de confirmar, isolamento entre casas, mídia e fora da janela, grupo e desligado, limite do dia, nada sensível em log/armazém | 36/36 |
| `__tests__/whatsapp-motor.test.ts` (motor real com banco fictício): só 6 blocos no WhatsApp e o chat do app inteiro, limpeza, prévia, `so` recusa `pagar_conta`, grava tarefa privada na casa certa, `h2_registro` com cliente `homya-whatsapp`, Desfazer, cota reservada e reconciliada, contexto mínimo, sem busca na web, sem chave/limite | 9/9 |
| Regressão do chat e do conector (`h2-chat`, `homya2-blocos`, `chat-pedido`, `worker`) | 174/174 |
| `supabase/tests/46_whatsapp_piloto.test.sql` no Postgres local | 35/35 |
| `deno check` de `homya-whatsapp/index.ts` e `homya-mcp/index.ts` | ok |
| `npm run docs:sync` e `npm run docs:check` | ok (só avisos antigos) |
| `npm run verificar` (plano completo: índice, docs, tipos, lint, todos os testes Jest, docs:check) | tipos e lint ok; 1634 de 1636 testes ok na 1ª rodada (a falha era o `docs:check` sem este arquivo); depois de criá-lo, `contexto.test.ts` 30/30 e `docs:check` sem erros |

Não testado: Meta de teste, produção, a tela no aparelho, o OAuth real do Supabase (o retorno do `/auth/v1/oauth/token` foi simulado conforme a documentação de 12/12/2026).

## Pendências (em ordem)
1. Prints do cartão "Mya no WhatsApp" em Sua Mya e ok do layout.
2. Gus colar a migração v213 no SQL Editor (SQL pronto em `project-files/mya-whatsapp/`); conferir no banco e gerar os tipos de novo.
3. Criar o app OAuth "Homya no WhatsApp" no Supabase Auth e conferir na prática o fluxo `authorize → token → refresh` (a rotação do refresh e o `DELETE /auth/v1/user/oauth/grants` precisam ser vistos de verdade).
4. App da Meta + número de teste; cadastrar segredos (nomes no guia); publicar com `HOMYA_WA_SIMULAR=sim`; depois sem.
5. Teste de ponta a ponta do guia (seção 5) com testadores; só então número real.

## Riscos
- **OAuth do Supabase é novo (beta):** a rotação do refresh pode mudar; se o refresh falhar, a pessoa precisa conectar de novo (o código já trata como "revogado").
- **Tokens delegados têm o RLS inteiro da pessoa** (o Supabase não tem escopo por recurso); o limite real é o código: só 6 blocos, campos limpos, prévia e confirmação.
- **Pelo menos uma vez × no máximo uma vez:** se a função cair depois de gravar e antes de fechar a proposta, ela fica "aplicando" e a pessoa vê "estou terminando"; a gravação não repete, mas pode ficar sem resposta.
- **Teto global da Mya (US$ 4/mês)** é dividido com o app.
- **Política da Meta:** mensagens de IA de uso geral são proibidas desde jan/2026; a Mya aqui é assistente do próprio produto (casa), o que é permitido, mas a revisão do número pode pedir explicação.
- O teste do banco rodou num Postgres simplificado, não no esquema real.

## Próximo passo
Fazer os prints do cartão, mandar o SQL da v213 e o passo a passo da Meta de teste (seção 4 do guia). Nada de merge, publicação ou mensagem real sem o ok dele.
