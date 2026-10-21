/* Um padrão de ícone só: Lucide, traço de 2 px. A cor vem de um token (nunca cor fixa). */
import type { LucideIcon } from 'lucide-react-native';
import { useTema } from '@/tema/TemaProvider';
import type { Cor } from '@/tema/tokens';

export function Icone({ icone: I, cor = 'foreground', tamanho = 22 }: { icone: LucideIcon; cor?: Cor; tamanho?: number }) {
  const { cores } = useTema();
  return <I color={cores[cor]} size={tamanho} strokeWidth={2} absoluteStrokeWidth />;
}
