/* Projetos (Tarefas › Projetos, SHEETS.projetos do PWA): a lista dos projetos com a barra de etapas e o Novo projeto (nome,
   etapas, quem vê); o projeto abre na página dele, src/app/(abas)/projeto/[id].tsx.
   A etapa ligada a uma tarefa se marca sozinha quando a tarefa é concluída. */
import { useRef, useState } from 'react';
import { Pressable, View } from 'react-native';
import { useRouter } from 'expo-router';
import { ClipboardList, Plus, X } from 'lucide-react-native';

import { Barra, Botao, Campo, type CampoRef, Grupo, Icone, Janela, QuemVe, Texto, useAberta, Vazio, useAviso, EntradaDeTexto } from '@/components/ui';
import { useDados } from '@/dados/dados';
import { useNasceSoMeu } from '@/dados/origem';
import { novoId } from '@/dados/fila';
import { useHabitos } from '@/dados/habitos';
import { lerProjeto, progressoDoProjeto, projetosDe } from '@/dados/regras/projetos';
import { useTema } from '@/tema/TemaProvider';

type Pagina = { k: 'lista' } | { k: 'novo' };

/* a lista e o Novo projeto ficam na janela; o projeto abre na página dele (/projeto/[id], Gus 25/10) */
/* doPessoal: o + do Pessoal leva para Tarefas (?pessoal=1), então a rota de agora não diz de onde veio */
export function JanelaProjetos({ aberta, aoFechar, doPessoal }: { aberta: boolean; aoFechar: () => void; doPessoal?: boolean }) {
  const router = useRouter();
  const [pag, setPag] = useState<Pagina>({ k: 'lista' });
  const fechar = () => (setPag({ k: 'lista' }), aoFechar());
  const ir = (id: string) => (fechar(), router.navigate({ pathname: '/projeto/[id]', params: { id } }));
  return (
    <Janela aberta={aberta} titulo={pag.k === 'novo' ? 'Novo projeto' : 'Projetos'} aoFechar={fechar} aoVoltar={pag.k !== 'lista' ? () => setPag({ k: 'lista' }) : undefined}>
      {!aberta ? null : pag.k === 'novo' ? <Novo aoCriar={ir} doPessoal={doPessoal} /> : <Lista aoAbrir={ir} aoNovo={() => setPag({ k: 'novo' })} />}
    </Janela>
  );
}

function Lista({ aoAbrir, aoNovo }: { aoAbrir: (id: string) => void; aoNovo: () => void }) {
  const { dados, eu } = useDados();
  const ps = eu ? projetosDe(dados.habitos, eu) : [];
  if (!ps.length)
    return (
      <Grupo>
        <Vazio
          icone={ClipboardList}
          titulo="Nenhum projeto"
          texto="Divida algo grande em etapas: reforma, mudança, quarto do bebê."
          botao={{ titulo: 'Novo projeto', aoTocar: aoNovo }}
        />
      </Grupo>
    );
  return (
    <>
      <Grupo>
        {ps.map(g => {
          const P = progressoDoProjeto(g, dados.entradas, dados.conclusoes);
          return (
            <Pressable
              key={g.id}
              accessibilityRole="button"
              accessibilityLabel={`${g.title}, ${P.texto}`}
              onPress={() => aoAbrir(g.id)}
              className="min-h-toque gap-2 px-4 py-3 active:opacity-70">
              <View className="flex-row items-center gap-3">
                <Texto className="flex-1" numberOfLines={2}>
                  {g.title}
                </Texto>
                <Texto estilo="detalhe" tom={P.total && P.feitas >= P.total ? 'feito' : 'suave'}>
                  {g.status === 'done' ? 'concluído' : P.texto}
                </Texto>
              </View>
              <Barra pct={P.pct} rotulo={`${g.title}: ${P.texto}`} cor={P.total && P.feitas >= P.total ? 'success' : 'grafico-1'} />
            </Pressable>
          );
        })}
      </Grupo>
      <Botao titulo="Novo projeto" icone={Plus} onPress={aoNovo} />
    </>
  );
}

/* o campo de uma etapa nova, com o + (o tsubadd do PWA) */
export function NovaEtapa({ aoPor, rotulo, dica }: { aoPor: (t: string) => void; rotulo: string; dica: string }) {
  const { cores } = useTema();
  const [t, setT] = useState('');
  const campo = useRef<CampoRef>(null);
  const por = () => {
    const v = t.trim();
    if (!v) return campo.current?.focus();
    aoPor(v.slice(0, 80));
    setT('');
    setTimeout(() => campo.current?.focus(), 30);
  };
  return (
    <View className="min-h-toque flex-row items-center pl-4 pr-1">
      <EntradaDeTexto
        ref={campo}
        value={t}
        onChangeText={setT}
        onSubmitEditing={por}
        submitBehavior="submit"
        returnKeyType="done"
        maxLength={80}
        placeholder={dica}
        placeholderTextColor={cores.exemplo}
        accessibilityLabel={rotulo}
        className="min-h-toque min-w-0 flex-1 font-regular text-campo text-foreground"
      />
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Adicionar etapa"
        disabled={!t.trim()}
        onPress={por}
        className="min-h-toque min-w-toque items-center justify-center disabled:opacity-40">
        <Icone icone={Plus} tamanho={22} cor="destaque" />
      </Pressable>
    </View>
  );
}

function Novo({ aoCriar, doPessoal }: { aoCriar: (id: string) => void; doPessoal?: boolean }) {
  const lin = useAberta();
  const { dados } = useDados();
  const { criar } = useHabitos();
  const aviso = useAviso();
  const [nome, setNome] = useState('');
  const [etapas, setEtapas] = useState<string[]>([]);
  const soMeu = useNasceSoMeu() || !!doPessoal; // criado a partir do Pessoal nasce "Só eu" (Gus, 06/12/2026)
  const [quem, setQuem] = useState<'casa' | 'eu'>(soMeu ? 'eu' : 'casa');
  const [erro, setErro] = useState<{ k: string; t: string } | null>(null);
  const junto = dados.membros.length > 1;
  const salvar = () => {
    const r = lerProjeto(nome, etapas, [], novoId);
    if ('erro' in r && r.erro) return setErro({ k: r.erro[0], t: r.erro[1] });
    const priv = !junto || quem === 'eu';
    const { g, desfazer } = criar({ kind: 'steps', title: r.nome!, emoji: '📋', steps: r.steps!, private: priv, contrib: priv ? 'me' : 'all' });
    if (!g) return;
    aviso(`Projeto criado: ${g.title}`, { desfazer });
    aoCriar(g.id);
  };
  return (
    <>
      <Campo
        rotulo="Nome do projeto"
        value={nome}
        onChangeText={v => (setNome(v), setErro(null))}
        placeholder="Reformar o banheiro"
        maxLength={60}
        erro={erro?.k === 'titulo' ? erro.t : null}
      />
      <Grupo rotulo="Etapas" nota={erro?.k === 'etapa' ? undefined : 'Uma etapa por vez, na ordem em que vão acontecer.'}>
        {etapas.map((t, i) => (
          <View key={`${i}-${t}`} className="min-h-toque flex-row items-center pl-4 pr-1">
            <Texto className="flex-1">{t}</Texto>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={`Tirar a etapa ${t}`}
              onPress={() => {
                const antes = etapas;
                setEtapas(etapas.filter((_, j) => j !== i));
                aviso('Etapa tirada', { desfazer: () => setEtapas(antes) });
              }}
              className="min-h-toque min-w-toque items-center justify-center">
              <Icone icone={X} tamanho={18} cor="muted-foreground" />
            </Pressable>
          </View>
        ))}
        <NovaEtapa
          aoPor={t => (setEtapas(xs => [...xs, t]), setErro(null))}
          rotulo="Nova etapa"
          dica={etapas.length ? 'Mais uma etapa' : 'Primeira etapa, como “escolher o piso”'}
        />
      </Grupo>
      {erro?.k === 'etapa' ? (
        <Texto estilo="detalhe" tom="atrasado" className="-mt-4 mb-4 ml-2" accessibilityLiveRegion="polite">
          {erro.t}
        </Texto>
      ) : null}
      {junto ? (
        <Grupo>
          <QuemVe soEu={quem === 'eu'} aoMudar={v => setQuem(v ? 'eu' : 'casa')} aberta={lin.aberta === 've'} aoAbrir={() => lin.abrir('ve')} />
        </Grupo>
      ) : null}
      <Botao titulo="Criar projeto" onPress={salvar} />
    </>
  );
}
