/* Um padrão de ícone só: Lucide, traço de 2 px. A cor vem de um token (nunca cor fixa). */
import type { LucideIcon } from 'lucide-react-native';
import { useTema } from '@/tema/TemaProvider';
import type { Cor } from '@/tema/tokens';

export function Icone({ icone: I, cor = 'foreground', tamanho = 22 }: { icone: LucideIcon; cor?: Cor; tamanho?: number }) {
  const { cores } = useTema();
  // o traço fica com 2 px em qualquer tamanho: a conta que o absoluteStrokeWidth (obsoleto) fazia
  return <I color={cores[cor]} size={tamanho} strokeWidth={(2 * 24) / tamanho} />;
}
