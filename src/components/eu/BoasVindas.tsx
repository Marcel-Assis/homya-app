/* Boas-vindas de quem ainda não tem casa. Entrada em 3 telas (Gus 12/12/2026, P0 da avaliação; prints e1-e3 em
   project-files/p0-avaliacao/prints, aprovados com "de resto ok"; DEC-M-104). Antes eram ~17 passos (abertura de 5 cartões, apelido,
   com quem mora, nome da casa, cor, tarefas, metas, montando, avisos, convite, como conheceu, presente, pronto).
   (Gus 25/12/2026, DEC-M-246: a 2ª tela pede só o nome e com quem mora; cada área se monta na 1ª visita, em components/comecar.
   O texto abaixo é o desenho de 12/12, mantido como histórico.)
   1ª tela: entrar (src/app/entrar.tsx). 2ª (aqui): "O que vocês querem resolver primeiro?" (contas, tarefas ou compras), o que a casa
   já tem (escrito do seu jeito, pela leitura do Anotar, ou tocado nas fichas) e "Moro sozinho · Moro com alguém"; "Montar a casa"
   cria a casa de verdade, com um nome pronto (troca depois em Casa). 3ª: "A casa está pronta": as contas sem dono, "Quem paga a luz?"
   (Eu pago · Meio a meio) e "Chamar quem mora comigo", com a mensagem sem nada das contas. Cor, avisos e o presente ficam para depois,
   no Hoje: os avisos são pedidos depois do 1º "pagou" (PedirAvisos). Quem tem convite: o código e o apelido numa tela só.
   Os exemplos nunca usam o nome de ninguém. As regras moram em dados/regras/boasvindas.ts; criar e gravar, em dados/boasvindas.ts. */
import { useEffect, useRef, useState } from 'react';
import * as Linking from 'expo-linking';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, Share, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ChevronLeft } from 'lucide-react-native';

import { Campo, FundoLuz, Icone, Segmentado, Texto } from '@/components/ui';
import { BotaoSeda, CartaoVidro } from '@/components/ui/Seda';
import { useSeda, useTema } from '@/tema/TemaProvider';
import { abrirPresente, comecarCasa, type CasaCriada } from '@/dados/boasvindas';
import { PRESENTE_LIGADO } from '@/dados/regras/planos';
import { guardarDestino } from '@/dados/destinoDepois';
import { conviteGuardado, esquecerConvite } from '@/dados/conviteLink';
import { conviteDoLink } from '@/dados/regras/link';
import { etapaDasBoasVindas, mensagemDoConvite, metasDoFoco, nomeDoCadastro, nomePronto, passosDe, type Caminho } from '@/dados/regras/boasvindas';
import { useSessao } from '@/dados/sessao';
import { medir } from '@/dados/uso';

type Fase = 'perguntas' | 'montando' | 'pronto';

/* as 3 telas da entrada: a barra de cima mostra em qual a pessoa está (a 1ª foi entrar) */
function Pontos({ atual }: { atual: 2 | 3 }) {
  const { cores } = useSeda();
  return (
    <View className="flex-1 flex-row gap-1.5" accessible accessibilityLabel={`Tela ${atual} de 3`}>
      {[1, 2, 3].map(n => (
        <View key={n} style={{ flex: 1, height: 4, borderRadius: 2, backgroundColor: n <= atual ? cores.acao : cores.barra }} />
      ))}
    </View>
  );
}

export function BoasVindas() {
  const insets = useSafeAreaInsets();
  const { modo, corDaCasa } = useTema();
  const { sessao, escolherCasa, recarregar, sair } = useSessao();
  const nomeCadastro = nomeDoCadastro(sessao?.user.user_metadata);
  const temNome = !!nomeCadastro;
  const [caminho, setCaminho] = useState<Caminho>('criar');
  const [apelido, setApelido] = useState(nomeCadastro);
  const [codigo, setCodigo] = useState('');
  const [sozinho, setSozinho] = useState(false);
  const [erro, setErro] = useState<{ campo?: string; msg: string } | null>(null);
  const [fase, setFase] = useState<Fase>('perguntas');
  const [criada, setCriada] = useState<CasaCriada | null>(null);

  /* chegou por um link de convite (ou digitou o código na tela de entrar): abre em "entrar na casa", já com o código */
  const doLink = conviteDoLink(Linking.useLinkingURL());
  useEffect(() => {
    const abrir = (c: string | null) => c && (setCodigo(c), setCaminho('entrar'));
    if (doLink) abrir(doLink);
    else void conviteGuardado().then(abrir);
  }, [doLink]);

  /* cada etapa vista conta uma vez no painel (evento "bv", aba Funil): mostra onde as pessoas param */
  const etapa = etapaDasBoasVindas(fase, caminho, passosDe(caminho)[0]);
  const etapasVistas = useRef(new Set<string>());
  useEffect(() => {
    if (etapasVistas.current.has(etapa)) return;
    etapasVistas.current.add(etapa);
    medir('bv', { e: etapa, c: caminho });
  }, [etapa, caminho]);

  const quem = apelido.trim() || nomeCadastro;
  const erroDo = (c: string) => (erro?.campo === c ? erro.msg : null);

  const montar = async () => {
    if (!sessao) return;
    if (!temNome && !apelido.trim()) return setErro({ campo: 'apelido', msg: 'Escreva como quer ser chamado(a).' });
    if (caminho === 'entrar' && !codigo.trim()) return setErro({ campo: 'codigo', msg: 'Digite o código de convite que você recebeu.' });
    setErro(null);
    setFase('montando');
    const r = await comecarCasa(
      caminho,
      { apelido: quem, nome: nomePronto(sozinho), codigo },
      {
        quem: sozinho ? 'alone' : 'couple',
        metas: [...metasDoFoco('contas', sozinho), ...metasDoFoco('tarefas', sozinho), ...metasDoFoco('compras', sozinho)],
        res: { cinco: false },
        tarefas: [],
        divisao: 'revezar',
        contas: [],
        compras: [],
      },
      sessao.user.id,
    );
    if ('erro' in r) {
      setFase('perguntas');
      return setErro({ campo: r.campo, msg: r.erro });
    }
    if (caminho === 'entrar') {
      void esquecerConvite();
      escolherCasa(r.id);
      return void recarregar();
    }
    /* o presente de 14 dias (v202) abre aqui quando está ligado (DEC-M-262: desligado); ele aparece depois, no Hoje e no Plus */
    void abrirPresente(Platform.OS === 'web');
    if (sozinho) {
      escolherCasa(r.id);
      return void recarregar();
    }
    setCriada(r);
    setFase('pronto');
  };
  const terminar = async () => {
    if (!criada) return;
    guardarDestino(null);
    escolherCasa(criada.id);
    await recarregar();
  };
  /* o convite da 3ª tela: a casa ainda não está escolhida na sessão, então a mensagem sai daqui (sem nada das contas) */
  const link = criada?.codigo ? `https://homya.app/?convite=${encodeURIComponent(criada.codigo)}` : null;
  const chamar = async () => {
    if (!link || !criada?.codigo) return;
    const message = mensagemDoConvite(quem, criada.codigo, link);
    const r = await Share.share({ message, url: link, title: 'Convite para o Homya' }).catch(() => null);
    if (r && r.action !== Share.dismissedAction) medir('invite', { de: 'boasvindas' }, criada.id);
  };


  let corpo: React.ReactNode;
  let rodape: React.ReactNode;
  let titulo: string;
  let sub = '';
  if (fase === 'montando') {
    titulo = caminho === 'entrar' ? 'Entrando na casa…' : 'Montando a casa…';
    sub = 'Leva só um instante.';
    corpo = null;
    rodape = null;
  } else if (fase === 'pronto' && criada) {
    /* só para quem mora com alguém: chamar a outra pessoa (quem mora sozinho vai direto ao Hoje) */
    titulo = 'A casa está pronta';
    sub = 'Agora, chame quem mora com você. Cada área se monta em 1 minuto quando você abrir.';
    corpo = (
      <CartaoVidro>
        <View className="gap-3">
          <BotaoSeda titulo="Chamar quem mora comigo" onPress={() => void chamar()} disabled={!link} />
          <Texto estilo="detalhe" tom="suave">
            A outra pessoa entra na casa e vê tudo o que vocês combinarem.
          </Texto>
        </View>
      </CartaoVidro>
    );
    rodape = (
      <>
        <BotaoSeda titulo="Ir para o Hoje" contorno onPress={() => void terminar()} />
        <Texto estilo="detalhe" tom="suave" className="mt-3 text-center">
          {PRESENTE_LIGADO ? 'Cor, avisos e o presente de 14 dias aparecem depois, no Hoje.' : 'Cor e avisos aparecem depois, no Hoje.'}
        </Texto>
      </>
    );
  } else if (caminho === 'entrar') {
    titulo = 'Entrar na casa de quem te chamou';
    sub = 'O código está na mensagem do convite.';
    corpo = (
      <View>
        <Campo
          rotulo="Código do convite"
          placeholder="ABC123"
          value={codigo}
          onChangeText={t => (setCodigo(t), setErro(null))}
          autoCapitalize="characters"
          autoCorrect={false}
          maxLength={9}
          erro={erroDo('codigo')}
        />
        {temNome ? null : (
          <Campo rotulo="Como quer ser chamado(a)" value={apelido} onChangeText={t => (setApelido(t), setErro(null))} maxLength={20} autoCapitalize="words" erro={erroDo('apelido')} />
        )}
      </View>
    );
    rodape = (
      <>
        <BotaoSeda titulo="Entrar na casa" onPress={() => void montar()} />
        <View className="mt-2">
          <BotaoSeda titulo="Não tenho convite: criar a minha casa" contorno onPress={() => (setCaminho('criar'), setErro(null))} />
        </View>
      </>
    );
  } else {
    /* a entrada pede só o nome e com quem mora (Gus 25/12/2026, DEC-M-246: "preguiça de cadastrar tudo"); cada área se monta na
       1ª visita, com o de costume já pronto e Pular (components/comecar) */
    titulo = `${quem ? `Oi, ${quem}! ` : 'Oi! '}Com quem você mora?`;
    sub = 'Só isso. Casa, Compras e Finanças se montam em 1 minuto cada, quando você abrir, já com o de costume. Dá para pular.';
    corpo = temNome ? null : (
      <Campo rotulo="Como quer ser chamado(a)" value={apelido} onChangeText={t => (setApelido(t), setErro(null))} maxLength={20} autoCapitalize="words" erro={erroDo('apelido')} />
    );
    rodape = (
      <>
        <View className="mb-3">
          <Segmentado
            rotulo="Com quem você mora"
            opcoes={[
              ['so', 'Moro sozinho(a)'],
              ['junto', 'Moro com alguém'],
            ]}
            valor={sozinho ? 'so' : 'junto'}
            aoMudar={v => setSozinho(v === 'so')}
          />
        </View>
        <BotaoSeda titulo="Montar a casa" onPress={() => void montar()} />
        <View className="mt-2 flex-row justify-center gap-6">
          <Pressable accessibilityRole="button" onPress={() => (setCaminho('entrar'), setErro(null))} className="min-h-toque justify-center">
            <Texto estilo="detalhe" className="font-media">
              Recebi um convite
            </Texto>
          </Pressable>
          <Pressable accessibilityRole="button" onPress={sair} className="min-h-toque justify-center">
            <Texto estilo="detalhe" tom="suave">
              Sair do Homya
            </Texto>
          </Pressable>
        </View>
      </>
    );
  }

  return (
    <KeyboardAvoidingView behavior="padding" className="flex-1 bg-background">
      <FundoLuz modo={modo} cor={corDaCasa} />
      <ScrollView
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{ paddingTop: insets.top + 8, paddingBottom: insets.bottom + 24, paddingHorizontal: 16, flexGrow: 1 }}>
        <View className="mb-6 min-h-toque flex-row items-center gap-3">
          {caminho === 'entrar' && fase === 'perguntas' ? (
            <Pressable accessibilityRole="button" accessibilityLabel="Voltar" onPress={() => setCaminho('criar')} className="min-h-toque min-w-[44px] justify-center">
              <Icone icone={ChevronLeft} tamanho={24} />
            </Pressable>
          ) : null}
          <Pontos atual={fase === 'pronto' ? 3 : 2} />
        </View>
        <Texto estilo="chamada" accessibilityRole="header" className="mb-2">
          {titulo}
        </Texto>
        {sub ? (
          <Texto estilo="detalhe" tom="suave" className="mb-6">
            {sub}
          </Texto>
        ) : (
          <View className="mb-4" />
        )}
        {corpo}
        {erro && !erro.campo ? (
          <Texto estilo="detalhe" tom="atrasado" className="mt-3 px-2" accessibilityLiveRegion="polite">
            {erro.msg}
          </Texto>
        ) : null}
        <View className="mt-auto pt-6">{rodape}</View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
