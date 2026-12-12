/* Boas-vindas de quem ainda não tem casa (renderOnboarding, ONB_* e doOnboard em js/auth.js do PWA): uma pergunta por tela.
   Criar: seu apelido · com quem você mora · nome da casa (sozinho(a) pula, a casa ganha um nome pronto) · "O que você quer
   resolver agora?" · o resumo, com a chave para desligar cada coisa. Convite: o código e o seu apelido.
   A pessoa diz a necessidade, não a aba: cada resposta liga o que ajuda nela e nada some (todas as abas continuam no menu).
   As chaves são as do PWA, para a escolha valer nos dois apps. */

import { dobrar, lerConta, MAX_PARTES, separar } from './anotar';
import { colunasDe, formDe, type FormTarefa } from './tarefas';
import { hojeStr } from '@/lib/datas';

export type Caminho = 'criar' | 'entrar';
export type ComQuem = 'alone' | 'couple' | 'family' | 'shared';
export type Passo = 'entrada' | 'codigo' | 'apelido' | 'quem' | 'casa' | 'cor' | 'tarefas' | 'metas';

/* [valor, rótulo, a frase de baixo] */
export const COM_QUEM: [ComQuem, string, string][] = [
  /* as frases não prometem o que só uma serve (Gus, 05/12: casal e família também dividem contas; quem mora sozinho também quer o resto) */
  ['alone', 'Sozinho(a)', 'Tarefas, contas e compras de uma casa só sua'],
  ['couple', 'Casal', 'Tarefas, contas e compras a dois'],
  ['family', 'Família', 'Para a casa toda, com perfil para as crianças'],
  ['shared', 'República', 'Tarefas e contas divididas entre todos'],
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
/* na pergunta "O que você quer resolver agora?" as tarefas da casa não aparecem: elas têm a pergunta delas (Gus, 05/12/2026) */
export const metasNaPergunta = (sozinho: boolean) => metasDe(sozinho).filter(m => m[0] !== 'dividir');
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
  contas: ['Contas do mês', 'em Finanças'],
  gastos: ['Gastos do dia a dia', 'em Finanças'],
  juntar: ['Juntar dinheiro', 'em Finanças'],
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
export type ItemResumo = 'amanha' | 'mercado' | 'cinco' | 'game';
export const RESUMO: [ItemResumo, string, Meta[] | null, boolean][] = [
  ['amanha', 'À noite, o que vem amanhã', ['lembrar'], true],
  ['mercado', 'O que falta comprar', ['mercado'], true],
  /* primeiros dias (curadoria 01/11, aprovado pelo Gus): a lista já começa com 5 itens comuns, para apagar ou marcar; a
     primeira tela útil chega antes do primeiro trabalho */
  ['cinco', '5 itens comuns na lista para começar', ['mercado'], false],
  ['game', 'Liga das casas, bordas e títulos', null, false],
];
/* a frase que explica os pontos, embaixo da chave (quem chega não sabe o que são) */
/* o placar saiu de vista (DEC-M-035): os pontos seguem por trás, para a liga e o nível */
export const NOTA_PONTOS = 'Cada tarefa feita conta para a liga das casas e libera bordas e títulos.';
export const resumoDe = (metas: Meta[], sozinho: boolean) => {
  const on = metasLigadas(metas, sozinho);
  return RESUMO.filter(r => !r[2] || r[2].some(m => on.includes(m)));
};
/* sem mexer, tudo vem ligado; sozinho(a), os pontos começam desligados ("lista calma, sem ranking"), e dá para ligar ali mesmo */
export const ligadoNoResumo = (res: Partial<Record<ItemResumo, boolean>>, k: ItemResumo, sozinho: boolean) => res[k] ?? !(k === 'game' && sozinho);

/* ---------- entrada em 3 telas (Gus 12/12/2026, P0 da avaliação, prints e1-e3, DEC-M-104) ----------
   1ª tela: entrar (src/app/entrar.tsx). 2ª: o que resolver primeiro, o que a casa já tem e se mora sozinho(a): "Montar a casa"
   cria a casa com um nome pronto. 3ª: "A casa está pronta", com quem paga cada conta e o convite. Cor, avisos e o presente ficam
   para depois, no Hoje (os avisos aparecem depois do 1º "pagou"). Quem tem convite: o código e o apelido numa tela só. */
export type Foco = 'contas' | 'dinheiro' | 'tarefas' | 'compras';
/* [valor, rótulo, a frase de quem mora junto, a frase de quem mora sozinho(a)]. "O dinheiro do mês" (Gus 12/12/2026 11:42, print
   v2-boas-vindas-dinheiro): a Finanças é a base do Plus, e o presente de 14 dias abre no "Montar a casa"; por isso o objetivo do
   check-up (só do Plus, Gus 10:43Z) pode ser perguntado aqui e a 3ª tela leva ao check-up já com ele respondido. */
export const FOCOS: [Foco, string, string, string][] = [
  ['contas', 'Contas da casa', 'quem paga cada uma, e o aviso quando alguém pagou', 'o que vence e quando, sem susto'],
  ['dinheiro', 'O dinheiro do mês', 'quanto pode gastar, quanto sobra e as dívidas', 'quanto pode gastar, quanto sobra e as dívidas'],
  ['tarefas', 'Tarefas', 'de quem é a vez da louça', 'o que fazer em casa, sem esquecer'],
  ['compras', 'Compras', 'a lista do mercado de todos', 'a lista do mercado sempre à mão'],
];
export const passosDe = (c: Caminho): Passo[] => (c === 'entrar' ? ['codigo'] : ['entrada']);
/* as necessidades que o foco liga (o Hoje mostra os primeiros passos por elas) */
export const metasDoFoco = (f: Foco, sozinho: boolean): Meta[] =>
  f === 'contas' ? ['contas'] : f === 'dinheiro' ? ['gastos'] : f === 'tarefas' ? [sozinho ? 'lembrar' : 'dividir'] : ['mercado'];
/* o endereço do check-up já com o objetivo das boas-vindas (a 1ª pergunta do check-up: regras/checkup.ts) */
export const checkupComObjetivo = (objetivo: string) => `/financas/checkup?objetivo=${encodeURIComponent(objetivo)}`;

/* as contas tocadas nas fichas, quando não vieram escritas: vencem no dia 10, sem valor (a pessoa ajusta depois) */
export const CONTAS_PRONTAS = ['Luz', 'Internet', 'Água', 'Aluguel', 'Gás'];
export const DIA_DA_FICHA = 10;
export type ContaNova = { titulo: string; valor: number | null; diaVence: number; inicio: string };
/* "luz 180 dia 10, internet 120 dia 15" pela mesma leitura do Anotar, mais as fichas que não estão no texto */
export function contasDaEntrada(texto: string, fichas: string[], hoje = hojeStr()): ContaNova[] {
  const lidas = separar(texto)
    .map(b => lerConta(b, hoje))
    .filter(c => c.titulo.trim());
  const tem = new Set(lidas.map(c => dobrar(c.titulo)));
  const dasFichas = fichas.filter(f => !tem.has(dobrar(f))).map(f => lerConta(`${f} dia ${DIA_DA_FICHA}`, hoje));
  return [...lidas, ...dasFichas].slice(0, MAX_PARTES).map(c => ({ titulo: c.titulo.slice(0, 60), valor: c.valor, diaVence: c.diaVence, inicio: c.inicio }));
}
/* o que falta comprar: o texto separado por vírgula e as fichas, sem repetir */
export function comprasDaEntrada(texto: string, fichas: string[]): string[] {
  const out: string[] = [];
  for (const t of [...separar(texto), ...fichas]) {
    const x = t.trim().slice(0, 80);
    if (x && !out.some(o => dobrar(o) === dobrar(x))) out.push(x.charAt(0).toUpperCase() + x.slice(1));
  }
  return out.slice(0, MAX_PARTES);
}
/* o convite (Gus 12/12/2026: "no compartilhar não coloque a conta"): só quem chama, o código e o link */
export const mensagemDoConvite = (quem: string, codigo: string, link: string) =>
  `${quem.trim() ? `${quem.trim()} te chamou` : 'Você foi chamado(a)'} para a casa no Homya. Entre com o código ${codigo}: ${link}`;

/* o primeiro nome do cadastro da Apple ou do Google (user_metadata), para chamar a pessoa pelo nome; sem ele, o apelido é perguntado */
export function nomeDoCadastro(meta: Record<string, unknown> | null | undefined): string {
  const m = meta ?? {};
  const txt = (k: string) => (typeof m[k] === 'string' ? (m[k] as string).trim() : '');
  const n = txt('given_name') || txt('first_name') || txt('full_name').split(/\s+/)[0] || txt('name').split(/\s+/)[0];
  return n.includes('@') ? '' : n.slice(0, 20);
}

/* ---------- as tarefas da casa (a pergunta "Quais tarefas a casa tem toda semana?") ----------
   As mais comuns já vêm marcadas, com dias e horário que a pessoa troca tocando na linha. semana: 0 = domingo; hora '' = sem hora */
export type TarefaPronta = { id: string; titulo: string; semana: number[]; hora: string; marcada: boolean };
export const TODO_DIA = [0, 1, 2, 3, 4, 5, 6];
export const TAREFAS_PRONTAS: TarefaPronta[] = [
  { id: 'louca', titulo: 'Lavar a louça', semana: TODO_DIA, hora: '21:00', marcada: true },
  { id: 'lixo', titulo: 'Tirar o lixo', semana: [2, 5], hora: '19:00', marcada: true },
  { id: 'banheiro', titulo: 'Limpar o banheiro', semana: [6], hora: '', marcada: true },
  { id: 'roupa', titulo: 'Lavar roupa', semana: [3], hora: '', marcada: true },
  { id: 'varrer', titulo: 'Varrer a casa', semana: [6], hora: '', marcada: false },
  { id: 'plantas', titulo: 'Regar as plantas', semana: [1, 4], hora: '', marcada: false },
  { id: 'pet', titulo: 'Cuidar do pet', semana: TODO_DIA, hora: '', marcada: false },
  { id: 'cama', titulo: 'Trocar a roupa de cama', semana: [0], hora: '', marcada: false },
];
/* "Revezando entre vocês": o banco põe quem entrar na vez (opts.rj, v197); "Cada um escolhe": a tarefa fica sem dono */
export type Divisao = 'revezar' | 'livre';
export const DIVISOES: [Divisao, string][] = [
  ['revezar', 'Revezando entre vocês'],
  ['livre', 'Cada um pega a que quiser'],
];
const SEG_A_DOM = [1, 2, 3, 4, 5, 6, 0];
const DIA_CURTO = ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sáb'];
/* "todo dia · 21h", "ter e sex · 19h", "sábado" */
export function quandoDaTarefa(t: Pick<TarefaPronta, 'semana' | 'hora'>): string {
  const w = [...new Set(t.semana)].sort((a, b) => SEG_A_DOM.indexOf(a) - SEG_A_DOM.indexOf(b));
  const k = w.join('');
  const dias =
    w.length === 7 ? 'todo dia' : k === '12345' ? 'dias úteis' : k === '60' ? 'fim de semana' : w.length === 1 ? ['domingo', 'segunda', 'terça', 'quarta', 'quinta', 'sexta', 'sábado'][w[0]] : w.map(i => DIA_CURTO[i]).join(', ').replace(/, ([^,]*)$/, ' e $1');
  const h = t.hora ? (t.hora.endsWith(':00') ? `${Number(t.hora.slice(0, 2))}h` : t.hora) : '';
  return [dias, h].filter(Boolean).join(' · ');
}

/* do que a pessoa marcou para as colunas da tarefa (tasks): toda semana nos dias escolhidos (os 7 = todo dia), na hora escolhida.
   Revezando e morando junto: começa com quem criou e leva opts.rj, para o banco pôr na vez quem entrar (v197) */
export function colunasDaTarefaPronta(t: Pick<TarefaPronta, 'titulo' | 'semana' | 'hora'>, divisao: Divisao, sozinho: boolean, hoje: string, eu: string) {
  const semana = [...new Set(t.semana)];
  const todoDia = semana.length === 7;
  const rj = !sozinho && divisao === 'revezar';
  const f: FormTarefa = { ...formDe(null, hoje), titulo: t.titulo, hora: t.hora, repete: todoDia ? 'd' : 'w', cada: 1, semana: semana.length ? semana : [new Date(`${hoje}T12:00:00`).getDay()], quem: rj ? eu : '', revezarAoEntrar: rj };
  return colunasDe(f);
}

/* ---------- "Como você conheceu o Homya?" (opcional; private.origem_cadastro, v197) ---------- */
export type Origem = 'indicacao' | 'instagram' | 'tiktok' | 'youtube' | 'google' | 'loja' | 'outro';
export const ORIGENS: [Origem, string][] = [
  ['indicacao', 'Indicação de alguém'],
  ['instagram', 'Instagram'],
  ['tiktok', 'TikTok'],
  ['youtube', 'YouTube'],
  ['google', 'Pesquisa no Google'],
  ['loja', 'Na loja de apps'],
  ['outro', 'Outro'],
];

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
    cinco: linhas.some(l => l[0] === 'cinco') && on('cinco'),
  };
}

/* Primeiros passos do Hoje (welcomeSteps do PWA): saem do que a pessoa respondeu no começo, na ordem das respostas, até 3; sem
   respostas (quem entrou por convite), tarefas, compras e contas. Cada um abre a janela de criar o que pede (CRIAR_DO_PASSO, Blocos.tsx).
   O que cada um precisa para valer: contas e gastos, quem vê Finanças; compras, quem usa a lista; hábitos, a aba ligada; dividir, casa com mais gente */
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

/* a etapa das boas-vindas para o painel (evento "bv", aba Funil): a tela de escolha, cada passo das perguntas e cada fase depois */
export const etapaDasBoasVindas = (fase: string, caminho: Caminho | null, passo: Passo | undefined): string =>
  fase !== 'perguntas' ? fase : !caminho ? 'inicio' : passo ?? 'inicio';

/* "Meio a meio" na 3ª tela (12/12/2026): o banco só aceita a divisão com 2 a 6 partes (bills_split_check). Com uma pessoa só na
   casa, a escolha fica guardada no aparelho e vira a divisão igual entre todos quando alguém entra (useMeioAMeioPendente) */
export const divisaoIgual = (membros: string[]) => (membros.length < 2 ? null : { mode: 'eq' as const, parts: membros.slice(0, 6).map(u => ({ u, v: null })) });

/* "para dividir a luz", "para dividir o aluguel": o motivo do convite que vem de uma conta sem dono (print c1) */
export function comArtigo(titulo: string) {
  const t = titulo.trim().toLowerCase();
  const a = /^(luz|internet|água|agua|energia|conta|fatura|parcela|mensalidade|academia|tv|net|feira|faxina)/.test(dobrar(t)) || (/a$/.test(t) && !/(dia|sistema|problema|tema|clima)$/.test(t)) ? 'a' : 'o';
  return `${a} ${t}`;
}
