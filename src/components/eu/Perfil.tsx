/* Ajustes › Seu perfil: a foto e o apelido (Editar, no alto, numa janela) e as tarefas feitas na casa. Desde o enxugamento
   (Gus 27/12/2026, DEC-M-249) o título, as bordas, a sequência e os pontos saíram daqui; o anel da foto segue o nível da Liga. */
import { useState } from 'react';
import { Pressable, View } from 'react-native';
import { Camera, CircleCheck, CircleUser, Image as ImageIcon } from 'lucide-react-native';

import { Avatar } from '@/components/Avatar';
import { Campo, Grupo, Janela, Linha, Texto, useAviso } from '@/components/ui';
import { useSessao } from '@/dados/sessao';
import { useTrocarFoto } from '@/dados/foto';
import { usePerfil } from '@/dados/perfil';
import {
  bordaDe,
  escolhaDoAnelDe,
  type CtxPerfil,
} from '@/dados/regras/perfil';
import { cn } from '@/lib/cn';

/* a página do perfil (app/(abas)/eu/perfil): você no alto, o que já fez na casa e, com pontos, o título e as bordas, cada um na
   sua página. Mudar a foto e o apelido é a janela do Editar, no alto. */
export function PaginaPerfil({ aoEditar }: { aoEditar?: () => void } = {}) {
  const { casa } = useSessao();
  const { ctx, jogo } = usePerfil();
  if (!casa || !ctx) return null;
  const st = ctx.stats?.members?.find(m => m.user_id === ctx.eu);
  return (
    <>
      <View className="mb-6 items-center gap-2">
        {/* tocar na foto abre o Editar, como no contato do iPhone */}
        <Pressable accessibilityRole="button" accessibilityLabel="Editar perfil: foto e apelido" onPress={aoEditar} disabled={!aoEditar} className="active:opacity-80">
          <Avatar nome={casa.display_name} tamanho={96} borda={jogo ? bordaDe(ctx, ctx.eu) : null} escolha={jogo ? escolhaDoAnelDe(ctx, ctx.eu) : null} foto={fotoDe(ctx)} emoji={emojiDe(ctx)} />
        </Pressable>
        <Texto estilo="titulo" numberOfLines={1}>
          {casa.display_name}
        </Texto>
        <Texto estilo="detalhe" tom="suave" numberOfLines={1}>
          {casa.name}
        </Texto>
      </View>
      <Grupo rotulo="Na casa">
        <Linha titulo="Tarefas feitas" icone={CircleCheck} valor={String(st?.tasks_done ?? 0)} />
      </Grupo>
    </>
  );
}

/* Editar perfil (Gus 02/11: "não aparece nada pra personalizar além do nome"): tudo o que é seu numa janela só, com a prévia no
   alto mudando junto: o apelido, a foto (escolher, tirar ou voltar à inicial), o emoji de quando não há foto (members.avatar, o
   mesmo do PWA) e, com pontos, a borda (as suas, numa fileira que rola) e o título. Salva ao fechar, tudo com um Desfazer só;
   a foto continua indo na hora (precisa de internet). */
export function JanelaEditarPerfil({ aberta, aoFechar }: { aberta: boolean; aoFechar: () => void }) {
  const { casa, mudarApelido } = useSessao();
  const { ctx, jogo, trocarMembro } = usePerfil();
  const aviso = useAviso();
  const [nome, setNome] = useState(casa?.display_name ?? '');
  const [emoji, setEmoji] = useState<string | null>(ctx ? emojiDe(ctx) : null);
  const [erro, setErro] = useState<string | null>(null);
  const foto = useTrocarFoto();
  const [enviando, setEnviando] = useState(false);
  const [fotoErro, setFotoErro] = useState<string | null>(null);
  if (!casa || !ctx) return null;
  const trocarFoto = async (camera: boolean) => {
    setFotoErro(null);
    setEnviando(true);
    const r = await foto.escolher(camera).catch(() => ({ erro: 'Não deu para usar essa foto. Tente outra.' }));
    setEnviando(false);
    if (r && 'erro' in r) setFotoErro(r.erro);
    else if (r) aviso('Foto salva');
  };
  const tirarFoto = async () => {
    setFotoErro(null);
    const r = await foto.tirar();
    if ('erro' in r) setFotoErro(r.erro);
    else aviso(emoji ? 'Agora aparece o seu emoji' : 'Agora aparece a sua inicial');
  };
  const antes = { nome: casa.display_name, emoji: emojiDe(ctx) };
  /* fechar salva o que mudou, com um Desfazer só; ir às Bordas também salva antes */
  const salvar = () => {
    const n = nome.trim();
    if (!n) return setErro('Escreva como a casa te chama, com até 20 letras.'), false;
    if (n.length > 20) return setErro('Use até 20 letras: o apelido aparece no ranking e nas tarefas.'), false;
    aoFechar();
    const voltas: (() => void)[] = [];
    if (n !== antes.nome) {
      mudarApelido(n);
      voltas.push(() => mudarApelido(antes.nome));
    }
    if (emoji !== antes.emoji) voltas.push(trocarMembro({ avatar: emoji }));
    if (voltas.length) aviso('Perfil salvo', { desfazer: () => voltas.forEach(v => v()) });
    return true;
  };
  return (
    <Janela aberta={aberta} titulo="Editar perfil" aoFechar={salvar} aoSalvar={salvar}>
      {/* a prévia: como a casa te vê (no ranking, nas tarefas e na Casa) */}
      <View className="mb-6 items-center gap-1" accessibilityLiveRegion="polite">
        <View className="mb-2">
          <Avatar nome={nome || casa.display_name} tamanho={96} borda={jogo ? bordaDe(ctx, ctx.eu) : null} escolha={jogo ? escolhaDoAnelDe(ctx, ctx.eu) : null} foto={foto.atual} emoji={emoji} />
        </View>
        <Texto estilo="titulo" numberOfLines={1}>
          {nome.trim() || casa.display_name}
        </Texto>
      </View>
      <Campo rotulo="Apelido" value={nome} onChangeText={t => (setNome(t), setErro(null))} maxLength={24} returnKeyType="done" erro={erro} />

      {/* a foto: escolher, tirar com a câmera ou voltar ao emoji ou à inicial (precisa de internet) */}
      <Grupo rotulo="Foto" nota={fotoErro ?? 'Quem mora com você vê a sua foto.'}>
        <Linha
          titulo={enviando ? 'Enviando a foto…' : foto.atual ? 'Trocar a foto' : 'Escolher uma foto'}
          icone={ImageIcon}
          aoTocar={enviando ? undefined : () => trocarFoto(false)}
        />
        <Linha titulo="Tirar uma foto" icone={Camera} aoTocar={enviando ? undefined : () => trocarFoto(true)} />
        {foto.atual ? <Linha titulo={emoji ? 'Usar o emoji' : 'Usar a inicial'} icone={CircleUser} aoTocar={enviando ? undefined : tirarFoto} /> : null}
      </Grupo>

      {/* sem foto: a inicial ou um emoji (John 🦊 e Jane 🌻 não viram dois "J") */}
      <Grupo rotulo="Sem foto, aparece" nota={foto.atual ? 'Com foto, o emoji fica guardado para quando você tirar a foto.' : undefined}>
        <View accessibilityRole="radiogroup" accessibilityLabel="Sem foto, aparece" className="flex-row flex-wrap px-2 py-2">
          {[null, ...EMOJIS_DO_PERFIL].map(e => {
            const on = e === emoji;
            return (
              <Pressable
                key={e ?? 'inicial'}
                accessibilityRole="radio"
                accessibilityState={{ selected: on }}
                accessibilityLabel={e ?? 'A sua inicial'}
                onPress={() => setEmoji(e)}
                className="w-1/6 items-center py-1 active:opacity-70">
                <View className={cn('h-12 w-12 items-center justify-center rounded-full border-2', on ? 'border-primary bg-secondary' : 'border-transparent')}>
                  {e ? (
                    <Texto className="text-[26px] leading-[34px]">{e}</Texto>
                  ) : (
                    <Texto estilo="botao" className={on ? 'text-secondary-foreground' : undefined}>
                      {(nome.trim()[0] ?? casa.display_name[0] ?? '?').toUpperCase()}
                    </Texto>
                  )}
                </View>
              </Pressable>
            );
          })}
        </View>
      </Grupo>

    </Janela>
  );
}

/* os emojis do perfil: bichos, plantas e coisas do dia a dia, sem rosto de gente (não diz gênero nem cor de pele) */
export const EMOJIS_DO_PERFIL = ['🦊', '🐱', '🐶', '🐼', '🦁', '🐸', '🐙', '🦋', '🌻', '🌵', '🍀', '🍓', '⭐', '🔥', '🌈', '🎧', '⚽'];


export const fotoDe = (c: CtxPerfil) => c.membros.find(m => m.user_id === c.eu)?.photo ?? null;
export const emojiDe = (c: CtxPerfil) => c.membros.find(m => m.user_id === c.eu)?.avatar ?? null;
