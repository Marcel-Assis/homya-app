# L2 · Recuperação de senha

Revisão em 28/11/2026 sobre a main `0bc2a11`. IA-002/F-002 continua aberto. Este lote caracteriza o contrato do SDK para decidir a implementação com evidência e preparar a revisão visual e o teste de Auth.

## Diagnóstico

`resetPasswordForEmail` encaminha o link a `https://homya.app/`. O cliente usa PKCE com persistência no armazenamento do aplicativo. No navegador, `detectSessionInUrl` permite que o SDK detecte a volta e troque o código se encontrar o verificador no armazenamento daquela instância. A pessoa que inicia no app instalado e abre o e-mail no navegador, ou inicia no computador e abre no telefone, pode não ter o verificador onde abriu o link. Tratar `PASSWORD_RECOVERY` no provedor atual não resolve por si só esse caso. O portão atual seleciona as abas ou as casas assim que recebe uma sessão. [Pedido de recuperação](../../../../src/dados/entrar.ts) · [Cliente](../../../../src/dados/supabase.ts) · [Portão](../../../../src/app/_layout.tsx)

## Candidato para revisão

Usar um único fluxo HTTPS que funcione no navegador do celular e do computador. A entrada deve aproveitar o padrão de `Entrar`. O link deve apresentar uma confirmação explícita antes de consumir o código de uso único, com uma ação para solicitar outro caso o anterior tenha expirado ou já tenha sido usado. URL final e template de recuperação dependem de aprovação e ensaio local. A proposta usa o `TokenHash` documentado pelo Supabase e chama `verifyOtp` com tipo `recovery` fixo. O código da URL só habilita o formulário após resposta de Auth com sessão válida. [Recuperação com o Supabase](https://supabase.com/docs/guides/auth/passwords#resetting-a-password) · [Templates de e-mail](https://supabase.com/docs/guides/auth/auth-email-templates)

| Estado | Conteúdo para os prints de aprovação |
|---|---|
| Link recebido | **Crie uma senha nova**. Ação **Continuar** para verificar o código. |
| Sessão de recuperação confirmada | **Crie uma senha nova**, campos **Nova senha** e **Confirme a nova senha**, ação **Salvar senha** e ação **Cancelar**. Erros de preenchimento junto do campo. |
| Link inválido/expirado/usado | **Este link não está mais disponível**, ação **Pedir outro link**. Nenhum campo de senha. |
| Alteração concluída | **Sua senha foi alterada**, ação **Entrar** usando o fluxo normal. |

O cliente de recuperação deve usar armazenamento apenas em memória, sem renovação automática nem leitura automática da URL, separado da sessão do app. Durante o fluxo, troca de conta, abas e efeitos de fila, casa e RevenueCat devem ficar fora do portão de recuperação. Descartar a sessão de recuperação com saída local ao concluir ou cancelar. A senha permanece no formulário até o envio e deve ser limpa ao perder a sessão, ao concluir ou sair. Limpar o código da barra de endereço antes de iniciar telemetria ou navegar. Rever também o tratamento de URL de entrada no PWA, logs, erros, referenciador e histórico. Nenhum retorno arbitrário obtido do link decide a navegação.

[Prévia dos quatro estados para aprovação](evidencias/l2-recuperacao-proposta.png). A imagem é um protótipo estático com conteúdo fictício.

## Evidência deste lote

O teste usa a versão do SDK fixada no lockfile, duas instâncias de Auth e transporte em memória. Confirma que a verificação `recovery` funciona no cliente sem verificador PKCE, que a alteração de senha usa apenas a sessão dessa instância e que a saída local preserva uma sessão normal já existente. Na rejeição simulada `otp_expired`, a instância segue sem sessão e o SDK recusa a atualização sem enviar requisição. Isso verifica o comportamento do SDK sob respostas simuladas. Uma segunda execução usou GoTrue v2.177.0 em rede Docker interna com dois usuários fictícios e link gerado pela API administrativa local. Confirmou código válido, recusa de reutilização e expiração, alteração de senha, saída local, preservação da sessão normal e login com a senha nova. O envio de e-mail e a navegação pelo link final ainda dependem de ensaio com o template e a interface aprovados. [Teste de contrato do SDK](../../../../__tests__/recuperacao-sdk.test.ts)

## Fechamento

1. Revisar a prévia e registrar o ok para layout e navegação. Implementar o fluxo integral junto do portão e das regressões no mesmo candidato.
2. Ensaiar no Auth descartável com a captura de e-mail local. Cobrir pedido de redefinição, chegada em outro navegador/aparelho, código fechado sem verificação, link válido, expirado, reutilizado e malformado, erro de rede durante confirmação e alteração, cancelamento e novo login. Incluir conta diferente já ativa no navegador e abertura de links antigos. Verificar que a telemetria e a sessão principal ficam isoladas.
3. Registrar aprovação separada para template/redirect de produção e preparar a sequência de publicação. O novo destino verificado precisa estar disponível antes de o e-mail apontar para ele. O rollback do template é separado da reversão da web. Não declarar o fluxo concluído até o teste ponta a ponta e a autorização de produção.
