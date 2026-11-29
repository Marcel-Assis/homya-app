import { useEffect, useRef, useState } from 'react';
import { diaDoPlano } from '../../dados/regras/planosPessoais';
import { marcarAtividadePlanoLab, mudarEstadoPlanoLab, projetarHojePlanoLab, registrarIndicadorPlanoLab, type PlanoLab } from '../plugins/planoPessoal';
import { criarPlanoDemonstracao } from './planoDemonstracao';
import type { AdaptadorLocal } from '../dados/armazenamento';
import { criarSessaoPlanoDemo, type EstadoPlanoPersistido } from './sessaoPlanoDemo';

const pedido = (p: PlanoLab) => ({ dono: p.instalacao.dono, revisao: p.instalacao.revisao });
type Sessao = ReturnType<typeof criarSessaoPlanoDemo>;
/** Sem adaptador: comportamento efêmero original. Injeção explícita só na fixture
 * sintética; o hospedeiro autenticado NÃO fornece adaptador nesta etapa.
 */
export function usePlanoDemo(adaptador?:AdaptadorLocal) {
  const [agora, definirAgora] = useState(() => new Date());
  const [memoria, definirMemoria] = useState<PlanoLab | null>(null);
  const [persistido, definirPersistido] = useState<{adaptador:AdaptadorLocal; sessao:Sessao; dados:EstadoPlanoPersistido}|null>(null);
  const ref=useRef<{adaptador:AdaptadorLocal; sessao:Sessao}|null>(null);
  useEffect(() => {
    const timer = setInterval(() => definirAgora(new Date()), 30_000);
    return () => clearInterval(timer);
  }, []);
  useEffect(()=>{
    if (!adaptador) return;
    let vivo=true;
    const sessao=criarSessaoPlanoDemo(adaptador,dados=>{
      if(vivo) definirPersistido({adaptador,sessao,dados});
    });
    ref.current={adaptador,sessao};
    void sessao.carregar();
    return ()=>{vivo=false;ref.current=null;sessao.fechar();};
  },[adaptador]);
  const estado = !adaptador ? null : persistido?.adaptador===adaptador ? persistido.dados : {estado:'carregando' as const};
  const plano = adaptador ? estado?.estado==='pronto'?estado.plano:null : memoria;
  const hoje = plano ? projetarHojePlanoLab(plano, pedido(plano), agora) : null;
  function alterar(mutador:(p:PlanoLab|null)=>PlanoLab|null) {
    if (!adaptador) { definirMemoria(mutador); return; }
    const s=ref.current;
    if(s?.adaptador===adaptador && persistido?.sessao===s.sessao && estado?.estado==='pronto') {
      void s.sessao.alterar(estado.revisao,mutador);
    }
  }
  function recarregar() {
    const s=ref.current;
    if (s && s.adaptador===adaptador) void s.sessao.carregar();
  }
  function instalar() {
    const instante = new Date();
    definirAgora(instante);
    alterar(anterior => anterior ?? criarPlanoDemonstracao(diaDoPlano('America/Sao_Paulo', instante)));
  }
  function mudar(acao: 'ativar' | 'pausar' | 'reativar') {
    if (!plano) return;
    const req = pedido(plano);
    definirAgora(new Date());
    alterar(anterior => anterior ? mudarEstadoPlanoLab(anterior, { ...req, acao, confirmado: true }) ?? anterior : anterior);
  }
  function marcar(id: string, feita: boolean) {
    if (!plano || !hoje) return;
    const req = { ...pedido(plano), atividade: id, dia: hoje.dia, feita };
    const instante = new Date();
    definirAgora(instante);
    alterar(anterior => anterior ? marcarAtividadePlanoLab(anterior, req, instante) ?? anterior : anterior);
  }
  function registrar(indicador: string, periodo: string, valor: number | null) {
    if (!plano || !hoje) return;
    const req = { ...pedido(plano), indicador, periodo, valor };
    const instante = new Date();
    definirAgora(instante);
    alterar(anterior => anterior ? registrarIndicadorPlanoLab(anterior, req, instante) ?? anterior : anterior);
  }
  return { plano, hoje, instalar, mudar, marcar, registrar, persistencia:estado?.estado??null, recarregar };
}
export type PlanoDemo = ReturnType<typeof usePlanoDemo>;
