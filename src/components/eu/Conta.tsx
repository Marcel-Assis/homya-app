/* Seu perfil › Sua conta: alterar a senha, a política de privacidade, os termos e excluir o cadastro (SHEETS.delacc do PWA). Excluir não tem volta, então
   pede para escrever EXCLUIR (o erro fica embaixo do campo) e diz antes o que some; a casa onde só tem você some junto. */
import { useCallback, useState } from 'react';
import { Platform, Share, View } from 'react-native';
import * as WebBrowser from 'expo-web-browser';

import { Botao, Campo, Grupo, Janela, LinhaChave, Texto, useAviso } from '@/components/ui';
import { excluirCadastro } from '@/dados/conta';
import { exportarPlanosPessoais } from '@/dados/planosPessoais';
import { supabase } from '@/dados/supabase';
import { useDados } from '@/dados/dados';
import { alterarSenha, versaoDoApp } from '@/dados/equipe';
import { meusDados } from '@/dados/regras/exportar';
import { hojeStr } from '@/lib/datas';
import { problemaDaSenha, SENHA_DICA } from '@/dados/regras/ajuda';
import { useSessao } from '@/dados/sessao';

export function useSairDaConta() {
  const { sair } = useSessao();
  const aviso = useAviso();
  const pedirSaida = async (confirmar = false): Promise<void> => {
    const estado = await sair(confirmar);
    if (estado === 'pendencias') {
      aviso('Há mudanças guardadas neste aparelho. Elas serão enviadas quando você voltar à mesma conta.', {
        alt: ['Sair', () => void pedirSaida(true)],
      });
    } else if (estado === 'indisponivel') {
      aviso('Não foi possível sair com segurança. Confira a conexão e as mudanças pendentes e tente novamente.');
    }
  };
  return () => void pedirSaida();
}

/* o painel do admin (public/admin.html): ele mesmo confere app_admins e pede o login */
export const abrirPainel = () => WebBrowser.openBrowserAsync('https://homya.app/admin.html');
export const abrirPrivacidade = () => WebBrowser.openBrowserAsync('https://homya.app/privacidade.html');
/* Baixar meus dados: no site, o arquivo .json baixa; no celular, abre o Compartilhar para guardar em Arquivos ou mandar por e-mail */
export function useBaixarDados() {
  const { dados, eu, casaId } = useDados();
  const { casas, sessao } = useSessao();
  const aviso = useAviso();
  return useCallback(async () => {
    if (!eu) return;
    let planos;
    try { planos = await exportarPlanosPessoais(eu); } catch { return aviso('Não foi possível exportar os planos pessoais. Conecte à internet e tente novamente.'); }
    const atual = await supabase.auth.getSession();
    if(atual.data.session?.user.id!==eu) return;
    const texto = JSON.stringify({ ...meusDados({ ...dados, versao: versaoDoApp(), email: sessao?.user.email ?? null, eu, casas, casaId }), planos_pessoais: planos }, null, 2),
      nome = `homya-meus-dados-${hojeStr()}.json`;
    if (Platform.OS === 'web') {
      const a = document.createElement('a');
      a.href = URL.createObjectURL(new Blob([texto], { type: 'application/json' }));
      a.download = nome;
      document.body.appendChild(a);
      a.click();
      setTimeout(() => (URL.revokeObjectURL(a.href), a.remove()), 1000);
      return aviso('Arquivo com seus dados baixado');
    }
    await Share.share({ title: nome, message: texto }).catch(() => aviso('Não deu para abrir o Compartilhar. Tente de novo.'));
  }, [dados, eu, casaId, casas, sessao, aviso]);
}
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
    'Seus planos pessoais e seus registros são apagados junto com a conta.',
    'As cópias de segurança com os seus dados somem em até 6 semanas.',
  ];
  return (
    <Janela aberta={aberta} titulo="Excluir cadastro" aoFechar={fechar}>
      <Grupo rotulo="Isso não pode ser desfeito" nota="Se quiser guardar uma cópia, use antes “Baixar meus dados”, em Seu perfil › Sua conta.">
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

/* Seu perfil › Sua conta › Alterar senha (SHEETS.changepw do PWA): só para quem entra com e-mail e senha. Precisa de internet:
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
