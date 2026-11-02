/* Você no Eu (o perfil do PWA): o cartão com o avatar, o nível e o título; tocar abre a página do perfil, com o Editar (foto e
   apelido) no alto, o que você já fez na casa, o Título e as Bordas. As bordas moram numa página só: a surpresa do dia (a barra,
   abrir), as suas (tocar usa, com Desfazer), as próximas com "?" e só como liberar, e quantas ainda vêm na surpresa. Sem
   "Pontos e ranking", só a foto e o apelido. */
import { useState } from 'react';
import { Pressable, ScrollView, View } from 'react-native';
import { useRouter } from 'expo-router';
import { Camera, Check, CircleCheck, Play, CircleUser, Flame, Gift, Image as ImageIcon, Lock, Sparkles, Star, Tag, Trophy, ChevronRight } from 'lucide-react-native';

import { Avatar } from '@/components/Avatar';
import { Barra, Botao, Campo, Escolha, FioDoAlto, Grupo, Icone, Janela, Linha, Texto, useAberta, useAviso, Divisoria } from '@/components/ui';
import { useSessao } from '@/dados/sessao';
import { useTrocarFoto } from '@/dados/foto';
import { usePerfil } from '@/dados/perfil';
import { usePremio } from '@/dados/premios';
import { fraseDaSurpresaDoVideo, VIDEOS_DA_SURPRESA } from '@/dados/regras/premios';
import {
  barraDaSurpresa,
  bordaDe,
  catalogo,
  GIFT_BORDERS,
  GIFT_DAY,
  GIFT_GOAL,
  GIFT_RARITY,
  GIFT_STEP,
  giftOf,
  nivel,
  nomeDaBorda,
  proximasBordas,
  titulos,
  tituloDe,
  type CtxPerfil,
} from '@/dados/regras/perfil';
import { cn } from '@/lib/cn';

/* o cartão do alto da parte "você" */
export function CartaoPerfil({ aoAbrir }: { aoAbrir: () => void }) {
  const { casa } = useSessao();
  const { ctx, jogo } = usePerfil();
  if (!casa || !ctx) return null;
  const L = nivel(ctx, ctx.eu),
    tot = Number(ctx.stats?.members?.find(m => m.user_id === ctx.eu)?.total_points ?? 0);
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${casa.display_name}${jogo ? `, nível ${L.n}, ${tituloDe(ctx, ctx.eu)}` : ''}. Abrir o perfil`}
      onPress={aoAbrir}
      /* num grupo, como o cartão do Apple ID nos Ajustes do iPhone: o avatar dentro da margem e o › de que abre */
      className="mb-6 flex-row items-center gap-4 rounded-[20px] bg-card p-4 active:bg-accent">
      <Avatar nome={casa.display_name} tamanho={60} borda={jogo ? bordaDe(ctx, ctx.eu) : null} foto={fotoDe(ctx)} emoji={emojiDe(ctx)} />
      <View className="flex-1">
        <Texto estilo="titulo" numberOfLines={1}>
          {casa.display_name}
        </Texto>
        {jogo ? (
          <>
            <Texto estilo="detalhe" tom="suave" numberOfLines={1}>
              {`Nível ${L.n} · ${tituloDe(ctx, ctx.eu)}`}
            </Texto>
            {L.proximo != null ? (
              <View className="mt-2 gap-1">
                <Barra pct={L.pct / 100} rotulo={`${L.pct}% do nível ${L.n + 1}`} />
                <Texto estilo="detalhe" tom="suave">
                  {`Faltam ${Math.max(0, L.proximo - tot)} pts para o nível ${L.n + 1}`}
                </Texto>
              </View>
            ) : null}
          </>
        ) : (
          <Texto estilo="detalhe" tom="suave" numberOfLines={1}>
            {casa.name}
          </Texto>
        )}
      </View>
      <Icone icone={ChevronRight} tamanho={18} cor="muted-foreground" />
    </Pressable>
  );
}

type Abrindo = null | 'abrindo' | { k: number; rar: string } | { erro: string };

/* a página do perfil (app/(abas)/eu/perfil): você no alto, o que já fez na casa e, com pontos, o título e as bordas, cada um na
   sua página. Mudar a foto e o apelido é a janela do Editar, no alto. */
export function PaginaPerfil({ aoEditar }: { aoEditar?: () => void } = {}) {
  const router = useRouter();
  const { casa } = useSessao();
  const { ctx, jogo } = usePerfil();
  if (!casa || !ctx) return null;
  const L = nivel(ctx, ctx.eu),
    st = ctx.stats?.members?.find(m => m.user_id === ctx.eu),
    tot = Number(st?.total_points ?? 0),
    seq = Number(st?.streak?.n ?? 0),
    melhor = Number(st?.best_streak ?? 0);
  const dias = (n: number) => (n === 1 ? '1 dia' : `${n} dias`);
  return (
    <>
      <View className="mb-6 items-center gap-2">
        {/* tocar na foto abre o Editar, como no contato do iPhone */}
        <Pressable accessibilityRole="button" accessibilityLabel="Editar perfil: foto, emoji, borda e título" onPress={aoEditar} disabled={!aoEditar} className="active:opacity-80">
          <Avatar nome={casa.display_name} tamanho={96} borda={jogo ? bordaDe(ctx, ctx.eu) : null} foto={fotoDe(ctx)} emoji={emojiDe(ctx)} />
        </Pressable>
        <Texto estilo="detalhe" tom="suave" numberOfLines={1}>
          {jogo ? `Nível ${L.n} · ${tituloDe(ctx, ctx.eu)}` : casa.name}
        </Texto>
        {jogo && L.proximo != null ? (
          <View className="w-full gap-1 px-8">
            <Barra pct={L.pct / 100} rotulo={`${L.pct}% do nível ${L.n + 1}`} />
            <Texto estilo="detalhe" tom="suave" className="text-center">
              {`Faltam ${Math.max(0, L.proximo - tot)} pts para o nível ${L.n + 1}`}
            </Texto>
          </View>
        ) : null}
      </View>
      {jogo ? (
        <>
          <Grupo rotulo="Na casa">
            <Linha titulo="Sequência" icone={Flame} valor={dias(seq)} />
            <Linha titulo="Melhor sequência" icone={Trophy} valor={dias(Math.max(seq, melhor))} />
            <Linha titulo="Pontos no total" icone={Star} valor={String(tot)} />
            <Linha titulo="Tarefas feitas" icone={CircleCheck} valor={String(st?.tasks_done ?? 0)} />
          </Grupo>
          <Grupo nota={proximasNota(ctx)}>
            <Linha titulo="Título" icone={Tag} valor={tituloDe(ctx, ctx.eu)} aoTocar={() => router.push('/eu/perfil/titulo')} />
            <Linha titulo="Bordas" icone={Sparkles} valor={nomeDaBorda(bordaDe(ctx, ctx.eu))} aoTocar={() => router.push('/eu/perfil/bordas')} />
          </Grupo>
        </>
      ) : null}
    </>
  );
}

/* Editar perfil (Gus 02/11: "não aparece nada pra personalizar além do nome"): tudo o que é seu numa janela só, com a prévia no
   alto mudando junto: o apelido, a foto (escolher, tirar ou voltar à inicial), o emoji de quando não há foto (members.avatar, o
   mesmo do PWA) e, com pontos, a borda (as suas, numa fileira que rola) e o título. Salva ao fechar, tudo com um Desfazer só;
   a foto continua indo na hora (precisa de internet). */
export function JanelaEditarPerfil({ aberta, aoFechar }: { aberta: boolean; aoFechar: () => void }) {
  const router = useRouter();
  const { casa, mudarApelido } = useSessao();
  const { ctx, jogo, salvarTituloBorda, trocarMembro } = usePerfil();
  const aviso = useAviso();
  const { aberta: escolha, abrir } = useAberta();
  const [nome, setNome] = useState(casa?.display_name ?? '');
  const [emoji, setEmoji] = useState<string | null>(ctx ? emojiDe(ctx) : null);
  const [borda, setBorda] = useState<number | null>(ctx ? bordaDe(ctx, ctx.eu) : null);
  const [titulo, setTitulo] = useState<string | null>(ctx ? tituloDe(ctx, ctx.eu) : null);
  const [erro, setErro] = useState<string | null>(null);
  const foto = useTrocarFoto();
  const [enviando, setEnviando] = useState(false);
  const [fotoErro, setFotoErro] = useState<string | null>(null);
  if (!casa || !ctx) return null;
  const trocarFoto = async (camera: boolean) => {
    setFotoErro(null);
    setEnviando(true);
    const r = await foto.escolher(camera).catch(() => ({ erro: 'Não deu para usar essa foto. Tente outra.' }));
    setEnviando(false);
    if (r && 'erro' in r) setFotoErro(r.erro);
    else if (r) aviso('Foto salva');
  };
  const tirarFoto = async () => {
    setFotoErro(null);
    const r = await foto.tirar();
    if ('erro' in r) setFotoErro(r.erro);
    else aviso(emoji ? 'Agora aparece o seu emoji' : 'Agora aparece a sua inicial');
  };
  const antes = { nome: casa.display_name, emoji: emojiDe(ctx), borda: bordaDe(ctx, ctx.eu), titulo: tituloDe(ctx, ctx.eu) };
  /* a borda em uso vem primeiro, para ficar à vista sem rolar */
  const seus = catalogo(ctx, ctx.eu)
    .filter(b => b.on)
    .sort((a, b) => Number(b.k === antes.borda) - Number(a.k === antes.borda));
  const T = titulos(ctx, ctx.eu).filter(t => t.on);
  /* fechar salva o que mudou, com um Desfazer só; ir às Bordas também salva antes */
  const salvar = () => {
    const n = nome.trim();
    if (!n) return setErro('Escreva como a casa te chama, com até 20 letras.'), false;
    if (n.length > 20) return setErro('Use até 20 letras: o apelido aparece no ranking e nas tarefas.'), false;
    aoFechar();
    const voltas: (() => void)[] = [];
    if (n !== antes.nome) {
      mudarApelido(n);
      voltas.push(() => mudarApelido(antes.nome));
    }
    if (emoji !== antes.emoji) voltas.push(trocarMembro({ avatar: emoji }));
    if (jogo && (borda !== antes.borda || titulo !== antes.titulo)) voltas.push(salvarTituloBorda(titulo ?? antes.titulo, borda ?? antes.borda));
    if (voltas.length) aviso('Perfil salvo', { desfazer: () => voltas.forEach(v => v()) });
    return true;
  };
  return (
    <Janela aberta={aberta} titulo="Editar perfil" aoFechar={salvar} aoSalvar={salvar}>
      {/* a prévia: como a casa te vê (no ranking, nas tarefas e na Casa) */}
      <View className="mb-6 items-center gap-1" accessibilityLiveRegion="polite">
        <View className="mb-2">
          <Avatar nome={nome || casa.display_name} tamanho={96} borda={jogo ? borda : null} foto={foto.atual} emoji={emoji} />
        </View>
        <Texto estilo="titulo" numberOfLines={1}>
          {nome.trim() || casa.display_name}
        </Texto>
        {jogo && titulo ? (
          <Texto estilo="detalhe" tom="suave" numberOfLines={1}>
            {titulo}
          </Texto>
        ) : null}
      </View>
      <Campo rotulo="Apelido" value={nome} onChangeText={t => (setNome(t), setErro(null))} maxLength={24} returnKeyType="done" erro={erro} />

      {/* a foto: escolher, tirar com a câmera ou voltar ao emoji ou à inicial (precisa de internet) */}
      <Grupo rotulo="Foto" nota={fotoErro ?? 'Quem mora com você vê a sua foto.'}>
        <Linha
          titulo={enviando ? 'Enviando a foto…' : foto.atual ? 'Trocar a foto' : 'Escolher uma foto'}
          icone={ImageIcon}
          aoTocar={enviando ? undefined : () => trocarFoto(false)}
        />
        <Linha titulo="Tirar uma foto" icone={Camera} aoTocar={enviando ? undefined : () => trocarFoto(true)} />
        {foto.atual ? <Linha titulo={emoji ? 'Usar o emoji' : 'Usar a inicial'} icone={CircleUser} aoTocar={enviando ? undefined : tirarFoto} /> : null}
      </Grupo>

      {/* sem foto: a inicial ou um emoji (John 🦊 e Jane 🌻 não viram dois "J") */}
      <Grupo rotulo="Sem foto, aparece" nota={foto.atual ? 'Com foto, o emoji fica guardado para quando você tirar a foto.' : undefined}>
        <View accessibilityRole="radiogroup" accessibilityLabel="Sem foto, aparece" className="flex-row flex-wrap px-2 py-2">
          {[null, ...EMOJIS_DO_PERFIL].map(e => {
            const on = e === emoji;
            return (
              <Pressable
                key={e ?? 'inicial'}
                accessibilityRole="radio"
                accessibilityState={{ selected: on }}
                accessibilityLabel={e ?? 'A sua inicial'}
                onPress={() => setEmoji(e)}
                className="w-1/6 items-center py-1 active:opacity-70">
                <View className={cn('h-12 w-12 items-center justify-center rounded-full border-2', on ? 'border-primary bg-secondary' : 'border-transparent')}>
                  {e ? (
                    <Texto className="text-[26px] leading-[34px]">{e}</Texto>
                  ) : (
                    <Texto estilo="botao" className={on ? 'text-secondary-foreground' : undefined}>
                      {(nome.trim()[0] ?? casa.display_name[0] ?? '?').toUpperCase()}
                    </Texto>
                  )}
                </View>
              </Pressable>
            );
          })}
        </View>
      </Grupo>

      {jogo ? (
        <>
          {/* a borda: as suas, numa fileira que rola; as que faltam e a surpresa ficam na página das Bordas */}
          <Grupo
            rotulo={`Borda · ${seus.length}`}
            acao={{ titulo: 'Ver todas', rotulo: 'Ver todas as bordas e a surpresa do dia', aoTocar: () => salvar() && router.push('/eu/perfil/bordas') }}>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerClassName="gap-1 px-2 py-2" accessibilityRole="radiogroup" accessibilityLabel="Borda">
              {seus.map(b => {
                const on = b.k === borda;
                return (
                  <Pressable
                    key={b.k}
                    accessibilityRole="radio"
                    accessibilityState={{ selected: on }}
                    accessibilityLabel={b.nome}
                    onPress={() => setBorda(b.k)}
                    className="w-[76px] items-center gap-1.5 py-1 active:opacity-70">
                    <Avatar nome={nome || casa.display_name} tamanho={48} borda={b.k} parado foto={foto.atual} emoji={emoji} />
                    <View className="flex-row items-center gap-0.5">
                      {on ? <Icone icone={Check} tamanho={12} cor="primary" /> : null}
                      <Texto estilo="detalhe" className={cn('text-micro', on ? 'font-semi text-primary' : '')} numberOfLines={1}>
                        {b.nome}
                      </Texto>
                    </View>
                  </Pressable>
                );
              })}
            </ScrollView>
          </Grupo>
          <Grupo nota="O título aparece embaixo do seu nome, no ranking e na Casa.">
            <Escolha
              titulo="Título"
              icone={Tag}
              opcoes={T.map(t => [t.nome, t.nome] as [string, string])}
              valor={titulo}
              aoEscolher={t => (setTitulo(t), abrir('titulo'))}
              aberta={escolha === 'titulo'}
              aoAbrir={() => abrir('titulo')}
            />
          </Grupo>
        </>
      ) : null}
    </Janela>
  );
}

/* os emojis do perfil: bichos, plantas e coisas do dia a dia, sem rosto de gente (não diz gênero nem cor de pele) */
export const EMOJIS_DO_PERFIL = ['🦊', '🐱', '🐶', '🐼', '🦁', '🐸', '🐙', '🦋', '🌻', '🌵', '🍀', '🍓', '⭐', '🔥', '🌈', '🎧', '⚽'];

/* Título e Bordas, cada um na sua página: tocar já usa, com Desfazer */
export function PaginaTitulo() {
  const { ctx, salvarTituloBorda } = usePerfil();
  const aviso = useAviso();
  if (!ctx) return null;
  const atual = tituloDe(ctx, ctx.eu);
  return (
    <Titulos
      ctx={ctx}
      atual={atual}
      aoEscolher={t => {
        if (t === atual) return;
        const volta = salvarTituloBorda(t, bordaDe(ctx, ctx.eu));
        aviso(`Título: ${t}`, { desfazer: volta });
      }}
    />
  );
}

export function PaginaBordas() {
  const router = useRouter();
  const { casa } = useSessao();
  const { ctx, salvarTituloBorda, abrirSurpresa } = usePerfil();
  const aviso = useAviso();
  const [abrindo, setAbrindo] = useState<Abrindo>(null);
  const premio = usePremio();
  if (!casa || !ctx) return null;
  const atual = bordaDe(ctx, ctx.eu);
  const usar = (k: number) => {
    setAbrindo(null);
    if (k === atual) return;
    const volta = salvarTituloBorda(tituloDe(ctx, ctx.eu), k);
    aviso(`Borda: ${nomeDaBorda(k)}`, { desfazer: volta });
  };
  const abrir = async () => {
    setAbrindo('abrindo');
    setAbrindo(await abrirSurpresa());
  };
  /* no Grátis, a barra da surpresa enche com vídeos (no Plus, com o uso) */
  const abrirDoVideo = async () => {
    setAbrindo('abrindo');
    setAbrindo(await premio.abrir());
  };
  const verVideo = async () => {
    setAbrindo('abrindo');
    const r = await premio.verVideo();
    setAbrindo('erro' in r ? r : null);
  };
  /* "Bordas e títulos" (Seu perfil) abre aqui: o título fica a um toque, no alto, com o que está em uso */
  return (
    <>
      <Grupo className="mb-6">
        <Linha titulo="Título" icone={Tag} valor={tituloDe(ctx, ctx.eu)} aoTocar={() => router.push('/eu/perfil/titulo')} />
      </Grupo>
      <Bordas
        ctx={ctx}
        nome={casa.display_name}
        atual={atual}
        abrindo={abrindo}
        aoAbrir={abrir}
        aoUsar={usar}
        aoFecharSurpresa={() => setAbrindo(null)}
        video={premio.modo === 'video' ? { feitos: premio.videos, abriuHoje: premio.abriuHoje, aoVer: verVideo, aoAbrir: abrirDoVideo } : null}
        plusVideo={premio.modo === 'plus' && premio.temVideo ? { feitos: premio.videos, aoVer: verVideo, aoAbrir: abrirDoVideo } : null}
      />
    </>
  );
}

const fotoDe = (c: CtxPerfil) => c.membros.find(m => m.user_id === c.eu)?.photo ?? null;
const emojiDe = (c: CtxPerfil) => c.membros.find(m => m.user_id === c.eu)?.avatar ?? null;

const proximasNota = (c: CtxPerfil) => {
  const p = proximasBordas(c, c.eu);
  return p.length ? `Próximas bordas: ${p.join('; ')}.` : undefined;
};

function Titulos({ ctx, atual, aoEscolher }: { ctx: CtxPerfil; atual: string; aoEscolher: (t: string) => void }) {
  const T = titulos(ctx, ctx.eu),
    seus = T.filter(t => t.on),
    faltam = T.filter(t => !t.on);
  return (
    <>
      <Grupo rotulo="Seus títulos" nota="O título aparece embaixo do seu nome, no ranking e na Casa.">
        {seus.map(t => (
          <Linha key={t.nome} titulo={t.nome} detalhe={t.como} direita={t.nome === atual ? <Icone icone={Check} /> : null} aoTocar={() => aoEscolher(t.nome)} />
        ))}
      </Grupo>
      {faltam.length ? (
        <Grupo rotulo={`Para liberar · ${faltam.length}`}>
          {faltam.map(t => (
            <Linha key={t.nome} icone={Lock} titulo={t.nome} detalhe={t.como} />
          ))}
        </Grupo>
      ) : null}
    </>
  );
}

function Bordas({
  ctx,
  nome,
  atual,
  abrindo,
  aoAbrir,
  aoUsar,
  aoFecharSurpresa,
  video,
  plusVideo,
}: {
  ctx: CtxPerfil;
  nome: string;
  atual: number;
  abrindo: Abrindo;
  aoAbrir: () => void;
  aoUsar: (k: number) => void;
  aoFecharSurpresa: () => void;
  video?: { feitos: number; abriuHoje: boolean; aoVer: () => void; aoAbrir: () => void } | null;
  /* no Plus, a barra enche com o uso e, se a pessoa quiser, também com vídeo (Gus, 01/11): cada vídeo vale um terço */
  plusVideo?: { feitos: number; aoVer: () => void; aoAbrir: () => void } | null;
}) {
  const C = catalogo(ctx, ctx.eu),
    seus = C.filter(b => b.on),
    prox = C.filter(b => !b.on && b.grupo !== 'presente'),
    naSurpresa = GIFT_BORDERS.length - (ctx.presente?.owned.length ?? 0);
  /* a barra: no Plus (e sem vídeo), os pontos do uso; no Grátis, os vídeos de hoje */
  const P0 = barraDaSurpresa(ctx);
  const doVideo = plusVideo ? Math.round((plusVideo.feitos * GIFT_GOAL) / VIDEOS_DA_SURPRESA) : 0;
  const P = doVideo ? { ...P0, pts: P0.pts + doVideo, pronta: !P0.abriuHoje && P0.pts + doVideo >= GIFT_GOAL } : P0;
  const S = video
    ? { pts: video.feitos, meta: VIDEOS_DA_SURPRESA, unidade: 'vídeos', abriuHoje: video.abriuHoje, pronta: !video.abriuHoje && video.feitos >= VIDEOS_DA_SURPRESA, frase: fraseDaSurpresaDoVideo(video.feitos, video.abriuHoje) }
    : {
        pts: P.pts,
        meta: GIFT_GOAL,
        unidade: 'pontos',
        abriuHoje: P.abriuHoje,
        pronta: P.pronta,
        frase: P.abriuHoje
          ? 'Você já abriu a de hoje. A próxima abre amanhã.'
          : P.pronta
            ? 'Pronta para abrir.'
            : `Hoje: ${P.hoje} de ${GIFT_DAY}. Cada parte do app que você usa no dia (tarefas, compras, contas, hábitos) vale ${GIFT_STEP}.`,
      };
  return (
    <>
      {/* a surpresa do dia: a barra, ou o que saiu */}
      {ctx.presente ? (
        <View className="mb-6 overflow-hidden rounded-[20px] bg-card p-4">
          <FioDoAlto quente />
          {abrindo && abrindo !== 'abrindo' && 'k' in abrindo ? (
            <View className="items-center gap-2" accessibilityLiveRegion="polite">
              <Texto estilo="rotulo" tom="suave">
                Saiu na surpresa
              </Texto>
              <View className="my-3">
                <Avatar nome={nome} tamanho={88} borda={abrindo.k} foto={fotoDe(ctx)} emoji={emojiDe(ctx)} />
              </View>
              <Texto estilo="titulo">{nomeDaBorda(abrindo.k)}</Texto>
              <Texto estilo="detalhe" tom="suave">
                {abrindo.rar || giftOf(abrindo.k)?.[2] || ''}
              </Texto>
              <View className="mt-3 w-full gap-2">
                <Botao titulo="Usar agora" onPress={() => aoUsar(abrindo.k)} />
                <Botao titulo="Agora não" tipo="contorno" onPress={aoFecharSurpresa} />
              </View>
            </View>
          ) : (
            <>
              <View className="mb-2 flex-row items-center gap-2">
                <Icone icone={Gift} tamanho={18} cor="destaque" />
                <Texto className="flex-1 font-semi">Surpresa do dia</Texto>
                <Texto estilo="detalhe" tom="suave">{`${Math.min(S.pts, S.meta)} de ${S.meta}`}</Texto>
              </View>
              <Barra pct={S.pts / S.meta} rotulo={`${S.pts} de ${S.meta} ${S.unidade} da surpresa`} />
              <Texto estilo="detalhe" tom="suave" className="mt-2">
                {S.frase}
              </Texto>
              {abrindo && abrindo !== 'abrindo' && 'erro' in abrindo ? (
                <Texto estilo="detalhe" tom="atrasado" className="mt-2">
                  {abrindo.erro}
                </Texto>
              ) : null}
              {S.pronta ? (
                <Botao titulo={abrindo === 'abrindo' ? 'Abrindo…' : 'Abrir a surpresa'} enviando={abrindo === 'abrindo'} className="mt-3" onPress={video ? video.aoAbrir : plusVideo ? plusVideo.aoAbrir : aoAbrir} />
              ) : (video || plusVideo) && !S.abriuHoje ? (
                <>
                  <Botao titulo="Ver um vídeo" tipo="contorno" icone={Play} enviando={abrindo === 'abrindo'} className="mt-3" onPress={(video ?? plusVideo)!.aoVer} />
                  {plusVideo ? (
                    <Texto estilo="detalhe" tom="suave" className="mt-2 text-center">
                      Se quiser, cada vídeo enche um terço da barra.
                    </Texto>
                  ) : null}
                </>
              ) : null}
            </>
          )}
        </View>
      ) : null}

      <Divisoria titulo={`Suas bordas · ${seus.length}`} />
      <View className="mb-6 flex-row flex-wrap" accessibilityRole="radiogroup" accessibilityLabel="Suas bordas">
        {seus.map(b => (
          <Pressable
            key={b.k}
            accessibilityRole="radio"
            accessibilityState={{ selected: b.k === atual }}
            accessibilityLabel={`${b.nome}${b.rar ? `, ${b.rar}` : ''}`}
            onPress={() => aoUsar(b.k)}
            className="w-1/4 items-center gap-1.5 py-3 active:opacity-70">
            <Avatar nome={nome} tamanho={44} borda={b.k} foto={fotoDe(ctx)} emoji={emojiDe(ctx)} />
            <View className="flex-row items-center gap-0.5">
              {b.k === atual ? <Icone icone={Check} tamanho={12} cor="primary" /> : null}
              <Texto estilo="detalhe" className={cn('text-micro', b.k === atual ? 'font-semi text-primary' : '')} numberOfLines={1}>
                {b.nome}
              </Texto>
            </View>
          </Pressable>
        ))}
      </View>

      {prox.length ? (
        <>
          <Divisoria titulo={`Para liberar · ${prox.length}`} />
          <View className="mb-6 flex-row flex-wrap">
            {prox.map(b => (
              <View key={b.k} accessible accessibilityLabel={`Borda para liberar: ${b.como}`} className="w-1/4 items-center gap-1.5 px-1 py-3">
                <View className="h-[48px] w-[48px] items-center justify-center rounded-full border border-dashed border-input">
                  <Texto estilo="botao" tom="suave">
                    ?
                  </Texto>
                </View>
                <Texto estilo="detalhe" tom="suave" className="text-center text-micro" numberOfLines={2}>
                  {b.como}
                </Texto>
              </View>
            ))}
          </View>
        </>
      ) : null}
      {naSurpresa > 0 ? (
        <Grupo nota={`Chances: ${GIFT_RARITY.map(([r, p]) => `${r} ${p}%`).join(', ')}. As que você já tem não se repetem.`}>
          <Linha icone={Gift} titulo={`Mais ${naSurpresa} bordas na surpresa do dia`} />
        </Grupo>
      ) : null}
    </>
  );
}
