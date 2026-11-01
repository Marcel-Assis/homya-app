/* A liga na Casa (Gus, 01/11: "reforçar e deixar mais presentes as ligas das casas"; bloco completo aprovado): a liga na Casa, logo abaixo da capa da semana,
   em vez de uma frase no pé da capa. O escudo, quanto falta para a próxima liga, quanto falta para a temporada fechar e, com outras
   casas na mesma liga, a vizinhança (a de cima, a sua e a de baixo) e a casa que vocês podem passar. Desde o primeiro dia, mesmo sem
   outras casas (Gus, 01/11). Tocar abre Pontos e prêmios › Liga. */
import { Pressable, View } from 'react-native';
import { useRouter } from 'expo-router';

import { AvatarCasa } from '@/components/casa/AvatarCasa';
import { Escudo } from '@/components/casa/Escudo';
import { Grupo, Texto } from '@/components/ui';
import { useJogo, useRanking } from '@/dados/pontos';
import { contagem, fraseDaLiga, minhaCasa, nomeDaLiga, paraSubir, ptsDoMes, rival, type CasaNaLiga } from '@/dados/regras/ligas';

export function CartaoDaLiga() {
  const { liga } = useJogo();
  const { D } = useRanking(liga);
  const router = useRouter();
  if (!liga || !D) return null;
  const me = minhaCasa(D);
  const F = fraseDaLiga(D, D.league);
  const comOutras = D.public && !!me && (D.rows || []).length >= 2 && ptsDoMes(D) > 0;
  const perto = comOutras ? D.rows.filter(r => Math.abs(r.pos - me!.pos) <= 1) : [];
  const R = comOutras ? rival(D) : null;
  const z = paraSubir(D);
  const nota = R ? `Mais ${R.falta} pts e vocês passam a ${R.casa.name}.` : z && ptsDoMes(D) ? `Com ${z.marca} pts por morador neste mês, a casa chega à ${nomeDaLiga(z.prox)}.` : undefined;
  const abrir = () => router.navigate({ pathname: '/casa/pontos', params: { aba: 'liga' } });
  return (
    <Grupo rotulo="Liga do mês" acao={{ titulo: 'Ver liga', aoTocar: abrir }} nota={nota}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`Liga ${F.nome}: ${F.texto}. Termina em ${contagem(D.ends_at)}. Tocar para ver a liga`}
        onPress={abrir}
        className="flex-row items-center gap-4 px-4 py-4 active:bg-accent">
        <Escudo liga={D.league} tamanho={44} />
        <View className="flex-1">
          <Texto estilo="titulo" numberOfLines={1}>{`Liga ${F.nome}`}</Texto>
          <Texto estilo="detalhe" tom={F.estado === 'feito' ? 'feito' : F.estado === 'atrasado' ? 'atrasado' : 'suave'} numberOfLines={1}>
            {F.texto}
          </Texto>
        </View>
        <View className="items-end">
          <Texto estilo="detalhe" tom="suave">
            termina em
          </Texto>
          <Texto estilo="detalhe" className="font-semi">
            {contagem(D.ends_at)}
          </Texto>
        </View>
      </Pressable>
      {perto.map(r => (
        <Vizinha key={r.id} r={r} />
      ))}
    </Grupo>
  );
}

function Vizinha({ r }: { r: CasaNaLiga }) {
  return (
    <View className="min-h-toque flex-row items-center gap-3 px-4 py-2" accessible accessibilityLabel={`${r.pos}º, ${r.name}${r.me ? ', a sua casa' : ''}, ${r.pts} pontos`}>
      <Texto estilo="detalhe" tom="suave" className="w-7 text-right">{`${r.pos}º`}</Texto>
      <AvatarCasa avatar={r.avatar} moldura={r.frame} tamanho={28} parado />
      <Texto className={r.me ? 'flex-1 font-semi' : 'flex-1'} tom={r.me ? 'destaque' : 'normal'} numberOfLines={1}>
        {r.me ? 'Sua casa' : r.name}
      </Texto>
      <Texto estilo="detalhe" tom={r.me ? 'normal' : 'suave'} className={r.me ? 'font-semi' : ''}>{`${r.pts} pts`}</Texto>
    </View>
  );
}
