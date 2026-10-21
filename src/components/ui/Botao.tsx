/* Botão: principal (a ação da tela, na cor de destaque), suave, texto e perigo (excluir). Verbo no começo ("Salvar").
   Altura mínima de 44 px; enquanto envia, mostra o carregando e não aceita outro toque. */
import { ActivityIndicator, Pressable, View, type PressableProps } from 'react-native';
import type { LucideIcon } from 'lucide-react-native';

import { cn } from '@/lib/cn';
import { useTema } from '@/tema/TemaProvider';
import type { Cor } from '@/tema/tokens';
import { Icone } from './Icone';
import { Texto } from './Texto';

const FUNDO = { principal: 'bg-primary', suave: 'bg-secondary', texto: 'bg-transparent', perigo: 'bg-transparent' } as const;
const TINTA: Record<keyof typeof FUNDO, Cor> = {
  principal: 'primary-foreground',
  suave: 'secondary-foreground',
  texto: 'primary',
  perigo: 'destructive',
};

type Props = Omit<PressableProps, 'children'> & {
  titulo: string;
  tipo?: keyof typeof FUNDO;
  icone?: LucideIcon;
  enviando?: boolean;
  pequeno?: boolean;
  className?: string;
};

export function Botao({ titulo, tipo = 'principal', icone, enviando, pequeno, disabled, className, ...p }: Props) {
  const { cores } = useTema();
  const tinta = TINTA[tipo];
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled: !!disabled, busy: !!enviando }}
      disabled={disabled || enviando}
      {...p}
      className={cn(
        'flex-row items-center justify-center gap-2 rounded-md min-h-toque active:opacity-70',
        pequeno ? 'px-3' : 'px-4 py-3',
        FUNDO[tipo],
        (disabled || enviando) && 'opacity-50',
        className,
      )}>
      {enviando ? <ActivityIndicator color={cores[tinta]} /> : icone ? <Icone icone={icone} cor={tinta} tamanho={20} /> : null}
      <View>
        <Texto estilo="botao" style={{ color: cores[tinta] }}>
          {titulo}
        </Texto>
      </View>
    </Pressable>
  );
}
