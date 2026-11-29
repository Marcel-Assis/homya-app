import { buscarCapacidade, type CapacidadeLab } from '../core/capacidades';
import { lerManifestoPlugin, type ManifestoPlugin } from './manifesto';

/** Definições sem registros pessoais. IDs de componentes são locais à definição. */
type Campo = { id: string; capacidade: 'registro.marcacao' | 'registro.numero'; nome: string };
type Painel = { id: string; capacidade: 'painel.resumo'; nome: string; campos: string[] };
export type ComponentePlugin = Campo | Painel;
export type ComposicaoPlugin = { manifesto: ManifestoPlugin; componentes: ComponentePlugin[] };
const idValido = (v: unknown): v is string => typeof v === 'string' && /^[a-z][a-z0-9-]{0,63}$/.test(v);
const objeto = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v);
function camposExatos(v: Record<string, unknown>, chaves: string[]): boolean {
  return Object.keys(v).length === chaves.length && chaves.every(k => Object.prototype.hasOwnProperty.call(v, k));
}
export function lerComposicaoPlugin(v: unknown): ComposicaoPlugin | null {
  if (!objeto(v) || !camposExatos(v, ['manifesto', 'componentes'])) return null;
  const manifesto = lerManifestoPlugin(v.manifesto);
  if (!manifesto || !Array.isArray(v.componentes) || v.componentes.length < 1 || v.componentes.length > 32) return null;
  const componentes: ComponentePlugin[] = [];
  for (const c of v.componentes) {
    if (!objeto(c) || !idValido(c.id) || typeof c.nome !== 'string' || !c.nome.trim() || c.nome.length > 120 || componentes.some(x => x.id === c.id)) return null;
    const ref = manifesto.capacidades.find(r => r.id === c.capacidade);
    if (!ref || !buscarCapacidade(ref.id, ref.versao)) return null;
    if (c.capacidade === 'painel.resumo') {
      if (!camposExatos(c, ['id','capacidade','nome','campos']) || !Array.isArray(c.campos) || !c.campos.length || c.campos.length > 32 || !c.campos.every(idValido) || new Set(c.campos).size !== c.campos.length) return null;
      componentes.push({ id: c.id, nome: c.nome.trim(), capacidade: c.capacidade, campos: [...c.campos] });
    } else if (c.capacidade === 'registro.numero' || c.capacidade === 'registro.marcacao') {
      if (!camposExatos(c, ['id','capacidade','nome'])) return null;
      componentes.push({ id: c.id, nome: c.nome.trim(), capacidade: c.capacidade });
    } else return null;
  }
  // Painéis referenciam apenas campos desta definição; não outros painéis ou IDs externos.
  const campos = new Set(componentes.filter(c => c.capacidade !== 'painel.resumo').map(c => c.id));
  if (componentes.some(c => c.capacidade === 'painel.resumo' && c.campos.some(id => !campos.has(id)))) return null;
  return { manifesto, componentes };
}
export function validarValorCampo(capacidade: CapacidadeLab, valor: unknown): boolean {
  if (capacidade === 'registro.marcacao') return typeof valor === 'boolean';
  if (capacidade === 'registro.numero') return typeof valor === 'number' && Number.isFinite(valor);
  return false;
}
