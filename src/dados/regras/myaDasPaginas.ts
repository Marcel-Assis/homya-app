/* Os exemplos do campo da Mya nas páginas de dentro (Gus 13/12/2026, DEC-M-171: "consegue colocar nessas telas também? E cada seção e
   tela ter um exemplo pertinente ao contexto, começando com 'Mya, ...'"). O campo (ui/CampoMya.tsx) mostra "Mya, " + o exemplo, um
   de cada vez. Só as páginas daqui ganham o campo; ajustes, perfil, formulários, entrar, o chat e o modo mercado ficam sem ele.
   O caminho chega sem os ids (o [id] vira qualquer pedaço). Escreva o exemplo como a pessoa falaria, curto e em linguagem simples. */

type Pagina = { caminho: RegExp; exemplos: string[] };

const PAGINAS: Pagina[] = [
  /* Hoje e rotina */
  { caminho: /^\/tarefas$/, exemplos: ['divide as tarefas da semana entre a gente', 'o que está atrasado?', 'passa a faxina para sábado'] },
  /* o Histórico é das compras (Compras › Histórico e Preços), não das tarefas */
  { caminho: /^\/historico$/, exemplos: ['quanto a gente gastou no mercado este mês?', 'o que ficou mais caro?'] },
  { caminho: /^\/rotina$/, exemplos: ['monta minha rotina de dia de trabalho', 'muda a hora de acordar para 6h30'] },
  /* um tipo de dia (Trabalho, Folga…): a página passa os exemplos com o nome dele (exemplosDoTipoDeDia) */
  { caminho: /^\/rotina\/[^/]+$/, exemplos: ['muda a hora de acordar neste dia para 6h30', 'põe academia às 7h neste dia'] },
  { caminho: /^\/notas$/, exemplos: ['anota a senha do wi-fi da casa', 'o que eu anotei sobre a reforma?'] },
  /* Casa */
  { caminho: /^\/casa\/(atividade|quem-fez)$/, exemplos: ['quem fez mais na casa este mês?', 'o que a casa fez hoje?'] },
  { caminho: /^\/casa\/moradores$/, exemplos: ['reveza a louça entre todo mundo', 'o que cada um tem para fazer hoje?'] },
  { caminho: /^\/casa\/morador\/[^/]+$/, exemplos: ['passa as tarefas dele de hoje para mim', 'o que ele fez esta semana?'] },
  { caminho: /^\/casa\/mural$/, exemplos: ['deixa um recado para a casa', 'avisa que a faxina é sábado'] },
  { caminho: /^\/casa\/(filmes|filme\/[^/]+)$/, exemplos: ['põe um filme de comédia na lista', 'o que a gente ainda não assistiu?'] },
  { caminho: /^\/casa\/pets$/, exemplos: ['lembra da vacina do cachorro', 'quando acaba a ração?'] },
  { caminho: /^\/casa\/(pontos|liga)$/, exemplos: ['como a casa está na liga?', 'o que dá mais pontos esta semana?'] },
  { caminho: /^\/casa\/notas$/, exemplos: ['anota o telefone do encanador', 'o que a casa anotou sobre o condomínio?'] },
  { caminho: /^\/comodo\/[^/]+$/, exemplos: ['monta a limpeza deste cômodo', 'o que falta fazer aqui?'] },
  /* Compras */
  { caminho: /^\/compras\/cardapio$/, exemplos: ['monta o cardápio da semana', 'sugere um jantar rápido'] },
  { caminho: /^\/compras\/cardapio\/(passos\/)?[^/]+$/, exemplos: ['põe os ingredientes na lista', 'troca o frango por peixe'] },
  { caminho: /^\/compras\/compra\/[^/]+$/, exemplos: ['quanto gastei nesta compra?', 'o que ficou mais caro?'] },
  { caminho: /^\/compras\/lista\/[^/]+$/, exemplos: ['põe protetor solar nesta lista', 'o que falta comprar aqui?'] },
  { caminho: /^\/compras\/mercado-da-casa$/, exemplos: ['onde o leite sai mais barato?', 'quanto a gente gasta por mês no mercado?'] },
  { caminho: /^\/compras\/(produto|ritmo)\/[^/]+$/, exemplos: ['quando eu compro isto de novo?', 'onde isto sai mais barato?'] },
  { caminho: /^\/compras\/ritmo$/, exemplos: ['o que deve acabar esta semana?', 'põe na lista o que está acabando'] },
  /* Finanças */
  { caminho: /^\/financas\/dividas$/, exemplos: ['qual dívida eu pago primeiro?', 'anota o empréstimo de R$ 2.000 em 10 vezes'] },
  { caminho: /^\/financas\/limites$/, exemplos: ['põe limite de R$ 800 no mercado', 'onde eu passei do limite?'] },
  { caminho: /^\/financas\/gastos$/, exemplos: ['anota R$ 45 de farmácia', 'quanto foi de delivery este mês?'] },
  { caminho: /^\/financas\/categoria\/[^/]+$/, exemplos: ['por que esta parte subiu?', 'põe um limite aqui'] },
  { caminho: /^\/financas\/(objetivos|objetivo\/[^/]+)$/, exemplos: ['quero juntar R$ 5.000 até julho', 'quanto falta para o objetivo?'] },
  { caminho: /^\/financas\/parcelas$/, exemplos: ['quando acaba o parcelamento da TV?', 'quanto eu pago de parcelas por mês?'] },
  { caminho: /^\/financas\/renda$/, exemplos: ['minha renda é R$ 4.500 por mês', 'quanto sobra depois das contas?'] },
  { caminho: /^\/financas\/bolsos$/, exemplos: ['separa as contas da casa das minhas', 'quanto tem em cada bolso?'] },
  { caminho: /^\/financas\/calendario$/, exemplos: ['o que vence esta semana?', 'muda a internet para o dia 15'] },
  /* cada página do caminho das dívidas com o pedido dela (DEC-M-180: a mesma frase nas seis não dizia nada da página) */
  { caminho: /^\/financas\/checkup$/, exemplos: ['por onde eu começo a arrumar as contas?', 'como eu sobro mais no mês?'] },
  { caminho: /^\/financas\/coach$/, exemplos: ['monta minha rota para sair das dívidas', 'qual dívida eu pago primeiro?'] },
  { caminho: /^\/financas\/negociar$/, exemplos: ['como eu peço desconto nesta dívida?', 'quanto eu posso oferecer por mês?'] },
  { caminho: /^\/financas\/imprevisto$/, exemplos: ['onde eu corto para cobrir este gasto?', 'quanto isso mexe no meu mês?'] },
  { caminho: /^\/financas\/quitei$/, exemplos: ['o que eu faço com o que sobrou da parcela?', 'qual dívida vem agora?'] },
  { caminho: /^\/financas\/virada$/, exemplos: ['como foi o mês que passou?', 'o que eu mudo neste mês?'] },
  { caminho: /^\/conta\/[^/]+$/, exemplos: ['divide esta conta por dois', 'quem pagou esta conta no mês passado?'] },
  { caminho: /^\/(analises|plano|metas)$/, exemplos: ['onde a gente mais gastou este mês?', 'quanto sobra até o fim do mês?'] },
  { caminho: /^\/carro$/, exemplos: ['anota R$ 200 de gasolina', 'quando é a próxima troca de óleo?'] },
  /* Pessoal */
  { caminho: /^\/habito\/[^/]+(\/.*)?$/, exemplos: ['anota que eu fiz hoje', 'como estou esta semana?', 'muda a meta para 4 vezes por semana'] },
  { caminho: /^\/eu\/semana$/, exemplos: ['como foi minha semana?', 'o que eu posso melhorar?'] },
  { caminho: /^\/resumo$/, exemplos: ['como foi a semana da casa?', 'o que eu posso melhorar?'] },
  { caminho: /^\/eu\/listas$/, exemplos: ['cria uma lista de presentes', 'põe um livro na minha lista'] },
  { caminho: /^\/eu\/rotina$/, exemplos: ['monta minha rotina de dia de folga', 'muda a hora de dormir para 23h'] },
];

/* os exemplos de um hábito pelo tipo dele (DEC-M-180): "anota que eu fiz hoje" não serve para a dieta ou o sono */
const DO_HABITO: Record<string, string[]> = {
  water: ['bebi 2 copos agora', 'quanta água eu bebi esta semana?'],
  read: ['li 20 páginas hoje', 'quanto falta para acabar o livro?'],
  run: ['corri 5 km hoje', 'como foi minha semana de corrida?'],
  gym: ['fiz o treino de hoje', 'qual é o próximo treino?'],
  sleep: ['dormi das 23h às 7h', 'como eu dormi esta semana?'],
  diet: ['almocei arroz, feijão e frango', 'quantas calorias ainda cabem hoje?'],
  calm: ['fiz a respiração agora', 'em que dias eu respirei esta semana?'],
};
/** Os exemplos da Mya na página de um hábito, pelo tipo; o hábito comum fica com os da página. */
export function exemplosDoHabito(tipo: string | null | undefined): string[] | undefined {
  return (tipo && DO_HABITO[tipo]) || undefined;
}
/** Os exemplos da Mya num tipo de dia da rotina, com o nome dele ("no dia de Folga"). */
export function exemplosDoTipoDeDia(nome: string): string[] {
  return [`muda a hora de acordar no dia de ${nome} para 6h30`, `põe academia às 7h no dia de ${nome}`];
}

/** Os exemplos da Mya para a página aberta, ou null quando a página fica sem o campo. */
export function exemplosDaPagina(caminho: string): string[] | null {
  const limpo = caminho.split('?')[0].replace(/\/+$/, '') || '/';
  return PAGINAS.find(p => p.caminho.test(limpo))?.exemplos ?? null;
}

/** O exemplo como chamado: "Mya, " e o pedido (a 1ª letra minúscula, menos numa sigla como "TV"). */
export function chamandoAMya(exemplo: string): string {
  const t = exemplo.trim();
  if (!t) return 'Mya';
  const minuscula = t.length > 1 && t[1] === t[1].toUpperCase() && /[A-Z]/.test(t[1]) ? t : t[0].toLowerCase() + t.slice(1);
  return `Mya, ${minuscula}`;
}

/* as frases do campo: as da aba chamando a Mya, só as que cabem numa linha no celular estreito (o resto fica para o chat);
   sem nenhuma curta, ficam todas (cortadas com …) para o campo nunca ficar vazio */
export const CABE_NO_CAMPO = 30;
export function frasesDoCampo(sugestoes: string[]): string[] {
  const todas = sugestoes.length ? sugestoes.map(chamandoAMya) : ['Mya, o que eu faço agora?'];
  const curtas = todas.filter(f => f.length <= CABE_NO_CAMPO);
  return curtas.length ? curtas : todas;
}
