/* A linha de um item (itemRowHtml do PWA): o círculo que conclui, o nome, uma linha de detalhe e no máximo uma coisa à direita.
   Cor só no texto do detalhe, e só para estado (atrasado, hoje), sempre com a palavra; sem faixa nem fundo colorido.
   O círculo tem área de toque de 44 px e, ao tocar, enche na hora (o item sai da lista logo depois). */
import { useState } from 'react';
import { Pressable, View } from 'react-native';
import { Check, type LucideIcon } from 'lucide-react-native';

import { cn } from '@/lib/cn';
import { Icone } from './Icone';
import { Texto } from './Texto';

type Props = {
  titulo: string;
  detalhe?: string[];
  estado?: 'atrasado' | 'hoje' | 'normal';
  direita?: string;
  /* sem círculo: um ícone no lugar (o compromisso, que não se conclui) */
  icone?: LucideIcon;
  aoConcluir?: () => void;
  rotuloConcluir?: string;
  feito?: boolean;
};

export function LinhaItem({ titulo, detalhe = [], estado = 'normal', direita, icone, aoConcluir, rotuloConcluir, feito }: Props) {
  const [marcado, setMarcado] = useState(!!feito);
  const det = detalhe.filter(Boolean);
  return (
    <View className="min-h-toque flex-row items-center gap-3 py-2 pl-2 pr-4">
      {icone ? (
        <View className="h-11 w-11 items-center justify-center">
          <Icone icone={icone} tamanho={20} cor="muted-foreground" />
        </View>
      ) : (
        <Pressable
          accessibilityRole="checkbox"
          accessibilityState={{ checked: marcado, disabled: !aoConcluir }}
          accessibilityLabel={rotuloConcluir ?? `Concluir ${titulo}`}
          disabled={!aoConcluir || marcado}
          onPress={() => {
            setMarcado(true);
            aoConcluir?.();
          }}
          className="h-11 w-11 items-center justify-center">
          <View className={cn('h-[24px] w-[24px] items-center justify-center rounded-full border-2', marcado ? 'border-foreground bg-foreground' : 'border-input')}>
            {marcado ? <Icone icone={Check} tamanho={14} cor="background" /> : null}
          </View>
        </Pressable>
      )}
      <View className="flex-1">
        <Texto numberOfLines={2} className={cn(marcado && 'text-muted-foreground line-through')}>
          {titulo}
        </Texto>
        {det.length ? (
          <Texto estilo="detalhe" numberOfLines={1}>
            <Texto estilo="detalhe" tom={estado === 'atrasado' ? 'atrasado' : estado === 'hoje' ? 'atencao' : 'suave'}>
              {det[0]}
            </Texto>
            {det[1] ? (
              <Texto estilo="detalhe" tom="suave">
                {' · '}
                {det[1]}
              </Texto>
            ) : null}
          </Texto>
        ) : null}
      </View>
      {direita ? (
        <Texto estilo="detalhe" tom="suave" numberOfLines={1}>
          {direita}
        </Texto>
      ) : null}
    </View>
  );
}
