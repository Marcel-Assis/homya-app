/* Casa › Liga, uma página só da liga (Gus 08/11: "Pontos e prêmios não deveriam aparecer junto com a liga"): a capa com a liga da semana
   e o que falta para subir, o ranking de todas as casas (Gus 02/11) e Todas as ligas. Abre pelo troféu ao lado do sino (DEC-M-099),
   pelo sino, pelo resultado da semana e pela busca. Outra casa do ranking e as ligas abrem numa janela. As contas moram em
   src/dados/regras/ligas.ts. */
import { useCallback, useState } from 'react';
import { Pressable, View } from 'react-native';
import { useFocusEffect } from 'expo-router';
import { ChevronRight, Shield } from 'lucide-react-native';

import { Avatar } from '@/components/Avatar';
import { Bloco, Blocos, Capa, Grupo, Icone, Janela, Linha, Texto, Vazio } from '@/components/ui';
import { Tela } from '@/components/ui/Tela';
import { useCtxCasa } from '@/dados/casa';
import { useDados } from '@/dados/dados';
import { marcarLigaVista } from '@/dados/liga';
import { useCasaDaLiga } from '@/dados/ligaCasa';
import { useJogo, usePode, usePublicarNaLiga, useRanking } from '@/dados/pontos';
import { nomeDoTitulo } from '@/dados/regras/editarCasa';
import { contagem, dicaDaLiga, fraseDaLiga, listaCurta, nomeDaLiga, rankingAVista, trilha, zonas, type CasaNaLiga, type Ranking } from '@/dados/regras/ligas';
import { nivelDe } from '@/dados/regras/perfil';
import { curto } from '@/lib/datas';
import { AvatarCasa } from './AvatarCasa';
import { Escudo, NaCoroa } from './Escudo';

function Nota({ children }: { children: string }) {
  return (
    <Texto estilo="detalhe" tom="suave" className="mb-6 mt-2 px-4">
      {children}
    </Texto>
  );
}

export function PaginaDaLiga() {
  const ctx = useCtxCasa();
  const { liga } = useJogo();
  const [janela, setJanela] = useState<'ligas' | 'casa' | null>(null);
  const [casa, setCasa] = useState<string | null>(null);
  const fechar = () => setJanela(null);
  if (!ctx) return null;
  return (
    <Tela titulo="Liga" voltar={['Casa', '/casa']} aba="casa">
      {/* só a casa (Gus 21/12/2026: "a liga aparece dados do perfil como a barra de experiência, deveria ser só da casa"):
          o seu nível e a barra ficam no Seu perfil */}
      {liga ? (
        <SecaoLiga
          ir={() => setJanela('ligas')}
          aoAbrirCasa={id => {
            setCasa(id);
            setJanela('casa');
          }}
        />
      ) : (
        <Vazio icone={Shield} titulo="A liga está desligada" texto="Para ver a liga, ligue Liga, bordas e títulos em Ajustes › O que aparece nas telas." />
      )}
      <Janela aberta={janela === 'ligas'} titulo="Ligas" aoFechar={fechar}>
        {janela === 'ligas' ? <PaginaLigas /> : null}
      </Janela>
      <Janela aberta={janela === 'casa'} titulo="Casa" aoFechar={fechar}>
        {janela === 'casa' ? <PaginaCasaDaLiga id={casa} /> : null}
      </Janela>
    </Tela>
  );
}

/* ---------- a liga: a capa, o ranking de todas as casas e as ligas ---------- */
function SecaoLiga({ ir, aoAbrirCasa }: { ir: () => void; aoAbrirCasa: (id: string) => void }) {
  const ctx = useCtxCasa();
  const { D, recarregar } = useRanking(true);
  const { dep } = usePode();
  const publicar = usePublicarNaLiga();
  const [todas, setTodas] = useState(false);
  /* aberta a Liga (só com ela à vista: a aba fica montada por trás), o pedido da liga desta semana sai do número do sino e do Hoje */
  const { casaId } = useDados();
  const ws = D?.ws;
  useFocusEffect(
    useCallback(() => {
      if (casaId && ws) marcarLigaVista(casaId, ws);
    }, [casaId, ws]),
  );
  if (!ctx) return null;
  if (!D)
    return (
      <Vazio icone={Shield} titulo="A liga não abriu" texto="A liga entre casas precisa de internet. Confira a internet e tente de novo." botao={{ titulo: 'Tentar de novo', aoTocar: () => void recarregar() }} />
    );
  const F = fraseDaLiga(D, ctx.info.liga ?? 0);
  const curta = listaCurta(D) && !todas;
  return (
    <>
      {/* a capa da página: a liga da semana, o que falta para subir e quando termina */}
      <Capa rotulo="Liga da semana" className="mb-6">
        <View className="flex-row items-center gap-4">
          <Escudo liga={D.league} tamanho={48} />
          <View className="flex-1">
            <Texto estilo="titulo" className="text-capa-texto" numberOfLines={1}>{F.nome}</Texto>
            <Texto estilo="detalhe" tom="suave" numberOfLines={2}>
              {F.termina ? `${F.texto} · termina em ${contagem(D.ends_at)}` : F.texto}
            </Texto>
          </View>
        </View>
        <Texto estilo="detalhe" tom="suave" className="mt-3">
          {dicaDaLiga(D)}
        </Texto>
      </Capa>
      {/* (Gus, 02/11) um ranking só, com todas as casas e a liga de cada uma: aparece sempre, sem depender de outra casa na mesma liga */}
      {!D.public ? (
        <Grupo nota="Assim a casa aparece no ranking de todas as casas: o nome, a foto, o título, a liga e os pontos da casa, e o apelido, a foto e os pontos de quem mora nela (menos dependentes).">
          {dep ? <Linha icone={Shield} titulo="Fora do ranking entre casas" /> : <Linha icone={Shield} titulo="Participar do ranking entre casas" aoTocar={() => publicar(true)} />}
        </Grupo>
      ) : rankingAVista(D) ? (
        zonas(D, curta).map(z => (
          <Grupo key={z.k} rotulo={z.texto || undefined}>
            {z.casas.map(r => (
              <LinhaDaCasa key={r.id} r={r} parado={!curta && D.rows.length > 7} aoTocar={r.me ? undefined : () => aoAbrirCasa(r.id)} />
            ))}
          </Grupo>
        ))
      ) : (
        <Nota>Por enquanto, nenhuma outra casa do grupo pontuou nesta semana. Elas aparecem aqui quando fizerem uma tarefa ou pagarem uma conta.</Nota>
      )}
      {curta ? (
        <Grupo>
          <Linha titulo={`Ver todas as ${D.houses || D.rows.length} casas`} aoTocar={() => setTodas(true)} />
        </Grupo>
      ) : null}
      <Grupo nota="Cada disputa dura uma semana, com todas as casas num ranking só, de todas as ligas e de todos os tamanhos (conta a média por morador). No domingo à noite, o quarto de cima sobe uma liga e o quarto de baixo desce uma. Tarefa, conta paga e compra dão pontos.">
        <Linha icone={Shield} titulo="Todas as ligas" valor={`${D.league + 1} de 10`} aoTocar={ir} />
      </Grupo>
    </>
  );
}
/* a casa no grupo; a de fora abre o detalhe (só o que ela mostra no ranking) */
function LinhaDaCasa({ r, aoTocar, parado }: { r: CasaNaLiga; aoTocar?: () => void; parado?: boolean }) {
  const titulo = nomeDoTitulo(r.title);
  /* (Gus 16/11: "aproveitar melhor o espaço") a posição numa coluna estreita e os pontos na linha de baixo, antes do título: o nome fica com a largura da linha e cabe inteiro, quebrando a linha quando for longo (até 30 letras) */
  const conteudo = (
    <>
      {/* a casa na coroa de louros da liga dela (Gus 16/11); a borda gira como no Editar casa (Gus 16/11: "na liga não mexe
          as bordas"); na lista inteira, só a da sua casa */}
      {/* a posição numa coluna estreita à esquerda (Gus 16/11: o selo sobre os louros não ficou bom) */}
      <Texto estilo="detalhe" tom="suave" className="w-8 text-center font-semi" numberOfLines={1}>{`${r.pos}º`}</Texto>
      <NaCoroa liga={r.lg ?? 0} tamanho={64}>
        <AvatarCasa avatar={r.avatar} moldura={r.frame} tamanho={34} parado={parado && !r.me} />
      </NaCoroa>
      <View className="flex-1 gap-0.5">
        {/* a sua casa se marca pela cor e pelo leitor de tela */}
        <Texto className={r.me ? 'font-semi' : undefined} tom={r.me ? 'destaque' : 'normal'}>
          {r.name}
        </Texto>
        {/* os pontos e o título da casa (Gus 16/11: "nem aparece os títulos"), inteiros */}
        <Texto estilo="detalhe" tom="suave">
          {titulo ? `${r.pts} pts · ${titulo}` : `${r.pts} pts`}
        </Texto>
      </View>
      {aoTocar ? <Icone icone={ChevronRight} cor="muted-foreground" tamanho={18} /> : null}
    </>
  );
  const rotulo = `${r.pos}º, ${r.name}${r.me ? ', a sua casa' : ''}${titulo ? `, ${titulo}` : ''}, Liga ${nomeDaLiga(r.lg ?? 0)}, ${r.pts} pontos`;
  const cls = 'min-h-toque flex-row items-center gap-2 py-2 pl-2 pr-4';
  if (!aoTocar)
    return (
      <View className={cls} accessible accessibilityLabel={rotulo}>
        {conteudo}
      </View>
    );
  return (
    <Pressable className={`${cls} active:bg-accent`} accessibilityRole="button" accessibilityLabel={rotulo} onPress={aoTocar}>
      {conteudo}
    </Pressable>
  );
}

/* outra casa da liga, como houseSheetHtml do PWA: a casa, a estante de medalhas e os moradores (apelido, título e nível) */
function PaginaCasaDaLiga({ id }: { id: string | null }) {
  const d = useCasaDaLiga(id);
  if (d === undefined)
    return (
      <Texto tom="suave" className="mt-10 text-center">
        Carregando a casa…
      </Texto>
    );
  if (!d) return <Vazio icone={Shield} titulo="Esta casa não está mais no ranking" texto="Ela saiu das ligas ou a internet caiu. Volte para a liga e tente de novo." />;
  const podio = d.last && d.last.pos <= 3 && d.last.houses >= 3;
  return (
    <>
      <View className="mb-6 items-center gap-1" accessible accessibilityLabel={`${d.name}, Liga ${nomeDaLiga(d.league)}`}>
        <AvatarCasa avatar={d.avatar} moldura={d.frame} tamanho={88} />
        <Texto estilo="titulo" className="mt-2 text-center" numberOfLines={2}>
          {d.name}
        </Texto>
        {d.title ? <Texto>{nomeDoTitulo(d.title)}</Texto> : null}
        <Texto estilo="detalhe" tom="suave" className="text-center">{`Liga ${nomeDaLiga(d.league)}`}</Texto>
        {podio ? (
          <Texto estilo="detalhe" tom="feito" className="font-semi">{`${d.last!.pos}º lugar na semana passada, na Liga ${nomeDaLiga(d.last!.league)}`}</Texto>
        ) : null}
      </View>
      <Blocos>
        <Bloco className="w-[48.25%]" rotulo="Medalhas" valor={`${d.gold} · ${d.silver} · ${d.bronze}`} detalhe="ouro · prata · bronze" />
        <Bloco className="w-[48.25%]" quente rotulo="Desafio cumprido" valor={`${d.hits} ${d.hits === 1 ? 'semana' : 'semanas'}`} detalhe="a casa cumpriu o desafio" />
      </Blocos>
      {d.members?.length ? (
        <Grupo rotulo="Moradores" nota="Só apelido, título e nível. Ninguém vê tarefas, compras ou contas, e não dá para adicionar ninguém.">
          {d.members.map((m, i) => {
            const L = nivelDe(m.total || 0);
            return (
              <View key={i} className="min-h-toque flex-row items-center gap-3 px-4 py-2" accessible accessibilityLabel={`${m.name}, nível ${L.n}`}>
                <Avatar nome={m.name} tamanho={32} borda={L.n} parado />
                <View className="flex-1">
                  <Texto numberOfLines={1}>{m.name}</Texto>
                  <Texto estilo="detalhe" tom="suave" numberOfLines={1}>
                    {m.title || L.nome}
                  </Texto>
                </View>
                <Texto estilo="detalhe" tom="suave">{`Nível ${L.n}`}</Texto>
              </View>
            );
          })}
        </Grupo>
      ) : null}
    </>
  );
}
function PaginaLigas() {
  const { D } = useRanking(true);
  const ctx = useCtxCasa();
  const base: Pick<Ranking, 'league' | 'best' | 'reached' | 'since' | 'marks'> & Partial<Pick<Ranking, 'grupos' | 'up'>> = D ?? { league: ctx?.info.liga ?? 0, best: ctx?.info.liga ?? 0, reached: null };
  return (
    <>
      <Grupo nota="A liga muda só no domingo à noite: o quarto de cima do ranking sobe uma liga e o quarto de baixo desce uma, nunca abaixo do Bronze. Com menos de 3 casas no ranking, sobe quem fizer a marca de pontos da próxima liga. A moldura de cada liga que vocês ganharam fica.">
        {trilha(base, curto).map(l => (
          <View key={l.i} className="min-h-toque flex-row items-center gap-3 px-4 py-2" accessible accessibilityLabel={`${l.nome}: ${l.sub}`}>
            <Escudo liga={l.i} estado={l.estado} tamanho={30} />
            <View className="flex-1">
              <Texto className={l.aqui ? 'font-semi' : undefined} tom={l.estado === 'bloqueada' ? 'suave' : l.aqui ? 'destaque' : 'normal'}>
                {l.nome}
              </Texto>
              <Texto estilo="detalhe" tom="suave" numberOfLines={1}>
                {l.sub}
              </Texto>
            </View>
          </View>
        ))}
      </Grupo>
    </>
  );
}
