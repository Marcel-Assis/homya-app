# 3.1.3 — Lote 09: Anotações, Listas e Captura

Checkpoint 26/11/2026. Relações temáticas candidatas e cruzamento documental inicial por frente. Não deduplicado, aprovado ou certificado tecnicamente.

## Método e cobertura

[Matriz individual](lote-09-frentes.csv), blob 40f8d0312fdcd733c222dd1c82c9aa8a43a62fb1: 254 primárias (92 AN + 78 CU + 84 LI), 653 secundárias, 254 chaves únicas e 36 frentes com primárias. Cobertura, IDs e unicidade conferidos antes da gravação; releitura e contagem após publicação. [Propostas](../lote-09-propostas.csv) e [frentes](../frentes.csv) preservadas. Classificação manual por título e função central; secundárias são interfaces e sobreposições candidatas, não dependências confirmadas. Listas personalizadas e captura universal são capacidades candidatas; não criar módulos oficiais novos. Ações e prioridades de origem intactas.

## Cruzamento documental inicial por frente

IDs de módulos e integrações conferidos no catálogo oficial main. Integrações por analogia ou transversais não certificam implementação de um fluxo novo.

| Frente | Primárias | Domínios candidatos | Integrações relacionadas | IA/F relacionados | EVO relacionados (seleção) |
|---|---:|---|---|---|---|
| EI01 Captura rápida | 4 | busca, transversal | I33 | IA-097 | EVO-P-05, EVO-IA-097 |
| EI02 Caixa de entrada | 4 | busca, notas | I33 | IA-097 | EVO-P-05 |
| EI03 Criação especializada | 17 | busca, transversal | I33 | IA-097 | EVO-P-05 |
| EI04 Interpretação local | 4 | busca | I33 | IA-097 | EVO-FINALREPOR-007 |
| EI05 Datas, valores e unidades | 8 | busca, compras, dinheiro, agenda | I33 | IA-018 (analogia de unidade) | EVO-IA-018 |
| EI06 Ambiguidades | 3 | busca | I33 | IA-097 | EVO-IA-097 |
| EI07 Revisão e confirmação | 5 | busca, transversal | I33, I27 | IA-067/085 (dedupe) | EVO-P-05, EVO-IA-067 |
| EI08 Processamento em lote | 6 | busca, compras, notas | I33, I29 | IA-078–081/085 | EVO-01COMPRASD-001 |
| EI09 Captura externa | 7 | plataforma, busca, widgets | I33, I38 (analogia de widget) | — | EVO-P-05 |
| EI10 Voz e imagem | 11 | busca, notas, plataforma | I33 | — | — |
| EI11 Notas pessoais e compartilhadas | 4 | notas, casa | I27 | IA-061/077 | EVO-IA-061 |
| EI12 Editor | 16 | notas, design-system | — | IA-062, F-039 | EVO-04AVEICULO-002 |
| EI13 Pastas e etiquetas | 7 | notas, compras | — | IA-082 | — |
| EI14 Favoritos e arquivamento | 7 | notas, compras | I26 | F-028, IA-082 | — |
| EI15 Links entre registros | 22 | notas, transversal | I20, I21, I33 | IA-061/067 | EVO-IA-061/067, EVO-05AINTEGRA-006 |
| EI16 Referências bidirecionais | 2 | notas, busca | I21 (contexto) | IA-067 | EVO-IA-067 |
| EI17 Pesquisa e filtros | 8 | notas, busca, compras | I26 | IA-082/097 | EVO-IA-097 |
| EI18 Pesquisa universal | 2 | busca, notas, transversal | I27 | IA-077/082/097 | EVO-IA-097 |
| EI19 Documentação e anexos | 7 | notas, plataforma, privacidade | I27, I31 | IA-061/068 | EVO-IA-061 |
| EI20 Rascunhos e salvamento | 4 | notas, busca, sync | I29 | IA-062/081 | EVO-IA-062 |
| EI21 Versões e restauração | 3 | notas, sync | I29 | F-027, IA-079 | — |
| EI22 Listas simples e checklists | 8 | notas, compras | I05, I20 (conversão) | IA-067 | EVO-01COMPRASD-001 |
| EI23 Coleções personalizadas | 8 | notas, compras | I26 | — | — |
| EI24 Campos tipados | 14 | notas, compras, transversal | I33 | IA-018 (analogia de unidade) | EVO-IA-018 |
| EI25 Visualizações e ordenação | 10 | notas, compras, personalizacao | I26 | IA-082 | — |
| EI26 Agregações simples | 2 | notas, compras | I05 (contexto financeiro) | IA-018/082 (analogia) | EVO-IA-018 |
| EI27 Modelos | 4 | notas, compras, transversal | I27 | — | — |
| EI28 Instâncias e recorrências | 5 | notas, compras, tarefas | I30 | IA-024/030 (semântica análoga) | EVO-02ATAREFAS-002/008 |
| EI29 Lembretes e vencimentos | 4 | notas, notificacoes, agenda | I30 | IA-062 | EVO-IA-062 |
| EI30 Conversão em ações | 6 | notas, busca, tarefas, compras | I20, I33, I05, I29 | IA-061/067/085 | EVO-IA-061/067 |
| EI31 Colaboração e permissões | 10 | notas, compras, casa, privacidade | I27 | IA-036/061/077, F-027 | EVO-IA-061, EVO-IA-036 |
| EI32 Importação e exportação | 7 | perfil, notas, compras | I31 | IA-068/082 | EVO-04AVEICULO-010, EVO-FINALREPOR-012 |
| EI33 Sincronização e dedupe | 6 | sync, notas, compras, busca | I29 | IA-067/078–081/085, F-027 | EVO-IA-067 |
| EI34 Privacidade e ciclo de vida | 7 | privacidade, notas, busca, compras | I27, I29, I31 | IA-061/077/078, F-028 | EVO-IA-061 |
| EI35 Automação pessoal | 2 | busca, transversal | I33, I29 | IA-067/085 | EVO-P-05 |
| EI36 IA e experimentação | 10 | plataforma, operacao, busca, notas | — | — | EVO-FINALREPOR-014 |

Barras repetem prefixos. Traço = vínculo não atribuído nesta rodada. I33 documenta Anotar do Hoje separando e gravando em vários módulos; não prova cobertura dos 16 destinos CU31–46 ou todos os canais. I20 e I21 são integrações específicas, não autorização para vincular indistintamente qualquer objeto. I38 refere-se a leitura de widgets, não captura externa certificada. F-039 é evidência de cobertura de testes, não falha de editor.

## Conflitos e critérios candidatos

1. **Captura universal:** AN90 e CU01 são candidatos de sobreposição explícita. CU02–14 preservam texto original, momento e origem, escopo particular e identidade; captura não classificada não é erro. Separar entrada pendente, interpretação candidata e registro confirmado. Criação direta especializada não precisa passar por fila de triagem obrigatória. IA-097 é hipótese de produto, não inexistência de busca no app; I33 documenta mecanismo Anotar. Reconciliar com P-05 sem aprovar interface.
2. **Interpretação:** CU15–30, CU47–53. Motor determinístico deve mostrar campos extraídos, lacunas, alternativas e confiança contextual; datas relativas resolvidas com referência temporal/fuso e confirmação. Valores, moeda, unidades e recorrência não inferidos sem base; não transformar texto ambíguo em despesa, tarefa ou medicamento confirmado. Confirmar seleção em lote sem perder itens rejeitados ou pendentes.
3. **Conversões:** AN85/86, CU31–60, LI69–76. Distinguir copiar (objeto independente), vincular (referência estável e política explícita), encaminhar (mudança de estado da captura) e mover (transferência de titularidade/escopo quando autorizada). I20, IA-067: repetir operação não deve criar tarefa duplicada involuntária; definir ID de origem, chave de operação, estado, autoria, cardinalidade, política de propagação e desfazer seletivo. Não propagar edições de checklist automaticamente sem contrato.
4. **Privacidade de origem:** AN54–60, CU58–60, LI63–67, IA-061. Uma nota particular de quem mora sozinho continua particular após conversão e entrada posterior de moradores. Não inferir privacidade pelo número de membros. Conversões, backlinks, busca, índices, notificações, anexos e exportações devem respeitar a autorização do objeto e do trecho de origem. Compartilhar destino não concede acesso à fonte; elevação de visibilidade exige consentimento explícito e revisão do conteúdo. IA-061 consta corrigido, backend bloqueado; não afirmar vazamento confirmado nem segurança certificada.
5. **Identidade e organização:** AN03–16/61–81, LI03–14/42. Pasta, etiqueta, categoria, coleção, filtro salvo e referência não equivalem. Renomear e mover preserva identidade. Backlink não precisa copiar conteúdo; referência a trecho exige comportamento se trecho editado/arquivado. Excluir deve distinguir inexistente, inacessível, arquivado, recuperável e definitivamente removido (F-028); não expor existência de objeto privado.
6. **Editor e anexos:** AN17–46, LI41. Definir escopo suficiente de formatação, Markdown e colagem, sanitização de conteúdo e URLs, limites explícitos e preservação de conteúdo incompatível. Metadado de anexo, referência externa, binário, OCR e transcrição são capacidades diferentes; upload/download com permissões e limites, não compartilhar link público por padrão. Digitalização, áudio e OCR requerem custo, consentimento, segurança e retenção definidos. Não prometer editor equivalente a Notion (EVO-FINALREPOR-014).
7. **Salvamento recuperável:** AN47–53, CU07/08, IA-062/081. Campo inválido de lembrete/vencimento não deve eliminar texto digitado. Rascunho em memória, persistido localmente e confirmado remotamente são estados distintos; exibir falha e permitir recuperação/exportação. Testar navegar aba, fechar app, desligar rede, erro de storage e logout; recuperação precisa estar vinculada à conta correta.
8. **Histórico e concorrência:** AN51–53/57, LI67, F-027, IA-078–081/085. Versão, alteração, autor e conflito distinguíveis; restaurar versão não é apagar mudanças posteriores silenciosamente. Operação em envio não pode ser fundida e descartada como confirmação da nova; manter envelope imutável, escopo de usuário/sessão, idempotência validada e rollback seletivo. F-027 confirmado em parte, não certificação de backend. Tratar anexos e referências com estados próprios.
9. **Listas simples e estruturadas:** LI01–42. Lista, item, campo, valor, tipo, visualização e modelo são objetos diferentes. Checklist simples, wishlist, inventário e coleção sem conclusão obrigatória não compartilham necessariamente semântica de concluído. LI20/30 quantidade exige unidade; LI29 moeda; LI39 pessoa e LI42 referência exigem autorização. Não transformar toda lista em tabela complexa. Compras, Patrimônio, Filmes e Leitura continuam donos dos registros especializados; lista genérica pode referenciar, não substituir regras.
10. **Visualizações e agregações:** LI43–56. Uma visualização não cria cópia de dados; filtros, agrupamento e ordenação mantêm IDs. Soma/média/contagem exigem unidades compatíveis e denominador, dados ausentes distintos de zero e cobertura. Não agregar valores de moedas/unidades diferentes sem conversão definida. IA-082 alerta limite de notas 1000 e outras consultas; tela/cache não representa histórico completo.
11. **Modelos e recorrências:** AN16/84, LI12/25/57–62/83. Modelo reutilizável, instância, duplicação e recorrência são distintos. Reiniciar checklist gera nova ocorrência preservando histórico, não apaga conclusões passadas. Alterar modelo não reescreve instâncias; compartilhar modelo não inclui conteúdo pessoal de instâncias. Reutilizar fundamentos FT01/FT05 e lotes 02–05.
12. **Pesquisa:** AN34/77–81/91, LI14. Pesquisa em nota, busca global autorizada, filtros e pesquisa semântica são capacidades diferentes. Índices atualizados por versão, revogação/exclusão e titular; não retornar snippets, contagens ou backlinks privados a não autorizados. IA-097 trata Criar/busca em contexto específico. Índice parcial exige aviso de cobertura; não presumir busca semântica implementada.
13. **Lembretes:** AN82–84, LI68. Lembrete e vencimento não são sinônimos; recorrência, ocorrência e tarefa derivada exigem identidade e dedupe. Falha de notificação não deve bloquear salvamento do conteúdo principal. Reutilizar I30 e motor temporal; cancelamento em revogação, conclusão e logout.
14. **Portabilidade:** AN87–89, LI77–80, CU71, IA-068/082. Importar com prévia, origem, erros por linha e dedupe; exportar texto, Markdown, CSV, PDF e estrutura são formatos com perdas possíveis, esclarecer metadados/anexos ausentes e escopo autorizado. Exportação não deve usar cache truncado como total. IA-068 confirmado no seletor P1, não revalidado. Excluir dados não equivale a retirar de busca local somente.
15. **Canais e automação:** CU61–78, LI81/82/84, AN91/92. Share sheet, widgets e teclado dependem da plataforma; e-mail, WhatsApp, API e IA exigem autorização, contrato, custo e minimização de dados. Regras pessoais devem mostrar gatilho, ação, escopo, prévia, confirmação e desfazer; evitar executar comandos incorporados em texto importado. Fórmulas avançadas e geração de estruturas não aprovadas; preservar editor e lista básicos sem IA obrigatória.
16. **Comercial:** não condicionar privacidade, correção, acesso essencial a conteúdo próprio ou exportação básica a assinatura. Capacidade de armazenamento, modelos avançados, automação e serviços com custo são hipóteses para avaliação no lote 12. Limites transparentes não devem descartar conteúdo.

## Evidências e limitações

- main: módulos cd939ded5a2c1159ca97825c1e6ee3160fd925ed (38 IDs); integrações b063966a2786e5558323c0e0cfe38908ad23fffd (43 IDs); problemas.yaml 177177463ea79dd8ab9c31d093179556c2930784. IDs oficiais de módulos/integrações relidos nesta rodada.
- main: oportunidades/notas.yaml 011c98e45cf60e2dd352f81e59c4a81308de1765; busca.yaml 5434cb40e70bf6df23b3a78835957d1d40a5c7ba; compras.yaml 39c5158f8a1893c29e5b772e1d85b0308393e47b; referências transversais de lotes anteriores.
- IA-061/077: correção registrada, backend bloqueado; IA-062 P1, IA-067/097 P2 pendentes; IA-068/082 confirmados no seletor P1; IA-078–081 reproduzidos na fila P1; IA-085 investigação pendente; F-027 confirmado em parte, F-039 confirmado estático/manifesto. Estados históricos preservados, não reavaliados.
- Nenhuma nova inspeção de código, execução de testes, verificação RLS, validação de APIs/licenças ou benchmark externo. Cruzamento individual IA/F/EVO, equivalência e revisão semântica pendentes. Nenhuma proposta aprovada.

## Continuidade

1.954/3.002 propostas nominais com primária (1.700 anteriores + 254 novas); 1.048 pendentes. Próximo lote 10: Personalização e experiência global (320 propostas, 40 frentes). Não iniciar 3.2 antes da cobertura e revisão de conflitos. Nenhum código alterado.
