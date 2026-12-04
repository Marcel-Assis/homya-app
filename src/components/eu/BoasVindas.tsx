/* Boas-vindas de quem ainda não tem casa (renderOnboarding do PWA): uma pergunta por tela, com a barra de progresso e o voltar.
   Primeiro "Criar a minha casa" ou "Recebi um convite". Na Homya Seda (lote 8, Gus 04/12/2026): a luz da Seda atrás e a chamada
   "Oi! Vamos montar a sua casa."; os exemplos nunca usam nome de ninguém (Gus: "a pessoa pode ter outro nome"). As regras moram em dados/regras/boasvindas.ts; criar e gravar, em dados/boasvindas.ts. */
import { useEffect, useState } from 'react';
import * as Linking from 'expo-linking';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  CalendarDays,
  Check,
  ChartPie,
  ChevronLeft,
  Flag,
  Heart,
  House,
  KeyRound,
  ListChecks,
  PiggyBank,
  Plus,
  ShoppingCart,
  ShoppingBasket,
  Sparkles,
  Target,
  User,
  Users,
  Wallet,
  type LucideIcon,
} from 'lucide-react-native';

import { Logo } from '@/components/Logo';
import { Barra, Botao, Campo, Fichas, FundoLuz, Grupo, Icone, IconeTile, Linha, LinhaChave, Texto } from '@/components/ui';
import { useTema } from '@/tema/TemaProvider';
import { comecarCasa } from '@/dados/boasvindas';
import { conviteGuardado, esquecerConvite } from '@/dados/conviteLink';
import { conviteDoLink } from '@/dados/regras/link';
import {
  COM_QUEM,
  ligadoNoResumo,
  metasDe,
  metasLigadas,
  NOMES_CASA,
  NOMES_SOZINHO,
  nomePronto,
  passosDe,
  PRIMEIRO_PASSO,
  NOTA_PONTOS,
  ondeFica,
  resumoDe,
  type Caminho,
  type ComQuem,
  type ItemResumo,
  type Meta,
} from '@/dados/regras/boasvindas';
import { useSessao } from '@/dados/sessao';

const IC_QUEM: Record<ComQuem, LucideIcon> = {
  alone: User,
  couple: Heart,
  family: House,
  shared: Users,
};
const IC_META: Record<Meta, LucideIcon> = {
  lembrar: ListChecks,
  dividir: Users,
  mercado: ShoppingCart,
  contas: Wallet,
  gastos: ChartPie,
  juntar: PiggyBank,
  cuidar: Target,
  agenda: CalendarDays,
  grande: Flag,
};
const IC_RES: Record<ItemResumo, LucideIcon> = {
  amanha: CalendarDays,
  mercado: ShoppingCart,
  cinco: ShoppingBasket,
  tres: ListChecks,
  game: Sparkles,
};

/* a opção grande, de uma linha só: ícone, nome, a frase de baixo e o ✓ quando escolhida */
function Opcao({ icone, titulo, sub, sel, varias, aoTocar }: { icone: LucideIcon; titulo: string; sub?: string; sel?: boolean; varias?: boolean; aoTocar: () => void }) {
  return (
    <Pressable
      accessibilityRole={varias ? 'checkbox' : 'button'}
      accessibilityState={varias ? { checked: !!sel } : { selected: !!sel }}
      onPress={aoTocar}
      className="min-h-[56px] flex-row items-center gap-3 px-4 py-3 active:bg-accent">
      <IconeTile icone={icone} />
      <View className="flex-1">
        <Texto className="font-media" numberOfLines={2}>
          {titulo}
        </Texto>
        {sub ? (
          <Texto estilo="detalhe" tom="suave">
            {sub}
          </Texto>
        ) : null}
      </View>
      {sel ? <Icone icone={Check} cor="destaque" tamanho={22} /> : null}
    </Pressable>
  );
}

export function BoasVindas() {
  const insets = useSafeAreaInsets();
  const { modo, corDaCasa } = useTema();
  const { sessao, escolherCasa, recarregar, sair } = useSessao();
  const [caminho, setCaminho] = useState<Caminho | null>(null);
  const [i, setI] = useState(0); // o passo dentro do caminho
  const [apelido, setApelido] = useState('');
  const [quem, setQuem] = useState<ComQuem | null>(null);
  const [nome, setNome] = useState('');
  const [codigo, setCodigo] = useState('');
  const [metas, setMetas] = useState<Meta[]>([]);
  const [res, setRes] = useState<Partial<Record<ItemResumo, boolean>>>({});
  const [erro, setErro] = useState<{ campo?: string; msg: string } | null>(null);
  const [enviando, setEnviando] = useState(false);

  /* chegou por um link de convite: abre em "Recebi um convite", já com o código, no passo do apelido (se a pessoa ainda não escolheu) */
  const doLink = conviteDoLink(Linking.useLinkingURL());
  const [convite, setConvite] = useState<string | null>(null);
  useEffect(() => {
    if (doLink) setConvite(doLink);
    else conviteGuardado().then(c => c && setConvite(c));
  }, [doLink]);
  useEffect(() => {
    if (!convite || caminho) return;
    setCodigo(convite);
    setCaminho('entrar');
    setI(1);
  }, [convite]); // eslint-disable-line react-hooks/exhaustive-deps

  const sozinho = quem === 'alone';
  const passos = caminho ? passosDe(caminho, sozinho) : [];
  const passo = passos[i];
  const ultimo = i === passos.length - 1;

  const voltar = () => {
    if (enviando) return;
    setErro(null);
    if (i === 0) setCaminho(null);
    else setI(i - 1);
  };
  const terminar = async () => {
    if (enviando || !caminho || !sessao) return;
    setEnviando(true);
    const r = await comecarCasa(
      caminho,
      {
        apelido,
        nome: sozinho && !nome.trim() ? nomePronto(true) : nome,
        codigo,
      },
      { quem, metas, res },
      sessao.user.id,
    );
    if ('erro' in r) {
      setEnviando(false);
      if (r.campo === 'codigo') setI(0);
      return setErro({ campo: r.campo, msg: r.erro });
    }
    if (caminho === 'entrar') esquecerConvite();
    escolherCasa(r.id);
    await recarregar();
  };
  const seguir = () => {
    if (passo === 'codigo' && !codigo.trim())
      return setErro({
        campo: 'codigo',
        msg: 'Digite o código de convite que você recebeu.',
      });
    if (passo === 'apelido' && !apelido.trim())
      return setErro({
        campo: 'apelido',
        msg: 'Escreva como quer ser chamado(a).',
      });
    if (passo === 'quem' && !quem) return setErro({ msg: 'Escolha uma opção para continuar.' });
    if (passo === 'casa' && !nome.trim())
      return setErro({
        campo: 'nome',
        msg: 'Dê um nome à casa: toque numa sugestão ou invente um.',
      });
    setErro(null);
    if (ultimo) return terminar();
    setI(i + 1);
  };
  const escolherQuem = (q: ComQuem) => {
    setQuem(q);
    setErro(null);
    /* a casa ganha um nome pronto, que se troca depois em Casa */
    if (!nome.trim() || NOMES_CASA.includes(nome) || NOMES_SOZINHO.includes(nome)) setNome(nomePronto(q === 'alone'));
    setI(i + 1);
  };
  const erroDo = (c: string) => (erro?.campo === c ? erro.msg : null);

  let corpo: React.ReactNode;
  let pergunta = '';
  let sub = '';
  if (!caminho) {
    pergunta = 'Oi! Vamos montar a sua casa.';
    sub = 'Contas, compras e tarefas de quem mora junto, ou só suas. Dá para mudar tudo depois.';
    corpo = (
      <>
        {sessao?.user.email ? (
          <Texto estilo="detalhe" tom="suave" className="mb-4">
            {`Cadastro: ${sessao.user.email}`}
          </Texto>
        ) : null}
        <Grupo>
          <Opcao icone={Plus} titulo="Criar a minha casa" sub="Moro com alguém ou sozinho(a): você escolhe no próximo passo" aoTocar={() => (setCaminho('criar'), setI(0))} />
          <Opcao icone={KeyRound} titulo="Recebi um convite" sub="Entrar com o código que mandaram" aoTocar={() => (setCaminho('entrar'), setI(0))} />
        </Grupo>
        <Botao titulo="Sair do Homya" tipo="texto" onPress={sair} />
      </>
    );
  } else if (passo === 'codigo') {
    pergunta = 'Qual é o código do convite?';
    sub = 'Está na mensagem de quem te convidou.';
    corpo = (
      <Campo
        rotulo="Código de convite"
        placeholder="ABC123"
        value={codigo}
        onChangeText={t => (setCodigo(t), setErro(null))}
        autoCapitalize="characters"
        autoCorrect={false}
        maxLength={9}
        returnKeyType="next"
        onSubmitEditing={seguir}
        erro={erroDo('codigo')}
      />
    );
  } else if (passo === 'apelido') {
    pergunta = 'Como quer ser chamado(a)?';
    sub = caminho === 'entrar' ? 'É assim que a casa vai ver você.' : 'Dá para trocar o nome e a foto depois, na sua foto, no alto.';
    corpo = (
      <Campo
        rotulo="Seu apelido"
        value={apelido}
        onChangeText={t => (setApelido(t), setErro(null))}
        maxLength={20}
        autoCapitalize="words"
        returnKeyType={ultimo ? 'go' : 'next'}
        onSubmitEditing={seguir}
        erro={erroDo('apelido')}
      />
    );
  } else if (passo === 'quem') {
    pergunta = 'Com quem você mora?';
    sub = 'Sozinho(a), o Homya fica só seu. Dá para convidar alguém depois.';
    corpo = (
      <Grupo nota="Dá para mudar depois, em Casa.">
        {COM_QUEM.map(([v, l, s]) => (
          <Opcao key={v} icone={IC_QUEM[v]} titulo={l} sub={s} sel={quem === v} aoTocar={() => escolherQuem(v)} />
        ))}
      </Grupo>
    );
  } else if (passo === 'casa') {
    pergunta = 'Como se chama a casa?';
    sub = 'Deixamos uma ideia pronta. Toque para trocar.';
    corpo = (
      <>
        <Campo
          rotulo="Nome da casa"
          value={nome}
          onChangeText={t => (setNome(t), setErro(null))}
          maxLength={30}
          returnKeyType="next"
          onSubmitEditing={seguir}
          erro={erroDo('nome')}
        />
        <Fichas
          rotulo="Ideias de nome"
          opcoes={NOMES_CASA.map(n => [n, n] as [string, string])}
          valor={nome}
          aoTocar={n => (setNome(n), setErro(null))}
          className="mb-6"
        />
      </>
    );
  } else if (passo === 'metas') {
    pergunta = 'O que você quer resolver agora?';
    sub = 'Escolha quantas quiser. O Homya liga o que ajuda nisso; o resto continua no menu.';
    corpo = (
      <Grupo>
        {metasDe(sozinho).map(([v, l]) => (
          <Opcao
            key={v}
            icone={IC_META[v]}
            titulo={l}
            varias
            sel={metas.includes(v)}
            aoTocar={() => setMetas(m => (m.includes(v) ? m.filter(x => x !== v) : [...m, v]))}
          />
        ))}
      </Grupo>
    );
  } else {
    pergunta = 'Pronto, seu Homya começa assim';
    sub = 'Desligue o que não quiser. Dá para mudar depois.';
    const primeira = metasLigadas(metas, sozinho)[0];
    const linhas = resumoDe(metas, sozinho);
    const grupos: [string, typeof linhas][] = [
      ['Ao abrir o Homya, você vê', linhas.filter(l => l[3])],
      ['Também', linhas.filter(l => !l[3])],
    ];
    corpo = (
      <>
        {primeira ? (
          <Grupo rotulo="Seu primeiro passo">
            <View className="min-h-toque flex-row items-center gap-3 px-4 py-3">
              <IconeTile icone={IC_META[primeira]} />
              <View className="flex-1">
                <Texto>{PRIMEIRO_PASSO[primeira][0]}</Texto>
                {PRIMEIRO_PASSO[primeira][1] ? (
                  <Texto estilo="detalhe" tom="suave">
                    {`Por exemplo: ${PRIMEIRO_PASSO[primeira][1]}`}
                  </Texto>
                ) : null}
              </View>
            </View>
          </Grupo>
        ) : null}
        <Grupo rotulo="Onde fica cada coisa">
          {ondeFica(metas, sozinho).map(([k, n, onde]) => (
            <Linha key={n} icone={k === 'mais' ? Plus : IC_META[k]} titulo={n} valor={onde} />
          ))}
        </Grupo>
        {grupos
          .filter(g => g[1].length)
          .map(([h, L], j, todos) => (
            <Grupo
              key={h}
              rotulo={h}
              nota={
                [L.some(l => l[0] === 'game') ? NOTA_PONTOS : '', j === todos.length - 1 ? 'Nada fica escondido: tudo continua no menu, e Seu perfil muda depois.' : '']
                  .filter(Boolean)
                  .join(' ') || undefined
              }>
              {L.map(([k, l]) => (
                <LinhaChave key={k} titulo={l} icone={IC_RES[k]} ligado={ligadoNoResumo(res, k, sozinho)} aoMudar={v => setRes(r => ({ ...r, [k]: v }))} />
              ))}
            </Grupo>
          ))}
      </>
    );
  }

  const titulo = ultimo ? (caminho === 'entrar' ? 'Entrar na casa' : sozinho ? 'Começar' : 'Criar casa') : 'Continuar';
  const enviandoTitulo = caminho === 'entrar' ? 'Entrando na casa…' : sozinho ? 'Preparando…' : 'Criando a casa…';

  return (
    <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} className="flex-1 bg-background">
      <FundoLuz modo={modo} cor={corDaCasa} />
      <ScrollView
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{
          paddingTop: insets.top + 8,
          paddingBottom: insets.bottom + 24,
          paddingHorizontal: 16,
        }}>
        <View className="mb-6 min-h-toque flex-row items-center gap-3">
          {caminho ? (
            <>
              <Pressable accessibilityRole="button" accessibilityLabel="Voltar" onPress={voltar} className="min-h-toque min-w-[44px] justify-center">
                <Icone icone={ChevronLeft} tamanho={24} />
              </Pressable>
              <View className="flex-1">
                <Barra pct={(i + 1) / passos.length} rotulo={`Passo ${i + 1} de ${passos.length}`} />
              </View>
              <Texto estilo="detalhe" tom="suave">{`${i + 1} de ${passos.length}`}</Texto>
            </>
          ) : (
            <View className="mt-14">
              <Logo tamanho={40} />
            </View>
          )}
        </View>
        <Texto estilo="chamada" accessibilityRole="header" className={caminho ? 'mb-2' : 'mb-2 mt-8'}>
          {pergunta}
        </Texto>
        {sub ? (
          <Texto estilo="detalhe" tom="suave" className="mb-6">
            {sub}
          </Texto>
        ) : (
          <View className="mb-6" />
        )}
        {corpo}
        {erro && !erro.campo ? (
          <Texto estilo="detalhe" tom="atrasado" className="mb-3 px-2" accessibilityLiveRegion="polite">
            {erro.msg}
          </Texto>
        ) : null}
        {caminho && passo !== 'quem' ? <Botao titulo={enviando ? enviandoTitulo : titulo} onPress={seguir} enviando={enviando} /> : null}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
