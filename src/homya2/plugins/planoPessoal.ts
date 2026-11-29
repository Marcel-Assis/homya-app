/** Primeira fatia de plano pessoal: somente valores em memória, sem fila,
 * Auth, notificações, relógio global ou persistência. Reutiliza regras puras v1.
 * O chamador deve passar exclusivamente dados sintéticos neste piloto.
 */
import { diaDoPlano, periodoDoIndicador, preverDiaPlano, validarRascunhoPlano, valorDeMetrica, type PlanoPessoalV1 } from '../../dados/regras/planosPessoais';
import { aceitaEfeitoPlugin, transicionarPlugin, type AcaoPlugin, type InstalacaoPlugin } from './ciclo';
import { lerManifestoPlugin } from './manifesto';

type Marcacao = Readonly<{ atividade: string; dia: string; feita: boolean }>;
type Registro = Readonly<{ indicador: string; periodo: string; valor: number }>;
export type PlanoLab = Readonly<{ instalacao: InstalacaoPlugin; modelo: PlanoPessoalV1; marcacoes: readonly Marcacao[]; registros: readonly Registro[] }>;
type Pedido = { dono: string; revisao: number };

const manifesto = lerManifestoPlugin({ id: 'plano-pessoal', versao: 1, nome: 'Plano pessoal', capacidades: [
  { id: 'registro.marcacao', versao: 1 }, { id: 'registro.numero', versao: 1 }, { id: 'painel.resumo', versao: 1 },
] });
function corresponde(p: PlanoLab, pedido: Pedido) {
  return !!pedido.dono && p.instalacao.dono === pedido.dono && p.instalacao.revisao === pedido.revisao;
}
export function criarPlanoLab(dono: string, id: string, modelo: unknown): PlanoLab | null {
  if (!dono || !/^[a-zA-Z0-9_-]{1,80}$/.test(id) || !manifesto) return null;
  try {
    return { instalacao: { id, dono, manifestoId: manifesto.id, manifestoVersao: manifesto.versao, estado: 'rascunho', revisao: 0 },
      modelo: validarRascunhoPlano(modelo).plan, marcacoes: [], registros: [] };
  } catch { return null; }
}
export function configurarPlanoLab(p: PlanoLab, pedido: Pedido, modelo: unknown): PlanoLab | null {
  if (!corresponde(p, pedido) || p.instalacao.estado !== 'rascunho' || p.instalacao.revisao >= Number.MAX_SAFE_INTEGER) return null;
  try {
    const novo = validarRascunhoPlano(modelo).plan;
    if (novo.id !== p.modelo.id) return null;
    return { ...p, modelo: novo, instalacao: { ...p.instalacao, revisao: p.instalacao.revisao + 1 } };
  } catch { return null; }
}
export function mudarEstadoPlanoLab(p: PlanoLab, pedido: Pedido & { acao: AcaoPlugin; confirmado: boolean }): PlanoLab | null {
  if ((pedido.acao === 'ativar' || pedido.acao === 'reativar') && (!p.modelo.startDate || !p.modelo.cycleAnchorDate)) return null;
  const resultado = transicionarPlugin(p.instalacao, { dono: pedido.dono, revisaoEsperada: pedido.revisao, acao: pedido.acao, confirmado: pedido.confirmado });
  return resultado.ok ? { ...p, instalacao: resultado.instalacao } : null;
}
export function projetarHojePlanoLab(p: PlanoLab, pedido: Pedido, agora: Date) {
  if (!aceitaEfeitoPlugin(p.instalacao, pedido.dono, pedido.revisao)) return null;
  try {
    const dia = diaDoPlano(p.modelo.timezone, agora);
    const previa = preverDiaPlano(p.modelo, dia);
    if (previa.estado !== 'previa') return null;
    return {
      dia, numeroDia: previa.numeroDia,
      atividades: previa.atividades.filter(a => a.recordMode === 'done').map(a => ({
        id: a.id, nome: a.name, horario: a.time, feita: p.marcacoes.some(m => m.atividade === a.id && m.dia === dia && m.feita),
      })),
      indicadores: p.modelo.metrics.filter(m => p.modelo.checkInFrequency !== 'off' || m.kind !== 'rating').map(m => {
        const periodo = periodoDoIndicador(dia, m.frequency);
        return { id: m.id, nome: m.name, unidade: m.unit, periodo, valor: p.registros.find(r => r.indicador === m.id && r.periodo === periodo)?.valor ?? null };
      }),
    };
  } catch { return null; }
}
export function marcarAtividadePlanoLab(p: PlanoLab, pedido: Pedido & { atividade: string; dia: string; feita: boolean }, agora: Date): PlanoLab | null {
  const hoje = projetarHojePlanoLab(p, pedido, agora);
  if (!hoje || hoje.dia !== pedido.dia || typeof pedido.feita !== 'boolean' || !hoje.atividades.some(a => a.id === pedido.atividade)) return null;
  const marcacoes = p.marcacoes.filter(m => m.atividade !== pedido.atividade || m.dia !== hoje.dia);
  return { ...p, marcacoes: [...marcacoes, { atividade: pedido.atividade, dia: hoje.dia, feita: pedido.feita }] };
}
export function registrarIndicadorPlanoLab(p: PlanoLab, pedido: Pedido & { indicador: string; periodo: string; valor: unknown }, agora: Date): PlanoLab | null {
  const hoje = projetarHojePlanoLab(p, pedido, agora);
  const indicador = hoje?.indicadores.find(i => i.id === pedido.indicador && i.periodo === pedido.periodo);
  const metrica = p.modelo.metrics.find(m => m.id === pedido.indicador);
  if (!indicador || !metrica) return null;
  try {
    const valor = valorDeMetrica(metrica, pedido.valor);
    const registros = p.registros.filter(r => r.indicador !== pedido.indicador || r.periodo !== pedido.periodo);
    return { ...p, registros: valor === null ? registros : [...registros, { indicador: pedido.indicador, periodo: pedido.periodo, valor }] };
  } catch { return null; }
}
/** Exporta apenas definição validada; não exporta conta, instalação ou histórico. */
export function exportarModeloPlanoLab(p: PlanoLab, pedido: Pedido): string | null {
  if (!corresponde(p, pedido) || p.instalacao.estado === 'removido') return null;
  try { return JSON.stringify(validarRascunhoPlano(p.modelo)); } catch { return null; }
}
