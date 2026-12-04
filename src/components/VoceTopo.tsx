/* Você, no alto de toda tela, ao lado do sino: o avatar com a borda escolhida (a pessoa vê a borda dela o tempo todo; 36 px desde 16/11, Gus: "um pouco maior, como em outros apps"). Abre Seu perfil (app/(abas)/voce.tsx): o perfil, os ajustes, a ajuda e a conta (Gus, 30/10). */
import { Pressable } from 'react-native';
import { useRouter } from 'expo-router';

import { Avatar } from '@/components/Avatar';
import { usePerfil } from '@/dados/perfil';
import { bordaDe, escolhaDoAnelDe } from '@/dados/regras/perfil';
import { useSessao } from '@/dados/sessao';

export function VoceTopo() {
  const { casa } = useSessao();
  const { ctx, jogo } = usePerfil();
  const router = useRouter();
  if (!casa) return null;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`Seu perfil: ${casa.display_name}`}
      onPress={() => router.navigate('/voce')}
      className="min-h-toque min-w-toque items-end justify-center">
      <Avatar nome={casa.display_name} tamanho={36} borda={jogo && ctx ? bordaDe(ctx, ctx.eu) : null} escolha={jogo && ctx ? escolhaDoAnelDe(ctx, ctx.eu) : null} foto={ctx?.membros.find(m => m.user_id === ctx.eu)?.photo} emoji={ctx?.membros.find(m => m.user_id === ctx.eu)?.avatar} />
    </Pressable>
  );
}
