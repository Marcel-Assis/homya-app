/* Um padrão de ícone só: Lucide, traço de 2 px. A cor vem de um token (nunca cor fixa). */
import type { LucideIcon } from 'lucide-react-native';
import { useTema } from '@/tema/TemaProvider';
import type { Cor } from '@/tema/tokens';
import { tam } from '@/tema/escala';

/* `corSeda`: a cor já resolvida de um token da Seda (useSeda().cores), para as telas que já passaram para a Seda. */
export function Icone({ icone: I, cor = 'foreground', tamanho = 22, corSeda }: { icone: LucideIcon; cor?: Cor; tamanho?: number; corSeda?: string }) {
  const { cores } = useTema();
  /* ícone de linha sempre cinza (pente fino de consistência, Gus 13/12/2026): a cor de destaque não pinta ícone; cor só em status, categoria e morador */
  const tinta = cor === 'destaque' ? 'muted-foreground' : cor;
  // o traço fica com 2 px em qualquer tamanho: a conta que o absoluteStrokeWidth (obsoleto) fazia
  /* no tamanho do app (85%, src/tema/escala.ts), com o traço de 2 px */
  const t = tam(tamanho);
  return <I color={corSeda ?? cores[tinta]} size={t} strokeWidth={(2 * 24) / t} />;
}
