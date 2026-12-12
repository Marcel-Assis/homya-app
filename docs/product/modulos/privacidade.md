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

### Regras

Estado das regras das 1 funcionalidades: 1 lido-no-codigo (critérios em [cobertura-semantica.md](../../controle/cobertura-semantica.md)).

- Excluir o cadastro precisa de internet (não entra na fila): a função account tira a pessoa de todas as casas, apaga a casa onde só tem ela, os avisos do aparelho e o login; depois sai só deste aparelho. (`perfil.conta`; evidência: `src/dados/conta.ts#excluirCadastro`)
- Sair das casas, avisos e preferências vai numa transação só no banco (excluir_dados_da_conta, v218; IA-006, P2 da avaliação): ou vai tudo, ou nada, e quem está em várias casas nunca fica com a exclusão pela metade. O login é apagado depois; repetir a exclusão termina o que faltou. (`perfil.conta`; evidência: `supabase/functions/account/index.ts`)
- Baixar meus dados traz o cadastro, as casas, as tarefas, as compras, as contas, os gastos e os hábitos; o "só eu" de outra pessoa nunca entra. (`perfil.conta`; evidência: `src/dados/regras/exportar.ts#meusDados`)
- Ciclo, humor e remédio novos pedem o aceite de dados de saúde antes (LGPD art. 11, F-011, DEC-M-104); o aceite fica no banco com a data (set_aceite_saude, v220) e no aparelho. O banco recusa criar ciclo, humor ou remédio sem o aceite (gatilhos da v220), venha da Mya ou do conector; o aceite do aparelho é conferido com o banco quando há internet. Tirar o aceite em Seu perfil apaga, no banco, os hábitos de ciclo e humor e os remédios da pessoa; por não ter volta, pede confirmação. (`perfil.conta`; evidência: `src/dados/aceiteSaude.ts#comAceiteSaude`)

## Integrações (1)

| ID | De → para | Estado | Como |
|---|---|---|---|
| `I31` | perfil → transversal | existente | Baixar meus dados (meusDados) no Seu perfil; a importação do PWA foi pela função importar-pwa. |

## Código (2 arquivos, 17 linhas)

Leia só o trecho: as linhas de cada símbolo estão no índice (`npm run context -- <arquivo>`).

| Arquivo | Linhas | Resumo | Símbolos exportados |
|---|---|---|---|
| `src/dados/regras/visibilidade.ts` | 9 | Quem vê o que nasce (Gus, 06/12/2026: | ehDoPessoal |
| `src/dados/origem.ts` | 8 | De onde a pessoa está criando: | useNasceSoMeu |

## Testes

`__tests__/visibilidade.test.ts`. Rodar: `npx jest __tests__/visibilidade.test.ts`.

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
