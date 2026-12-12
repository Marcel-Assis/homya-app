/* "Mais detalhes" nas janelas de criar e mudar (formulários simples, Gus 12/12/2026, DEC-M-116): o que pouca gente usa fica recolhido
   numa linha só, com o resumo do que tem dentro; um toque abre ali mesmo. Mesma cara do MaisOpcoes */
import { SlidersHorizontal } from 'lucide-react-native';

import { Grupo, Linha } from '@/components/ui';

export function LinhaMais({ resumo, valor, aoTocar }: { resumo: string; valor?: string; aoTocar: () => void }) {
  return (
    <Grupo>
      <Linha titulo="Mais detalhes" icone={SlidersHorizontal} detalhe={resumo} valor={valor} aoTocar={aoTocar} />
    </Grupo>
  );
}
