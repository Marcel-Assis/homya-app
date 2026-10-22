/* Lista agrupada, como nos Ajustes do iPhone: rótulo em maiúsculas acima, o grupo, uma nota pequena embaixo.
   Caixa preta (ou branca) com borda fina e cantos de 18 px, como na Ticto. Linha que abre algo tem ›; o valor escolhido fica em cinza à direita. Ícone em tom sobre tom (fundo secondary). */
import { Children, Fragment, type ReactNode } from 'react';
import { Pressable, Switch, View } from 'react-native';
import { ChevronRight, type LucideIcon } from 'lucide-react-native';

import { cn } from '@/lib/cn';
import { useTema } from '@/tema/TemaProvider';
import { FioDoAlto } from './Brilho';
import { Icone } from './Icone';
import { Texto } from './Texto';

/* brilho: a linha de degradê no alto (FioDoAlto), só no grupo que mostra número ou gráfico, nunca numa lista */
export function Grupo({ rotulo, nota, children, className, brilho }: { rotulo?: string; nota?: string; children: ReactNode; className?: string; brilho?: boolean | 'quente' }) {
  const filhos = Children.toArray(children).filter(Boolean);
  return (
    <View className={cn('mb-6', className)}>
      {rotulo ? (
        <Texto estilo="rotulo" tom="suave" className="mb-2 px-4" accessibilityRole="header">
          {rotulo}
        </Texto>
      ) : null}
      <View className="overflow-hidden rounded-lg border border-border bg-card">
        {brilho ? <FioDoAlto quente={brilho === 'quente'} /> : null}
        {filhos.map((f, i) => (
          <Fragment key={i}>
            {i > 0 ? <View className="ml-14 h-px bg-border" /> : null}
            {f}
          </Fragment>
        ))}
      </View>
      {nota ? (
        <Texto estilo="detalhe" tom="suave" className="mt-2 px-4">
          {nota}
        </Texto>
      ) : null}
    </View>
  );
}

/* o ícone da linha: só o traço, na cor da paleta, sem quadradinho atrás (o quadrado colorido era do app antigo) */
export function IconeTile({ icone }: { icone: LucideIcon }) {
  return (
    <View className="w-6 items-center">
      <Icone icone={icone} tamanho={20} cor="destaque" />
    </View>
  );
}

type LinhaProps = {
  titulo: string;
  icone?: LucideIcon;
  valor?: string;
  detalhe?: string;
  aoTocar?: () => void;
  perigo?: boolean;
  direita?: ReactNode;
  rotuloAcessivel?: string;
};

export function Linha({ titulo, icone, valor, detalhe, aoTocar, perigo, direita, rotuloAcessivel }: LinhaProps) {
  const conteudo = (
    <>
      {icone ? <IconeTile icone={icone} /> : null}
      <View className="flex-1">
        <Texto tom={perigo ? 'atrasado' : 'normal'} numberOfLines={2}>
          {titulo}
        </Texto>
        {detalhe ? (
          <Texto estilo="detalhe" tom="suave" numberOfLines={1}>
            {detalhe}
          </Texto>
        ) : null}
      </View>
      {valor ? (
        <Texto estilo="detalhe" tom="suave" numberOfLines={1} className="max-w-[50%] shrink-0 text-right">
          {valor}
        </Texto>
      ) : null}
      {direita}
      {aoTocar && !perigo ? <Icone icone={ChevronRight} cor="muted-foreground" tamanho={18} /> : null}
    </>
  );
  const cls = 'min-h-toque flex-row items-center gap-3 px-4 py-3';
  if (!aoTocar) return <View className={cls}>{conteudo}</View>;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={rotuloAcessivel ?? [titulo, valor].filter(Boolean).join(', ')}
      onPress={aoTocar}
      className={cn(cls, 'active:bg-accent')}>
      {conteudo}
    </Pressable>
  );
}

/* ligar/desligar: a linha toda é o botão, a chave à direita (nunca dois botões Sim/Não) */
export function LinhaChave({ titulo, icone, ligado, aoMudar }: { titulo: string; icone?: LucideIcon; ligado: boolean; aoMudar: (v: boolean) => void }) {
  const { cores } = useTema();
  return (
    <Pressable
      accessibilityRole="switch"
      accessibilityState={{ checked: ligado }}
      accessibilityLabel={titulo}
      onPress={() => aoMudar(!ligado)}
      className="min-h-toque flex-row items-center gap-3 px-4 py-2">
      {icone ? <IconeTile icone={icone} /> : null}
      <Texto className="flex-1">{titulo}</Texto>
      <Switch value={ligado} onValueChange={aoMudar} trackColor={{ true: cores.destaque, false: cores.muted }} importantForAccessibility="no" />
    </Pressable>
  );
}
