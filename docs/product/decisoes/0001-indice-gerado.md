# ADR 0001: o índice do código é gerado e não é fonte

- **Estado:** aceita nesta etapa (24/11/2026); revisar com o Gus no PR.
- **Contexto:** o pedido (seções 10 e 23) quer um índice por AST para achar símbolos, chamadores, tabelas e testes sem ler arquivos inteiros. Um índice versionado muda em todo PR que mexe em código e daria conflito entre PRs paralelos (o projeto tem várias threads ao mesmo tempo).
- **Alternativas:** (a) versionar o índice e exigir regerar em todo PR; (b) gerar na hora, em memória, a cada consulta; (c) gerar no CI e publicar como artefato.
- **Decisão:** (b) + uma cópia em `docs/index/` atualizada quando alguém roda `npm run index`, só para leitura humana e consulta sem node. As ferramentas (`context`, `impact`, `docs:check`) montam o índice na hora (~1 s). Índice salvo desatualizado é **aviso**, não erro.
- **Consequências:** nenhuma regra de "regere antes do merge"; o que é semântico (catálogos) é versionado e conferido pelo `docs:check`; a cópia em `docs/index/` pode ficar velha sem quebrar nada.
- **Revisar quando:** o índice passar de 5 s para montar, ou uma IA sem node precisar dele sempre atualizado.
