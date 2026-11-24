# Revisão de cobertura da curadoria (24/11/2026)

## Fontes
- **40 de 40** arquivos de texto das fontes ([fontes.md](fontes.md)) processados; cada um tem um rastro linha a linha em [rastreabilidade/](rastreabilidade/README.md).
- **2.268 trechos**: 862 viraram oportunidade (ou parecer anexado a uma), 1.406 ficaram "sem proposta" com o motivo escrito:
  1.119 contexto, evidência ou método; 249 linhas de índice ou estado que só citam IDs já catalogados; 22 cabeçalhos; 12 trechos curtos; 4 blocos de log ou JSON.
- 7 PDFs de evidência ficaram fora do texto, com motivo ([fontes.md](fontes.md)).

## Conferência dos "sem proposta"
Os 1.406 trechos "sem proposta" foram filtrados por verbos de ação (recomendar, propor, sugerir, adicionar, criar, implementar, testar, medir, incluir,
trocar, remover, simplificar, concordar, discordar, manter). Sobraram 6: 4 eram o parecer independente do ChatGPT sobre as propostas P-06, P-10, P-11
e P-12 do Claude, e passaram a apontar para elas (`EVO-P-xx`, campo `parecer_independente`); 2 descrevem o método da auditoria. **Nenhuma proposta
ficou sem registro** por esse critério. O critério é por palavra: proposta escrita sem verbo de ação pode ter escapado (limite declarado).

## Oportunidades
- **523**, todas com módulo; 150 juntam mais de uma fonte (pedidos iguais de autores diferentes, sem perder nenhuma referência);
  11 guardam alternativas divergentes (conservadora, evolutiva, disruptiva) com a recomendação e o que ela contraria.
- Origem: ChatGPT 348, Claude 120 (auditoria de lançamento e propostas de consultor), Codex 55.
- Estado: 505 em análise, 15 planejadas (os pacotes R do roadmap, que dependem de autorização), 2 em implementação, 1 rejeitada. **Nenhuma aprovada sem decisão do Gus citada.**
- Ligações: 102 com funcionalidades, integrações ou problemas relacionados; 169 com arquivos do código. As outras ligam só pelo módulo (lacuna em [GAPS](../controle/GAPS.md)).

## Os 30 temas do pedido
Todos os 30 têm oportunidades (contagem por tema, uma oportunidade pode ter vários): integração 156, segurança e privacidade 118, correção 105,
interface 104, nova funcionalidade 85, operação 86, planos e limites 79, arquitetura 79, monetização 78, gamificação 77, navegação 74, concorrentes 73,
personalização 69, ativação 53, importar/exportar 50, acessibilidade 48, design system 47, aprofundar 44, retenção 43, preços 38, experimentos 37,
automação 31, simplificar 29, conversão 29, aquisição 28, Nielsen 25, psicologia 21, planilhas 13, aprimorar 9, leis de UX 9, Gestalt 5; 30 sem tema reconhecido ("outro").
A classificação por tema é por palavra-chave (correção de 24/11: o "→" e o "ci" casavam com tudo; agora é por começo de palavra).

## Como refazer a conferência
```bash
python3 scripts/contexto/importacao/auditorias.py     # regera a partir das branches (precisa de git fetch origin)
npm run docs:check                                     # confere fontes, IDs e ligações
```
