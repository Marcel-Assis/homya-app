/* Homya 2.0 — do pedido entendido (intenções v1) à revisão que a pessoa aprova (F13). Puro: o mesmo caminho para a IA e para o
   intérprete local. Replanejar passa pelo planejador; o resto vira operação direta. Nada aqui grava. */
import { ferramentasAplicaveis, ferramentaAplicavel, type Pedido } from '../../../../supabase/functions/assistente/contrato';
import type { ItemDia } from './planejador';
import { planejarDia } from './planejador';
import { operacoesDiretas, operacoesDoDia, type Operacao, type Revisao } from './operacoes';
import type { DiaDoAssistente } from './dia';

/* Apenas ferramentas executáveis do catálogo fechado; orientação não é ferramenta. */
export const APLICAVEIS: ReadonlySet<Operacao['ferramenta']> = new Set(ferramentasAplicaveis());

export function revisaoDoPedido(p: Pedido, d: DiaDoAssistente): Revisao {
  const r: Revisao = { operacoes: [], observacoes: [], perguntas: [], naoSuportado: [] };
  const juntar = (x: Revisao, prefixo: string) => {
    r.operacoes.push(...x.operacoes.map(o => ({ ...o, id: `${prefixo}${o.id}` })));
    r.observacoes.push(...x.observacoes);
    r.perguntas.push(...x.perguntas);
    r.naoSuportado.push(...x.naoSuportado);
    if (x.orientacoes?.length) (r.orientacoes ??= []).push(...x.orientacoes);
  };
  const porRef = new Map<string, ItemDia | { id: string; titulo: string; origem: 'compra' | 'plano'; revisao?: number }>();
  for (const x of d.refs) {
    if (x.origem === 'compra' || x.origem === 'plano') {
      porRef.set(x.ref, { id: x.id, titulo: x.titulo, origem: x.origem, revisao: x.revisao });
    } else {
      const item = d.dia.itens.find(i => i.id === x.id && i.origem === x.origem);
      if (item) porRef.set(x.ref, item);
    }
  }
  const diretas = p.intencoes.filter(i => i.tipo !== 'replanejar_dia');
  p.intencoes.forEach((i, k) => {
    if (i.tipo !== 'replanejar_dia') return;
    // só o dia de hoje é conhecido aqui; outro dia vira pergunta, nunca um plano inventado
    if (i.data !== d.dia.data) { r.perguntas.push('Por enquanto eu replanejo só o dia de hoje. Quer ajustar hoje?'); return; }
    const { tipo: _t, data: _d, ...cond } = i;
    juntar(operacoesDoDia(planejarDia(d.dia, cond), d.dia.itens), `d${k}-`);
  });
  if (diretas.length) juntar(operacoesDiretas(diretas, porRef, d.dia.data), 'x-');
  // o que o executor ainda não aplica não aparece como ação: vira observação, para a pessoa fazer pela tela do módulo
  const fora = r.operacoes.filter(o => !ferramentaAplicavel(o.ferramenta));
  r.operacoes = r.operacoes.filter(o => ferramentaAplicavel(o.ferramenta));
  r.observacoes.push(...fora.map(o => `${o.frase}: faça pela tela do plano, por enquanto.`));
  // o mesmo compromisso novo pedido duas vezes (duas intenções iguais) entra uma vez só
  const vistas = new Set<string>();
  r.operacoes = r.operacoes.filter(o => {
    const k = `${o.ferramenta}|${o.alvo ?? ''}|${JSON.stringify(o.args)}`;
    if (vistas.has(k)) return false;
    vistas.add(k);
    return true;
  });
  return r;
}


export { criarControleRevisao, type EscopoRevisao } from './controleRevisao';
