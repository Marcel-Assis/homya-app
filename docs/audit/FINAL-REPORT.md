# Parecer final da auditoria de lançamento

24/11/2026 · app novo do Homya (`homya-app`), web em homya.app e builds das lojas.
Documentos: `INVENTORY.md` (o que existe), `COVERAGE.md` (o que foi visto e como), `FINDINGS.md` (44 achados e 10 para manter),
`PROPOSTAS.md` (12 propostas de consultor independente, com três abordagens cada), `BENCHMARK.md`, `DESIGN-SYSTEM.md`, `USER-JOURNEYS.md` (jornadas, integração, 13 personas), `PRE-LAUNCH.md`, `ROADMAP.md`, `PROGRESS.md`.
Prints: 7 PDFs em `evidencias/` (306 telas, cada uma com um código `Exx-nnn` citado nos achados).

## Em uma frase

O Homya está maduro no desenho e na engenharia, mas **não está pronto para as lojas hoje**: há uma quebra em Compras que já acontece em produção,
a recuperação de senha não termina e a ficha das lojas diz o contrário do que o app faz. Os três são pequenos e podem ser resolvidos em poucos dias.

## Maturidade

| Dimensão | Nota (1 a 5) | Por quê |
|---|---|---|
| Usabilidade | 4 | uma pergunta por tela, vazios que ensinam, Desfazer em tudo; Tarefas e Dinheiro com camadas e números que confundem |
| Interface e design system | 4 | tokens com AA testado, régua de espaço, Lucide, tema escuro sólido; pequenas fugas (20 px, sombra fixa) |
| Experiência e microcopy | 4 | linguagem do dia a dia; textos antigos na Ajuda e promessas do Plus sem lastro |
| Interação | 4 | retorno ao concluir, gestos com rolagem primeiro; nativo ainda não conferido no aparelho |
| Acessibilidade | 3 | papéis e rótulos quase completos; letra grande e leitor de tela reais não testados |
| Comportamento e retenção | 3 | anéis, ligas, Dia fechado; sequência sem rede de proteção e sem funil medido |
| Performance percebida | 4 | abre com a cópia do aparelho, fila offline; conexão lenta não simulada |
| Produto e integração | 4 | o diferencial é real: compras viram gasto, rotina organiza o Hoje, remédios viram tarefas |
| Monetização | 2 | Plus bem desenhado no papel, mas sem nenhuma assinatura, web liberada, textos de teste e cancelamento errados, Android com anúncio de exemplo |
| Confiabilidade e operação | 3 | CI forte (936 testes, todas as telas), mas uma quebra passou 3 semanas e o Sentry não mostra erros reais |

## Prontidão comercial

- **Lojas**: bloqueada pelos P0 (F-001, F-002, F-003). Com eles e os P1 resolvidos, pronta.
- **Venda do Plus**: preço de R$ 119,90/ano fica entre o Mobills (R$ 99,90) e o Organizze (R$ 359,90), acima de apps de lista (AnyList US$ 14,99/ano por casa).
  O valor só se sustenta vendendo a integração. Falta decidir a web (F-008).
- **Crescimento**: depende do segundo morador; hoje 10 de 28 casas têm mais de uma pessoa e nada incentiva o convite (F-026).
- **Base atual**: 40 cadastros e 4 pessoas ativas na semana. O lançamento é, na prática, o primeiro contato com o público.

## Diferenciais

1. **Vida pessoal e casa num lugar só**, com um Hoje que junta rotina, tarefas, remédios, contas e compras numa linha do tempo.
2. **Integração de verdade entre módulos**: compra → preço → gasto → plano; dieta → lista; hábito → tarefas; tarefa → pontos → liga.
3. **Funciona sem internet** com Desfazer em tudo: raro em apps brasileiros de casa e finanças.
4. **Liga entre casas pela média por morador**, justa para quem mora sozinho.
5. **Cuidado com acessibilidade e contraste** testado no código.

## Fragilidades

1. Confiabilidade percebida: uma quebra no fluxo mais usado de Compras (F-001) e números de Dinheiro que mudam entre páginas (F-006).
2. Recuperação de acesso incompleta (F-002).
3. Monetização sem validação e com textos que prometem o que não existe (F-007, F-008).
4. Observabilidade: erros sem alerta (F-012) e funil sem medida (F-026).
5. Partes nativas não testadas (letra grande, leitor de tela, compra, push, gestos).

## Oportunidades

1. Plus da casa, anual primeiro (referência Cozi Gold, "uma assinatura cobre a família").
2. Convite do segundo morador como momento central da ativação.
3. Dia livre da sequência (efeito medido pelo Duolingo).
4. Mostrar no Grátis o valor do mês antes de pedir o Plus (Análises do mês abertas).
5. Mensagem de lançamento centrada na integração, não em cada função.

## Visão de consultor independente (seção 15)

Avaliado sem compromisso com as decisões anteriores (do Gus e do próprio Claude), o ponto central é de produto, não de tela:
**o Homya faz coisas demais para o uso que tem**. O banco mostra 526 tarefas em 20 casas, 75 contas, 60 itens de compras,
e quase nada em rotina (0), carro (0), bolsos criados (0), agenda (0), filmes (3) e hábitos de nicho. As propostas de `PROPOSTAS.md` recomendam:

1. **Escolher o centro**: a casa que divide o trabalho (tarefas, compras, contas), com a vida pessoal como camada enxuta (P-01).
2. **Navegação pela intenção**: Hoje · Tarefas · Compras · Dinheiro · Casa, com "Só eu" como filtro (P-02).
3. **Um placar só**, o da casa; liga entre casas só com base grande; moedas e vídeo premiado em pausa (P-03).
4. **Plus da casa, anual em destaque, 14 dias de teste e sem anúncios no lançamento** (P-04).
5. **O Anotar de volta** como entrada universal; com IA, como diferencial do Plus (P-05).
6. **Hoje em três blocos** para quem não vive por horário (P-06); **sem Prévia**, com um próximo passo por vez e o convite em primeiro (P-07).

Essas propostas contrariam decisões registradas no `CLAUDE.md` (menu de 16/11, ligas e moedas de 01/11, anúncios de 01/11, Criar sem texto de 16/11,
Prévia de 31/10, "nenhuma seção tem cor própria"). Cada uma diz a diretriz, o motivo, o benefício e o risco. A amostra é pequena: antes de reconstruir,
5 entrevistas com casas ativas, 5 com quem desistiu, e um teste de página de loja com duas mensagens.

## Revisão adversarial (passada 8)

Cada achado P0 e P1 foi questionado. O que mudou depois da revisão:

| Achado | Pergunta feita | Resultado |
|---|---|---|
| F-001 | É só a fixture? | Não: o mesmo erro está no `client_errors` de produção (14/11) e a condição no código é clara |
| F-002 | Há outra tela de nova senha? | Só a `JanelaSenha` dentro do perfil, que exige estar logado; nada trata o evento de recuperação |
| F-003 | A ficha foi atualizada em outro lugar? | `lojas/ficha.md` é a fonte usada; o texto real nas lojas não foi aberto (pode estar diferente) |
| F-006 | É erro ou filtro? | É filtro escondido: a capa usa Pessoal e Gastos usa Tudo; o número da página Grátis (R$ 4.055,35) pode ser só diferença da fixture: marcado como INVESTIGAR |
| F-008 | Contraria decisão do Gus? | Sim; por isso fica como pergunta com data, não como mudança |
| F-012 | O Sentry pode estar filtrando? | Possível; confiança média |
| F-020 | "Constância" era o problema? | Não: "Constância" é nome de título e etapa da casa; o problema real é "Sequência" com dois sentidos. Rebaixado para P3 |
| F-017 | Tarefas tem valor sob o +? | Não no print; o caso confirmado é Cômodo, Carro, Dieta e Categoria. Texto corrigido |
| F-024 e F-033 | São decisões do Gus? | Sim; ficaram como INVESTIGAR com o motivo |

Limites desta auditoria: tudo foi visto na web, sem internet, com dados de exemplo; nada foi escrito no banco de produção; o comportamento nativo
e a compra real ficaram BLOQUEADOS e estão em `PRE-LAUNCH.md` como roteiro de 15 a 30 minutos no aparelho.

## Recomendação

Não lançar nesta semana. Resolver os 3 P0 (poucos dias), os P1 que são texto e configuração (F-004, F-005, F-007, F-011, F-012) e passar o roteiro no aparelho.
Em paralelo, decidir o centro do produto e a monetização (`PROPOSTAS.md`, P-01 e P-04), porque mudam a ficha da loja e a primeira semana de quem instala.
Com isso, o Homya chega às lojas com um produto mais completo e coeso que a média da categoria, e com a operação pronta para ver o que acontece depois.
