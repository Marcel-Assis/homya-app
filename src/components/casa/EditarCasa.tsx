/* Editar casa, como houseRankSheetHtml do PWA (js/ranking.js) e no mesmo jeito do Editar perfil: o emoji (qualquer um, com
   sugestões), o nome, o título e a borda (só os liberados; os outros em "Para liberar", com o "?" e como liberar) e se a casa
   participa das ligas. Salva ao fechar ou no Salvar, com um Desfazer só. Só quem pode mudar a casa abre (dependente sem "house"). */
import { useEffect, useState } from 'react';
import { Pressable, View } from 'react-native';
import { Check, Gift, Lock, Play, Sparkles, Tag } from 'lucide-react-native';

import { Barra, Botao, Campo, Grupo, Icone, Janela, Linha, LinhaChave, Texto, useAviso } from '@/components/ui';
import { usePremio } from '@/dados/premios';
import { fraseDaSurpresaDaCasa, MOLDURAS_DO_VIDEO, VIDEOS_DA_CASA } from '@/dados/regras/premios';
import { useDados } from '@/dados/dados';
import { useLiberados, useSalvarCasa } from '@/dados/editarCasa';
import { EMOJIS_CASA, emojiDaCasa, MOLDURAS, molduraLiberada, NOME_CASA_MAX, nomeDaMoldura, nomeDoTitulo, TITULOS, tituloLiberado, type Liberados } from '@/dados/regras/editarCasa';
import { cn } from '@/lib/cn';
import { AvatarCasa } from './AvatarCasa';

type Pagina = 'editar' | 'titulos' | 'bordas';
export function JanelaEditarCasa({ aberta, aoFechar }: { aberta: boolean; aoFechar: () => void }) {
  const { dados } = useDados();
  const c = dados.casa;
  const L = useLiberados(aberta);
  const salvar = useSalvarCasa();
  const aviso = useAviso();
  const [pag, setPag] = useState<Pagina>('editar');
  const [emoji, setEmoji] = useState('');
  const [nome, setNome] = useState('');
  const [titulo, setTitulo] = useState<string | null>(null);
  const [moldura, setMoldura] = useState<string | null>(null);
  const [publica, setPublica] = useState(true);
  const [erro, setErro] = useState<string | null>(null);
  /* ao abrir, o que a casa tem agora (o ícone antigo do PWA começa com o campo vazio) */
  useEffect(() => {
    if (!aberta) return;
    setPag('editar');
    setEmoji(c.avatar && emojiDaCasa(c.avatar) === c.avatar ? c.avatar : '');
    setNome(c.nome);
    setTitulo(c.titulo);
    setMoldura(c.moldura);
    setPublica(c.ligaPublica);
    setErro(null);
  }, [aberta]); // eslint-disable-line react-hooks/exhaustive-deps

  const fechar = () => {
    const r = salvar({ avatar: emoji, nome, titulo, moldura, publica });
    if (r.erro) return (setPag('editar'), setErro(r.erro));
    aoFechar();
    if (r.desfazer) aviso('Casa salva', { desfazer: r.desfazer });
  };
  const av = emoji || c.avatar;
  const nomes: Record<Pagina, string> = { editar: 'Editar casa', titulos: 'Título da casa', bordas: 'Borda da casa' };
  return (
    <Janela aberta={aberta} titulo={nomes[pag]} aoVoltar={pag !== 'editar' ? () => setPag('editar') : undefined} aoFechar={fechar} aoSalvar={pag === 'editar' ? fechar : undefined}>
      {pag === 'editar' ? (
        <>
          <View className="mb-6 items-center gap-2">
            <AvatarCasa avatar={av} moldura={moldura} tamanho={88} />
            <Texto estilo="titulo" numberOfLines={1}>
              {nome.trim() || 'Sua casa'}
            </Texto>
            {titulo ? (
              <Texto estilo="detalhe" tom="suave">
                {nomeDoTitulo(titulo)}
              </Texto>
            ) : null}
          </View>

          <Campo rotulo="Emoji da casa (qualquer um)" value={emoji} onChangeText={setEmoji} placeholder="Digite um emoji" maxLength={16} />
          <View className="mb-6 mt-2 flex-row flex-wrap" accessibilityRole="radiogroup" accessibilityLabel="Emojis sugeridos">
            {EMOJIS_CASA.map(e => (
              <Pressable
                key={e}
                accessibilityRole="radio"
                accessibilityState={{ selected: av === e }}
                accessibilityLabel={`Usar ${e}`}
                onPress={() => setEmoji(e)}
                className={cn('h-[48px] w-1/6 items-center justify-center rounded-full active:opacity-70', av === e ? 'bg-primary/15' : '')}>
                <Texto className="text-[24px] leading-[30px]">{e}</Texto>
              </Pressable>
            ))}
          </View>

          <Campo rotulo="Nome da casa" value={nome} onChangeText={t => (setNome(t), setErro(null))} placeholder="Dê um nome à casa" maxLength={NOME_CASA_MAX} returnKeyType="done" erro={erro} />

          <Grupo className="mt-6">
            <Linha icone={Tag} titulo="Título" valor={titulo ? nomeDoTitulo(titulo) : 'Sem título'} aoTocar={() => setPag('titulos')} />
            <Linha icone={Sparkles} titulo="Borda" valor={moldura ? nomeDaMoldura(moldura) : 'Sem borda'} aoTocar={() => setPag('bordas')} />
          </Grupo>

          <Grupo
            rotulo="Ligas entre casas"
            nota="Outras casas veem o nome, o emoji e os moradores (apelido, avatar, título e nível). Dependentes só aparecem se liberados. Se o nome tiver sobrenome, prefira um apelido.">
            <LinhaChave titulo="Participar das ligas" ligado={publica} aoMudar={setPublica} />
          </Grupo>
        </>
      ) : pag === 'titulos' ? (
        <Titulos L={L} atual={titulo} aoEscolher={t => (setTitulo(t), setPag('editar'))} />
      ) : (
        <Bordas L={{ ...L, publica }} avatar={av} atual={moldura} aoEscolher={k => (setMoldura(k), setPag('editar'))} />
      )}
    </Janela>
  );
}

function Titulos({ L, atual, aoEscolher }: { L: Liberados; atual: string | null; aoEscolher: (k: string | null) => void }) {
  /* o título em uso aparece entre os liberados mesmo antes de o banco responder */
  const on = (k: string) => k === atual || tituloLiberado(k, L);
  const seus = TITULOS.filter(t => on(t[0])),
    faltam = TITULOS.filter(t => !on(t[0]));
  const marca = (on: boolean) => (on ? <Icone icone={Check} cor="primary" /> : null);
  return (
    <>
      <Grupo rotulo={`Liberados · ${seus.length} de ${TITULOS.length}`} nota="O título aparece embaixo do nome da casa, na liga.">
        <Linha titulo="Sem título" direita={marca(!atual)} aoTocar={() => aoEscolher(null)} />
        {seus.map(([k, n]) => (
          <Linha key={k} titulo={n} direita={marca(atual === k)} aoTocar={() => aoEscolher(k)} />
        ))}
      </Grupo>
      {faltam.length ? (
        <Grupo rotulo={`Para liberar · ${faltam.length}`}>
          {faltam.map(([k, , como]) => (
            <Linha key={k} icone={Lock} titulo={como.charAt(0).toUpperCase() + como.slice(1)} rotuloAcessivel={`Título para liberar: ${como}`} />
          ))}
        </Grupo>
      ) : null}
    </>
  );
}

function Bordas({ L, avatar, atual, aoEscolher }: { L: Liberados; avatar: string | null; atual: string | null; aoEscolher: (k: string | null) => void }) {
  const premio = usePremio();
  const aviso = useAviso();
  const [ganhas, setGanhas] = useState<string[]>([]);
  const on = (k: string) => k === atual || ganhas.includes(k) || molduraLiberada(k, L);
  const seus = MOLDURAS.filter(m => on(m[0])),
    faltam = MOLDURAS.filter(m => !on(m[0]));
  const doVideo = MOLDURAS_DO_VIDEO.filter(m => !on(m[0]));
  const sc = { ...premio.casa, restam: doVideo.length };
  const [enviando, setEnviando] = useState(false);
  const somar = async () => {
    setEnviando(true);
    const r = await premio.somarCasa(MOLDURAS_DO_VIDEO.map(m => m[0]).filter(on));
    setEnviando(false);
    if ('erro' in r) return aviso(r.erro);
    if (r.saiu) {
      setGanhas(g => [...g, r.saiu!]);
      aviso(`A casa ganhou a borda ${nomeDaMoldura(r.saiu)}`);
    } else aviso('Sua parte de hoje entrou na surpresa da casa');
  };
  const Peca = ({ k, nome }: { k: string | null; nome: string }) => (
    <Pressable
      accessibilityRole="radio"
      accessibilityState={{ selected: k === atual }}
      accessibilityLabel={`Borda ${nome}`}
      onPress={() => aoEscolher(k)}
      className="w-1/4 items-center gap-1.5 py-3 active:opacity-70">
      <AvatarCasa avatar={avatar} moldura={k} tamanho={44} parado />
      <View className="flex-row items-center gap-0.5">
        {k === atual ? <Icone icone={Check} tamanho={12} cor="primary" /> : null}
        <Texto estilo="detalhe" className={cn('text-micro', k === atual ? 'font-semi text-primary' : '')} numberOfLines={1}>
          {nome}
        </Texto>
      </View>
    </Pressable>
  );
  return (
    <>
      {/* a surpresa da casa (o vídeo premiado): enche com os vídeos dos moradores e dá uma borda que só sai aqui */}
      {premio.modo ? (
        <View className="mb-6 rounded-[20px] bg-card p-4">
          <View className="mb-2 flex-row items-center gap-2">
            <Icone icone={Gift} tamanho={18} />
            <Texto className="flex-1 font-semi">Surpresa da casa</Texto>
            {sc.restam ? <Texto estilo="detalhe" tom="suave">{`${sc.feitos} de ${VIDEOS_DA_CASA}`}</Texto> : null}
          </View>
          {sc.restam ? <Barra pct={sc.feitos / VIDEOS_DA_CASA} rotulo={`${sc.feitos} de ${VIDEOS_DA_CASA} vídeos da surpresa da casa`} /> : null}
          <Texto estilo="detalhe" tom="suave" className="mt-2">
            {fraseDaSurpresaDaCasa(sc, premio.modo)}
          </Texto>
          {sc.restam && !sc.euHoje ? (
            <Botao
              titulo={premio.modo === 'plus' ? 'Somar a minha parte' : 'Ver um vídeo'}
              tipo="contorno"
              icone={premio.modo === 'plus' ? Gift : Play}
              enviando={enviando}
              className="mt-3"
              onPress={somar}
            />
          ) : null}
        </View>
      ) : null}
      <Texto estilo="rotulo" tom="suave" className="mb-2 ml-2">
        {`Liberadas · ${seus.length} de ${MOLDURAS.length}`}
      </Texto>
      <View className="mb-6 flex-row flex-wrap" accessibilityRole="radiogroup" accessibilityLabel="Bordas liberadas">
        <Peca k={null} nome="Sem borda" />
        {seus.map(([k, n]) => (
          <Peca key={k} k={k} nome={n} />
        ))}
      </View>
      {faltam.length ? (
        <>
          <Texto estilo="rotulo" tom="suave" className="mb-2 ml-2">
            {`Para liberar · ${faltam.length}`}
          </Texto>
          <View className="mb-6 flex-row flex-wrap">
            {faltam.map(([k, , como]) => (
              <View key={k} accessible accessibilityLabel={`Borda para liberar: ${como}`} className="w-1/4 items-center gap-1.5 px-1 py-3">
                <View className="h-[48px] w-[48px] items-center justify-center rounded-full border border-dashed border-input">
                  <Texto estilo="botao" tom="suave">
                    ?
                  </Texto>
                </View>
                <Texto estilo="detalhe" tom="suave" className="text-center text-micro" numberOfLines={2}>
                  {como}
                </Texto>
              </View>
            ))}
          </View>
        </>
      ) : null}
    </>
  );
}
