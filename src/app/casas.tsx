/* Com mais de uma casa e nenhuma escolhida neste aparelho, a pessoa escolhe. Sem casa, cria uma ou entra com o código
   de convite (create_household e join_household, as mesmas funções do banco que o PWA usa). */
import { useState } from 'react';
import { View } from 'react-native';
import { House, LogOut } from 'lucide-react-native';

import { Botao, Campo, Grupo, Linha, Segmentado, Tela, Texto } from '@/components/ui';
import { useSessao } from '@/dados/sessao';
import { supabase } from '@/dados/supabase';

type Modo = 'criar' | 'entrar';

function NovaCasa() {
  const { recarregar, escolherCasa } = useSessao();
  const [modo, setModo] = useState<Modo>('criar');
  const [apelido, setApelido] = useState('');
  const [nome, setNome] = useState('');
  const [codigo, setCodigo] = useState('');
  const [erro, setErro] = useState<{ apelido?: string; nome?: string; codigo?: string; geral?: string }>({});
  const [enviando, setEnviando] = useState(false);

  const enviar = async () => {
    const e: typeof erro = {};
    if (!apelido.trim()) e.apelido = 'Escreva como a casa vai te chamar.';
    if (modo === 'criar' && !nome.trim()) e.nome = 'Dê um nome à casa, como "Apê da Vila".';
    if (modo === 'entrar' && !codigo.trim()) e.codigo = 'Escreva o código que a pessoa da casa te mandou.';
    setErro(e);
    if (Object.keys(e).length || enviando) return;
    setEnviando(true); // criar casa precisa da resposta do banco (o id): não entra na fila
    const r =
      modo === 'criar'
        ? await supabase.rpc('create_household', { p_name: nome.trim(), p_display_name: apelido.trim(), p_avatar: '🙂' })
        : await supabase.rpc('join_household', { p_code: codigo.trim().toUpperCase(), p_display_name: apelido.trim(), p_avatar: '🙂' });
    setEnviando(false);
    const id = (r.data as { id?: string } | null)?.id;
    if (r.error || !id) {
      if (r.status === 0) return setErro({ geral: 'Sem internet. Conecte e tente de novo.' });
      return setErro(modo === 'entrar' ? { codigo: 'Esse código não abriu nenhuma casa. Confira com quem te convidou.' } : { geral: 'Não deu para criar a casa agora. Tente de novo.' });
    }
    escolherCasa(id);
    await recarregar();
  };

  return (
    <View>
      <View className="mb-6">
        <Segmentado rotulo="Criar casa ou entrar com código" opcoes={[['criar', 'Criar casa'], ['entrar', 'Entrar com código']]} valor={modo} aoMudar={setModo} />
      </View>
      <Campo rotulo="Seu apelido" value={apelido} onChangeText={setApelido} maxLength={20} autoCapitalize="words" erro={erro.apelido} />
      {modo === 'criar' ? (
        <Campo rotulo="Nome da casa" placeholder="Apê da Vila" value={nome} onChangeText={setNome} maxLength={40} erro={erro.nome} />
      ) : (
        <Campo rotulo="Código de convite" placeholder="ABC123" value={codigo} onChangeText={setCodigo} autoCapitalize="characters" autoCorrect={false} erro={erro.codigo} />
      )}
      {erro.geral ? (
        <Texto estilo="detalhe" tom="atrasado" className="mb-3" accessibilityLiveRegion="polite">
          {erro.geral}
        </Texto>
      ) : null}
      <Botao titulo={modo === 'criar' ? 'Criar casa' : 'Entrar na casa'} onPress={enviar} enviando={enviando} className="mb-6" />
    </View>
  );
}

export default function Casas() {
  const { casas, escolherCasa, sair } = useSessao();
  return (
    <Tela titulo={casas.length ? 'Suas casas' : 'Sua casa'} direita={<></>}>
      {casas.length ? (
        <Grupo rotulo="Abrir qual casa?" nota="Você troca depois em Eu › Casa aberta. A escolha vale só neste aparelho.">
          {casas.map(c => (
            <Linha
              key={c.id}
              icone={House}
              titulo={c.name}
              detalhe={`${c.member_count === 1 ? '1 pessoa' : `${c.member_count} pessoas`} · você é ${c.display_name}`}
              aoTocar={() => escolherCasa(c.id)}
            />
          ))}
        </Grupo>
      ) : (
        <>
          <Texto estilo="detalhe" tom="suave" className="mb-4">
            Crie a sua casa, ou entre na de alguém com o código de convite. Morando sozinho(a), crie a sua.
          </Texto>
          <NovaCasa />
        </>
      )}
      <Grupo>
        <Linha icone={LogOut} titulo="Sair" perigo aoTocar={sair} />
      </Grupo>
    </Tela>
  );
}
