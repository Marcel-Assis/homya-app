/* O cartão de número: o padrão único de toda seção (Gus, 31/10: "o card do mesmo tamanho, cor, informações").
   Hábitos do Eu, cômodos da Casa, os números de Dinheiro, as metas e os blocos das páginas usam este, sempre na mesma ordem:
     1. no alto, o ícone e o nome (uma linha), na cor do cartão;
     2. o número grande na cor do cartão, com a unidade ao lado em cinza; o toque do dia (+, ✓, ▶) no canto direito;
     3. embaixo, encostado no pé do cartão, uma linha de detalhe (cinza, ou a cor do estado) e/ou a barra (ou o desenho do hábito).
   Dois por fileira (`Cartoes`), 132 px de altura no mínimo, a linha de degradê no alto e as cores do gráfico em sequência
   (`corDoCartao(i)`): a mesma peça, o mesmo tamanho e a mesma ordem em todas as abas. O que sobra sozinho na fileira fica largo. */
import type { ReactNode } from 'react';
import { Pressable, View } from 'react-native';
import { Plus, type LucideIcon } from 'lucide-react-native';

import { cn } from '@/lib/cn';
import { useTema } from '@/tema/TemaProvider';
import { degradeDe, type Cor } from '@/tema/tokens';
import { FioDoAlto } from './Brilho';
import { Barra } from './Graficos';
import { Icone } from './Icone';
import { Texto, type TextoProps } from './Texto';

/* as cores dos cartões, em sequência (as do gráfico, que seguem a paleta e o tema de cor) */
export const CORES_DO_CARTAO: Cor[] = ['grafico-1', 'grafico-2', 'grafico-3', 'grafico-4'];
export const corDoCartao = (i: number) => CORES_DO_CARTAO[((i % 4) + 4) % 4];

export type AcaoDoCartao = { icone: LucideIcon; rot: string; fn: () => void };

type Props = {
  nome: string;
  /* o ícone de traço (Lucide) ou um desenho próprio (o do hábito, o do cômodo), já na cor do cartão */
  icone?: LucideIcon;
  simbolo?: ReactNode;
  cor?: Cor;
  numero?: string;
  unidade?: string;
  detalhe?: string;
  tomDetalhe?: TextoProps['tom'];
  /* a barra do progresso (0 a 1); `baixo` troca a barra por outro desenho (os copos, as carinhas do humor, os dias) */
  pct?: number;
  rotuloBarra?: string;
  baixo?: ReactNode;
  acao?: AcaoDoCartao | null;
  largo?: boolean;
  aoTocar?: () => void;
  aria?: string;
  className?: string;
};

export function Cartao({
  nome,
  icone,
  simbolo,
  cor = 'grafico-1',
  numero,
  unidade,
  detalhe,
  tomDetalhe = 'suave',
  pct,
  rotuloBarra,
  baixo,
  acao,
  largo,
  aoTocar,
  aria,
  className,
}: Props) {
  const { cores, modo } = useTema();
  /* dois por fileira cabem no celular de 344 px: o número longo (R$ 10.157,71) diminui em vez de cortar */
  const n = numero ?? '';
  const tam = largo || n.length <= 7 ? '' : n.length <= 10 ? 'text-[22px] leading-[30px]' : 'text-[18px] leading-[30px]';
  const barra = baixo ?? (pct != null ? <Barra pct={pct} rotulo={rotuloBarra ?? `${nome}: ${Math.round(pct * 100)}%`} cor={cor} /> : null);
  return (
    <Pressable
      onPress={aoTocar}
      disabled={!aoTocar}
      accessibilityRole={aoTocar ? 'button' : undefined}
      accessibilityLabel={aria ?? `${nome}: ${[numero, unidade].filter(Boolean).join(' ')}${detalhe ? `, ${detalhe}` : ''}`}
      className={cn(
        'min-h-[132px] justify-between overflow-hidden rounded-[20px] bg-card p-4 active:opacity-80',
        largo ? 'w-full' : 'w-[48.25%]',
        className,
      )}
    >
      <FioDoAlto de={degradeDe(cores, cor)} />
      <View>
        <View className="flex-row items-center gap-2">
          {simbolo ?? (icone ? <Icone icone={icone} tamanho={16} cor={cor} /> : null)}
          <Texto estilo="detalhe" className="flex-1 font-semi">
            {nome}
          </Texto>
        </View>
        {numero || unidade || acao ? (
          <View className="mt-2 flex-row items-start gap-2">
            <Texto className="flex-1">
              {numero ? (
                <Texto estilo="numero" className={tam} style={{ color: cores[cor] }}>
                  {numero}
                </Texto>
              ) : null}
              {unidade ? (
                <Texto estilo="detalhe" tom="suave">
                  {numero ? ` ${unidade}` : unidade}
                </Texto>
              ) : null}
            </Texto>
            {acao ? (
              <Pressable
                onPress={acao.fn}
                accessibilityRole="button"
                accessibilityLabel={acao.rot}
                hitSlop={8}
                className="-mr-1 h-10 w-10 items-center justify-center overflow-hidden rounded-full active:opacity-80"
              >
                {/* tom sobre tom, como no Lóvi: o fundo suave da cor do cartão e o + nela (3:1) */}
                <View className="absolute inset-0" style={{ backgroundColor: cores[cor] + (modo === 'escuro' ? '2E' : '24') }} />
                <Icone icone={acao.icone} tamanho={18} cor={cor} />
              </Pressable>
            ) : null}
          </View>
        ) : null}
      </View>
      {detalhe || barra ? (
        <View className="mt-3 gap-1.5">
          {detalhe ? (
            <Texto estilo="detalhe" tom={tomDetalhe}>
              {detalhe}
            </Texto>
          ) : null}
          {barra}
        </View>
      ) : null}
    </Pressable>
  );
}

/* o cartão de criar no fim de uma grade (Adicionar cômodo na Casa, Adicionar hábito no Pessoal; Gus 02/11): borda tracejada,
   o + e o nome na cor de destaque, sem fundo; ocupa a metade que sobra na fileira, ou a largura toda quando começa uma fileira */
export function CartaoNovo({ titulo, aoTocar, largo, className }: { titulo: string; aoTocar: () => void; largo?: boolean; className?: string }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={titulo}
      onPress={aoTocar}
      className={cn(
        'min-h-toque flex-row items-center justify-center gap-2 rounded-[20px] border border-dashed border-input px-3 py-3 active:opacity-80',
        largo ? 'w-full' : 'w-[48.25%]',
        className,
      )}>
      <Icone icone={Plus} tamanho={16} cor="destaque" />
      <Texto estilo="detalhe" tom="destaque" className="font-media">
        {titulo}
      </Texto>
    </Pressable>
  );
}

/* a grade dos cartões: dois por fileira, o mesmo vão na horizontal e na vertical */
export function Cartoes({ children, className }: { children: ReactNode; className?: string }) {
  return <View className={cn('mb-6 flex-row flex-wrap justify-between gap-y-3', className)}>{children}</View>;
}
