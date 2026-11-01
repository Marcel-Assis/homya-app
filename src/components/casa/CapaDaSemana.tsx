/* A capa da semana, na Casa e em Pontos e prêmios: o prêmio (ou "Desafio da semana"), quantos pontos de quantos, a barra, quanto falta,
   a liga e os pontos de cada um. Tocar abre a meta. */
import { Pressable, View } from 'react-native';
import { Trophy } from 'lucide-react-native';

import { Avatar } from '@/components/Avatar';
import { Barra, Capa, Icone, Texto } from '@/components/ui';
import { useLugarNaLiga } from '@/dados/liga';
import { nomeDaLiga, placar, type CtxCasa } from '@/dados/regras/casa';

/* a capa: o prêmio (ou "Desafio da semana"), quantos pontos de quantos, a barra, quanto falta e a liga; tocar abre a meta */
export function CapaDaSemana({ ctx, aoTocar, semLiga }: { ctx: CtxCasa; aoTocar: () => void; semLiga?: boolean }) {
  const P = placar(ctx);
  const lugar = useLugarNaLiga();
  const premio = ctx.info.premio;
  const liga = !semLiga && ctx.info.liga != null && ctx.info.ligaPublica && ctx.membros.length > 1 ? `Liga ${nomeDaLiga(ctx.info.liga)}${lugar ? `, ${lugar}º lugar` : ''}` : null;
  const falta = P.batida ? 'Desafio cumprido! A casa mandou bem' : `Faltam ${P.falta} pts · ${P.dias > 0 ? 'até domingo' : 'último dia'}`;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`Desafio da semana: ${P.total} de ${P.meta} pontos. ${falta}. Tocar para ver e mudar`}
      onPress={aoTocar}
      className="mb-6 active:opacity-90">
      <Capa rotulo="Desafio da semana">
        <View className="flex-row items-center gap-2">
          <Icone icone={Trophy} tamanho={18} cor="capa-texto" />
          <Texto className="flex-1 font-semi text-capa-texto" numberOfLines={1}>
            {premio || 'Pontos da casa'}
          </Texto>
          <Texto estilo="detalhe" className="text-capa-texto opacity-80">
            {`${P.total} de ${P.meta}`}
          </Texto>
        </View>
        <View className="my-3">
          <Barra pct={P.total / (P.meta || 1)} rotulo={`${P.total} de ${P.meta} pontos`} sobreCapa />
        </View>
        <Texto estilo="detalhe" className="text-capa-texto opacity-80" numberOfLines={2}>
          {[falta, premio && ctx.info.modoPremio === 'winner' ? 'para quem fizer mais' : null, liga].filter(Boolean).join(' · ')}
        </Texto>
        {ctx.membros.length > 1 ? (
          <View className="mt-4 flex-row flex-wrap gap-x-4 gap-y-2">
            {P.por.map(r => (
              <View key={r.m.user_id} className="flex-row items-center gap-1.5">
                <Avatar nome={r.m.display_name} tamanho={22} foto={r.m.photo} emoji={r.m.avatar} />
                <Texto estilo="detalhe" className="font-semi text-capa-texto">
                  {r.p}
                </Texto>
              </View>
            ))}
          </View>
        ) : null}
      </Capa>
    </Pressable>
  );
}
