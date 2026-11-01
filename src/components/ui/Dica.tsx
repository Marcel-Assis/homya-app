/* A dica de uma vez (o tipHtml do PWA): uma frase ao lado do que ela explica, que some no "Entendi" e não volta, em nenhum aparelho
   (fica na conta, em perfil.guias). Só para o que não dá para adivinhar ou o que mudou de lugar; nunca mais de uma por tela.
   so="veterano": só para quem já usava o site (homya.app) e não fez as boas-vindas no app novo. As regras: src/dados/regras/dicas.ts.
   A EtiquetaNovoLugar acompanha a linha que mudou de lugar enquanto a dica dela não foi vista. */
import { Pressable, View } from 'react-native';
import { Lightbulb } from 'lucide-react-native';

import { useDicas } from '@/dados/dicas';
import type { ParaQuem } from '@/dados/regras/dicas';
import { Icone } from './Icone';
import { Abre } from './Movimento';
import { Texto } from './Texto';

export function DicaUmaVez({ chave, texto, so, className }: { chave: string; texto: string; so?: ParaQuem; className?: string }) {
  const { mostra, marcar } = useDicas();
  if (!mostra(chave, so)) return null;
  return (
    <Abre>
      <View
        accessibilityRole="summary"
        className={`mb-4 flex-row items-start gap-3 rounded-lg border border-primary bg-secondary py-3 pl-4 pr-2 ${className ?? ''}`}>
        <View className="pt-0.5">
          <Icone icone={Lightbulb} tamanho={18} cor="primary" />
        </View>
        <Texto estilo="detalhe" className="flex-1 text-secondary-foreground">
          {texto}
        </Texto>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`Entendi: ${texto}`}
          onPress={() => marcar(chave)}
          hitSlop={6}
          className="min-h-toque -my-3 justify-center px-2">
          <Texto estilo="detalhe" className="font-semi text-primary">
            Entendi
          </Texto>
        </Pressable>
      </View>
    </Abre>
  );
}

/* "Novo lugar" ao lado do nome da linha, enquanto a dica do lugar novo não foi vista (só para quem já usava o site) */
export function useNovoLugar(chave: string) {
  const { mostra } = useDicas();
  return mostra(chave, 'veterano');
}

export function EtiquetaNovoLugar() {
  return (
    <View className="rounded-full border border-primary px-2 py-0.5">
      <Texto estilo="detalhe" className="text-[13px] font-semi text-primary">
        Novo lugar
      </Texto>
    </View>
  );
}
