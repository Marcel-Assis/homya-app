/* Texto nos 8 estilos do design system, em Hanken Grotesk (o peso vem da família: font-leve…font-forte). Cor só por token; estado (feito, atenção, atrasado) só com palavra. */
import { Text, type TextProps } from 'react-native';
import { cn } from '@/lib/cn';

const ESTILO = {
  tituloGrande: 'text-titulo-grande font-regular tracking-tight',
  chamada: 'text-chamada font-semi tracking-tight',
  titulo: 'text-titulo font-semi tracking-tight',
  numero: 'text-numero font-semi tracking-tight',
  corpo: 'text-corpo font-regular',
  botao: 'text-botao font-semi',
  detalhe: 'text-detalhe font-regular',
  rotulo: 'text-rotulo font-media uppercase tracking-widest',
} as const;
const TOM = {
  normal: 'text-foreground',
  suave: 'text-muted-foreground',
  /* sem texto colorido (pente fino de consistência, Gus 13/12/2026): o link e o "Editar" ficam na cor do texto; cor só em status */
  destaque: 'text-foreground',
  feito: 'text-success',
  atencao: 'text-warning',
  atrasado: 'text-destructive',
} as const;

export type TextoProps = TextProps & { estilo?: keyof typeof ESTILO; tom?: keyof typeof TOM; className?: string };

export function Texto({ estilo = 'corpo', tom = 'normal', className, ...p }: TextoProps) {
  return <Text {...p} className={cn(ESTILO[estilo], TOM[tom], className)} />;
}
