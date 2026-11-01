/* Entrar com o cadastro de hoje (o mesmo do homya.app): Apple e Google num toque, no alto, ou e-mail e senha. O sol da
   marca ao fundo, a marca e o título fino, os dois botões de um toque (a Apple primeiro, como ela pede; no iPhone, o
   botão da própria Apple), "ou com e-mail" e o formulário numa caixa de vidro (rótulos sempre à vista, erro embaixo
   do campo) e, no fim, o link para criar o cadastro, como no design aprovado pelo Gus em 21/10. */
import { useCallback, useRef, useState } from 'react';
import * as AppleAuthentication from 'expo-apple-authentication';
import { KeyboardAvoidingView, Platform, ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Captcha } from '@/components/Captcha';
import { fraseDoCaptcha } from '@/components/captcha-comum';
import { Logo } from '@/components/Logo';
import { Botao, Campo, MarcaApple, MarcaGoogle, Sol, Texto, type CampoRef } from '@/components/ui';
import { appleNoAparelho, entrarComApple, entrarComGoogle, entrarComSenha, esqueciSenha } from '@/dados/entrar';
import { configurado } from '@/dados/supabase';
import { useTema } from '@/tema/TemaProvider';

type Modo = 'entrar' | 'criar';
const emailOk = (e: string) => /^\S+@\S+\.\S+$/.test(e.trim());

export default function Entrar() {
  const insets = useSafeAreaInsets();
  const { modo: tema } = useTema();
  const [modo, setModo] = useState<Modo>('entrar');
  const [email, setEmail] = useState('');
  const [senha, setSenha] = useState('');
  const [captcha, setCaptcha] = useState('');
  const [erroCaptcha, setErroCaptcha] = useState('');
  const [vezCaptcha, setVezCaptcha] = useState(0);
  /* o erro do teste de robô só aparece depois do primeiro toque em Entrar (curadoria 01/11): antes, a pessoa via um erro sem
     ter feito nada */
  const [tentou, setTentou] = useState(false);
  const [erro, setErro] = useState<{ email?: string; senha?: string; geral?: string; social?: string }>({});
  const [aviso, setAviso] = useState('');
  const [enviando, setEnviando] = useState<'' | 'senha' | 'apple' | 'google' | 'esqueci'>('');
  const senhaRef = useRef<CampoRef>(null);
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
    if (senha.length < 6) e.senha = 'A senha tem pelo menos 6 caracteres.';
    if (!e.email && !e.senha && !captcha && !erroCaptcha) e.geral = 'Confirme que você não é um robô, logo acima.';
    setErro(e);
    return !e.email && !e.senha && !e.geral;
  };

  const enviar = async () => {
    setAviso('');
    if (!confere()) return;
    setEnviando('senha');
    const r = await entrarComSenha(modo, email.trim(), senha, captcha || undefined);
    setEnviando('');
    novoCaptcha();
    if (r.erro) setErro({ geral: r.erro });
    if (r.aviso) setAviso(r.aviso);
  };

  const esqueci = async () => {
    setAviso('');
    setTentou(true);
    if (!emailOk(email)) return setErro({ email: 'Escreva o seu e-mail para receber o link de nova senha.' });
    setEnviando('esqueci');
    const r = await esqueciSenha(email.trim(), captcha || undefined);
    setEnviando('');
    novoCaptcha();
    if (r.erro) setErro({ geral: r.erro });
    else setAviso('Enviamos um link para criar uma senha nova. Abra o e-mail e volte para entrar.');
  };

  const umToque = async (qual: 'apple' | 'google') => {
    setErro({});
    setAviso('');
    setEnviando(qual);
    const r = await (qual === 'apple' ? entrarComApple() : entrarComGoogle());
    setEnviando('');
    if (r.erro) setErro({ social: r.erro });
  };

  return (
    <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} className="flex-1 bg-background">
      <Sol forma="tela" />
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ paddingTop: insets.top + 64, paddingBottom: insets.bottom + 24, paddingHorizontal: 16 }}>
        <View className="mb-8">
          <Logo tamanho={40} />
          <Texto estilo="chamada" className="mt-8" accessibilityRole="header">
            {modo === 'entrar' ? 'Entre no seu' : 'Crie o seu'}{'\n'}
            <Texto estilo="chamada" className="font-semi">
              Homya.
            </Texto>
          </Texto>
          <Texto estilo="detalhe" tom="suave" className="mt-2">
            Sua vida e a da sua casa, em dia.
          </Texto>
        </View>
        {!configurado ? (
          <Texto estilo="detalhe" tom="atrasado" className="mb-4">
            Falta o arquivo .env com o endereço do Supabase. Veja o LEIA-ME.
          </Texto>
        ) : null}
        {appleNoAparelho ? (
          <AppleAuthentication.AppleAuthenticationButton
            buttonType={AppleAuthentication.AppleAuthenticationButtonType.CONTINUE}
            buttonStyle={tema === 'escuro' ? AppleAuthentication.AppleAuthenticationButtonStyle.WHITE : AppleAuthentication.AppleAuthenticationButtonStyle.BLACK}
            cornerRadius={25}
            onPress={() => umToque('apple')}
            style={{ height: 50, marginBottom: 12, opacity: enviando === 'apple' ? 0.5 : 1 }}
          />
        ) : (
          <Botao titulo="Continuar com a Apple" tipo="contorno" marca={<MarcaApple />} onPress={() => umToque('apple')} enviando={enviando === 'apple'} className="mb-3" />
        )}
        <Botao titulo="Continuar com Google" tipo="contorno" marca={<MarcaGoogle />} onPress={() => umToque('google')} enviando={enviando === 'google'} />
        {erro.social ? (
          <Texto estilo="detalhe" tom="atrasado" className="mt-3" accessibilityLiveRegion="polite">
            {erro.social}
          </Texto>
        ) : null}
        <View className="my-6 flex-row items-center gap-3">
          <View className="h-px flex-1 bg-border" />
          <Texto estilo="detalhe" tom="suave">
            ou com e-mail
          </Texto>
          <View className="h-px flex-1 bg-border" />
        </View>
        <View className="mb-6 rounded-xl border border-vidro-borda bg-vidro p-4">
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
          secureTextEntry
          autoComplete={modo === 'entrar' ? 'current-password' : 'new-password'}
          textContentType={modo === 'entrar' ? 'password' : 'newPassword'}
          returnKeyType="go"
          onSubmitEditing={enviar}
          erro={erro.senha}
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
        {aviso ? (
          <Texto estilo="detalhe" tom="feito" className="mb-3" accessibilityLiveRegion="polite">
            {aviso}
          </Texto>
        ) : null}
        <Botao titulo={modo === 'entrar' ? 'Entrar' : 'Criar cadastro'} onPress={enviar} enviando={enviando === 'senha'} />
        {modo === 'entrar' ? <Botao titulo="Esqueci a senha" tipo="texto" onPress={esqueci} enviando={enviando === 'esqueci'} className="mt-1" /> : null}
        </View>
        <View className="flex-row flex-wrap items-center justify-center">
          <Texto estilo="detalhe" tom="suave">
            {modo === 'entrar' ? 'Ainda não tem cadastro?' : 'Já tem cadastro?'}
          </Texto>
          <Botao titulo={modo === 'entrar' ? 'Criar agora' : 'Entrar'} tipo="texto" onPress={() => { setErro({}); setAviso(''); setModo(modo === 'entrar' ? 'criar' : 'entrar'); }} />
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
