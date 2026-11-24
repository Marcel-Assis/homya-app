# Integrações entre módulos

[catalogos/integracoes.yaml](catalogos/integracoes.yaml): **43 integrações**. I01–I32 vêm da auditoria (relatório 05A), com o ID original;
I33–I43 foram achadas no código (Anotar, Hoje, Bolsos, Cômodos, blocos da Rotina, Widgets, gasto real da Dieta, TMDB, Sefaz, agenda `.ics`, avaliação).
Estado: `existente` (36), `proposta` (7: I08, I10, I13, I16, I21, I24, I25). Propostas também estão em [docs/evolution](../evolution/README.md).

Cada integração diz origem, destino, direção, gatilho, dados, regras, efeitos, falhas, offline, duplicidade, editar/excluir/desfazer, arquivos, símbolos, testes e riscos (o que se sabe). Nas que existem, `verificacao` diz campo a campo (como, gatilho, falha, offline, desfazer) se foi lido no código, em parte, não verificado (campo vazio, o que não quer dizer que não existe) ou não se aplica; números em [cobertura-semantica.md](../controle/cobertura-semantica.md).

- Antes de mudar um módulo: `npm run impact -- <id ou símbolo>` mostra as integrações afetadas (por símbolo compartilhado ou declaradas).
- Diagrama e matriz de imports: [mapa-modulos.md](mapa-modulos.md).
