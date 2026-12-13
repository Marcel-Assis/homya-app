/* Você no Eu (o perfil do PWA): o cartão com o avatar, o nível e o título; tocar abre a página do perfil, com o Editar (foto e
   apelido) no alto, o que você já fez na casa, o Título e as Bordas. Na Homya Seda (lote 3, Gus 04/12/2026) a borda é o anel de
   luz e o tom acompanha o nível (bordas/Borda.tsx): não se escolhe mais, e a surpresa do dia com vídeo saiu. A página das Bordas
   mostra o seu anel e os quatro tons com o nível de cada um. Sem "Pontos e ranking", só a foto e o apelido. */
import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { Camera, Check, CircleCheck, CircleUser, Flame, Image as ImageIcon, Lock, Sparkles, Star, Tag, Trophy, ChevronRight } from 'lucide-react-native';

import { Avatar } from '@/components/Avatar';
import { FAIXAS_DO_ANEL, NOME_DO_TOM, nomeDoAnel } from '@/components/bordas/Borda';
import { anelDe, CORES_LIVRES, escolhaValida, TONS_DO_NIVEL } from '@/components/bordas/anel';
import { useSeda } from '@/tema/TemaProvider';
import { FONTE } from '@/tema/tokens';
import { tam } from '@/tema/escala';
import { Barra, Campo, Escolha, Grupo, Icone, Janela, Linha, Texto, useAberta, useAviso } from '@/components/ui';
import { useSessao } from '@/dados/sessao';
import { useTrocarFoto } from '@/dados/foto';
import { usePerfil } from '@/dados/perfil';
import { placarNaTela } from '@/dados/regras/pontos';
import {
  LEVELS,
  statDe,
  bordaDe,
  escolhaDoAnelDe,
  nivel,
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
      <Avatar nome={casa.display_name} tamanho={60} borda={jogo ? bordaDe(ctx, ctx.eu) : null} escolha={jogo ? escolhaDoAnelDe(ctx, ctx.eu) : null} foto={fotoDe(ctx)} emoji={emojiDe(ctx)} />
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

/* a página do perfil (app/(abas)/eu/perfil): você no alto, o que já fez na casa e, com pontos, o título e as bordas, cada um na
   sua página. Mudar a foto e o apelido é a janela do Editar, no alto. */
export function PaginaPerfil({ aoEditar }: { aoEditar?: () => void } = {}) {
  const router = useRouter();
  const { casa } = useSessao();
  const { ctx, jogo } = usePerfil();
  const { modo } = useSeda();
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
          <Avatar nome={casa.display_name} tamanho={96} borda={jogo ? bordaDe(ctx, ctx.eu) : null} escolha={jogo ? escolhaDoAnelDe(ctx, ctx.eu) : null} foto={fotoDe(ctx)} emoji={emojiDe(ctx)} />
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
            {/* sequência e pontos fora de vista com o placar (DEC-M-035); o nível segue, pelo anel */}
            {placarNaTela(jogo) ? (
              <>
                <Linha titulo="Sequência" icone={Flame} valor={dias(seq)} />
                <Linha titulo="Melhor sequência" icone={Trophy} valor={dias(Math.max(seq, melhor))} />
                <Linha titulo="Pontos no total" icone={Star} valor={String(tot)} />
              </>
            ) : null}
            <Linha titulo="Tarefas feitas" icone={CircleCheck} valor={String(st?.tasks_done ?? 0)} />
          </Grupo>
          <Grupo nota={proximasNota(ctx)}>
            <Linha titulo="Título" icone={Tag} valor={tituloDe(ctx, ctx.eu)} aoTocar={() => router.push('/eu/perfil/titulo')} />
            <Linha titulo="Bordas" icone={Sparkles} valor={nomeDoAnelEscolhido(ctx, modo)} aoTocar={() => router.push('/eu/perfil/bordas')} />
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
  const { casa, mudarApelido } = useSessao();
  const { ctx, jogo, salvarTituloBorda, trocarMembro } = usePerfil();
  const aviso = useAviso();
  const { aberta: escolha, abrir } = useAberta();
  const [nome, setNome] = useState(casa?.display_name ?? '');
  const [emoji, setEmoji] = useState<string | null>(ctx ? emojiDe(ctx) : null);
  const borda = ctx ? bordaDe(ctx, ctx.eu) : null;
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
          <Avatar nome={nome || casa.display_name} tamanho={96} borda={jogo ? borda : null} escolha={jogo && ctx ? escolhaDoAnelDe(ctx, ctx.eu) : null} foto={foto.atual} emoji={emoji} />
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
  const { ctx, usarBorda } = usePerfil();
  const aviso = useAviso();
  const { cores, modo } = useSeda();
  if (!casa || !ctx) return null;
  const L = nivel(ctx, ctx.eu);
  const guardada = ctx.membros.find(m => m.user_id === ctx.eu)?.border ?? null;
  const escolha = escolhaValida(guardada, L.n);
  const anel = anelDe(escolha, L.n);
  /* tocar já usa, com Desfazer; tocar de novo na que está valendo volta ao tom do nível */
  const escolher = (codigo: number | null, nome: string) => {
    const volta = usarBorda(codigo as number);
    aviso(codigo == null ? 'O anel volta ao tom do nível' : `Anel ${nome}`, { desfazer: volta });
  };
  const opcao = (codigo: number, nome: string, liberada: boolean, sub?: string, nivelDaPrevia = L.n) => {
    const ativa = escolha === codigo;
    return (
      <Pressable
        key={codigo}
        style={[s.opcao, ativa ? { backgroundColor: cores.vidro, borderColor: cores.borda } : null]}
        accessibilityRole="button"
        accessibilityState={{ selected: ativa, disabled: !liberada }}
        accessibilityLabel={`${nome}${sub ? `, ${sub}` : ''}${liberada ? '' : ', ainda bloqueada'}`}
        disabled={!liberada}
        onPress={() => escolher(ativa ? null : codigo, nome)}
      >
        <View style={{ opacity: liberada ? 1 : 0.4 }}>
          <Avatar nome={casa.display_name} tamanho={tam(40)} borda={nivelDaPrevia} escolha={codigo} foto={fotoDe(ctx)} emoji={emojiDe(ctx)} />
        </View>
        <Text style={[s.nome, { color: ativa ? cores.texto : cores['texto-suave'], fontFamily: ativa ? FONTE.semi : FONTE.regular }]} numberOfLines={1}>
          {nome}
        </Text>
        {sub ? <Text style={[s.sub, { color: cores['texto-suave'] }]}>{sub}</Text> : null}
      </Pressable>
    );
  };
  /* "Bordas e títulos" (Seu perfil) abre aqui: o título fica a um toque, no alto; embaixo, o seu anel e as cores para escolher
     (Gus 04/12/2026, prints v42): dez livres desde o começo e Cobre, Prata e Ouro pelo nível */
  return (
    <>
      <Grupo className="mb-6">
        <Linha titulo="Título" icone={Tag} valor={tituloDe(ctx, ctx.eu)} aoTocar={() => router.push('/eu/perfil/titulo')} />
      </Grupo>
      <View className="mb-4 items-center gap-2">
        <Avatar nome={casa.display_name} tamanho={tam(88)} borda={L.n} escolha={escolha} foto={fotoDe(ctx)} emoji={emojiDe(ctx)} />
        <Texto estilo="titulo">{anel ? anel.nome : nomeDoAnel(L.n)}</Texto>
        <Texto estilo="detalhe" tom="suave" className="text-center">
          {escolha == null ? `Pelo nível · Nível ${L.n} · ${L.nome}` : `Nível ${L.n} · ${L.nome}`}
        </Texto>
      </View>
      <Text style={[s.rotulo, { color: cores.texto }]} accessibilityRole="header">Para escolher</Text>
      <View style={s.grade}>{CORES_LIVRES.map(c => opcao(c.codigo, c.codigo === 209 && modo === 'claro' ? 'Grafite' : c.nome, true))}</View>
      <Text style={[s.rotulo, s.rotuloDepois, { color: cores.texto }]} accessibilityRole="header">Ganhas pelo nível</Text>
      <View style={s.grade}>{TONS_DO_NIVEL.map(t => opcao(t.codigo, t.nome, L.n >= t.nivel, `nível ${t.nivel}`, Math.max(L.n, t.nivel)))}</View>
      <Texto estilo="detalhe" tom="suave" className="mt-4 px-1">
        {escolha == null ? proximasNota(ctx) : 'Toque de novo na cor marcada para o anel voltar a seguir o seu nível.'}
      </Texto>
    </>
  );
}

const s = StyleSheet.create({
  /* título de seção em letra normal, como o SecaoSeda (pente fino de UX, Gus 13/12/2026: maiúsculas só no rótulo do cartão) */
  rotulo: { fontSize: tam(18), fontFamily: FONTE.media, marginBottom: tam(8), paddingHorizontal: tam(4) },
  rotuloDepois: { marginTop: tam(18) },
  grade: { flexDirection: 'row', flexWrap: 'wrap' },
  opcao: { width: '20%', alignItems: 'center', gap: tam(10), paddingTop: tam(14), paddingBottom: tam(10), borderRadius: tam(18), borderWidth: 1, borderColor: 'transparent', minHeight: 44 },
  nome: { fontSize: tam(12), textAlign: 'center' },
  sub: { fontSize: tam(11), marginTop: -tam(8) },
});

/* o nome do anel que aparece: o da cor escolhida (members.border) e, sem escolha, o tom do nível. Antes mostrava sempre o
   tom do nível, e quem trocava a borda continuava vendo o nome da anterior (Gus 06/12/2026) */
const nomeDoAnelEscolhido = (c: CtxPerfil, modo: 'claro' | 'escuro') => {
  const escolha = escolhaDoAnelDe(c, c.eu);
  if (escolha === 209 && modo === 'claro') return 'Grafite';
  return anelDe(escolha, nivel(c, c.eu).n)?.nome ?? nomeDoAnel(bordaDe(c, c.eu));
};

export const fotoDe = (c: CtxPerfil) => c.membros.find(m => m.user_id === c.eu)?.photo ?? null;
export const emojiDe = (c: CtxPerfil) => c.membros.find(m => m.user_id === c.eu)?.avatar ?? null;

const proximasNota = (c: CtxPerfil) => {
  const L = nivel(c, c.eu);
  const prox = FAIXAS_DO_ANEL.find(([, n]) => n > L.n);
  if (!prox) return 'O seu anel já está na cor da casa, o tom mais alto.';
  const pts = LEVELS[prox[1] - 1]?.[0];
  const falta = pts != null ? Math.max(0, pts - (statDe(c, c.eu).total_points)) : null;
  return `Próximo tom: ${NOME_DO_TOM[prox[0]]} no nível ${prox[1]}${falta != null ? ` · faltam ${falta} pts` : ''}.`;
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
