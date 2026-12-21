# Saúde (sono, água, ciclo, jejum, parar de, respirar, peso) (`habitos.saude`)

> Gerado por `npm run docs:gerar` a partir de [modulos.yaml](../catalogos/modulos.yaml), dos catálogos e do índice do código (main conferida: 35ebd24). Só o trecho "Notas" é escrito à mão.

Palavras que levam aqui: sono, dormir, água, copo, hidratação, humor, ciclo, menstruação, menstrual, período fértil, jejum, parar de fumar, parar de, cigarro, respirar, meditação, respiração, peso, medidas, corpo, sleep, water, mood, cycle, fast, quit, calm. Consulta rápida: `npm run context -- habitos.saude`.

## Notas (escritas à mão)

<!-- manual -->
_Sem notas escritas à mão ainda. O que vale a pena dizer aqui: o porquê das regras, o que costuma dar errado, o que a pessoa espera._
<!-- /manual -->

## Funcionalidades (7)

Catálogo: [habitos.yaml](../catalogos/funcionalidades/habitos.yaml). Estado = o que existe no código; validação = o que comprova.

| ID | Nome | Onde | Estado | Plano / plataforma |
|---|---|---|---|---|
| · `habitos.saude.agua` | Beber água | — | implementada | todos |
| · `habitos.saude.ciclo` | Ciclo menstrual | — | implementada | todos |
| · `habitos.saude.humor` | Humor | — | removida | todos |
| · `habitos.saude.jejum` | Jejum intermitente | — | implementada | todos |
| · `habitos.saude.parar` | Parar de… | — | implementada | todos |
| · `habitos.saude.respirar` | Respirar | — | implementada | todos |
| · `habitos.saude.sono` | Sono | — | implementada | todos |

### O que cada uma faz

- **Humor** (`habitos.saude.humor`): Saiu do app (Gus 14/12/2026, DEC-M-200): a linha "Como você está hoje?", as carinhas, a página do humor (Diário e Evolução), o tipo Humor ao criar hábito e o humor no conector da Mya. Os hábitos e registros de humor antigos ficam no banco, mas o app e a Mya não os leem mais (SAIU_DO_APP). O humor da Mya (Energia da Mya) é outra coisa e fica.

### Regras

Estado das regras das 7 funcionalidades: 7 lido-no-codigo (critérios em [cobertura-semantica.md](../../controle/cobertura-semantica.md)).

- O padrão é copo de 250 ml e lembrete a cada 120 minutos entre 8h e 22h. (`habitos.saude.agua`; evidência: `src/dados/regras/habitos/agua.ts#AGUA`)
- Ao escrever o peso no formulário, a meta do dia vira 35 ml por kg, de 250 em 250 ml, até 6 L; o peso vem pronto do corpo da dieta da pessoa, se ela já deu. (`habitos.saude.agua`; evidência: `src/dados/regras/habitos/agua.ts#sugestaoAgua`)
- "Outro" na meta e no copo abre um campo livre; a meta aceita litros (2,7) ou ml (2700): até 20 conta como litros. (`habitos.saude.agua`; evidência: `src/dados/regras/habitos/agua.ts#mlDoTexto`)
- O dia é a soma dos copos num registro por pessoa por dia. (`habitos.saude.agua`; evidência: `src/dados/regras/habitos/agua.ts#aguaDoDia`)
- A previsão do ciclo sempre vem com o aviso de que é estimativa e não é método para evitar gravidez. (`habitos.saude.ciclo`; evidência: `src/dados/regras/habitos/ciclo.ts#AVISO_CICLO`)
- O app não lê os hábitos de humor (kind mood) nem os registros deles: somem das listas, das análises, do Resumo, do Hoje, dos widgets e do limite do Grátis. Nada é apagado no banco. (`habitos.saude.humor`; evidência: `src/dados/regras/habitos/base.ts#vaiEmHabitos`)
- As horas de jejum contam desde o começo marcado; antes do começo, não está em jejum. A meta vale de 8 a 72 horas (fora disso, 16). (`habitos.saude.jejum`; evidência: `src/dados/regras/habitos/jejum.ts#emJejum`)
- Dias sem conta desde o começo ou desde a última recaída; o dia da recaída não conta. (`habitos.saude.parar`; evidência: `src/dados/regras/habitos/parar.ts#diasSem`)
- A economia é o custo por dia vezes os dias sem desde o começo (sem os dias de recaída), menos o que já foi para o objetivo. (`habitos.saude.parar`; evidência: `src/dados/regras/habitos/parar.ts#economia`)
- A respiração guiada é inspire 4 s, segure 2 s, solte 6 s, em ciclo, pelo relógio. (`habitos.saude.respirar`; evidência: `src/dados/regras/habitos/respirar.ts#fase`)
- O hábito pronto é respirar ou meditar, 5 minutos por padrão; cada sessão terminada soma 1 no registro do dia. (`habitos.saude.respirar`; evidência: `src/dados/regras/habitos/respirar.ts#CALMA`)
- A dívida de sono é o que faltou para o alvo nas noites anotadas dos últimos 14 dias; a noite a mais não paga a que faltou. (`habitos.saude.sono`; evidência: `src/dados/regras/habitos/sono.ts#dividaDeSono`)

## Integrações (2)

| ID | De → para | Estado | Como |
|---|---|---|---|
| `I15` | habitos.saude → habitos.saude | removida | Saiu com o humor (DEC-M-200). Era: o diário de humor mostrava o que pesou no dia, com sono e água da própria pessoa. |
| `I23` | habitos.saude → dinheiro | existente | O hábito "Parar de…" calcula a economia potencial (economia) só na tela do hábito; não lança nada em Dinheiro. |

## Código (9 arquivos, 976 linhas)

Leia só o trecho: as linhas de cada símbolo estão no índice (`npm run context -- <arquivo>`).

| Arquivo | Linhas | Resumo | Símbolos exportados |
|---|---|---|---|
| `src/dados/regras/habitos/ciclo.ts` | 231 | Ciclo menstrual (js/ciclo.js, kind 'cycle', sempre "Só eu"): | CICLO, FLUXOS, SINTOMAS, HUMORES_CICLO, MUCOS, CONTRACEPTIVOS, AVISO_CICLO, cfgCiclo, meusDias, diaDoCiclo, nomeDoSintoma, listaDeSintomas, contraceptivoDoDia,… |
| `src/components/eu/Respirar.tsx` | 142 | Respirar agora (js/calma.js do PWA): | Respirar |
| `src/dados/regras/habitos/sono.ts` | 130 | Sono (js/goals-sleep.js): | PEGAR_NO_SONO, ACORDOU, DIAS_SONO, horasDeSono, planoSono, sonoDe, noite, atraso, noHorario, noiteDeHoje, sonoPendente, progressoSono, dicaSono, AJUDAS_SONO, n… |
| `src/dados/regras/habitos/jejum.ts` | 129 | Jejum intermitente (Gus, 25/10; como o Zero e o Fastic): | JEJUM, JANELAS, cfgJejum, emJejum, horasTexto, terminaAs, jejumEncerrado, diasBatidos, ultimosJejuns, ETAPAS_JEJUM, etapaDoJejum, horaDaEtapa, evolucaoJejum |
| `src/dados/regras/habitos/parar.ts` | 100 | Parar de… (como o QuitNow e os hábitos ao contrário do Streaks): | PARAR, cfgParar, inicioParar, recaidas, diasSem, recorde, economia, MARCOS, rotuloDoMarco, proximoMarco, marcoDeHoje, assuntoDoParar, cartaoDoMarco |
| `src/dados/regras/habitos/respirar.ts` | 73 |  | PASSOS, ATERRAR, fase, relogio, CALMA, MODOS_CALMA, sessoesHoje, frequencia, sessoes, nomeCalma, cfgCalma |
| `src/components/eu/PaginaSono.tsx` | 72 | O sono na página do hábito (Sleep Cycle, Rise, o Saúde do iPhone): | SemanaDeSono, EvolucaoSono |
| `src/dados/regras/habitos/agua.ts` | 71 | Água (js/goals-kits.js): | AGUA, ml, aguaDoDia, seguidosAgua, lembreteAgua, sugestaoAgua, litros, mlDoTexto, pesoConhecido, comHora |
| `src/dados/regras/habitos/corpo.ts` | 28 | O corpo da dieta e o alvo de kcal (escrito pela pessoa em cfg.kt ou calculado pelo corpo e pelo objetivo). | OBJETIVOS, SEXOS, corpoDe, alvoCalculado, alvoKcal |

## Testes

`__tests__/agua-peso.test.ts`, `__tests__/analise-detalhes.test.ts`, `__tests__/jejum.test.ts`, `__tests__/mcp-mais.test.ts`, `__tests__/metricas-do-assunto.test.ts`, `__tests__/parar.test.ts`, `__tests__/sono-pagina.test.ts`. Rodar: `npx jest __tests__/agua-peso.test.ts __tests__/analise-detalhes.test.ts __tests__/jejum.test.ts __tests__/mcp-mais.test.ts __tests__/metricas-do-assunto.test.ts __tests__/parar.test.ts __tests__/sono-pagina.test.ts`.

## Problemas conhecidos (6, das auditorias de 24/11)

Estado na main conferido em 35ebd24. Validação = resultado do Codex (FINDING-RESULTS). Nada aqui foi corrigido por esta documentação.

| ID | Prioridade | Estado | Validação | Resumo |
|---|---|---|---|---|
| `IA-052` | P1 | obsoleto | Pendente | IA-052 — P1, alta — humor.ts 24–49 agrupa ausência de sono anotado como fora do horário; água ausente vira 0 via agua.ts 9. Comparação com só 2 observações por… |
| `IA-053` | P1 | aberto | Pendente | IA-053 — P1, alta — sono.ts 41–55 limita pedido de registro no Hoje a 04h–14h independente do horário planejado; usa entradasDe sem filtro de usuário e noHorar… |
| `IA-056` | P1 | aberto | Pendente | IA-056 — P1, risco de produto — ciclo.ts 110–158 estima ovulação 14 dias antes da próxima previsão e janela fixa, calcula com poucos ciclos e exclui gaps fora … |
| `IA-046` | P2 | aberto | Pendente | IA-046 P2 (qualidade da informação): sono.ts 8/17–29 assume latência fixa de 15 min ao calcular sono de horários. Estimativa válida como default, mas não equiv… |
| `IA-055` | P2 | aberto | Pendente | IA-055 — P2, alta — jejum.ts 33–39 rotula todo término fora de hoje como amanhã; janelas >24h ou já vencidas tornam mensagem imprecisa; diasBatidos 49–54 usa j… |
| `IA-057` | P2 | aberto | Pendente | IA-057 — P2, média — parar.ts 45–49 calcula dias sem x custo atual menos saved, não é saldo financeiro real, mudanças no custo recalculam passado e várias reca… |

## Oportunidades de evolução (20)

Estados: em análise 19, rejeitada 1. Nada aqui está aprovado só por estar listado. Arquivo: [habitos.saude.yaml](../../evolution/oportunidades/habitos.saude.yaml).

- `EVO-03AHABITOS-005` [em análise] Saúde
- `EVO-03AHABITOS-010` [em análise] Testes sintéticos: biblioteca >60, dois livros/dia, duas corridas com tempo parcial, duas sessões mesmo…
- `EVO-03BSAUDESO-001` [em análise] Medicamentos
- `EVO-03BSAUDESO-002` [em análise] Respiração
- `EVO-03BSAUDESO-003` [em análise] Jejum
- `EVO-03BSAUDESO-004` [em análise] - Segurança: https://my.clevelandclinic.org/health/articles/24058-autophagy ;…
- `EVO-03BSAUDESO-005` [em análise] Rotina → horários relativos ao despertar → sono/água/atividade; nunca alterar horários de medicamento…
- `EVO-03BSAUDESO-006` [em análise] Free: segurança, lembrete essencial, dados históricos próprios/exportação básica, privacidade, correção,…
- `EVO-03BSAUDESO-007` [em análise; P0] P1 IA-048/049/051/052/053/056, P0 condicional IA-050. Testar tratamento sem ocorrência, alteração de horário…
- `EVO-CFINDINGS-001` [em análise; P0] **Prioridades**: P0 impede o lançamento · P1 resolver antes de lançar · P2 logo depois (primeiras semanas) ·…
- `EVO-IA-046` [em análise; P2] Resolver IA-046: IA-046 P2 (qualidade da informação): sono.ts 8/17–29 assume latência fixa de 15 min ao calcular sono de horários.…
- `EVO-IA-052` [rejeitada; P1] Resolver IA-052: humor.ts 24–49 agrupa ausência de sono anotado como fora do horário; água ausente vira 0 via agua.ts 9. Comparação com…
- … +8 (veja o arquivo)

## Decisões do proprietário (1)

Decisão tem dono e data e pode ser revista com evidência (pelo proprietário).

- `DEC-M-074` Gus, 10/12/2026: A meta de água pelo peso volta ao formulário de Beber água: o campo "Seu peso (kg)" escolhe a meta sozinho (35 ml por kg, por exemplo 72 kg dá 2,5 L), e o peso já dado na Dieta vem pronto. "Quanto por dia" e "Tamanho do copo" ganham um Out… (thread "Trazer de volta a meta de água pelo peso" (projeto Homya), "ok" do Gus às 11:07Z aos prints (project-files/agua-pelo-peso), PR #431)
