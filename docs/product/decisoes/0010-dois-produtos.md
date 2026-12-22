# ADR 0010: o Homya fica só com a casa e os planos pessoais viram um app separado

- **Estado:** rumo pedido pelo Gus em 22/12/2026 (thread "Separar o Homya e o novo app de planos", DEC-M-230). As escolhas de arquitetura,
  MVP, preço e ordem abaixo são **proposta do Claude**, aguardando o Gus nas decisões 1 a 6. Detalhe em [estrategia-dois-produtos.md](../estrategia-dois-produtos.md).
  Atualização de 22/12: o app novo se chama Nivo e começa como PWA; o texto deste rumo teve o ok do Gus às 09:22Z; a saída do lado pessoal do Homya
  começou na thread "Deixar o Homya 100% para a casa" (no Homya tudo é compartilhado, no Nivo tudo é individual).
  Complementa a [ADR 0009](0009-foco-na-casa.md) (o lado pessoal, que lá "fica como está", agora tem destino).
- **Contexto:** o Homya junta dois produtos: a casa (contas, compras, tarefas divididas) e a vida pessoal (hábitos, dieta, treino, estudo, rotina, planos).
  Uso medido em 22/12: 26 de 36 casas com 1 morador, 2 pessoas usam quase todo dia, 31 hábitos privados de 13 pessoas, 185 tarefas "só eu" de 6 pessoas,
  0 planos pessoais gravados (v183–v188 sem tela). A Mya custou US$ 0,57 em 30 dias (94 pedidos, 62,9 mil tokens de entrada por pedido, sem cache).
- **Decisão (rumo, do Gus):** dois apps independentes, cada um útil sozinho, com integração opcional no futuro. Homya = organização da casa;
  app novo, o Nivo (começa como PWA) = planejador pessoal com Planos e IA no centro.
- **Proposta (do Claude):**
  1. Validar o ciclo do plano com 5 a 10 pessoas antes da fundação do app novo.
  2. Repositório novo; copiar Seda, fila, regras de datas e o motor de IA agora; virar pacote comum quando mudarem pouco.
  3. Projeto Supabase separado (isolamento de dados de saúde e dinheiro, LGPD independente; cerca de US$ 10/mês).
  4. Login independente nos dois, com Google e Apple; integração futura pelo OAuth/MCP que o Homya já tem.
  5. O plano é um documento versionado (contrato `homya.personal-plan`, v183): a IA propõe uma revisão, o código valida, calcula a carga e grava só com o aceite.
  6. A Mya fica no Homya; o app novo tem assistente e identidade próprios sobre o mesmo motor.
  7. O app escolhe o modelo (Haiku no dia a dia, Sonnet para criar e replanejar grande, com cache); sem chave própria do usuário por enquanto.
  8. Preço do Homya: manter a decisão de 12/12 até ter dados das lojas.
- **Alternativas:** monorepo no homya-app (reorganiza o Homya inteiro antes da primeira linha do app novo); mesmo projeto Supabase com esquema separado
  (mais barato, mistura login, cotas e riscos); modo pessoal dentro do Homya (contradiz a independência).
- **Consequências:** nenhuma função pessoal nova no Homya (só correção); nada sai do Homya nem do banco dele até o app novo estar nas lojas; depois,
  convite com exportação e importação consentidas, e só então a aba Pessoal vira "Você na casa" (com o ok do Gus ou do Marcel). Criar repositório,
  projeto Supabase ou domínio novo depende do ok do Gus ou do Marcel.
- **Revisar quando:** a validação da fase 1 terminar, ou se o Homya mostrar que quem mora sozinho só fica pelo lado pessoal.
