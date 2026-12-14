# O conector (MCP) do Homya: guia vivo, segurança e matriz de capacidades

> Fonte: `supabase/functions/homya-mcp/` (Edge Function `homya-mcp`). Decisão: DEC-M-119 (Gus, 12/12/2026). Banco: v223.
> Módulo: [assistente](modulos/assistente.md). Atualize este arquivo no mesmo PR de qualquer bloco novo ou mudado.

## Para que serve

A pessoa conecta a IA que já usa (ChatGPT, Claude, Gemini, outras) ao Homya pelo endereço `https://homya.app/mcp`. A IA lê e muda o
Homya com **blocos prontos**, sempre com o login da própria pessoa. A Mya (chat do app e, no futuro, o WhatsApp) usa o mesmo motor.

## Como está montado

| Arquivo | O quê |
|---|---|
| `index.ts` | transporte MCP (JSON-RPC sem estado), OAuth do Supabase Auth, flag `homya_2`, escolha da casa, freio por minuto, rota `/chat` da Mya |
| `nucleo.ts` | **camada comum**: catálogo do conector (`FERRAMENTAS_MCP`), conjuntos, nome no lugar do id, aviso de duplicado, páginas e filtros, `fazer_varios`, `trocar_lista`, `ver_registro`, `desfazer`, `chave_pedido` |
| `blocos.ts` / `executar.ts` | os blocos de sempre (validação pura e execução) |
| `modulos-pessoal.ts` | hábito comum, passos da tarefa, planos pessoais, avisos |
| `modulos-casa.ts` | Em casa, bolsos, votações e combinados, cômodos, resumo da semana ou do mês |
| `chat.ts` | a Mya: segue com o catálogo antigo (`FERRAMENTAS`) até um ok separado, por custo |

Ordem de cada chamada: login → flag → freio (120/min) → casa → `executar` do núcleo (chave do pedido → nome vira id → aviso de duplicado
→ caminho de volta → módulo novo ou bloco antigo → filtros e páginas). Nada usa `service_role` no conector.

## Regras de segurança (não quebrar)

- **Login e isolamento:** cada leitura e gravação usa o token da pessoa; o RLS decide casa e pessoa. A casa vem do cabeçalho `x-casa`
  (com duas casas, a IA precisa dizer qual). A busca por nome sempre filtra a casa da chamada; a memória, a dona.
- **Sem acesso livre ao banco:** não existe bloco de SQL, nem bloco genérico de tabela. `fazer_varios` só roda blocos do catálogo.
- **Privado:** o que a IA cria nasce "só minha"; itens "Só eu" de outra pessoa não aparecem (RLS). Nunca sai e-mail nem id de outra pessoa.
- **Saúde (LGPD art. 11, v220):** ciclo e remédio exigem o aceite feito no app (o humor saiu do app e do conector, DEC-M-200); o conector confere antes e nunca aceita pela pessoa.
- **Confirmação:** editar, apagar, pagar e concluir pedem `confirmado=true` depois do sim. Em massa (3 ou mais mudanças numa chamada,
  ou tirar 3 ou mais itens de uma lista) a primeira chamada só devolve a **prévia e um código**; o código muda se a lista mudar e vale
  de 15 a 30 minutos. Não é senha: prova que a pessoa viu aquela lista.
- **Desfazer:** só volta na mesma casa da mudança (com duas casas, nunca volta o plano de uma na outra) e nunca duas vezes.
- **Registro (auditoria):** toda gravação vai para `h2_registro` (sem o texto da conversa; guarda as 200 mais recentes). `ver_registro` mostra.
- **Idempotência:** `chave_pedido` repetida devolve a resposta guardada (24 h). Sem chave, o aviso de duplicado evita a maioria dos repetidos.
- **Freio:** 120 chamadas por minuto por pessoa (`h2_ritmo`).
- **E2EE:** o Homya não cifra de ponta a ponta hoje. O conector não guarda conteúdo novo (o registro tem só um resumo curto, a chave guarda
  só o texto da resposta por 24 h). Se um dia houver campo cifrado no aparelho, o conector deve tratá-lo como opaco (sem ler nem buscar).
- **Segredos:** nenhum. O Worker só repassa; a `service_role` só aparece na rota `/chat` para o livro de custo.

## Economia de tokens

A lista completa tem 100 blocos (perto de 30 mil tokens por conversa). Para gastar menos, conecte com um conjunto:

| Endereço | Blocos | Tokens (aprox.) |
|---|---|---|
| `https://homya.app/mcp` | todos (100) | 29.600 |
| `https://homya.app/mcp?conjunto=essencial` | 29 (dia, tarefas, agenda, compras, anotações, contas, gasto) | 9.000 |
| `?conjunto=casa` | 42 | 11.900 |
| `?conjunto=financas` | 34 | 10.600 |
| `?conjunto=pessoal` | 38 | 11.400 |
| `?conjunto=casa,financas` | junta os dois | |

Também economiza: `fazer_varios` (uma chamada no lugar de 20), nome no lugar do id (sem a chamada de "ver" antes) e páginas.

## Atualizar a integração no ChatGPT

Depois que a função nova for publicada:

1. Abra [chatgpt.com/plugins](https://chatgpt.com/plugins) (no computador).
2. Abra a conexão do Homya e toque em **Refresh** (Atualizar). A lista de ferramentas deve mostrar as novas (por exemplo `fazer_varios`).
3. Comece uma **conversa nova** (as conversas antigas guardam a lista velha).
4. Para usar um conjunto menor, crie a conexão de novo com o endereço do conjunto (ex.: `https://homya.app/mcp?conjunto=essencial`).

Se o Refresh não aparecer (conexões publicadas no espaço de trabalho), apague a conexão e crie de novo com o mesmo endereço; o login
pede o ok de novo. No Claude: Configurações › Conectores › Homya › desconectar e conectar (ou só abrir uma conversa nova).

## Matriz de capacidades (para validar na prática)

Legenda: L = ler, C = criar, E = editar, A = apagar, M = em massa (fazer_varios ou bloco de lista). Cada linha tem uma frase para testar.

| Módulo | Blocos | L | C | E | A | M | Frase para testar |
|---|---|---|---|---|---|---|---|
| Dia e período | ver_dia, ver_periodo | ✓ | | | | | "O que tenho hoje e amanhã?" |
| Tarefas | ver_tarefas, criar_tarefa, editar_tarefa, concluir_tarefa, reabrir_tarefa, apagar_tarefa | ✓ | ✓ | ✓ | ✓ | ✓ | "Conclua lavar louça e tirar o lixo" (pelo nome) |
| Passos (subtarefas) | criar/editar_tarefa (passos), marcar_passo | ✓ | ✓ | ✓ | ✓ | | "Marque o passo separar as caixas da mudança" |
| Recorrência e revezamento | criar/editar_tarefa (repetir, quem_faz, revezar), ver_divisao | ✓ | ✓ | ✓ | ✓ | | "Lixo a cada 2 dias revezando eu e Ana" |
| Agenda | criar/editar/apagar_compromisso, ver_periodo | ✓ | ✓ | ✓ | ✓ | ✓ | "Marque 5 consultas em janeiro" (fazer_varios) |
| Compras (mercado) | adicionar_compras, tirar_da_lista, mudar_item_compra, repetir_na_lista, trocar_lista | ✓ | ✓ | ✓ | ✓ | ✓ | "Troque a lista por: arroz, café e ovos" |
| Outras listas | ver/adicionar/tirar_da_outra_lista, trocar_lista | ✓ | ✓ | | ✓ | ✓ | "Limpe os comprados da Farmácia" |
| Em casa (estoque) | ver_em_casa, mudar_em_casa | ✓ | ✓ | ✓ | ✓ | ✓ | "O café acabou" |
| Compras feitas e preços | registrar_compra, apagar_compra, ver_precos | ✓ | ✓ | | ✓ | | "Quanto paguei no leite da última vez?" |
| Anotações | anotar, ver_anotacoes, editar_anotacao, apagar_anotacao | ✓ | ✓ | ✓ | ✓ | ✓ | "Ache minha anotação do wifi" |
| Contas | ver_contas, criar/editar/apagar_conta, pagar_conta, desmarcar_conta | ✓ | ✓ | ✓ | ✓ | ✓ | "Paguei luz, água e internet" (prévia com código) |
| Gastos e entradas | anotar_gasto, editar/apagar_gasto, anotar/editar/apagar_entrada, ver_gastos | ✓ | ✓ | ✓ | ✓ | ✓ | "Anote padaria 12 reais" duas vezes (não duplica) |
| Compra parcelada | anotar_gasto (vezes), apagar_gasto (parcelas: esta, daqui_em_diante, todas) | ✓ | ✓ | | ✓ | ✓ | "Comprei uma TV de 3 mil em 10x" |
| Plano do mês e renda | ver_plano, mudar_plano, ver_renda (com as partes), mudar_renda | ✓ | | ✓ | | | "Limite de 600 no mercado" |
| Acertos | acertar, apagar_acerto | | ✓ | | ✓ | | "Acertei 50 com a Ana" |
| Bolsos | ver_bolsos, mudar_bolso | ✓ | ✓ | ✓ | ✓ | | "Crie o bolso Viagem" (só Plus) |
| Hábitos | ver_habitos, criar_habito, editar/pausar/apagar_habito, registrar_progresso, apagar_registro | ✓ | ✓ | ✓ | ✓ | ✓ | "Crie ler 20 minutos por dia às 21h" |
| Hábito feito junto | ver_habitos (duplas), fazer_junto | ✓ | ✓ | ✓ | ✓ | | "Chame a Ana para beber água junto comigo" |
| Metas e dívidas | ver_metas, criar_meta | ✓ | ✓ | ✓ | ✓ | | "Meta de guardar 3 mil até junho" |
| Treino e dieta | ver_treino_e_dieta, montar_treino, montar_dieta, anotar_treino, anotar_comida | ✓ | ✓ | ✓ | ✓ | | "Comi 2 fatias de pizza" (kcal e macros) |
| Cardápio e receitas | ver_receitas, ver_receita (passos, porções, custo, kcal e macros, o que falta; semana), salvar_receita, por_no_cardapio, apagar_receita, anotar_comida (receita_id) | ✓ | ✓ | ✓ | ✓ | | "Ache uma receita de strogonoff e ponha no jantar de sexta"; "Quanto custa o strogonoff para 8 e o que falta?" |
| Pets | ver_pets, salvar_pet, criar_cuidado_do_pet, cuidado_do_pet_feito, comprei_racao, apagar_pet | ✓ | ✓ | ✓ | ✓ | | "Dei banho na Mel, 60 reais" |
| Rotina e escala | ver_rotina, montar_escala, mudar_dia_da_rotina, pausar_dias | ✓ | ✓ | ✓ | | | "Trabalho 12x36 a partir de segunda" |
| Remédios | ver_remedios, criar/parar/retomar/apagar_remedio | ✓ | ✓ | ✓ | ✓ | | "Vitamina D às 8h" (pede o aceite de saúde no app) |
| Planos pessoais | ver_planos_pessoais, mudar_plano_pessoal | ✓ | | ✓ | ✓ | | "Marque a caminhada de hoje no meu plano" |
| Avisos (notificações) | ver_avisos, mudar_avisos (resumo da manhã e a hora, fechar o dia e a hora, o que a casa faz) | ✓ | | ✓ | | | "Fechar o dia às 20h30 e só os avisos que têm a ver comigo" |
| Carro | ver_carro, abastecer, apagar_abastecimento | ✓ | ✓ | | ✓ | | "Abasteci 200 de gasolina" |
| Filmes, mural | ver/adicionar/marcar/apagar_filme, ver/escrever/apagar_do_mural | ✓ | ✓ | ✓ | ✓ | | "Recado no mural: chego tarde" |
| Votações e combinados | ver_combinados, mudar_votacao | ✓ | ✓ | ✓ | | | "Vote sim para tirar a tarefa X" |
| Cômodos | mudar_comodos, ver_perfil | ✓ | ✓ | ✓ | ✓ | | "Adicione o cômodo Varanda" |
| Estatísticas | ver_resumo, ver_divisao, ver_gastos | ✓ | | | | | "Como foi a casa este mês?" |
| Memória da IA | ver_memoria, lembrar, esquecer | ✓ | ✓ | ✓ | ✓ | | "Lembre que sou vegetariano" |
| Busca | buscar (+ nome no lugar do id) | ✓ | | | | | "Ache tudo sobre dentista" |
| Auditoria | ver_registro, desfazer | ✓ | | | ✓ | | "O que você mudou hoje? Desfaça o último" |

Testes de segurança na prática: pedir algo de outra casa sem dizer qual (a IA deve perguntar), pedir um item "Só eu" de outra pessoa (não
aparece), pedir 3 ou mais exclusões (vem a prévia com código), repetir a mesma criação (não duplica), pedir ciclo sem o aceite (manda ao app).

**Fora, de propósito:** convidar e tirar morador, dividir conta entre pessoas pela IA, nota fiscal, aparência, senha, conta e cobrança;
pedir combinado e a votação do desafio (fora de vista pela DEC-M-035); lembretes dos planos pessoais (a tela saiu do app); ver se o
aparelho recebe push (só o servidor lê).

## Testes

- `__tests__/mcp-nucleo.test.ts` (camada comum, isolamento, prévia em massa, chave, desfazer), `__tests__/mcp-pessoal.test.ts`,
  `__tests__/mcp-casa.test.ts`, `__tests__/mcp-novidades.test.ts` (Comi isto, duplas, parcelado, deixada, renda em partes, blocos na Mya), `__tests__/mcp-receitas.test.ts` (receitas completas e a paridade das contas do cardápio com o app), `__tests__/homya2-blocos.test.ts` e `__tests__/h2-chat.test.ts` (regressão dos blocos de sempre e da Mya).
- Banco: `supabase/tests/116_h2_conector_ampliado.test.sql` (v223) e `111_homya2_registro.test.sql`.
- Tipos da função: `deno check index.ts` numa cópia (veja [economia-de-tokens.md](economia-de-tokens.md) e a nota do módulo).

## Próximos passos

- Feito em 13/12/2026 (DEC-M-167): a Mya usa os blocos dos módulos (menos fazer_varios e desfazer, que o cartão já faz). Falta o WhatsApp,
  que segue o piloto próprio.
- Desfazer no cartão da Mya para os blocos dos módulos (hoje só os blocos de blocos.ts têm caminho de volta).
- Abrir o conector para além da flag `homya_2` quando a matriz estiver validada.
