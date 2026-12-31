# Entrar e escolher a casa (`auth`)

> Gerado por `npm run docs:gerar` a partir de [modulos.yaml](../catalogos/modulos.yaml), dos catálogos e do índice do código (main conferida: 35ebd24). Só o trecho "Notas" é escrito à mão.

Palavras que levam aqui: entrar, login, senha, esqueci a senha, apple, google, cadastro, criar conta, sessão, captcha, escolher casa. Consulta rápida: `npm run context -- auth`.

## Notas (escritas à mão)

<!-- manual -->
_Sem notas escritas à mão ainda. O que vale a pena dizer aqui: o porquê das regras, o que costuma dar errado, o que a pessoa espera._
<!-- /manual -->

## Funcionalidades (1)

Catálogo: [perfil.yaml](../catalogos/funcionalidades/perfil.yaml). Estado = o que existe no código; validação = o que comprova.

| ID | Nome | Onde | Estado | Plano / plataforma |
|---|---|---|---|---|
| `auth` | Entrar (e-mail e senha, Google, Apple, captcha) | — | parcial (Recuperação implementada em candidato; e-mail, allowlist, PKCE e aparelhos reais pendente…) | todos |

### Regras

Estado das regras das 1 funcionalidades: 1 parcial (critérios em [cobertura-semantica.md](../../controle/cobertura-semantica.md)).

- A tela de entrar (Marcel 31/12/2026, DEC-M-266): no alto, a cena verde dos prints das lojas, nos dois temas, com "A casa combinada. Sem ninguém precisar cobrar." e até três perguntas do grupo da casa respondidas pelo Homya (quantas couberem); embaixo, a folha com Apple, Google, Usar e-mail e Tenho um convite. No computador, a cena fica à esquerda e a folha à direita. (`auth`; evidência: `src/components/entrada/CenaDaEntrada.tsx#CenaDaEntrada`)
- No site, "O que é o Homya", embaixo da folha, explica o app, quanto custa e o uso dos dados do login, com os links de privacidade, termos, exclusão da conta e Google Play; o noscript do index.html repete o texto, e o teste confere que são iguais. (`auth`; evidência: `src/components/entrada/SobreOHomya.tsx#SobreOHomya`)
- Erro de login vira frase da pessoa (sem internet, muitas tentativas) e sugere criar conta ou entrar conforme o erro. (`auth`; evidência: `src/dados/entrar.ts#entrarComSenha`)
- Com a confirmação de e-mail ligada, cadastro sem identidade quer dizer que o e-mail já existe e manda para Entrar. (`auth`; evidência: `src/dados/entrar.ts#entrarComSenha`)
- Sair é só deste aparelho (signOut local). (`auth`; evidência: `src/dados/sessao.tsx#SessaoProvider`)
- No site e no PWA (homya.app), o Google abre na mesma aba a partir do próprio homya.app e devolve o token no endereço (response_type=id_token, com state e nonce, DEC-M-264); o token vai ao Supabase por signInWithIdToken, e a tela do Google nunca cita o endereço do Supabase. O endereço de volta https://homya.app/ tem de estar nas URIs de redirecionamento do cliente web do Google. Fora do homya.app, segue o redirecionamento antigo. (`auth`; evidência: `src/dados/entrarWeb.ts#irAoGoogle`)
- No site, a Apple abre numa janelinha a partir do próprio homya.app e o token vai ao Supabase por signInWithIdToken, com nonce; sem o script da Apple, ou fora de homya.app, segue o redirecionamento antigo. Depende das Return URLs do Services ID da Apple. (`auth`; evidência: `src/dados/entrarWeb.ts#entrarComAppleNaWeb`)
- A sessão de recuperação abre formulário de nova senha em vez das áreas autenticadas; valida confirmação e identidade antes de atualizar. (`auth`; evidência: `src/dados/entrar.ts#salvarSenhaRecuperada`)
- No app instalado, o Google abre a janela do próprio Google a partir do build 2.0.1 (DEC-M-261), com os IDs da web e do iPhone no EAS e no Supabase e um cliente Android por chave de assinatura da Play; sem os IDs ou com a assinatura desconhecida, entra pelo navegador. Não verificado no aparelho. (`auth`; evidência: `src/dados/entrar.ts#entrarComGoogle`)

## Código (10 arquivos, 1308 linhas)

Leia só o trecho: as linhas de cada símbolo estão no índice (`npm run context -- <arquivo>`).

| Arquivo | Linhas | Resumo | Símbolos exportados |
|---|---|---|---|
| `src/app/entrar.tsx` | 482 | Entrar com o cadastro de hoje (o mesmo do homya.app): | Entrar |
| `src/dados/sessao.tsx` | 255 | Sessão: | SessaoProvider, useSessao |
| `src/dados/entrar.ts` | 188 | Entrar, criar cadastro, esqueci a senha, Apple e Google, com as mensagens de erro em uma frase que diz o que … | JA_ENTROU, traduzirErro, entrarComSenha, linkDeRecuperacao, esqueciSenha, erroDaNovaSenha, salvarSenhaRecuperada, erroDeConfiguracaoDoGoogle, appleNoAparelho, … |
| `src/dados/entrarWeb.ts` | 148 | Entrar com Google e Apple no site (homya.app) sem passar pela página do Supabase (Gus 12/12/2026: | GOOGLE_ID_WEB, APPLE_ID_WEB, loginDiretoNaWeb, carregarScript, novoNonce, enderecoDoGoogle, irAoGoogle, entrarComVoltaDoGoogle, prepararAppleNaWeb, entrarComAp… |
| `src/components/RecuperarSenha.tsx` | 59 | Fluxo funcional de recuperação; o portão não monta as áreas autenticadas. | RecuperarSenha |
| `src/dados/voltaDoGoogle.ts` | 45 | A volta do login com Google no site e no PWA. | CHAVE_IDA, lerVolta, pegarVoltaDoGoogle |
| `src/components/Captcha.web.tsx` | 42 | Captcha na versão web: | chaveCaptcha, Captcha |
| `src/components/Captcha.tsx` | 37 | Captcha das telas de entrar (Cloudflare Turnstile, o mesmo do PWA). | chaveCaptcha, Captcha |
| `src/app/casas.tsx` | 35 | Com mais de uma casa e nenhuma escolhida neste aparelho, a pessoa escolhe. | Casas |
| `src/components/captcha-comum.ts` | 17 | O que as duas versões do captcha dividem. | CHAVE_CAPTCHA_PADRAO, fraseDoCaptcha |

## Banco (o que o código deste módulo lê e grava)

Tabelas: `members` (altera).

Funções do banco: `my_households`.

Regras de linha (RLS), gatilhos e agendamentos: [banco.md](../banco.md).

## Testes

`__tests__/captcha.test.ts`, `__tests__/entrar.test.ts`, `__tests__/google-no-site.test.ts`, `__tests__/sessao-sem-rede.test.tsx`. Rodar: `npx jest __tests__/captcha.test.ts __tests__/entrar.test.ts __tests__/google-no-site.test.ts __tests__/sessao-sem-rede.test.tsx`.

## Problemas conhecidos (6, das auditorias de 24/11)

Estado na main conferido em 35ebd24. Validação = resultado do Codex (FINDING-RESULTS). Nada aqui foi corrigido por esta documentação.

| ID | Prioridade | Estado | Validação | Resumo |
|---|---|---|---|---|
| `F-002` | P0 | corrigido | Confirmado em parte · P0 gate | "Esqueci a senha" não leva a lugar nenhum: não há tela de nova senha |
| `IA-002` | P0 | corrigido | Confirmado em parte · P0 gate | IA-002 — P0 — Confirmada lacuna estática; F-002 — src/dados/entrar.ts: resetPasswordForEmail aponta à raiz; src/dados/sessao.tsx não distingue PASSWORD_RECOVER… |
| `IA-005` | P0 | aberto | Bloqueado | IA-005 — P0 se ausência confirmada — Novo: risco de revogação Sign in with Apple — src/dados/entrar.ts usa identityToken; src/dados/conta.ts invoca account; im… |
| `PRB-003` | P0 | corrigido |  | Abrir o app sem internet depois de uma hora caía em Entrar, em vez de abrir com a cópia do aparelho |
| `PRB-005` | P1 | corrigido |  | No Android, o Google com a assinatura fora do Google Cloud (código 10) travava a entrada |
| `F-015` | P2 | parcial | Relacionado, pendente | Sair é um toque só, sem avisar do que ainda não subiu, e deixa a cópia no aparelho |

## Oportunidades de evolução (13)

Estados: em análise 12, planejada 1. Nada aqui está aprovado só por estar listado. Arquivo: [auth.yaml](../../evolution/oportunidades/auth.yaml).

- `EVO-05BUXDESIG-009` [em análise] - https://developer.apple.com/design/human-interface-guidelines/accessibility
- `EVO-05BUXDESIG-010` [em análise] - https://developer.apple.com/design/tips/
- `EVO-05BUXDESIG-011` [em análise] - https://developer.apple.com/design/human-interface-guidelines/typography
- `EVO-05BUXDESIG-013` [em análise] - https://developer.apple.com/design/human-interface-guidelines/tab-bars
- `EVO-05BUXDESIG-014` [em análise] - https://developer.apple.com/design/human-interface-guidelines/gestures/
- `EVO-CCOVERAGE-005` [em análise] Entrar com Google e Apple, captcha, e-mail de recuperação
- `EVO-CPRELAUNCH-003` [em análise] 1. Instalar, entrar com Apple, com Google e com e-mail; pedir nova senha e definir.
- `EVO-CUSERJOURNE-001` [em análise] J1
- `EVO-F-002` [em análise; P0] Resolver F-002: "Esqueci a senha" não leva a lugar nenhum: não há tela de nova senha
- `EVO-F-015` [em análise; P2] Resolver F-015: Sair é um toque só, sem avisar do que ainda não subiu, e deixa a cópia no aparelho
- `EVO-IA-002` [em análise; P0] Resolver IA-002: src/dados/entrar.ts: resetPasswordForEmail aponta à raiz; src/dados/sessao.tsx não distingue PASSWORD_RECOVERY;…
- `EVO-IA-005` [em análise; P0] Resolver IA-005: src/dados/entrar.ts usa identityToken; src/dados/conta.ts invoca account; implementação localizada em…
- … +1 (veja o arquivo)

## Decisões do proprietário (3)

Decisão tem dono e data e pode ser revista com evidência (pelo proprietário).

- `DEC-M-261` Marcel, 31/12/2026: O app instalado entra com Google pela janela do próprio Google, no Android e no iPhone, em vez do navegador que mostrava o endereço do Supabase. Sai na versão 2.0.1: o Android passa pelo teste fechado antes da loja, e o iPhone vai à revisã… (thread "Mostrar Homya no login com Google" (projeto Homya): "o conectar com sso mostrando um punhado de letras e supabase no final nao é ruim?" (17:19Z), "Cadastrar no Google Cloud" (17:22Z) e "Sim, Android e iPhone" (17:29Z), nos cartões de decisão)
- `DEC-M-264` Marcel, 31/12/2026: A tela do Google tem de dizer Homya, e nunca o endereço do Supabase, no site, no PWA e nos apps. No site, o botão do Google é o nosso e vai direto à página do Google pelo homya.app, sem o script nem o botão oficial dele (quem tocava antes … (projeto Homya, 31/12/2026: "No pwa continua mostrando o endereço do supabase" (22:07Z), "se é assim no site é assim na build, favor arrumar" (22:08Z) e "a questao nao é abrir a janela do proprio google, é o endereço que aparece, djsfhuiewsf.supabase invés de Homya" (22:08Z))
- `DEC-M-266` Marcel, 31/12/2026: A tela de login ganha o desenho dos prints das lojas: a cena verde nos dois temas (CENA_SEDA, FundoCena), o título "A casa combinada. Sem ninguém precisar cobrar." e as perguntas do grupo da casa com o Homya respondendo; os botões de entra… (thread "Melhorar a tela de login" (projeto Homya): "a tela inicial tambem precisa melhorar" (22:06Z) e "pode" (22:27Z), depois dos prints em project-files/homya-tela-de-login)
