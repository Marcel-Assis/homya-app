# Carro (`carro`)

> Gerado por `npm run docs:gerar` a partir de [modulos.yaml](../catalogos/modulos.yaml), dos catálogos e do índice do código (main conferida: 35ebd24). Só o trecho "Notas" é escrito à mão.

Palavras que levam aqui: carro, moto, veículo, abastecer, abastecimento, combustível, gasolina, etanol, km por litro, manutenção, ipva, seguro, recarga, kwh. Consulta rápida: `npm run context -- carro`.

## Notas (escritas à mão)

<!-- manual -->
_Sem notas escritas à mão ainda. O que vale a pena dizer aqui: o porquê das regras, o que costuma dar errado, o que a pessoa espera._
<!-- /manual -->

## Funcionalidades (7)

Catálogo: [carro.yaml](../catalogos/funcionalidades/carro.yaml). Estado = o que existe no código; validação = o que comprova.

| ID | Nome | Onde | Estado | Plano / plataforma |
|---|---|---|---|---|
| `carro` | Carro ou moto | Dinheiro › Carro (/carro) | implementada | todos |
| · `carro.abastecer` | Abastecer | + › Abastecer; /carro | implementada | todos |
| · `carro.cadastrar` | Cadastrar o carro em etapas | — | implementada | todos |
| · `carro.etanol` | Etanol ou gasolina | — | implementada | todos |
| · `carro.gastos` | Gastos que se repetem (revisão, IPVA, seguro, troca de óleo) | — | implementada | todos |
| · `carro.km` | Anotar km | — | implementada | todos |
| · `carro.verba` | Verba do combustível | — | implementada | todos |

### O que cada uma faz

- **Carro ou moto** (`carro`): Verba do combustível em litros, kWh ou reais, abastecimentos, km por litro, etanol × gasolina e gastos que se repetem. _Também: veículo, veiculos, moto, combustível._
- **Abastecer** (`carro.abastecer`): Registra litros ou kWh, preço e quilometragem. Calcula o consumo e o que sobra da verba. _Também: abastecimento, posto, recarga elétrica._
- **Cadastrar o carro em etapas** (`carro.cadastrar`): Nome, tipo (combustão, flex, elétrico), km do painel, verba e gastos sugeridos.
- **Etanol ou gasolina** (`carro.etanol`): Compara pela relação de preço e pelo km por litro do próprio carro.
- **Gastos que se repetem (revisão, IPVA, seguro, troca de óleo)** (`carro.gastos`): Cada gasto com período por data ou por km; o vencido aparece no Hoje e em Dinheiro.

### Regras

Estado das regras das 7 funcionalidades: 1 nos-filhos, 1 lido-no-codigo, 5 nao-verificado (critérios em [cobertura-semantica.md](../../controle/cobertura-semantica.md)).

- O cálculo usa os litros dos abastecimentos entre dois tanques cheios com km e inclui os litros do fechamento. Trechos com diferentes combustíveis registrados ficam fora da média. (`carro.abastecer`; evidência: `src/dados/regras/carro.ts#kmPorLitro`)

## Integrações (2)

| ID | De → para | Estado | Como |
|---|---|---|---|
| `I17` | carro → dinheiro | existente | Abastecimentos e gastos do carro entram no mês (carroNoMes); o gasto vencido aparece no Hoje e "feito" grava pelo carroFeito. |
| `I18` | carro → tarefas | existente | proximaVez e carroVence calculam o próximo gasto por data ou km estimado; o Hoje mostra o que venceu (carroNoHoje). Não cria tarefa sozinho. |

## Código (6 arquivos, 1666 linhas)

Leia só o trecho: as linhas de cada símbolo estão no índice (`npm run context -- <arquivo>`).

| Arquivo | Linhas | Resumo | Símbolos exportados |
|---|---|---|---|
| `src/components/dinheiro/Carro.tsx` | 635 | As janelas do carro (js/carro.js do PWA): | JanelaCadastro, JanelaAbastecer, Abastecer, JanelaVerba, JanelaKm, JanelaItem |
| `src/dados/regras/carro.ts` | 311 | O carro em Dinheiro, sem tela (js/carro.js do PWA): | carroDe, logs, historico, itensDo, valorDoItem, kmAgora, proximaVez, carroVence, carroNoMes, COMBUSTIVEIS, unidade, palavraUnidade, nomeCombustivel, PERIODOS, … |
| `src/app/(abas)/carro.tsx` | 275 | O carro (ou a moto), aberto pelo atalho Carro do Dinheiro (a janela do carro em js/carro.js do PWA). | CarroTela |
| `src/components/dinheiro/CadastrarCarro.tsx` | 234 | "Cadastrar o carro" (Gus, 31/10): | CadastrarCarro |
| `src/dados/carro.ts` | 160 | As gravações do carro (js/carro.js do PWA): | useCarro |
| `src/dados/regras/cadastrarCarro.ts` | 51 | "Cadastrar o carro" (Gus, 31/10): | ETAPAS_DO_CARRO, SUGESTOES_VERBA, gastosSugeridos, GASTOS_MARCADOS, nomeDoCarro, kmDoPainel, verbaDigitada, itemDoGasto, outraEtapaDoCarro |

## Banco (o que o código deste módulo lê e grava)

Tabelas: `car_items` (exclui, insere), `cars` (exclui, insere), `fuel_logs` (exclui, insere).

Regras de linha (RLS), gatilhos e agendamentos: [banco.md](../banco.md).

## Testes

`__tests__/cadastrar-carro.test.ts`, `__tests__/carro.test.ts`, `__tests__/dinheiro.test.ts`, `__tests__/ligacoes.test.tsx`. Rodar: `npx jest __tests__/cadastrar-carro.test.ts __tests__/carro.test.ts __tests__/dinheiro.test.ts __tests__/ligacoes.test.tsx`.

## Problemas conhecidos (3, das auditorias de 24/11)

Estado na main conferido em 35ebd24. Validação = resultado do Codex (FINDING-RESULTS). Nada aqui foi corrigido por esta documentação.

| ID | Prioridade | Estado | Validação | Resumo |
|---|---|---|---|---|
| `IA-058` | P1 | aberto | Limitado ao algoritmo · investigação | IA-058 — P1 investigação, alta no trecho — regras/carro.ts 214–233: kmPorLitro adiciona quantidade do abastecimento final, mas não seu combustível ao conjunto … |
| `IA-059` | P1 | aberto | Pendente | IA-059 — P1, alta — dados/dinheiro.ts 669–684 carroFeito slice(-200) remove gastos antigos; dados/carro.ts 58–77 excluirCarro remove todos fuel_logs/car_items … |
| `IA-066` | P2 | aberto | Pendente | IA-066 — P2, alta — regras/carro.ts 46,101–129 e 199–209 usa primeiro veículo ativo e converte orçamento em litros pelo último preço; orçamento variável em rea… |

## Oportunidades de evolução (5)

Estados: em análise 5. Nada aqui está aprovado só por estar listado. Arquivo: [carro.yaml](../../evolution/oportunidades/carro.yaml).

- `EVO-04AVEICULO-003` [em análise] Veículos: carro/moto, abastecimento, recarga, preço, tanque cheio, km, manutenção por prazo/km, previsão,…
- `EVO-IA-058` [em análise; P1] Resolver IA-058: regras/carro.ts 214–233: kmPorLitro adiciona quantidade do abastecimento final, mas não seu combustível ao conjunto…
- `EVO-IA-059` [em análise; P1] Resolver IA-059: dados/dinheiro.ts 669–684 carroFeito slice(-200) remove gastos antigos; dados/carro.ts 58–77 excluirCarro remove todos…
- `EVO-IA-066` [em análise; P2] Resolver IA-066: regras/carro.ts 46,101–129 e 199–209 usa primeiro veículo ativo e converte orçamento em litros pelo último preço;…
- `EVO-INT-I17` [em análise] Integração I17: Carro → dinheiro/previsão
