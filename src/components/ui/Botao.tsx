/* Botão com o mesmo canto e o mesmo contorno do BotaoSeda (pente fino de consistência, Gus 13/12/2026: um jeito só de botão): principal (a ação da tela, no degradê da marca: FundoBrilho), contorno (a segunda
   opção, só a borda), suave (a pílula cinza-clara do Suave, para escolhas lado a lado como Apple e Google), texto e perigo (excluir). Verbo no começo ("Salvar"). Altura de 50 px (o pequeno, 44); ao encostar, encolhe um pouco e volta com mola (Apertavel); enquanto envia, mostra o carregando e não aceita outro toque. */
import type { ReactNode } from 'react';
import { ActivityIndicator, View, type PressableProps } from 'react-native';
import { Trash2, type LucideIcon } from 'lucide-react-native';

import { cn } from '@/lib/cn';
import { useTema } from '@/tema/TemaProvider';
import type { Cor } from '@/tema/tokens';
import { RAIO_SEDA } from '@/tema/seda';
import { FundoBrilho, useBrilho } from './Brilho';
import { Icone } from './Icone';
import { Apertavel } from './Movimento';
import { Texto } from './Texto';

const FUNDO = { principal: 'overflow-hidden', contorno: 'border border-border bg-transparent', suave: 'bg-card', texto: 'bg-transparent', perigo: 'bg-transparent',
} as const;
const TINTA: Record<keyof typeof FUNDO, Cor> = {
  principal: 'capa-texto', // o do degradê vem de useBrilho
  contorno: 'foreground',
  suave: 'foreground', // pílula cinza-clara do Suave, como as linhas do Grupo (Apple e Google no Entrar)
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
  const brilho = useBrilho();
  const tinta = tipo === 'principal' ? brilho.tinta : TINTA[tipo];
  /* excluir é sempre igual no app todo: "Excluir <coisa>", em vermelho, com a lixeira (pente fino de UX, Gus 13/12/2026) */
  const ic = icone ?? (!marca && tipo === 'perigo' && /^(Excluir|Apagar)\b/.test(titulo) ? Trash2 : undefined);
  return (
    <Apertavel
      accessibilityRole="button"
      accessibilityState={{ disabled: !!disabled, busy: !!enviando }}
      disabled={disabled || enviando}
      {...p}
      style={[{ borderRadius: RAIO_SEDA.botao }, p.style as object]}
      className={cn(
        'flex-row items-center justify-center gap-2 min-h-toque active:opacity-70',
        pequeno ? 'px-4' : 'min-h-[50px] px-5 py-3',
        FUNDO[tipo],
        tipo === 'principal' && !brilho.de && 'bg-primary',
        (disabled || enviando) && 'opacity-50',
        className,
      )}>
      {tipo === 'principal' && brilho.de ? <FundoBrilho de={brilho.de} /> : null}
      {/* numa View: por cima do FundoBrilho, que é absoluto */}
      {enviando ? (
        <ActivityIndicator color={cores[tinta]} />
      ) : marca ? (
        <View>{marca}</View>
      ) : ic ? (
        <View>
          <Icone icone={ic} cor={tinta} tamanho={20} />
        </View>
      ) : null}
      <View>
        <Texto estilo="botao" style={{ color: cores[tinta] }}>
          {titulo}
        </Texto>
      </View>
    </Apertavel>
  );
}
