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

## Oportunidades de evolução (2)

Estados: em análise 2. Nada aqui está aprovado só por estar listado. Arquivo: [privacidade.yaml](../../evolution/oportunidades/privacidade.yaml).

- `EVO-FINALREPOR-017` [em análise] 7. Jurídico: LGPD dados sensíveis exige base legal adequada, não necessariamente consentimento único em todos…
- `EVO-FINDINGS-001` [em análise] - F-001=IA-001; F-002=IA-002; F-003≈IA-003; F-007≈IA-004/098/099; F-006≈IA-015; F-009≈IA-036; F-010≈IA-094;…
