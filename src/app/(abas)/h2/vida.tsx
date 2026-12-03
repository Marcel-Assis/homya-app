/* Homya 2 › Minha vida: a vida em perspectiva (Gus, 03/12). Um painel calmo com cada parte da vida num cartão e o número que
   importa nela; o toque abre a parte no Homya de sempre, onde ela já funciona por inteiro. */
import { Pressable, View } from 'react-native';
import { useRouter, type Href } from 'expo-router';
import { ArrowUpRight, House, ListChecks, ShoppingBasket, Sprout, Wallet, type LucideIcon } from 'lucide-react-native';

import { TelaH2 } from '@/components/h2/Tela';
import { Icone, Texto } from '@/components/ui';
import { useDados } from '@/dados/dados';
import { ehMinha } from '@/dados/regras/hoje';

export default function MinhaVida() {
  const router = useRouter();
  const { dados, eu } = useDados();
  const tarefas = eu ? dados.tarefas.filter(t => t.status === 'open' && ehMinha(t, eu, dados.membros)).length : 0;
  const habitos = dados.habitos.filter(g => g.status === 'active').length;
  const compras = dados.compras.filter(c => !c.checked).length;
  const contas = dados.contas.filter(c => c.active).length;
  const n = (k: number, um: string, muitos: string) => (k ? `${k} ${k === 1 ? um : muitos}` : 'Nada por enquanto');
  const partes: [string, string, LucideIcon, Href][] = [
    ['Tarefas', n(tarefas, 'aberta', 'abertas'), ListChecks, '/tarefas'],
    ['Hábitos e metas', n(habitos, 'ativo', 'ativos'), Sprout, '/eu'],
    ['Casa', dados.membros.length > 1 ? `${dados.membros.length} pessoas` : 'Só você', House, '/casa'],
    ['Compras', n(compras, 'item na lista', 'itens na lista'), ShoppingBasket, '/compras'],
    ['Dinheiro', n(contas, 'conta', 'contas'), Wallet, '/dinheiro'],
  ];
  return (
    <TelaH2>
      <Texto estilo="tituloGrande" className="font-media" accessibilityRole="header">Sua vida, em perspectiva.</Texto>
      <Texto tom="suave" className="mt-1">Menos complexidade. Mais clareza.</Texto>
      <View className="mt-6 flex-row flex-wrap gap-3">
        {partes.map(([titulo, valor, icone, href]) => (
          <Pressable
            key={titulo}
            accessibilityRole="button"
            accessibilityLabel={`${titulo}: ${valor}`}
            onPress={() => router.navigate(href)}
            className="min-h-[112px] grow basis-[45%] justify-between rounded-lg border border-border bg-card p-4 active:opacity-70">
            <View className="flex-row items-start justify-between">
              <Icone icone={icone} cor="muted-foreground" tamanho={20} fino />
              <Icone icone={ArrowUpRight} cor="muted-foreground" tamanho={16} fino />
            </View>
            <View>
              <Texto className="font-semi">{titulo}</Texto>
              <Texto estilo="detalhe" tom="suave">{valor}</Texto>
            </View>
          </Pressable>
        ))}
      </View>
    </TelaH2>
  );
}
