/* Homya 2.0 — do pedido entendido (intenções v1) à revisão que a pessoa aprova (F13). Puro: o mesmo caminho para a IA e para o
   intérprete local. Replanejar passa pelo planejador; o resto vira operação direta. Nada aqui grava. */
import type { Pedido } from '../../../../supabase/functions/assistente/contrato';
import { planejarDia } from './planejador';
import { operacoesDiretas, operacoesDoDia, type Operacao, type Revisao } from './operacoes';
import type { DiaDoAssistente } from './dia';

/* ferramentas que o executor do app já aplica; as outras (plano, atividade) ficam como observação até o lote que as liga */
export const APLICAVEIS = new Set<Operacao['ferramenta']>(['tarefa.reagendar', 'tarefa.criar', 'compromisso.criar', 'compra.adicionar', 'compra.marcar_comprado', 'memoria.salvar']);

export function revisaoDoPedido(p: Pedido, d: DiaDoAssistente): Revisao {
  const r: Revisao = { operacoes: [], observacoes: [], perguntas: [], naoSuportado: [] };
  const juntar = (x: Revisao, prefixo: string) => {
    r.operacoes.push(...x.operacoes.map(o => ({ ...o, id: `${prefixo}${o.id}` })));
    r.observacoes.push(...x.observacoes);
    r.perguntas.push(...x.perguntas);
    r.naoSuportado.push(...x.naoSuportado);
  };
  const porRef = new Map(d.refs.map(x => {
    const item = d.dia.itens.find(i => i.id === x.id);
    return [x.ref, item ?? { id: x.id, titulo: x.titulo, origem: 'compra' as const }] as const;
  }));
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
  const fora = r.operacoes.filter(o => !APLICAVEIS.has(o.ferramenta));
  r.operacoes = r.operacoes.filter(o => APLICAVEIS.has(o.ferramenta));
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
