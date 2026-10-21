/* Texto nos 8 estilos do design system, em Hanken Grotesk (o peso vem da família: font-leve…font-forte). Cor só por token; estado (feito, atenção, atrasado) só com palavra. */
import { Text, type TextProps } from 'react-native';
import { cn } from '@/lib/cn';

const ESTILO = {
  tituloGrande: 'text-titulo-grande font-semi tracking-tighter',
  chamada: 'text-chamada font-leve tracking-tighter',
  titulo: 'text-titulo font-semi tracking-tight',
  numero: 'text-numero font-regular tracking-tight',
  corpo: 'text-corpo font-regular',
  botao: 'text-botao font-semi',
  detalhe: 'text-detalhe font-regular',
  rotulo: 'text-rotulo font-media uppercase tracking-widest',
} as const;
const TOM = {
  normal: 'text-foreground',
  suave: 'text-muted-foreground',
  destaque: 'text-destaque',
  feito: 'text-success',
  atencao: 'text-warning',
  atrasado: 'text-destructive',
} as const;

export type TextoProps = TextProps & { estilo?: keyof typeof ESTILO; tom?: keyof typeof TOM; className?: string };

export function Texto({ estilo = 'corpo', tom = 'normal', className, ...p }: TextoProps) {
  return <Text {...p} className={cn(ESTILO[estilo], TOM[tom], className)} />;
}
