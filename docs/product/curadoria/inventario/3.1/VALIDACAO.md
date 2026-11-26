# Validador estrutural da curadoria 3.1

Na raiz do repositório:

- `python3 scripts/contexto/curadoria/validar.py --autoteste`: testes positivos e negativos do parser, hashes, chaves, evidências e contagens.
- `python3 scripts/contexto/curadoria/validar.py`: validação real, somente leitura, Python 3.10+ (biblioteca padrão). Nenhum npm, banco, credencial ou deploy.

O workflow Curadoria roda em alterações do acervo, do validador ou do próprio workflow. Confere as 11 partes SHA256, blobs Git das fontes e 14 CSVs manifestados, larguras/cabeçalhos, chaves compostas, contagens de origem e variantes, primárias históricas, secundárias, referências nos índices congelados, cobertura por proposta e por frente, pares de evidências e respectivas contagens.

O manifesto histórico 3.1.2 não deve ser modificado para conseguir verde; relações posteriores pertencem aos CSVs de 3.1.3. Mudança de versão exige revisão explícita do validador. Índices oficiais são snapshots documentais, não certificam a existência atual em produção. Não compara semântica, qualidade das justificativas, validade de escopo, estado técnico, testes de aplicativo nem aprovação de requisito. Não autoriza a deduplicação 3.2.

Nenhuma validação de produção. Se houver divergência, investigar a fonte, não apagar registros ou recalcular hashes indiscriminadamente. O CI é complementar aos gates gerais do repositório; não desabilitar checks existentes.
