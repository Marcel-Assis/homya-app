import { useEffect, useState } from 'react';
import { diaDoPlano } from '../../dados/regras/planosPessoais';
import { marcarAtividadePlanoLab, mudarEstadoPlanoLab, projetarHojePlanoLab, registrarIndicadorPlanoLab, type PlanoLab } from '../plugins/planoPessoal';
import { criarPlanoDemonstracao } from './planoDemonstracao';

const pedido = (p: PlanoLab) => ({ dono: p.instalacao.dono, revisao: p.instalacao.revisao });
/** Estado pertencente à montagem do shell, sem cache global ou persistência. */
export function usePlanoDemo() {
  const [agora, definirAgora] = useState(() => new Date());
  const [plano, definirPlano] = useState<PlanoLab | null>(null);
  useEffect(() => {
    const timer = setInterval(() => definirAgora(new Date()), 30_000);
    return () => clearInterval(timer);
  }, []);
  const hoje = plano ? projetarHojePlanoLab(plano, pedido(plano), agora) : null;
  function instalar() {
    const instante = new Date();
    definirAgora(instante);
    definirPlano(anterior => anterior ?? criarPlanoDemonstracao(diaDoPlano('America/Sao_Paulo', instante)));
  }
  function mudar(acao: 'ativar' | 'pausar' | 'reativar') {
    if (!plano) return;
    const req = pedido(plano);
    definirAgora(new Date());
    definirPlano(anterior => anterior ? mudarEstadoPlanoLab(anterior, { ...req, acao, confirmado: true }) ?? anterior : anterior);
  }
  function marcar(id: string, feita: boolean) {
    if (!plano || !hoje) return;
    const req = { ...pedido(plano), atividade: id, dia: hoje.dia, feita };
    const instante = new Date();
    definirAgora(instante);
    definirPlano(anterior => anterior ? marcarAtividadePlanoLab(anterior, req, instante) ?? anterior : anterior);
  }
  function registrar(indicador: string, periodo: string, valor: number | null) {
    if (!plano || !hoje) return;
    const req = { ...pedido(plano), indicador, periodo, valor };
    const instante = new Date();
    definirAgora(instante);
    definirPlano(anterior => anterior ? registrarIndicadorPlanoLab(anterior, req, instante) ?? anterior : anterior);
  }
  return { plano, hoje, instalar, mudar, marcar, registrar };
}
export type PlanoDemo = ReturnType<typeof usePlanoDemo>;
