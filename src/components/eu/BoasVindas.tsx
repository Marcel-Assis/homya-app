/* Boas-vindas de quem ainda não tem casa. Entrada em 3 telas (Gus 12/12/2026, P0 da avaliação; prints e1-e3 em
   project-files/p0-avaliacao/prints, aprovados com "de resto ok"; DEC-M-104). Antes eram ~17 passos (abertura de 5 cartões, apelido,
   com quem mora, nome da casa, cor, tarefas, metas, montando, avisos, convite, como conheceu, presente, pronto).
   1ª tela: entrar (src/app/entrar.tsx). 2ª (aqui): "O que vocês querem resolver primeiro?" (contas, tarefas ou compras), o que a casa
   já tem (escrito do seu jeito, pela leitura do Anotar, ou tocado nas fichas) e "Moro sozinho · Moro com alguém"; "Montar a casa"
   cria a casa de verdade, com um nome pronto (troca depois em Casa). 3ª: "A casa está pronta": as contas sem dono, "Quem paga a luz?"
   (Eu pago · Meio a meio) e "Chamar quem mora comigo", com a mensagem sem nada das contas. Cor, avisos e o presente ficam para depois,
   no Hoje: os avisos são pedidos depois do 1º "pagou" (PedirAvisos). Quem tem convite: o código e o apelido numa tela só.
   Os exemplos nunca usam o nome de ninguém. As regras moram em dados/regras/boasvindas.ts; criar e gravar, em dados/boasvindas.ts. */
import { useEffect, useMemo, useRef, useState } from 'react';
import * as Linking from 'expo-linking';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, Share, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Check, ChevronLeft, ListChecks, PiggyBank, ShoppingCart, Wallet, type LucideIcon } from 'lucide-react-native';

import { Campo, Fichas, FundoLuz, Icone, IconeTile, Segmentado, Texto } from '@/components/ui';
import { BotaoSeda, CartaoVidro, LinhaAgenda } from '@/components/ui/Seda';
import { useSeda, useTema } from '@/tema/TemaProvider';
import { tam } from '@/tema/escala';
import { abrirPresente, comecarCasa, ficarComAConta, type CasaCriada } from '@/dados/boasvindas';
import { brl, deYmd, diaLocal, nomeMes } from '@/lib/datas';
import { guardarDestino } from '@/dados/destinoDepois';
import { PERGUNTAS } from '@/dados/regras/checkup';
import { PRESENTE_DIAS } from '@/dados/regras/planos';
import { conviteGuardado, esquecerConvite } from '@/dados/conviteLink';
import { guardarMeioAMeio } from '@/dados/meioAMeio';
import { conviteDoLink } from '@/dados/regras/link';
import {
  checkupComObjetivo,
  CINCO,
  comArtigo,
  comprasDaEntrada,
  contasDaEntrada,
  CONTAS_PRONTAS,
  etapaDasBoasVindas,
  FOCOS,
  mensagemDoConvite,
  metasDoFoco,
  nomeDoCadastro,
  nomePronto,
  passosDe,
  quandoDaTarefa,
  TAREFAS_PRONTAS,
  type Caminho,
  type Foco,
} from '@/dados/regras/boasvindas';
import { corDoTipo } from '@/dados/regras/hojeSeda';
import { tipoDaConta } from '@/dados/regras/plano';
import { useSessao } from '@/dados/sessao';
import { medir } from '@/dados/uso';

const IC_FOCO: Record<Foco, LucideIcon> = { contas: Wallet, dinheiro: PiggyBank, tarefas: ListChecks, compras: ShoppingCart };
/* o objetivo do dinheiro: as opções da 1ª pergunta do check-up, em pílulas de um toque numa linha só */
const OBJETIVOS = PERGUNTAS[0].opcoes;
type Fase = 'perguntas' | 'montando' | 'pronto';
type Dono = 'eu' | 'meio';
/* "26 de dezembro": até quando vai o presente */
const diaDoMes = (iso: string) => {
  const d = diaLocal(iso);
  return `${deYmd(d).getDate()} de ${nomeMes(d)}`;
};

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

/* a opção grande (o que resolver primeiro): ícone, nome, a frase de baixo e o ✓ quando escolhida */
function Opcao({ icone, titulo, sub, sel, aoTocar }: { icone: LucideIcon; titulo: string; sub: string; sel: boolean; aoTocar: () => void }) {
  const { cores } = useSeda();
  return (
    <Pressable
      accessibilityRole="radio"
      accessibilityState={{ selected: sel }}
      onPress={aoTocar}
      style={{ borderWidth: 1, borderColor: sel ? cores.acao : cores.borda, borderRadius: 16, backgroundColor: cores.superficie }}
      className="min-h-[56px] flex-row items-center gap-3 px-4 py-3">
      <IconeTile icone={icone} />
      <View className="flex-1">
        <Texto className="font-media">{titulo}</Texto>
        <Texto estilo="detalhe" tom="suave">
          {sub}
        </Texto>
      </View>
      {sel ? <Check size={tam(22)} color={cores.texto} strokeWidth={(2 * 24) / tam(22)} /> : null}
    </Pressable>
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
  const [foco, setFoco] = useState<Foco>('contas');
  const [sozinho, setSozinho] = useState(false);
  const [textoContas, setTextoContas] = useState('');
  const [fichasContas, setFichasContas] = useState<string[]>([]);
  const [fichasTarefas, setFichasTarefas] = useState<string[]>(() => TAREFAS_PRONTAS.filter(t => t.marcada).map(t => t.id));
  const [textoCompras, setTextoCompras] = useState('');
  const [fichasCompras, setFichasCompras] = useState<string[]>([]);
  const [erro, setErro] = useState<{ campo?: string; msg: string } | null>(null);
  const [fase, setFase] = useState<Fase>('perguntas');
  const [criada, setCriada] = useState<CasaCriada | null>(null);
  const [donos, setDonos] = useState<Record<string, Dono>>({});
  const [objetivo, setObjetivo] = useState(OBJETIVOS[0].v);
  /* até quando vai o presente que abriu no "Montar a casa" (null: não abriu, como no site) */
  const [presente, setPresente] = useState<string | null>(null);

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

  const contas = useMemo(() => contasDaEntrada(textoContas, fichasContas), [textoContas, fichasContas]);
  const quem = apelido.trim() || nomeCadastro;
  const erroDo = (c: string) => (erro?.campo === c ? erro.msg : null);
  const alternar = (L: string[], v: string) => (L.includes(v) ? L.filter(x => x !== v) : [...L, v]);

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
        metas: metasDoFoco(foco, sozinho),
        res: { cinco: false },
        tarefas: foco === 'tarefas' ? TAREFAS_PRONTAS.map(t => ({ ...t, marcada: fichasTarefas.includes(t.id) })) : [],
        divisao: 'revezar',
        contas: foco === 'contas' ? contas : [],
        compras: foco === 'compras' ? comprasDaEntrada(textoCompras, fichasCompras) : [],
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
    /* o presente de 14 dias (v202) abre aqui, como antes; ele aparece depois, no Hoje e no Plus */
    const p = abrirPresente(Platform.OS === 'web');
    if (foco === 'dinheiro') setPresente((await p)?.ate ?? null);
    setCriada(r);
    setFase('pronto');
  };
  const terminar = async (checkup = false) => {
    if (!criada) return;
    guardarDestino(checkup ? checkupComObjetivo(objetivo) : null);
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
  const decidir = (conta: string, d: Dono) => {
    if (!criada || !sessao) return;
    setDonos(x => ({ ...x, [conta]: d }));
    if (d === 'eu') ficarComAConta(conta, criada.id, sessao.user.id);
    else void guardarMeioAMeio(criada.id, conta);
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
    const semDono = criada.contas.find(c => !donos[c.id]);
    const tarefas = TAREFAS_PRONTAS.filter(t => fichasTarefas.includes(t.id));
    const compras = comprasDaEntrada(textoCompras, fichasCompras);
    titulo = 'A casa está pronta';
    sub =
      foco === 'dinheiro'
        ? presente
          ? `E ${sozinho ? 'você ganhou' : 'vocês ganharam'} ${PRESENTE_DIAS} dias de Plus, até ${diaDoMes(presente)}. Sem cartão.`
          : 'Dá para mudar tudo depois.'
        : criada.contas.length && !sozinho
          ? 'Falta só uma coisa: quem paga cada conta.'
          : 'Dá para mudar tudo depois.';
    corpo = (
      <View className="gap-3">
        {foco === 'dinheiro' ? (
          /* o próximo passo de quem escolheu o dinheiro (print v3): o check-up, já com o objetivo respondido; sem o presente (no
             site), o mesmo cartão leva ao check-up, que mostra no Grátis o que ele faria e o convite do Plus */
          <CartaoVidro>
            <View className="gap-3">
              <Texto estilo="rotulo" tom="suave">
                Próximo passo
              </Texto>
              <Texto estilo="titulo" accessibilityRole="header">
                Seu check-up do dinheiro
              </Texto>
              <Texto tom="suave">{`Mais ${PERGUNTAS.length - 1} perguntas de um toque. No fim, você vê como está e o que fazer primeiro.`}</Texto>
              <BotaoSeda titulo="Fazer o check-up" onPress={() => void terminar(true)} />
            </View>
          </CartaoVidro>
        ) : null}
        {foco === 'contas' && criada.contas.length ? (
          <CartaoVidro>
            {criada.contas.map(c => (
              <LinhaAgenda
                key={c.id}
                semana="DIA"
                dia={String(c.diaVence)}
                categoria={corDoTipo(tipoDaConta(c.titulo))}
                nome={c.valor != null ? `${c.titulo} · ${brl(c.valor)}` : c.titulo}
                detalhe={sozinho ? 'valor e dia você ajusta depois' : donos[c.id] === 'eu' ? 'você paga' : donos[c.id] === 'meio' ? 'meio a meio, quando alguém entrar' : 'sem dono'}
                feito={false}
              />
            ))}
          </CartaoVidro>
        ) : foco === 'tarefas' && tarefas.length ? (
          <CartaoVidro>
            {tarefas.map(t => (
              <LinhaAgenda key={t.id} semana="" dia="" semData categoria="cat-limpeza" nome={t.titulo} detalhe={quandoDaTarefa(t)} feito={false} />
            ))}
          </CartaoVidro>
        ) : foco === 'compras' && compras.length ? (
          <CartaoVidro>
            {compras.map(t => (
              <LinhaAgenda key={t} semana="" dia="" semData categoria="cat-compras" nome={t} feito={false} />
            ))}
          </CartaoVidro>
        ) : null}
        {sozinho ? null : (
          <CartaoVidro>
            <View className="gap-3">
              {semDono ? (
                <>
                  <Texto className="font-semi" accessibilityRole="header">{`Quem paga ${comArtigo(semDono.titulo)}?`}</Texto>
                  <View className="flex-row gap-2">
                    <View className="flex-1">
                      <BotaoSeda titulo="Eu pago" contorno onPress={() => decidir(semDono.id, 'eu')} />
                    </View>
                    <View className="flex-1">
                      <BotaoSeda titulo="Meio a meio" contorno onPress={() => decidir(semDono.id, 'meio')} />
                    </View>
                  </View>
                </>
              ) : null}
              <BotaoSeda titulo="Chamar quem mora comigo" contorno={foco === 'dinheiro'} onPress={() => void chamar()} disabled={!link} />
              <Texto estilo="detalhe" tom="suave">
                {foco === 'dinheiro'
                  ? 'A outra pessoa entra na casa. O seu check-up e as suas dívidas ficam só com você.'
                  : foco === 'contas' && criada.contas.length
                    ? 'A outra pessoa entra já vendo as contas da casa.'
                    : 'A outra pessoa entra já vendo o que vocês combinaram.'}
              </Texto>
            </View>
          </CartaoVidro>
        )}
      </View>
    );
    rodape = (
      <>
        <BotaoSeda titulo="Ir para o Hoje" contorno={!sozinho || foco === 'dinheiro'} onPress={() => void terminar()} />
        {foco === 'dinheiro' ? null : (
          <Texto estilo="detalhe" tom="suave" className="mt-3 text-center">
            Cor, avisos e o presente de 14 dias aparecem depois, no Hoje.
          </Texto>
        )}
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
    titulo = `${quem ? `Oi, ${quem}! ` : 'Oi! '}O que ${sozinho ? 'você quer' : 'vocês querem'} resolver primeiro?`;
    corpo = (
      <View className="gap-3">
        {temNome ? null : (
          <Campo rotulo="Como quer ser chamado(a)" value={apelido} onChangeText={t => (setApelido(t), setErro(null))} maxLength={20} autoCapitalize="words" erro={erroDo('apelido')} />
        )}
        <View accessibilityRole="radiogroup" className="gap-2">
          {FOCOS.map(([v, l, junto, so]) => (
            <Opcao key={v} icone={IC_FOCO[v]} titulo={l} sub={sozinho ? so : junto} sel={foco === v} aoTocar={() => setFoco(v)} />
          ))}
        </View>
        {foco === 'contas' ? (
          <View>
            <Texto className="mb-2 mt-2 font-semi">{sozinho ? 'Quais contas você tem?' : 'Quais contas a casa tem?'}</Texto>
            <Campo rotulo="Escreva do seu jeito, ou toque abaixo" value={textoContas} onChangeText={setTextoContas} placeholder="luz 180 dia 10, internet 120 dia 15" />
            <Fichas rotulo="Contas comuns" opcoes={CONTAS_PRONTAS.map(c => [c, c] as [string, string])} valores={fichasContas} aoTocar={c => setFichasContas(L => alternar(L, c))} />
          </View>
        ) : foco === 'dinheiro' ? (
          <View>
            <Texto className="mb-2 mt-2 font-semi">{PERGUNTAS[0].titulo}</Texto>
            <Fichas rotulo="O que você mais quer agora" opcoes={OBJETIVOS.map(o => [o.v, o.titulo] as [string, string])} valor={objetivo} aoTocar={setObjetivo} />
            <Texto estilo="detalhe" tom="suave" className="mt-2">
              {`Com os ${PRESENTE_DIAS} dias de Plus de presente, o Homya monta o seu plano a partir disso.`}
            </Texto>
          </View>
        ) : foco === 'tarefas' ? (
          <View>
            <Texto className="mb-2 mt-2 font-semi">Quais tarefas a casa tem?</Texto>
            <Fichas rotulo="Tarefas comuns" opcoes={TAREFAS_PRONTAS.map(t => [t.id, t.titulo] as [string, string])} valores={fichasTarefas} aoTocar={t => setFichasTarefas(L => alternar(L, t))} />
            <Texto estilo="detalhe" tom="suave" className="mt-2">
              {sozinho ? 'Os dias e o horário você troca depois, em Casa.' : 'Começa com você; quem entrar na casa entra na vez. Dias e horário você troca depois.'}
            </Texto>
          </View>
        ) : (
          <View>
            <Texto className="mb-2 mt-2 font-semi">O que falta comprar?</Texto>
            <Campo rotulo="Escreva do seu jeito, ou toque abaixo" value={textoCompras} onChangeText={setTextoCompras} placeholder="leite, pão, café" />
            <Fichas rotulo="Itens comuns" opcoes={CINCO.map(c => [c, c] as [string, string])} valores={fichasCompras} aoTocar={c => setFichasCompras(L => alternar(L, c))} />
          </View>
        )}
      </View>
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
