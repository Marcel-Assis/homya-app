import { projetarHojePlanoLab, type PlanoLab } from '../plugins/planoPessoal';

/** Projeção mínima local, sem títulos, identidade, instruções ou envio à IA.
 * Cobertura descreve registros observados, não saúde, adesão real ou causalidade.
 */
export function contextoPlanoHoje(plano: PlanoLab, pedido: { dono: string; revisao: number }, agora: Date) {
  const hoje = projetarHojePlanoLab(plano, pedido, agora);
  if (!hoje) return null;
  const marcacoes = plano.marcacoes.filter(m => m.dia === hoje.dia);
  const atividades = hoje.atividades.map(a => {
    const registro = marcacoes.find(m => m.atividade === a.id);
    return { id: a.id, estado: registro === undefined ? 'sem-registro' as const : registro.feita ? 'concluida' as const : 'desmarcada' as const };
  });
  const indicadores = hoje.indicadores.map(i => ({ id: i.id, periodo: i.periodo, unidade: i.unidade, valor: i.valor, observado: i.valor !== null }));
  const total = atividades.length;
  const observadas = atividades.filter(a => a.estado !== 'sem-registro').length;
  return {
    versao: 1 as const, origem: 'plano-local' as const, dia: hoje.dia, fuso: plano.modelo.timezone,
    revisao: pedido.revisao, atividades, indicadores,
    cobertura: { atividades: { previstas: total, observadas, concluidas: atividades.filter(a => a.estado === 'concluida').length },
      indicadores: { previstos: indicadores.length, observados: indicadores.filter(i => i.observado).length } },
  };
}
