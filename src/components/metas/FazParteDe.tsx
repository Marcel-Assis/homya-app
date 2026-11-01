/* "Faz parte de: Morar fora" (Gus, 30/10: tudo ligado pelo app): logo abaixo da capa do hábito, do projeto e do objetivo que
   uma meta usa, para a pessoa ver que o que registra ali soma lá, e chegar na meta num toque. Sem meta, não aparece. */
import { Pressable, View } from 'react-native';
import { useRouter } from 'expo-router';
import { ChevronRight, Flag } from 'lucide-react-native';

import { Icone, Texto } from '@/components/ui';
import { useMetas } from '@/dados/metas';
import { partesDe } from '@/dados/regras/metas';

/* aoSair: dentro de uma janela (a da tarefa), fecha a janela antes de abrir a meta */
export function FazParteDe({ id, aoSair }: { id: string; aoSair?: () => void }) {
  const router = useRouter();
  const { metas } = useMetas();
  const ms = metas.filter(m => partesDe(m).some(p => p.id === id));
  if (!ms.length) return null;
  return (
    <View className="-mt-2 mb-4 gap-1">
      {ms.map(m => (
        <Pressable
          key={m.id}
          accessibilityRole="link"
          accessibilityLabel={`Faz parte da meta ${m.title}`}
          onPress={() => (aoSair?.(), router.push({ pathname: '/meta/[id]', params: { id: m.id } }))}
          className="min-h-toque flex-row items-center gap-2 px-1">
          <Icone icone={Flag} tamanho={18} cor="destaque" />
          <Texto estilo="detalhe" tom="suave" numberOfLines={1} className="shrink">
            Faz parte de:
          </Texto>
          <Texto estilo="detalhe" tom="destaque" numberOfLines={1} className="shrink font-semi">
            {m.title}
          </Texto>
          <Icone icone={ChevronRight} tamanho={16} cor="muted-foreground" />
        </Pressable>
      ))}
    </View>
  );
}
