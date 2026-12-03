import { revisarSerieH2 } from './serieComandoH2';
import { revisarDetalhesTarefaH2 } from './detalhesTarefaH2';

/** Versão de revisão de série enriquecida, sem alterar contrato v1.
 * Atributos são por versão. Prazo absoluto de tarefa avulsa não se aplica.
 */
export function revisarSerieDetalhadaH2(entrada:unknown,hoje:unknown) {
  const invalido={estado:'invalido'} as const;
  if(typeof entrada!=='object'||entrada===null||Array.isArray(entrada)||
    !('versao' in entrada)||entrada.versao!==2||!('duracaoMin' in entrada)||!('prioridade' in entrada)||!('avisoMin' in entrada)||!('titulo' in entrada)) return invalido;
  const {duracaoMin,prioridade,avisoMin,...base}=entrada;
  const detalhes=revisarDetalhesTarefaH2({titulo:entrada.titulo,duracaoMin,prioridade,prazo:null,avisoMin});
  const r=revisarSerieH2({...base,versao:1},hoje);
  if(detalhes.estado!=='revisar'||r.estado!=='revisar') return invalido;
  return {estado:'revisar',rascunho:{...r.rascunho,dados:{...r.rascunho.dados,
    duracaoMin:detalhes.dados.duracaoMin,prioridade:detalhes.dados.prioridade,avisoMin:detalhes.dados.avisoMin}}} as const;
}
