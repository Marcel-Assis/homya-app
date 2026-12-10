/* "Mais: …" nas janelas de criar (redesenho etapa 2, Gus 10/12/2026, print 20): o resto das opções recolhido numa linha que abre */
import { Pressable } from 'react-native';
import { ChevronRight } from 'lucide-react-native';

import { Icone, Texto } from '@/components/ui';

export function LinhaMais({ titulo, aoTocar }: { titulo: string; aoTocar: () => void }) {
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={titulo} accessibilityState={{ expanded: false }} onPress={aoTocar} className="mb-2 min-h-toque flex-row items-center gap-2 px-2 active:opacity-70">
      <Texto className="flex-1">{titulo}</Texto>
      <Icone icone={ChevronRight} tamanho={18} cor="muted-foreground" />
    </Pressable>
  );
}
