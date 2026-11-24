# Rastro de `audit/operacao-ci-cd:docs/independent-audit/modules/01-compras-dieta-dinheiro.md`

Autor: ChatGPT (auditoria independente). Branches que têm o arquivo: docs/independent-audit, audit/independent-validation, audit/operacao-ci-cd, audit/backend-r0-r1.

| Linha | Tipo | Trecho | Destino |
|---|---|---|---|
| 2 | paragrafo | Data 2026-11-24. Base imutável 35ebd247863ca21dfb2acd26e37479aede6a43ea. Escopo: código inspecionado e fontes oficiais de concorrentes; não… | sem proposta: cabeçalho (data/base do documento) |
| 4 | paragrafo | IDs R/J da auditoria Claude são referências provisórias, não reconciliação integral da árvore. | sem proposta: contexto, evidência ou método (sem ação proposta) |
| 5 | item | - Compras: R018–R022, R056, R058. Inspecionados diretamente R018 (compras.tsx), R058 (mercado.tsx), páginas compostas J076 (UmaCompra.tsx)… | sem proposta: contexto, evidência ou método (sem ação proposta) |
| 6 | item | - Dieta: rota compartilhada /habito/[id], FormDieta J009 (trechos), Registrar.tsx (Dieta, KcalDeHoje), regras habitos/dieta.ts, energia.ts,… | sem proposta: contexto, evidência ou método (sem ação proposta) |
| 7 | item | - Dinheiro: R024/R027/R026/R002/R062 inspecionados em trechos, hooks dinheiro.ts e Banco.tsx. Pendentes R023/R025/R028/R003, formulários… | sem proposta: contexto, evidência ou método (sem ação proposta) |
| 8 | item | - Cobertura visual/funcional independente neste lote: nenhuma execução; todos os elementos citados estão parciais (código) ou pendentes.… | sem proposta: contexto, evidência ou método (sem ação proposta) |
| 10 | paragrafo | Legenda: C = capacidade observada no código; P = parcial/limitação identificada; NV = não verificada, não significa ausente. Mercado =… | sem proposta: contexto, evidência ou método (sem ação proposta) |
| 13 | tabela | ¦ Lista rápida, colagem, quantidades, seções, compartilhamento ¦ C compras.ts/ compras.tsx ¦ Bring!, AnyList, Listonic; preservar baixa… | EVO-01COMPRASD-001 |
| 14 | tabela | ¦ Sugestões frequentes, repetição, estoque qualitativo ¦ C compras.ts 385–503 ¦ Listonic e AnyList; estoque quantitativo opcional, validade… | EVO-01COMPRASD-002 |
| 15 | tabela | ¦ Modo mercado e carrinho, verba ¦ C/P mercado.tsx ¦ AnyList preço/total; distinguir estimativa e valor confirmado ¦ P1 IA-010 ¦ | EVO-01COMPRASD-003 |
| 16 | tabela | ¦ Preços por loja, histórico, preço observado sem compra ¦ C/P Produto.tsx, compras.tsx, regras/compras.ts ¦ AnyList; transparência de… | sem proposta: linha de índice/estado que só referencia IDs já catalogados |
| 17 | tabela | ¦ Código de barras e nota fiscal ¦ C em importações e rotas; execução NV ¦ não confundir scanner de produto com base nutricional; testar QR… | EVO-01COMPRASD-004 |
| 18 | tabela | ¦ Corrigir compra, desconto, repetir, excluir ¦ C UmaCompra.tsx ¦ revisar efeitos financeiros e estoque após correção ¦ P1 teste ¦ | EVO-01COMPRASD-005 |
| 19 | tabela | ¦ Lista da dieta, quantidade/embalagem ¦ P dieta.ts/Registrar.tsx ¦ AnyList planejamento→lista, IA-009 ¦ P1 ¦ | sem proposta: linha de índice/estado que só referencia IDs já catalogados |
| 20 | tabela | ¦ Plano alimentar, dias, horários, pessoas, refeições ¦ C FormDieta/Registrar ¦ FatSecret, MFP; calendário variado por dia e… | sem proposta: contexto, evidência ou método (sem ação proposta) |
| 21 | tabela | ¦ Registro por refeição planejada e extras ¦ C/P Registrar e dieta.ts ¦ FatSecret diário com edição por alimento; registro livre sem… | sem proposta: contexto, evidência ou método (sem ação proposta) |
| 22 | tabela | ¦ Histórico nutricional ¦ P dieta.ts kcalDoDia, energia.ts ¦ Cronometer/MFP; snapshot por dia e edição explícita do passado ¦ P1 IA-012 ¦ | sem proposta: linha de índice/estado que só referencia IDs já catalogados |
| 23 | tabela | ¦ Macronutrientes, calorias, medidas e base local ¦ C alimentos.ts/energia.ts/FormDieta ¦ FatSecret e Cronometer: alimento/receita… | sem proposta: contexto, evidência ou método (sem ação proposta) |
| 24 | tabela | ¦ Gasto de treino/corrida/luta no balanço ¦ C energia.ts ¦ FatSecret integra Saúde; Apple Health opcional, evitar dupla contagem, cálculo… | EVO-01COMPRASD-006 |
| 25 | tabela | ¦ Verba alimentar, preços e trocas ¦ C/P dieta.ts ¦ diferencial de produto a validar; separar custo consumo e caixa; equivalência… | EVO-01COMPRASD-007 |
| 26 | tabela | ¦ Contas mensais/anuais/parceladas, pagamentos, PIX ¦ C dinheiro.ts, dinheiro.tsx ¦ Organizze/Mobills; conferir faturas, vencimentos e… | sem proposta: contexto, evidência ou método (sem ação proposta) |
| 27 | tabela | ¦ Gastos, categorias, busca e evolução ¦ C/P gastos.tsx, categoria ¦ Organizze filtros; IA-015 ¦ P1 ¦ | sem proposta: linha de índice/estado que só referencia IDs já catalogados |
| 28 | tabela | ¦ Bolsos pessoais/compartilhados, contas divididas, orçamento, renda ¦ C/P dinheiro.ts e plano.tsx ¦ YNAB metas e categorias, Organizze… | sem proposta: contexto, evidência ou método (sem ação proposta) |
| 29 | tabela | ¦ Gastos vinculados a cartão e fatura ¦ C parcial dinheiro.ts 304–338 ¦ Mobills/Organizze; fechamento, parcelas e pagamento sem duplicar… | sem proposta: contexto, evidência ou método (sem ação proposta) |
| 30 | tabela | ¦ Conferir com banco manual ¦ C/P Banco.tsx ¦ reconciliação de transações; escopo do bolso e ajuste não categorizado ¦ P1 IA-015 ¦ | sem proposta: linha de índice/estado que só referencia IDs já catalogados |
| 31 | tabela | ¦ Exportar/Importar CSV/XLSX e migração de planilha ¦ NV (buscas textuais sem confirmação) ¦ Mobills importação/exportação, Excel orçamento… | EVO-01COMPRASD-008 |
| 32 | tabela | ¦ Contas bancárias, transferências e saldo por conta, Open Finance ¦ NV nesta passagem ¦ Organizze conexão e múltiplas contas, YNAB ¦ P2… | sem proposta: contexto, evidência ou método (sem ação proposta) |
| 33 | tabela | ¦ Metas de poupança, limites por categoria, gráficos ¦ C parcial dinheiro.ts/plano.tsx/analises.tsx ¦ YNAB targets; Excel previsto x real;… | EVO-01COMPRASD-009 |
| 35 | paragrafo | IA-009 P1, comprovado estaticamente: Registrar.tsx 1158–1161 aplica P.add mas não P.up; dieta.ts 537–576 gera atualizações e mensagem de… | EVO-IA-009 |
| 43 | paragrafo | Dieta (plano versionado, receitas/ingredientes, porções, dias, pessoas, necessidades) → planejamento da compra (quantidade necessária menos… | sem proposta: contexto, evidência ou método (sem ação proposta) |
| 46 | tabela | ¦ Gerar/atualizar lista duas vezes ¦ idempotente; alterações manuais visíveis; duas dietas da mesma casa não sobrescrevem necessidades ¦ | sem proposta: contexto, evidência ou método (sem ação proposta) |
| 47 | tabela | ¦ Alterar/excluir plano ¦ revisar diferença, não excluir itens manuais; preservar histórico ¦ | EVO-01COMPRASD-010 |
| 48 | tabela | ¦ Compra compartilhada ¦ só produtos/quantidades consentidos, nunca calorias, objetivo ou histórico de saúde expostos por padrão ¦ | sem proposta: contexto, evidência ou método (sem ação proposta) |
| 49 | tabela | ¦ Finalizar compra offline ¦ identificador idempotente; retry não duplica; bolso e compra atômicos no servidor ou reconciliação explícita ¦ | sem proposta: contexto, evidência ou método (sem ação proposta) |
| 50 | tabela | ¦ Corrigir, desconto, excluir, desfazer ¦ total financeiro, histórico e estoque reconciliados; não recalcular consumo passado sem ação… | EVO-01COMPRASD-011 |
| 51 | tabela | ¦ Importar nota fiscal ¦ detectar duplicata de chave/recibo, reconciliar com compra existente; testar Sefaz iOS ¦ | EVO-01COMPRASD-012 |
| 52 | tabela | ¦ Desativar módulo / downgrade ¦ dados ficam acessíveis, integrações pausáveis; nunca perder registros, exportação básica ¦ | sem proposta: contexto, evidência ou método (sem ação proposta) |
| 54 | item | - Free: lista compartilhada, registro básico nutricional/financeiro, resumo do mês e uma demonstração útil da integração; não punir erro,… | EVO-01COMPRASD-013 |
| 55 | item | - Plus: relatórios de custo por refeição/pessoa e tendência de preços, cenários de cardápio e economia com fonte e hipótese, histórico… | sem proposta: contexto, evidência ou método (sem ação proposta) |
| 56 | item | - Ativação: oferecer importar planilha/lista, primeira compra conciliada, primeiro plano→lista, primeiro orçamento. Retenção: resumo… | EVO-01COMPRASD-014 |
| 57 | item | - UX: cartão único de orçamento alimentar com 3 números (estimativa consumo, compra prevista, compra paga) e cobertura; controle de origem… | EVO-01COMPRASD-015 |
| 59 | item | - AnyList https://www.anylist.com/features ; https://www.anylist.com/meal-planning ;… | sem proposta: contexto, evidência ou método (sem ação proposta) |
| 60 | item | - Bring! https://www.getbring.com/en/features : receitas/ofertas/listas; disponibilidade de parceiros por região. Listonic… | sem proposta: contexto, evidência ou método (sem ação proposta) |
| 61 | item | - MyFitnessPal https://support.myfitnesspal.com/hc/en-us/articles/34889191368077-The-difference-between-Free-Premium-and-Premium e… | sem proposta: contexto, evidência ou método (sem ação proposta) |
| 62 | item | - FatSecret https://www.fatsecret.com/pt-br/fatsecret-ajuda-aplicativo/comece-agora/op%C3%A7%C3%B5es-de-adicionar-comida ;… | EVO-01COMPRASD-016 |
| 63 | item | - Cronometer https://cronometer.com/features/ ; https://cronometer.com/features/free-nutrition-tracking-app.html ;… | sem proposta: contexto, evidência ou método (sem ação proposta) |
| 64 | item | - Organizze https://www.organizze.com.br/planos/ ;… | sem proposta: contexto, evidência ou método (sem ação proposta) |
| 65 | item | - YNAB https://www.ynab.com/features ; https://support.ynab.com/en_us/getting-started-ynab-basics-and-key-terms-BJCaIHaTZe : metas,… | sem proposta: contexto, evidência ou método (sem ação proposta) |
| 66 | item | - Mobills https://ajuda.mobills.com.br/artigo/360051811854-como-exportar-minhas-transacoes-do-mobills.html ;… | sem proposta: contexto, evidência ou método (sem ação proposta) |
| 67 | item | - Planilhas https://excel.cloud.microsoft/create/en/personal-budget-planner/ : previsto/real, renda, despesa e poupança. Investigar… | EVO-01COMPRASD-017 |
