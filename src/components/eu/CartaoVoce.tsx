/* Você, no alto do Pessoal (Gus 21/12/2026, print 2-perfil aprovado: "colocar a Mya no lugar da foto do perfil, maior, e pôr o perfil
   dentro de pessoal"): a foto com o anel, o apelido e, com o jogo ligado, o nível, o título e a barra até o próximo nível. Tocar abre
   Seu perfil (foto, nome e nível); os ajustes têm a linha deles logo abaixo (DEC-M-258). Cores só por token da Seda. */
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { ChevronRight } from 'lucide-react-native';

import { Avatar } from '@/components/Avatar';
import { BarraSeda, CartaoVidro } from '@/components/ui';
import { usePerfil } from '@/dados/perfil';
import { bordaDe, escolhaDoAnelDe, nivel, tituloDe } from '@/dados/regras/perfil';
import { useSessao } from '@/dados/sessao';
import { useSeda } from '@/tema/TemaProvider';
import { ESPACO_SEDA } from '@/tema/seda';
import { FONTE } from '@/tema/tokens';
import { tam } from '@/tema/escala';
import { emojiDe, fotoDe } from './Perfil';

export function CartaoVoce() {
  const { cores } = useSeda();
  const router = useRouter();
  const { casa } = useSessao();
  const { ctx, jogo } = usePerfil();
  if (!casa) return null;
  const L = ctx && jogo ? nivel(ctx, ctx.eu) : null;
  const linha = L && ctx ? `Nível ${L.n} · ${tituloDe(ctx, ctx.eu)}` : casa.name;
  return (
    <CartaoVidro>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${casa.display_name}, ${linha}. Abrir Seu perfil`}
        onPress={() => router.navigate({ pathname: '/eu/perfil', params: { de: 'eu' } })}
        style={({ pressed }) => [s.linha, pressed && { opacity: 0.7 }]}>
        <Avatar
          nome={casa.display_name}
          tamanho={56}
          borda={ctx && jogo ? bordaDe(ctx, ctx.eu) : null}
          escolha={ctx && jogo ? escolhaDoAnelDe(ctx, ctx.eu) : null}
          foto={ctx ? fotoDe(ctx) : null}
          emoji={ctx ? emojiDe(ctx) : null}
        />
        <View style={s.texto}>
          <Text style={[s.nome, { color: cores.texto }]} numberOfLines={1}>
            {casa.display_name}
          </Text>
          <Text style={[s.detalhe, { color: cores['texto-suave'] }]} numberOfLines={1}>
            {linha}
          </Text>
          {L && L.proximo != null ? (
            <View style={s.barra}>
              <BarraSeda parte={L.pct / 100} rotulo={`${L.pct}% do nível ${L.n + 1}`} />
            </View>
          ) : null}
        </View>
        <ChevronRight color={cores['texto-suave']} size={tam(18)} strokeWidth={2} />
      </Pressable>
    </CartaoVidro>
  );
}

const s = StyleSheet.create({
  linha: { flexDirection: 'row', alignItems: 'center', gap: ESPACO_SEDA[4], minHeight: ESPACO_SEDA.toque },
  texto: { flex: 1 },
  nome: { fontSize: tam(18), fontFamily: FONTE.media },
  detalhe: { fontSize: tam(14), fontFamily: FONTE.regular, marginTop: tam(2) },
  barra: { marginTop: ESPACO_SEDA[2] },
});
