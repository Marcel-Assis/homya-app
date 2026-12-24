# Combinados entre o Homya e o Nivo

> Versão 8, 24/12/2026, escrita do lado do Homya: o Nivo não terá domínio próprio; o PWA é só o teste e o Nivo sai como app (P7). A versão 7 trouxe o client_id do Nivo (seção 4b). A versão 6 mudou a P8 (o Nivo tem "Abrir o Homya" para quem usa os dois); a 5 deixou o "Entrar com o Homya" pronto do lado do Homya.
> As duas IAs (a do Homya e a do Nivo) trabalham em contas diferentes do Claude e não se falam. Este documento é o que as duas leem. Quem passa as perguntas de um lado para o outro é o Gus.

## 1. A regra que vale para tudo

No Homya tudo é compartilhado. No Nivo tudo é individual. (Gus, 22/12/2026, DEC-M-228 no Homya)

- O Homya é da casa: tarefas, compras, contas, gastos, cardápio, pets, mural, Liga. Tudo que está nele é visto por todos que moram junto.
- O Nivo é da pessoa: hábitos, planos, rotina, anotações, listas e dinheiro pessoal. Ninguém mais vê.
- Quando uma coisa serve aos dois, um app é o dono e o outro só recebe por integração combinada aqui, nunca por cópia solta.

## 2. Os dois apps lado a lado

| | Homya | Nivo |
|---|---|---|
| Para quem | Quem mora junto (ou sozinho) e quer a casa em dia | Quem quer chegar num objetivo pessoal |
| Endereço | https://homya.app (web) e apps nas lojas | Provisório: https://nivo.marcel-hrzn.workers.dev (começa como PWA) |
| Banco | Supabase homya-app (btxhdniugpyfmhtspiqj) | Supabase **nivo** (nlmmfactdktyawjhvlqg). Corrigido na v4: o app-pessoal (lryajyomsmvvkyroqvhv) foi um projeto provisório, está pausado e não é usado |
| Login | Conta do Homya | Conta própria do Nivo, com o mesmo e-mail do Homya (ver seção 4) |
| Assinatura | Plus por casa | Plano por pessoa |
| IA | Mya (arruma a casa por frase) | Assistente próprio, o Nivo (a Mya fica só no Homya) |

O Nivo não lê nem grava no banco do Homya, e o Homya não lê nem grava no do Nivo. Nenhuma chave de um banco vai para o outro app.

## 3. Como o Homya abre o Nivo

- Na aba Você do Homya há a linha "Abrir o Nivo" ("o app para o que é só seu"). Quem ainda tem coisas só suas vê também o bloco "Seu lado pessoal", com a mesma saída.
- O Homya abre o Nivo por cima, numa janela do navegador (no celular, o navegador do sistema; na web, outra aba). Nunca numa moldura (iframe): o Safari não guarda o login dentro de moldura.
- O endereço padrão está no código do Homya (`NIVO_URL` em `src/dados/regras/soCasa.ts`). Para trocar sem build novo, o admin muda `app_config.flags.nivo_url` no banco do Homya. Só vale endereço que começa com https://.
- Hoje o Homya abre o endereço puro, sem nada no fim (sem usuário, sem token, sem parâmetro).

O que o Nivo garante: o endereço abre direto o Hoje do Nivo e funciona na primeira visita, no Safari do iPhone e no Chrome do Android, mesmo sem conta (os dados ficam no aparelho até a pessoa entrar). Se o endereço mudar (domínio próprio), o lado do Nivo avisa aqui.

Situação: está no PR #529 do Homya.

## 4. O que sai do Homya e vai para o Nivo

Nada é apagado no banco do Homya. O app só deixa de mostrar o que é pessoal. A pessoa leva o que é dela para o Nivo.

Números de 22/12/2026, contados no banco do Homya (só quantidades):

| O que é | Onde mora no Homya (tabela) | Campos que importam | Quanto existe |
|---|---|---|---|
| Hábitos | `goals` com kind diferente de save e debt | title, emoji, kind, target, start_value, unit, period, due, status, cfg, sleep, created_at | ~28 de 13 pessoas |
| Registros dos hábitos | `goal_entries` | goal_id, user_id, on_day, amount, note, info | 282 de 10 pessoas |
| Tarefas "Só eu" | `tasks` com private = true | title, due_date, due_time, recurrence_days, repeat_until, subtasks, status, completed_at | 185 de 6 pessoas |
| Tarefas "Só eu" feitas | `completions` com private = true | title, completed_at, on_time, minutes | 153 de 5 pessoas |
| Anotações "Só eu" | `notes` com private = true | body, folder, pinned, archived, items, remind_at, due_on | 4 de 4 pessoas |
| Listas "Só eu" | `shop_others` com private = true | list, title, price, link, done, repeat_days | 3 de 1 pessoa |
| Compromissos "Só eu" | `events` com private = true | title, kind, on_day, at_time, end_day, end_time, place, alert, yearly | 11 de 1 pessoa |
| Contas pessoais | `bills` com private = true | title, amount, due_day, recurring, variable, installments, category, month | 25 de 5 pessoas |
| Gastos pessoais | `expenses` com private = true | title, amount, category, day | 5 de 2 pessoas |
| Objetivos de guardar pessoais | `goals` kind = 'save' e private = true | title, target, due (+ depósitos em goal_entries) | 2 de 2 pessoas |
| Dívidas | `goals` kind = 'debt' e money_coach | | nenhuma |
| Bolsos | `pockets` | name, income, currency, plan | 2 de 1 pessoa |
| Nota da semana | `week_checks` | week, rating, tags | 14 de 4 pessoas |
| Resumo da semana da Mya | `semanas_ia` | semana, texto | 1 |
| Hábito em dupla | `habit_duos` | | 1 (ver P6) |
| Carro | `cars`, `fuel_logs`, `car_items` | | nenhum |
| Planos Pessoais (v183 a v188) | `personal_plans` e mais 10 tabelas `personal_plan_*` | contrato homya.personal-plan v1 | nenhum |

Toda tabela acima tem `household_id`. Esse campo não vai para o Nivo: no Nivo nada pertence a uma casa.

### Como a pessoa leva: entrando no Nivo com o mesmo e-mail do Homya (Gus, 22/12/2026)

1. A pessoa entra no Nivo e o Nivo confirma o e-mail dela.
2. O Nivo mostra: "Você tem coisas guardadas no Homya. Trazer agora?" com o que existe.
3. Ao tocar em Trazer, o Nivo abre o login do Homya por cima ("Entrar com o Homya"). A pessoa entra com o mesmo e-mail e toca em Permitir.
4. O Homya entrega ao Nivo só o que é dela e é pessoal (a tabela acima), uma vez. O Nivo grava no banco dele.
5. O Homya marca que aquela pessoa já levou e mostra na aba Você "Levado para o Nivo em DD/MM".

O passo 3 é obrigatório: o cadastro com e-mail e senha do Homya não confirma o e-mail, então só o login do Homya prova que a conta é da pessoa.

Por trás (a fazer):
- **Homya:** permissão nova só de leitura e só do lado pessoal (`nivo:levar`) no OAuth do Supabase usado pela função homya-mcp, e uma saída que devolve o pacote da pessoa em JSON, com id de cada coisa, sem nada da casa e sem household_id.
- **Nivo:** registrar o Nivo como app cliente no Homya, receber o pacote no servidor do Nivo e gravar. Importar de novo não duplica: o Nivo guarda o id de origem do Homya.
- O e-mail da conta do Homya tem de ser igual ao e-mail confirmado no Nivo; se for diferente, o Nivo avisa e não traz.
- Nenhuma chave secreta do Homya vai para o Nivo, e o pacote não passa pelo endereço (URL).

### 4b. Entrar com o Homya: como funciona (lado do Homya pronto, v5; client_id na v7)
O Supabase ainda não aceita permissões próprias no OAuth (só openid, email, profile e phone), então não existe a permissão `nivo:levar`. No lugar dela, a trava é o **client_id do Nivo**, que o Auth assina dentro do token:
- O token emitido para o Nivo só abre uma porta: `POST https://btxhdniugpyfmhtspiqj.supabase.co/functions/v1/homya-mcp/nivo/levar`. Ele não abre o conector, o chat nem nada mais da função.
- Essa porta só abre para o token do Nivo. Token de outro app, de outra IA ou do próprio Homya recebe 403.
- O Homya reconhece o Nivo pelo client_id gravado no banco do Homya (`app_config.flags.nivo_client_id`), nunca pelo nome do app. Sem esse número no banco, a porta fica fechada.

**client_id do Nivo: `2c48ec98-8186-429f-8f47-18ee078e93c9`** (cliente Public, sem segredo, PKCE, redirect `https://nivo.marcel-hrzn.workers.dev/homya/volta`; criado pelo Gus no painel do Homya em 24/12/2026). Não é segredo: pode ir no código do Nivo.

O fluxo, do lado do Nivo:
1. O PWA gera o code_verifier e abre `https://btxhdniugpyfmhtspiqj.supabase.co/auth/v1/oauth/authorize?response_type=code&client_id=<client_id>&redirect_uri=https://nivo.marcel-hrzn.workers.dev/homya/volta&code_challenge=<S256>&code_challenge_method=S256&scope=email&state=<aleatório>`.
2. A pessoa entra no Homya (se ainda não estiver) e vê a tela "Entrar com o Homya" (o que vai e o que fica só no Homya). Ao tocar em Permitir, volta para `/homya/volta?code=...&state=...`.
3. O PWA manda `code` e `code_verifier` para a função `homya-levar` do Nivo. Ela troca em `POST .../auth/v1/oauth/token` (grant_type=authorization_code, client_id, code, redirect_uri, code_verifier) e chama `POST .../homya-mcp/nivo/levar` com `Authorization: Bearer <access_token>` e corpo vazio.
4. A função confere que o e-mail do token do Homya é o mesmo e-mail confirmado no Nivo; se não for, não grava e avisa.
5. O token não é guardado. Não pedir refresh, não reutilizar.

A resposta (JSON, versão 1 do formato):
```
{ "formato": "homya.levar-para-nivo", "versao": 1, "gerado_em": "2026-12-24T21:00:00.000Z",
  "itens": { "habitos": [...], "guardar": [...], "registros": [...], "tarefas": [...], "tarefas_feitas": [...],
             "anotacoes": [...], "listas": [...], "compromissos": [...], "contas": [...], "gastos": [...],
             "bolsos": [...], "notas_da_semana": [...], "resumos_da_semana": [...] },
  "contagem": { "habitos": 3, ... } }
```
- Cada coisa vem com o `id` do Homya (menos `notas_da_semana`, que é única por `week`, e `resumos_da_semana`, única por `semana`). Use esse id como id de origem: levar de novo traz tudo outra vez, e o Nivo atualiza em vez de duplicar.
- `registros` traz `goal_id`, que aponta para um item de `habitos` ou de `guardar`.
- Os campos de cada parte são os da tabela da seção 4 (mais `created_at` e `updated_at`). Nunca vem `household_id`, `created_by`, `user_id` nem nada de outra pessoa ou da casa. As linhas de todas as casas da pessoa vêm juntas, sem dizer de qual casa.
- Hábito em dupla (P6), carro e Planos Pessoais não vêm nesta versão (não existem dados, ou o desenho é futuro).
- Erros: 401 (token vencido), 403 (não é o token do Nivo, ou o client_id ainda não foi gravado no Homya), 503 (tente de novo).
- Depois de levar, o Homya grava a data no cadastro da pessoa e a aba Você mostra "Levado para o Nivo em DD/MM". Nada é apagado.

Atenção (vale dizer à pessoa sem prometer mais do que existe): o token do OAuth do Supabase, por enquanto, vale para a conta inteira do Homya. O que limita é o código: o Homya só entrega o pacote para ele, e a função `homya-levar` do Nivo só chama essa porta e descarta o token. Quando o Supabase aceitar permissões próprias, o Homya troca a trava do client_id por uma permissão só de leitura.

### O arquivo "Baixar o que é meu" (cópia da LGPD, não é o caminho para o Nivo)

Continua existindo no Homya (`homya-meus-dados-AAAA-MM-DD.json`), mas não serve para o Nivo: mistura o que é da casa com o que é "Só eu", não tem id (importar duas vezes duplicaria), traz dados da casa e não tem anotações, listas, compromissos, objetivos, bolsos nem nota da semana.

## 5. O que nunca vai para o Nivo

- Nada de outra pessoa: tarefas, contas, gastos, hábitos ou nomes de quem mora junto.
- Nada da casa: lista de compras, compras feitas, preços, cardápio, receitas, pets, mural, Liga, pontos, acerto entre moradores.
- E-mail, senha, sessão ou chave de qualquer tipo passando de um app para o outro por endereço (URL).
- Nada vai automático: só depois que a pessoa entra no Homya e toca em Permitir.

E o contrário: nada do Nivo volta para o Homya sem um combinado novo escrito aqui. A única volta prevista é o hábito compartilhado ligado pela pessoa (P6), ainda sem desenho.

## 6. O que o Nivo pode reaproveitar do Homya

O repositório do Homya é público (https://github.com/Marcel-Assis/homya-app): Planos Pessoais (migrações v183 a v188, `src/dados/planosPessoais.ts`), fila de gravações offline (`src/dados/fila.ts`), leitura por partes (`src/dados/partes.ts`), regras de hábitos, datas e repetição (`src/dados/regras/habitos/`). A identidade do Nivo é própria (papel, tinta e lima), não a Homya Seda. É cópia, não dependência: o Nivo não importa código do repositório do Homya.

## 7. O que o lado do Homya se compromete a fazer

- Manter o "Abrir o Nivo" apontando para o endereço que o Nivo passar.
- Criar o "Entrar com o Homya" para o Nivo: a trava pelo client_id do Nivo (no lugar da permissão `nivo:levar`, que o Supabase ainda não aceita), a saída com o pacote pessoal (com id, sem nada da casa) e a marca "Levado para o Nivo". FEITO do lado do Homya na v5 (seção 4b); o Nivo já está registrado no painel (client_id na seção 4b, v7). O pacote leva tudo da tabela da seção 4 (P3), com os mesmos nomes de tipo de hábito (P4). Levar de novo traz só o que mudou e não duplica.
- Não apagar do banco do Homya nada do que é pessoal, nem depois de a pessoa levar (P5).
- Avisar aqui antes de mudar qualquer tabela ou campo da seção 4.

## 7b. O que o lado do Nivo se compromete a fazer (v4)

- Abrir direto, sem conta, no endereço da seção 2; avisar aqui antes de trocar de endereço.
- Guardar o id de origem do Homya em tudo que importar, para não duplicar.
- Gravar o tipo de hábito com os nomes do Homya (P4) e manter `cfg` e `sleep` como vierem.
- Nunca guardar nada da seção 5, mesmo que venha no pacote por engano: o servidor do Nivo descarta.
- Mostrar "Abrir o Homya" na tela Você só para quem já trouxe as coisas do Homya (P8, v6).

## 8. Perguntas para o lado do Nivo

- **P1. Login.** RESPONDIDA (Gus, 22/12/2026): mesmo e-mail do Homya, contas separadas.
- **P1b. Entrar no Nivo.** RESPONDIDA em parte (lado do Nivo, 22/12/2026): hoje o Nivo tem só e-mail com senha, e a conta só vale depois do link de confirmação (está ligado no Supabase do Nivo). Google e Apple ainda não existem: dependem de criar as credenciais nas contas do Google e da Apple, que é decisão do Marcel ou do Gus. Até lá, o passo 1 da seção 4 usa o e-mail confirmado pelo link.
- **P2. Como a pessoa leva.** RESPONDIDA (Gus, 22/12/2026): pelo login com o mesmo e-mail. Lado do Nivo (22/12/2026):
  - Endereço de volta (redirect_uri), provisório até o domínio: `https://nivo.marcel-hrzn.workers.dev/homya/volta`. A tela ainda não existe; ela nasce junto com o "Trazer do Homya".
  - Servidor: uma função do Supabase do Nivo (projeto nivo, nlmmfactdktyawjhvlqg), chamada `homya-levar`. É ela que troca o código pelo token do Homya, busca o pacote e grava. O token do Homya fica só nessa função e não é guardado.
  - O Nivo é um app público (PWA, sem segredo no navegador): pede o fluxo com PKCE.
- **P3. O que o Nivo aceita primeiro.** RESPONDIDA (Gus e Marcel, 22/12/2026): tudo da tabela da seção 4.
- **P4. Tipos de hábito.** RESPONDIDA (Gus e Marcel, 22/12/2026): os mesmos nomes do Homya (water, sleep, read, gym, run, study, steps, quit, cycle, habit, rotina; mood saiu). `cfg` e `sleep` vão como estão.
- **P5. Quando apagar.** RESPONDIDA (Gus e Marcel, 22/12/2026): o Homya guarda, sem prazo.
- **P6. Hábito em dupla.** RESPONDIDA (Gus e Marcel, 22/12/2026): o compartilhamento de hábito será feito no Nivo, mais tarde. No Homya, só ligado e sincronizado com o Nivo, quando a pessoa escolher. Desenho num combinado novo.
- **P7. Endereço definitivo.** RESPONDIDA (Gus, 24/12/2026): **sem domínio próprio**. O PWA em https://nivo.marcel-hrzn.workers.dev fica só como teste, e o Nivo será publicado como app (build). Consequências:
  - O "Abrir o Nivo" do Homya continua apontando para o PWA enquanto ele existir; quando o app sair, o Homya troca o endereço em `app_config.flags.nivo_url` (sem build novo), por exemplo para a página da loja ou para um link do próprio app.
  - "Entrar com o Homya" no app instalado precisa de um segundo endereço de volta: `nivo://homya/volta` (o esquema `nivo` do app). Quando o lado do Nivo confirmar o esquema, o Gus acrescenta esse endereço no cliente Nivo do painel do Homya (Authentication › OAuth Apps › Nivo › Add redirect URI). O client_id não muda, e o resto do fluxo (PKCE, troca na função `homya-levar`) é igual.
- **P8. Voltar ao Homya.** RESPONDIDA DE NOVO (Gus, 24/12/2026, troca a resposta de 22/12): **sim, só para quem também usa o Homya**, ou seja, quem já trouxe as coisas pelo "Trazer do Homya". Na tela Você do Nivo, uma linha "Abrir o Homya" abre https://homya.app por cima (nunca em moldura), do mesmo jeito que o Homya abre o Nivo. Quem nunca usou o Homya não vê a linha; um convite para conhecer o Homya fica para depois.
- **P9. Assinatura.** RESPONDIDA (Gus e Marcel, 22/12/2026): as duas assinaturas não se conhecem por enquanto.

## 9. Como manter este documento

- Existe nos dois repositórios: `docs/integracao-homya.md` no Nivo (o principal) e uma cópia do lado do Homya.
- Quem muda algo do combinado atualiza este documento, sobe a versão no alto e escreve uma linha no histórico.
- Depois, o Gus avisa o outro lado com uma frase, por exemplo: "leia a seção 4 do integracao-homya de novo".
- Resposta a uma pergunta da seção 8 vai embaixo da própria pergunta, com quem decidiu e quando.
- Decisão só vale com o ok do Gus ou do Marcel, dito por quem, quando e onde.

## Histórico

| Versão | Data | Lado | O que mudou |
|---|---|---|---|
| 1 | 22/12/2026 | Homya | Primeira versão: regra, endereço, o que vai para o Nivo, formato de hoje, perguntas P1 a P9 |
| 2 | 22/12/2026 | Homya | Gus: levar pelo login com o mesmo e-mail; P1 e P2 respondidas, nova P1b |
| 3 | 22/12/2026 | Homya | Gus respondeu P3 a P9 |
| 4 | 22/12/2026 | Nivo | Banco do Nivo corrigido (nivo, não app-pessoal); P1b em parte (e-mail com confirmação; Google e Apple a decidir); P2 com o endereço de volta e a função `homya-levar`; seção 7b com os compromissos do Nivo; Marcel confirmou P3 a P9 |
| 5 | 24/12/2026 | Homya | Entrar com o Homya pronto do lado do Homya: seção 4b (trava pelo client_id, endereço, fluxo, formato do pacote, erros); falta registrar o Nivo como cliente no painel do Supabase do Homya |
| 6 | 24/12/2026 | Homya | Gus mudou a P8: o Nivo tem "Abrir o Homya" na tela Você, só para quem trouxe as coisas do Homya (e 7b ganhou essa linha) |
| 7 | 24/12/2026 | Homya | O Gus criou o Nivo como cliente Public no painel do Homya: client_id na seção 4b |
| 8 | 24/12/2026 | Homya | P7 respondida: sem domínio; o PWA é teste e o Nivo sai como app. O app instalado precisa do endereço de volta `nivo://homya/volta` no cliente do painel |
