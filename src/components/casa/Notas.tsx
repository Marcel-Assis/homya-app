/* Anotações, como js/notas.js do PWA, numa página (Gus, 25/10), na raiz (/notas): o Hoje, o Eu e a Casa abrem, e o voltar e a aba
   acesa seguem de onde a pessoa veio (de: hoje, eu ou casa). A casa · Só eu (as mesmas palavras do "Quem vê"), a busca a
   partir de 5, o que vence logo no alto, as fixadas, cada pasta e, recolhidas no fim, as arquivadas. A anotação é uma página inteira
   (/nota/[id]): título e texto, a lista com caixinhas, quem vê e as opções raras em linhas (lembrete, vence em e pasta abrem numa
   janela; fixar). Nova: "Adicionar anotação" no fim; já gravada: "Salvar" no alto, e sair também grava. A de outra pessoa só se lê. */
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Pressable, Share, View } from 'react-native';
import { useFocusEffect, useLocalSearchParams, useRouter } from 'expo-router';
import { Archive, Bell, Bookmark, CalendarClock, Check, CheckSquare, Folder, ListChecks, Lock, NotebookPen, Plus, Search, Send, ShoppingCart, X } from 'lucide-react-native';

import { Avatar } from '@/components/Avatar';
import { Botao, Campo, Fichas, Grupo, Icone, Janela, Linha, LinhaChave, QuemVe, Segmentado, Texto, Vazio, useAberta, useAviso } from '@/components/ui';
import { Tela } from '@/components/ui/Tela';
import { useCompras } from '@/dados/compras';
import { useDados } from '@/dados/dados';
import { novoId } from '@/dados/fila';
import { useNotas, type NotaNova } from '@/dados/notas';
import { useGravarMeta, useMetas } from '@/dados/metas';
import { pastaDaMeta } from '@/dados/regras/metas';
import { usePode } from '@/dados/pontos';
import {
  detalheDaNota,
  diaDoVence,
  erroDoLembrete,
  gruposDaLista,
  haQuanto,
  itensDa,
  ITENS_MAX,
  juntarNota,
  lembreteAberto,
  lerData,
  modelosEm,
  mostrarData,
  notasVisiveis,
  PASTA_CASA,
  pastaNova,
  pastasDe,
  separarNota,
  textoDoLembrete,
  textoParaEnviar,
  tituloDa,
  type ItemNota,
  type Nota,
  type Visao,
} from '@/dados/regras/notas';
import { diaLocal, hojeStr } from '@/lib/datas';
import { LinhasDiaHora, lerHora } from './Quando';

type Form = {
  id: string | null;
  titulo: string;
  texto: string;
  itens: ItemNota[];
  lista: boolean;
  priv: boolean;
  fixada: boolean;
  pasta: string;
  dia: string;
  hora: string;
  vence: string;
};
const p2 = (n: number) => String(n).padStart(2, '0');

function formDe(n: Nota | null, f: Partial<Form> = {}): Form {
  const s = n ? separarNota(n.body) : { titulo: '', texto: '' };
  const r = n && lembreteAberto(n) ? new Date(n.remind_at as string) : null;
  return {
    id: n?.id ?? null,
    titulo: s.titulo,
    texto: s.texto,
    itens: itensDa(n).map(x => ({ ...x })),
    lista: false,
    priv: !!n?.private,
    fixada: !!n?.pinned,
    pasta: n?.folder ?? '',
    dia: r ? diaLocal(r.toISOString()) : '',
    hora: r ? `${p2(r.getHours())}:${p2(r.getMinutes())}` : '',
    vence: n?.due_on ? mostrarData(n.due_on) : '',
    ...f,
  };
}

/* Anotações, a página (Gus, 25/10): v = "mine" abre em Só eu (Minhas anotações do Eu, o sino); de = o nome de onde veio */
/* de onde a pessoa abriu: o nome do voltar, o endereço e a aba que fica acesa (sem "de", a Casa, como antes) */
type Origem = { de: 'hoje' | 'eu' | 'casa'; nome: string; rota: '/' | '/eu' | '/casa'; aba: 'index' | 'eu' | 'casa' };
export const origemDas = (de?: string): Origem =>
  de === 'hoje' ? { de, nome: 'Hoje', rota: '/', aba: 'index' } : de === 'eu' ? { de, nome: 'Eu', rota: '/eu', aba: 'eu' } : { de: 'casa', nome: 'Casa', rota: '/casa', aba: 'casa' };

export function PaginaNotas() {
  const q = useLocalSearchParams<{ v?: string; de?: string }>();
  const router = useRouter();
  const { dados } = useDados();
  const [visao, setVisao] = useState<Visao>(q.v === 'mine' ? 'mine' : 'house');
  useEffect(() => {
    if (q.v === 'mine' || q.v === 'house') setVisao(q.v);
  }, [q.v]);
  const varias = dados.membros.length > 1;
  const o = origemDas(q.de);
  const abrir = (n: Nota | null, extra?: { modelo?: string }, sec?: 'vence') =>
    router.push({
      pathname: '/nota/[id]',
      params: { id: n?.id ?? 'nova', de: o.de, ...(n ? {} : { v: !varias || visao === 'mine' ? 'mine' : 'house' }), ...(extra?.modelo ? { modelo: extra.modelo } : {}), ...(sec ? { sec } : {}) },
    });
  return (
    <Tela titulo="Anotações" voltar={[o.nome, o.rota]} aba={o.aba}>
      <Lista visao={visao} setVisao={setVisao} abrir={abrir} />
    </Tela>
  );
}

/* a anotação em página inteira: id = "nova" para criar (v: quem vê; modelo: um dos modelos prontos; sec: "vence" já abre a data).
   A sua grava ao sair (o voltar, outra aba) e no "Salvar" do alto; a nova tem "Adicionar anotação" no fim. A de outra pessoa só se lê. */
export function PaginaDaNota() {
  const q = useLocalSearchParams<{ id: string; v?: string; modelo?: string; sec?: string; de?: string; meta?: string; passo?: string }>();
  const o = origemDas(q.de);
  const router = useRouter();
  const { notas, salvar } = useNotas();
  /* aberta de uma meta (Gus, 31/10): a nova entra na pasta da meta e fica ligada a ela (ou ao passo); o voltar leva à meta */
  const { metas } = useMetas();
  const { ligarNota } = useGravarMeta();
  const daMeta = q.meta ? (metas.find(x => x.id === q.meta) ?? null) : null;
  const { dados, eu } = useDados();
  const aviso = useAviso();
  const varias = dados.membros.length > 1;
  const nova = q.id === 'nova';
  const n0 = nova ? null : (notas.find(n => n.id === q.id) ?? null);
  const inicio = (): Form => {
    if (!nova) return formDe(n0);
    if (daMeta) return formDe(null, { pasta: pastaDaMeta(daMeta.title), priv: !varias || !!daMeta.private });
    const m = q.modelo ? modelosEm(notas, 'all').find(x => x[0] === q.modelo) : null;
    return formDe(null, m ? { titulo: m[1], texto: m[2], pasta: PASTA_CASA, priv: varias ? m[3] : true } : { priv: !varias || q.v === 'mine' });
  };
  const [f, setF] = useState<Form>(inicio);
  const [sec, setSec] = useState<'rem' | 'vence' | 'pasta' | null>(q.sec === 'vence' ? 'vence' : null);
  const [erro, setErro] = useState<{ k: 'titulo' | 'rem' | 'vence'; m: string } | null>(null);
  /* depois de excluir, arquivar ou adicionar, sair não grava de novo */
  const pronto = useRef(false);
  /* outra anotação na mesma página (o menu reaproveita a tela): começa do zero, com o título em foco de novo */
  const [vez, setVez] = useState(0);
  const zerar = () => {
    setVez(v => v + 1);
    setF(inicio());
    setErro(null);
    setSec(q.sec === 'vence' ? 'vence' : null);
    pronto.current = false;
  };
  useEffect(zerar, [q.id, q.modelo, q.v]); // eslint-disable-line react-hooks/exhaustive-deps
  /* a nova já gravada (ao sair ou no "Adicionar"): abrir "Nova anotação" de novo começa em branco */
  useFocusEffect(
    useCallback(() => {
      if (nova && pronto.current) zerar();
    }, [nova]), // eslint-disable-line react-hooks/exhaustive-deps
  );
  const minha = !n0 || n0.created_by === eu;

  /* o que a página grava (ou o erro, que fica embaixo do campo) */
  const ler = (): { x: NotaNova } | { erro: { k: 'titulo' | 'rem' | 'vence'; m: string } } | null => {
    const body = juntarNota(f.titulo, f.texto),
      itens = f.itens.filter(x => x.t.trim());
    if (!body.trim() && !itens.length) return null;
    let remind: string | null = null;
    if (f.dia) {
      const h = lerHora(f.hora || '09:00');
      if (!h) return { erro: { k: 'rem', m: 'Escreva a hora como 20:30.' } };
      const at = new Date(`${f.dia}T${h}:00`),
        e = erroDoLembrete(at, n0 && lembreteAberto(n0) ? new Date(n0.remind_at as string).toISOString() : null);
      if (e) return { erro: { k: 'rem', m: e } };
      remind = at.toISOString();
    }
    const due = f.vence.trim() ? lerData(f.vence) : null;
    if (f.vence.trim() && !due) return { erro: { k: 'vence', m: 'Escreva a data como 10/03/2027.' } };
    return { x: { body, folder: f.pasta || null, items: itens.length ? itens : null, private: varias ? f.priv : true, pinned: f.fixada, remind_at: remind, due_on: due } };
  };
  /* grava e diz o que fez; false: ficou um erro na tela. saindo: a página já fechou, o erro vai no aviso */
  const gravar = (como: 'add' | 'fechar' | 'saindo') => {
    if (!minha || pronto.current) return true;
    const r = ler();
    if (!r) {
      if (como === 'add') {
        setErro({ k: 'titulo', m: 'Escreva o título da anotação.' });
        return false;
      }
      return true;
    }
    if ('erro' in r) {
      if (como === 'saindo') {
        aviso(`Anotação não salva: ${r.erro.m}`);
        return true;
      }
      setErro(r.erro);
      if (r.erro.k !== 'titulo') setSec(r.erro.k);
      return false;
    }
    /* sem mudança, só sai */
    if (n0 && JSON.stringify(formDe(n0)) === JSON.stringify({ ...f, lista: false })) return true;
    const s0 = salvar(f.id, r.x);
    const ligou = s0 && !n0 && daMeta ? ligarNota(daMeta, s0.id, q.passo ?? '') : null;
    const s = s0 && ligou ? { ...s0, desfazer: () => (ligou(), s0.desfazer()) } : s0;
    if (s && ligou) aviso(`Anotação salva em ${daMeta!.title}`, { desfazer: s.desfazer });
    else if (s) {
      const lembrete = r.x.remind_at && r.x.remind_at !== (n0?.remind_at ?? null) ? `. Lembrete ${textoDoLembrete(r.x.remind_at)}` : '';
      aviso((n0 ? 'Alterações salvas' : r.x.folder ? `Anotação salva em ${r.x.folder}` : 'Anotação salva') + lembrete, { desfazer: s.desfazer });
    }
    /* a nova foi gravada: a página continua com id "nova", e sair não pode gravar outra */
    if (!n0) pronto.current = true;
    return true;
  };
  const ultimo = useRef(gravar);
  ultimo.current = gravar;
  useFocusEffect(useCallback(() => () => void ultimo.current('saindo'), []));
  const sair = () => (router.canGoBack() ? router.back() : router.navigate({ pathname: '/notas', params: { de: o.de } }));
  const titulo = n0 ? 'Anotação' : 'Nova anotação';
  return (
    <Tela
      titulo={titulo}
      voltar={daMeta ? [daMeta.title, { pathname: '/meta/[id]', params: { id: daMeta.id } }] : ['Anotações', { pathname: '/notas', params: { de: o.de } }]}
      aba={daMeta ? 'metas' : o.aba}
      direita={
        n0 && minha ? (
          <Pressable accessibilityRole="button" onPress={() => gravar('fechar') && sair()} className="min-h-toque justify-center px-2">
            <Texto estilo="botao" tom="destaque">
              Salvar
            </Texto>
          </Pressable>
        ) : undefined
      }>
      {!nova && !n0 ? (
        <Vazio icone={NotebookPen} titulo="Anotação não encontrada" texto="Ela foi excluída ou você não vê mais. Volte para as anotações." />
      ) : !minha && n0 ? (
        <Leitura n={n0} aoPronto={sair} />
      ) : (
        <Edicao
          key={vez}
          f={f}
          setF={setF}
          n0={n0}
          erro={erro?.k === 'titulo' ? erro.m : null}
          limpar={() => setErro(null)}
          ir={setSec}
          aoAdicionar={() => gravar('add') && sair()}
          aoSair={() => {
            pronto.current = true;
            sair();
          }}
          antes={() => gravar('fechar')}
        />
      )}
      <Janela aberta={!!sec} titulo={sec === 'rem' ? 'Lembrete' : sec === 'vence' ? 'Vence em' : 'Pasta'} aoFechar={() => setSec(null)}>
        {sec ? (
          <>
            <Secao sec={sec} f={f} setF={setF} erro={erro} limpar={() => setErro(null)} pastas={pastasDe(notas)} />
            <Botao titulo="Pronto" className="mt-4" onPress={() => setSec(null)} />
          </>
        ) : null}
      </Janela>
    </Tela>
  );
}

/* ---------- a lista ---------- */
function Lista({ visao, setVisao, abrir }: { visao: Visao; setVisao: (v: Visao) => void; abrir: (n: Nota | null, f?: { modelo?: string }, sec?: 'vence') => void }) {
  const { notas, eu } = useNotas();
  const { dados } = useDados();
  const [q, setQ] = useState('');
  const [arq, setArq] = useState(false);
  const varias = dados.membros.length > 1;
  const v: Visao = varias ? visao : 'all';
  const xs = useMemo(() => notasVisiveis(notas, v, q), [notas, v, q]);
  const { grupos, arquivadas } = gruposDaLista(xs, notas);
  const modelos = !q.trim() && notas.length ? modelosEm(notas, v) : [];
  const modelo = (k: string) => {
    const m = modelosEm(notas, 'all').find(x => x[0] === k);
    if (m) abrir(null, { modelo: k }, m[4] ? 'vence' : undefined);
  };
  const busca = notas.length >= 5 || q;
  return (
    <>
      {varias ? (
        <View className="mb-4">
          <Segmentado
            rotulo="Quem vê"
            opcoes={[
              ['house', 'A casa'],
              ['mine', 'Só eu'],
            ]}
            valor={visao === 'mine' ? 'mine' : 'house'}
            aoMudar={setVisao}
          />
        </View>
      ) : null}
      {busca ? <Campo rotulo="Buscar nas anotações" value={q} onChangeText={setQ} placeholder="Senha, receita, CNH…" autoCorrect={false} /> : null}
      {/* criar em linha com +, num grupo só dela, como o Novo hábito do Eu (antes era um botão grande em degradê) */}
      {xs.length ? (
        <Grupo>
          <Linha titulo="Nova anotação" icone={Plus} aoTocar={() => abrir(null)} />
        </Grupo>
      ) : null}
      {grupos.map(g => (
        <Grupo key={g.k} rotulo={g.nome || undefined}>
          {g.notas.map(n => (
            <LinhaNota key={n.id} n={n} minha={n.created_by === eu} busca={!!q.trim()} varias={varias} aoTocar={() => abrir(n)} />
          ))}
        </Grupo>
      ))}
      {!xs.length ? (
        q.trim() ? (
          <Vazio
            icone={Search}
            titulo="Nada encontrado"
            texto={`Nenhuma anotação com “${q.trim()}”. Tente outra palavra.`}
            botao={{ titulo: 'Limpar busca', aoTocar: () => setQ('') }}
          />
        ) : v === 'mine' ? (
          <Vazio
            icone={NotebookPen}
            titulo="Suas anotações"
            texto="Guarde ideias, listas e o que quiser lembrar. Só você vê o que está aqui."
            botao={{ titulo: 'Nova anotação', aoTocar: () => abrir(null) }}
          />
        ) : (
          <>
            <Vazio
              icone={NotebookPen}
              titulo={varias ? 'Nada da casa ainda' : 'Nenhuma anotação ainda'}
              texto="Anote o que todos precisam saber, como a senha do Wi-Fi."
              botao={{ titulo: 'Nova anotação', aoTocar: () => abrir(null) }}
            />
            <Fichas
              rotulo="Modelos"
              opcoes={modelosEm(notas, varias ? 'house' : 'all')
                .slice(0, 3)
                .map(m => [m[0], m[1]] as [string, string])}
              valor={null}
              aoTocar={modelo}
              className="mb-6 justify-center"
            />
          </>
        )
      ) : null}
      {modelos.length ? (
        <>
          <Texto estilo="rotulo" tom="suave" className="mb-2 px-4">
            {v === 'mine' ? 'Documentos' : 'Pasta da casa'}
          </Texto>
          <Fichas rotulo="Modelos" opcoes={modelos.map(m => [m[0], m[1]] as [string, string])} valor={null} aoTocar={modelo} />
          <Texto estilo="detalhe" tom="suave" className="mb-6 mt-2 px-4">
            {v === 'mine'
              ? 'Um toque cria o documento, só seu, com “Vence em” e aviso 30 e 7 dias antes.'
              : `Um toque cria a anotação na pasta ${PASTA_CASA}. Documentos ganham “Vence em”, com aviso 30 e 7 dias antes.`}
          </Texto>
        </>
      ) : null}
      {arquivadas.length ? (
        <Grupo>
          <Linha icone={Archive} titulo={`Arquivadas (${arquivadas.length})`} valor={arq || q ? 'Esconder' : 'Mostrar'} aoTocar={() => setArq(a => !a)} />
          {arq || q.trim() ? arquivadas.map(n => <LinhaNota key={n.id} n={n} minha={n.created_by === eu} busca={!!q.trim()} varias={varias} aoTocar={() => abrir(n)} />) : null}
        </Grupo>
      ) : null}
    </>
  );
}
export function LinhaNota({ n, minha, busca, varias, aoTocar }: { n: Nota; minha: boolean; busca: boolean; varias: boolean; aoTocar: () => void }) {
  const { dados } = useDados();
  const d = detalheDaNota(n, minha) ?? { texto: haQuanto(n.updated_at || n.created_at), estado: 'normal' as const };
  const autor = dados.membros.find(m => m.user_id === n.created_by);
  const cadeado = minha && n.private && varias && busca;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`Abrir ${tituloDa(n)}, ${d.texto}`}
      onPress={aoTocar}
      className="min-h-toque flex-row items-center gap-3 px-4 py-3 active:bg-accent">
      <View className="flex-1">
        <Texto numberOfLines={2}>{tituloDa(n)}</Texto>
        <View className="flex-row items-center gap-1">
          {cadeado ? <Icone icone={Lock} tamanho={12} cor="muted-foreground" /> : null}
          {d.lembrete ? <Icone icone={Bell} tamanho={12} cor="muted-foreground" /> : null}
          <Texto estilo="detalhe" tom={d.estado === 'normal' ? 'suave' : d.estado} numberOfLines={1} className="flex-1">
            {d.texto}
          </Texto>
        </View>
      </View>
      {!minha && autor ? <Avatar nome={autor.display_name} tamanho={24} foto={autor.photo} emoji={autor.avatar} /> : null}
    </Pressable>
  );
}

/* ---------- a sua anotação ---------- */
function Edicao({
  f,
  setF,
  n0,
  erro,
  limpar,
  ir,
  aoAdicionar,
  aoSair,
  antes,
}: {
  f: Form;
  setF: (f: Form | ((f: Form) => Form)) => void;
  n0: Nota | null;
  erro: string | null;
  limpar: () => void;
  ir: (s: 'rem' | 'vence' | 'pasta') => void;
  aoAdicionar: () => void;
  aoSair: () => void;
  antes: () => boolean;
}) {
  const lin = useAberta();
  const { dados } = useDados();
  const { itens: gravarItens, arquivar, excluir } = useNotas();
  const aviso = useAviso();
  const [novo, setNovo] = useState('');
  const varias = dados.membros.length > 1;
  const mudarItens = (lista: ItemNota[]) => {
    setF(x => ({ ...x, itens: lista }));
    if (n0) gravarItens(n0, lista); // na anotação já gravada, marcar grava na hora
  };
  const addItem = () => {
    const t = novo.trim().slice(0, 80);
    if (!t || f.itens.length >= ITENS_MAX) return;
    setF(x => ({ ...x, itens: [...x.itens, { id: novoId().slice(0, 8), t, done: false }] }));
    setNovo('');
  };
  const lembrete = f.dia ? textoDoLembrete(new Date(`${f.dia}T${lerHora(f.hora || '09:00') ?? '09:00'}:00`).toISOString()) : 'Nenhum';
  const vence = lerData(f.vence);
  return (
    <>
      <Campo
        rotulo="Título"
        value={f.titulo}
        onChangeText={t => {
          setF(x => ({ ...x, titulo: t }));
          limpar();
        }}
        maxLength={120}
        placeholder="Título"
        autoFocus={!n0}
        erro={erro}
      />
      <Campo
        rotulo="Texto"
        value={f.texto}
        onChangeText={t => setF(x => ({ ...x, texto: t }))}
        multiline
        maxLength={4000}
        placeholder="Escreva mais, se quiser"
        className="min-h-[120px] rounded-lg"
        textAlignVertical="top"
      />
      {f.itens.length || f.lista ? (
        <Grupo rotulo={f.itens.length ? `Lista · ${f.itens.filter(x => x.done).length} de ${f.itens.length}` : 'Lista'}>
          {f.itens.map((x, i) => (
            <View key={x.id} className="min-h-toque flex-row items-center gap-1 pl-2 pr-1">
              <Pressable
                accessibilityRole="checkbox"
                accessibilityState={{ checked: x.done }}
                accessibilityLabel={x.t}
                onPress={() => mudarItens(f.itens.map((y, j) => (j === i ? { ...y, done: !y.done } : y)))}
                className="h-11 w-11 items-center justify-center">
                <View className={x.done ? 'h-6 w-6 items-center justify-center rounded-full bg-success' : 'h-6 w-6 rounded-full border-2 border-input'}>
                  {x.done ? <Icone icone={Check} tamanho={14} cor="capa-texto" /> : null}
                </View>
              </Pressable>
              <Texto className="flex-1" tom={x.done ? 'suave' : 'normal'}>
                {x.t}
              </Texto>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={`Excluir ${x.t}`}
                onPress={() => {
                  const antesL = f.itens;
                  mudarItens(f.itens.filter((_, j) => j !== i));
                  aviso('Item excluído', { desfazer: () => mudarItens(antesL) });
                }}
                className="h-11 w-11 items-center justify-center">
                <Icone icone={X} tamanho={18} cor="muted-foreground" />
              </Pressable>
            </View>
          ))}
          {f.itens.length < ITENS_MAX ? (
            <View className="flex-row items-center gap-2 px-3 py-2">
              <View className="flex-1">
                <Campo rotulo="Novo item" value={novo} onChangeText={setNovo} maxLength={80} placeholder="Adicionar item à lista" onSubmitEditing={addItem} returnKeyType="done" />
              </View>
              <Pressable accessibilityRole="button" accessibilityLabel="Adicionar item" onPress={addItem} className="mt-3 h-11 w-11 items-center justify-center">
                <Icone icone={Plus} tamanho={22} cor="destaque" />
              </Pressable>
            </View>
          ) : null}
        </Grupo>
      ) : (
        <Botao tipo="texto" icone={ListChecks} titulo="Adicionar lista com caixinhas" className="mb-4 self-start" onPress={() => setF(x => ({ ...x, lista: true }))} />
      )}
      {varias ? (
        <Grupo>
          <QuemVe soEu={f.priv} aoMudar={v => setF(x => ({ ...x, priv: v }))} aberta={lin.aberta === 've'} aoAbrir={() => lin.abrir('ve')} />
        </Grupo>
      ) : null}
      <Grupo rotulo="Mais opções">
        <Linha icone={Bell} titulo="Lembrete" valor={lembrete} aoTocar={() => ir('rem')} />
        <Linha icone={CalendarClock} titulo="Vence em" valor={vence ? diaDoVence(vence) : 'Nunca'} aoTocar={() => ir('vence')} />
        <Linha icone={Folder} titulo="Pasta" valor={f.pasta || 'Nenhuma'} aoTocar={() => ir('pasta')} />
        <LinhaChave icone={Bookmark} titulo="Fixar no topo" ligado={f.fixada} aoMudar={v => setF(x => ({ ...x, fixada: v }))} />
      </Grupo>
      {n0 ? (
        <>
          <Transformar n={n0} antes={antes} />
          <Grupo nota={n0.archived ? undefined : 'Arquivada, ela sai da lista e fica guardada no fim, em “Arquivadas”.'}>
            <Linha icone={Send} titulo="Enviar cópia" aoTocar={() => enviar(n0)} />
            <Linha
              icone={Archive}
              titulo={n0.archived ? 'Tirar do arquivo' : 'Arquivar'}
              aoTocar={() => {
                antes();
                const d = arquivar(n0);
                aviso(n0.archived ? 'Anotação de volta à lista' : 'Anotação arquivada', { desfazer: d });
                aoSair();
              }}
            />
          </Grupo>
          <Botao
            tipo="perigo"
            titulo="Excluir anotação"
            onPress={() => {
              const d = excluir(n0);
              aviso('Anotação excluída', { desfazer: d });
              aoSair();
            }}
          />
        </>
      ) : (
        <Botao titulo="Adicionar anotação" onPress={aoAdicionar} />
      )}
    </>
  );
}
const enviar = (n: Nota) => Share.share({ title: tituloDa(n), message: textoParaEnviar(n) }).catch(() => {});

/* vira tarefa ou item da lista de compras com o título (a anotação continua aqui) */
function Transformar({ n, antes }: { n: Nota; antes?: () => boolean }) {
  const { paraTarefa } = useNotas();
  const { anotarItem } = useCompras();
  const { pode } = usePode();
  const aviso = useAviso();
  return (
    <Grupo rotulo="Transformar em" nota="Usa o título como nome. A anotação continua aqui.">
      <Linha
        icone={CheckSquare}
        titulo="Tarefa"
        aoTocar={() => {
          antes?.();
          aviso(`${tituloDa(n)}: nas tarefas`, { desfazer: paraTarefa(n) });
        }}
      />
      {pode('shop') ? (
        <Linha
          icone={ShoppingCart}
          titulo="Item da lista de compras"
          aoTocar={() => {
            antes?.();
            const r = anotarItem(tituloDa(n));
            aviso(r.ja ? `${r.ja.title} já está na lista` : `${r.titulo ?? tituloDa(n)}: na lista de compras`, { desfazer: r.desfazer });
          }}
        />
      ) : null}
    </Grupo>
  );
}

/* ---------- a de outra pessoa: só leitura ---------- */
function Leitura({ n }: { n: Nota; aoPronto: () => void }) {
  const { dados } = useDados();
  const s = separarNota(n.body),
    autor = dados.membros.find(m => m.user_id === n.created_by);
  return (
    <>
      <Texto estilo="titulo">{s.titulo || 'Sem título'}</Texto>
      <View className="mb-4 mt-1 flex-row items-center gap-2">
        {autor ? <Avatar nome={autor.display_name} tamanho={22} foto={autor.photo} emoji={autor.avatar} /> : null}
        <Texto estilo="detalhe" tom="suave">{`${autor?.display_name ?? 'Alguém'} · ${haQuanto(n.updated_at || n.created_at)}`}</Texto>
      </View>
      {s.texto.trim() ? (
        <Texto selectable className="mb-6">
          {s.texto}
        </Texto>
      ) : null}
      {itensDa(n).length ? (
        <Grupo rotulo="Lista">
          {itensDa(n).map(x => (
            <Linha key={x.id} icone={x.done ? Check : undefined} titulo={x.t} />
          ))}
        </Grupo>
      ) : null}
      <Transformar n={n} />
      <Grupo>
        <Linha icone={Send} titulo="Enviar cópia" aoTocar={() => enviar(n)} />
      </Grupo>
    </>
  );
}

/* ---------- as páginas de Mais opções ---------- */
function Secao({
  sec,
  f,
  setF,
  erro,
  limpar,
  pastas,
}: {
  sec: 'rem' | 'vence' | 'pasta';
  f: Form;
  setF: (f: Form | ((f: Form) => Form)) => void;
  erro: { k: string; m: string } | null;
  limpar: () => void;
  pastas: string[];
}) {
  const [emoji, setEmoji] = useState('');
  const [nome, setNome] = useState('');
  const lin = useAberta();
  if (sec === 'rem')
    return (
      <>
        <Grupo nota="O celular avisa só você, no dia e na hora.">
          <LinhasDiaHora
            aberta={lin.aberta}
            aoAbrir={k => lin.setAberta(k)}
            dia={f.dia}
            hora={f.hora}
            horas={['08:00', '12:00', '18:00', '20:00']}
            aoDia={d => {
              setF(x => ({ ...x, dia: d, hora: x.hora || '09:00' }));
              limpar();
            }}
            aoHora={h => {
              setF(x => ({ ...x, hora: h, dia: x.dia || hojeStr() }));
              limpar();
            }}
            erro={erro?.k === 'rem' ? erro.m : null}
          />
        </Grupo>
        {f.dia ? <Botao tipo="perigo" titulo="Tirar o lembrete" onPress={() => setF(x => ({ ...x, dia: '', hora: '' }))} /> : null}
      </>
    );
  if (sec === 'vence')
    return (
      <>
        <Campo
          rotulo="Vence em"
          value={f.vence}
          onChangeText={t => {
            setF(x => ({ ...x, vence: t }));
            limpar();
          }}
          placeholder="10/03/2027"
          keyboardType="numbers-and-punctuation"
          maxLength={10}
          autoFocus
          erro={erro?.k === 'vence' ? erro.m : null}
        />
        <Texto estilo="detalhe" tom="suave" className="mb-6 px-2">
          Para documento, seguro e garantia. O celular avisa você 30 e 7 dias antes; faltando 30 dias, ela aparece no alto das Anotações.
        </Texto>
        {f.vence ? <Botao tipo="perigo" titulo="Tirar a data" onPress={() => setF(x => ({ ...x, vence: '' }))} /> : null}
      </>
    );
  const usar = () => {
    const p = pastaNova(emoji, nome);
    if (p) setF(x => ({ ...x, pasta: p }));
    setNome('');
    setEmoji('');
  };
  return (
    <>
      {pastas.length ? (
        <>
          <Fichas
            rotulo="Pastas"
            opcoes={pastas.map(p => [p, p] as [string, string])}
            valor={f.pasta || null}
            aoTocar={p => setF(x => ({ ...x, pasta: x.pasta === p ? '' : p }))}
          />
          <View className="h-5" />
        </>
      ) : null}
      <View className="flex-row gap-2">
        <View className="w-20">
          <Campo rotulo="Emoji" value={emoji} onChangeText={setEmoji} placeholder="🙂" maxLength={8} />
        </View>
        <View className="flex-1">
          <Campo
            rotulo={pastas.length ? 'Ou uma pasta nova' : 'Pasta nova'}
            value={nome}
            onChangeText={setNome}
            maxLength={21}
            placeholder="Ideias, Viagem, Receitas"
            onSubmitEditing={usar}
          />
        </View>
      </View>
      {nome.trim() ? <Botao titulo={`Usar “${pastaNova(emoji, nome)}”`} className="mb-4" onPress={usar} /> : null}
      <Texto estilo="detalhe" tom="suave" className="px-2">
        As anotações da mesma pasta ficam juntas na lista.
      </Texto>
    </>
  );
}
