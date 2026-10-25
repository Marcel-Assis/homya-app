/* A base de alimentos na tela (Gus, 25/10): as sugestões enquanto a pessoa digita o alimento, com as kcal da porção, e a linha
   das kcal e dos macros pela quantidade, que a pessoa pode mudar. Usadas no Editar da dieta e no "Comi fora do plano". */
import { Pressable, View } from 'react-native';

import { Texto } from '@/components/ui';
import { buscarAlimentos, daBase, nutrientes, porcaoTexto, type ItemBase } from '@/dados/regras/habitos/alimentos';

const nf = (v: number) => Math.round(v).toLocaleString('pt-BR');

/* até 5 sugestões, só enquanto o nome ainda não é um da base */
export function SugestoesAlimento({ texto, aoEscolher }: { texto: string; aoEscolher: (x: ItemBase) => void }) {
  const L = daBase(texto) ? [] : buscarAlimentos(texto, 5);
  if (!L.length) return null;
  return (
    <View className="-mt-2 mb-4 overflow-hidden rounded-lg border border-border bg-card" accessibilityLabel="Sugestões de alimentos">
      {L.map((x, i) => (
        <Pressable
          key={x.n}
          accessibilityRole="button"
          accessibilityLabel={`${x.n}, ${porcaoTexto(x)}, cerca de ${nutrientes(x, x.q).k} kcal`}
          onPress={() => aoEscolher(x)}
          className={`min-h-toque flex-row items-center gap-3 px-4 py-2 active:bg-accent ${i ? 'border-t border-border' : ''}`}>
          <Texto className="flex-1" numberOfLines={1}>
            {x.n}
          </Texto>
          <Texto estilo="detalhe" tom="suave" numberOfLines={1}>{`${porcaoTexto(x)} · ${nf(nutrientes(x, x.q).k)} kcal`}</Texto>
        </Pressable>
      ))}
    </View>
  );
}

/* "≈ 190 kcal · 20 g de proteína · 37 g de carboidrato · 13 g de gordura" pela quantidade escrita */
export const macrosTexto = (m: { k: number; p: number; c: number; g: number }) =>
  `≈ ${nf(m.k)} kcal · ${nf(m.p)} g de proteína · ${nf(m.c)} g de carboidrato · ${nf(m.g)} g de gordura`;
