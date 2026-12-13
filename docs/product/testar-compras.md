# Testar a cobrança do Homya Plus nas lojas

Passo a passo curto para o Gus ou o Marcel testarem compra, renovação, cancelamento, restauração e expiração (P0 da avaliação
crítica, 12/12/2026). O que dá para testar por código já está em `__tests__/revenuecat.test.ts` (o que cada aviso da loja faz com
o plano). Aqui fica o que só dá para testar com as mãos, num build instalado (não funciona no Expo Go nem no site).

Nada disso cobra de verdade: as compras de teste da Apple (Sandbox) e da Play (testadores de licença) são de graça, e um mês dura
poucos minutos.

## Antes de começar (uma vez)

1. **Publicar a versão nova da função `revenuecat`** (precisa do ok de vocês, porque é produção): no GitHub, Actions › Publicar
   função › Run workflow › escolha `revenuecat`. A versão nova grava cada aviso da loja no painel e trata o Restaurar compras.
2. **Conferir o segredo do webhook** no Supabase (Edge Functions › Secrets): tem de existir `REVENUECAT_WEBHOOK_SECRET`, com o mesmo
   valor do campo Authorization do webhook na RevenueCat (Integrations › Webhooks). Se lá estiver com outro nome (o roteiro antigo
   dizia `REVENUECAT_WEBHOOK_AUTH`), crie o `REVENUECAT_WEBHOOK_SECRET` com o mesmo valor. Sem ele, a loja cobra e o Homya não fica sabendo.
3. **Deixar o teste valer** só durante os testes: crie o segredo `REVENUECAT_ACEITA_SANDBOX` com o valor `1`. Sem ele, a compra de
   teste aparece no painel, mas não libera o Plus. **Apague esse segredo quando terminar.**
4. **Contas de teste das lojas:**
   - iPhone pelo **TestFlight** (o jeito mais fácil): não precisa de conta Sandbox. Compre com o seu Apple ID de sempre: o TestFlight
     já usa o ambiente de teste, não cobra nada e a assinatura se renova sozinha mais rápido (cerca de 1 vez por dia, por até 6 vezes).
     A opção "Conta Sandbox" em Ajustes › App Store só aparece em iPhone ligado a um Mac com Xcode (modo desenvolvedor); não use.
   - Android: Play Console › Configuração › Teste de licença › pôr o e-mail do Google do celular de teste. O app precisa vir da
     Play (teste fechado ou interno), não de um arquivo instalado à mão.
5. Entre no Homya com uma conta que **não** tenha Plus dado pelo painel (o Plus do painel, enquanto vale, manda mais que a loja).
   Se usar uma conta de vocês, marque-a como **conta de teste** no painel (Pessoas › Marcar como conta de teste), para não contar
   nas métricas.

## Os testes (na ordem)

| # | O que fazer | O que tem de acontecer |
|---|---|---|
| 1 | **Comprar**: Seu perfil › Homya Plus › Plus Casa, mensal › assinar | Aparece "Pronto, você está no Homya Plus". Quem mora na mesma casa também fica no Plus (feche e abra o app dele). No site homya.app, com o mesmo login, o Plus também aparece. |
| 2 | **Renovar**: só esperar. Android (teste de licença): uns 5 minutos. iPhone pelo TestFlight: 1 dia (a renovação é diária) | Nada muda no app (continua no Plus). |
| 3 | **Cancelar**: iPhone: Ajustes › seu nome › Assinaturas › Homya › Cancelar. Android: Play Store › foto › Pagamentos e assinaturas › Assinaturas › Homya › Cancelar | O app continua no Plus até o fim do período pago. |
| 4 | **Expirar**: depois de cancelar, esperar o período acabar (Android: alguns minutos; iPhone pelo TestFlight: até 1 dia) e abrir o app de novo | O app volta ao Grátis. Nada some: contas, tarefas e o que foi criado continuam lá. |
| 5 | **Restaurar**: assine de novo (teste 1), apague o app, instale de novo, entre com o mesmo login e toque em Seu perfil › Homya Plus › Restaurar compras | Aparece "Pronto, você está no Homya Plus". |
| 6 | **Restaurar em outro login** (opcional): no mesmo celular, entre com outra conta do Homya e toque em Restaurar compras | O Plus passa para a conta nova, e a de antes volta ao Grátis. |
| 7 | **Plus Só Eu**: numa casa com 2 pessoas, assine o Só Eu | Só quem assinou fica no Plus; a outra pessoa continua no Grátis. |

Anote, para cada teste, se deu certo ou o que apareceu de diferente (um print ajuda). Me mandem o horário aproximado de cada um: eu
confiro no banco se o aviso da loja chegou (`store_events`) e se o plano mudou (`user_plans`).

## Depois

- Apague o segredo `REVENUECAT_ACEITA_SANDBOX`.
- No painel, Funil › Receita por plano mostra "compras de teste (sandbox) ficaram de fora": é o sinal de que os avisos chegaram.
- Se algum teste falhar, nada é cobrado de ninguém; me mandem o que aconteceu e eu corrijo antes de ligar os planos.
