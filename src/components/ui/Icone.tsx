/* Um padrão de ícone só: Lucide, traço de 2 px. A cor vem de um token (nunca cor fixa). */
import type { LucideIcon } from 'lucide-react-native';
import { useTema } from '@/tema/TemaProvider';
import type { Cor } from '@/tema/tokens';
import { tam } from '@/tema/escala';

/* `corSeda`: a cor já resolvida de um token da Seda (useSeda().cores), para as telas que já passaram para a Seda. */
export function Icone({ icone: I, cor = 'foreground', tamanho = 22, corSeda }: { icone: LucideIcon; cor?: Cor; tamanho?: number; corSeda?: string }) {
  const { cores } = useTema();
  // o traço fica com 2 px em qualquer tamanho: a conta que o absoluteStrokeWidth (obsoleto) fazia
  /* no tamanho do app (85%, src/tema/escala.ts), com o traço de 2 px */
  const t = tam(tamanho);
  return <I color={corSeda ?? cores[cor]} size={t} strokeWidth={(2 * 24) / t} />;
}
