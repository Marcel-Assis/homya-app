/* Preparação isolada: não adiciona intenção ao contrato v1 nem anuncia ferramenta.
   Só tipos que o formulário manual suporta; gravação e registro dependem da migração. */
import { montarHabito, type FormHabito } from '../habitos/form';
export type BlocoHabito = { titulo: string } & (
  | { tipo: 'frequencia'; meta: number; periodo: 'day' | 'week' | 'month' }
  | { tipo: 'corrida'; meta: number; unidade: 'km' | 'dias'; dias?: number[] }
  | { tipo: 'contador'; meta: number; unidade: string; inicial?: number }
  | { tipo: 'medida'; meta: number; unidade: string; inicial: number }
);
const numero = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v) && Math.abs(v) < 1e8 && Math.round(v * 100) / 100 === v;
export function formHabitoComposto(b: BlocoHabito): FormHabito | null {
  if (typeof b.titulo !== 'string' || !b.titulo.trim() || b.titulo.trim().length > 60 || !numero(b.meta)) return null;
  const base = { title: b.titulo.trim(), priv: true };
  if (b.tipo === 'frequencia') {
    if (!['day','week','month'].includes(b.periodo) || !Number.isInteger(b.meta) || b.meta < 1 || b.meta > 9999) return null;
    return { ...base, kind: 'habit', target: String(b.meta), period: b.periodo };
  }
  if (b.tipo === 'corrida') {
    const dias = b.dias ?? [];
    if (!['km','dias'].includes(b.unidade) || !Array.isArray(dias) || dias.length > 7 || new Set(dias).size !== dias.length || !dias.every(d => Number.isInteger(d) && d >= 0 && d <= 6)) return null;
    if (b.meta <= 0 || b.meta > (b.unidade === 'dias' ? 7 : 300) || (b.unidade === 'dias' && (!Number.isInteger(b.meta) || (dias.length > 0 && b.meta !== dias.length)))) return null;
    return { ...base, kind: 'run', rmode: b.unidade === 'dias' ? 'days' : 'km', rt: String(b.meta), rwd: [...dias] };
  }
  if (b.tipo !== 'contador' && b.tipo !== 'medida') return null;
  if (typeof b.unidade !== 'string' || !b.unidade.trim() || b.unidade.trim().length > 20 || (b.inicial !== undefined && !numero(b.inicial))) return null;
  if (b.tipo === 'medida' && !numero(b.inicial)) return null;
  if (b.tipo === 'contador' && (b.meta <= 0 || (b.inicial !== undefined && b.inicial < 0))) return null;
  return { ...base, kind: b.tipo === 'contador' ? 'count' : 'number', target: String(b.meta), unit: b.unidade.trim(), start: b.inicial === undefined ? '' : String(b.inicial) };
}
export function montarHabitoComposto(b: BlocoHabito, hoje: string) {
  const f = formHabitoComposto(b);
  return f ? montarHabito(f, null, false, hoje) : { erro: { campo: 'tipo', frase: 'Confira os parâmetros do hábito.' } };
}
