/* Uma porta só para personalizar (projeto de UX, Gus 12/11): antes eram 7 jeitos diferentes (Editar e Editar resumo no Hoje, a ficha
   Editar dos atalhos da Casa, do Dinheiro e do Pessoal, Editar Compras, Editar atalhos e linhas da Casa). Agora toda seção termina com
   "Personalizar esta tela", sempre igual e no mesmo lugar, e a ficha Editar dos atalhos leva à mesma página. A página de cada seção
   mora em /eu/personalizar/[secao], e Ajustes › Personalizar junta todas, com a Aparência e O que você usa. */
import { useRouter } from 'expo-router';
import { Pressable, View } from 'react-native';
import { Clock, House, ShoppingCart, SlidersHorizontal, Sun, User, Wallet, type LucideIcon } from 'lucide-react-native';

import { Grupo, Icone, LinhaChave, Texto } from '@/components/ui';
import { BLOCOS_COMPRAS } from '@/dados/regras/telas';
import { useTela } from '@/dados/telas';

export type SecaoPersonalizar = 'rotina' | 'hoje' | 'eu' | 'casa' | 'compras' | 'dinheiro';

/* a ordem do menu de baixo (o Pessoal fica depois do Hoje, como antes), com Compras logo depois da Casa (onde ela mora); a parte que a pessoa desligou sai da lista */
export const SECOES_PERSONALIZAR: { k: SecaoPersonalizar; titulo: string; icone: LucideIcon; parte?: 'bills' | 'goals'; frase: string }[] = [
  { k: 'rotina', titulo: 'Rotina', icone: Clock, frase: 'Os dias da rotina, o aviso antes de dormir e as rotinas antigas.' },
  { k: 'hoje', titulo: 'Hoje', icone: Sun, frase: 'O que aparece no seu Hoje e o Resumo do fim.' },
  { k: 'eu', titulo: 'Pessoal', icone: User, frase: 'Os atalhos do alto do Pessoal.' },
  { k: 'casa', titulo: 'Casa', icone: House, frase: 'Os atalhos do alto e as linhas da Casa.' },
  { k: 'compras', titulo: 'Compras', icone: ShoppingCart, frase: 'O que aparece no Mercado.' },
  { k: 'dinheiro', titulo: 'Dinheiro', icone: Wallet, parte: 'bills', frase: 'Os atalhos do alto do Dinheiro.' },
];

export const ehSecaoPersonalizar = (x: unknown): x is SecaoPersonalizar => SECOES_PERSONALIZAR.some(s => s.k === x);

/* o fim de toda seção: "Personalizar esta tela", discreto e centrado, como o Editar Resumo do Saúde */
export function PersonalizarTela({ secao }: { secao: SecaoPersonalizar }) {
  const router = useRouter();
  return (
    <View className="mb-6 items-center">
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`Personalizar ${SECOES_PERSONALIZAR.find(s => s.k === secao)!.titulo}`}
        onPress={() => router.push(`/eu/personalizar/${secao}`)}
        hitSlop={4}
        className="min-h-toque flex-row items-center gap-2 px-4 active:opacity-70">
        <Icone icone={SlidersHorizontal} tamanho={16} cor="muted-foreground" />
        <Texto estilo="detalhe" tom="suave" className="font-media">
          Personalizar esta tela
        </Texto>
      </Pressable>
    </View>
  );
}

/* Compras: os blocos do Mercado (o antigo Editar Compras) */
export function EscolherCompras() {
  const tela = useTela('compras');
  const mostra = (k: string) => tela.ligado(k, true);
  return (
    <Grupo rotulo="No Mercado" nota="Só muda para você, em todos os seus aparelhos. A verba continua valendo no carrinho.">
      {BLOCOS_COMPRAS.filter(([k]) => k !== 'verba' || mostra('mercado')).map(([k, nome, padrao]) => (
        <LinhaChave key={k} titulo={nome} ligado={tela.ligado(k, padrao)} aoMudar={v => tela.trocar(k, v, padrao)} />
      ))}
    </Grupo>
  );
}
