/* Ajuda, "Como faço…" e Novidades do app novo (help.js, guide.js e o CHANGELOG do PWA, com textos próprios: os do PWA apontam para
   abas que aqui não existem). Os avisos da equipe (announcements) e as respostas às sugestões (feedback) são do banco e valem nos dois.
   A busca é a do PWA (bWords e bHas de js/busca.js): cada palavra, em qualquer ordem, sem acento e sem as palavras de ligação. */

/* ---------- a busca ---------- */
const LIGA = new Set(
  'a o as os e de do da dos das um uma uns umas no na nos nas em para pra por com que como faco fazer onde fica ficam qual quais eu meu minha meus minhas posso dar da se ao'.split(' '),
);
/* o que a pessoa escreve × a palavra do Homya */
const SINONIMOS: Record<string, string> = {
  apagar: 'excluir',
  deletar: 'excluir',
  remover: 'excluir',
  tirar: 'excluir',
  cor: 'aparencia',
  tema: 'aparencia',
  escuro: 'aparencia',
  objetivo: 'habito',
  meta: 'habito',
  chamar: 'convidar',
  convite: 'convidar',
  agenda: 'calendario',
  google: 'calendario',
  iphone: 'calendario',
  senha: 'senha',
  mercado: 'compras',
  lista: 'compras',
  conta: 'conta',
  boleto: 'conta',
  gasto: 'gasto',
  despesa: 'gasto',
};
export const normalizar = (s: string) =>
  s
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[^a-z0-9 ]+/g, ' ');
export const palavras = (q: string) =>
  normalizar(q)
    .split(/\s+/)
    .filter(w => w && !LIGA.has(w));
const tokens = (texto: string) => normalizar(texto).split(/\s+/).filter(Boolean);
/* pelo começo da palavra; a longa vale pela raiz (5 letras: "excluo" acha "excluir", "desligar" acha "desligado") */
const casa = (w: string, k: string) => k.startsWith(w) || (w.length > 5 && k.startsWith(w.slice(0, 5)));
const tem = (w: string, toks: string[]) => {
  const s = SINONIMOS[w];
  return toks.some(k => casa(w, k) || (!!s && casa(s, k)));
};
/* todas as palavras da busca aparecem no texto (pelo começo da palavra) */
export function acha(q: string, texto: string) {
  const ws = palavras(q);
  if (!ws.length) return false;
  const toks = tokens(texto);
  return ws.every(w => tem(w, toks));
}

/* ---------- "Como faço…": o caminho até lá e o toque que abre ---------- */
export type Ir = '/' | '/eu' | '/voce' | '/casa' | '/casa?abrir=convite' | '/financas' | '/compras' | '/tarefas' | '/carro' | '/historico' | '/analises' | '/eu/ajustes' | '/eu/personalizar' | '/eu/ajustes/pausa' | '/eu/ajustes/avisos' | '/eu/aparencia' | '/eu/mya' | '/eu/casas' | '/pedir' | '/compras/ritmo' | '/compras/cardapio' | '/casa/pets';
/* soComIA: só aparece para quem tem a IA do Homya liberada (a flag homya_2, enquanto está em testes) */
export type ComoFaco = { id: string; t: string; onde: string; passos: string; ir?: Ir; kw?: string; soComIA?: boolean };

export const COMO_FACO: ComoFaco[] = [
  { id: 'pedir', t: 'Pedir à Mya por frase', onde: 'o campo da Mya ("Mya, ..."), no alto de cada aba', passos: 'Toque no campo e escreva como falaria: "põe leite e pão na lista", "monta uma rotina de limpeza para a semana", "quais contas vencem até sexta?". A Mya responde curto e, quando é para mudar algo, mostra um cartão: nada muda até você tocar em Aplicar, e depois ainda dá para Desfazer. Mudou de ideia enquanto ela responde? Toque no quadrado no lugar do enviar para parar; pedido parado não conta no seu uso do mês.', ir: '/pedir', kw: 'ia inteligencia artificial assistente chat conversar perguntar pedir frase montar rotina estrategia duvida parar stop interromper', soComIA: true },
  { id: 'pedirduvida', t: 'Tirar uma dúvida ou montar uma estratégia com a Mya', onde: 'o campo da Mya ("Mya, ..."), no alto de cada aba', passos: 'Toque no campo e pergunte do seu jeito ("como eu crio o hábito de ler?", "como dividir as tarefas da casa?"). A Mya olha o que já está no seu Homya, pesquisa na web quando precisa de algo atual (as fontes ficam embaixo da resposta), explica em poucas frases e sugere um começo pronto para aplicar. Os botões embaixo da resposta são os próximos pedidos: é só tocar.', ir: '/pedir', kw: 'ia duvida ajuda estrategia plano organizar habito sugestao conselho', soComIA: true },
  { id: 'anotar', t: 'Criar uma tarefa, compra, gasto ou anotação', onde: 'o + redondo, logo acima do menu', passos: 'Toque no + e já escreva: a janela Adicionar abre com o teclado. No alto, escolha Tarefa, Gasto ou Compra; toque nas pílulas (dia, quem faz, tipo) e em Salvar. Para os outros (agenda, hábito, remédio, conta…), toque em Mais, embaixo. Mais detalhes abre a janela completa.', ir: '/', kw: 'criar novo adicionar' },
  { id: 'tarefas', t: 'Ver todas as minhas tarefas', onde: 'Casa › Tarefas › Ver todas', passos: 'O Hoje mostra as suas de hoje e de amanhã. Para ver todas, na Casa, em Tarefas, toque em Ver todas: ali ficam as de todos, por Lista, Semana ou Mês.', ir: '/tarefas', kw: 'aba lista afazeres semana mes calendario' },
  { id: 'avaliar', t: 'Avaliar o Homya na loja', onde: 'Ajustes', passos: 'Toque na sua foto, no alto, e em Avaliar o Homya. A loja do seu celular abre para você dar as estrelas e escrever.', ir: '/voce', kw: 'avaliacao estrelas nota review app store play store recomendar' },
  { id: 'concluir', t: 'Marcar uma tarefa como feita', onde: 'Hoje', passos: 'No Hoje, toque no círculo da linha. Errou? Toque em Desfazer no aviso que aparece embaixo.', ir: '/', kw: 'feito concluir terminar' },
  { id: 'fechardia', t: 'Fechar o dia', onde: 'Hoje, no cartão Seu dia (depois das 20h)', passos: 'À noite, se sobrou algo de hoje, toque em Fechar o dia no cartão (ou no aviso das 21h). Marque o que você fez; o que ficar sem marcar vai para amanhã. O cartão fecha com as barras completas. A hora do aviso muda em Ajustes › Avisos.', ir: '/', kw: 'fechar dia noite encerrar terminar amanha barras resumo' },
  { id: 'resumomanha', t: 'Mudar a hora do resumo da manhã', onde: 'Ajustes › Avisos › Seu dia', passos: 'O resumo da manhã vem ligado. Em Ajustes › Avisos, na parte Seu dia, escolha a hora (das 6h às 10h) ou desligue. Ali também ficam o Fechar o dia e O que a casa faz: só o que tem a ver com você, tudo ou nada.', ir: '/eu/ajustes/avisos', kw: 'resumo manha bom dia hora aviso notificacao casa pagou comprou' },
  { id: 'pagar', t: 'Pagar uma conta', onde: 'Hoje ou Finanças', passos: 'No Hoje, toque no círculo da conta que vence. Em Finanças, abra a conta e toque em Pagar.', ir: '/financas', kw: 'paguei boleto' },
  { id: 'montarcasa', t: 'Montar a casa de uma vez', onde: 'Casa', passos: 'Com a Casa sem tarefas, toque em Montar a casa, na capa. Escolha os cômodos, as tarefas de cada um e quem faz. Nada fica salvo até Salvar a casa, e o aviso tem Desfazer.', ir: '/casa', kw: 'configurar comecar organizar comodos tarefas faxina limpeza primeira vez rodizio' },
  { id: 'cadastrarcarro', t: 'Cadastrar o carro ou a moto', onde: 'Carro', passos: 'Toque em Abrir, aqui embaixo, e em Cadastrar carro ou moto. Em 5 passos: qual é, o km do painel, o limite do combustível, os lembretes (troca de óleo, revisão) e o resumo. Nada fica salvo até Cadastrar, e o aviso tem Desfazer.', ir: '/carro', kw: 'carro moto veiculo cadastrar abastecer combustivel gasolina verba oleo revisao km' },
  { id: 'montarmes', t: 'Montar o meu mês de uma vez', onde: 'Finanças', passos: 'Com Finanças vazio, toque em Montar o seu mês, na capa. Em 5 passos: renda, as contas que chegam todo mês, o valor e o dia de cada uma, quanto gastar no mercado e quanto deve sobrar. Nada fica salvo até Salvar o meu mês, e o aviso tem Desfazer.', ir: '/financas', kw: 'configurar comecar organizar contas fixas renda verba primeira vez' },
  { id: 'novaconta', t: 'Cadastrar uma conta do mês', onde: 'Finanças', passos: 'Em Finanças, toque em Nova conta: nome, valor, dia do vencimento e se repete todo mês.', ir: '/financas', kw: 'boleto aluguel luz' },
  { id: 'gasto', t: 'Anotar um gasto do dia a dia', onde: 'Finanças', passos: 'Em Finanças, toque em Novo gasto. Também dá pelo +, em Gasto.', ir: '/financas', kw: 'despesa padaria uber' },
  { id: 'lista', t: 'Ver a lista de compras', onde: 'Compras', passos: 'Toque em Compras, no menu de baixo. O campo Anotar item fica logo abaixo do cartão Para comprar; no mercado, toque em Começar compra.', ir: '/compras', kw: 'mercado comprar' },
  { id: 'mercado', t: 'Fazer a compra no mercado', onde: 'Compras › Começar compra', passos: 'Em Compras, toque em Começar compra, no cartão Para comprar. O círculo põe no carrinho e pergunta o preço; o nome também abre o preço. No fim, toque em Finalizar.', ir: '/compras', kw: 'carrinho finalizar preco' },
  { id: 'cardapio', t: 'Montar o cardápio da semana e pôr o que falta na lista', onde: 'Compras › Cardápio da semana', passos: 'Na aba Compras, desça até Mais do mercado e toque em Cardápio da semana. Salve as receitas de vocês (o que vai, um por linha, com a quantidade) e toque em Escolher em cada dia. O botão do cartão põe na lista só o que falta em casa. No dia, o prato de hoje aparece também no Hoje e abre a receita. Na receita, "Comi isto" anota as calorias na dieta e "Cozinhar passo a passo" mostra um passo por vez. No Plus, a Mya pesquisa receitas e monta a semana.', ir: '/compras/cardapio', kw: 'cardapio receita receitas jantar almoco cozinhar ingredientes passo a passo comida semana' },
  { id: 'pets', t: 'Cuidar dos pets: vacina, vermífugo, banho e ração', onde: 'Casa › Mais da casa › Pets', passos: 'Na aba Casa, desça até Mais da casa e toque em Pets. Em Novo pet, escreva o nome e o tipo: os lembretes de sempre (vacina, vermífugo, antipulgas e banho) já vêm marcados. Cada cuidado vira uma tarefa no Hoje de quem cuida, e dá para revezar. Ao marcar feito, diga quanto custou: o gasto vai para Finanças, em Pet. Em Ração, diga quanto dura o pacote: quando estiver acabando, a Casa avisa e um toque põe na lista. No Plus, a Mya lê a carteirinha de vacina por foto.', ir: '/casa/pets', kw: 'pet pets cachorro cao gato vacina vermifugo banho racao veterinario antipulgas carteirinha bicho' },
  { id: 'ritmo', t: 'Ver de quanto em quanto tempo compro cada coisa', onde: 'Compras › Preços e histórico', passos: 'Na aba Compras, desça até Mais do mercado, toque em Preços e histórico e em De quanto em quanto tempo. Cada coisa aparece com "a cada 32 dias" e quando deve acabar; no alto, o que deve acabar esta semana, com um botão para pôr na lista. Toque numa delas para ver as datas das compras. Conta a partir da 2ª compra registrada com os itens. É do Homya Plus.', ir: '/compras/ritmo', kw: 'frequencia ritmo quanto tempo compro acabar acabando dias intervalo desodorante' },
  { id: 'precos', t: 'Ver quanto paguei num produto', onde: 'Compras › Preços e histórico', passos: 'Em Compras, desça até Mais do mercado, toque em Preços e histórico e, em Preços, busque o produto: cada vez que a casa comprou, o menor preço e a média.', ir: '/historico', kw: 'preco historico paguei' },
  { id: 'habito', t: 'Criar um hábito', onde: 'Pessoal', passos: 'Em Pessoal, toque em Novo hábito. Água, sono, corrida, treino e outros já vêm prontos.', ir: '/eu', kw: 'objetivo agua treino sono' },
  { id: 'remedio', t: 'Cadastrar um remédio com horário e prazo', onde: 'o + › Remédio', passos: 'Toque no + e em Remédio. Escreva o nome e a dose. Em Quando toma, escolha Todo dia, Na semana (os dias) ou A cada X dias. Nos horários, use um atalho (12 em 12 h, 8 em 8 h…) ou Outro horário; cada horário pode ter a dose dele. Em Até quando, escolha os dias do tratamento, outro número de dias, uma data ou Uso contínuo. Em Mais opções: como tomar (em jejum, junto com a comida…), o começo e o aviso. Cada horário aparece no Hoje e avisa na hora.', ir: '/', kw: 'remedio remedios medicamento medicacao comprimido antibiotico horario dose prazo tratamento' },
  { id: 'adiar', t: 'Deixar uma tarefa para amanhã ou pular', onde: 'Hoje ou Tarefas', passos: 'Deslize a linha da tarefa para a esquerda: Amanhã passa para o dia seguinte, Pular pula só esta vez da que se repete e Excluir apaga. Errou? Toque em Desfazer.', ir: '/', kw: 'adiar amanha pular deslizar excluir depois' },
  { id: 'treino', t: 'Anotar o treino série a série', onde: 'Pessoal › Treino', passos: 'Em Pessoal, abra o treino e escolha o exercício: cada série tem peso e repetições, com a última vez ao lado. Toque no círculo da série feita para começar o descanso, que vibra no fim. Embaixo, a evolução mostra o maior peso de cada treino e o recorde.', ir: '/eu', kw: 'treino academia musculacao serie series peso repeticoes descanso recorde evolucao carga' },
  { id: 'jejum', t: 'Fazer jejum intermitente', onde: 'Pessoal › Novo hábito › Jejum intermitente', passos: 'Crie o hábito Jejum intermitente e escolha a janela (16:8 é ficar 16 horas sem comer e comer em 8) e quantos dias na semana. No hábito, toque em Começar o jejum na hora em que parou de comer (ou Há 1 h, Há 2 h). O relógio conta as horas e diz a que horas termina; quando comer, toque em Encerrar o jejum.' },
  { id: 'foradoplano', t: 'Anotar o que comeu fora do plano', onde: 'Pessoal › Dieta', passos: 'Abra a dieta e, em Fora do plano, escreva o que comeu (barra de proteína, whey): o Homya sugere da base de alimentos, com as kcal pela quantidade. Toque em Adicionar no dia: soma nas kcal de hoje e nas barras de proteína, carboidrato e gordura.' },
  { id: 'kcal', t: 'Ver as calorias de hoje contra o meu alvo', onde: 'Pessoal › Dieta › Editar', passos: 'Abra a dieta e toque em Editar, no fim. Em Alvo de kcal, escolha o objetivo e escreva peso, altura e idade (ou escreva o alvo). A dieta mostra as kcal e a proteína de hoje contra o alvo, e o treino e a corrida do dia somam a ele.', ir: '/eu', kw: 'calorias kcal alvo proteina dieta emagrecer perder ganhar peso comer refeicao' },
  { id: 'widget', t: 'Pôr o Homya na tela inicial do celular', onde: 'Tela inicial do celular', passos: 'Toque e segure um espaço vazio da tela inicial, toque em Editar e Adicionar widget (iPhone) ou em Widgets (Android) e procure o Homya: Hoje, Contas da casa, Mercado e Hábitos. No iPhone, também na tela bloqueada. Tocar no widget abre o Homya no lugar. Os valores das contas aparecem no widget; para que ninguém veja na tela inicial, ligue Esconder valores no widget em Ajustes.', ir: '/voce', kw: 'widget tela inicial tela de inicio home bloqueada atalho' },
  { id: 'pausar', t: 'Viajar sem perder a sequência', onde: 'Ajustes › Pausar por uns dias', passos: 'Toque na sua foto, no alto, e em Pausar por uns dias. Escolha por quanto tempo (até 30 dias): a sequência fica guardada e os seus hábitos saem do Hoje até a volta. Voltar agora encerra antes.', ir: '/eu/ajustes/pausa', kw: 'pausar viagem ferias doente folga sequencia dias seguidos' },
  { id: 'atalhoscasa', t: 'Escolher as linhas de Mais da casa', onde: 'Ajustes › O que aparece nas telas › Casa', passos: 'Toque na sua foto, no alto, abra O que aparece nas telas e toque em Casa. Ligue as linhas que quer ver em Mais da casa, como Anotações, Mural ou Para assistir, e desligue as que não usa. Só muda para você.', ir: '/eu/personalizar', kw: 'atalhos atalho casa linhas editar ordem anotacoes mural filmes pontos' },
  { id: 'assistir', t: 'Anotar um filme, série, anime ou peça para ver', onde: 'Casa › Para assistir', passos: 'Na Casa, toque em Para assistir e escreva o nome no campo do alto (o ano no fim, se quiser: "Duna 2021"). Fica Na fila. Abra o item para escolher o Tipo (Filme, Série, Novela, Anime, Teatro…), marque a sessão com quem vai e, depois de assistir, toque em Já assistimos e dê a sua nota.', ir: '/casa', kw: 'filme filmes serie series anime teatro peca assistir sessao nota' },
  { id: 'editarcompras', t: 'Esconder a previsão ou as sugestões das Compras', onde: 'Ajustes › O que aparece nas telas', passos: 'Toque na sua foto, no alto, abra O que aparece nas telas, escolha Compras e desligue o que não quer ver: o dia do mercado, o limite, a previsão de gasto ou as sugestões. Só muda para você.', ir: '/compras', kw: 'editar compras esconder previsao sugestoes verba dia do mercado' },
  { id: 'pomodoro', t: 'Estudar com pomodoro', onde: 'Pessoal › Estudo', passos: 'O pomodoro alterna um tempo de estudo com uma pausa curta. Abra o hábito de estudo, escolha a matéria e toque em Começar pomodoro. O Homya conta o foco e a pausa (pode fechar o app); Parar e salvar soma o tempo e pergunta como foi: o assunto e as questões.', ir: '/eu', kw: 'pomodoro estudar foco pausa cronometro materia questoes concurso' },
  { id: 'pedirver', t: 'Pedir para alguém conferir um gasto ou uma conta', onde: 'Finanças › o gasto ou a conta', passos: 'Abra o gasto ou a conta e toque em Pedir para … ver. A pessoa responde no sino: Está certo ou um comentário.', ir: '/financas', kw: 'conferir ver revisar gasto conta perguntar comentar' },
  { id: 'baixardados', t: 'Baixar uma cópia dos meus dados', onde: 'Ajustes › Sua conta › Baixar meus dados', passos: 'Toque na sua foto, no alto, e, em Sua conta, em Baixar meus dados. Sai um arquivo com as tarefas, compras, contas, gastos e hábitos.', ir: '/voce', kw: 'baixar exportar copia backup dados lgpd arquivo' },
  { id: 'parar', t: 'Acompanhar quantos dias estou sem fumar (ou beber, ou outro vício)', onde: 'Pessoal › Novo hábito › Parar de…', passos: 'Em Pessoal, toque em Novo hábito e escolha Parar de…: o que você quer parar, quando parou e quanto gastava por dia. O cartão mostra os dias sem e o que sobrou no bolso; abra o hábito para guardar esse dinheiro num objetivo ou registrar uma recaída.', ir: '/eu', kw: 'parar fumar cigarro beber alcool vicio largar dias sem economia recaida' },
  { id: 'convidar', t: 'Chamar alguém para a casa', onde: 'Ajustes › Chamar alguém para a casa', passos: 'Toque na sua foto, no alto, e em Chamar alguém para a casa. O celular abre o compartilhar com o link; a pessoa abre e entra direto.', ir: '/casa?abrir=convite', kw: 'chamar morar junto codigo' },
  { id: 'editarcasa', t: 'Mudar o nome ou o emoji da casa', onde: 'Casa', passos: 'Na Casa, toque no cartão da casa, no alto (ou, em Ajustes, em Minhas casas e na casa aberta, a do ✓). Abre o Editar casa: nome, emoji, título e borda. Salva ao fechar, com Desfazer.', ir: '/eu/casas', kw: 'nome casa emoji renomear editar' },
  { id: 'novacasa', t: 'Criar outra casa ou entrar com código', onde: 'Ajustes › Minhas casas', passos: 'Toque na sua foto, no alto, e em Minhas casas e depois em Criar casa ou Entrar com código. Você pode estar em até 3 casas.', ir: '/eu/casas', kw: 'casa nova codigo trocar' },
  { id: 'pix', t: 'Salvar a chave Pix para os acertos', onde: 'Finanças', passos: 'Em Finanças, na parte de acertos, toque em Sua chave Pix. Quem te deve vê a chave na hora de acertar.', ir: '/financas', kw: 'pix acerto dividir' },
  { id: 'carro', t: 'Anotar um abastecimento', onde: 'Carro', passos: 'Toque em Abrir, aqui embaixo, e depois em Abastecer. Também dá pelo +, em Mais opções › Abastecer.', ir: '/carro', kw: 'gasolina etanol combustivel' },
  { id: 'aparencia', t: 'Usar o tema escuro', onde: 'Ajustes › Aparência', passos: 'Toque na sua foto, no alto, e em Aparência, e escolha o tema: Automático, Claro ou Escuro.', ir: '/eu/aparencia', kw: 'cor escuro claro' },
  { id: 'cores', t: 'Trocar a cor da casa', onde: 'Ajustes › Aparência › Cor da casa', passos: 'Toque na sua foto, no alto, e em Aparência, e escolha a cor da casa: Verde, Azul, Âmbar ou Ametista. A luz do fundo e o ponto do homya. mudam juntos; feito, atenção e atrasado continuam nas cores de sempre.', ir: '/eu/aparencia', kw: 'cor cores tema destaque casa verde azul ambar âmbar ametista roxo' },
  { id: 'fundo', t: 'Trocar o fundo', onde: 'Ajustes › Aparência › Fundo', passos: 'Toque na sua foto, no alto, e em Aparência. Em Fundo, escolha Vidro (planos de vidro com luz embaixo, na cor da casa) ou Luz (a luz suave de antes). O Vidro tem um jeito escuro e um claro, que seguem o tema.', ir: '/eu/aparencia', kw: 'fundo papel de parede wallpaper vidro luz imagem escuro' },
  { id: 'icone', t: 'Trocar o ícone do app', onde: 'Ajustes › Aparência › Ícone do app', passos: 'Toque na sua foto, no alto, e em Aparência, e escolha o ícone na grade. O celular avisa da troca. O primeiro, Sua Mya, põe a Mya na cor dela; também dá para pôr pela tela Sua Mya. A Mya e o ponto azul, âmbar e ametista ficam no Homya Plus; os outros são de todo mundo.', ir: '/eu/aparencia', kw: 'icone logo tela inicial mya' },
  { id: 'mya', t: 'Ver como a Mya está e personalizar', onde: 'Pessoal › Sua Mya', passos: 'A Mya é a IA do Homya, aquela bolinha com o brilho em cima. No Pessoal, em Mais do Pessoal, toque em Sua Mya (a Mya do alto, ao lado do sino, abre a conversa com ela). No alto você vê como ela está hoje. Embaixo, em Personalizar, toque numa parte (Forma, Olhos, Enfeite…) para abrir, escolha e toque em Usar esta Mya. O que mostra um presente é prêmio: chega com os dias cheios.', ir: '/eu/mya', kw: 'mya ia inteligencia mascote boneco personalizar brilho energia humor' },
  { id: 'energia-mya', t: 'Dar energia à Mya', onde: 'Pessoal › Sua Mya', passos: 'Cada coisa que você faz no dia dá energia à sua Mya: marcar uma tarefa ou uma conta do dia, anotar um hábito, registrar uma compra. A meta é o que está marcado para hoje, até 5 coisas; num dia sem nada marcado, 1 coisa já enche. Ela começa o dia sonolenta, acorda, fica animada e, com a meta feita, radiante. À noite ela dorme e amanhã começa de novo: nunca fica triste. De manhã, o Hoje mostra como ela terminou ontem. A cada 5 dias cheios, seguidos ou não, ela ganha uma parte nova. A sua Mya é só sua: ninguém da casa vê.', ir: '/eu/mya', kw: 'energia mya fome cuidar bichinho humor sonolenta radiante dormir premio premios dias cheios' },
  { id: 'falar-mya', t: 'Falar com a Mya em vez de escrever', onde: 'o chat da Mya', passos: 'Toque no microfone do campo da Mya, no alto de cada aba, e fale. O texto aparece no campo enquanto você fala. Toque no quadrado para parar, confira o texto e toque na Mya para enviar. A fala vira texto no próprio celular e não gasta o uso do mês.', ir: '/pedir', kw: 'falar voz microfone ditado audio fala' },
  { id: 'esconder', t: 'Esconder Finanças, Hábitos ou a Liga', onde: 'Ajustes › O que aparece nas telas', passos: 'Toque na sua foto, no alto, abra O que aparece nas telas e desligue a parte que você não usa. Some só para você; nada é apagado.', ir: '/eu/personalizar', kw: 'desligar esconder pontos ranking' },
  { id: 'senha', t: 'Trocar a senha', onde: 'Ajustes › Sua conta › Alterar senha', passos: 'Toque na sua foto, no alto, e, em Sua conta, em Alterar senha. Quem entra pelo Google troca a senha no Google.', ir: '/voce', kw: 'senha trocar mudar' },
];

/* ---------- perguntas frequentes, por assunto ---------- */
export type Pergunta = [string, string];
export type Assunto = { t: string; qs: Pergunta[]; soComIA?: boolean };

export const FAQ: Assunto[] = [
  {
    t: 'Peça à Mya',
    soComIA: true,
    qs: [
      ['O que a Mya faz?', 'Ela entende o que você escreve e mexe no Homya por você: cria e muda tarefas, compromissos, anotações e hábitos, põe e tira itens da lista de compras e lê as suas contas, a renda, os hábitos, as metas e a rotina para responder. Também tira dúvidas e monta rotinas da casa e pessoais (limpeza, cardápio, contas do mês, sono, exercício, estudo). Monta o seu treino da semana, com cada dia em Tarefas, e a sua dieta ou o cardápio, e mostra como as tarefas da casa estão divididas para equilibrar. Também cuida do resto: outras listas de compras, gastos, renda, entradas extras, acertos, mural, filmes, remédios, os abastecimentos do carro, a pausa por uns dias e a sua escala de plantão (montar e trocar um dia). Tudo aparece num cartão para você aprovar, com Desfazer.'],
      ['A Mya muda as coisas sozinha?', 'Não. Ler é na hora, mas tudo o que muda vira um cartão com o que vai acontecer: nada muda até você tocar em Aplicar, e depois ainda dá para Desfazer. Numa rotina ou num plano maior, as mudanças vêm juntas num cartão só: um toque em Aplicar faz tudo, e um Desfazer volta tudo.'],
      ['A Mya pode errar?', 'Pode. Por isso o cartão mostra exatamente o que vai mudar antes de você aplicar. Ela pode anotar gastos, criar contas, marcar conta como paga e ajustar o plano do mês (divisão da renda, limites por tipo e o limite do mercado), sempre pelo cartão, mas nunca paga nada no banco e só muda a renda quando você pede; e não dá diagnóstico nem remédio: em saúde, fala só em termos gerais.'],
      ['Para onde vai a conversa?', 'O que você escreve vai para a Mya (que usa a IA da Anthropic) só para responder, junto com um resumo do seu dia. A conversa fica guardada só neste aparelho, não no banco do Homya. Mais detalhes na Política de privacidade.'],
    ],
  },
  {
    t: 'Primeiros passos',
    qs: [
      ['Como vejo outro dia no Hoje?', 'Toque num dia da semana no alto do Hoje: o que passou mostra o que você fez e o que ficou para fazer; o que vem mostra suas tarefas, compromissos e contas do dia. Deslize a semana para os lados para ir mais longe, e toque em Voltar para hoje.'],
      ['O que aparece no Hoje?', 'Só o seu dia. No alto, o cartão Seu dia, com a barra de quanto do dia já foi feito. Embaixo, a agenda de Hoje e de Amanhã, com a hora à esquerda e o círculo à direita para marcar como feito ou pago (com Desfazer). No canto de baixo fica o + para criar; no alto, à direita, a Mya para pedir (dá para arrastá-la para outro canto). A tarefa e a conta de outra pessoa ficam na Casa e em Finanças.'],
      ['Como crio alguma coisa?', 'Toque no + redondo, logo acima do menu: a janela Adicionar abre pronta para escrever, já em Tarefa, Gasto ou Compra (o que combina com a tela). Escreva, toque nas pílulas e em Salvar. Os outros (agenda, hábito, remédio, conta…) ficam em Mais, embaixo. Para o que é simples, escreva no campo do alto da aba ("leite, café", "45 farmácia", "lavar o box sábado"): entra na hora, sem a Mya. Na lista de compras, o campo Anotar item fica no alto.'],
      ['Abriu uma página "Como funciona". Dá para ver de novo?', 'Na primeira vez que você abre Pessoal, Casa, Finanças ou Compras, o Homya mostra como a seção fica, com exemplos (os números são de mentira). Ela aparece uma vez só, numa janela por cima da seção. Para ver de novo, toque no ? no alto da seção (ou em Ajustes › Ajuda › Como funciona cada seção).'],
      ['O que é Montar o seu mês?', 'É o jeito rápido de começar Finanças: em 5 passos você diz a renda, as contas que chegam todo mês (luz e água podem variar), o valor e o dia de cada uma e quanto gastar no mercado, e o Homya mostra quanto deve sobrar. A conta cujo dia já passou neste mês começa no mês que vem, para não aparecer atrasada. Aparece na capa de Finanças enquanto não há conta nem renda.'],
      ['O que quer dizer "em dia" no anel Hábitos do Pessoal?', 'O anel conta os hábitos em dia: os que já bateram o alvo e os que estão no ritmo para bater até o fim da semana ou do mês. Exemplo: a corrida de 10 km na semana, com 5,8 km na quarta, está em dia. O ritmo conta os dias que já passaram, sem hoje, porque hoje ainda dá tempo.'],
      ['Como monto a dieta?', 'Em Pessoal › Novo hábito › Dieta, a janela vai em 5 passos: as refeições (com hora e alimentos), os dias e quantas pessoas comem, o alvo de kcal, a compra e o limite de gasto, e o que o anel mostra. O alvo e o limite podem ser pulados. Para mudar depois, abra a dieta e toque em Editar: aí fica tudo numa página só.'],
      ['O que é Montar a casa?', 'É o jeito rápido de começar a Casa: em poucos passos você escolhe os cômodos, as tarefas de cada um (as comuns já vêm marcadas) e quem faz (revezar, qualquer um ou você). As tarefas de toda semana se espalham pelos dias, a partir de hoje. Nada fica salvo até Salvar a casa, e o aviso tem Desfazer. Aparece na capa da Casa enquanto ela não tem nenhuma tarefa.'],
      ['Como cadastro o carro ou a moto?', 'Em Como faço…, abra Cadastrar o carro ou a moto e toque em Abrir, e depois em Cadastrar carro ou moto: em 5 passos você diz qual é, o km do painel, o limite do combustível (em litros ou em reais) e os lembretes, como troca de óleo e revisão. O km e o limite podem ser pulados. Nada fica salvo até Cadastrar, e o aviso tem Desfazer. Para mudar depois, abra o carro e toque no nome.'],
      ['Excluí algo sem querer. Dá para voltar?', 'Sim. Ao excluir ou concluir, aparece embaixo um aviso com Desfazer por alguns segundos: toque nele e tudo volta como estava. Só o que não tem volta, como sair da casa ou excluir o cadastro, pede confirmação.'],
      ['Dá para mudar o ícone do Homya no celular?', 'Dá. Em Ajustes › Aparência, escolha o ícone na grade: o H (o padrão), o homya. escrito ou um dos coloridos do Homya Plus. O celular avisa da troca (no Android, o app fecha e abre de novo). Vale só neste celular; quem sai do Plus continua com o ícone que já tinha.'],
      ['Dá para trocar as cores do app?', 'Dá. Em Ajustes › Aparência › Cor da casa, escolha Verde, Azul, Âmbar ou Ametista. A luz do fundo e o ponto do homya. mudam juntos; as cores de estado (feito em verde, atenção em laranja, atrasado em vermelho) ficam iguais. Vale só neste celular.'],
      ['Dá para trocar o fundo do app?', 'Dá. Em Ajustes › Aparência › Fundo, escolha Vidro ou Luz. O Vidro são planos de vidro com luz embaixo, na cor da casa, e tem um jeito escuro e um claro, que seguem o tema. Vale só neste celular.'],
      ['Funciona sem internet?', 'Sim. O que você faz aparece na hora e fica guardado no celular; no alto aparece "Sem internet" com quantas mudanças estão esperando. Quando a internet volta, tudo vai sozinho para a casa.'],
      ['Mudou tudo de lugar. Onde ficou cada coisa?', 'Tarefas: no Hoje e na Casa, em Tarefas. Compras: na aba Compras, no menu (o Hoje também tem a linha). Hábitos: em Pessoal. Criar: o botão +. Perfil, ajustes e ajuda: na sua foto, no alto. Tudo o que você tinha no site continua aqui.'],
      ['Onde estão as Compras?', 'Na aba Compras, no menu de baixo, entre a Casa e o Hoje.'],
      ['Anotei um item que já estava na lista. E agora?', 'O app não repete o item: o aviso mostra a quantidade que já está na lista e oferece Somar (2 kg + 1 kg vira 3 kg). Unidades diferentes, como kg e g, não somam.'],
      ['Já comprei e sei quanto foi. Preciso passar pelo Começar compra?', 'Não. Em Compras, desça até Mais do mercado, toque em Registrar compra e escreva quanto foi. O dia, o mercado e o bolso já vêm escolhidos: toque numa pílula para mudar. Se quiser, toque em Marcar o que comprou da lista. Para anotar o preço de cada item, toque em Anotar o preço de cada item. O aviso tem Desfazer.'],
      ['Compro em dois mercados. Dá para saber onde cada item sai mais barato?', 'Dá, pelo que vocês já compraram. Com dois mercados ou mais com preços, toque no valor previsto do cartão Para comprar: aparece quanto a lista sai em cada mercado, e o toque escolhe um. A linha do item diz o preço no mercado escolhido; a janela do item mostra o último preço em cada mercado. Em Começar compra, escolha o mercado no alto: os preços seguem ele. A comparação é pela mesma medida (o litro, o kg).'],
      ['Peguei no mercado algo que não estava na lista', 'Em Começar compra, escreva no campo "Pegou algo fora da lista?" no fim da lista: o item entra direto no carrinho e abre o preço.'],
      ['Dá para separar uma lista por cômodo?', 'Sim, nas outras listas (Decoração, Farmácia…). Escreva "espelho pro banheiro" no campo, ou abra o item e escolha o Cômodo. Com algum item num cômodo, a lista se separa pelos cômodos da casa.'],
      ['Onde ficam as minhas anotações?', 'Em Pessoal › Mais do Pessoal › Anotações; o + também cria uma nova. As anotações da casa ficam na Casa, em Mais da casa › Anotações. O Hoje não mostra anotações.'],
      ['Dá para ter uma lista de compras só minha?', 'Dá. Em Pessoal, toque em Minhas listas e em Nova lista: ela já vem em Só eu, e ninguém da casa vê. A mesma lista aparece em Compras, com o cadeado. O Mercado continua sendo da casa, porque o carrinho, o limite e o histórico são de todos; para o seu mercado, crie uma lista como "Meu mercado".'],
      ['Comprei algo da farmácia. Entra em Finanças?', 'Entra, se o item tem preço: ao marcar como comprado numa outra lista, ele vira um gasto do dia a dia em Finanças, com o tipo pelo nome (Farmácia vira Saúde) e o mesmo "Quem vê" da lista. Desmarcar tira o gasto.'],
      ['Onde vejo se um produto ficou mais caro?', 'Em Compras › Preços e histórico, toque no produto: o gráfico mostra o preço em cada compra, com o menor, o maior e a média, e quanto mudou desde a primeira compra. Com medidas diferentes (1 kg e 5 kg), escolha a medida no alto.'],
      ['Como mando uma lista do WhatsApp para o Homya?', 'Copie a lista no WhatsApp e cole no campo "Anotar item", no alto da lista de compras. Cada linha vira um item, com a quantidade ("2 kg de batata", "Arroz (5 kg)"). O que já está na lista e o que veio riscado ficam de fora, e o aviso tem Desfazer.'],
      ['Como mando a lista de compras para alguém?', 'Em Compras, desça até Mais do mercado, toque em Enviar a lista e escolha o WhatsApp ou outro app. Vai por seção do mercado e, no fim, com o link que abre o convite da sua casa: quem receber pode entrar e marcar o que comprou. Morando sozinho(a), vai o link do Homya.'],
      ['O mesmo produto aparece com dois nomes', 'Em Compras › Preços e histórico, "Parece o mesmo produto?" sugere os nomes parecidos. Juntar troca o nome menos usado pelo outro no histórico, na lista e nos frequentes, para toda a casa; "Não" para de sugerir aquele par.'],
      ['A nota fiscal não abriu os itens. E agora?', 'Alguns sites de nota fiscal (como o do RJ e o de SP) não deixam o Homya ler os itens pelo navegador. Aí você digita o total da nota e a compra entra no Histórico com o mercado e o dia. Para a compra entrar com cada item, com o peso e o valor, leia a nota pelo app do Homya no celular, que abre o site da nota direto do aparelho.'],
      ['Como o app sabe o que pode estar acabando?', 'Pelo ritmo das compras: com duas compras ou mais de um produto, ele calcula de quanto em quanto tempo a casa compra e sugere quando o prazo chega ("há 16 dias"). O que você marca como Acabando em Em casa aparece primeiro.'],
    ],
  },
  {
    t: 'Casa e pessoas',
    qs: [
      ['Como convido alguém para a minha casa?', 'Toque na sua foto, no alto, e em Chamar alguém para a casa. Mande pelo WhatsApp ou copie o convite: a mensagem leva só o seu nome, o código e o link, nada das suas contas. A pessoa abre o link, faz o cadastro e entra direto; ou usa o código em Entrar com o código.'],
      ['Posso estar em mais de uma casa?', 'Pode, em até 3, com o mesmo cadastro. Em Ajustes › Minhas casas você troca a casa aberta, cria outra ou entra com um código. A casa aberta vale só neste aparelho.'],
      ['O que acontece se eu sair da casa?', 'Você deixa de ver as tarefas, compras e contas dela; para voltar, precisa de um novo convite. Se você é a única pessoa da casa, ela é apagada com tudo dentro.'],
      ['O que é o cadeado?', 'Mostra o que é só seu: ninguém da casa vê. O que é da casa é o normal e não leva marca.'],
    ],
  },
  {
    t: 'Finanças',
    qs: [
      ['Onde vejo quanto gastei em cada categoria no mês?', 'No alto de Finanças, "Saiu até hoje" diz quanto já saiu no mês, com o previsto embaixo. Toque nele (ou em Mais de Finanças › Gastos e análises). "Para onde foi" mostra cada tipo com quanto saiu e a porcentagem. Lá entra só o que já saiu: contas pagas, gastos, compras e carro, sem previsão. O que ainda falta pagar fica em Finanças. Use as setas para ver outro mês e as fichas para ver Pessoal, Casa ou Tudo.'],
      ['O que é o número grande da Finanças?', 'É quanto a casa ainda pode gastar no mês. O Homya pega o que vocês combinaram gastar (a soma dos limites) ou, sem limite, o que entra na casa, e tira o que já gastaram e o que ainda vão pagar. As contas a pagar ficam logo abaixo.'],
      ['O Homya não bate com o meu banco. Como acerto?', 'Em Finanças › Mais de Finanças › Banco e planilha, toque em "Conferir com o banco" e escreva o saldo de agora (e, se tinha, o do dia 1º). O Homya mostra quanto esperava ter e a diferença. Procure no extrato do banco o que falta anotar (Pix, débito, saque) ou toque em "Anotar" para anotar a diferença de uma vez, como gasto ou entrada, com Desfazer.'],
      ['Por que o mercado aparece maior do que o que eu comprei?', 'No mês atual, o Homya prevê o mercado até o fim do mês: conta pelo menos o que a casa gastou no mês passado. Para contar só o que já foi comprado, toque em "Sobra prevista" (ou em "Contas do mês") e desligue "Prever o mercado do mês". Vale para a casa toda. Nas Análises, o mercado é sempre só o que foi comprado.'],
      ['Por que a conta que anotei em outubro aparece em novembro?', 'Porque ela foi criada para repetir todo mês. Para mudar, toque na conta e escolha em Repete "Uma vez". Se ficou atrasada, ela também segue nos meses seguintes até você pagar ou tocar em "Deixar em outubro sem pagar" (com o mês dela). Ao criar uma conta com o nome de outra que já está no mês, o Homya avisa antes de duplicar.'],
      ['A conta atrasada some no mês seguinte?', 'Não. A conta que venceu e não foi paga aparece no alto de Finanças em todo mês, do atual em diante, até você pagar (até 12 meses para trás). Se não vai pagar, abra a conta e toque em "Deixar em outubro sem pagar", ou deslize a linha para a esquerda: ela fica no mês dela como não paga e para de aparecer. "Voltar a lembrar desta conta", no mesmo lugar, desfaz.'],
      ['A conta que muda todo mês guarda o valor que escrevi?', 'Guarda. O valor de costume que você escreve ao cadastrar fica como valor aproximado (com "~") até você anotar o valor do mês ou pagar. Sem ele, o Homya usa o do mês anterior.'],
      ['Quem deve a quem?', 'Morando junto, os Acertos de Finanças mostram quem deve a quem pelo que cada um pagou da casa. Quem recebe salva a chave Pix, e quem deve vê a chave na hora de acertar.'],
      ['O que é "Todo mês nos seus gastos"?', 'Quando o mesmo gasto aparece por pelo menos dois meses seguidos com um valor parecido (uma assinatura, a academia), o Homya sugere virar conta, para lembrar do vencimento. Toque para criar a conta já preenchida; se não for, deslize e toque em Não é.'],
      ['Como vejo quanto ainda dá para gastar em cada tipo?', 'Em Finanças, em Quanto dá em cada gasto: cada limite mostra quanto já foi e quanto sobra. Toque em Pôr limite em outro gasto para criar um. Ao anotar um gasto, o aviso também diz quanto ainda dá naquele tipo.'],
      ['Onde foi parar o Plano do mês e a minha renda?', 'A divisão da renda (50/30/20) e o salário de cada um são da vida de cada pessoa e foram para o Nivo. No Homya, cada um diz quanto põe na casa, em Finanças › Entra na casa, e a casa vê só esse valor, nunca o salário.'],
      ['Como anoto o que entrou e saiu em meses passados?', 'Em Finanças, volte o mês com a seta ‹. O que você anotar ali fica naquele mês: a renda (Quanto entrou), o Novo gasto, que já começa no último dia do mês, e a Nova conta, que já vem como Uma vez e paga. Depois, compare os meses nas Análises.'],
      ['Quem vê os meus gastos?', 'Depende do bolso. O que está em Casa aparece para quem mora com você, em Finanças › Casa. Pessoal e os bolsos que você cria, como Empresa, ninguém da casa vê.'],
      ['O que são os bolsos?', 'Cada gasto, conta, entrada ou compra diz de qual bolso é: Pessoal, Casa ou um que você cria, como Empresa ou Viagem (no + ao lado das fichas, no alto de Finanças, ou na linha Bolso › Novo bolso…). Em Finanças e nas Análises, as fichas mostram um bolso por vez ou Tudo, e a soma dos bolsos dá o Tudo. Vale também para quem mora sozinho(a). No Grátis, os bolsos são Pessoal e Casa; criar outros é do Homya Plus.'],
      ['Como dou renda e plano a um bolso?', 'Em Finanças, abra o bolso nas fichas e toque em Informar a renda do bolso, ou vá em Finanças › Bolsos e toque nele: ali ficam o nome, a renda do mês e o Plano do bolso, com a divisão e os limites só dele. A sobra do bolso sai da renda dele mais as entradas do mês. Só você vê.'],
      ['Como mudo o nome de um bolso ou excluo?', 'Em Finanças › Bolsos, toque no bolso. Mudar o nome muda em tudo o que está nele. Excluir não apaga nada: tudo volta para o Pessoal, e dá para desfazer.'],
    ],
  },
  {
    t: 'Rotina',
    qs: [
      ['Como monto a minha rotina?', 'Toque no +, em Mais opções e em Rotina, e depois em Montar rotina. Escolha Um dia normal e diga a hora de acordar e de dormir. Se os seus dias se alternam (como plantão 12x36 ou 6x1), escolha a escala e o Homya monta um modelo para cada tipo de dia. Depois, abra o seu dia para pôr ou tirar o que quiser, com a hora e as coisas para marcar.'],
      ['Como o Hoje usa a rotina?', 'O alto do Hoje mostra o que vem agora e depois, e o Para hoje fica separado pelos momentos do dia. À noite, ele mostra a hora de dormir, o que fazer antes e quanto falta.'],
      ['Um imprevisto mudou o meu dia. E agora?', 'Abra a Rotina (no +, em Mais opções) e toque num dos próximos dias. Dá para dizer que hoje é outro tipo de dia (ou Dia livre), trocar com outro dia, avisar que atrasou (o resto do dia anda junto e a hora de dormir fica) e passar as tarefas de hoje para amanhã. Só aquele dia muda, e tudo tem Desfazer.'],
      ['Se eu mudar a rotina, perco o que fiz?', 'Não. Cada dia guarda o tipo que tinha e o que foi marcado. Os tipos que saem da escala vão para Rotinas antigas, com tudo dentro, e dá para usá-los de novo ao trocar a escala.'],
      ['Um bloco da rotina pode mostrar o meu treino ou a lista do mercado?', 'Sim. Ao abrir um bloco, escolha em Mostrar do app um hábito (o treino com os exercícios do dia, o estudo com a matéria), uma tarefa (com os passos) ou a lista do mercado. Ligue Tarefas sem hora vêm para cá para juntar nesse bloco as tarefas sem horário; sem isso, elas aparecem no momento do dia em que você está.'],
      ['Como faço um bloco da rotina um passo por vez?', 'Abra o bloco na Rotina (no +, em Mais opções), ponha as coisas para marcar e toque no tempo de cada uma. Quando for a hora do bloco, toque em Começar: aparece um passo por vez, com o tempo dele esvaziando na barra.'],
      ['O que é o Dia difícil?', 'Em Mudar o dia de hoje, escolha Dia difícil: o dia fica só com o mínimo de cada bloco (o que você escreveu em Mais opções › No dia difícil, só). Muda só aquele dia; a escala segue igual depois.'],
      ['Onde foram parar as Metas?', 'Saíram do app em novembro. Para algo grande em etapas (uma mudança, uma reforma), use um Projeto, no + › Mais. Para juntar dinheiro ou sair de uma dívida, use Finanças (Dívidas e Plano do mês). O que se repete no dia a dia fica em Hábitos, no Pessoal.'],
      ['Quem vê a minha rotina?', 'Só você. A rotina não entra na liga da casa.'],
    ],
  },
  {
    t: 'Hábitos',
    qs: [
      ['Onde ficam os meus hábitos?', 'Em Pessoal. No alto, o cartão dos hábitos de hoje; embaixo, O que você acompanha, com o toque do dia (como "+ copo"). No fim, Mais do Pessoal: Sua semana e seu mês, Anotações, Minhas listas e Respirar. Pausados e conquistados ficam em Editar.'],
      ['Como marco um dia que esqueci?', 'Abra o hábito: o calendário do mês mostra os dias feitos. No hábito de marcar, toque num dia que já passou para marcar ou desmarcar, com Desfazer.'],
      ['Quem vê o meu hábito Parar de…?', 'Só você: ele nasce Só eu e não entra na liga da casa. Uma recaída não apaga o recorde, que fica guardado no hábito.'],
      ['Como o Homya calcula o meu alvo de kcal?', 'Pelo peso, altura, idade e sexo (uma conta usada por nutricionistas, para quem se mexe pouco), menos 500 para perder peso ou mais 300 para ganhar. O treino e a corrida do dia somam uma conta aproximada pelo seu peso. Se preferir, escreva o alvo em Editar.'],
      ['Como entram as kcal que gastei no treino, na corrida ou na luta?', 'Em Calorias de hoje, na dieta, o que resta é a meta menos o que comeu mais o que gastou. Ao anotar a corrida, escreva as kcal do relógio (opcional); no treino e na luta, o campo Kcal gastas aparece depois de marcar o dia. Sem o número, o Homya estima pelo seu peso. Em Dieta › Evolução ficam a média do que comeu e do que gastou e o gráfico dos dias.'],
      ['De onde vêm as kcal, a proteína, o carboidrato e a gordura dos alimentos?', 'De uma base com uns 270 alimentos do dia a dia, pesados como se come (arroz cozido, frango grelhado). Ao digitar, o Homya sugere e calcula pela quantidade. Se o seu é diferente, toque em Mudar kcal e escreva o do rótulo.'],
      ['Como o Homya calcula o alvo de proteína, carboidrato e gordura?', 'A proteína vai de 1,6 a 2 g por kg do seu peso (mais quando o objetivo é ganhar), a gordura fica em 25% das kcal e o carboidrato completa o resto.'],
      ['O que são as etapas do jejum?', 'Durante o jejum, o relógio mostra o que costuma acontecer no corpo a cada hora: digestão, açúcar normal (4 h), queima de gordura (12 h), cetose (16 h), autofagia (24 h) e cetose profunda (48 h). São valores aproximados e mudam de pessoa para pessoa.'],
      ['O jejum conta a semana como?', 'Cada jejum encerrado fica no dia em que acabou, com as horas. O dia conta para o alvo da semana quando bate as horas da sua janela. O jejum é sempre Só eu. Se tem diabetes, está grávida ou toma remédio, fale com seu médico antes.'],
      ['Como marco que tomei o remédio?', 'No Hoje, toque no círculo da linha do remédio na hora dele: ele volta amanhã no mesmo horário, até o fim do prazo. Tocar no nome abre o remédio para mudar a dose, os horários ou até quando. Parar tratamento termina o remédio hoje e guarda as doses que você tomou; Excluir tira todos os horários. Os dois têm Desfazer. O remédio é Só eu e não gasta o limite de tarefas que se repetem.'],
      ['O treino vai para Tarefas?', 'Se quiser. Ao salvar o treino (ou a corrida, a luta e o estudo), deixe ligado Pôr em Tarefas: cada dia da semana vira uma tarefa só sua, como "Treino de A". Mudar os dias muda as tarefas.'],
      ['O descanso do treino toca com o celular bloqueado?', 'Ele vibra no fim enquanto o app está aberto. Escolha 60 s, 90 s ou 2 min no próprio treino; Pular encerra antes.'],
      ['Posso dizer “2 conchas de feijão” na dieta?', 'Sim. No alimento, escolha medida e diga quantas: colher, xícara, copo, concha, escumadeira, fatia, pedaço ou scoop. O Homya guarda o peso (a concha de feijão tem uns 90 g) para a compra e as kcal.'],
      ['Quanto tempo leva cada passo da tarefa?', 'Com o cronômetro da tarefa ligado, cada passo que você marca guarda quanto levou desde o anterior, e o tempo aparece embaixo do passo.'],
      ['Excluir um hábito apaga o que eu registrei?', 'Sim, junto com tudo o que você anotou nele. Se quiser só parar por um tempo, abra o hábito e pause: ele vai para Pausados e conquistados e volta quando você quiser.'],
      ['Excluir um hábito tira as tarefas dele de Tarefas?', 'O Homya pergunta. Se o hábito pôs tarefas em Tarefas (como “Treino de A”), a janela mostra quais são e você escolhe: Excluir o hábito e as tarefas, ou só o hábito. Depois, o Desfazer traz tudo de volta.'],
    ],
  },
  {
    t: 'Pontos e ranking',
    qs: [
      ['Como funcionam os pontos?', 'Cada tarefa feita conta para a casa na liga da semana (Casa › Liga) e para o seu nível, que muda o tom do anel da sua foto e nunca cai. Na liga, conta paga e hábito registrado também dão pontos. Ficar no pódio da liga dá medalha, títulos e bordas para a casa. Nada se compra no app.'],
      ['Como funciona a liga?', 'Cada disputa dura uma semana, de segunda a domingo. A sua casa disputa num grupo de até 5 casas, de todas as ligas e de todos os tamanhos. As casas que usaram o Homya nas últimas 2 semanas já entram na segunda. Conta a média de pontos por pessoa. Tarefa, conta paga e compra dão pontos. No domingo à noite, as 2 primeiras do grupo sobem uma liga e a última desce uma, nunca abaixo do Bronze. Num grupo com menos de 3 casas, sobe quem fizer a marca da próxima liga (Prata com 10 pts, Ouro com 25… Lenda com 250). A moldura de cada liga conquistada fica. Para ver, toque no troféu, ao lado do sino, no alto das abas.'],
      ['Não quero pontos. Dá para desligar?', 'Dá. Em Ajustes › O que aparece nas telas, desligue Liga, bordas e títulos. Some só para você, e o Homya fica uma lista calma.'],
    ],
  },
  {
    t: 'Cadastro e privacidade',
    qs: [
      ['Onde ficam os ajustes, a ajuda e o meu cadastro?', 'Na sua foto, no alto de toda aba. Ela abre Ajustes: o seu perfil no alto; Você (casas, aparência, avisos, o que aparece nas telas, pausar, bordas e Plus), Ajuda e contato, Privacidade e dados e Conta. A aba Pessoal fica só com os seus hábitos, a sua semana e as suas anotações.'],
      ['Tentei entrar e não consegui. Preciso criar um cadastro?', 'Se é a primeira vez, sim. Na tela de entrar, toque em Criar cadastro, no alto, ou entre com a Apple ou o Google, que criam o cadastro sozinhos. Se você tentar entrar com um e-mail sem cadastro, o Homya oferece Criar cadastro com este e-mail. Ao criar com e-mail, abra o link que chega na sua caixa de entrada.'],
      ['Como troco a senha?', 'Em Ajustes › Sua conta › Alterar senha. Quem entra pelo Google não tem senha no Homya: troca a do Google.'],
      ['O que é compartilhar os preços das notas?', 'Ao ler uma nota fiscal, o preço de cada item fica guardado para aquele mercado, sem o seu nome nem o da casa, para quem compra na mesma cidade comparar. Desligue em Ajustes › Privacidade e dados, e os preços ficam só com a casa.'],
      ['Como excluo meu cadastro?', 'Em Ajustes, no fim da página: Excluir cadastro. Antes de confirmar, a janela diz tudo o que some. Não tem volta.'],
      ['A equipe pediu um código de suporte. Onde gero?', 'Em Ajustes › Ajuda, no fim, toque em Código de suporte e em Gerar código. Ele vale 24 horas e deixa a equipe ver só como o app está funcionando na casa (versão, erros e quantidades), nunca nomes, itens ou valores.'],
      ['Como avalio o Homya na loja?', 'Em Ajustes, toque em Avaliar o Homya: abre a loja do seu celular para dar as estrelas e escrever. Depois de alguns dias de uso, o Homya também pode pedir uma vez, logo depois de você marcar uma tarefa como feita, com a janela de estrelas do próprio celular. É rápido, ninguém da casa vê, e o pedido não volta antes de 4 meses.'],
      ['Encontrei um problema. Como aviso?', 'Em Ajustes › Fale com a gente, escolha Problema e conte o que aconteceu e em qual tela. A resposta, se houver, chega em Ajustes › Mensagens da equipe.'],
    ],
  },
];

/* ---------- Novidades: as versões do app novo (a mais nova primeiro) ---------- */
/* titulo: o nome da leva ("Dezembro de 2026"); itens "Nome: frase" mostram o nome em destaque. antiga: fica em "Versões anteriores"
   (Homya Seda, lote 8, Gus 04/12/2026: as Novidades recomeçam com o que mudou agora) */
export type Versao = { v: string; dia: string; itens: string[]; titulo?: string; antiga?: boolean };
export const NOVIDADES: Versao[] = [
  {
    v: '0.1',
    dia: '2026-12-04',
    titulo: 'Dezembro de 2026',
    itens: [
      'Finanças da casa: o número grande agora diz quanto a casa ainda pode gastar no mês. Cada um diz quanto põe na casa, e a casa vê esse valor, nunca o salário. Os limites ficam logo abaixo, em Quanto dá em cada gasto.',
      'O Homya agora é só da casa: tudo nele é de todos que moram junto. A aba Pessoal virou Você, com a sua parte na casa. Hábitos, remédios, carro, dívidas e o que era Só eu foram para o Nivo, o app para o que é só seu: abra em Você › Abrir o Nivo. Quem já tinha coisas só suas vê tudo em Você › Seu lado pessoal e pode baixar. Nada foi apagado.',
      'Liga da semana: agora a disputa dura uma semana, em grupos de até 5 casas do mesmo tamanho. Tarefa, conta paga e compra dão pontos. No domingo à noite, as 2 primeiras sobem.',
      'Resolva pelo aviso: no resumo da manhã e no "Fechar o dia?", toque em Feito, Amanhã ou Paguei sem abrir o app (no app do celular).',
      'Menu de baixo na ordem nova: Casa, Compras, Hoje, Finanças e Pessoal. Finanças ganhou o ícone da carteira, e Pessoal, o do broto.',
      'Fundo novo: planos de vidro com luz embaixo, na cor da casa, no tema escuro e no claro. Se preferir o de antes, escolha Luz em Ajustes › Aparência › Fundo.',
      'Energia da Mya: tudo o que você faz no dia dá energia à sua Mya. Ela acorda, se anima e fica radiante, e a cada 5 dias cheios ganha uma parte nova. Veja como ela está em Ajustes › Sua Mya.',
      'O jantar de hoje no Hoje: o prato que vocês escolheram no Cardápio da semana (em Compras) aparece no Hoje, com quem faz e o que falta. Toque para abrir a receita.',
      'Janelas mais leves: ao criar uma tarefa, conta, gasto ou hábito, só o nome e o valor ficam à vista. O resto já vem escolhido em pílulas: toque numa para mudar. O que pouca gente usa fica em Mais detalhes.',
      'Peça à Mya: toque no campo da Mya (“Mya, ...”), no alto das abas e das páginas, e escreva ou fale. Ela tira dúvidas, monta rotinas e cria contas, tarefas e compras.',
      'A Mya fica lá no alto, ao lado do sino, e mostra como ela está. Toque nela para ver e mudar o jeito dela.',
      'Resumo da semana no domingo e do mês no dia 1: quem fez o quê, as contas pagas e o mercado, para ver e compartilhar.',
      'Se duas pessoas da casa mudarem a mesma tarefa ou conta, o Homya avisa e você escolhe se fica a sua.',
      'Visual novo: fundo escuro com luz, cartões de vidro e a cor da casa em Aparência.',
      'Anel de luz: o seu perfil ganha um anel que muda de tom com o nível.',
      'Tudo mais confortável: letras e caixas no tamanho dos outros apps.',
      'Widgets novos na tela do celular: o seu dia, as contas da casa com quem já pagou, o mercado e os hábitos.',
      'Dinheiro agora se chama Finanças: o mês numa tela, o que saiu contra o previsto, e a sobra.',
      'Avisos mais claros no celular: o título já diz o que aconteceu, como "Luz vence hoje" ou "Ana pagou: Luz".',
      'Ideias da Mya no celular (Plus): no máximo uma por dia, quando ela vê algo que dá para resolver. Toque e ela já começa. Dá para desligar em Ajustes › Avisos.',
      'Em Finanças: leve o mês para a planilha, cole o extrato do banco para anotar vários gastos de uma vez e divida uma conta pela renda de cada um.',
    ],
  },
  {
    antiga: true,
    v: '0.1',
    dia: '2026-10-21',
    itens: [
      'O Homya novo, feito para o iPhone e o Android: Compras, Pessoal, Hoje, Casa e Dinheiro no menu, e o + para criar qualquer coisa.',
      'Novo: Ajuda, Novidades, Fale com a gente e Minhas casas, em Ajustes (toque na sua foto).',
      'Novo: cor de destaque Índigo, Verde ou Rosa, em Ajustes › Aparência.',
      'Novo: Agenda no celular e Compartilhar os preços das notas, em Ajustes › Ajustes.',
      'Novo: ao excluir um hábito, o Homya mostra o que está ligado e deixa escolher o que sai junto.',
      'Novo: liga do mês. A casa sobe pelos próprios pontos e dá para chegar à Lenda até o fim do mês; no dia 1, todas recomeçam no Bronze. Em Casa › Liga.',
    ],
  },
];

/* "0.1.3" → "0.1": as Novidades contam por versão menor, como o curMinor do PWA */
export const versaoMenor = (v: string) => v.split('.').slice(0, 2).join('.');

/* o que é novo desde a última visita: as versões depois da vista e os avisos depois do último visto */
export function temNovidade(vista: { v: string | null; aviso: string | null }, atual: string, avisos: Aviso[]) {
  if (vista.v !== versaoMenor(atual)) return true;
  const a = avisos[0];
  return !!a && a.created_at > (vista.aviso ?? '');
}

/* ---------- avisos da equipe (announcements) ---------- */
export type Aviso = { id: string; title: string; body: string; created_at: string; audience: string; send_at: string | null; platform: string | null; below_version: string | null };
/* os que valem aqui: para todos, já na hora e do aparelho escolhido (ou de nenhum). Os limitados por versão falam da versão do site,
   que conta diferente do app: ficam fora */
export const avisosParaMim = (xs: Aviso[], plataforma: string, agora: Date) =>
  xs
    .filter(a => a.audience === 'all' && (!a.send_at || new Date(a.send_at) <= agora) && (!a.platform || a.platform === plataforma) && !a.below_version)
    .sort((a, b) => (a.created_at < b.created_at ? 1 : -1));

/* ---------- Fale com a gente e Mensagens da equipe (feedback) ---------- */
export type Tipo = 'sugestao' | 'problema' | 'elogio';
export const TIPOS: [Tipo, string][] = [
  ['sugestao', 'Sugestão'],
  ['problema', 'Problema'],
  ['elogio', 'Elogio'],
];
export const perguntaDo = (k: Tipo) => (k === 'problema' ? 'O que aconteceu? Em qual tela?' : k === 'elogio' ? 'O que você mais gostou?' : 'Qual é a sua ideia?');
export type Resposta = { id: string; kind: string; message: string; created_at: string; reply: string; replied_at: string; reply_seen_at: string | null };
export const naoVistas = (xs: Resposta[]) => xs.filter(r => !r.reply_seen_at);

/* ---------- a senha (pwProblem do PWA: 8 caracteres, letras e números) ---------- */
export const SENHA_DICA = 'Mínimo de 8 caracteres, com letras e números.';
export const problemaDaSenha = (s: string) =>
  s.length < 8 ? 'A senha precisa ter pelo menos 8 caracteres.' : !/[A-Za-z]/.test(s) || !/\d/.test(s) ? 'A senha precisa ter letras e números.' : null;

/* ---------- Minhas casas ---------- */
export const MAX_CASAS = 3; // o banco barra a 4ª casa (v76)
