/* O Próximo passo (G16 do PWA: trilhaData, firstStepsCompact e checkSteps em js/help.js), sem tela e sem rede (testado em
   __tests__/passo.test.ts): uma trilha de até 8 passos, um por vez, no fim do Hoje, com "Me mostre". Recompensa única ao terminar:
   a borda Estreia (members.steps_stage = 2, que também dá o título Morador oficial). Os mesmos ids do PWA (guide_done), então o passo
   feito num app vale no outro. Passo feito uma vez fica feito: apagar o hábito ou trocar de aparelho não desfaz.
   No app instalado não há "Instalar na tela de início"; sem avisos no aparelho (simulador, navegador sem Web Push, iPhone fora da Tela de Início), o passo das notificações sai. */
export type AcaoPasso = 'anotar' | 'tarefas' | 'compras' | 'convidar' | 'dinheiro' | 'habito' | 'avisos' | 'aparencia';
export type Passo = { id: string; titulo: string; feito: boolean; acao: AcaoPasso };

export const STEP_BORDER = 11;
export const TRILHA_FEITA = 2;

export type EntradaTrilha = {
  /* o que a pessoa já fez, lido dos dados (agora) */
  conclusoes: number;
  /* tarefas que a pessoa criou (o primeiro passo: anotar antes de concluir) */
  tarefas?: number;
  compras: number;
  membros: number;
  sozinho: boolean;
  /* responsável (não dependente) com Dinheiro ligado */
  contasDaCasa: boolean | null;
  /* Hábitos ligado: quantos hábitos a pessoa criou */
  habitos: number | null;
  /* avisos neste aparelho: null quando não há (web, simulador) */
  avisos: boolean | null;
  /* os passos já marcados na conta (get_prefs.guide_done) */
  guias: string[];
  /* o tema já foi escolhido (Aparência aberta) */
  aparencia: boolean;
};

export function trilha(e: EntradaTrilha): Passo[] {
  const teve = (id: string, agora: boolean) => agora || e.guias.includes(id);
  const xs: (Passo | null)[] = [
    /* anotar vem antes de concluir: o primeiro passo não pede para concluir o que ainda não existe (avaliação de iniciantes, 30/10) */
    { id: 'ppnote', titulo: 'Anotar a sua primeira tarefa', feito: teve('ppnote', (e.tarefas ?? 0) > 0 || e.conclusoes > 0), acao: 'anotar' },
    { id: 'pptask', titulo: 'Concluir uma tarefa', feito: teve('pptask', e.conclusoes > 0), acao: 'tarefas' },
    { id: 'ppshop', titulo: 'Pôr um item na lista', feito: teve('ppshop', e.compras > 0), acao: 'compras' },
    { id: 'ppinvite', titulo: e.sozinho ? 'Contar que você mora sozinho' : 'Convidar quem mora com você', feito: teve('ppinvite', e.membros >= 2 || e.sozinho), acao: 'convidar' },
    e.contasDaCasa == null ? null : { id: 'ppbill', titulo: 'Cadastrar uma conta da casa', feito: teve('ppbill', e.contasDaCasa), acao: 'dinheiro' },
    e.habitos == null && !e.guias.includes('goal') ? null : { id: 'goal', titulo: 'Definir seu primeiro hábito', feito: teve('goal', (e.habitos ?? 0) > 0), acao: 'habito' },
    e.avisos == null ? null : { id: 'pppush', titulo: 'Ativar as notificações', feito: teve('pppush', e.avisos), acao: 'avisos' },
    { id: 'pplook', titulo: 'Escolher o tema', feito: teve('pplook', e.aparencia), acao: 'aparencia' },
  ];
  return xs.filter((x): x is Passo => !!x).slice(0, 8);
}

/* para onde o "Me mostre" leva cada passo que é uma tela; o convite abre a janela de convidar por cima da Casa
   (só ir para a Casa deixava a pessoa procurando onde convidar, Gus 31/10) */
export const ROTA_DO_PASSO: Partial<Record<AcaoPasso, string>> = {
  tarefas: '/tarefas',
  compras: '/compras',
  convidar: '/casa?abrir=convite',
  dinheiro: '/dinheiro',
  habito: '/eu',
};

/* vistos na conta (user_state.guide_done, pelo useDicas): o Próximo passo escondido e o fim da trilha já comemorado */
export const PP_FECHADO = 'ppfechado';
export const PP_FIM = 'ppfim';

/* os passos feitos agora que ainda não estão na conta (para marcar uma vez, com mark_guide_done) */
/* o progresso conta a casa criada como o primeiro passo feito (é um passo de verdade: quem chega aqui já criou ou entrou numa casa) */
export const progressoDaTrilha = (xs: Passo[]) => ({ feitos: xs.filter(x => x.feito).length + 1, total: xs.length + 1 });

export const paraMarcar = (xs: Passo[], guias: string[]) => xs.filter(x => x.feito && !guias.includes(x.id)).map(x => x.id);

/* a etapa sobe para 2 (a borda Estreia) quando todos os passos estão feitos; quem já passou fica onde está */
export const novaEtapa = (xs: Passo[], etapa: number | null | undefined) => ((etapa || 0) < TRILHA_FEITA && xs.length > 0 && xs.every(x => x.feito) ? TRILHA_FEITA : null);
