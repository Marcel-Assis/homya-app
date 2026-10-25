/* O nível de acesso de cada morador, sem tela e sem rede (testado em __tests__/morador.test.ts), como PERMS, permOf e accessHtml do
   PWA (js/core.js e js/house.js). Responsável pode tudo; dependente tem as chaves que um responsável liga. Ver e concluir tarefas,
   cronômetro, pontos e títulos ficam sempre liberados. Quem grava é set_member_access (v34), que confere tudo de novo no banco. */

/* chave, o que a pessoa pode fazer e o padrão (vale até um responsável mudar) */
export const PERMISSOES: [string, string, boolean][] = [
  ['shop', 'Usar a lista de compras', true],
  ['own_tasks', 'Criar tarefas para si', true],
  ['mural', 'Escrever no mural', true],
  ['edit_tasks', 'Passar tarefas para outras pessoas', false],
  ['bills', 'Ver a aba Dinheiro', false],
  ['house', 'Mudar as configurações da casa', false],
  ['global_rank', 'Aparecer nas ligas entre casas', false],
  ['task_ok', 'Ganhar pontos sem o ok de um responsável', true],
];
export const PADRAO: Record<string, boolean> = Object.fromEntries(PERMISSOES.map(([k, , v]) => [k, v]));

type ComAcesso = { user_id: string; role?: string | null; perms?: Record<string, boolean> | null };
export const ehResponsavel = (m?: ComAcesso | null) => !!m && m.role !== 'dependent';
export const permDe = (m: ComAcesso | null | undefined, k: string) => ehResponsavel(m) || (m?.perms?.[k] ?? PADRAO[k] ?? false);

/* quem vê a parte "Nível de acesso" no perfil de outro morador: só um responsável, e não no próprio perfil */
export const podeMudarAcesso = (membros: ComAcesso[], eu: string, alvo: string) => alvo !== eu && ehResponsavel(membros.find(m => m.user_id === eu));

/* a mudança que o banco recusaria: a casa precisa de pelo menos um responsável */
export function erroDoAcesso(membros: ComAcesso[], alvo: string, papel: 'admin' | 'dependent') {
  if (papel === 'admin') return null;
  return membros.some(m => m.user_id !== alvo && ehResponsavel(m)) ? null : 'A casa precisa de pelo menos um responsável.';
}

/* os pontos da tarefa esperam o ok de um responsável (N7 do PWA, igual ao complete_task): dependente com "Ganhar pontos sem o ok"
   desligado, numa tarefa da casa; a só sua não dá pontos para a casa e não espera nada */
export const pontosEsperam = (m: ComAcesso | null | undefined, t: { private?: boolean | null }) => m?.role === 'dependent' && !permDe(m, 'task_ok') && !t.private;
/* os pontos de cada um, como o banco dá (complete_task, v153): 10, mais 5 no prazo, divididos para cima entre quem fez junto (15 para dois = 8) */
export const pontosDeCada = (prazo: string, dia: string, n = 1) => Math.ceil((10 + (dia <= prazo ? 5 : 0)) / Math.max(1, n));
/* o aviso de feita: com os pontos esperando, diz que valem quando um responsável aprovar */
export const textoDeFeita = (titulo: string, espera: boolean, pts: number) => (espera && pts > 0 ? `Feita! Os ${pts} pts valem quando um responsável aprovar` : `Feita: ${titulo}`);
