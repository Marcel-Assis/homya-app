# Personalizações

[catalogos/personalizacoes.yaml](catalogos/personalizacoes.yaml): **28 personalizações** (`P-…`), cada uma com onde fica, opções, padrão,
onde é guardada, escopo (aparelho, pessoa, casa), efeito na tela e nas regras, plano, plataforma, como voltar ao padrão e se vale entre aparelhos.

Fatos que surpreendem:
- A aparência (tema, cor) fica **só no aparelho** (`homya-aparencia`): não acompanha a pessoa em outro celular.
- Blocos, atalhos e ordem das telas vão para a conta por `set_tela` (lidos por `get_orders`); as partes que a pessoa usa, por `set_hide` (lidas em `get_prefs`).
- Esconder nunca apaga dados nem desliga regras (princípio 3 da [visão](visao.md)).

Porta única: Seu perfil › Ajustes › Personalizar e "Personalizar esta tela" no fim de cada seção (`SECOES_PERSONALIZAR`).
