# Privacidade, segurança e conta (`privacidade`)

> Gerado por `npm run docs:gerar` a partir de [modulos.yaml](../catalogos/modulos.yaml), dos catálogos e do índice do código (main conferida: 35ebd24). Só o trecho "Notas" é escrito à mão.

Palavras que levam aqui: privacidade, lgpd, dados pessoais, excluir conta, exportar dados, segurança, rls, permissão, quem vê. Consulta rápida: `npm run context -- privacidade`.

## Notas (escritas à mão)

<!-- manual -->
_Sem notas escritas à mão ainda. O que vale a pena dizer aqui: o porquê das regras, o que costuma dar errado, o que a pessoa espera._
<!-- /manual -->

## Funcionalidades (1)

Catálogo: [perfil.yaml](../catalogos/funcionalidades/perfil.yaml). Estado = o que existe no código; validação = o que comprova.

| ID | Nome | Onde | Estado | Plano / plataforma |
|---|---|---|---|---|
| · `perfil.conta` | Conta (senha, baixar dados, excluir cadastro, termos) | — | implementada | todos |

## Integrações (1)

| ID | De → para | Estado | Como |
|---|---|---|---|
| `I31` | perfil → transversal | existente | Baixar meus dados (meusDados) no Seu perfil; a importação do PWA foi pela função importar-pwa. |

## Oportunidades de evolução (19)

Estados: em análise 18, planejada 1. Nada aqui está aprovado só por estar listado. Arquivo: [privacidade.yaml](../../evolution/oportunidades/privacidade.yaml).

- `EVO-01BCOBERTU-001` [em análise] J009 FormDieta
- `EVO-02ATAREFAS-023` [em análise] - Free: tarefas e colaboração essenciais, recorrência básica suficiente para rotina real, agenda e correções…
- `EVO-02BHOJEROT-008` [em análise] Free: Hoje útil, rotinas e alertas básicos, compartilhamento seguro, convite e privacidade, correções de…
- `EVO-03AHABITOS-006` [em análise] - Strava https://support.strava.com/en-us/articles/15402137-how-do-i-record-an-activity-on-strava ;…
- `EVO-03AHABITOS-007` [em análise] - Streaks https://streaksapp.com/ : metas automáticas com Saúde Apple; Apple…
- `EVO-04AVEICULO-008` [em análise] - Nota→tarefa/projeto/livro/matéria/compra: referência estável, prévia, copiar vs vincular, privacidade…
- `EVO-05AINTEGRA-006` [em análise] - Vínculo: source_type/id, target_type/id, relação, política de propagação/visibilidade e estado. Preferir…
- `EVO-05CPOSICIO-009` [em análise] E01
- `EVO-05CPOSICIO-011` [em análise] Recomendação: ads desligados no lançamento; moedas flag false conforme 4B. Ads atuais aparecem após 7 dias,…
- `EVO-05CPOSICIO-015` [em análise] Consolidar IA-001–106, separar duplicações e hipóteses, cruzar achados Claude, priorizar por…
- `EVO-CPROPOSTAS-001` [em análise] Este documento parte do zero. As decisões atuais (do Gus, do Marcel e as que o Claude sugeriu em threads…
- `EVO-CROADMAP-002` [em análise] 4. F-003 ficha das lojas e privacidade; F-038 corrigir a documentação do AdMob.
- … +7 (veja o arquivo)
