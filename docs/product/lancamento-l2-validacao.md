# L2 — recuperação e exclusão de conta (candidato)
    
## Validação antes de publicar

- Recuperação PKCE: Supabase JS resetPasswordForEmail, evento PASSWORD_RECOVERY, exchangeCodeForSession nativo e updateUser. Referência: https://supabase.com/docs/reference/javascript/auth-resetpasswordforemail e https://supabase.com/docs/guides/auth/sessions/pkce-flow.
- Configurar redirect URLs em ambiente autorizado: origem web com `/?recuperar=1` e URL efetiva emitida por Linking.createURL no build instalado. Não modificar allowlist de produção neste PR. Confirmar templates de e-mail e Mailpit no banco local. PKCE exige o verificador no mesmo cliente que pediu o link; expiração, reuso, outro aparelho, link adulterado, sessão prévia e cold start exigem teste real. O marcador não é prova de recuperação.
- Confirmar senha inválida/mismatch, sucesso, falha de rede, sessão trocada, cancelamento e login com senha nova/antiga; não montar DadosProvider, fila ou analytics para a sessão de recuperação. Provar que a atualização não altera a conta errada, inclusive durante troca de sessão.
- Exclusão: cliente fixa identidade alvo; resposta de conta antiga não apaga cache da nova. Endpoint interrompe em erro de leitura e deleções auxiliares, sem devolver mensagens internas. Ainda NÃO é transação atômica; falha entre casas pode causar estado parcial. Revogação Apple, JWTs existentes, limpeza de fila offline, testes de falha por etapa, política de backup e versão efetiva do endpoint permanecem bloqueadores. Nunca executar exclusão com conta real para validar.
- Exportação IA-068 permanece parcial. Não chamar o arquivo atual de exportação integral de todas as casas.
- Não alterar estado_na_main nem marcar gate concluído por mocks/CI. Nenhum deploy, mudança de configuração ou dados reais.
