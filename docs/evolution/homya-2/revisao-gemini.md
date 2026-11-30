# Revisão do MVP pessoal — 30/11/2026

Marcel aprovou no ChatGPT a recomendação de iniciar com Gemini Flash, Google Search integrado e arquitetura híbrida simples. Este registro é insumo para revisão de D-01/D-03 e ADR 0006; não substitui silenciosamente o escopo congelado nem a aprovação de produção do Gus.

## Direção
- Um único fornecedor inicial, adaptador substituível, modelo Flash estável a selecionar por benchmark. Modalidade paga para dados pessoais, após verificar termos e retenção.
- IA compreende problemas, investiga quando necessário e propõe soluções e ações tipadas. Planejador determinístico existente continua como validador/fallback; executor fechado, aprovação humana, fila, RLS e desfazer permanecem.
- Pesquisa Google sob demanda, fontes e datas visíveis, sem inventar preço ou disponibilidade; consultas sem identificadores pessoais. Conteúdo externo não autoriza ferramentas nem altera memória. Validar compatibilidade entre grounding e saída estruturada; separar chamadas se necessário.
- Memória Supabase independente do fornecedor. Não enviar contexto integral; minimizar dados e confirmar inferências.
- Orçamento configurável, manter teto vigente de US$ 15 como proteção provisória até decisão explícita; contabilizar tokens e buscas, inclusive falhas e chamadas adicionais. Sem chave no cliente ou repositório.

## Próximo lote
1. Claude/Gus reconciliar D-01/D-03, especificação e ADR; manter documento vivo atualizado. Executar context/impact conforme AGENTS.
2. Adaptador Gemini no gateway existente; preservar contrato, simulador e fallback. Testar schema, timeout, erros, orçamento e ausência de conteúdo nos logs.
3. Benchmark sintético dos sete cenários existentes mais problema cotidiano aberto (clareza, causas possíveis, pesquisa, plano e ações). Medir qualidade, custo e latência; comparar com baseline disponível sem dados reais.
4. Conectar atividades de plano e resolver duração de compromisso conforme autorização de migração. Pesquisa de compras com fontes verificáveis; métricas e privacidade conforme M-11–14.
5. G-SEG e G-MVP antes de ativar conta pessoal. Sem deploy, migração, chave ou ativação por este documento.

Fora do lote: multiagentes, roteamento entre fornecedores, hospedagem própria, treinamento e pesquisa autônoma contínua. Não iniciar implementação concorrente com Claude sem coordenação.
