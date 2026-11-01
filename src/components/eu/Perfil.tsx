/* Você no Eu (o perfil do PWA): o cartão com o avatar, o nível e o título; tocar abre a página do perfil, com o Editar (foto e
   apelido) no alto, o que você já fez na casa, o Título e as Bordas. As bordas moram numa página só: a surpresa do dia (a barra,
   abrir), as suas (tocar usa, com Desfazer), as próximas com "?" e só como liberar, e quantas ainda vêm na surpresa. Sem
   "Pontos e ranking", só a foto e o apelido. */
import { useState } from "react";
import { Platform, Pressable, View } from "react-native";
import { useRouter } from "expo-router";
import {
  Camera,
  Check,
  CircleCheck,
  Play,
  CircleUser,
  Flame,
  Gift,
  Image as ImageIcon,
  Lock,
  Sparkles,
  Star,
  Tag,
  Trophy,
  ChevronRight,
} from "lucide-react-native";

import { Avatar } from "@/components/Avatar";
import {
  Barra,
  Botao,
  Campo,
  FioDoAlto,
  Grupo,
  Icone,
  Janela,
  Linha,
  Texto,
  useAviso,
} from "@/components/ui";
import { useSessao } from "@/dados/sessao";
import { useTrocarFoto } from "@/dados/foto";
import { usePerfil } from "@/dados/perfil";
import { usePremio } from "@/dados/premios";
import {
  fraseDaSurpresaDoVideo,
  VIDEOS_DA_SURPRESA,
} from "@/dados/regras/premios";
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
} from "@/dados/regras/perfil";
import { cn } from "@/lib/cn";

/* o cartão do alto da parte "você" */
export function CartaoPerfil({ aoAbrir }: { aoAbrir: () => void }) {
  const { casa } = useSessao();
  const { ctx, jogo } = usePerfil();
  if (!casa || !ctx) return null;
  const L = nivel(ctx, ctx.eu),
    tot = Number(
      ctx.stats?.members?.find((m) => m.user_id === ctx.eu)?.total_points ?? 0,
    );
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${casa.display_name}${jogo ? `, nível ${L.n}, ${tituloDe(ctx, ctx.eu)}` : ""}. Abrir o perfil`}
      onPress={aoAbrir}
      /* num grupo, como o cartão do Apple ID nos Ajustes do iPhone: o avatar dentro da margem e o › de que abre */
      className="mb-6 flex-row items-center gap-4 rounded-[20px] bg-card p-4 active:bg-accent"
    >
      <Avatar
        nome={casa.display_name}
        tamanho={60}
        borda={jogo ? bordaDe(ctx, ctx.eu) : null}
        foto={fotoDe(ctx)}
        emoji={emojiDe(ctx)}
      />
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
                <Barra
                  pct={L.pct / 100}
                  rotulo={`${L.pct}% do nível ${L.n + 1}`}
                />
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

type Abrindo = null | "abrindo" | { k: number; rar: string } | { erro: string };

/* a página do perfil (app/(abas)/eu/perfil): você no alto, o que já fez na casa e, com pontos, o título e as bordas, cada um na
   sua página. Mudar a foto e o apelido é a janela do Editar, no alto. */
export function PaginaPerfil() {
  const router = useRouter();
  const { casa } = useSessao();
  const { ctx, jogo } = usePerfil();
  if (!casa || !ctx) return null;
  const L = nivel(ctx, ctx.eu),
    st = ctx.stats?.members?.find((m) => m.user_id === ctx.eu),
    tot = Number(st?.total_points ?? 0),
    seq = Number(st?.streak?.n ?? 0),
    melhor = Number(st?.best_streak ?? 0);
  const dias = (n: number) => (n === 1 ? "1 dia" : `${n} dias`);
  return (
    <>
      <View className="mb-6 items-center gap-2">
        <Avatar
          nome={casa.display_name}
          tamanho={96}
          borda={jogo ? bordaDe(ctx, ctx.eu) : null}
          foto={fotoDe(ctx)}
          emoji={emojiDe(ctx)}
        />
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
            <Linha
              titulo="Melhor sequência"
              icone={Trophy}
              valor={dias(Math.max(seq, melhor))}
            />
            <Linha titulo="Pontos no total" icone={Star} valor={String(tot)} />
            <Linha
              titulo="Tarefas feitas"
              icone={CircleCheck}
              valor={String(st?.tasks_done ?? 0)}
            />
          </Grupo>
          <Grupo nota={proximasNota(ctx)}>
            <Linha
              titulo="Título"
              icone={Tag}
              valor={tituloDe(ctx, ctx.eu)}
              aoTocar={() => router.push("/eu/perfil/titulo")}
            />
            <Linha
              titulo="Bordas"
              icone={Sparkles}
              valor={nomeDaBorda(bordaDe(ctx, ctx.eu))}
              aoTocar={() => router.push("/eu/perfil/bordas")}
            />
          </Grupo>
        </>
      ) : null}
    </>
  );
}

/* Editar perfil: a foto e o apelido, numa janela (mudar uma coisa e sair); salva ao fechar, com Desfazer */
export function JanelaEditarPerfil({
  aberta,
  aoFechar,
}: {
  aberta: boolean;
  aoFechar: () => void;
}) {
  const { casa, mudarApelido } = useSessao();
  const { ctx } = usePerfil();
  const aviso = useAviso();
  const [nome, setNome] = useState(casa?.display_name ?? "");
  const [erro, setErro] = useState<string | null>(null);
  const foto = useTrocarFoto();
  const [enviando, setEnviando] = useState(false);
  const [fotoErro, setFotoErro] = useState<string | null>(null);
  if (!casa || !ctx) return null;
  const trocarFoto = async (camera: boolean) => {
    setFotoErro(null);
    setEnviando(true);
    const r = await foto
      .escolher(camera)
      .catch(() => ({ erro: "Não deu para usar essa foto. Tente outra." }));
    setEnviando(false);
    if (r && "erro" in r) setFotoErro(r.erro);
    else if (r) aviso("Foto salva");
  };
  const tirarFoto = async () => {
    setFotoErro(null);
    const r = await foto.tirar();
    if ("erro" in r) setFotoErro(r.erro);
    else aviso("Agora aparece a sua inicial");
  };
  const antes = casa.display_name;
  const fechar = () => {
    const n = nome.trim();
    if (!n) return setErro("Escreva como a casa te chama, com até 20 letras.");
    if (n.length > 20)
      return setErro(
        "Use até 20 letras: o apelido aparece no ranking e nas tarefas.",
      );
    aoFechar();
    if (n === antes) return;
    mudarApelido(n);
    aviso("Perfil salvo", { desfazer: () => mudarApelido(antes) });
  };
  return (
    <Janela
      aberta={aberta}
      titulo="Editar perfil"
      aoFechar={fechar}
      aoSalvar={fechar}
    >
      <View className="mb-6 items-center">
        <Avatar
          nome={nome || casa.display_name}
          tamanho={88}
          foto={foto.atual}
          emoji={emojiDe(ctx)}
        />
      </View>
      {/* a foto: escolher, tirar com a câmera ou voltar à inicial (precisa de internet) */}
      <Grupo
        nota={
          fotoErro ??
          `Quem mora com você vê a sua foto. Sem foto, aparece ${emojiDe(ctx) ? "o seu emoji" : "a sua inicial"}.`
        }
      >
        <Linha
          titulo={
            enviando
              ? "Enviando a foto…"
              : foto.atual
                ? "Trocar a foto"
                : "Escolher uma foto"
          }
          icone={ImageIcon}
          aoTocar={enviando ? undefined : () => trocarFoto(false)}
        />
        <Linha
          titulo="Tirar uma foto"
          icone={Camera}
          aoTocar={enviando ? undefined : () => trocarFoto(true)}
        />
        {foto.atual ? (
          <Linha
            titulo={emojiDe(ctx) ? "Usar o emoji" : "Usar a inicial"}
            icone={CircleUser}
            aoTocar={enviando ? undefined : tirarFoto}
          />
        ) : null}
      </Grupo>
      <Campo
        rotulo="Apelido"
        value={nome}
        onChangeText={(t) => (setNome(t), setErro(null))}
        maxLength={24}
        returnKeyType="done"
        erro={erro}
      />
    </Janela>
  );
}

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
      aoEscolher={(t) => {
        if (t === atual) return;
        const volta = salvarTituloBorda(t, bordaDe(ctx, ctx.eu));
        aviso(`Título: ${t}`, { desfazer: volta });
      }}
    />
  );
}

export function PaginaBordas() {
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
    setAbrindo("abrindo");
    setAbrindo(await abrirSurpresa());
  };
  /* no Grátis, a barra da surpresa enche com vídeos (no Plus, com o uso) */
  const abrirDoVideo = async () => {
    setAbrindo("abrindo");
    setAbrindo(await premio.abrir());
  };
  const verVideo = async () => {
    const r = await premio.verVideo();
    if ("erro" in r) setAbrindo(r);
  };
  return (
    <Bordas
      ctx={ctx}
      nome={casa.display_name}
      atual={atual}
      abrindo={abrindo}
      aoAbrir={abrir}
      aoUsar={usar}
      aoFecharSurpresa={() => setAbrindo(null)}
      video={
        premio.modo === "video"
          ? {
              feitos: premio.videos,
              abriuHoje: premio.abriuHoje,
              aoVer: verVideo,
              aoAbrir: abrirDoVideo,
            }
          : null
      }
      plusVideo={
        premio.modo === "plus" && Platform.OS !== "web"
          ? { feitos: premio.videos, aoVer: verVideo, aoAbrir: abrirDoVideo }
          : null
      }
    />
  );
}

const fotoDe = (c: CtxPerfil) =>
  c.membros.find((m) => m.user_id === c.eu)?.photo ?? null;
const emojiDe = (c: CtxPerfil) =>
  c.membros.find((m) => m.user_id === c.eu)?.avatar ?? null;

const proximasNota = (c: CtxPerfil) => {
  const p = proximasBordas(c, c.eu);
  return p.length ? `Próximas bordas: ${p.join("; ")}.` : undefined;
};

function Titulos({
  ctx,
  atual,
  aoEscolher,
}: {
  ctx: CtxPerfil;
  atual: string;
  aoEscolher: (t: string) => void;
}) {
  const T = titulos(ctx, ctx.eu),
    seus = T.filter((t) => t.on),
    faltam = T.filter((t) => !t.on);
  return (
    <>
      <Grupo
        rotulo="Seus títulos"
        nota="O título aparece embaixo do seu nome, no ranking e na Casa."
      >
        {seus.map((t) => (
          <Linha
            key={t.nome}
            titulo={t.nome}
            detalhe={t.como}
            direita={t.nome === atual ? <Icone icone={Check} /> : null}
            aoTocar={() => aoEscolher(t.nome)}
          />
        ))}
      </Grupo>
      {faltam.length ? (
        <Grupo rotulo={`Para liberar · ${faltam.length}`}>
          {faltam.map((t) => (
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
  video?: {
    feitos: number;
    abriuHoje: boolean;
    aoVer: () => void;
    aoAbrir: () => void;
  } | null;
  /* no Plus, a barra enche com o uso e, se a pessoa quiser, também com vídeo (Gus, 01/11): cada vídeo vale um terço */
  plusVideo?: { feitos: number; aoVer: () => void; aoAbrir: () => void } | null;
}) {
  const C = catalogo(ctx, ctx.eu),
    seus = C.filter((b) => b.on),
    prox = C.filter((b) => !b.on && b.grupo !== "presente"),
    naSurpresa = GIFT_BORDERS.length - (ctx.presente?.owned.length ?? 0);
  /* a barra: no Plus (e sem vídeo), os pontos do uso; no Grátis, os vídeos de hoje */
  const P0 = barraDaSurpresa(ctx);
  const doVideo = plusVideo
    ? Math.round((plusVideo.feitos * GIFT_GOAL) / VIDEOS_DA_SURPRESA)
    : 0;
  const P = doVideo
    ? {
        ...P0,
        pts: P0.pts + doVideo,
        pronta: !P0.abriuHoje && P0.pts + doVideo >= GIFT_GOAL,
      }
    : P0;
  const S = video
    ? {
        pts: video.feitos,
        meta: VIDEOS_DA_SURPRESA,
        unidade: "vídeos",
        abriuHoje: video.abriuHoje,
        pronta: !video.abriuHoje && video.feitos >= VIDEOS_DA_SURPRESA,
        frase: fraseDaSurpresaDoVideo(video.feitos, video.abriuHoje),
      }
    : {
        pts: P.pts,
        meta: GIFT_GOAL,
        unidade: "pontos",
        abriuHoje: P.abriuHoje,
        pronta: P.pronta,
        frase: P.abriuHoje
          ? "Você já abriu a de hoje. A próxima abre amanhã."
          : P.pronta
            ? "Pronta para abrir."
            : `Hoje: ${P.hoje} de ${GIFT_DAY}. Cada parte do app que você usa no dia (tarefas, compras, contas, hábitos) vale ${GIFT_STEP}.`,
      };
  return (
    <>
      {/* a surpresa do dia: a barra, ou o que saiu */}
      {ctx.presente ? (
        <View className="mb-6 overflow-hidden rounded-[20px] bg-card p-4">
          <FioDoAlto quente />
          {abrindo && abrindo !== "abrindo" && "k" in abrindo ? (
            <View
              className="items-center gap-2"
              accessibilityLiveRegion="polite"
            >
              <Texto estilo="rotulo" tom="suave">
                Saiu na surpresa
              </Texto>
              <View className="my-3">
                <Avatar
                  nome={nome}
                  tamanho={88}
                  borda={abrindo.k}
                  foto={fotoDe(ctx)}
                  emoji={emojiDe(ctx)}
                />
              </View>
              <Texto estilo="titulo">{nomeDaBorda(abrindo.k)}</Texto>
              <Texto estilo="detalhe" tom="suave">
                {abrindo.rar || giftOf(abrindo.k)?.[2] || ""}
              </Texto>
              <View className="mt-3 w-full gap-2">
                <Botao titulo="Usar agora" onPress={() => aoUsar(abrindo.k)} />
                <Botao
                  titulo="Agora não"
                  tipo="contorno"
                  onPress={aoFecharSurpresa}
                />
              </View>
            </View>
          ) : (
            <>
              <View className="mb-2 flex-row items-center gap-2">
                <Icone icone={Gift} tamanho={18} />
                <Texto className="flex-1 font-semi">Surpresa do dia</Texto>
                <Texto
                  estilo="detalhe"
                  tom="suave"
                >{`${Math.min(S.pts, S.meta)} de ${S.meta}`}</Texto>
              </View>
              <Barra
                pct={S.pts / S.meta}
                rotulo={`${S.pts} de ${S.meta} ${S.unidade} da surpresa`}
              />
              <Texto estilo="detalhe" tom="suave" className="mt-2">
                {S.frase}
              </Texto>
              {abrindo && abrindo !== "abrindo" && "erro" in abrindo ? (
                <Texto estilo="detalhe" tom="atrasado" className="mt-2">
                  {abrindo.erro}
                </Texto>
              ) : null}
              {S.pronta ? (
                <Botao
                  titulo={
                    abrindo === "abrindo" ? "Abrindo…" : "Abrir a surpresa"
                  }
                  enviando={abrindo === "abrindo"}
                  className="mt-3"
                  onPress={
                    video
                      ? video.aoAbrir
                      : doVideo && plusVideo
                        ? plusVideo.aoAbrir
                        : aoAbrir
                  }
                />
              ) : (video || plusVideo) && !S.abriuHoje ? (
                <>
                  <Botao
                    titulo="Ver um vídeo"
                    tipo="contorno"
                    icone={Play}
                    className="mt-3"
                    onPress={(video ?? plusVideo)!.aoVer}
                  />
                  {plusVideo ? (
                    <Texto
                      estilo="detalhe"
                      tom="suave"
                      className="mt-2 text-center"
                    >
                      Se quiser, cada vídeo enche um terço da barra.
                    </Texto>
                  ) : null}
                </>
              ) : null}
            </>
          )}
        </View>
      ) : null}

      <Texto estilo="rotulo" tom="suave" className="mb-2 ml-2">
        {`Suas bordas · ${seus.length}`}
      </Texto>
      <View
        className="mb-6 flex-row flex-wrap"
        accessibilityRole="radiogroup"
        accessibilityLabel="Suas bordas"
      >
        {seus.map((b) => (
          <Pressable
            key={b.k}
            accessibilityRole="radio"
            accessibilityState={{ selected: b.k === atual }}
            accessibilityLabel={`${b.nome}${b.rar ? `, ${b.rar}` : ""}`}
            onPress={() => aoUsar(b.k)}
            className="w-1/4 items-center gap-1.5 py-3 active:opacity-70"
          >
            <Avatar
              nome={nome}
              tamanho={44}
              borda={b.k}
              parado
              foto={fotoDe(ctx)}
              emoji={emojiDe(ctx)}
            />
            <View className="flex-row items-center gap-0.5">
              {b.k === atual ? (
                <Icone icone={Check} tamanho={12} cor="primary" />
              ) : null}
              <Texto
                estilo="detalhe"
                className={cn(
                  "text-micro",
                  b.k === atual ? "font-semi text-primary" : "",
                )}
                numberOfLines={1}
              >
                {b.nome}
              </Texto>
            </View>
          </Pressable>
        ))}
      </View>

      {prox.length ? (
        <>
          <Texto estilo="rotulo" tom="suave" className="mb-2 ml-2">
            {`Para liberar · ${prox.length}`}
          </Texto>
          <View className="mb-6 flex-row flex-wrap">
            {prox.map((b) => (
              <View
                key={b.k}
                accessible
                accessibilityLabel={`Borda para liberar: ${b.como}`}
                className="w-1/4 items-center gap-1.5 px-1 py-3"
              >
                <View className="h-[48px] w-[48px] items-center justify-center rounded-full border border-dashed border-input">
                  <Texto estilo="botao" tom="suave">
                    ?
                  </Texto>
                </View>
                <Texto
                  estilo="detalhe"
                  tom="suave"
                  className="text-center text-micro"
                  numberOfLines={2}
                >
                  {b.como}
                </Texto>
              </View>
            ))}
          </View>
        </>
      ) : null}
      {naSurpresa > 0 ? (
        <Grupo
          nota={`Chances: ${GIFT_RARITY.map(([r, p]) => `${r} ${p}%`).join(", ")}. As que você já tem não se repetem.`}
        >
          <Linha
            icone={Gift}
            titulo={`Mais ${naSurpresa} bordas na surpresa do dia`}
          />
        </Grupo>
      ) : null}
    </>
  );
}
