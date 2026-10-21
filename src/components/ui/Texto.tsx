/* Texto nos 7 estilos do design system. Cor só por token; estado (feito, atenção, atrasado) só com palavra. */
import { Text, type TextProps } from 'react-native';
import { cn } from '@/lib/cn';

const ESTILO = {
  tituloGrande: 'text-titulo-grande font-bold tracking-tight',
  titulo: 'text-titulo font-bold tracking-tight',
  numero: 'text-numero font-bold tracking-tight',
  corpo: 'text-corpo font-medium',
  botao: 'text-botao font-semibold',
  detalhe: 'text-detalhe',
  rotulo: 'text-rotulo font-semibold uppercase tracking-wide',
} as const;
const TOM = {
  normal: 'text-foreground',
  suave: 'text-muted-foreground',
  destaque: 'text-primary',
  feito: 'text-success',
  atencao: 'text-warning',
  atrasado: 'text-destructive',
} as const;

export type TextoProps = TextProps & { estilo?: keyof typeof ESTILO; tom?: keyof typeof TOM; className?: string };

export function Texto({ estilo = 'corpo', tom = 'normal', className, ...p }: TextoProps) {
  return <Text {...p} className={cn(ESTILO[estilo], TOM[tom], className)} />;
}
