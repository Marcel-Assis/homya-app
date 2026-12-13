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
   Vender o Homya pelo que se conecta (Gus 13/12/2026, DEC-M-140, print v3 entrada-a-primeira-tela): no alto, quatro perguntas do dia a
   dia com a resposta (CartoesDaEntrada: a luz paga, a vez da louça, quanto sobra no mês, o jantar que vira a lista); o título volta a ser
   a linha da marca, "A casa em ordem. A cabeça mais leve.", e a frase diz o que o app faz para quem nunca o viu. */
import { useCallback, useEffect, useRef, useState } from 'react';
import * as AppleAuthentication from 'expo-apple-authentication';
import { KeyboardAvoidingView, Platform, ScrollView, View, useWindowDimensions } from 'react-native';
import { LARGURA_DA_ENTRADA, useComputador } from '@/tema/largura';
import { KeyRound, Mail } from 'lucide-react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Captcha } from '@/components/Captcha';
import { fraseDoCaptcha } from '@/components/captcha-comum';
import { Logo } from '@/components/Logo';
import { abrirPrivacidade, abrirTermos } from '@/components/eu/Conta';
import { AbasSeda, Botao, Campo, FundoLuz, MarcaApple, MarcaGoogle, Texto, type CampoRef } from '@/components/ui';
import { MarcaHomya } from '@/components/entrada/Abertura';
import { CartoesDaEntrada } from '@/components/entrada/CartoesDaEntrada';
import { guardarConvite } from '@/dados/conviteLink';
import { BotaoGoogleWeb } from '@/components/entrada/BotaoGoogleWeb';
import { loginDiretoNaWeb, prepararAppleNaWeb } from '@/dados/entrarWeb';
import { appleNoAparelho, entrarComApple, entrarComGoogle, entrarComSenha, esqueciSenha, JA_ENTROU, type Desvio } from '@/dados/entrar';
import { ler } from '@/lib/guardado';
import { configurado } from '@/dados/supabase';
import { useTema } from '@/tema/TemaProvider';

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
  const { width: janela } = useWindowDimensions();
  const { modo: tema, corDaCasa } = useTema();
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

  return (
    <KeyboardAvoidingView behavior="padding" className="flex-1 bg-background">
      <FundoLuz modo={tema} cor={corDaCasa} />
      <ScrollView
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{
          paddingTop: insets.top + (comEmail || confirmar ? 48 : 12),
          paddingBottom: insets.bottom + 32,
          paddingHorizontal: computador ? Math.max(16, (janela - LARGURA_DA_ENTRADA) / 2) : 16,
          flexGrow: 1,
        }}>
        {!confirmar && !comEmail ? (
          <View className="mb-6 flex-1">
            <View className="mt-6">
              <CartoesDaEntrada />
            </View>
            <View className="min-h-8 flex-1" />
            <MarcaHomya />
            {/* a 1ª das 3 telas da entrada (DEC-M-140, print v3): a linha da marca e o que o Homya faz, para quem nunca viu o app */}
            <Texto estilo="chamada" className="mt-6" accessibilityRole="header">
              A casa em ordem.{'\n'}
              <Texto estilo="chamada" tom="suave">
                A cabeça mais leve.
              </Texto>
            </Texto>
            <Texto estilo="corpo" tom="suave" className="mt-3">
              Um app para quem mora junto organizar as contas, as tarefas e as compras. O que um anota, o outro já vê.
            </Texto>
          </View>
        ) : (
          <View className="mb-8">
            <Logo tamanho={36} />
            <Texto estilo="chamada" className="mt-8" accessibilityRole="header">
              {confirmar ? 'Confira o seu e-mail' : modo === 'entrar' ? 'Entre no seu Homya' : 'Crie o seu Homya'}
            </Texto>
            <Texto estilo="corpo" tom="suave" className="mt-2">
              {confirmar
                ? `Enviamos um link para ${email.trim()}. Abra o link e o seu cadastro fica pronto.`
                : modo === 'criar'
                  ? 'Grátis, em menos de um minuto.'
                  : 'Que bom ver você de novo.'}
            </Texto>
          </View>
        )}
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
                cornerRadius={25}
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
                reserva={<Botao titulo="Continuar com Google" tipo="suave" marca={<MarcaGoogle />} onPress={() => umToque('google')} enviando={enviando === 'google'} />}
              />
            ) : (
              <Botao titulo="Continuar com Google" tipo="suave" marca={<MarcaGoogle />} onPress={() => umToque('google')} enviando={enviando === 'google'} />
            )}
            {erro.social ? (
              <Texto estilo="detalhe" tom="atrasado" className="mt-3" accessibilityLiveRegion="polite">
                {erro.social}
              </Texto>
            ) : null}
            <Botao titulo="Continuar com e-mail" tipo="suave" icone={Mail} onPress={() => setComEmail(true)} className="mt-3" />
            <View className="mt-4 items-center">
              {comCodigo ? (
                <View className="w-full">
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
              ) : (
                <Botao titulo="Recebeu um convite? Entrar com o código" tipo="texto" icone={KeyRound} onPress={() => setComCodigo(true)} />
              )}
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
              <Texto estilo="detalhe" tom="suave" className="mt-4 text-center">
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
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
