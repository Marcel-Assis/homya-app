/* Mesma validação no servidor e no app; montagem pelo formulário manual. */
import { blocoHabitoValido, type BlocoHabito } from '../../../../supabase/functions/assistente/contrato';
import { montarHabito, type FormHabito } from '../habitos/form';
export type { BlocoHabito };
export function formHabitoComposto(b: BlocoHabito): FormHabito | null {
  if (!blocoHabitoValido(b)) return null;
  const base = { title: b.titulo.trim(), priv: true };
  if (b.tipo === 'frequencia') return { ...base, kind: 'habit', target: String(b.meta), period: b.periodo };
  if (b.tipo === 'corrida') return { ...base, kind: 'run', rmode: b.unidade === 'dias' ? 'days' : 'km', rt: String(b.meta), rwd: [...(b.dias ?? [])] };
  return { ...base, kind: b.tipo === 'contador' ? 'count' : 'number', target: String(b.meta), unit: b.unidade.trim(), start: b.inicial === undefined ? '' : String(b.inicial) };
}
export function montarHabitoComposto(b: BlocoHabito, hoje: string) {
  const f = formHabitoComposto(b);
  return f ? montarHabito(f, null, false, hoje) : { erro: { campo: 'tipo', frase: 'Confira os parâmetros do hábito.' } };
}
export function fraseHabito(b: BlocoHabito): string {
  const dias = ['dom','seg','ter','qua','qui','sex','sáb'];
  const meta = b.tipo === 'frequencia' ? b.meta + ' vezes por ' + ({day:'dia',week:'semana',month:'mês'}[b.periodo]) :
    b.tipo === 'corrida' ? b.meta + ' ' + b.unidade + ' por semana' + (b.dias?.length ? ' (' + b.dias.map(d=>dias[d]).join(', ') + ')' : '') :
    b.meta + ' ' + b.unidade + (b.inicial !== undefined ? ' · inicial: ' + b.inicial : '');
  return `Criar hábito "${b.titulo.trim()}" · ${meta} · Só eu`;
}
