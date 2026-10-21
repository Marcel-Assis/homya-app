/* Botão em pílula, como na Ticto: principal (a ação da tela: preto no claro, branco no escuro), contorno (a segunda
   opção, só a borda), texto e perigo (excluir). Verbo no começo ("Salvar"). Altura de 50 px (o pequeno, 44); enquanto envia, mostra o carregando e não aceita outro toque. */
import type { ReactNode } from 'react';
import { ActivityIndicator, Pressable, View, type PressableProps } from 'react-native';
import type { LucideIcon } from 'lucide-react-native';

import { cn } from '@/lib/cn';
import { useTema } from '@/tema/TemaProvider';
import type { Cor } from '@/tema/tokens';
import { Icone } from './Icone';
import { Texto } from './Texto';

const FUNDO = { principal: 'bg-primary', contorno: 'border border-input bg-transparent', texto: 'bg-transparent', perigo: 'bg-transparent' } as const;
const TINTA: Record<keyof typeof FUNDO, Cor> = {
  principal: 'primary-foreground',
  contorno: 'foreground',
  texto: 'foreground', // link em branco (preto no claro), em negrito, como o "Criar cadastro" da Ticto
  perigo: 'destructive',
};

type Props = Omit<PressableProps, 'children'> & {
  titulo: string;
  tipo?: keyof typeof FUNDO;
  icone?: LucideIcon;
  marca?: ReactNode; // desenho pronto no lugar do ícone (a maçã da Apple, o G do Google)
  enviando?: boolean;
  pequeno?: boolean;
  className?: string;
};

export function Botao({ titulo, tipo = 'principal', icone, marca, enviando, pequeno, disabled, className, ...p }: Props) {
  const { cores } = useTema();
  const tinta = TINTA[tipo];
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled: !!disabled, busy: !!enviando }}
      disabled={disabled || enviando}
      {...p}
      className={cn(
        'flex-row items-center justify-center gap-2 rounded-full min-h-toque active:opacity-70',
        pequeno ? 'px-4' : 'min-h-[50px] px-5 py-3',
        FUNDO[tipo],
        (disabled || enviando) && 'opacity-50',
        className,
      )}>
      {enviando ? <ActivityIndicator color={cores[tinta]} /> : marca ? marca : icone ? <Icone icone={icone} cor={tinta} tamanho={20} /> : null}
      <View>
        <Texto estilo="botao" style={{ color: cores[tinta] }}>
          {titulo}
        </Texto>
      </View>
    </Pressable>
  );
}
