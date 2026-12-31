/* O Homya é só da casa (Gus, 22/12/2026, DEC-M-228): "no Homya tudo será compartilhado; no Nivo tudo será individual".
   O que é da vida de uma pessoa sai da vista do app inteiro, num lugar só: soDaCasa tira dos dados tudo o que é "Só eu" (private) e
   as partes que são só da pessoa (hábitos, carro, bolsos, dívidas, Para assistir). Nada é apagado do banco: os dados inteiros seguem no
   provedor (dadosInteiros) para a página "Seu lado pessoal" mostrar e baixar o que vai para o Nivo. */
import type { TudoDaCasa } from '../dados';
import { ehHabito } from './habitos/base';
import { remedioDe } from './remedios';

type ComQuemVe = { private?: boolean | null };
const daCasa = <T extends ComQuemVe>(xs: T[]): T[] => (xs.some(x => x.private) ? xs.filter(x => !x.private) : xs);
/* os projetos (Tarefas › Projetos: uma reforma, uma mudança) moram na mesma tabela dos hábitos (goals, kind steps), mas são da casa:
   ficam, com as etapas marcadas (entradas do projeto). Até 24/12/2026 saíam junto com os hábitos e sumiam de Tarefas. */
const ehProjetoDaCasa = (g: { kind: string; private?: boolean | null }) => g.kind === 'steps' && !g.private;

/* os dados que o app mostra: só os da casa, todos compartilhados */
export function soDaCasa(d: TudoDaCasa): TudoDaCasa {
  return {
    ...d,
    /* o remédio é da saúde de uma pessoa (DEC-M-228): sai do Hoje e de Tarefas mesmo quando estava como da casa; fica guardado */
    tarefas: daCasa(d.tarefas).filter(t => !remedioDe(t)),
    conclusoes: daCasa(d.conclusoes),
    contas: daCasa(d.contas),
    compromissos: daCasa(d.compromissos),
    outros: daCasa(d.outros),
    listasProntas: daCasa(d.listasProntas),
    idas: daCasa(d.idas),
    gastos: daCasa(d.gastos),
    extras: daCasa(d.extras),
    notas: daCasa(d.notas),
    receitas: daCasa(d.receitas),
    /* objetivos só da casa: a dívida é do dinheiro de uma pessoa */
    objetivos: d.objetivos.filter(g => !g.private && g.kind !== 'debt'),
    habitos: d.habitos.filter(ehProjetoDaCasa),
    entradas: (ids => d.entradas.filter(e => ids.has(e.goal_id)))(new Set(d.habitos.filter(ehProjetoDaCasa).map(g => g.id))),
    /* só da pessoa: vão inteiros para o Nivo */
    notasSemana: [],
    semanasIA: [],
    /* o Hoje junto com o Nivo (DEC-M-241): só o bloco Do Nivo e os Ajustes leem, de dadosInteiros */
    nivoHoje: [],
    nivoLigacao: null,
    duplas: [],
    bolsos: [],
    coach: null,
    carros: [],
    abastecimentos: [],
    itensCarro: [],
    filmes: [],
    pessoasFilmes: [],
  };
}

/* o que a pessoa tem de pessoal (o "Seu lado pessoal" da aba Você): só o que é dela, contado por tipo */
export type LadoPessoal = { habitos: number; projetos: number; remedios: number; tarefas: number; anotacoes: number; listas: number; contas: number; gastos: number; dividas: number; carros: number; total: number };
export function ladoPessoal(d: TudoDaCasa, eu: string | null): LadoPessoal {
  const meu = <T extends ComQuemVe & { created_by?: string | null; user_id?: string | null }>(xs: T[]) =>
    xs.filter(x => x.private && (x.created_by ?? x.user_id) === eu).length;
  const habitos = d.habitos.filter(g => g.created_by === eu && g.status !== 'archived' && ehHabito(g)).length;
  /* o projeto da casa voltou às telas; o Só eu continua guardado e conta aqui */
  const projetos = d.habitos.filter(g => g.created_by === eu && g.status !== 'archived' && g.kind === 'steps' && g.private).length;
  const tarefas = d.tarefas.filter(t => t.private && t.created_by === eu && !remedioDe(t)).length;
  /* cada remédio conta uma vez, com todos os horários juntos (opts.rem.g) */
  const remedios = new Set(d.tarefas.filter(t => t.created_by === eu).map(t => remedioDe(t)?.g).filter(Boolean)).size;
  const anotacoes = meu(d.notas);
  const listas = new Set(d.outros.filter(o => o.private && o.created_by === eu).map(o => o.list)).size;
  const contas = meu(d.contas);
  const gastos = meu(d.gastos);
  const dividas = d.objetivos.filter(g => g.created_by === eu && (g.private || g.kind === 'debt')).length;
  const carros = d.carros.length;
  return { habitos, projetos, remedios, tarefas, anotacoes, listas, contas, gastos, dividas, carros, total: habitos + projetos + remedios + tarefas + anotacoes + listas + contas + gastos + dividas + carros };
}

/* o endereço do Nivo, o app pessoal (Marcel, 31/12/2026: homya.app/nivo, pelo worker/index.ts); app_config.flags.nivo_url troca sem build novo */
export const NIVO_URL = 'https://homya.app/nivo';
export const enderecoDoNivo = (flags: Record<string, unknown> | null | undefined) =>
  typeof flags?.nivo_url === 'string' && /^https:\/\//.test(flags.nivo_url) ? flags.nivo_url : NIVO_URL;
/* "Abrir o Nivo" leva tudo num toque (Marcel, 27/12/2026: "achei que enviava os dados"): quem ainda não levou abre /homya/trazer do Nivo,
   que pede a conta do Nivo (entrar ou criar) e já abre o Entrar com o Homya; quem já levou abre o Nivo no começo */
export const CAMINHO_DE_TRAZER = '/homya/trazer';
export const abrirNivoEm = (nivo: string, levado: string | null | undefined) => (levado ? nivo : nivo.replace(/\/$/, '') + CAMINHO_DE_TRAZER);

/* Entrar com o Homya (combinado integracao-homya v4): o app Nivo é reconhecido pelo client_id do OAuth gravado no banco
   (app_config.flags.nivo_client_id). A mesma regra está em supabase/functions/homya-mcp/nivo.ts (o teste confere as duas). */
export function clienteDoNivo(flags: unknown): string {
  const v = (flags as Record<string, unknown> | null)?.nivo_client_id;
  return typeof v === 'string' && /^[0-9a-f-]{36}$/i.test(v) ? v.toLowerCase() : '';
}
/* o que o Nivo leva (a tela de permitir mostra esta lista; é o que nivo.ts põe no pacote) */
export const O_QUE_VAI_PARA_O_NIVO = [
  'Seus hábitos e o que você marcou neles',
  'Tarefas, anotações, listas e compromissos que eram só seus',
  'Suas contas, gastos, bolsos e objetivos pessoais',
  'Suas notas e resumos da semana',
];
/* "Levado para o Nivo em 24/12" (a marca que o Homya grava no cadastro quando o Nivo leva) */
export function textoDoLevado(meta: Record<string, unknown> | null | undefined): string {
  const v = typeof meta?.nivo_levado_em === 'string' ? new Date(meta.nivo_levado_em) : null;
  if (!v || Number.isNaN(v.getTime())) return '';
  const d = v.toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit', timeZone: 'America/Sao_Paulo' });
  return `Levado para o Nivo em ${d}`;
}

/* "Guardado para você: 3 hábitos, 2 tarefas só suas e 1 anotação." (linguagem simples, só o que existe) */
export function textoDoLadoPessoal(p: LadoPessoal): string {
  const n = (q: number, um: string, varios: string) => (q ? `${q} ${q === 1 ? um : varios}` : '');
  const partes = [
    n(p.habitos, 'hábito', 'hábitos'),
    n(p.remedios, 'remédio', 'remédios'),
    n(p.projetos, 'projeto só seu', 'projetos só seus'),
    n(p.tarefas, 'tarefa só sua', 'tarefas só suas'),
    n(p.anotacoes, 'anotação', 'anotações'),
    n(p.listas, 'lista', 'listas'),
    n(p.contas, 'conta pessoal', 'contas pessoais'),
    n(p.gastos, 'gasto pessoal', 'gastos pessoais'),
    n(p.dividas, 'dívida ou objetivo seu', 'dívidas ou objetivos seus'),
    n(p.carros, 'carro', 'carros'),
  ].filter(Boolean);
  if (!partes.length) return '';
  const lista = partes.length === 1 ? partes[0] : `${partes.slice(0, -1).join(', ')} e ${partes[partes.length - 1]}`;
  return `Guardado para você: ${lista}.`;
}

/* as páginas do que era só da pessoa (DEC-M-228): o endereço antigo (um aviso, um favorito, um link) leva para a aba Você, onde
   ficam o "Seu lado pessoal" e o Abrir o Nivo */
const DO_NIVO = [
  '/habito', '/rotina', '/carro', '/eu/listas', '/eu/semana',
  '/financas/bolsos', '/financas/dividas', '/financas/checkup', '/financas/coach', '/financas/negociar', '/financas/quitei',
  '/financas/imprevisto', '/financas/parcelas',
];
export const ehDoNivo = (rota: string | null | undefined): boolean =>
  !!rota && DO_NIVO.some(p => rota === p || rota.startsWith(`${p}/`));

/* as páginas que saíram no enxugamento (Gus 27/12/2026, DEC-M-249): o endereço antigo leva para a aba de onde ela era. O Para
   assistir voltou (o Gus decidiu que é da casa), então saiu da lista do Nivo acima */
const SAIRAM: [string, '/casa' | '/compras' | '/financas' | '/voce'][] = [
  ['/casa/pets', '/casa'], ['/casa/mural', '/casa'],
  ['/compras/mercado-da-casa', '/compras'], ['/compras/ritmo', '/compras'],
  ['/financas/calendario', '/financas'], ['/financas/virada', '/financas'], ['/financas/objetivos', '/financas'], ['/financas/objetivo', '/financas'],
  ['/eu/personalizar', '/voce'], ['/eu/ajustes/pausa', '/voce'], ['/eu/mensagens', '/voce'], ['/eu/mya', '/voce'], ['/eu/perfil/bordas', '/voce'], ['/eu/perfil/titulo', '/voce'],
];
/* para onde vai quem abre um endereço que não existe mais: a aba Você (o que foi para o Nivo) ou a aba da página que saiu */
export function destinoDoQueSaiu(rota: string | null | undefined): '/eu' | '/casa' | '/compras' | '/financas' | '/voce' | null {
  if (!rota) return null;
  if (ehDoNivo(rota)) return '/eu';
  return SAIRAM.find(([p]) => rota === p || rota.startsWith(`${p}/`))?.[1] ?? null;
}
