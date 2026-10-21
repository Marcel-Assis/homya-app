/* Entrar com o cadastro de hoje (o mesmo do homya.app): e-mail e senha, ou Google. Os círculos da marca no alto,
   a marca e a chamada fina por cima, e o formulário numa caixa de borda fina, como na Ticto. */
import { useCallback, useRef, useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Captcha, chaveCaptcha } from '@/components/Captcha';
import { Logo } from '@/components/Logo';
import { Botao, Brilho, Campo, Segmentado, Texto, type CampoRef } from '@/components/ui';
import { entrarComGoogle, entrarComSenha, esqueciSenha } from '@/dados/entrar';
import { configurado } from '@/dados/supabase';

type Modo = 'entrar' | 'criar';
const emailOk = (e: string) => /^\S+@\S+\.\S+$/.test(e.trim());

export default function Entrar() {
  const insets = useSafeAreaInsets();
  const [modo, setModo] = useState<Modo>('entrar');
  const [email, setEmail] = useState('');
  const [senha, setSenha] = useState('');
  const [captcha, setCaptcha] = useState('');
  const [erro, setErro] = useState<{ email?: string; senha?: string; geral?: string }>({});
  const [aviso, setAviso] = useState('');
  const [enviando, setEnviando] = useState<'' | 'senha' | 'google' | 'esqueci'>('');
  const senhaRef = useRef<CampoRef>(null);
  const aoCaptcha = useCallback((t: string) => setCaptcha(t), []);

  const confere = () => {
    const e: typeof erro = {};
    if (!emailOk(email)) e.email = 'Escreva o e-mail inteiro, como nome@exemplo.com.';
    if (senha.length < 6) e.senha = 'A senha tem pelo menos 6 caracteres.';
    if (!e.email && !e.senha && chaveCaptcha && !captcha) e.geral = 'Confirme que você não é um robô, logo acima.';
    setErro(e);
    return !e.email && !e.senha && !e.geral;
  };

  const enviar = async () => {
    setAviso('');
    if (!confere()) return;
    setEnviando('senha');
    const r = await entrarComSenha(modo, email.trim(), senha, captcha || undefined);
    setEnviando('');
    if (r.erro) setErro({ geral: r.erro });
    if (r.aviso) setAviso(r.aviso);
  };

  const esqueci = async () => {
    setAviso('');
    if (!emailOk(email)) return setErro({ email: 'Escreva o seu e-mail para receber o link de nova senha.' });
    setEnviando('esqueci');
    const r = await esqueciSenha(email.trim(), captcha || undefined);
    setEnviando('');
    if (r.erro) setErro({ geral: r.erro });
    else setAviso('Enviamos um link para criar uma senha nova. Abra o e-mail e volte para entrar.');
  };

  const google = async () => {
    setErro({});
    setEnviando('google');
    const r = await entrarComGoogle();
    setEnviando('');
    if (r.erro) setErro({ geral: r.erro });
  };

  return (
    <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} className="flex-1 bg-background">
      <Brilho forma="entrar" altura={insets.top + 380} />
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ paddingTop: insets.top + 64, paddingBottom: insets.bottom + 24, paddingHorizontal: 16 }}>
        <View className="mb-8">
          <Logo tamanho={40} />
          <Texto estilo="chamada" className="mt-8" accessibilityRole="header">
            Sua vida e a da sua casa,{'\n'}
            <Texto estilo="chamada" className="font-regular">
              em dia.
            </Texto>
          </Texto>
        </View>
        {!configurado ? (
          <Texto estilo="detalhe" tom="atrasado" className="mb-4">
            Falta o arquivo .env com o endereço do Supabase. Veja o LEIA-ME.
          </Texto>
        ) : null}
        <View className="mb-4 rounded-xl border border-border bg-card p-4">
        <View className="mb-5">
          <Segmentado rotulo="Entrar ou criar cadastro" opcoes={[['entrar', 'Entrar'], ['criar', 'Criar cadastro']]} valor={modo} aoMudar={setModo} />
        </View>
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
        <Captcha aoResolver={aoCaptcha} />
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
        </View>
        <Botao titulo="Entrar com Google" tipo="contorno" onPress={google} enviando={enviando === 'google'} className="mb-3" />
        {modo === 'entrar' ? <Botao titulo="Esqueci a senha" tipo="texto" onPress={esqueci} enviando={enviando === 'esqueci'} /> : null}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
