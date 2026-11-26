# Homya — Acervo de curadoria

Checkpoint documental de 26/11/2026. Versão arquivada: **v0.11**, 2.437.504 bytes, 52.515 linhas, 69 documentos textuais distintos e relato de validação. Este acervo preserva a pesquisa e a auditoria históricas; não é uma especificação aprovada, nem substitui os catálogos, o roadmap ou as decisões vigentes.

## Acesso e integridade

O arquivo mestre foi dividido em 11 partes contíguas por limite de tamanho e para facilitar leitura. Cada parte conserva exatamente os bytes do original (inclusive quebras CRLF/LF); algumas começam ou terminam no meio de um documento. Todos os hashes de blobs Git foram comparados com o arquivo local antes do commit. O manifesto SHA-256 permite conferência independente.

| Parte | Linhas originais | Bytes | Conteúdo aproximado |
|---|---:|---:|---|
| [parte-01.md](acervo/v0.11/parte-01.md) | 1–5000 | 254130 | Controle vigente, ED01–ED32, recuperação contextual, variantes do lote 9 e Listas |
| [parte-02.md](acervo/v0.11/parte-02.md) | 5001–10000 | 279791 | Continuação lote 9, Moradores, variantes, índices de recuperação |
| [parte-03.md](acervo/v0.11/parte-03.md) | 10001–15000 | 197785 | Índices históricos, Dinheiro, Produtividade, Saúde |
| [parte-04.md](acervo/v0.11/parte-04.md) | 15001–20000 | 196493 | Saúde, Esportes, Estudos |
| [parte-05.md](acervo/v0.11/parte-05.md) | 20001–25000 | 216028 | Aprendizagem, Casa, auditoria inicial |
| [parte-06.md](acervo/v0.11/parte-06.md) | 25001–30000 | 211459 | Auditoria inicial, Patrimônio, Veículos |
| [parte-07.md](acervo/v0.11/parte-07.md) | 30001–35000 | 222488 | Veículos, Entretenimento, Anotações, Captura, Personalização |
| [parte-08.md](acervo/v0.11/parte-08.md) | 35001–40000 | 225292 | Personalização, Hoje, acessibilidade, gamificação |
| [parte-09.md](acervo/v0.11/parte-09.md) | 40001–45000 | 248638 | Gamificação, retenção, posicionamento |
| [parte-10.md](acervo/v0.11/parte-10.md) | 45001–50000 | 248227 | Onboarding, Grátis/Plus, anúncios, aquisição |
| [parte-11.md](acervo/v0.11/parte-11.md) | 50001–52515 | 137173 | Consolidação comercial, terceira curadoria, Dieta e Compras |

[Manifesto SHA-256](acervo/v0.11/SHA256SUMS.txt). SHA-256 do arquivo mestre original: `b910af250ef5a66d5d202c779d6b3b4bd9d6a5cee718457e9b428aadfd20f599`.

Para reconstruir o original, na raiz do repositório, com Python 3:

```python
from pathlib import Path
from hashlib import sha256
root = Path("docs/product/curadoria/acervo/v0.11")
data = b"".join(p.read_bytes() for p in sorted(root.glob("parte-*.md")))
assert sha256(data).hexdigest() == "b910af250ef5a66d5d202c779d6b3b4bd9d6a5cee718457e9b428aadfd20f599"
Path("HOMYA_CURADORIA_COMPLETA_v0.11.md").write_bytes(data)
```

## Cobertura e próximos trabalhos

- Primeira auditoria: 150 registros históricos, separados das propostas funcionais.
- Segunda curadoria: 2.930 de 3.002 propostas originais e 334 de 354 frentes originais; mais 20 frentes EV recuperadas por contexto, não transcrição. Dez lotes com contagens originais completas.
- Lote 7: VE01–VE96 preservados; a seção 19 está truncada e EV01–EV20 são recuperação contextual. Consolidação temática revisada no complemento abaixo; transcrição original continua ausente.
- Lote 12: 400 de 472 propostas originais, CE01–CE48 preservadas. Falta o texto individual da etapa 12.4 (PR01–PR72). Refazer apenas a análise de precificação e assinaturas, conciliando com DOC-43, DOC-46 e a documentação vigente de monetização. Identificar os novos requisitos como reconstrução/revisão, não originais recuperados. Não pressupor preços aprovados. Revalidar premissas e cálculos da consolidação comercial.
- Terceira curadoria: DOC-47 preserva a metodologia e fundações FT01–FT16; etapa 3.1.2 está incompleta como transcrição. Prosseguir com inventário, deduplicação, conciliação com código, dependências, escopo, priorização, roadmap e aprovação. A recuperação não equivale à aprovação ou implementação.

## Complementos publicados

- [Etapa 12.4 — Precificação e assinaturas](complementos/12.4-precificacao-assinaturas.md): reconstrução analítica (26/11/2026), 72 requisitos novos RPR01–RPR72, relacionados às frentes CE25–CE32. **Não são transcrição de PR01–PR72**; contagem de originais inalterada. Inclui benchmarking atualizado, hipóteses de preço, critérios pré-venda, modelo Casa e reconciliação. Estado: em análise, sem aprovação funcional. Revisão comercial concluída no complemento seguinte.

- [Etapa 12.7 — Consolidação comercial revisada](complementos/12.7-consolidacao-comercial-revisada.md): revisão de DOC-46 (26/11/2026), conciliação das 48 frentes CE com os requisitos RPR, correção dos sete cenários históricos, modelo de lançamento individual, ponto de equilíbrio, aquisição, métricas, custos e gates comerciais. Não altera o acervo original nem contabiliza novas propostas. Complemento de Veículos concluído abaixo.

- [Lote 7 — Consolidação de Veículos](complementos/07-consolidacao-veiculos.md): revisão das 20 frentes EV contextuais, matriz completa VE01–VE96 com prioridade original preservada, conciliação estática com IA-058/059/066 e I17/I18, regras quantitativas, dependências e critérios de aceitação. Não é transcrição recuperada; não acrescenta 20 frentes nem 96 propostas à contagem histórica. Cobertura temática dos 12 lotes concluída; checkpoint seguinte: etapa 3.1 — inventário mestre, começando por DOC-47 e rastreabilidade das fontes. Não implica aprovação de escopo.

## Terceira curadoria — inventário mestre

- [Etapa 3.1.2 — Inventário e indexação das fontes](inventario/3.1/README.md): 12 CSVs de propostas (2.930 originais + 72 reconstruções RPR), 354 frentes (334 originais + 20 EV contextuais), 82 variantes de Patrimônio fora da contagem e manifesto de integridade. Releitura de 14 CSVs confirmada; 168 relações proposta→frente mapeadas, 2.834 nominais pendentes de relacionamento. Domínios oficiais: 38, corrigindo contagem histórica de 37. **Próximo checkpoint: 3.1.3 — rastreabilidade semântica e cruzamento com auditoria/catálogos**, antes de deduplicação. Nenhum requisito aprovado ou código alterado.

## Política de continuidade

Preservar esta versão imutável. Publicar novas análises em arquivos separados por etapa e lote, com IDs estáveis, origem, status, evidências, limitações, alterações e decisões. Nunca sobrescrever transcrições nem contar variantes como propostas novas. Distinguir achados históricos de estado verificado no código atual. Os designs descartados não integram a retomada. Atualizar este índice quando novos materiais forem publicados. Nenhum código de aplicação foi alterado por este arquivamento.
