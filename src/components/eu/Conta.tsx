/* Eu › Sua conta: alterar a senha, a política de privacidade, os termos e excluir o cadastro (SHEETS.delacc do PWA). Excluir não tem volta, então
   pede para escrever EXCLUIR (o erro fica embaixo do campo) e diz antes o que some; a casa onde só tem você some junto. */
import { useState } from 'react';
import { View } from 'react-native';
import * as WebBrowser from 'expo-web-browser';

import { Botao, Campo, Grupo, Janela, LinhaChave, Texto, useAviso } from '@/components/ui';
import { excluirCadastro } from '@/dados/conta';
import { alterarSenha } from '@/dados/equipe';
import { problemaDaSenha, SENHA_DICA } from '@/dados/regras/ajuda';
import { useSessao } from '@/dados/sessao';

export const abrirPrivacidade = () => WebBrowser.openBrowserAsync('https://homya.app/privacidade.html');
export const abrirTermos = () => WebBrowser.openBrowserAsync('https://homya.app/termos.html');

export function JanelaExcluir({ aberta, aoFechar }: { aberta: boolean; aoFechar: () => void }) {
  const { sessao, casas } = useSessao();
  const [texto, setTexto] = useState('');
  const [erro, setErro] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);
  const sos = casas.filter(c => c.member_count <= 1).map(c => c.name);
  const fechar = () => (setTexto(''), setErro(null), aoFechar());
  const excluir = async () => {
    if (texto.trim().toUpperCase() !== 'EXCLUIR') return setErro('Escreva EXCLUIR para confirmar.');
    setEnviando(true);
    const r = await excluirCadastro();
    setEnviando(false);
    if (!r.ok) setErro(r.erro); // deu certo: a sessão acaba e o app volta para Entrar
  };
  const itens = [
    `Seu login (${sessao?.user.email ?? 'este cadastro'}) é apagado e você sai de todas as casas.`,
    ...(sos.length ? [`${sos.length === 1 ? 'A casa' : 'As casas'} ${sos.join(', ')}, onde só tem você, ${sos.length === 1 ? 'é apagada' : 'são apagadas'} com tudo dentro.`] : []),
    'Nas casas com outras pessoas, as tarefas e as compras continuam para elas, sem o seu nome.',
    'Seu perfil, votos, posts no mural e os avisos no celular são apagados.',
    'As cópias de segurança com os seus dados somem em até 6 semanas.',
  ];
  return (
    <Janela aberta={aberta} titulo="Excluir cadastro" aoFechar={fechar}>
      <Grupo rotulo="Isso não pode ser desfeito" nota="Se quiser guardar uma cópia, use antes “Baixar meus dados” no homya.app.">
        <View className="gap-2 px-4 py-3">
          {itens.map(t => (
            <Texto key={t} estilo="detalhe">
              {'•  ' + t}
            </Texto>
          ))}
        </View>
      </Grupo>
      <Campo
        rotulo="Para confirmar, escreva EXCLUIR"
        value={texto}
        onChangeText={t => (setTexto(t), setErro(null))}
        autoCapitalize="characters"
        autoCorrect={false}
        erro={erro}
      />
      <Botao titulo={enviando ? 'Excluindo…' : 'Excluir meu cadastro'} tipo="perigo" enviando={enviando} onPress={excluir} />
    </Janela>
  );
}

/* Eu › Sua conta › Alterar senha (SHEETS.changepw do PWA): só para quem entra com e-mail e senha. Precisa de internet:
   a pessoa precisa ver que deu certo antes de esquecer a senha antiga */
export function JanelaSenha({ aberta, aoFechar }: { aberta: boolean; aoFechar: () => void }) {
  const aviso = useAviso();
  const [senha, setSenha] = useState('');
  const [ver, setVer] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);
  const fechar = () => (setSenha(''), setErro(null), setVer(false), aoFechar());
  const salvar = async () => {
    const p = problemaDaSenha(senha);
    if (p) return setErro(p);
    setEnviando(true);
    const e = await alterarSenha(senha);
    setEnviando(false);
    if (e) return setErro(e);
    fechar();
    aviso('Senha alterada');
  };
  return (
    <Janela aberta={aberta} titulo="Alterar senha" aoFechar={fechar}>
      <Campo
        rotulo="Nova senha"
        value={senha}
        onChangeText={t => (setSenha(t), setErro(null))}
        secureTextEntry={!ver}
        autoCapitalize="none"
        autoCorrect={false}
        autoComplete="new-password"
        textContentType="newPassword"
        returnKeyType="done"
        onSubmitEditing={salvar}
        erro={erro}
      />
      <Grupo nota={SENHA_DICA}>
        <LinhaChave titulo="Mostrar a senha" ligado={ver} aoMudar={setVer} />
      </Grupo>
      <Botao titulo={enviando ? 'Salvando…' : 'Salvar nova senha'} enviando={enviando} onPress={salvar} />
    </Janela>
  );
}
