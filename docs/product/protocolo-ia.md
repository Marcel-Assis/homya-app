# Protocolo para IAs (Claude, ChatGPT/Codex e outras)

> Princípio: comece com o **menor contexto suficiente** para entender a tarefa e amplie só quando precisar.
> O objetivo é eliminar leitura redundante, **não** investigação necessária: economia de contexto nunca justifica ignorar dependências,
> segurança, regras de negócio ou testes. Não há orçamento rígido de contexto.

## Reconhecimento inicial (sessão nova, uma vez)
1. [AGENTS.md](../../AGENTS.md) (regras globais, curto) e [HOMYA.md](../../HOMYA.md) (visão, módulos, onde está cada coisa).
2. Não leia `docs/index/*.json`, `LEIA-ME.md` ou catálogos inteiros: consulte-os pelas ferramentas abaixo.

Para alteração de código, leia também o [padrão de engenharia](padroes/engenharia.md) e aplique G-CODIGO. Em refatoração, preserve comportamento com testes, localize consumidores e registre dívida/exceções; nunca alegue execução local que não ocorreu.

## Investigação direcionada (12 passos)

| # | Passo | Como |
|---|---|---|
| 1 | Identificar a funcionalidade ou o problema | palavras da pessoa, ID (`compras.finalizar`, `IA-079`), rota (`/mercado`), tabela, mensagem de erro |
| 2 | Consultar o catálogo | `npm run context -- "<termo>"` (profundidade 1: metadados, sem código). Se ambíguo, a saída lista "Outras leituras"; consulte pelo ID. Frase da tela ou mensagem de erro: as "Linhas exatas" vêm primeiro. Ponto já localizado: `npm run context -- arquivo.tsx:123` (compacto). Ausência de ligação não é prova: confirme com `rg -n` |
| 3 | Localizar arquivos e símbolos | bloco "Onde ler o código" (arquivo, símbolo e linhas); `npm run context -- <id> --codigo` imprime só os intervalos |
| 4 | Ler as regras do módulo | bloco "Regras" e a página `docs/product/modulos/<módulo>.md`; decisões no bloco 9 |
| 5 | Integrações e dependências | `npm run impact -- <id ou arquivo#Simbolo>` (estática, documentada e por texto, rotuladas); `--profundidade 2` para mais |
| 6 | Ler os trechos necessários | `sed -n 'A,Bp' arquivo` nas linhas indicadas; arquivo inteiro só quando o símbolo é o arquivo |
| 7 | Reproduzir quando possível | teste de unidade (o `npx jest` que o context imprime), a web local (`npx expo start --web`) com os dados de exemplo |
| 8 | Causas indiretas com evidência | `--profundidade 2` (chamadores, citações por texto), `grep -rn` pela mensagem; banco: [banco.md](banco.md) |
| 9 | Testes afetados | bloco de testes do `impact` (diretos e indiretos) |
| 10 | Implementar o autorizado | regras do AGENTS.md; nada de produção, banco ou loja sem o ok do Marcel |
| 11 | Testes direcionados e regressões | `npm run verificar` (plano automático, tipos/lint/Jest quando aplicáveis, docs:check); consultar [testes por impacto](testes-por-impacto.md) e ampliar se o risco exceder a seleção; regressão completa no SHA final funcional |
| 12 | Atualizar a documentação | [manutencao.md](manutencao.md): catálogo no mesmo PR, `npm run docs:gerar`, `npm run docs:check` |

## Gastar poucos tokens no fluxo inteiro
O custo real é o número de chamadas × o contexto relido em cada uma ([economia-de-tokens.md](economia-de-tokens.md), medido).
Junte as chamadas independentes numa resposta, não releia o que já está no contexto, use o modo compacto ou `rg -n` quando a região já é conhecida,
filtre saídas longas na própria chamada, verifique com um `npm run verificar` no fim de cada rodada de mudanças e, depois de duas falhas no mesmo ponto,
leia a causa antes de tentar de novo. Nada disso proíbe ler um arquivo inteiro ou usar subagente quando a tarefa pede; os workflows aplicáveis no SHA final continuam obrigatórios.

## Antes de abrir um arquivo grande
Busque por símbolo, referência, mensagem de erro, caminho ou intervalo de linhas. Os maiores (`banco.tipos.ts` 4,4 mil linhas, `dinheiro/Janelas.tsx` 1,6 mil, `eu/Registrar.tsx` 1,5 mil, `regras/compras.ts` 1,2 mil) quase nunca precisam ser lidos inteiros.

## Limites da análise estática (diga quando valem)
- Rotas em string (`router.push('/x')`), nomes de tabela e RPC em string e propriedades dinâmicas só aparecem como "por texto", sem garantia.
- O esquema versionado e testes estão em supabase/; o estado real de produção pode divergir. Confira [banco.md](banco.md) e valide metadados autorizados; não presuma equivalência nem altere produção sem aprovação.
- Componentes usados só por JSX aparecem como importação, não como chamada.

## Papéis
No Homya 2.0 ChatGPT coordena, implementa e revisa (decisão de 30/11); nos demais escopos preservar os papéis vigentes do AGENTS.md; o GitHub (esta pasta) é a fonte compartilhada. Uma IA que revisa lê os mesmos catálogos e registra divergências como problema (`problemas.yaml`) ou oportunidade (`docs/evolution`), nunca editando a decisão de outra.
