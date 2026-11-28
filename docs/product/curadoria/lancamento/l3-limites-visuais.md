# L3 — sinalização de limites (F-005)

Compras, limites por categoria em Dinheiro, Essencial e Desejos no Plano do mês e orçamento da Dieta usam o modo limite. A faixa mostra excesso em vermelho, com o percentual real exposto ao leitor de tela. No teto exato, a faixa mantém a cor do contexto. Quando há despesa com teto zero no Plano, a barra anuncia “Acima do limite”. Compras compara os valores em centavos para evitar excesso por imprecisão decimal.

Guardar e as demais metas continuam verdes ao concluir. A revisão cobre a sinalização de F-005. Os achados de integridade financeira IA-014, IA-015 e IA-083 seguem em sua própria frente. O candidato dispensa migração.

Evidência local em [barra-limite.test.tsx](../../../../__tests__/barra-limite.test.tsx). Regressão visual e CI do SHA final pendentes.
