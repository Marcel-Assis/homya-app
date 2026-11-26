# 3.1.3 — Lote 07: Veículos — uniformização

Checkpoint 26/11/2026. Relações temáticas candidatas, cruzamento documental inicial por frente. Não deduplicado, aprovado ou certificado tecnicamente.

## Método e proveniência

[Matriz individual](lote-07-frentes.csv), blob cbced6eefcbfb2711de0671a80b0ecb318de7c0e: 96 primárias preservadas exatamente do campo frente_primaria_mapeada; 449 secundárias novas; 96 chaves únicas e 20 frentes com primárias. Conferência da correspondência integral com fonte e catálogo, unicidade, ausência de secundária duplicada ou igual à primária, releitura após publicação. [Propostas](../lote-07-propostas.csv) blob 00c15a2d65f5b89fe471b0fae0f30be86f05ce76; [frentes](../frentes.csv) blob f9060eebe56522b89a744f7aa60268645fdf980c. [Complemento 07](../../../complementos/07-consolidacao-veiculos.md) blob 6626c118183d0f4b8988a74f5acfaa10650e7ea0: VE01–96 originais DOC-24, EV01–20 recuperadas por contexto, prioridades EV reconstruídas, não transcrição histórica. Secundárias candidatas por tema; não dependências verificadas. Nenhum acréscimo nominal. Módulo oficial carro; Patrimônio permanece domínio candidato.

## Cruzamento documental inicial por frente

| Frente | Primárias | Domínios candidatos | Integrações relacionadas | IA/F relacionados | EVO relacionados (seleção) |
|---|---:|---|---|---|---|
| EV01 Classificação e propriedade | 7 | carro, casa | I27 (escopo) | IA-066 | EVO-04AVEICULO-003 |
| EV02 Múltiplos veículos e arquivamento | 3 | carro, privacidade | I27/31 | IA-059/066/068 | EVO-IA-059, EVO-IA-066 |
| EV03 Abastecimentos e recargas | 8 | carro, dinheiro | I17 | IA-058/066 | EVO-IA-058, EVO-INT-I17 |
| EV04 Consumo e eficiência | 7 | carro | I17 (contexto) | IA-058 | EVO-IA-058 |
| EV05 Hodômetro e estimativas | 5 | carro | I18 | IA-058 (intervalos) | EVO-04AVEICULO-003 |
| EV06 Comparação de combustíveis | 2 | carro | I17 (contexto) | IA-058/066 | EVO-IA-058, EVO-IA-066 |
| EV07 Elétricos e híbridos | 6 | carro | I17 (contexto) | IA-058/066 | EVO-04AVEICULO-003 |
| EV08 Deslocamentos | 4 | carro, rotina | I10 (contexto de disponibilidade) | — | — |
| EV09 Viagens | 2 | carro, dinheiro, agenda | I17 (analogia de custo), I18 (agenda, não viagens) | IA-066 | EVO-IA-066 |
| EV10 Manutenção preventiva | 6 | carro, tarefas, agenda | I18 | IA-024/030 (recorrência análoga) | EVO-04AVEICULO-003 |
| EV11 Peças e serviços | 10 | carro, dinheiro, compras | I17/18 | IA-059 | EVO-IA-059 |
| EV12 Documentação e vencimentos | 10 | carro, dinheiro, notas, notificacoes | I17/18/30 | IA-059 | EVO-04AVEICULO-003 |
| EV13 Orçamentos | 3 | carro, dinheiro | I17 | IA-066 | EVO-IA-066 |
| EV14 Custos e propriedade | 6 | carro, dinheiro | I17 | IA-059/064/066 | EVO-IA-059, EVO-IA-066 |
| EV15 Previsões financeiras | 2 | carro, dinheiro | I17/22 (contexto de metas financeiras) | IA-064/066 | EVO-IA-066, EVO-INT-I17 |
| EV16 Utilização profissional | 2 | carro, dinheiro | I17 (analogia de custos, não receita profissional) | IA-059/066 | EVO-INT-I17 |
| EV17 Compartilhamento e rateio | 2 | carro, casa, dinheiro, privacidade | I27/35 (escopo de bolsos) | IA-036/077, F-027 | — |
| EV18 Integrações | 5 | carro, dinheiro, tarefas, compras, rotina | I17/18/29, I03/37 (contexto) | IA-059/064/085 | EVO-INT-I17 |
| EV19 Histórico e portabilidade | 2 | carro, perfil, sync | I31/29 | IA-059/068/082 | EVO-IA-059 |
| EV20 Serviços externos e experimentação | 4 | carro, plataforma, operacao, privacidade | — | — | — |

Barras repetem prefixos; traço = vínculo não atribuído. I17 integra Carro a Dinheiro; I18 avisa prazos/km, não cria tarefa automaticamente conforme complemento 07. Não presumir integração de viagens, GPS, receitas profissionais ou Patrimônio existente. Os cinco EVO veiculares acima são IDs efetivamente relidos no arquivo carro.yaml. IA/F transversais são correspondências temáticas, não atribuição de falha comprovada ao veículo. Nenhum novo achado aberto.

## Conflitos e critérios candidatos

1. **Identidade:** VE01–14. Veículo, tipo, motorização, fontes de energia, proprietário, motorista e residência têm dimensões distintas. Filtro por veículo ativo não define universo histórico. Arquivar vendido não equivale a excluir; transferência exige autorização e política de documentos pessoais. IA-059/066: primeiro ativo e itens ativos não representam todos os veículos. Bicicletas e transferência preservam investigação P3; não ampliar núcleo automaticamente.
2. **Energia e abastecimento:** VE15–32. Quantidade registrada, preço unitário e valor efetivamente pago distintos; derivação deve indicar origem. Litro, m³, kWh não somáveis. Carga doméstica e pública, energia medida na tomada versus bateria, combustível residual e mistura exigem semântica; não inferir distância por fonte em híbrido. Recarga parcial, abastecimento ausente e tanque cheio são estados explícitos. IA-058: combustível do abastecimento final fora do conjunto de tipos no trecho observado; testar intervalo completo e mistura, não declarar correção trivial. Dado faltante não é zero.
3. **Consumo e hodômetro:** VE21–28/33–37. Intervalo identificável por âncoras, leituras reais, data, unidade, origem e correções. Distância negativa, inconsistência, troca de hodômetro, leituras fora de ordem e registros incompletos exigem tratamento. Eficiência usa distância e quantidade válidas no mesmo intervalo; não média simples de razões nem precisão falsa. Estimativa tem premissa, cobertura e data; não grava como leitura real.
4. **Comparação de combustíveis:** VE81/82. Comparar custo por distância com preços contemporâneos informados e eficiência compatível, não regra fixa universal; custos elétricos e de combustão não assumidos. Dados insuficientes sinalizados; hipótese genérica identificada. Não prometer economia sem contexto.
5. **Deslocamentos e viagens:** VE38–44. Distância, finalidade, condutor opcional e estimativa de custo independentes. Planejamento não é realização ou despesa. Pedágio, estacionamento e energia podem compor estimativa; conciliar valores efetivos uma vez. Rastreamento não é requisito básico e permanece investigação voluntária.
6. **Manutenção comum:** VE45–60, ED26/27, FT01/06. Plano por data, uso ou primeiro critério aplicável, instância prevista, aviso, execução confirmada e despesa são distintos. Reutilizar modelo patrimonial sem duplicar motor; modelo de motorização editável, não orientação profissional automática. Estimativa por km não demonstra vencimento real. Preservar serviço, peças, oficina, orçamento, garantia, inspeções e histórico; orçamento não é pagamento. Comparar propostas de serviço sem inferir diagnóstico.
7. **Documentos:** VE61–70, ED25. Obrigação, documento, prazo informado, renovação, multa, pagamento e anexos têm identidade própria. Não afirmar quitação, validade legal ou consulta automática; jurisdição permanece investigação P3. Anexos e placa com autorização explícita, não compartilhados por mera residência comum. Lembrete não substitui obrigação legal.
8. **Orçamento e custos:** VE71–83. IA-066: separar limite em reais, limite de volume/energia, consumo efetivo e estimativa monetária por preço; preservar período e versão. IA-059: truncamento slice(-200) histórico no trecho do complemento, exclusão e agregações filtradas exigem verificação de integridade, não prova de perda remota. Custo por km usa distância comparável e cobertura; aquisição, depreciação, financiamento (principal/juros), caixa pago e custo econômico sem somas duplicadas. Reserva/previsão não é despesa paga. IA-064 é analogia de dedupe de meta financeira; não achado veicular direto.
9. **Uso profissional:** VE84/85. Receitas e custos vinculados à atividade, sem duplicar Dinheiro; separar receita bruta, custos e resultado estimado, dados ausentes e períodos. Não transformar organização pessoal em contabilidade fiscal, gestão de frota ou controle de empregado. Rentabilidade P3.
10. **Compartilhamento:** VE11/43/86/14. Escopo, titular, motorista, pagador, responsável e participantes de rateio separados. Despesa, obrigação, rateio e acerto não equivalem. Permissão de residência não concede acesso a localização/documentação privada. Não transferir automaticamente histórico de antigo proprietário.
11. **Integrações:** VE87–91, I17/I18. Um evento realizado com ID estável e referência a registro financeiro canônico; evitar dupla despesa, aviso/tarefa duplicada ou conclusão automática. Compras de peças, Patrimônio, Agenda e Rotina são interfaces propostas com escopos e autorização. I18 documenta avisos; eventual tarefa vinculada é proposta. Não certificar atomicidade, offline ou desfazer sem teste.
12. **Portabilidade:** VE92/93, IA-068/082. CSV e relatório com escopo autorizado, unidade, cobertura, proveniência e distinção real/estimado; importação revisável, dedupe e erro por linha. Não exportar apenas cache como histórico completo. Não alegar recuperação de registros previamente removidos. Arquivamento preserva dados; exclusão deliberada exige consequências explícitas.
13. **Experimentos:** VE44/94/95/96. GPS, fontes externas de preço, OBD-II e IA permanecem investigações P3/P4, com consentimento, custo, privacidade, compatibilidade e validação. Não diagnosticar automaticamente falhas de segurança nem sugerir condução insegura; orientação profissional quando necessário. Cadastro manual independente de serviço externo.
14. **Comercial:** integrar CE18/19/22/40, sem definir preço, limites ou módulos independentes. Acesso essencial ao próprio registro, segurança e integridade não devem ser removidos como estratégia de paywall; análises avançadas e processamento externo são hipóteses.

## Evidências e limitações

- main: oportunidades/carro.yaml ed4ee2a514c0fe87dedca1139fe53a2fd7aa2f9c; problemas.yaml 177177463ea79dd8ab9c31d093179556c2930784; módulos cd939ded5a2c1159ca97825c1e6ee3160fd925ed, integrações b063966a2786e5558323c0e0cfe38908ad23fffd (relidos no lote 09). Complemento 07 contém referências estáticas selecionadas e critérios de aceitação; não reexecutadas aqui.
- IA-058 P1 limitada ao algoritmo/investigação, IA-059 P1 e IA-066 P2 pendentes; IA-068/082 P1 confirmados no seletor; IA-064/085 P1 pendentes. Estados históricos não revalidados. Nenhuma nova inspeção de código, teste da aplicação, backend, benchmark, API externa ou validação jurídica.
- Cobertura estrutural completa, sem deduplicação ou aprovação. Cruzamento individual de evidências e validação dos IDs transversais ainda pendentes.

## Continuidade

3.002/3.002 propostas com primária, sem recontar VE. 449 secundárias novas elevam total documentado de 6.684 para 7.133. 353 frentes com primária e 354 com relação; E18 continua transversal. Próximo passo: validação sistemática de referências oficiais dos cruzamentos, seguida do cruzamento individual IA/F/EVO/FT. Nenhum código alterado.
