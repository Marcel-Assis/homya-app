/* Fluxo funcional de recuperação; o portão não monta as áreas autenticadas. */
import { useRef, useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Logo } from '@/components/Logo';
import { Botao, Campo, Texto } from '@/components/ui';
import { salvarSenhaRecuperada } from '@/dados/entrar';

type Props = { recuperacao: { tipo: 'verificando' | 'invalida' } | { tipo: 'senha'; uid: string }; aoSair: () => Promise<boolean> };

export function RecuperarSenha({ recuperacao, aoSair }: Props) {
  const insets = useSafeAreaInsets();
  const [senha, setSenha] = useState('');
  const [confirmacao, setConfirmacao] = useState('');
  const [erro, setErro] = useState('');
  const [salva, setSalva] = useState(false);
  const [ocupado, setOcupado] = useState(false);
  const trava = useRef(false);
  const sair = async () => {
    if (trava.current) return;
    trava.current = true; setOcupado(true);
    if (!await aoSair()) setErro('Não foi possível encerrar a sessão. Tente novamente.');
    trava.current = false; setOcupado(false);
  };
  const salvar = async () => {
    if (trava.current || recuperacao.tipo !== 'senha' || salva) return;
    trava.current = true; setOcupado(true); setErro('');
    const r = await salvarSenhaRecuperada(recuperacao.uid, senha, confirmacao);
    if (!r.ok) setErro(r.erro);
    else { setSenha(''); setConfirmacao(''); setSalva(true); }
    trava.current = false; setOcupado(false);
  };
  return (
    <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} className="flex-1 bg-background">
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ paddingTop: insets.top + 48, paddingBottom: insets.bottom + 32, paddingHorizontal: 16 }}>
        <Logo tamanho={36} />
        <Texto estilo="chamada" className="mt-8" accessibilityRole="header">{salva ? 'Senha atualizada' : 'Recuperar sua senha'}</Texto>
        <View className="mt-4">
          {salva ? <Texto estilo="corpo">Entre de novo com sua nova senha.</Texto> :
            recuperacao.tipo === 'verificando' ? <Texto estilo="corpo">Verificando seu link de recuperação…</Texto> :
            recuperacao.tipo === 'invalida' ? <Texto estilo="corpo">O link não está válido. Solicite outro e abra no mesmo aparelho e navegador em que pediu a recuperação.</Texto> :
            <>
              <Campo rotulo="Nova senha" value={senha} onChangeText={setSenha} secureTextEntry autoCapitalize="none" autoCorrect={false} autoComplete="new-password" textContentType="newPassword" />
              <Campo rotulo="Repita a nova senha" value={confirmacao} onChangeText={setConfirmacao} secureTextEntry autoCapitalize="none" autoCorrect={false} autoComplete="new-password" textContentType="newPassword" onSubmitEditing={salvar} />
              <Botao titulo="Salvar nova senha" onPress={salvar} enviando={ocupado} />
            </>}
          {erro ? <Texto estilo="detalhe" tom="atrasado" accessibilityLiveRegion="polite" className="mt-3">{erro}</Texto> : null}
          {recuperacao.tipo !== 'verificando' ? <Botao titulo={salva || recuperacao.tipo === 'invalida' ? 'Voltar para entrar' : 'Cancelar recuperação'} tipo="texto" onPress={sair} enviando={ocupado} className="mt-3" /> : null}
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
