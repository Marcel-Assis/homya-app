import { compararPeriodosPlano, deslocarDiaPlano, periodosComparacaoPlano, preverDiaPlano, valorDeMetrica } from '../../dados/regras/planosPessoais';
import { contextoPlanoHoje } from './contextoPlano';
import type { PlanoLab } from '../plugins/planoPessoal';

type Pedido = { dono: string; revisao: number };
const minutos = (h: string) => Number(h.slice(0,2))*60 + Number(h.slice(3,5));

/** Só ocorrências disponíveis com horário e duração explícitos; não infere
 * duração ausente, não detecta conflitos entre dias/planos e não altera agenda.
 */
export function detectarConflitosPlano(plano: PlanoLab, pedido: Pedido, agora: Date) {
  const contexto = contextoPlanoHoje(plano, pedido, agora);
  if (!contexto) return null;
  const previa = preverDiaPlano(plano.modelo, contexto.dia);
  if (previa.estado !== 'previa') return null;
  const intervalos = previa.atividades.flatMap(a => a.time !== null && a.durationMinutes !== null ?
    [{ id:a.id, inicio:minutos(a.time), fim:minutos(a.time)+a.durationMinutes }] : []);
  const conflitos: { atividades: [string,string]; minutosSobrepostos: number }[] = [];
  for (let i = 0; i < intervalos.length; i++) {
    for (let j = i+1; j < intervalos.length; j++) {
      const a = intervalos[i], b = intervalos[j];
      const intersecao = Math.min(a.fim,b.fim)-Math.max(a.inicio,b.inicio);
      if (intersecao > 0) conflitos.push({ atividades:[a.id,b.id], minutosSobrepostos:intersecao });
    }
  }
  return { versao:1 as const, dia:contexto.dia, fuso:contexto.fuso, revisao:pedido.revisao,
    cobertura:{ previstas:previa.atividades.length, comIntervalo:intervalos.length }, conflitos };
}

/** Comparação descritiva de duas janelas encerradas de sete dias.
 * Cinco observações por janela é limiar inicial do protótipo, não significância
 * estatística. Não extrapola, não imputa ausências e não classifica saúde.
 */
export function compararIndicadorLocal(plano: PlanoLab, pedido: Pedido, indicador: string, agora: Date) {
  const contexto = contextoPlanoHoje(plano, pedido, agora);
  if (!contexto) return { estado:'indisponivel' as const };
  const metrica = plano.modelo.metrics.find(m => m.id === indicador);
  if (!metrica || metrica.frequency !== 'daily' || !contexto.indicadores.some(i => i.id === indicador)) return { estado:'indisponivel' as const };
  const periodos = periodosComparacaoPlano(contexto.dia,'daily','semana');
  const dias = Array.from({length:14},(_,i)=>deslocarDiaPlano(periodos.anterior.inicio,i));
  if (dias.some(d=>preverDiaPlano(plano.modelo,d).estado !== 'previa')) return { estado:'cobertura-insuficiente' as const, motivo:'plano-fora-das-janelas' as const };
  const observacoes = plano.registros.filter(r=>r.indicador===indicador && dias.includes(r.periodo));
  if (new Set(observacoes.map(r=>r.periodo)).size !== observacoes.length) return { estado:'invalido' as const };
  try {
    for (const r of observacoes) if (valorDeMetrica(metrica,r.valor) === null) return { estado:'invalido' as const };
  } catch { return { estado:'invalido' as const }; }
  const c = compararPeriodosPlano(observacoes.map(r=>({period_start:r.periodo,value:r.valor})),contexto.dia,'daily','semana');
  const cobertura = { atual:c.atual.n, anterior:c.anterior.n, possiveis:7, minimoPorJanela:5 };
  if (c.atual.n < 5 || c.anterior.n < 5 || c.diferenca === null) return { estado:'cobertura-insuficiente' as const, motivo:'poucos-registros' as const, cobertura };
  return { estado:'comparavel' as const, versao:1 as const, indicador, unidade:metrica.unit, fuso:contexto.fuso, revisao:pedido.revisao,
    cobertura, atual:c.atual, anterior:c.anterior, diferenca:c.diferenca };
}
