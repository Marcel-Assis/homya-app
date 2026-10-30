/* Metas: as fontes que cada parte lê (hábitos, projetos, tarefas e os objetivos de Dinheiro) e as metas que esta pessoa vê. */
import { useMemo } from 'react';

import { useDados } from './dados';
import { pagamentosQueContam } from './regras/guardar';
import { ehMeta, type Fontes } from './regras/metas';

export function useMetas() {
  const { dados, eu } = useDados();
  const fontes: Fontes = useMemo(
    () => ({
      habitos: dados.habitos,
      entradas: dados.entradas,
      conclusoes: dados.conclusoes,
      tarefas: dados.tarefas,
      objetivos: dados.objetivos,
      lancamentos: dados.lancamentos,
      pagamentos: pagamentosQueContam(dados.pagamentos, dados.pagamentosGuardar),
      contas: dados.contas,
    }),
    [dados],
  );
  const metas = useMemo(() => dados.habitos.filter(g => ehMeta(g) && g.status === 'active' && (!g.private || g.created_by === eu)), [dados.habitos, eu]);
  return { metas, fontes };
}
