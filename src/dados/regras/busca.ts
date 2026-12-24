/* Buscar no Homya, dentro do Anotar (escolha do Gus, 21/10: o + continua no Anotar; o mesmo campo também acha funções e,
   embaixo, as fichas de criar). O índice é o BUSCA_FN do PWA (js/busca.js), só com o que o app novo já tem. Sem tela e sem
   rede (testado em __tests__/busca.test.ts). Função nova que a pessoa pode não achar: uma linha aqui. */
import { dobrar } from './anotar';

/* para onde leva: uma tela (rota do Expo Router) ou uma janela que o Anotar abre por cima */
export type Janela = 'tarefa' | 'compromisso' | 'gasto' | 'conta' | 'habito' | 'treino' | 'estudo' | 'dieta' | 'abastecer' | 'pix' | 'renda' | 'remedio';
export type Destino = { rota: string } | { janela: Janela };
export type Funcao = { id: string; titulo: string; onde: string; palavras: string; ir: Destino; parte?: 'bills' | 'goals' | 'carro' | 'casa' | 'plus' };

export const FUNCOES: Funcao[] = [
  { id: 'compras', titulo: 'Lista de compras', onde: 'Casa', palavras: 'mercado lista comprar supermercado feira', ir: { rota: '/compras' } },
  { id: 'mercado', titulo: 'Abrir o carrinho', onde: 'Compras', palavras: 'modo mercado carrinho finalizar compra', ir: { rota: '/mercado' } },
  { id: 'foradalista', titulo: 'Pôr no carrinho algo fora da lista', onde: 'Compras › carrinho', palavras: 'ir ao mercado esqueci peguei fora da lista adicionar item carrinho mercado', ir: { rota: '/mercado' } },
  { id: 'somar', titulo: 'Somar a quantidade de um item', onde: 'Lista de compras', palavras: 'somar juntar quantidade mais item repetido ja esta na lista', ir: { rota: '/compras' } },
  { id: 'precos', titulo: 'Preços e histórico', onde: 'Compras', palavras: 'preco pago quanto paguei historico produto marca comparar ultimas compras', ir: { rota: '/historico' } },
  { id: 'comodolista', titulo: 'Item de outra lista por cômodo', onde: 'Compras › outra lista › item', palavras: 'comodo banheiro quarto sala cozinha decoracao separar por comodo', ir: { rota: '/compras' } },
  { id: 'juntar', titulo: 'Juntar nomes parecidos', onde: 'Compras › Histórico › Preços', palavras: 'juntar mesmo produto nome errado escrito diferente duplicado unir', ir: { rota: '/historico' } },
  { id: 'precotempo', titulo: 'Preço de um produto ao longo do tempo', onde: 'Compras › Histórico › Preços', palavras: 'grafico preco subiu caiu variacao menor maior media por kg litro', ir: { rota: '/historico' } },
  { id: 'gastos', titulo: 'Novo gasto', onde: 'Finanças', palavras: 'gasto gastei despesa pix cartao paguei', ir: { janela: 'gasto' }, parte: 'bills' },
  { id: 'conta', titulo: 'Nova conta', onde: 'Finanças', palavras: 'conta boleto luz agua internet aluguel fatura vencimento', ir: { janela: 'conta' }, parte: 'bills' },
  { id: 'renda', titulo: 'Quanto cada um põe', onde: 'Finanças', palavras: 'renda salario ganho entrada quanto sobra poe casa aporte', ir: { rota: '/financas/renda' }, parte: 'bills' },
  { id: 'pix', titulo: 'Sua chave Pix', onde: 'Finanças', palavras: 'pix chave receber acerto', ir: { janela: 'pix' }, parte: 'bills' },
  { id: 'bolsos', titulo: 'Bolsos', onde: 'Finanças', palavras: 'bolso separar casa pessoal empresa trabalho viagem categoria centro de custo renomear', ir: { rota: '/financas/bolsos' }, parte: 'bills' },
  { id: 'analises', titulo: 'Análises do dinheiro', onde: 'Finanças', palavras: 'analises graficos categorias categoria quanto gastei gasto por tipo para onde foi ano anual acerto quem deve', ir: { rota: '/analises' }, parte: 'bills' },
  { id: 'carro', titulo: 'Carro', onde: 'Finanças', palavras: 'carro moto gasolina combustivel etanol alcool posto km litro oleo veiculo', ir: { rota: '/carro' }, parte: 'bills' },
  { id: 'abastecer', titulo: 'Abastecer o carro', onde: 'Finanças › Carro', palavras: 'abastecer abasteci gasolina etanol posto recarga', ir: { janela: 'abastecer' }, parte: 'carro' },
  { id: 'habito', titulo: 'Novo hábito', onde: 'Pessoal', palavras: 'habito objetivo agua corrida treino leitura sono dieta estudo meditar parar fumar cigarro beber vicio largar', ir: { janela: 'habito' }, parte: 'goals' },
  { id: 'treino', titulo: 'Treino', onde: 'Pessoal', palavras: 'treino academia musculacao serie series peso repeticoes descanso recorde evolucao carga', ir: { rota: '/eu' }, parte: 'goals' },
  { id: 'jejum', titulo: 'Jejum intermitente', onde: 'Pessoal', palavras: 'jejum intermitente 16:8 janela fome fasting relogio', ir: { janela: 'habito' }, parte: 'goals' },
  { id: 'foradoplano', titulo: 'Comi fora do plano', onde: 'Pessoal › Dieta', palavras: 'fora do plano lanche barra whey extra comi besteira proteina carboidrato gordura macros', ir: { rota: '/eu' }, parte: 'goals' },
  { id: 'kcal', titulo: 'Kcal e alvo da dieta', onde: 'Pessoal › Dieta', palavras: 'calorias kcal alvo proteina dieta emagrecer refeicao comer gastei queimei gasto treino corrida luta balanco media', ir: { rota: '/eu' }, parte: 'goals' },
  { id: 'pausar', titulo: 'Pausar por uns dias', onde: 'Ajustes', palavras: 'pausar viagem ferias folga doente sequencia', ir: { rota: '/eu/ajustes/pausa' } },
  { id: 'personalizar', titulo: 'Personalizar', onde: 'Ajustes', palavras: 'personalizar editar esconder mostrar ordem blocos resumo telas configurar', ir: { rota: '/eu/personalizar' } },
  { id: 'editarcompras', titulo: 'Personalizar Compras', onde: 'Ajustes › O que aparece nas telas', palavras: 'editar compras esconder previsao sugestoes verba', ir: { rota: '/eu/personalizar/compras' } },
  { id: 'pomodoro', titulo: 'Pomodoro do estudo', onde: 'Pessoal › Estudo', palavras: 'pomodoro foco pausa estudar cronometro', ir: { rota: '/eu' }, parte: 'goals' },
  { id: 'baixardados', titulo: 'Baixar meus dados', onde: 'Ajustes › Sua conta', palavras: 'baixar exportar copia backup dados lgpd', ir: { rota: '/voce' } },
  { id: 'habitos', titulo: 'Seus hábitos', onde: 'Pessoal', palavras: 'habitos objetivos semana mes respirar calma', ir: { rota: '/eu' }, parte: 'goals' },
  { id: 'projetos', titulo: 'Projetos', onde: 'Tarefas', palavras: 'projeto etapas reforma mudanca obra quarto bebe planejar', ir: { rota: '/tarefas?abrir=projetos' }, parte: 'goals' },
  { id: 'minhaslistas', titulo: 'Minhas listas', onde: 'Pessoal', palavras: 'minhas listas lista pessoal so eu meu mercado presentes roupas compras privada', ir: { rota: '/eu/listas' } },
  { id: 'notas', titulo: 'Anotações', onde: 'Pessoal e Casa', palavras: 'anotacoes notas ideias bloco diario lembrete pasta', ir: { rota: '/notas' } },
  { id: 'mural', titulo: 'Mural', onde: 'Casa', palavras: 'mural recado comunicado regras combinados', ir: { rota: '/casa/mural' }, parte: 'casa' },
  { id: 'filmes', titulo: 'Para assistir', onde: 'Casa', palavras: 'filme filmes sessao cinema assistir nota estrelas serie series anime animes teatro peca novela documentario streaming', ir: { rota: '/casa/filmes' } },
  { id: 'quemfez', titulo: 'Quem fez o quê', onde: 'Casa', palavras: 'quem fez divisao tarefas tempo gasto em dia atividade o que aconteceu feito por quem votacao historico da casa na casa', ir: { rota: '/casa/quem-fez' }, parte: 'casa' },
  { id: 'casa', titulo: 'Casa', onde: 'Menu', palavras: 'liga ranking mural regras filmes assistir comodos faxina convidar convite', ir: { rota: '/casa' }, parte: 'casa' },
  /* o resto do BUSCA_FN do PWA, agora que o app novo já tem (Gus, 26/10) */
  { id: 'colar', titulo: 'Colar uma lista do WhatsApp', onde: 'Compras › Anotar item', palavras: 'colar lista whatsapp receber mandaram compartilhar receita', ir: { rota: '/compras' } },
  { id: 'enviar', titulo: 'Enviar a lista', onde: 'Compras', palavras: 'enviar mandar compartilhar lista whatsapp mercado', ir: { rota: '/compras' } },
  { id: 'emcasa', titulo: 'Em casa', onde: 'Compras › Mercado da casa', palavras: 'em casa estoque despensa acabando acabou tem falta repor', ir: { rota: '/compras?abrir=emcasa' } },
  { id: 'verba', titulo: 'Limite do mercado', onde: 'Compras › Mercado da casa', palavras: 'verba limite orcamento teto quanto gastar mercado ida', ir: { rota: '/compras?abrir=verba' } },
  { id: 'diamercado', titulo: 'Dia do mercado', onde: 'Compras › Mercado da casa', palavras: 'dia do mercado quando vou feira semanal quinzenal lembrete', ir: { rota: '/compras?abrir=dia' } },
  { id: 'ordem', titulo: 'Ordem das seções do mercado', onde: 'Compras › Mercado da casa', palavras: 'ordem secoes corredor meu mercado organizar', ir: { rota: '/compras?abrir=ordem' } },
  { id: 'registrar', titulo: 'Registrar compra', onde: 'Compras', palavras: 'registrar compra ja comprei sei o valor total mercado feira lancar compra rapida', ir: { rota: '/compras?abrir=registrar' } },
  { id: 'precomercado', titulo: 'Preço em cada mercado', onde: 'Compras › item', palavras: 'preco por mercado loja comparar mais barato onde comprar atacadao', ir: { rota: '/compras' } },
  { id: 'nfce', titulo: 'Ler a nota fiscal', onde: 'Compras', palavras: 'nota fiscal nfce qr cupom ler qr', ir: { rota: '/compras?abrir=nota' } },
  { id: 'codigo', titulo: 'Código de barras', onde: 'Compras', palavras: 'codigo de barras ean escanear camera ler produto', ir: { rota: '/compras' } },
  { id: 'outras', titulo: 'Outras listas', onde: 'Compras', palavras: 'outras listas farmacia presentes viagem lista nova', ir: { rota: '/compras' } },
  { id: 'dividir', titulo: 'Dividir a conta do bar ou do restaurante', onde: 'Finanças › Novo gasto', palavras: 'dividir rachar conta bar restaurante amigos parte cada um', ir: { janela: 'gasto' }, parte: 'bills' },
  { id: 'acerto', titulo: 'Acertar com quem mora junto', onde: 'Finanças', palavras: 'acerto acertar quem deve devo dividir casa pagar de volta', ir: { rota: '/financas' }, parte: 'bills' },
  { id: 'guardar', titulo: 'Guardar e quitar', onde: 'Finanças › Plano', palavras: 'guardar juntar dinheiro economizar reserva divida quitar caixinha objetivo', ir: { rota: '/plano' }, parte: 'bills' },
  { id: 'plano', titulo: 'Quanto dá em cada gasto', onde: 'Finanças', palavras: 'orcamento plano limite tipo gasto mercado combinado quanto da', ir: { rota: '/financas' }, parte: 'bills' },
  { id: 'ano', titulo: 'O que saiu no ano', onde: 'Finanças › Análises', palavras: 'ano anual total meses comparar', ir: { rota: '/analises?periodo=ano' }, parte: 'bills' },
  { id: 'banco', titulo: 'Conferir com o banco', onde: 'Finanças › Gastos', palavras: 'banco saldo conta corrente extrato bater igualar diferenca conferir pix', ir: { rota: '/financas/gastos' }, parte: 'bills' },
  { id: 'cotacoes', titulo: 'Dólar e euro', onde: 'Finanças › Análises', palavras: 'dolar euro cotacao moeda cambio', ir: { rota: '/analises' }, parte: 'bills' },
  { id: 'tudocasa', titulo: 'Tarefas de todos da casa', onde: 'Tarefas', palavras: 'tarefas todos casa outras pessoas tudo filtro', ir: { rota: '/tarefas' } },
  { id: 'agenda', titulo: 'Agenda do dia e mês das tarefas', onde: 'Tarefas', palavras: 'agenda dia semana mes calendario horario grade', ir: { rota: '/tarefas' } },
  { id: 'remedio', titulo: 'Remédio na hora', onde: 'Criar › Remédio', palavras: 'remedio remedios medicamento medicacao comprimido antibiotico tomar horario vezes por dia prazo dose', ir: { janela: 'remedio' } },
  { id: 'adiar', titulo: 'Adiar ou pular uma tarefa', onde: 'Tarefas › deslizar', palavras: 'adiar amanha pular depois deslizar', ir: { rota: '/tarefas' } },
  { id: 'cronometro', titulo: 'Cronômetro da tarefa', onde: 'Tarefas › a tarefa', palavras: 'cronometro tempo quanto tempo levou timer', ir: { rota: '/tarefas' } },
  { id: 'faxina', titulo: 'Dia da faxina', onde: 'Casa', palavras: 'faxina limpeza geral mutirao dividir comodos', ir: { rota: '/casa?abrir=faxina' }, parte: 'casa' },
  { id: 'comodos', titulo: 'Cômodos', onde: 'Casa', palavras: 'comodos comodo cozinha banheiro quarto sala lavanderia quem mexe', ir: { rota: '/casa' }, parte: 'casa' },
  { id: 'regras', titulo: 'Regras da casa', onde: 'Casa › Mural', palavras: 'regras combinados acordos convivencia', ir: { rota: '/casa/mural' }, parte: 'casa' },
  { id: 'liga', titulo: 'Liga e ranking', onde: 'Casa', palavras: 'liga ranking subir divisao elo temporada mes lenda bronze competir outras casas', ir: { rota: '/casa/liga' }, parte: 'casa' },
  { id: 'convite', titulo: 'Convidar para a casa', onde: 'Casa', palavras: 'convidar convite chamar morar junto entrar codigo link', ir: { rota: '/casa?abrir=convite' }, parte: 'casa' },
  { id: 'moradores', titulo: 'Quem mora', onde: 'Casa', palavras: 'moradores pessoas membros quem mora responsavel dependente codigo da casa', ir: { rota: '/casa/moradores' }, parte: 'casa' },
  { id: 'cardapio', titulo: 'Cardápio da semana', onde: 'Compras', palavras: 'cardapio receita receitas jantar almoco comida cozinhar ingredientes passo a passo semana refeicao', ir: { rota: '/compras/cardapio' } },
  { id: 'pets', titulo: 'Pets', onde: 'Casa', palavras: 'pet pets cachorro cao gato passaro vacina vermifugo banho racao veterinario antipulgas carteirinha bicho', ir: { rota: '/casa/pets' } },
  { id: 'ritmo', titulo: 'De quanto em quanto tempo', onde: 'Compras', palavras: 'frequencia ritmo quanto tempo compro cada coisa acabar acabando dias desodorante intervalo', ir: { rota: '/compras/ritmo' } },
  { id: 'mercadodacasa', titulo: 'Mercado da casa', onde: 'Compras', palavras: 'ajustes do mercado ultimas compras dia verba ordem em casa', ir: { rota: '/compras/mercado-da-casa' } },
  { id: 'chamar', titulo: 'Chamar de volta quem não usa o Homya', onde: 'Casa › Quem mora', palavras: 'chamar de volta parado nao usa sumiu lembrar', ir: { rota: '/casa/moradores' }, parte: 'casa' },
  { id: 'respirar', titulo: 'Respirar agora', onde: 'Pessoal', palavras: 'respirar respiracao calma ansiedade relaxar acalmar', ir: { rota: '/eu?abrir=respirar' } },
  { id: 'rotina', titulo: 'Rotina', onde: 'Hoje', palavras: 'rotina cronograma escala plantao turno 12x36 6x1 horario dia folga trabalho dormir acordar sono imprevisto atrasei', ir: { rota: '/rotina' } },
  { id: 'semana', titulo: 'Resumo da semana', onde: 'Pessoal', palavras: 'semana resumo como foi nota da semana sua semana', ir: { rota: '/resumo?parte=pessoal' } },
  { id: 'mes', titulo: 'Resumo do mês', onde: 'Pessoal', palavras: 'mes resumo do mes como foi seu mes', ir: { rota: '/resumo?tipo=mes&parte=pessoal' } },
  { id: 'bordas', titulo: 'Bordas e títulos', onde: 'Ajustes', palavras: 'bordas borda titulos moldura avatar foto enfeite', ir: { rota: '/eu/perfil/bordas' }, parte: 'casa' },
  { id: 'avisos', titulo: 'Notificações', onde: 'Ajustes', palavras: 'notificacoes avisos lembretes resumo da manha silencio push', ir: { rota: '/eu/ajustes/avisos' } },
  { id: 'widget', titulo: 'Widgets na tela inicial', onde: 'Ajustes', palavras: 'widget tela inicial inicio home bloqueada mostrar valores esconder', ir: { rota: '/voce' } },
  { id: 'usar', titulo: 'O que você usa', onde: 'Ajustes › O que aparece nas telas', palavras: 'desligar liga ranking bordas esconder dinheiro habitos usar', ir: { rota: '/eu/personalizar' } },
  { id: 'plus', titulo: 'Homya Plus', onde: 'Ajustes', palavras: 'plus assinatura plano premium pagar limite repetir recorrente conta fixa', ir: { rota: '/eu/plus' }, parte: 'plus' },
  { id: 'ajuda', titulo: 'Ajuda', onde: 'Ajustes', palavras: 'ajuda duvida como faco perguntas suporte', ir: { rota: '/eu/ajuda' } },
  { id: 'novidades', titulo: 'Novidades', onde: 'Ajustes', palavras: 'novidades novo versao atualizacao mudou', ir: { rota: '/eu/novidades' } },
  { id: 'editarcasa', titulo: 'Editar casa', onde: 'Casa', palavras: 'nome da casa mudar nome emoji da casa borda da casa titulo da casa renomear', ir: { rota: '/casa' } },
  { id: 'casas', titulo: 'Minhas casas', onde: 'Ajustes', palavras: 'trocar de casa outra casa minhas casas sair', ir: { rota: '/eu/casas' } },
  { id: 'aparencia', titulo: 'Aparência', onde: 'Ajustes › O que aparece nas telas', palavras: 'cor cores tema escuro claro paleta', ir: { rota: '/eu/aparencia' } },
  { id: 'cores', titulo: 'Cor da casa', onde: 'Ajustes › Aparência', palavras: 'cor cores tema destaque casa verde azul ambar âmbar ametista roxo violeta paleta', ir: { rota: '/eu/aparencia' } },
  { id: 'icone', titulo: 'Ícone do app', onde: 'Ajustes › Aparência', palavras: 'icone logo trocar mudar tela inicial celular cor do icone', ir: { rota: '/eu/aparencia' } },
  { id: 'mya', titulo: 'Sua Mya', onde: 'Ajustes › Aparência', palavras: 'mya ia inteligencia mascote personalizar brilho forma olhos', ir: { rota: '/eu/mya' } },
  { id: 'eu', titulo: 'Ajustes e seu perfil', onde: 'Ajustes', palavras: 'perfil foto nome apelido ajustes notificacoes avisos bordas titulos conta sair trocar casa', ir: { rota: '/eu' } },
];

const palavrasDe = (f: Funcao) => dobrar(`${f.titulo} ${f.palavras}`).split(/[^a-z0-9]+/).filter(Boolean);

/* só procura quando o texto parece uma busca: uma parte só, até 4 palavras, sem número e com pelo menos 2 letras ("carro", "pix") */
export function buscar(texto: string, mostrar: (f: Funcao) => boolean = () => true, max = 3): Funcao[] {
  const q = dobrar(texto.trim());
  if (q.length < 2 || /[,;\n]/.test(q)) return [];
  const ts = q.split(/[^a-z0-9]+/).filter(Boolean);
  if (!ts.length || ts.length > 4 || /\d/.test(q)) return []; // com número é para anotar ("gasolina 200", "luz dia 10")
  const pontos = (f: Funcao) => {
    const ws = palavrasDe(f),
      tit = dobrar(f.titulo);
    if (!ts.every(t => ws.some(w => w.startsWith(t)))) return 0;
    return tit.startsWith(q) ? 3 : tit.split(' ').some(w => w.startsWith(ts[0])) ? 2 : 1;
  };
  return FUNCOES.filter(f => daCasa(f) && mostrar(f))
    .map(f => [f, pontos(f)] as const)
    .filter(x => x[1] > 0)
    .sort((a, b) => b[1] - a[1])
    .slice(0, max)
    .map(x => x[0]);
}

/* a grade do Criar (Gus, 30/10: "tenho preguiça de digitar"): tudo o que dá para criar, em 4 grupos, cada um abrindo a janela
   ou a página certa, sem depender de o texto ser entendido. Os ícones ficam na tela (GradeCriar) */
/* o que era só da pessoa e saiu do Homya, que agora é só da casa (Gus 22/12/2026, DEC-M-228: "no Homya tudo será compartilhado; no
   Nivo tudo será individual"): some do +, da busca e das fichas. Nada foi apagado; o Nivo é o app pessoal. */
export const SO_DA_PESSOA = new Set([
  'habito', 'treino', 'estudo', 'dieta', 'jejum', 'foradoplano', 'kcal', 'pomodoro', 'habitos', 'remedio', 'carro', 'abastecer', 'bolsos',
  'juntar', 'guardar', 'minhaslistas', 'filmes', 'respirar', 'rotina', 'semana', 'mes', 'pausar',
]);
export const daCasa = (f: { id: string }) => !SO_DA_PESSOA.has(f.id);

export type OpcaoCriar = { id: string; titulo: string; ir: Destino; parte?: Funcao['parte'] };
export const GRUPOS_CRIAR: { titulo: string; opcoes: OpcaoCriar[] }[] = [
  {
    titulo: 'Organizar',
    opcoes: [
      { id: 'tarefa', titulo: 'Tarefa', ir: { janela: 'tarefa' } },
      { id: 'compromisso', titulo: 'Agenda', ir: { janela: 'compromisso' } },
      { id: 'compra', titulo: 'Compra', ir: { rota: '/compras' } },
      { id: 'notas', titulo: 'Anotação', ir: { rota: '/nota/nova' } },
    ],
  },
  {
    titulo: 'Você',
    opcoes: [
      { id: 'habito', titulo: 'Hábito', ir: { janela: 'habito' }, parte: 'goals' },
      { id: 'treino', titulo: 'Treino', ir: { janela: 'treino' }, parte: 'goals' },
      { id: 'estudo', titulo: 'Estudo', ir: { janela: 'estudo' }, parte: 'goals' },
      { id: 'dieta', titulo: 'Dieta', ir: { janela: 'dieta' }, parte: 'goals' },
      { id: 'remedio', titulo: 'Remédio', ir: { janela: 'remedio' } },
    ],
  },
  {
    titulo: 'Finanças',
    opcoes: [
      { id: 'gasto', titulo: 'Gasto', ir: { janela: 'gasto' }, parte: 'bills' },
      { id: 'conta', titulo: 'Conta', ir: { janela: 'conta' }, parte: 'bills' },
      { id: 'juntar', titulo: 'Juntar', ir: { rota: '/plano' }, parte: 'bills' },
      { id: 'abastecer', titulo: 'Abastecer', ir: { janela: 'abastecer' }, parte: 'carro' },
    ],
  },
  {
    titulo: 'Planejar',
    opcoes: [
      { id: 'projeto', titulo: 'Projeto', ir: { rota: '/tarefas?abrir=projetos' } },
      { id: 'rotina', titulo: 'Rotina', ir: { rota: '/rotina' } },
    ],
  },
];

/* as 4 à vista no Criar, pela seção onde a pessoa está (Gus 16/11: menos decisão; as que mais servem na criação rápida). O resto
   fica em Mais opções, na ordem dos grupos. No Hoje, o do dia a dia (tarefa, compra, gasto, anotação); em Pessoal, hábito, tarefa e remédio;
   na Rotina, o que entra no dia; na Casa, tarefas e compras; em Finanças, gastos e contas */
export type SecaoCriar = 'hoje' | 'eu' | 'rotina' | 'casa' | 'dinheiro';
export const PRIMEIRO_DA_SECAO: Record<SecaoCriar, { titulo: string; ids: string[] }> = {
  hoje: { titulo: 'Rápido', ids: ['tarefa', 'compra', 'gasto', 'notas'] },
  eu: { titulo: 'Rápido', ids: ['tarefa', 'compra', 'gasto', 'notas'] }, // a aba Você não cria nada só seu (DEC-M-228)
  rotina: { titulo: 'Na Rotina', ids: ['tarefa', 'compromisso', 'compra', 'notas'] },
  casa: { titulo: 'Na Casa', ids: ['tarefa', 'compra', 'compromisso', 'notas'] },
  dinheiro: { titulo: 'Finanças', ids: ['gasto', 'conta', 'juntar', 'abastecer'] },
};
export function gruposDaSecao(secao: SecaoCriar = 'hoje') {
  const todas = GRUPOS_CRIAR.flatMap(g => g.opcoes);
  const P = PRIMEIRO_DA_SECAO[secao];
  const primeiro = { titulo: P.titulo, opcoes: P.ids.map(id => todas.find(o => o.id === id)).filter((o): o is OpcaoCriar => !!o) };
  const resto = GRUPOS_CRIAR.map(g => ({ ...g, opcoes: g.opcoes.filter(o => !P.ids.includes(o.id)) })).filter(g => g.opcoes.length);
  return [primeiro, ...resto];
}
/* as sugeridas do Criar (Gus 16/11: "mais opções rápidas recomendadas além das 4"): até 4 que não estão entre as da seção, primeiro
   as que a pessoa mais abre pelo + neste aparelho (usos), depois uma ordem fixa do que mais serve a quem está começando */
export const ORDEM_SUGERIDAS = ['compromisso', 'habito', 'conta', 'remedio', 'gasto', 'compra', 'tarefa', 'notas', 'abastecer', 'treino', 'projeto', 'juntar', 'dieta', 'estudo', 'rotina'];
export function sugeridas(secao: SecaoCriar = 'hoje', usos: Record<string, number> = {}, mostrar: (o: OpcaoCriar) => boolean = () => true, n = 4): OpcaoCriar[] {
  const fora = new Set(PRIMEIRO_DA_SECAO[secao].ids);
  const todas = GRUPOS_CRIAR.flatMap(g => g.opcoes).filter(o => !fora.has(o.id) && mostrar(o));
  const pos = (id: string) => {
    const i = ORDEM_SUGERIDAS.indexOf(id);
    return i < 0 ? 99 : i;
  };
  return [...todas].sort((a, b) => (usos[b.id] ?? 0) - (usos[a.id] ?? 0) || pos(a.id) - pos(b.id)).slice(0, n);
}
/* a aba do menu (a rota) → a seção do Criar */
export const secaoDaAba = (aba?: string | null): SecaoCriar => (aba === 'financas' ? 'dinheiro' : aba === 'eu' || aba === 'rotina' || aba === 'casa' || aba === 'dinheiro' ? aba : 'hoje');

/* as fichas de criar, embaixo do campo vazio (os 3 grupos do Criar do PWA, sem o que o Anotar já cria escrevendo) */
export const ATALHOS: { id: string; titulo: string; ir: Destino; parte?: Funcao['parte'] }[] = [
  { id: 'habito', titulo: 'Hábito', ir: { janela: 'habito' }, parte: 'goals' },
  { id: 'notas', titulo: 'Anotação', ir: { rota: '/nota/nova' } },
  { id: 'gasto', titulo: 'Gasto', ir: { janela: 'gasto' }, parte: 'bills' },
  { id: 'conta', titulo: 'Conta', ir: { janela: 'conta' }, parte: 'bills' },
  { id: 'abastecer', titulo: 'Abastecer', ir: { janela: 'abastecer' }, parte: 'carro' },
];

/* os 6 quadradinhos do + (CriarJanela), na ordem do print, com o exemplo de cada um */
export const PRINCIPAIS_DO_CRIAR: [string, string][] = [
  ['tarefa', 'Lavar a louça, faxina'],
  ['conta', 'Luz, aluguel, internet'],
  ['gasto', 'Padaria, Uber'],
  ['compra', 'Leite, pão, sabão'],
  ['notas', 'Wi-Fi, recado'],
  ['compromisso', 'Consulta, aniversário'],
];
/* no Pessoal o hábito é o que mais se cria: ele entra no 1º quadrado, no lugar da conta (Gus 14/12/2026, DEC-M-201) */
export const principaisDoCriar = (secao?: SecaoCriar): [string, string][] =>
  secao === 'eu' ? [['habito', 'Água, ler, treinar'], ...PRINCIPAIS_DO_CRIAR.filter(([id]) => id !== 'conta')] : PRINCIPAIS_DO_CRIAR;
