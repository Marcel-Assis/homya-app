/* Projetos (Tarefas › Projetos, SHEETS.projetos do PWA): a lista dos projetos com a barra de etapas, a página de um projeto
   (marcar a etapa com Desfazer, adicionar etapa, concluir, excluir com Desfazer) e o Novo projeto (nome, etapas, quem vê).
   A etapa ligada a uma tarefa se marca sozinha quando a tarefa é concluída. */
import { useRef, useState } from 'react';
import { Pressable, TextInput, View } from 'react-native';
import { Check, ClipboardList, Plus, Trash2, X } from 'lucide-react-native';

import { Barra, Botao, Campo, type CampoRef, Grupo, Icone, Janela, LinhaItem, QuemVe, Texto, useAberta, Vazio, useAviso } from '@/components/ui';
import { useDados } from '@/dados/dados';
import { novoId } from '@/dados/fila';
import { useHabitos } from '@/dados/habitos';
import type { Habito } from '@/dados/regras/habitos/base';
import { lerProjeto, progressoDoProjeto, projetosDe, type Etapa } from '@/dados/regras/projetos';
import { curto } from '@/lib/datas';
import { useTema } from '@/tema/TemaProvider';

type Pagina = { k: 'lista' } | { k: 'ver'; id: string } | { k: 'novo' };

export function JanelaProjetos({ aberta, aoFechar }: { aberta: boolean; aoFechar: () => void }) {
  const [pag, setPag] = useState<Pagina>({ k: 'lista' });
  const fechar = () => (setPag({ k: 'lista' }), aoFechar());
  const { dados } = useDados();
  const g = pag.k === 'ver' ? dados.habitos.find(x => x.id === pag.id) : null;
  const titulo = pag.k === 'novo' ? 'Novo projeto' : g ? g.title : 'Projetos';
  return (
    <Janela aberta={aberta} titulo={titulo} aoFechar={fechar} aoVoltar={pag.k !== 'lista' ? () => setPag({ k: 'lista' }) : undefined}>
      {!aberta ? null : pag.k === 'novo' ? (
        <Novo aoCriar={id => setPag({ k: 'ver', id })} />
      ) : g ? (
        <Ver g={g} aoSair={() => setPag({ k: 'lista' })} />
      ) : (
        <Lista aoAbrir={id => setPag({ k: 'ver', id })} aoNovo={() => setPag({ k: 'novo' })} />
      )}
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
function NovaEtapa({ aoPor, rotulo, dica }: { aoPor: (t: string) => void; rotulo: string; dica: string }) {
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
      <TextInput
        ref={campo}
        value={t}
        onChangeText={setT}
        onSubmitEditing={por}
        submitBehavior="submit"
        returnKeyType="done"
        maxLength={80}
        placeholder={dica}
        placeholderTextColor={cores['muted-foreground']}
        accessibilityLabel={rotulo}
        className="min-h-toque min-w-0 flex-1 font-regular text-corpo text-foreground"
      />
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Adicionar etapa"
        disabled={!t.trim()}
        onPress={por}
        className="min-h-toque min-w-toque items-center justify-center disabled:opacity-40">
        <Icone icone={Plus} tamanho={22} />
      </Pressable>
    </View>
  );
}

function Novo({ aoCriar }: { aoCriar: (id: string) => void }) {
  const lin = useAberta();
  const { dados } = useDados();
  const { criar } = useHabitos();
  const aviso = useAviso();
  const [nome, setNome] = useState('');
  const [etapas, setEtapas] = useState<string[]>([]);
  const [quem, setQuem] = useState<'casa' | 'eu'>('casa');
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

function Ver({ g, aoSair }: { g: Habito; aoSair: () => void }) {
  const { dados, eu } = useDados();
  const { registrar, apagarRegistro, salvar, conquistar, reabrir, excluir } = useHabitos();
  const aviso = useAviso();
  const P = progressoDoProjeto(g, dados.entradas, dados.conclusoes);
  const dono = g.created_by === eu;
  const aberto = g.status === 'active';
  const nome = (uid: string | null) => (uid === eu ? 'você' : (dados.membros.find(m => m.user_id === uid)?.display_name ?? ''));
  return (
    <>
      <View className="mb-6 gap-2 px-2">
        <Texto estilo="numero">{P.texto}</Texto>
        <Barra pct={P.pct} rotulo={`${g.title}: ${P.texto}`} cor={P.total && P.feitas >= P.total ? 'success' : 'grafico-1'} />
      </View>
      <Grupo rotulo="Etapas">
        {P.etapas.map(({ x, st }) => {
          const meu = !st?.entrada || st.entrada.user_id === eu || dono;
          return (
            <LinhaItem
              key={x.id}
              titulo={x.t}
              feito={!!st}
              detalhe={st ? [`${nome(st.uid)}${st.dia ? ` · ${curto(st.dia)}` : ''}`, st.sozinha ? 'pela tarefa' : ''] : x.link?.k === 'task' ? ['vira feita com a tarefa'] : []}
              rotuloConcluir={st ? `Desmarcar ${x.t}` : `Marcar ${x.t}`}
              aoConcluir={aberto && !st ? () => aviso(`Etapa feita: ${x.t}`, { desfazer: registrar(g, 1, { note: x.id }).desfazer }) : undefined}
              aoDesmarcar={aberto && st?.entrada && meu ? () => aviso(`Etapa desmarcada: ${x.t}`, { desfazer: apagarRegistro(st.entrada!) }) : undefined}
            />
          );
        })}
        {aberto && dono && P.total < 30 ? (
          <NovaEtapa
            rotulo="Nova etapa"
            dica="Adicionar etapa"
            aoPor={t => {
              const steps: Etapa[] = [...((g.steps as Etapa[]) ?? []), { id: novoId().slice(0, 8), t }];
              aviso(`Etapa adicionada: ${t}`, { desfazer: salvar(g, { steps }) });
            }}
          />
        ) : null}
      </Grupo>
      {dono ? (
        <View className="gap-3">
          {aberto ? (
            <Botao
              titulo="Concluir projeto"
              icone={Check}
              tipo={P.total && P.feitas >= P.total ? 'principal' : 'contorno'}
              onPress={() => aviso(`Projeto concluído: ${g.title}`, { desfazer: conquistar(g) })}
            />
          ) : (
            <Botao titulo="Reabrir projeto" tipo="contorno" onPress={() => aviso(`Projeto reaberto: ${g.title}`, { desfazer: reabrir(g) })} />
          )}
          <Botao
            titulo="Excluir projeto"
            tipo="perigo"
            icone={Trash2}
            onPress={() => {
              const { desfazer } = excluir(g);
              aoSair();
              aviso(`Projeto excluído: ${g.title}`, { desfazer });
            }}
          />
        </View>
      ) : null}
    </>
  );
}
