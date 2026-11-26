# Revisão semântica 01 — identidade, privacidade, sincronização, finanças e direitos

Base de leitura: `0d76b77c9fb2e7972b2d7523e40d17a3f7565aff`, 26/11/2026. Revisão manual das asserções, não apenas dos títulos. Identificadores locais abaixo são ordinais da revisão, não IDs de produto. Os hashes identificam a versão lida; se o blob mudar, reavaliar a descrição. Os testes continuam no código, fonte canônica executável. Para investigar uma suíte: `npx jest --ci --runTestsByPath <arquivo>`. Para concluir a mudança: `npm run verificar` e os gates aplicáveis; a execução isolada nunca substitui os gates críticos.

## 1. entrar.test.ts — autenticação por senha e recuperação (9 casos)

[Fonte](../../../__tests__/entrar.test.ts) · blob `2f935813fb16caa391116860a9dec56b6ed8027b` · mock de Supabase Auth.

Quando usar: alterações em entrar/criar conta, interpretação de respostas de cadastro/login, confirmação por e-mail, mensagens de erro, parsing de link de recuperação e atualização de senha.

| Caso | O que a asserção protege |
|---|---|
| 1 | Invalid login credentials oferece criar cadastro e mensagem correspondente. Não prova inexistência da conta. |
| 2 | User already registered ou usuário com identities vazias e session nula oferece entrar. |
| 3 | Cadastro com identidade e sem sessão retorna confirmar: true. |
| 4 | Failed to fetch não oferece desvio e traduz erro como falta de internet. |
| 5 | Reconhece marcador e código em homya.app; reconhece erro no esquema homya; rejeita domínio externo e código OAuth sem marcador. |
| 6 | Rejeita senha curta e confirmação divergente; aceita senha de seis caracteres com confirmação igual. |
| 7 | Sessão de outro usuário bloqueia alteração e não chama updateUser. |
| 8 | Sessão esperada chama updateUser com a nova senha; retorno com outro usuário não é sucesso. |
| 9 | Erro devolvido e exceção de rede em updateUser não anunciam sucesso. |

Limites: título 4 menciona senha errada, mas fixture é falha de rede; não testa senha errada distinta de e-mail inexistente, entrega de e-mail, sessão real, enumeração de contas, OAuth, entrega e expiração real de link de recuperação, evento PKCE real, CAPTCHA ou RLS. Os casos 5–9 usam mocks e não certificam o fluxo no aparelho. Mudança de auth exige regressão e validação ponta a ponta em ambiente autorizado.

## 2. captcha.test.ts — apresentação do CAPTCHA (2 casos)

[Fonte](../../../__tests__/captcha.test.ts) · blob `e3ac3beb494a60eb03d5c8a37e3e80e8c2bbd0e6`.

Quando usar: fallback da chave pública, traduções de erro e componente comum do CAPTCHA.

| Caso | O que protege |
|---|---|
| 1 | Chave padrão tem prefixo 0x4AAAAAA. |
| 2 | Sem erro retorna vazio; 110200 informa endereço inválido, script orienta verificar conexão e 300030 orienta tentar novamente. |

Limites: prefixo não comprova chave correta, domínio autorizado, token aceito ou proteção contra abuso. Testar challenge real e validação de servidor separadamente, sem produção.

## 3. r1-privacidade.test.ts — isolamento local e criação privada (7 casos)

[Fonte](../../../__tests__/r1-privacidade.test.ts) · blob `8628083b2574b13e29f140c904e34358f43dafac` · guardado simulado.

Quando usar: cópia local, logout, mudança de conta/casa, defaults de privacidade de hábitos/dieta e transformação de nota em tarefa. Relacionado a IA-077, IA-020, IA-050 e IA-061.

| Caso | O que protege |
|---|---|
| 1 | Chaves de dados e revisões distinguem dois usuários da mesma casa; chave nova não pertence à lista legada. |
| 2 | Lista de remoção no logout inclui cópias do usuário e chaves sem dono, preservando as do outro usuário e preferências. |
| 3 | Dieta criada ou editada tem private true. |
| 4 | Humor, ciclo, parar de e jejum forçam private true mesmo com priv false; lista SO_EU_SEMPRE contém diet. |
| 5 | Número/peso e sono têm default privado, água não; peso permite escolha pública. |
| 6 | Tarefa derivada de nota privada mantém private true. |
| 7 | Tarefa derivada de nota compartilhada mantém private false. |

Limites: funções puras/lista de chaves não demonstram exclusão física, troca de sessão concorrente, segurança de caches, autorização do servidor ou isolamento de analytics. Executar também `supabase/tests/30_r1_isolamento.test.sql` pelo ambiente pgTAP descartável quando o contrato do banco estiver envolvido. Não declarar IA-077 ou demais achados definitivamente resolvidos só com esta suíte.

## 4. fila.test.ts — regras de coalescência, desfechos e mensagens (27 casos expandidos)

[Fonte](../../../__tests__/fila.test.ts) · blob `8cf622c0ed1402ce76555ff06ea05235c116c5cb`.

Quando usar: fila-regras, alterações na gravação otimista, políticas de agrupamento, tratamento HTTP e apresentação de recusas.

| Caso | O que protege |
|---|---|
| 1 | Patches da mesma linha combinam campos e prevalece último display_name. |
| 2 | Insert seguido de delete antes do envio cancela ambos. |
| 3 | Patch posterior a insert integra os campos ao insert. |
| 4 | RPC interposta impede agrupamento através da barreira: três operações. |
| 5 | Linhas diferentes ficam separadas e fila de entrada não é mutada nesse cenário. |
| 6 | 200 sem erro => ok. |
| 7 | 0 com erro => sem-rede. |
| 8 | 503 com erro => sem-rede. |
| 9 | 429 com erro => sem-rede. |
| 10 | 401 com erro => sem-login. |
| 11 | 403 com erro => recusada. |
| 12 | 400 com erro => recusada. |
| 13 | Mensagem de regra em português recebe prefixo de não salvo e pontuação. |
| 14 | Erro técnico RLS ou vazio recebe mensagem genérica de recusa/restauração. |

| 15 | Patch em voo permanece o mesmo objeto; os seguintes podem compactar entre si sem sobrescrever o primeiro. |
| 16 | Delete durante insert em voo permanece segunda operação. |
| 17 | Mesma tabela/filtro em casas distintas não compacta. |
| 18 | V01: dois patches enviados em ordem mesmo com ACK atrasado; fila persistida removida ao terminar. |
| 19 | V02: ACK de A remove somente A, B continua persistida e envia com o token sintético de B. |
| 20 | Sessão divergente não envia e mantém pendência marcada sem login. |
| 21 | Leitura atrasada de A não substitui fila de B nem dispara envio. |
| 22 | 409/FK 23503: chama recusa, não confirma operação silenciosamente. |
| 23 | 409/unique 23505: mesmo comportamento, sem inferir idempotência. |
| 24 | Falha de escrita impede rede e sinaliza pendência; após recuperar, envia e limpa o indicador. |
| 25 | Leitura rejeitada não sobrescreve armazenamento nem envia. |
| 26 | Resposta perdida deixa primeira tentativa imutável; desfazer local não remove a operação já tentada; novo patch sai depois. |
| 27 | Escritas locais da mesma conta não ultrapassam a anterior; último snapshot contém ambos os registros. |

Limites: mocks de auth, rede e armazenamento; não provam token efetivamente transmitido pelo SDK, proteção contra callbacks antigos de UI, encerramento inesperado, aviso ao sair, idempotência de RPC, reconciliação de 409/ACK perdido, retenção de falhas em conta inativa ou isolamento entre dispositivos. Regressão e testes de integração autorizados necessários. O catálogo descreve asserções desta revisão, não aprovação do candidato.

## 5. excluir-ligado.test.ts — espera de retry (2 casos)

[Fonte](../../../__tests__/excluir-ligado.test.ts) · blob `4ef0383e8a7ef612df339219cc149f53b6b0dd8c`.

Quando usar: `esperaDaFila`, backoff, limitação de taxa e jitter. Apesar do nome do arquivo, NÃO testa exclusão de registros ligados.

| Caso | O que protege |
|---|---|
| 1 | Para jitter 0,5, falhas 1/2/3 resultam em 15/30/60 s e falha 20 limita a 300 s. |
| 2 | 429 na primeira falha resulta em 60 s; extremos de jitter em 503 resultam em 12/18 s. |

Limites: não testa temporizador real, recuperação do servidor, Retry-After, cancelamento, perda de operação nem exclusão. Registrar possível melhoria de nome e lacuna de descoberta; não renomear automaticamente.

## 6. revenuecat.test.ts — decisão de webhook de assinatura Plus (7 casos)

[Fonte](../../../__tests__/revenuecat.test.ts) · blob `b7c9441669a5861d4b1233479cf31a3372268264` · importa regras de supabase/functions/revenuecat.

Quando usar: webhook de pagamento, expiração, renovação, cancelamento, loja/ambiente, entitlement e autenticação do webhook. Executar diretamente pelo caminho: o índice de imports do app pode não detectar fonte fora de src.

| Caso | O que protege |
|---|---|
| 1 | Compra inicial Apple resulta em ação gravar para UID, prazo ISO e source apple. |
| 2 | Renovação Play resulta em gravar com source play. |
| 3 | Expiração retira plano; cancelamento não retira imediatamente. |
| 4 | Expiração/renovação antiga não altera plano mais novo; expiração no vencimento atual retira. |
| 5 | Plano admin não é retirado por expiração de loja; plano vitalício não é alterado por compra. |
| 6 | Anônimo, sandbox sem autorização, loja Stripe e entitlement alheio são ignorados; sandbox explicitamente habilitado pode gravar. |
| 7 | Authorization aceita segredo correto com ou sem Bearer; rejeita incorreto, ausente e segredo indefinido. |

Limites: decisão pura não testa HTTP real, escrita transacional, RLS, assinatura/rotação do segredo, concorrência, entrega de eventos, compra/restauração SDK, conciliação de user_plans ou políticas das lojas. Não usar produção. Mudança exige regressão e testes de backend descartável quando aplicável, incluindo ausência de efeito em evento duplicado.

## 7. assinaturas.test.ts — detecção de despesas recorrentes (2 casos)

[Fonte](../../../__tests__/assinaturas.test.ts) · blob `f08be3dd8ea1fc31829de63aafe95b3e5de288a6`.

Quando usar: sugestão de assinatura em Dinheiro, normalização de título, recorrência mensal, valores e exclusões. NÃO é suíte de contratação do Plus.

| Caso | O que protege |
|---|---|
| 1 | Três gastos mensais semelhantes (Spotify com variação de caixa e valor) geram sugestão com chave, título, valor mais recente, dia 12 e meses. |
| 2 | Exclui repetições no mesmo mês, variação alta, série antiga, gasto de outro titular, conta já cadastrada e sugestão dispensada. |

Limites: não prova periodicidade contratual, detecção universal, múltiplas moedas, criação de conta, pagamento ou precisão em dados reais.

## 8. plano.test.ts — recorrência financeira, ordenação e orçamento (10 casos)

[Fonte](../../../__tests__/plano.test.ts) · blob `2b87fb7c1cb06a126e3e6c7579831ddb7abe3559`.

Quando usar: contas recorrentes pagas, regra de vigência, ordenação acessível, categorização e divisão de orçamento. NÃO é a suíte de direitos comerciais Plus.

| Caso | O que protege |
|---|---|
| 1 | Mensal para anual inicia em junho de 2027 no cenário de pagamentos anteriores. |
| 2 | Anual para mensal começa no mês aberto, ou no seguinte se já pago. |
| 3 | Mensal para avulsa gera conta no mês aberto se não pago; se pago, nova é nula. |
| 4 | Mensal para seis parcelas inicia em novembro quando outubro já pago. |
| 5 | Sem ordem retorna referência original; ordem salva prioriza IDs conhecidos e acrescenta novos. |
| 6 | Atualização preserva item externo ainda válido, remove inválido e limita a 70 entradas. |
| 7 | Movimento para cima e limite inferior da lista retornam ordem correta. |
| 8 | Nove títulos conhecidos mapeiam categorias esperadas (Pet sem categoria). |
| 9 | Default 50/30/20; Mercado essencial, Cartão/Pet desejos, Guardar poupança. |
| 10 | Alterar parte preserva mk e limites, remove override igual ao padrão; limite zero remove entrada; divisão válida persiste; soma inválida usa default. |

Limites: testes puros; não verificam pagamento, persistência, duplicação de contas, mudança concorrente, ano bissexto em todas as transições, interface ou autorização. Testar também paridade plano-pwa e integrações financeiras; mudança de recorrência exige regressão.

## 9. plano-pwa.test.ts — paridade histórica de orçamento (24 casos expandidos)

[Fonte](../../../__tests__/plano-pwa.test.ts) · blob `3d140e24c6f1f46b8f0509becba6a55fde4f7a47`. Fixtures `__tests__/dados/plano-pwa-a.json` (cc830c50f25131b8a4a7100551a92e0d14264233) e `__tests__/dados/plano-pwa-b.json` (5b9e83a651a97c5830e2f851b2e7eb259c5e7457), cada uma com 3 visões e 4 meses.

Quando usar: qualquer mudança no cálculo de orçamento, classificação, renda/câmbio, limites, contas, despesas, veículo, compras ou aportes que alimentem o Plano. Fixtures históricas de demonstração, não consultar PWA antigo nem produção.

Cada célula abaixo é um caso distinto com as mesmas asserções: renda (tolerância de duas casas), indicador de estimativa, grupos com percentual/alvo/valor/categorias, livre/falta/guardar/verba, limites totais e por tipo.

| Casa / visão | Agosto 2026 | Setembro 2026 | Outubro 2026 | Novembro 2026 |
|---|---|---|---|---|
| A / Seu | 1 | 2 | 3 | 4 |
| A / Da casa | 5 | 6 | 7 | 8 |
| A / Tudo | 9 | 10 | 11 | 12 |
| B / Seu | 13 | 14 | 15 | 16 |
| B / Da casa | 17 | 18 | 19 | 20 |
| B / Tudo | 21 | 22 | 23 | 24 |

Limites: o índice estático registra 0 declarações nesse arquivo parametrizado, mas a leitura das duas fixtures confirma 24 combinações. Paridade com fixture não demonstra correção absoluta, autorização ou atualidade das regras. Não alterar fixture só para eliminar falha.

## 10. guardar.test.ts — metas financeiras e pagamentos vinculados (6 casos)

[Fonte](../../../__tests__/guardar.test.ts) · blob `c9ce3e11d999a13238378e215fa08c2a0de186b0`.

Quando usar: objetivo de guardar/quitar, aportes, pagamentos vinculados, visões, ritmo e conciliação de cópia de pagamentos.

| Caso | O que protege |
|---|---|
| 1 | Soma aportes positivos/negativos e pagamento quitado vinculado, exclui não pago e outra conta; total 550, falta 450, contribuição por titular e ordenação do histórico. |
| 2 | Dívida com dez parcelas e duas pagas mostra oito; aporte de 2000 ao alvo de 2000 mostra quitada. |
| 3 | Visões Seu/Casa/Tudo incluem objetivos elegíveis conforme privacidade e contribuição, excluindo hábito e privado de outra pessoa. |
| 4 | Ritmo distingue atenção, adiantado, atrasado e ausência de prazo. |
| 5 | Valor mensal informado prevalece; alvo 1200 em seis meses resulta em 200; sem valor nem prazo retorna nulo. |
| 6 | Pagamento recente substitui cópia antiga pelo mesmo ID e preserva registro distinto. |

Limites: não testa autorização real, duplicação entre aportes e pagamentos em todos os cenários, transação, sync, arredondamento ou RLS. Cruzar com Dinheiro, I22 e testes de backend se alterar integração.

## 11. voltar-e-versao.test.ts — navegação e recuperação de versão web (6 casos)

[Fonte](../../../__tests__/voltar-e-versao.test.ts) · blob `8779306712a8ae44c173c31a2319c357e1434e32`.

Quando usar: Expo Router, histórico de abas, telas de item parametrizadas, chave porItem, módulos web carregados dinamicamente e recarga após publicação.

| Caso | O que protege |
|---|---|
| 1 | TabRouter simulado retorna A → Eu → B → Eu → início sem getId; com getId demonstra saída das abas no segundo voltar. |
| 2 | Arquivo _layout das abas não contém getId=. |
| 3 | Busca recursiva de páginas TSX com parâmetro exige ocorrência porItem(. |
| 4 | chaveDoItem combina id/ex, distingue A e B e não usa parâmetro de quando não selecionado. |
| 5 | Três mensagens de falha de módulo dinâmico são reconhecidas; TypeError de propriedade undefined não. |
| 6 | Recarga permitida sem anterior, bloqueada após 30 s e permitida após 70 s. |

Limites: 2/3 são inspeção textual e podem ter falso positivo; router simulado não substitui navegação Android real, recuperação de deploy ou teste de navegador. Alteração em layout/shared router exige regressão; incluir testes web.

## 12. link.test.ts — extração de convite (2 casos)

[Fonte](../../../__tests__/link.test.ts) · blob `4efc0a7e1f49041bf79b7ecd67c2aa46b984304a`.

Quando usar: links de convite, parâmetros/deep links, normalização do código e validação de entrada.

| Caso | O que protege |
|---|---|
| 1 | Extrai convite de HTTPS, esquema homya e query com outro parâmetro/fragmento; converte minúsculas para maiúsculas. |
| 2 | Rejeita ausência, vazio, percent-encoding inválido, código com script e null. |

Limites: não prova allowlist de domínio, expiração, revogação, papel, aceitação, deep link instalado ou autorização de residência. Validar fluxo e banco descartável quando contrato de convite mudar.

## Resumo e lacunas

12 suítes descritas; 104 casos expandidos identificados (incluindo os 13 casos adicionados à fila, 5 de recuperação, 7 status em fila e 24 combinações de plano-pwa). Não confundir com contagem estática. Revisões dos novos casos em branches separadas; a regressão conjunta permanece pendente. A regressão de referência aprovou 116/116 suítes, 985 testes e 1 TODO; o documento descreve as asserções, não certifica ausência de defeitos.

Atenção especial: excluir-ligado.test.ts cobre backoff, assinaturas.test.ts detecta despesas recorrentes, plano.test.ts é orçamento, não entitlement, revenuecat.test.ts cobre fonte fora de src, plano-pwa.test.ts possui expansão dinâmica. Não deduzir seleção pelo nome do arquivo. Autenticação, fila, privacidade e direitos exigem regressão conservadora, mais banco/integração quando aplicável. Estes achados não autorizam reclassificar risco ou renomear suítes nesta etapa.
