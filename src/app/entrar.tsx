/* Entrar com o cadastro de hoje (o mesmo do homya.app): Apple e Google num toque, no alto, ou e-mail e senha. No visual
   Suave (Gus, 01/11), como o Hoje: a luz do alto atrás da marca, o título com "Homya" na cor do nome, os dois botões de um
   toque em pílulas cinza-claras (a Apple primeiro, como ela pede; no iPhone, o botão da própria Apple), a Divisoria
   "ou com e-mail" e os campos direto no fundo, sem caixa (rótulos sempre à vista, erro embaixo do campo).
   Criar ou entrar (Gus 02/11: quem nunca usou achava que "Entrar" era o cadastro e era barrado): o segmentado no alto,
   Criar cadastro · Já tenho cadastro, abre em Criar para quem nunca entrou neste aparelho (`JA_ENTROU`); o erro que é do
   outro caminho oferece o outro com o mesmo e-mail; criado com confirmação de e-mail, a tela vira "Confira o seu e-mail".
   Homya Seda (lote 8, Gus 04/12/2026, prints v38-entrada): a primeira tela é a chamada "A casa em ordem. Peça e o Homya monta.",
   um exemplo do que a IA faz (saiu com a abertura v2) e só Apple, Google e "Entrar com e-mail"; o formulário de e-mail
   abre depois do toque, com o Criar · Já tenho em abas sublinhadas e o fundo com a luz da Seda.
   Boas-vindas inspiradas no Bevel (Gus, 05/12/2026): antes, uma vez por aparelho, a Abertura (cinco cartões: tarefas, contas,
   compras, orçamento e a IA); o exemplo da IA foi para o último cartão, e aqui fica a promessa "Os dados da casa são da casa".
   Abertura v2 (Gus, 10/12/2026, print 16-abertura-v2): a primeira tela daqui é a 5ª da história, o fechamento: "homya.", "A casa em ordem.
   A cabeça mais leve.", o cartão do que a pessoa ganha (o básico de graça e 14 dias de Plus), Apple, Google e "Continuar com e-mail" e,
   embaixo, as três promessas curtas (o seu fica com você, sem anúncios, leve ou apague tudo) e os termos.
   Entrada em 3 telas (Gus 12/12/2026, P0 da avaliação, print e1-entrada-1, DEC-M-104): a Abertura de cinco cartões saiu; esta é a
   1ª das 3 telas: "Adeus cobrança no grupo da casa", o que o Homya faz numa frase, Apple, Google, e-mail e "Entrar com o código"
   (o código fica guardado até as boas-vindas, que já abrem em "entrar na casa").
   Vender o Plus com a Finanças (Gus 12/12/2026 11:42, print v1-abertura): no alto, dois cartões de exemplo (a luz paga e o Seu plano com o
   mês livre das dívidas, marcado Plus; CartoesDaEntrada) e, na frase de baixo, o dinheiro do mês com um plano.
   Vender o Homya pelo que se conecta (Gus 13/12/2026, DEC-M-142, print v3 entrada-a-primeira-tela): no alto, quatro perguntas do dia a
   dia com a resposta (CartoesDaEntrada: a luz paga, a vez da louça, quanto sobra no mês, o jantar que vira a lista); o título volta a ser
   a linha da marca, "A casa em ordem. A cabeça mais leve.", e a frase diz o que o app faz para quem nunca o viu.
   A cena e a folha (Marcel, 31/12/2026, DEC-M-264): o alto é a cena verde dos prints das lojas (FundoCena, CenaDaEntrada: a pergunta do
   grupo da casa e o Homya respondendo) e os botões ficam numa folha que sobe de baixo, sempre à vista. O e-mail e o código viram dois
   links lado a lado. No site, embaixo da folha, SobreOHomya explica o app para quem chega sem conhecer (o Google confere isso para
   mostrar "Homya" na janela de login); no computador, a cena fica à esquerda e a folha à direita. */
import { useCallback, useEffect, useRef, useState, type ComponentRef } from 'react';
import * as AppleAuthentication from 'expo-apple-authentication';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { useComputador } from '@/tema/largura';
import { ChevronDown, KeyRound, Mail } from 'lucide-react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Captcha } from '@/components/Captcha';
import { fraseDoCaptcha } from '@/components/captcha-comum';
import { abrirPrivacidade, abrirTermos } from '@/components/eu/Conta';
import { AbasSeda, Botao, Campo, FundoCena, MarcaApple, MarcaGoogle, Texto, type CampoRef } from '@/components/ui';
import { MarcaHomya } from '@/components/entrada/Abertura';
import { CenaDaEntrada } from '@/components/entrada/CenaDaEntrada';
import { SobreOHomya } from '@/components/entrada/SobreOHomya';
import { guardarConvite } from '@/dados/conviteLink';
import { BotaoGoogleWeb } from '@/components/entrada/BotaoGoogleWeb';
import { loginDiretoNaWeb, prepararAppleNaWeb } from '@/dados/entrarWeb';
import { appleNoAparelho, entrarComApple, entrarComGoogle, entrarComSenha, esqueciSenha, JA_ENTROU, type Desvio } from '@/dados/entrar';
import { ler } from '@/lib/guardado';
import { configurado } from '@/dados/supabase';
import { corDaBarraDoSistema, useSeda, useTema } from '@/tema/TemaProvider';
import { CENA_SEDA, ESPACO_SEDA, RAIO_SEDA } from '@/tema/seda';
import { FONTE } from '@/tema/tokens';
import { tam } from '@/tema/escala';

type Modo = 'entrar' | 'criar';
const emailOk = (e: string) => /^\S+@\S+\.\S+$/.test(e.trim());
/* na web a marca se lê na hora (sem a tela trocar de Criar para Entrar depois de aberta); no celular, logo depois */
const jaEntrouNaWeb = () => {
  try {
    return Platform.OS === 'web' && !!globalThis.localStorage?.getItem(JA_ENTROU);
  } catch {
    return false;
  }
};

export default function Entrar() {
  const insets = useSafeAreaInsets();
  /* no computador o entrar fica numa coluna no meio (src/tema/largura.ts) */
  const computador = useComputador();
  const { height: alturaDaJanela, width: larguraDaJanela } = useWindowDimensions();
  const { modo: tema } = useTema();
  const { cores } = useSeda();
  const cena = CENA_SEDA[tema];
  /* a primeira tela só tem os botões de um toque; o e-mail abre o formulário (volta com Voltar) */
  const [comEmail, setComEmail] = useState(false);
  const [modo, setModoBruto] = useState<Modo>(() => (jaEntrouNaWeb() ? 'entrar' : 'criar'));
  const escolheu = useRef(false);
  const [verSenha, setVerSenha] = useState(false);
  const [desvio, setDesvio] = useState<Desvio | undefined>();
  const [confirmar, setConfirmar] = useState(false);
  const [email, setEmail] = useState('');
  const [senha, setSenha] = useState('');
  const [captcha, setCaptcha] = useState('');
  const [erroCaptcha, setErroCaptcha] = useState('');
  const [vezCaptcha, setVezCaptcha] = useState(0);
  /* o erro do teste de robô só aparece depois do primeiro toque em Entrar (curadoria 01/11): antes, a pessoa via um erro sem
     ter feito nada */
  const [tentou, setTentou] = useState(false);
  const [erro, setErro] = useState<{
    email?: string;
    senha?: string;
    geral?: string;
    social?: string;
  }>({});
  const [aviso, setAviso] = useState('');
  const [enviando, setEnviando] = useState<'' | 'senha' | 'apple' | 'google' | 'esqueci'>('');
  const rolagem = useRef<ComponentRef<typeof ScrollView>>(null);
  const ondeSobre = useRef(0);
  const senhaRef = useRef<CampoRef>(null);
  /* quem já entrou neste aparelho abre em "Já tenho cadastro" */
  useEffect(() => {
    ler(JA_ENTROU, 0).then(ja => {
      if (ja && Platform.OS !== 'web' && !escolheu.current) setModoBruto('entrar');
    });
  }, []);
  /* "Entrar com o código" (print e1): o código fica guardado e as boas-vindas abrem na casa dele */
  const [comCodigo, setComCodigo] = useState(false);
  const [codigo, setCodigo] = useState('');
  const mudarCodigo = (t: string) => {
    const c = t.replace(/[^A-Za-z0-9]/g, '').toUpperCase().slice(0, 9);
    setCodigo(c);
    void guardarConvite(c.length >= 4 ? c : null);
  };
  /* trocar de caminho guarda o e-mail e a senha e limpa os erros */
  const setModo = (m: Modo) => {
    escolheu.current = true;
    setErro({});
    setAviso('');
    setDesvio(undefined);
    setModoBruto(m);
  };
  const aoCaptcha = useCallback((t: string) => setCaptcha(t), []);
  const aoErroCaptcha = useCallback((c: string) => setErroCaptcha(c), []);
  /* o token vale uma tentativa: depois de cada envio, um teste novo (a key nova remonta o Captcha) */
  const novoCaptcha = () => {
    setCaptcha('');
    setErroCaptcha('');
    setVezCaptcha(v => v + 1);
  };

  const confere = () => {
    setTentou(true);
    const e: typeof erro = {};
    if (!emailOk(email)) e.email = 'Escreva o e-mail inteiro, como nome@exemplo.com.';
    if (senha.length < 6) e.senha = modo === 'criar' ? 'Crie uma senha com pelo menos 6 letras ou números.' : 'A senha tem pelo menos 6 caracteres.';
    if (!e.email && !e.senha && !captcha && !erroCaptcha) e.geral = 'Confirme que você não é um robô, logo acima.';
    setErro(e);
    return !e.email && !e.senha && !e.geral;
  };

  const enviar = async () => {
    escolheu.current = true;
    setAviso('');
    setDesvio(undefined);
    if (!confere()) return;
    setEnviando('senha');
    const r = await entrarComSenha(modo, email.trim(), senha, captcha || undefined);
    setEnviando('');
    novoCaptcha();
    if (r.erro) setErro({ geral: r.erro });
    setDesvio(r.desvio);
    if (r.confirmar) setConfirmar(true);
  };

  const esqueci = async () => {
    setAviso('');
    setTentou(true);
    if (!emailOk(email))
      return setErro({
        email: 'Escreva o seu e-mail para receber o link de nova senha.',
      });
    setEnviando('esqueci');
    const r = await esqueciSenha(email.trim(), captcha || undefined);
    setEnviando('');
    novoCaptcha();
    if (r.erro) setErro({ geral: r.erro });
    else setAviso('Se houver um cadastro com esse e-mail, você receberá um link. Abra no mesmo aparelho e navegador para criar uma nova senha.');
  };

  // a janelinha da Apple só abre no mesmo toque: o script e o nonce ficam prontos assim que a tela abre
  useEffect(() => {
    if (Platform.OS === 'web' && loginDiretoNaWeb()) prepararAppleNaWeb().catch(() => {});
  }, []);

  const umToque = async (qual: 'apple' | 'google') => {
    setErro({});
    setAviso('');
    setEnviando(qual);
    const r = await (qual === 'apple' ? entrarComApple() : entrarComGoogle());
    setEnviando('');
    if (r.erro) setErro({ social: r.erro });
  };

  /* na web do celular, a barra do navegador continua o verde da cena; ao sair daqui, volta a cor do tema */
  useEffect(() => {
    if (Platform.OS !== 'web' || computador) return;
    corDaBarraDoSistema(cena.de, 'escuro');
    return () => corDaBarraDoSistema(cores.fundo, tema);
  }, [cena.de, computador, cores.fundo, tema]);

  /* o formulário de e-mail e o "Confira o seu e-mail" trocam o título; a cena de exemplos sai para o teclado caber */
  const noFormulario = comEmail || confirmar;
  const tituloDaFolha = confirmar ? 'Confira o seu e-mail' : comEmail ? (modo === 'entrar' ? 'Entre no seu Homya' : 'Crie o seu Homya') : 'Entre ou crie a sua conta';
  const fraseDaFolha = confirmar
    ? `Enviamos um link para ${email.trim()}. Abra o link e o seu cadastro fica pronto.`
    : comEmail && modo === 'entrar'
      ? 'Que bom ver você de novo.'
      : 'Grátis, em menos de um minuto.';
  const chamada = [s.chamada, computador ? [s.chamadaGrande, larguraDaJanela < 1280 && s.chamadaMedia] : (alturaDaJanela < 700 || larguraDaJanela < 360) && s.chamadaBaixa, { color: cena.texto }];

  return (
    <KeyboardAvoidingView behavior="padding" style={[s.tela, { backgroundColor: computador ? cores.fundo : cena.de }]}>
      <StatusBar style="light" />
      <ScrollView ref={rolagem} keyboardShouldPersistTaps="handled" bounces={false} contentContainerStyle={s.rolagem}>
        <View style={[s.primeira, computador && s.lado, { minHeight: computador ? Math.max(720, alturaDaJanela) : alturaDaJanela }, Platform.OS !== 'web' && s.inteira]}>
          <FundoCena modo={tema} />
          <View style={[s.cena, computador && s.cenaLarga, { paddingTop: insets.top + (computador ? tam(48) : tam(8)) }, noFormulario && !computador && s.cenaCurta]}>
            <View style={s.alto}>
              <MarcaHomya cor={cena.texto} ponto={cena.textoSuave} />
              {Platform.OS === 'web' && !noFormulario ? (
                <Pressable accessibilityRole="button" onPress={() => rolagem.current?.scrollTo({ y: ondeSobre.current, animated: true })} style={s.conheca}>
                  <Text style={[s.conhecaTexto, { color: cena.texto }]}>O que é o Homya</Text>
                  <ChevronDown size={tam(20)} color={cena.texto} strokeWidth={2} />
                </Pressable>
              ) : null}
            </View>
            {noFormulario && !computador ? (
              <>
                <Text style={[chamada, s.chamadaCurta]} accessibilityRole="header">
                  {tituloDaFolha}
                </Text>
                <Text style={[s.frase, { color: cena.textoSuave }]}>{fraseDaFolha}</Text>
              </>
            ) : (
              <>
                <View style={computador && s.meio}>
                  <Text style={chamada} accessibilityRole="header">
                    A casa combinada.{'\n'}
                    <Text style={{ color: cena.textoSuave }}>Sem ninguém{'\n'}precisar cobrar.</Text>
                  </Text>
                  <Text style={[s.frase, computador && s.fraseGrande, { color: cena.textoSuave }]}>
                    As contas, as tarefas e as compras de quem mora junto, num app{'\u00a0'}só.
                  </Text>
                  {computador ? <CenaDaEntrada modo={tema} grande /> : null}
                </View>
                {computador ? null : <CenaDaEntrada modo={tema} />}
              </>
            )}
          </View>
          <View
            style={[
              s.folha,
              { backgroundColor: cores.fundo, paddingBottom: Platform.OS === 'web' ? tam(24) : insets.bottom + tam(16) },
              noFormulario && !computador && s.folhaCheia,
              computador && s.folhaLarga,
            ]}>
            <View style={s.coluna}>
            {computador ? (
              <View className="mb-6">
                <Text style={[s.tituloDaFolha, { color: cores.texto }]} accessibilityRole="header">
                  {tituloDaFolha}
                </Text>
                <Texto estilo="corpo" tom="suave" className="mt-2">
                  {fraseDaFolha}
                </Texto>
              </View>
            ) : null}
        {confirmar ? (
          <View>
            <Botao titulo="Já confirmei, entrar" onPress={() => (setConfirmar(false), setModo('entrar'))} />
            <Botao titulo="Usar outro e-mail" tipo="texto" onPress={() => (setConfirmar(false), setEmail(''), setSenha(''))} className="mt-1" />
            <Texto estilo="detalhe" tom="suave" className="mt-4 text-center">
              Não chegou? Veja no lixo eletrônico ou spam.
            </Texto>
          </View>
        ) : (
          <>
            {comEmail ? (
            <View className="mb-6">
              <AbasSeda
                rotulo="Criar cadastro ou entrar"
                opcoes={[
                  ['criar', 'Criar cadastro'],
                  ['entrar', 'Já tenho cadastro'],
                ]}
                valor={modo}
                aoMudar={setModo}
                acao={{
                  titulo: 'Voltar',
                  /* o teste some com o formulário: o token velho não vale na volta (Codex, #359) */
                  aoTocar: () => {
                    novoCaptcha();
                    setComEmail(false);
                  },
                }}
              />
            </View>
            ) : null}
            {!configurado ? (
              <Texto estilo="detalhe" tom="atrasado" className="mb-4">
                Falta o arquivo .env com o endereço do Supabase. Veja o LEIA-ME.
              </Texto>
            ) : null}
            {!comEmail ? (
            <>
            {appleNoAparelho ? (
              <AppleAuthentication.AppleAuthenticationButton
                buttonType={AppleAuthentication.AppleAuthenticationButtonType.CONTINUE}
                buttonStyle={
                  tema === 'escuro' ? AppleAuthentication.AppleAuthenticationButtonStyle.WHITE : AppleAuthentication.AppleAuthenticationButtonStyle.BLACK
                }
                cornerRadius={RAIO_SEDA.botao}
                onPress={() => umToque('apple')}
                style={{
                  height: 50,
                  marginBottom: 12,
                  opacity: enviando === 'apple' ? 0.5 : 1,
                }}
              />
            ) : (
              <Botao
                titulo="Continuar com a Apple"
                marca={<MarcaApple noBotaoCheio />}
                onPress={() => umToque('apple')}
                enviando={enviando === 'apple'}
                className="mb-3"
              />
            )}
            {Platform.OS === 'web' && loginDiretoNaWeb() ? (
              /* no site, o botão oficial do Google, que entra sem passar pelo endereço do Supabase (Gus 12/12/2026) */
              <BotaoGoogleWeb
                escuro={tema === 'escuro'}
                aoComecar={() => {
                  setErro({});
                  setEnviando('google');
                }}
                aoTerminar={r => {
                  setEnviando('');
                  if (r.erro) setErro({ social: r.erro });
                }}
                reserva={<Botao titulo="Continuar com Google" tipo="suave" className="border border-border" marca={<MarcaGoogle />} onPress={() => umToque('google')} enviando={enviando === 'google'} />}
              />
            ) : (
              <Botao titulo="Continuar com Google" tipo="suave" className="border border-border" marca={<MarcaGoogle />} onPress={() => umToque('google')} enviando={enviando === 'google'} />
            )}
            {erro.social ? (
              <Texto estilo="detalhe" tom="atrasado" className="mt-3" accessibilityLiveRegion="polite">
                {erro.social}
              </Texto>
            ) : null}
            {comCodigo ? (
              <View className="mt-4 w-full">
                <Campo
                  rotulo="Código do convite"
                  placeholder="ABC123"
                  value={codigo}
                  onChangeText={mudarCodigo}
                  autoCapitalize="characters"
                  autoCorrect={false}
                  maxLength={9}
                  autoFocus
                />
                <Texto estilo="detalhe" tom="suave" className="-mt-2">
                  Agora entre com a Apple, o Google ou o e-mail: você já cai na casa de quem te chamou.
                </Texto>
              </View>
            ) : null}
            <View style={s.outros}>
              <Botao titulo="Usar e-mail" tipo="texto" pequeno icone={Mail} onPress={() => setComEmail(true)} />
              {comCodigo ? null : <Botao titulo="Tenho um convite" tipo="texto" pequeno icone={KeyRound} onPress={() => setComCodigo(true)} accessibilityHint="Para entrar na casa de quem te chamou" />}
            </View>
            </>
            ) : (
            <View className="mb-6">
              <Campo
                rotulo="E-mail"
                value={email}
                onChangeText={setEmail}
                autoCapitalize="none"
                autoComplete="email"
                keyboardType="email-address"
                textContentType="emailAddress"
                returnKeyType="next"
                onSubmitEditing={() => senhaRef.current?.focus()}
                erro={erro.email}
              />
              <Campo
                ref={senhaRef}
                rotulo="Senha"
                value={senha}
                onChangeText={setSenha}
                secureTextEntry={!verSenha}
                autoComplete={modo === 'entrar' ? 'current-password' : 'new-password'}
                textContentType={modo === 'entrar' ? 'password' : 'newPassword'}
                returnKeyType="go"
                onSubmitEditing={enviar}
                erro={erro.senha}
                dica={modo === 'criar' ? 'Pelo menos 6 letras ou números.' : undefined}
                direita={
                  <Botao
                    titulo={verSenha ? 'Esconder' : 'Mostrar'}
                    tipo="texto"
                    pequeno
                    onPress={() => setVerSenha(v => !v)}
                    accessibilityLabel={verSenha ? 'Esconder a senha' : 'Mostrar a senha'}
                  />
                }
              />
              <Captcha key={vezCaptcha} aoResolver={aoCaptcha} aoErro={aoErroCaptcha} />
              {erroCaptcha && tentou ? (
                <View className="-mt-2 mb-3">
                  <Texto estilo="detalhe" tom="atrasado" accessibilityLiveRegion="polite">
                    {fraseDoCaptcha(erroCaptcha)}
                  </Texto>
                  {erroCaptcha.startsWith('1102') ? null : <Botao titulo="Tentar de novo" tipo="texto" onPress={novoCaptcha} className="self-start" />}
                </View>
              ) : null}
              {erro.geral ? (
                <Texto estilo="detalhe" tom="atrasado" className="mb-3" accessibilityLiveRegion="polite">
                  {erro.geral}
                </Texto>
              ) : null}
              {desvio ? (
                <Botao
                  titulo={desvio === 'criar' ? 'Criar cadastro com este e-mail' : 'Entrar com este e-mail'}
                  tipo="suave"
                  onPress={() => setModo(desvio)}
                  className="mb-3"
                />
              ) : null}
              {aviso ? (
                <Texto estilo="detalhe" tom="feito" className="mb-3" accessibilityLiveRegion="polite">
                  {aviso}
                </Texto>
              ) : null}
              <Botao titulo={modo === 'entrar' ? 'Entrar' : 'Criar cadastro'} onPress={enviar} enviando={enviando === 'senha'} />
              {modo === 'entrar' ? <Botao titulo="Esqueci a senha" tipo="texto" onPress={esqueci} enviando={enviando === 'esqueci'} className="mt-1" /> : null}
            </View>
            )}
            {modo === 'criar' || !comEmail ? (
              <Texto estilo="detalhe" tom="suave" className="mt-1 text-center">
                Ao continuar, você aceita os{' '}
                <Texto estilo="detalhe" className="font-media text-primary" accessibilityRole="link" onPress={abrirTermos}>
                  Termos de uso
                </Texto>{' '}
                e a{' '}
                <Texto estilo="detalhe" className="font-media text-primary" accessibilityRole="link" onPress={abrirPrivacidade}>
                  Privacidade
                </Texto>
                .
              </Texto>
            ) : null}
          </>
        )}
            </View>
          </View>
        </View>
        {Platform.OS === 'web' ? (
          <View style={[s.sobre, { backgroundColor: cores.fundo }]} onLayout={e => (ondeSobre.current = e.nativeEvent.layout.y)}>
            <SobreOHomya largo={computador} />
          </View>
        ) : null}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const s = StyleSheet.create({
  tela: { flex: 1 },
  rolagem: { flexGrow: 1 },
  primeira: { overflow: 'hidden' },
  inteira: { flexGrow: 1, minHeight: 0 },
  lado: { flexDirection: 'row' },
  cena: { flexGrow: 1, paddingHorizontal: tam(24), paddingBottom: tam(12) },
  cenaLarga: { flex: 1, paddingHorizontal: tam(72), paddingBottom: tam(56) },
  cenaCurta: { flexGrow: 0, paddingBottom: tam(28) },
  /* no computador, a marca fica no alto e a mensagem com a cena, no meio da altura */
  meio: { flex: 1, justifyContent: 'center', width: '100%', maxWidth: 560, alignSelf: 'center', gap: ESPACO_SEDA[4] },
  alto: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', minHeight: ESPACO_SEDA.toque },
  conheca: { flexDirection: 'row', alignItems: 'center', gap: ESPACO_SEDA[1], minHeight: ESPACO_SEDA.toque },
  conhecaTexto: { fontFamily: FONTE.media, fontSize: tam(17), lineHeight: tam(22) },
  chamada: { fontFamily: FONTE.semi, fontSize: tam(44), lineHeight: tam(47), letterSpacing: -tam(1.6), marginTop: tam(16) },
  /* celular baixo ou estreito (iPhone SE, Fold dobrado): o título diminui para os exemplos caberem */
  chamadaBaixa: { fontSize: tam(36), lineHeight: tam(39), letterSpacing: -tam(1.2), marginTop: tam(4) },
  chamadaGrande: { fontSize: tam(64), lineHeight: tam(68), letterSpacing: -tam(2.4), marginTop: 0 },
  chamadaMedia: { fontSize: tam(50), lineHeight: tam(54), letterSpacing: -tam(1.8) },
  chamadaCurta: { fontSize: tam(32), lineHeight: tam(38) },
  frase: { fontFamily: FONTE.regular, fontSize: tam(18), lineHeight: tam(25), marginTop: ESPACO_SEDA[2] },
  fraseGrande: { fontSize: tam(22), lineHeight: tam(31), marginBottom: ESPACO_SEDA[6], maxWidth: 440 },
  folha: { borderTopLeftRadius: 28, borderTopRightRadius: 28, paddingHorizontal: tam(24), paddingTop: tam(28) },
  folhaCheia: { flexGrow: 1 },
  folhaLarga: { width: 440, marginRight: tam(72), alignSelf: 'center', borderRadius: 28, paddingHorizontal: tam(44), paddingTop: tam(44), paddingBottom: tam(36) },
  coluna: { width: '100%', maxWidth: 420, alignSelf: 'center' },
  tituloDaFolha: { fontFamily: FONTE.semi, fontSize: tam(30), lineHeight: tam(36), letterSpacing: -tam(0.8) },
  outros: { flexDirection: 'row', justifyContent: 'center', flexWrap: 'wrap', marginTop: ESPACO_SEDA[2] },
  sobre: { paddingHorizontal: tam(24) },
});
