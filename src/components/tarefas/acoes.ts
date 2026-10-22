/* As ações de deslizar uma tarefa (Hoje e Tarefas), como no Todoist, no Things e no Lembretes: Amanhã, Pular (a que se repete)
   e Excluir, cada uma com Desfazer. Só aparecem para quem pode mudar a tarefa (a de outra pessoa abre só para ler). */
import { Sunrise, SkipForward, Trash2 } from 'lucide-react-native';

import type { AcaoDaLinha } from '@/components/ui/LinhaItem';
import { useAviso } from '@/components/ui';
import { useDados } from '@/dados/dados';
import type { Tarefa } from '@/dados/regras/hoje';
import { podeMudar } from '@/dados/regras/tarefas';
import { useTarefas } from '@/dados/tarefas';
import { hojeStr, somarDias } from '@/lib/datas';

export function useAcoesDaTarefa() {
  const { dados, eu } = useDados();
  const { adiar, pular, excluir } = useTarefas();
  const aviso = useAviso();
  return (t: Tarefa): AcaoDaLinha[] | undefined => {
    if (!eu || !podeMudar(t, eu, dados.membros)) return undefined;
    const xs: AcaoDaLinha[] = [];
    if (t.due_date < somarDias(hojeStr(), 1))
      xs.push({
        titulo: 'Amanhã',
        icone: Sunrise,
        aoTocar: () => aviso(`${t.title}: fica para amanhã`, { desfazer: adiar(t) }),
      });
    if (t.recurrence_days)
      xs.push({
        titulo: 'Pular',
        icone: SkipForward,
        aoTocar: () => {
          const r = pular(t);
          if (r) aviso(`${t.title}: pulada desta vez`, { desfazer: r.desfazer });
        },
      });
    xs.push({
      titulo: 'Excluir',
      icone: Trash2,
      perigo: true,
      aoTocar: () => aviso(`Excluída: ${t.title}`, { desfazer: excluir(t) }),
    });
    return xs;
  };
}
