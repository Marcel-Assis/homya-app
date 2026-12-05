/* Boas-vindas de quem ainda não tem casa (renderOnboarding, ONB_* e doOnboard em js/auth.js do PWA): uma pergunta por tela.
   Criar: seu apelido · com quem você mora · nome da casa (sozinho(a) pula, a casa ganha um nome pronto) · "O que você quer
   resolver agora?" · o resumo, com a chave para desligar cada coisa. Convite: o código e o seu apelido.
   A pessoa diz a necessidade, não a aba: cada resposta liga o que ajuda nela e nada some (todas as abas continuam no menu).
   As chaves são as do PWA, para a escolha valer nos dois apps. */

export type Caminho = 'criar' | 'entrar';
export type ComQuem = 'alone' | 'couple' | 'family' | 'shared';
export type Passo = 'codigo' | 'apelido' | 'quem' | 'casa' | 'metas' | 'resumo';

/* [valor, rótulo, a frase de baixo] */
export const COM_QUEM: [ComQuem, string, string][] = [
  ['alone', 'Sozinho(a)', 'Lista calma, sem ranking'],
  ['couple', 'Casal', 'Dividir é o principal'],
  ['family', 'Família', 'Com controle para crianças'],
  ['shared', 'República', 'Contas divididas'],
];

/* as necessidades (ONB_GOALS): [valor, rótulo, só para quem mora junto] */
export type Meta = 'lembrar' | 'dividir' | 'mercado' | 'contas' | 'gastos' | 'juntar' | 'cuidar' | 'agenda' | 'grande';
export const METAS: [Meta, string, boolean?][] = [
  ['lembrar', 'Não esquecer o que tenho que fazer'],
  ['dividir', 'Dividir as tarefas da casa', true],
  ['mercado', 'Gastar menos no mercado'],
  ['contas', 'Pagar as contas em dia'],
  ['gastos', 'Saber para onde vai o meu dinheiro'],
  ['juntar', 'Juntar dinheiro ou sair das dívidas'],
  ['cuidar', 'Cuidar de mim: água, sono, treino, estudo'],
  ['agenda', 'Não perder compromissos'],
  /* só do app novo: o PWA ignora a chave que não conhece. Desde 13/11 (Metas saiu, Gus), o objetivo grande vira um projeto */
  ['grande', 'Chegar a um objetivo grande, como morar fora'],
];
export const metasDe = (sozinho: boolean) => METAS.filter(m => !(m[2] && sozinho));
/* sozinho(a), "Dividir" não vale mesmo se marcado antes de trocar a resposta */
export const metasLigadas = (escolhidas: Meta[], sozinho: boolean) =>
  metasDe(sozinho)
    .map(m => m[0])
    .filter(m => escolhidas.includes(m));

/* o primeiro passo de cada necessidade (WELCOME_STEP do Hoje do PWA): o que fazer primeiro, com um exemplo */
export const PRIMEIRO_PASSO: Record<Meta, [string, string]> = {
  lembrar: ['Criar o que você precisa fazer', 'dentista quinta 15h'],
  dividir: ['Combinar as tarefas da casa', 'lixo terça e sexta'],
  mercado: ['Pôr o que falta comprar', 'leite, pão, café'],
  contas: ['Cadastrar as contas do mês', 'luz dia 10'],
  gastos: ['Anotar um gasto de hoje', 'padaria 12,50'],
  juntar: ['Juntar dinheiro para algo', ''],
  cuidar: ['Criar um hábito para você', ''],
  agenda: ['Marcar um compromisso', 'reunião quinta 19h'],
  grande: ['Dividir um objetivo grande em etapas', ''],
};

/* onde mora cada coisa que a pessoa escolheu (avaliação de iniciantes, 30/10): o resumo mostra o lugar no menu, para ela não
   procurar Compras ou Hábitos numa aba que não existe. O + vale para todos e vem por último */
export const ONDE_FICA: Record<Meta, [string, string]> = {
  lembrar: ['Suas tarefas', 'no Hoje'],
  dividir: ['Tarefas da casa', 'na Casa'],
  mercado: ['Lista de compras', 'na Casa'],
  contas: ['Contas do mês', 'em Dinheiro'],
  gastos: ['Gastos do dia a dia', 'em Dinheiro'],
  juntar: ['Juntar dinheiro', 'em Dinheiro'],
  cuidar: ['Hábitos', 'em Pessoal'],
  agenda: ['Compromissos', 'no Hoje'],
  grande: ['Projetos', 'em Tarefas'],
};
export const ondeFica = (metas: Meta[], sozinho: boolean): [Meta | 'mais', string, string][] => {
  const vistos = new Set<string>();
  return [...metasLigadas(metas, sozinho).map(m => [m, ...ONDE_FICA[m]] as [Meta, string, string]), ['mais', 'Criar qualquer coisa', 'no botão +'] as ['mais', string, string]].filter(
    ([, n]) => (vistos.has(n) ? false : (vistos.add(n), true)),
  );
};

/* o resumo (ONB_RES): [chave, rótulo, as metas que trazem a linha (null: sempre), bloco do Hoje?]. Só o que o app novo tem:
   os blocos do Hoje que a pessoa liga (Editar Hoje), as 3 tarefas prontas e os pontos */
export type ItemResumo = 'amanha' | 'mercado' | 'cinco' | 'tres' | 'game';
export const RESUMO: [ItemResumo, string, Meta[] | null, boolean][] = [
  ['amanha', 'À noite, o que vem amanhã', ['lembrar'], true],
  ['mercado', 'O que falta comprar', ['mercado'], true],
  /* primeiros dias (curadoria 01/11, aprovado pelo Gus): a lista já começa com 5 itens comuns, para apagar ou marcar; a
     primeira tela útil chega antes do primeiro trabalho */
  ['cinco', '5 itens comuns na lista para começar', ['mercado'], false],
  ['tres', '3 tarefas da casa para começar', ['dividir'], false],
  ['game', 'Liga das casas, bordas e títulos', null, false],
];
/* a frase que explica os pontos, embaixo da chave (quem chega não sabe o que são) */
/* o placar saiu de vista (DEC-M-034): os pontos seguem por trás, para a liga e o nível */
export const NOTA_PONTOS = 'Cada tarefa feita conta para a liga das casas e libera bordas e títulos.';
export const resumoDe = (metas: Meta[], sozinho: boolean) => {
  const on = metasLigadas(metas, sozinho);
  return RESUMO.filter(r => !r[2] || r[2].some(m => on.includes(m)));
};
/* sem mexer, tudo vem ligado; sozinho(a), os pontos começam desligados ("lista calma, sem ranking"), e dá para ligar ali mesmo */
export const ligadoNoResumo = (res: Partial<Record<ItemResumo, boolean>>, k: ItemResumo, sozinho: boolean) => res[k] ?? !(k === 'game' && sozinho);

export const passosDe = (c: Caminho, sozinho: boolean): Passo[] =>
  c === 'entrar' ? ['codigo', 'apelido'] : ['apelido', 'quem', ...(sozinho ? [] : ['casa' as const]), 'metas', 'resumo'];

/* nomes prontos da casa (HN_IDEAS e HN_SOLO): a sugestão já vem no campo e as fichas (as mesmas 8) trocam */
export const NOMES_CASA = ['Ninho', 'QG da Galera', 'Toca', 'Lar Doce Lar', 'Cantinho Feliz', 'Base Secreta', 'Refúgio', 'Casa da Árvore'];
export const NOMES_SOZINHO = [
  'Meu Cantinho',
  'Refúgio',
  'Toca',
  'Cafofo',
  'Base Secreta',
  'Ninho',
  'Porto Seguro',
  'Recanto',
  'Casa do Sol',
  'Meu Mundo',
  'Ilha',
  'Esconderijo',
];
export const nomePronto = (sozinho: boolean, sorte = Math.random()) => {
  const L = sozinho ? NOMES_SOZINHO : NOMES_CASA;
  return L[Math.floor(sorte * L.length) % L.length];
};

/* as 3 tarefas prontas de quem quer dividir (ONB_TRES, com a repetição de CI_TASKS do PWA): [nome, repete, a cada, dias da semana] */
export const TRES: [string, 'd' | 'w', number, number[]][] = [
  ['Lavar a louça', 'd', 1, []],
  ['Tirar o lixo', 'w', 1, [1, 3, 5]],
  ['Limpar o banheiro', 'd', 7, []],
];

/* os 5 itens da lista de quem quer gastar menos no mercado */
export const CINCO = ['Leite', 'Pão', 'Café', 'Arroz', 'Ovos'];

/* o que fica gravado ao terminar, a partir das respostas (doOnboard e orgApply do PWA) */
export type Respostas = {
  quem: ComQuem | null;
  metas: Meta[];
  res: Partial<Record<ItemResumo, boolean>>;
};
export function aplicarDe(r: Respostas) {
  const sozinho = r.quem === 'alone';
  const linhas = resumoDe(r.metas, sozinho);
  const on = (k: ItemResumo) => ligadoNoResumo(r.res, k, sozinho);
  return {
    sozinho,
    metas: metasLigadas(r.metas, sozinho),
    /* Sem pontos: o placar some (set_hide), como o "Pontos e ranking" de Ajustes */
    ocultar: on('game') ? [] : ['game'],
    /* só os blocos que vieram das respostas, e só o que a pessoa desligou (o padrão já é ligado) */
    blocosDesligados: linhas.filter(l => l[3] && !on(l[0])).map(l => l[0]),
    tres: linhas.some(l => l[0] === 'tres') && on('tres'),
    cinco: linhas.some(l => l[0] === 'cinco') && on('cinco'),
  };
}

/* Primeiros passos do Hoje (welcomeSteps do PWA): saem do que a pessoa respondeu no começo, na ordem das respostas, até 3; sem
   respostas (quem entrou por convite), tarefas, compras e contas. Cada um abre a janela de criar o que pede (CRIAR_DO_PASSO, Blocos.tsx).
   O que cada um precisa para valer: contas e gastos, quem vê Dinheiro; compras, quem usa a lista; hábitos, a aba ligada; dividir, casa com mais gente */
export type PrimeiroPasso = { k: Meta; titulo: string; ex: string; feito: boolean };
export type CtxPassos = {
  sozinho: boolean;
  dinheiro: boolean;
  compras: boolean;
  habitos: boolean;
  tem: { tarefas: boolean; compras: boolean; contas: boolean; gastos: boolean; agenda: boolean; habito: boolean; juntar: boolean; projeto?: boolean };
};
/* os Primeiros passos dispensados ou terminados, na conta (user_state.guide_done, pelo useDicas): não voltam em nenhum aparelho */
export const PASSOS_FORA = 'passosfora';

export function primeirosPassos(metas: Meta[], c: CtxPassos): PrimeiroPasso[] {
  const vale = (k: Meta) =>
    (!['contas', 'gastos', 'juntar'].includes(k) || c.dinheiro) && (k !== 'mercado' || c.compras) && (k !== 'cuidar' || c.habitos) && (k !== 'dividir' || !c.sozinho);
  const feito: Record<Meta, boolean> = {
    lembrar: c.tem.tarefas,
    dividir: c.tem.tarefas,
    mercado: c.tem.compras,
    contas: c.tem.contas,
    gastos: c.tem.gastos,
    agenda: c.tem.agenda,
    cuidar: c.tem.habito,
    juntar: c.tem.juntar,
    grande: !!c.tem.projeto,
  };
  return [...new Set<Meta>([...metas, 'lembrar', 'mercado', 'contas'])]
    .filter(vale)
    .slice(0, 3)
    .map(k => ({ k, titulo: PRIMEIRO_PASSO[k][0], ex: PRIMEIRO_PASSO[k][1], feito: feito[k] }));
}

/* o aviso do dia 2 (curadoria 01/11, aprovado pelo Gus): um só, no dia seguinte às 10h, para trazer a pessoa de volta ao que ela
   mesma pediu; com a lista de exemplo, ela; sem, o Hoje */
export function avisoDoDia2(cinco: boolean, agora = new Date()) {
  const quando = new Date(agora.getFullYear(), agora.getMonth(), agora.getDate() + 1, 10, 0, 0);
  return cinco
    ? { quando, titulo: 'Sua lista de compras', texto: `Ela tem ${CINCO.length} itens. Vai ao mercado hoje?` }
    : { quando, titulo: 'Bom dia!', texto: 'Veja o que tem para hoje no Homya: leva um minuto.' };
}
