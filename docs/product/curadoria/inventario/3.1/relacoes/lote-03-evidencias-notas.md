# 3.1.3 — Cruzamento individual: lote 03

Checkpoint 26/11/2026. Aplicação do [protocolo](protocolo-evidencias-individuais.md), sem aprovação ou validação técnica nova.

[Matriz de evidências](lote-03-evidencias.csv), blob ff3eee352f3ebbe572e461fc8d3926ae0eabc68a; [cobertura](lote-03-cobertura-evidencias.csv), blob 46067def6604cf2c5a48c560fdf7bc205ce96c82. Fonte [propostas](../lote-03-propostas.csv) blob cf982be89a10699f601d5dadcb3db5b87067ad40; [cruzamento por frente](lote-03-cruzamento.md) blob d141af4c214067fa06410eebd1206768f7c14642. Releitura do catálogo problemas e oportunidades habitos, habitos.saude e remedios na main; índices e FT conforme protocolo.

326/326 propostas, 1.261 pares únicos: 152 IA, 13 F, 221 EVO, 137 I, 738 FT; 350 diretas, 160 analogias, 751 hipóteses. Sem correspondência selecionada: 173 propostas IA/F, 118 EVO, 206 I, 1 FT. Dez propostas somente com FT candidata: H58, H59, HU39, BE24, BE27, BE28, BE29, PA16, PA17, PA18. A ausência nesta passagem não prova inexistência de evidência. Não forçar correspondência. A seleção de privacidade transversal FT07 considera o caráter potencialmente sensível dos registros; não prova vazamento. Sobreposição de modalidade I27/HU11 detectada antes de publicação, resolvida como relação direta de privacidade, não prova de funcionalidade de diário.

## Conciliações específicas

| Propostas | Evidência | Critério |
|---|---|---|
| H28/H51 | IA-043/I06 | Conclusão por identidade e execução efetiva, não título nem registro parcial. |
| H29/SO11/HU02/PC03 | IA-042 (analogia) | Sessões e medições individuais; achado original de treino não constitui defeito comprovado nesses módulos. |
| H37 | IA-065 | Refutado no contexto atual; referência de regressão, não defeito P1 aberto. |
| SO03/SO20 | IA-046 | Latência informada, tempo na cama e sono estimado/medido distintos. |
| SO13/SO15 | IA-053 | Janela relativa ao despertar e turno, não horário universal. |
| HI11/HI15 | IA-054 | Limite individual informado, janela cruzando meia-noite; não prescrição nem estímulo ao excesso. |
| HU30/HU31/HU35/HU36 | IA-052/I15 | Parear observações por titular, explicitar cobertura, ausência não zero, associação não causal. |
| MED12/MED24 | IA-049 | Identidade estável do horário e snapshot histórico; não associar por posição. |
| MED05/MED13/MED23 | IA-051 | Nenhuma dose fora de ocorrência válida. |
| MED25–32 | I13 | Estoque/reposição/compras em integração proposta, não despesa por administração. |
| CI12–15/CI24 | IA-056/IA-050 (conforme matriz) | Incerteza e consentimento; previsão não é contracepção nem diagnóstico. |
| PA13–15 | IA-057/I23 | Economia potencial e transferência efetiva independentes. |
| JE11/12/13 | IA-048/055 (conforme matriz) | Preservar ação original Remover P1, Remover se existentes P1, Excluir do escopo P1. Não implementar incentivo ou extensão automática. |

IA-048 confirmado com ressalva; IA-049/051 reproduzidos no cliente, IA-050 corrigido no catálogo com backend bloqueado, IA-065 refutado. F-011 bloqueado no backend. Sem nova validação clínica, de privacidade/RLS, código, APIs ou sensores. H59/HU40/BE30 continuam investigação, não aprovação de assistência clínica automatizada. Acesso ao próprio histórico e segurança não são benefícios premium aprovados. Agrupamentos por título/escopo e resumo oficial, não herança automática de frente; critérios completos ainda sujeitos a revisão.

Releitura após publicação confirmou 326 chaves, 1.261 pares únicos, IDs válidos por tipo, justificativas, modalidades, primárias e contagens coerentes. Preservadas ações de JE11–13 conferidas na fonte. Nenhuma alteração funcional.

Acumulado: 674/3.002 propostas com cruzamento individual candidato, 2.629 pares, 2.328 pendentes. Próximo lote 04 — Musculação, Corrida e Luta (218).
