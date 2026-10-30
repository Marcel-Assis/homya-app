/* Criar casa ou entrar com o código de convite (create_household e join_household, as mesmas funções do banco que o PWA usa).
   Usada na tela de quem ainda não tem casa (app/casas.tsx) e em Seu perfil › Minhas casas. Como o SHEETS.addhouse do PWA: o seu emoji
   nessa casa (o avatar de quem não tem foto), o apelido e, ao criar, o nome (com ideias prontas) e o emoji da casa. */
import { useState } from 'react';
import { Pressable, View } from 'react-native';
import { Sparkles, Tag } from 'lucide-react-native';

import { Avatar } from '@/components/Avatar';

import { Botao, Campo, Fichas, Grupo, Linha, Segmentado, Texto } from '@/components/ui';
import { pedirConvite } from '@/dados/convite';
import { gravarLinha } from '@/dados/fila';
import { NOMES_CASA } from '@/dados/regras/boasvindas';
import { EMOJIS_CASA, nomeDaMoldura, nomeDoTitulo, primeiroEmoji } from '@/dados/regras/editarCasa';
import { BORDERS, EMOJIS_VOCE } from '@/dados/regras/perfil';
import { cn } from '@/lib/cn';
import { useSessao } from '@/dados/sessao';
import { supabase } from '@/dados/supabase';

export type Modo = 'criar' | 'entrar';

/* fixo: a janela já escolheu (Seu perfil › Minhas casas › Criar casa), sem a troca no alto */
export function NovaCasa({ inicial = 'criar', fixo, apelidoInicial = '', aoEntrar }: { inicial?: Modo; fixo?: boolean; apelidoInicial?: string; aoEntrar?: (modo: Modo) => void }) {
  const { recarregar, escolherCasa } = useSessao();
  const [modo, setModo] = useState<Modo>(inicial);
  const [apelido, setApelido] = useState(apelidoInicial);
  const [nome, setNome] = useState('');
  const [codigo, setCodigo] = useState('');
  const [emoji, setEmoji] = useState<string>(EMOJIS_VOCE[0]);
  const [emojiCasa, setEmojiCasa] = useState(EMOJIS_CASA[0]);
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
        ? await supabase.rpc('create_household', { p_name: nome.trim(), p_display_name: apelido.trim(), p_avatar: emoji })
        : await supabase.rpc('join_household', { p_code: codigo.trim().toUpperCase(), p_display_name: apelido.trim(), p_avatar: emoji });
    setEnviando(false);
    const id = (r.data as { id?: string } | null)?.id;
    if (r.error || !id) {
      if (r.status === 0) return setErro({ geral: 'Sem internet. Conecte e tente de novo.' });
      return setErro(modo === 'entrar' ? { codigo: 'Esse código não abriu nenhuma casa. Confira com quem te convidou.' } : { geral: 'Não deu para criar a casa agora. Tente de novo.' });
    }
    if (modo === 'criar') {
      /* o emoji da casa aparece no ranking de casas; vai pela fila, como no Editar casa */
      /* e o título e a borda que toda casa nova já tem (Casa nova e Primeiros passos), já escolhidos */
      gravarLinha('households', { id }, { patch: { ...(emojiCasa !== '🏠' ? { avatar: emojiCasa } : {}), house_title: 'h0', frame: 'hm1' } }, id);
      pedirConvite(id);
    }
    escolherCasa(id);
    await recarregar();
    aoEntrar?.(modo);
  };

  return (
    <View>
      {fixo ? null : (
        <View className="mb-6">
          <Segmentado rotulo="Criar casa ou entrar com código" opcoes={[['criar', 'Criar casa'], ['entrar', 'Entrar com código']]} valor={modo} aoMudar={setModo} />
        </View>
      )}
      {/* você nessa casa: o emoji (quem não tem foto aparece com ele) e o apelido */}
      <View className="mb-2 items-center">
        <Avatar nome={apelido || 'Você'} tamanho={72} emoji={emoji} />
      </View>
      <GradeDeEmojis rotulo="Seu emoji nessa casa" emojis={EMOJIS_VOCE} valor={emoji} aoEscolher={setEmoji} />
      <Campo rotulo="Seu apelido nessa casa" value={apelido} onChangeText={setApelido} maxLength={20} autoCapitalize="words" erro={erro.apelido} />
      {modo === 'criar' ? (
        <>
          <Campo rotulo="Nome da casa" placeholder="Apê da Vila" value={nome} onChangeText={setNome} maxLength={40} erro={erro.nome} />
          <Fichas rotulo="Ideias de nome" opcoes={NOMES_CASA.map(n => [n, n] as [string, string])} valor={nome} aoTocar={setNome} className="-mt-2 mb-6" />
          <GradeDeEmojis rotulo="Emoji da casa" nota="Aparece no ranking de casas." emojis={EMOJIS_CASA} valor={emojiCasa} aoEscolher={setEmojiCasa} />
          {/* o que já vem (Gus, 25/10: só mostrar, sem dar nada novo): bordas e títulos são ganhos */}
          <Grupo
            rotulo="Já vem com a casa"
            nota={`Mais títulos e bordas chegam com a harmonia da casa, as ligas e o uso, em Casa › Editar casa. As suas chegam a cada nível, no seu perfil.`}>
            <Linha icone={Tag} titulo="Título da casa" valor={nomeDoTitulo('h0')} />
            <Linha icone={Sparkles} titulo="Borda da casa" valor={nomeDaMoldura('hm1')} />
            <Linha icone={Sparkles} titulo="Sua próxima borda" valor={`${BORDERS[1]}, no nível 2`} />
          </Grupo>
        </>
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

/* os emojis sugeridos numa grade de 6, como no Editar casa; o escolhido fica no tom suave */
function GradeDeEmojis({ rotulo, nota, emojis, valor, aoEscolher }: { rotulo: string; nota?: string; emojis: readonly string[]; valor: string; aoEscolher: (e: string) => void }) {
  return (
    <View className="mb-6">
      <Texto estilo="detalhe" tom="suave" className="mb-1 px-2">
        {rotulo}
      </Texto>
      <View className="flex-row flex-wrap" accessibilityRole="radiogroup" accessibilityLabel={rotulo}>
        {emojis.map(e => (
          <Pressable
            key={e}
            accessibilityRole="radio"
            accessibilityState={{ selected: valor === e }}
            accessibilityLabel={`Usar ${e}`}
            onPress={() => aoEscolher(primeiroEmoji(e))}
            className={cn('h-[48px] w-1/6 items-center justify-center rounded-full active:opacity-70', valor === e ? 'bg-primary/15' : '')}>
            <Texto className="text-[24px] leading-[30px]">{e}</Texto>
          </Pressable>
        ))}
      </View>
      {nota ? (
        <Texto estilo="detalhe" tom="suave" className="mt-1 px-2">
          {nota}
        </Texto>
      ) : null}
    </View>
  );
}
