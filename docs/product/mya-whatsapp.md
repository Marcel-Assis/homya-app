# Mya no WhatsApp: piloto privado (guia de configuração)

> Pedido do Gus em 12/12/2026 (DEC-M-086). Piloto **só para testadores** com a flag `app_metadata.homya_2`, só texto, só conversa individual que a pessoa começa.
> Nada disto está no ar: a função não foi publicada, a migração não foi aplicada e nenhuma mensagem real foi enviada. Retomada: [mya-whatsapp-retomada.md](mya-whatsapp-retomada.md).

## 1. Decisões em uma linha cada

| Tema | Decisão | Por quê |
|---|---|---|
| Onde fica o webhook | **Edge Function do Supabase `homya-whatsapp`** (não Worker da Cloudflare) | Importa o motor da Mya direto (`homya-mcp/chat.ts`, `executar.ts`, `aplicar.ts`) sem mudar o contrato do MCP nem duplicar regras; mesmo lugar dos segredos da IA e do livro de custo; publica pelo workflow `Publicar função` que já existe; `EdgeRuntime.waitUntil` deixa responder 200 rápido e processar depois. Um Worker exigiria chamar o motor por HTTP (contrato novo) e copiar segredos. |
| Remetente | Um número do Homya na **WhatsApp Cloud API oficial** (Graph `v24.0`) | Sem BSP, sem WhatsApp Web, sem cadastrar empresas de terceiros. |
| Quem é a pessoa no WhatsApp | **BSUID** (`from_user_id`, `contacts[].user_id`) quando vier; telefone (`from`/`wa_id`) quando vier | Desde 2026 a Meta pode mandar só o BSUID (usuário com nome de usuário). Guardamos só **impressões HMAC** (pimenta) das duas chaves. Uma chave só se junta à outra quando as duas chegam **na mesma mensagem da Meta**; nunca por suposição. |
| Como o WhatsApp lê e grava pela pessoa | **Autorização delegada pelo OAuth 2.1 do Supabase Auth** (cliente confidencial "Homya no WhatsApp") | O token tem o RLS da própria pessoa, a pessoa revoga em Conexões ou em Sua Mya, e o servidor guarda só o *refresh token* **cifrado** (AES-GCM, `HOMYA_WA_COFRE`), trocado a cada uso e apagado ao desconectar ou após 30 dias sem uso. Sem `service_role` para dados da pessoa e sem guardar a sessão do app. **Aprovada pelo Gus em 12/12/2026 02:56Z** (no lugar de funções do banco chamadas com a chave mestra). |
| Motor | O mesmo da Mya do app: `conversar` com `so` (só 6 blocos) e `aplicarUma` | Nenhuma regra nova de negócio no WhatsApp; o app continua igual (teste de regressão). |
| O que dá para fazer | Ler hoje/amanhã e período (`ver_dia`, `ver_periodo`: tarefas, compromissos, compras); criar tarefa, compromisso, nota e itens de compras | Finanças, foto/áudio, mensagens que o Homya começa e grupos ficam **fora**. |
| Gravação | Sempre **prévia** com casa, quem vê, data, e botões **Confirmar/Cancelar**; vale 15 min, uso único, presa à pessoa, ao vínculo, à casa e ao conteúdo (marca SHA-256 no botão) | Revalida acesso à casa e a flag ao confirmar; "Pronto" só depois de gravar; Desfazer por 10 min. |
| Quem vê | Tarefa e compromisso **Só eu**; nota **Só eu**; compras **da casa** | Pedido do Gus. A IA não escolhe casa, ids, quem faz, revezar, cômodo ou passos (esses campos são tirados antes de montar a prévia). |
| Fuso | O fuso da casa (`households.tz`, padrão `America/Sao_Paulo`); a Mya pergunta quando a data é ambígua | |
| Custo | Mesma cota da Mya do app (livro `assistente_ia_reservar_pedido`/`assistente_ia_reconciliar`, teto global `HOMYA_CHAT_TETO_GLOBAL_MICRO`), Haiku 5.5, sem busca na web, contexto mínimo (data, hora, fuso e nome da casa) e no máximo 40 pedidos por dia por vínculo | |
| Desligar rápido | `HOMYA_WA_LIGADO` diferente de `sim` | O webhook aceita e descarta; o app mostra "pausado". |

## 2. Como funciona (para quem vai testar)

1. No app, **Pessoal › Sua Mya › Mya no WhatsApp › Conectar WhatsApp**. O app mostra um código (ex.: `K7QM-3XPA`) e abre o WhatsApp com a mensagem pronta para o número do Homya.
2. A pessoa envia. O código vale 10 minutos e só uma vez; o servidor guarda só o HMAC dele.
3. O app mostra "Recebemos a mensagem de *Nome · final 42*". A pessoa toca **Confirmar** e aprova a permissão "Homya no WhatsApp" na tela do Homya. Se não for ela, toca **Não sou eu**.
4. Pronto: a Mya responde no WhatsApp. Se a pessoa mora em mais de uma casa, a Mya pergunta qual usar (e dá para escolher a **Casa de sempre** no app ou escrevendo `casa`).
5. Comandos: `ajuda`, `suporte`, `casa`, `padrão`, `desconectar`. Em Sua Mya há **Desconectar**, que também revoga a permissão.

Sem vínculo válido, a Mya responde só como conectar (no máximo uma vez a cada 10 minutos) e não mostra nada da conta.

## 3. Segurança do webhook

- `GET /webhook`: confere `hub.mode=subscribe` e `hub.verify_token` (comparação em tempo constante) e devolve `hub.challenge`.
- `POST /webhook`: confere `X-Hub-Signature-256` = HMAC-SHA256 dos **bytes originais** com o App Secret, em tempo constante; sem assinatura válida, 401. Confere o id da WABA (`entry.id`) e o `phone_number_id` do nosso número.
- Lotes: cada mensagem vira uma entrada; status (`statuses`) são separados e descartados. A entrada é gravada **cifrada** na tabela `private.wa_entradas` antes do 200, com `wamid` como chave única (HMAC), então reenvio da Meta não repete nada.
- Processamento em segundo plano, uma fila por remetente (trava por fila no banco), até 3 tentativas; corpo acima de 3 MB recebe 413.
- Janela de atendimento: só responde mensagens com até 24 h; fora disso, descarta.
- Logs: só códigos de evento (`wa.meta_recusou:400:131047`). Nada de texto, telefone, BSUID, token ou nome em log, teste ou Git (há teste que confere).
- Retenção (cron diário `homya-whatsapp-limpar`, 04:17 UTC): o conteúdo cifrado da entrada some assim que ela é tratada (ou em 1 dia); a linha (só o HMAC do `wamid`, para não repetir reenvio) some em 8 dias, porque a Meta reenvia por até 7; desafios e propostas em 1 dia; contagens em 2 dias; histórico curto da conversa cifrado por 30 min; vínculo sem uso por 30 dias é revogado e o revogado é apagado em 30 dias.

## 4. Configuração (quando o Gus autorizar)

Três ambientes, nesta ordem. **Ninguém cola segredo na conversa**: cada um vai direto no painel indicado.

| Ambiente | O que é | Envia mensagem real? |
|---|---|---|
| **Simulação** | Testes locais (`__tests__/whatsapp-*.test.ts`) com Meta e Auth simuladas e usuários fictícios | Não |
| **Meta de teste** | Número de teste do app da Meta, até 5 destinatários cadastrados, função publicada com `HOMYA_WA_SIMULAR=sim` primeiro e depois sem | Só para os números de teste cadastrados |
| **Produção** | Número real do Homya verificado, perfil comercial aprovado, testadores com `homya_2` | Sim |

### 4.1 Meta (developers.facebook.com › seu app › WhatsApp)
- Produto **WhatsApp** no app do tipo *Business*; anote o **WABA ID** e o **Phone number ID**.
- Usuário do sistema (Business Settings › Users › System users) com token permanente e só as permissões **`whatsapp_business_messaging`** e **`whatsapp_business_management`**, ligado só a esta WABA.
- **Configuração › Webhook**: URL de retorno `https://btxhdniugpyfmhtspiqj.supabase.co/functions/v1/homya-whatsapp/webhook`, token de verificação = o valor de `HOMYA_WA_VERIFY_TOKEN`; assinar só o campo **`messages`**.
- App Secret em **Configurações do app › Básico**.

### 4.2 Supabase Auth (painel › Authentication › OAuth Server)
- Ligar o servidor OAuth (já ligado para o conector MCP).
- Criar o app **"Homya no WhatsApp"**, tipo **confidencial**, redirecionamento `https://btxhdniugpyfmhtspiqj.supabase.co/functions/v1/homya-whatsapp/oauth/retorno`. Anote o client id e o segredo.

### 4.3 Segredos da função (painel › Edge Functions › Secrets)

| Nome | O que é |
|---|---|
| `HOMYA_WA_LIGADO` | `sim` liga; qualquer outro valor desliga (desligamento rápido) |
| `HOMYA_WA_SIMULAR` | `sim` não chama a Meta (para o primeiro teste publicado) |
| `HOMYA_WA_APP_SECRET` | App Secret da Meta (assinatura) |
| `HOMYA_WA_VERIFY_TOKEN` | texto aleatório longo, o mesmo do painel do webhook |
| `HOMYA_WA_TOKEN` | token do usuário do sistema |
| `HOMYA_WA_WABA_ID` / `HOMYA_WA_NUMERO_ID` | ids da WABA e do número |
| `HOMYA_WA_NUMERO` | número do Homya só com dígitos (para o link `wa.me`) |
| `HOMYA_WA_PIMENTA` | 32 bytes aleatórios (HMAC de código, BSUID, telefone e wamid) |
| `HOMYA_WA_COFRE` | 32 bytes em base64 (AES-GCM do refresh token, do destino e do histórico) |
| `HOMYA_WA_OAUTH_CLIENTE_ID` / `HOMYA_WA_OAUTH_CLIENTE_SEGREDO` | do app OAuth "Homya no WhatsApp" |
| `HOMYA_WA_GRAPH_VERSAO` | opcional, padrão `v24.0` |
| `HOMYA_WA_VOLTA` | opcional, padrão `https://homya.app/eu/mya` |

Já existem e são reaproveitados: `HOMYA_CHAT_ANTHROPIC_KEY`, `HOMYA_CHAT_MODELO`, `HOMYA_CHAT_TETO_GLOBAL_MICRO` e os do próprio Supabase (`SUPABASE_URL`, `SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`).

### 4.4 Banco
Migração proposta `supabase/migrations/20261212030000_v213_whatsapp_piloto.sql` (tabelas `private.wa_*` sem acesso de `anon`/`authenticated`, funções `public.wa_*` só para `service_role`, cron de limpeza). Vai para o Gus como SQL pronto para colar no SQL Editor; a thread confere depois. Teste: `supabase/tests/46_whatsapp_piloto.test.sql` (35 verificações).

### 4.5 Publicar
Actions › **Publicar função** › `homya-whatsapp`. O workflow confere: GET com token errado → 403; POST sem assinatura → 401.

## 5. Teste de ponta a ponta (Meta de teste)
1. `HOMYA_WA_LIGADO=sim`, `HOMYA_WA_SIMULAR=sim`; publicar; conferir no painel da Meta que o webhook foi verificado.
2. Com uma conta de testador: Sua Mya › Conectar WhatsApp; mandar a mensagem do número de teste cadastrado; conferir nos logs `wa.envio_simulado`.
3. Trocar para `HOMYA_WA_SIMULAR` vazio; repetir; Confirmar no app; aprovar a permissão.
4. No WhatsApp: "o que tenho hoje?" (leitura), "comprar leite e pão" (prévia → Confirmar → conferir no app → Desfazer), "dentista sexta 15h" (compromisso Só eu), mandar uma foto (resposta "só texto"), tocar Confirmar duas vezes (a segunda diz "já feito").
5. Desconectar no app; mandar mensagem; conferir que não revela nada.
6. Ver nos logs que não aparece texto, telefone ou token.

## 6. Voltar atrás (rollback)
1. **Na hora:** `HOMYA_WA_LIGADO` vazio (a função para de responder e o app mostra "pausado").
2. Remover a URL do webhook no painel da Meta.
3. Revogar o app OAuth "Homya no WhatsApp" no Supabase Auth (todos os tokens delegados param na hora).
4. Se for desistir: apagar a função e rodar o SQL de reversão que está comentado no fim da migração (tira o cron, as funções `public.wa_*` e as tabelas `private.wa_*`). O cartão do app só aparece para quem tem `homya_2`; sem a função, ele mostra que não deu para conectar.
