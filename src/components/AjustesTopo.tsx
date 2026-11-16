/* A engrenagem no alto da aba Você, ao lado do sino: abre os Ajustes (Gus 16/11). A sua foto saiu do alto das abas: ela é a aba Você,
   a última do menu, como no Instagram e no YouTube */
import { Pressable } from 'react-native';
import { useRouter } from 'expo-router';
import { Settings } from 'lucide-react-native';

import { Icone } from '@/components/ui/Icone';

export function AjustesTopo() {
  const router = useRouter();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel="Ajustes"
      onPress={() => router.navigate('/eu/ajustes')}
      hitSlop={4}
      className="min-h-toque min-w-toque items-end justify-center">
      <Icone icone={Settings} tamanho={22} />
    </Pressable>
  );
}
