# Ativação privada da primeira fatia H2 — roteiro e gates

**Estado: preparação; sem autorização de aplicação ou publicação.** Projeto único permitido: homya-2 (tfqhesvkpmleiligoekr), sa-east-1, PostgreSQL 17.12. Não tocar H1, main, dados de usuários, bindings do domínio público ou config Auth via CLI.

## Pré-aplicação (somente leitura)
- Confirmar projeto ACTIVE_HEALTHY e ref exata, 1 conta confirmada, 0 anônimas, 0 flags H2, 0 tabelas de negócio, 0 papéis H2 e histórico vazio. Conferido nesta sessão. Sem ler e-mail, senha, token ou outros dados pessoais.
- Security advisor: WARN auth_leaked_password_protection (proteção de senha vazada desativada); performance sem avisos. Ver [orientação do Supabase](https://supabase.com/docs/guides/auth/password-security#password-strength-and-leaked-password-protection). Não contratar plano nem aceitar risco em nome do titular. Confirmar senha longa, exclusiva, Access protegido e plano de mitigação; não solicitar senha pelo chat.
- Aprovação dos PRs #306/#307, tipos gerados byte a byte, 69 pgTAP, duas concorrências, Auth HTTP e teste SDK real. Revalidar SHA e checks finais; revisar privilégios em schema gerenciado e limites da consulta/recorte. Confirmar backup/restauração disponível e preservar Auth.
- Verificar Access de identidade exclusiva no Lab e bloqueio de cadastro anônimo/público pelo painel remoto. O teste local não comprova a configuração remota.

## Aplicação (somente após autorização específica do titular)
Escopo da autorização: **aplicar apenas as três migrações H2**, mantendo flag desligada, sem ativar interface, sem importar H1. Usar arquivos canônicos da branch de desenvolvimento aprovada, validar bytes SHA256 e registrar versão real do histórico. Não usar config push, SQL avulso para DDL, migration repair, db reset remoto nem comandos do H1.

| Migração | SHA256 |
|---|---|
| 20261201210728_primeira_fatia.sql | 647ff4f83f186bdbd31abbbbd1d308a642eff9d64923ef2079daf4469baeb549 |
| 20261201212132_executor_primeira_fatia.sql | 6c8708ed714677146405ef0437f0815684beb75eb1d610361b38bb35ee85664a |
| 20261201223149_transporte_primeira_fatia.sql | 0cda3ef5d217589a413b4ac055a3b946e37bc0b4a62efca884d704506e6e10a5 |

Executar ordenadamente por ferramenta de migração com alvo explicitamente H2; se histórico/resultado divergir, interromper, não repetir DDL nem improvisar rollback. Em caso de falha parcial, registrar estado real e propor migração corretiva auditada. Não excluir tabelas nem usuários. Sem dados de negócio ainda, mas a conta existente deve ser preservada.

## Pós-aplicação (sem flag)
- Conferir histórico das três versões, seis tabelas, constraints e índices, RLS em todas, papel NOLOGIN/NOBYPASSRLS, grants mínimos, dois RPCs públicos INVOKER, privados com search_path fixo, nenhuma permissão de CRUD direto para anon/authenticated/service_role. Verificar as funções privadas de Auth e gate não acessíveis aos clientes.
- Advisors security/performance novamente; comparar tipos do remoto ao schema canônico se houver meio autorizado. Verificar ausência de dados e integridade da conta existente.
- Confirmar negativas API com chave publicável e sem sessão, via Lab privado e conta real apenas quando titular estiver disponível. Não pedir credenciais no chat.
- Aprovação separada para habilitar app_metadata.homya_h2 exclusivamente na conta confirmada do titular. Não habilitar signup. Confirmar login e leitura via SDK, depois criar tarefa de teste explicitamente aprovada, concluir/reabrir/reagendar e verificar recarga e logout. Aprovação visual/rota/deploy separada; não alterar domínio público.
- Interrupção segura: retirar flag H2 via ação administrativa autorizada e revogar sessão, desabilitar hospedeiro privado; manter dados e diário para recuperação. Não apagar dados para “reverter”.

## Limites atuais
E2EE não implementado; AES-GCM local protege o diário contra leitura casual, não XSS/dispositivo comprometido/limpeza de navegador. Contas H1 não migradas. Recorrência, retenção/limpeza de recortes e recibos, backup/exportação, IA e design definitivo não entram nesta primeira fatia. Aguardar gates antes de afirmar uso real.
