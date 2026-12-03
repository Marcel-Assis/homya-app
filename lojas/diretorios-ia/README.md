# O Homya nos diretórios das IAs (ChatGPT e Claude)

Material para publicar o conector do Homya 2 (`https://homya.app/mcp`) no diretório de apps do ChatGPT e no diretório de conectores do Claude,
para a pessoa só procurar "Homya", tocar em Conectar e entrar, sem modo desenvolvedor nem plugin próprio. Requisitos conferidos em 03/12/2026:
- OpenAI: https://developers.openai.com/plugins/deploy/submission, https://developers.openai.com/plugins/plugin-guidelines, https://developers.openai.com/plugins/build/auth
- Anthropic: https://claude.com/docs/directory/publish, https://claude.com/docs/connectors/building/submission.md, https://claude.com/docs/connectors/building/review-criteria.md, https://claude.com/docs/connectors/building/authentication.md

Os envios, as contas de desenvolvedor e os formulários são do Gus ou do Marcel. Mudou um bloco do conector? Atualize os textos e os casos de teste aqui no mesmo PR.

## O que já está pronto no repositório
| Pedido dos diretórios | Onde |
|---|---|
| Conector no domínio do próprio serviço, HTTPS | `https://homya.app/mcp` (Worker do site, `worker/index.ts`, repassa para a Edge Function `homya-mcp`) |
| OAuth 2.1 com registro dinâmico (DCR) e PKCE S256 | OAuth Server do Supabase Auth (ligado em 03/12); descoberta RFC 9728 em `homya.app/.well-known/oauth-protected-resource/mcp` |
| Título e anotações em todo bloco (`readOnlyHint`, `destructiveHint`, `openWorldHint`) | `supabase/functions/homya-mcp/blocos.ts`, conferido em `__tests__/homya2-blocos.test.ts` |
| Nenhum bloco genérico, de pagamento ou de mídia gerada | 8 blocos fechados; nenhum apaga nem mexe em dinheiro |
| Política de privacidade com a parte da IA conectada | `https://homya.app/privacidade.html#ia-conectada` |
| Termos de uso | `https://homya.app/termos.html` |
| Documentação pública de como conectar e usar | `https://homya.app/conectar-ia.html` |
| Verificação de domínio da OpenAI | `homya.app/.well-known/openai-apps-challenge`, lida de `OPENAI_APPS_CHALLENGE` no `wrangler.jsonc` |
| Pacote do ChatGPT (manifesto, servidor, ícone, casos de teste) | `chatgpt/` (zipar o conteúdo da pasta) |

## O que ainda falta (decisão ou conta do Gus ou do Marcel)
1. **Abrir o conector para todos.** Hoje só a conta com `app_metadata.homya_2` usa; a pessoa que achar o Homya no diretório e conectar recebe "ainda não liberado". Publicar pede abrir (decisão do Gus).
2. **E-mail de suporte.** Os dois diretórios pedem um contato de suporte; o Homya ainda não tem um e-mail público (`lojas/ficha.md`).
3. **Conta de teste para os revisores**, com dados de exemplo e a flag ligada: e-mail e senha, sem código por e-mail ou SMS. As credenciais vão só no formulário de cada diretório, nunca no Git.
4. **Vídeo de demonstração** (só a OpenAI pede): 1 a 2 minutos conectando e usando os 5 casos positivos.
5. **Verificação de identidade na OpenAI** (pessoa ou empresa) e um plano pago do Claude (Pro, Max, Team ou Enterprise) para enviar.

## Textos da ficha

### Claude (claude.ai/directory/manage › Submit new › MCP connector)
- **Server name** (100): Homya
- **URL**: https://homya.app/mcp
- **One-liner** (200): Organize seu dia e sua casa conversando: veja tarefas, compromissos, compras e contas do Homya, e crie tarefas, compromissos, itens de compra e anotações.
- **Description** (2000):
  > O Homya organiza a sua rotina e a da casa onde você mora: tarefas, compromissos, lista de compras, anotações e contas do mês. Com o conector, peça ao Claude do seu jeito: "o que eu tenho hoje?", "põe leite e pão na lista", "marca dentista sexta às 15h", "quais contas faltam pagar?". O Claude lê o seu dia, cria tarefas e compromissos (só seus, a menos que você peça para a casa ver), conclui tarefas com a sua confirmação, põe itens na lista de compras e guarda anotações só suas. O Homya não apaga nada, não mexe em dinheiro (contas são só lidas) e só mostra o que você já vê no app. Tudo o que o Claude faz fica registrado em Seu perfil › Homya 2, e você desconecta quando quiser. Precisa de uma conta no Homya (grátis, em homya.app). Em português do Brasil.
- **Categories**: Productivity; Lifestyle
- **Documentation URL**: https://homya.app/conectar-ia.html
- **Privacy policy URL**: https://homya.app/privacidade.html
- **Support contact**: o e-mail de suporte (item 2 acima)
- **Icon**: `chatgpt/assets/icon.png` (512 × 512)
- **URL slug** (permanente): `homya`
- **Use cases**: precisa de uma conta no Homya; o conector lê e grava (lê o dia, as casas e as contas; cria tarefas, compromissos, itens de compra e anotações; conclui tarefas).
- **Company**: Homya · https://homya.app · contato principal: quem envia
- **Authentication**: Always required · OAuth com registro dinâmico (DCR). Não há credencial a colar: o Claude se registra sozinho.
- **Data handling**: a API é nossa (Supabase do Homya); sem dados de saúde; sem conteúdo patrocinado.
- **Test & launch**: as credenciais da conta de teste (item 3) e: "Entre em https://homya.app/mcp com o e-mail e a senha abaixo; na tela do Homya, toque em Permitir. A conta tem uma casa com tarefas, compromissos, compras e contas de exemplo. Teste os 8 blocos com os pedidos da lista de casos de teste."

### ChatGPT (platform.openai.com/plugins › Upload new or existing plugin)
Os campos da ficha estão em `chatgpt/plugin.json` (nome, descrições, categoria, links, países = Brasil, notas da versão, 5 casos positivos e 3 negativos).
O link do vídeo entra em `review.demo_recording_url` antes de zipar. A autenticação (OAuth com DCR) e as credenciais da conta de teste vão no painel, em Review details.

## Os 8 blocos e as anotações
| Bloco | Faz | readOnly | destructive | openWorld |
|---|---|---|---|---|
| ver_casas | lista o nome das casas | sim | não | não |
| ver_dia | tarefas em aberto, compromissos e compras de um dia | sim | não | não |
| ver_contas | contas do mês, pagas ou não | sim | não | não |
| criar_tarefa | cria tarefa (só minha por padrão) | não | não | não |
| criar_compromisso | cria compromisso (só meu por padrão) | não | não | não |
| concluir_tarefa | marca tarefa como feita hoje | não | não | não |
| adicionar_compras | acrescenta itens à lista, sem repetir | não | não | não |
| anotar | guarda anotação só da pessoa | não | não | não |

## Depois da aprovação
Com a página do Homya em cada diretório, a área Homya 2 (Seu perfil › Homya 2) ganha os botões "Conectar ao ChatGPT" e "Conectar ao Claude", que abrem essas páginas (layout com prints e ok antes).
