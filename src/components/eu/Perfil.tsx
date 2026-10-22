/* Você no Eu (o perfil do PWA): o cartão com o avatar, o nível e o título; tocar abre "Editar perfil", com o apelido, o título e a
   borda. As bordas moram numa página só: a surpresa do dia (a barra, abrir), as suas (tocar usa), as próximas com "?" e só como
   liberar, e quantas ainda vêm na surpresa. Tudo salva ao fechar, com Desfazer. Sem "Pontos e ranking", nada disto aparece. */
import { useState } from 'react';
import { Pressable, View } from 'react-native';
import { Camera, Check, CircleUser, Gift, Image as ImageIcon, Lock, Sparkles, Tag, ChevronRight } from 'lucide-react-native';

import { Avatar } from '@/components/Avatar';
import { Barra, Botao, Campo, FioDoAlto, Grupo, Icone, Janela, Linha, Texto, useAviso } from '@/components/ui';
import { useSessao } from '@/dados/sessao';
import { useTrocarFoto } from '@/dados/foto';
import { usePerfil } from '@/dados/perfil';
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
      accessibilityLabel={`${casa.display_name}${jogo ? `, nível ${L.n}, ${tituloDe(ctx, ctx.eu)}` : ''}. Editar perfil`}
      onPress={aoAbrir}
      /* num grupo, como o cartão do Apple ID nos Ajustes do iPhone: o avatar dentro da margem e o › de que abre */
      className="mb-6 flex-row items-center gap-4 rounded-lg border border-border bg-card p-4 active:bg-accent">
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

type Pagina = 'editar' | 'bordas' | 'titulos';
type Abrindo = null | 'abrindo' | { k: number; rar: string } | { erro: string };

export function JanelaPerfil({ aberta, inicial = 'editar', aoFechar }: { aberta: boolean; inicial?: Pagina; aoFechar: () => void }) {
  const { casa, mudarApelido } = useSessao();
  const { ctx, jogo, salvarTituloBorda, abrirSurpresa } = usePerfil();
  const aviso = useAviso();
  const [pag, setPag] = useState<Pagina>(inicial);
  const [nome, setNome] = useState(casa?.display_name ?? '');
  const [erro, setErro] = useState<string | null>(null);
  const [titulo, setTitulo] = useState(ctx ? tituloDe(ctx, ctx.eu) : '');
  const [borda, setBorda] = useState(ctx ? bordaDe(ctx, ctx.eu) : 1);
  const [abrindo, setAbrindo] = useState<Abrindo>(null);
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
    else aviso('Agora aparece a sua inicial');
  };

  const antes = { nome: casa.display_name, titulo: tituloDe(ctx, ctx.eu), borda: bordaDe(ctx, ctx.eu) };
  /* fechar salva o que mudou (apelido, título e borda juntos, um Desfazer só) */
  const fechar = () => {
    const n = nome.trim();
    if (!n) return (setPag('editar'), setErro('Escreva como a casa te chama, com até 20 letras.'));
    if (n.length > 20) return (setPag('editar'), setErro('Use até 20 letras: o apelido aparece no ranking e nas tarefas.'));
    const mudouNome = n !== antes.nome,
      mudouJogo = jogo && (titulo !== antes.titulo || borda !== antes.borda);
    aoFechar();
    if (!mudouNome && !mudouJogo) return;
    if (mudouNome) mudarApelido(n);
    const volta = mudouJogo ? salvarTituloBorda(titulo, borda) : null;
    aviso('Perfil salvo', {
      desfazer: () => {
        if (mudouNome) mudarApelido(antes.nome);
        volta?.();
      },
    });
  };
  const abrir = async () => {
    setAbrindo('abrindo');
    const r = await abrirSurpresa();
    setAbrindo(r);
  };

  const titulosDaPagina: Record<Pagina, string> = { editar: 'Editar perfil', bordas: 'Bordas', titulos: 'Título' };
  return (
    <Janela
      aberta={aberta}
      titulo={titulosDaPagina[pag]}
      aoVoltar={pag !== 'editar' ? () => setPag('editar') : undefined}
      aoFechar={fechar}
      aoSalvar={pag === 'editar' ? fechar : undefined}>
      {pag === 'editar' ? (
        <>
          <View className="mb-6 items-center gap-2">
            <Avatar nome={nome || casa.display_name} tamanho={88} borda={jogo ? borda : null} foto={foto.atual} emoji={emojiDe(ctx)} />
            {jogo ? (
              <Texto estilo="detalhe" tom="suave">
                {`Nível ${nivel(ctx, ctx.eu).n} · ${titulo}`}
              </Texto>
            ) : null}
          </View>
          {/* a foto: escolher, tirar com a câmera ou voltar à inicial (precisa de internet) */}
          <Grupo nota={fotoErro ?? `Quem mora com você vê a sua foto. Sem foto, aparece ${emojiDe(ctx) ? 'o seu emoji' : 'a sua inicial'}.`}>
            <Linha
              titulo={enviando ? 'Enviando a foto…' : foto.atual ? 'Trocar a foto' : 'Escolher uma foto'}
              icone={ImageIcon}
              aoTocar={enviando ? undefined : () => trocarFoto(false)}
            />
            <Linha titulo="Tirar uma foto" icone={Camera} aoTocar={enviando ? undefined : () => trocarFoto(true)} />
            {foto.atual ? <Linha titulo={emojiDe(ctx) ? 'Usar o emoji' : 'Usar a inicial'} icone={CircleUser} aoTocar={enviando ? undefined : tirarFoto} /> : null}
          </Grupo>
          <Campo rotulo="Apelido" value={nome} onChangeText={t => (setNome(t), setErro(null))} maxLength={24} returnKeyType="done" erro={erro} />
          {jogo ? (
            <Grupo className="mt-6" nota={proximasNota(ctx)}>
              <Linha titulo="Título" icone={Tag} valor={titulo} aoTocar={() => setPag('titulos')} />
              <Linha titulo="Borda" icone={Sparkles} valor={nomeDaBorda(borda)} aoTocar={() => setPag('bordas')} />
            </Grupo>
          ) : null}
        </>
      ) : pag === 'titulos' ? (
        <Titulos ctx={ctx} atual={titulo} aoEscolher={t => (setTitulo(t), setPag('editar'))} />
      ) : (
        <Bordas
          ctx={ctx}
          nome={nome || casa.display_name}
          atual={borda}
          abrindo={abrindo}
          aoAbrir={abrir}
          aoUsar={k => (setBorda(k), setAbrindo(null))}
          aoFecharSurpresa={() => setAbrindo(null)}
        />
      )}
    </Janela>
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
}: {
  ctx: CtxPerfil;
  nome: string;
  atual: number;
  abrindo: Abrindo;
  aoAbrir: () => void;
  aoUsar: (k: number) => void;
  aoFecharSurpresa: () => void;
}) {
  const C = catalogo(ctx, ctx.eu),
    seus = C.filter(b => b.on),
    prox = C.filter(b => !b.on && b.grupo !== 'presente'),
    naSurpresa = GIFT_BORDERS.length - (ctx.presente?.owned.length ?? 0);
  const S = barraDaSurpresa(ctx);
  return (
    <>
      {/* a surpresa do dia: a barra, ou o que saiu */}
      {ctx.presente ? (
        <View className="mb-6 overflow-hidden rounded-lg border border-border bg-card p-4">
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
                <Icone icone={Gift} tamanho={18} />
                <Texto className="flex-1 font-semi">Surpresa do dia</Texto>
                <Texto estilo="detalhe" tom="suave">{`${Math.min(S.pts, GIFT_GOAL)} de ${GIFT_GOAL}`}</Texto>
              </View>
              <Barra pct={S.pts / GIFT_GOAL} rotulo={`${S.pts} de ${GIFT_GOAL} pontos da surpresa`} />
              <Texto estilo="detalhe" tom="suave" className="mt-2">
                {S.abriuHoje
                  ? 'Você já abriu a de hoje. A próxima abre amanhã.'
                  : S.pronta
                    ? 'Pronta para abrir.'
                    : `Hoje: ${S.hoje} de ${GIFT_DAY}. Cada parte do app que você usa no dia (tarefas, compras, contas, hábitos) vale ${GIFT_STEP}.`}
              </Texto>
              {abrindo && abrindo !== 'abrindo' && 'erro' in abrindo ? (
                <Texto estilo="detalhe" tom="atrasado" className="mt-2">
                  {abrindo.erro}
                </Texto>
              ) : null}
              {S.pronta ? <Botao titulo={abrindo === 'abrindo' ? 'Abrindo…' : 'Abrir a surpresa'} enviando={abrindo === 'abrindo'} className="mt-3" onPress={aoAbrir} /> : null}
            </>
          )}
        </View>
      ) : null}

      <Texto estilo="rotulo" tom="suave" className="mb-2 ml-2">
        {`Suas bordas · ${seus.length}`}
      </Texto>
      <View className="mb-6 flex-row flex-wrap" accessibilityRole="radiogroup" accessibilityLabel="Suas bordas">
        {seus.map(b => (
          <Pressable
            key={b.k}
            accessibilityRole="radio"
            accessibilityState={{ selected: b.k === atual }}
            accessibilityLabel={`${b.nome}${b.rar ? `, ${b.rar}` : ''}`}
            onPress={() => aoUsar(b.k)}
            className="w-1/4 items-center gap-1.5 py-3 active:opacity-70">
            <Avatar nome={nome} tamanho={44} borda={b.k} parado foto={fotoDe(ctx)} emoji={emojiDe(ctx)} />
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
          <Texto estilo="rotulo" tom="suave" className="mb-2 ml-2">
            {`Para liberar · ${prox.length}`}
          </Texto>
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
