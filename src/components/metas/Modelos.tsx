/* Os modelos de meta num menu (Gus, 30/10): os assuntos, os modelos de cada um e, no modelo, as partes sugeridas, como chaves.
   As que quase sempre são necessárias vêm ligadas; as que "também podem ajudar" vêm desligadas. Quando a pessoa já tem algo que
   serve para a parte (o Estudo, um objetivo de Dinheiro), a linha diz o que vai usar ("usa o seu Estudo: Inglês"), em vez de criar outro. */
import { useEffect, useState } from 'react';
import { Pressable, Switch, View } from 'react-native';
import {
  BookOpen,
  Briefcase,
  CircleCheck,
  ClipboardList,
  Dumbbell,
  Flag,
  Footprints,
  GraduationCap,
  HeartPulse,
  Home,
  Moon,
  Hash,
  PiggyBank,
  Receipt,
  Plane,
  Scale,
  Ban,
  Salad,
  Droplet,
  Wind,
  Smile,
  Users,
  Wallet,
  ShoppingCart,
  Smartphone,
  TrendingUp,
  Check,
  ChevronRight,
  LayoutGrid,
  UserRound,
  Plus,
  ListChecks,
  X,
  type LucideIcon,
} from 'lucide-react-native';

import { useRouter } from 'expo-router';

import { Barra, Botao, CaixaDoIcone, Campo, Escolha, Grupo, Icone, Linha, Segmentado, Texto, useAberta, useAviso } from '@/components/ui';
import { useTema } from '@/tema/TemaProvider';
import { Janela, useNoTopo } from '@/components/ui/Janela';
import { TrilhaDesenho } from '@/components/metas/Previa';
import { useDados } from '@/dados/dados';
import { useGravarMeta } from '@/dados/metas';
import {
  CATEGORIAS,
  conferirMeta,
  destinoDa,
  DIVIDE,
  formDaParte,
  medidaDe,
  medidasDe,
  MODELOS,
  NIVEIS,
  PRAZOS,
  prazoDe,
  quandoDaMeta,
  DATA_FINAL,
  lerDataFinal,
  mostrarDataFinal,
  type Modelo,
  type ParteNova,
  type ParteSugerida,
  type Rascunho,
  type TipoParte,
  PASSOS_DO_MODELO,
  type Passo,
  seguirAMeta,
} from '@/dados/regras/metas';
import { novoId } from '@/dados/fila';
import { lerNumero } from '@/dados/regras/habitos/base';
import { PADRAO_FORM, type FormHabito as FormHabitoT } from '@/dados/regras/habitos/form';
import { PRONTOS, TIPOS } from '@/dados/regras/habitos/tipos';
import { FormHabito } from '@/components/eu/FormHabito';
import { FormObjetivo } from '@/components/dinheiro/Guardar';
import { FormTarefaDaMeta } from '@/components/tarefas/JanelaTarefa';
import { NovaEtapa } from '@/components/tarefas/Projetos';
import { hojeStr } from '@/lib/datas';

const ICONE_DA_CATEGORIA: Record<string, LucideIcon> = {
  saude: HeartPulse,
  mente: Smile,
  financas: Wallet,
  carreira: Briefcase,
  aprender: GraduationCap,
  relacoes: Users,
  casa: Home,
  lazer: Plane,
};
export const ICONE_DA_LIGA: Record<string, LucideIcon> = {
  save: PiggyBank,
  debt: PiggyBank,
  conta: Receipt,
  limite: Ban,
  gastos: Wallet,
  mercado: ShoppingCart,
  tela: Smartphone,
  steps: ClipboardList,
  tarefa: ListChecks,
  habit: CircleCheck,
  count: Hash,
  fast: Moon,
  fight: Dumbbell,
  gym: Dumbbell,
  run: Footprints,
  study: GraduationCap,
  read: BookOpen,
  diet: Salad,
  sleep: Moon,
  water: Droplet,
  quit: Ban,
  number: Scale,
  calm: Wind,
  mood: Smile,
  tasks: CircleCheck,
  marco: Flag,
  contador: Hash,
  niveis: TrendingUp,
};

/* as partes que só leem o que já existe, sem criar nada */
const LE: Record<string, string> = { gastos: 'lê o que saiu em Dinheiro', mercado: 'lê as compras do mercado' };

type Pagina = { p: 'assuntos' } | { p: 'assunto'; id: string } | { p: 'modelo'; id: string; de?: string };
/* a página aberta dentro do modelo (a parte ou a escolha do tipo): o título e o voltar da janela */
type Sub = { titulo: string; voltar: () => void } | null;

/* meus: o que a pessoa já usa (hábitos, projetos e objetivos), para a parte usar o que existe */
export type Meu = { id: string; k: TipoParte; kind: string; titulo: string; onde: string };
/* "Do meu jeito": a meta sem modelo, com o nome em branco e só o "Adicionar parte" */
export const MODELO_LIVRE: Modelo = { id: 'livre', titulo: 'Do meu jeito', partes: [] };
export function JanelaModelos({
  aberta,
  inicial,
  meus,
  sug,
  aoFechar,
}: {
  aberta: boolean;
  inicial?: string;
  meus: Meu[];
  sug?: Modelo[];
  aoFechar: () => void;
}) {
  const [pg, setPg] = useState<Pagina>(inicial ? { p: 'modelo', id: inicial } : { p: 'assuntos' });
  const [sub, setSub] = useState<Sub>(null);
  /* veio do "Do meu jeito" para os modelos: o voltar dos assuntos leva de volta a ele */
  const [doLivre, setDoLivre] = useState(false);
  const [abertaAntes, setAbertaAntes] = useState(aberta);
  /* cada vez que abre, começa no modelo tocado ou nos assuntos */
  if (aberta !== abertaAntes) {
    setAbertaAntes(aberta);
    if (aberta) (setPg(inicial ? { p: 'modelo', id: inicial } : { p: 'assuntos' }), setSub(null), setDoLivre(false));
  }
  const cat = pg.p === 'assunto' ? CATEGORIAS.find(c => c.id === pg.id) : null;
  const mod = pg.p === 'modelo' ? (pg.id === MODELO_LIVRE.id ? MODELO_LIVRE : MODELOS.find(m => m.id === pg.id)) : null;
  const titulo = sub ? sub.titulo : cat ? cat.titulo : mod ? (mod === MODELO_LIVRE ? 'Nova meta' : mod.titulo) : 'Modelos de meta';
  /* o voltar recua uma página por vez: da parte para o modelo, do modelo para o assunto */
  const livre = () => setPg({ p: 'modelo', id: MODELO_LIVRE.id });
  const voltar = sub
    ? sub.voltar
    : pg.p === 'assunto'
      ? () => setPg({ p: 'assuntos' })
      : pg.p === 'assuntos' && doLivre
        ? livre
        : pg.p === 'modelo' && pg.de === MODELO_LIVRE.id
          ? livre
          : pg.p === 'modelo' && pg.de
            ? () => setPg({ p: 'assunto', id: pg.de! })
            : undefined;
  return (
    <Janela aberta={aberta} titulo={titulo} aoFechar={aoFechar} aoVoltar={voltar}>
      {mod ? (
        <PaginaModelo
          key={mod.id}
          m={mod}
          meus={meus}
          sug={sug}
          aoCriar={aoFechar}
          aoSub={setSub}
          aoModelo={id => (id ? setPg({ p: 'modelo', id, de: MODELO_LIVRE.id }) : (setDoLivre(true), setPg({ p: 'assuntos' })))}
        />
      ) : cat ? (
        <Grupo nota="Toque num modelo para ver as partes que ele sugere.">
          {cat.modelos.map(m => (
            <Linha
              key={m.id}
              titulo={m.titulo}
              valor={`${m.partes.filter(p => !p.extra).length} partes`}
              aoTocar={() => setPg({ p: 'modelo', id: m.id, de: cat.id })}
            />
          ))}
        </Grupo>
      ) : (
        <Grupo nota="Cada modelo já monta as partes; você liga ou desliga o que quiser e ajusta cada uma no formulário dela.">
          {CATEGORIAS.map(c => (
            <Linha
              key={c.id}
              titulo={c.titulo}
              icone={ICONE_DA_CATEGORIA[c.id]}
              valor={String(c.modelos.length)}
              aoTocar={() => setPg({ p: 'assunto', id: c.id })}
            />
          ))}
        </Grupo>
      )}
    </Janela>
  );
}

/* a parte que a pessoa monta: a do modelo, mudada ou nova. usa: 'novo' (cria), 'junto' (o mesmo hábito novo de outra parte da
   meta) ou o id de algo que já existe; rascunho: o formulário completo do tipo, quando a pessoa abriu e tocou em Pronto */
export type Editavel = ParteSugerida & { on: boolean; alvo: string; usa: string; rascunho?: Rascunho | null; peso?: number; passo?: string };

/* o quanto a parte vale na média da meta (curadoria 31/10: a média com peso que os usuários do Griply pedem) */
export const PESOS: [string, string][] = [
  ['2', 'Mais importante (vale 2×)'],
  ['1', 'Normal'],
  ['0.5', 'Menos importante (vale ½)'],
];
export const nomeDoPeso = (p?: number) => (p === 2 ? 'vale 2×' : p === 0.5 ? 'vale ½' : null);

/* o que já existe e serve para a parte: o hábito do mesmo tipo, o objetivo do mesmo tipo, um projeto */
export function servemPara(liga: string, meus: Meu[]) {
  const d = destinoDa(liga);
  if (d.k === 'objetivo') return meus.filter(x => x.k === 'objetivo' && x.kind === d.kind);
  if (d.k === 'projeto') return meus.filter(x => x.k === 'projeto');
  if (d.k === 'conta') return meus.filter(x => x.k === 'conta');
  if (d.k === 'habito') return meus.filter(x => x.k === 'habito' && x.kind === d.kind);
  return [];
}
/* o hábito pronto que a pessoa já usa entra sozinho (o Treino dela na "Carga máxima"); o resto começa em "Criar um novo" */
const deModelo = (ps: ParteSugerida[], meus: Meu[]): Editavel[] =>
  ps.map((p, i) => {
    const ja = DIVIDE(p.liga) ? servemPara(p.liga, meus)[0] : undefined;
    const antes = ps.slice(0, i).some(x => x.liga === p.liga);
    return { ...p, on: !p.extra, alvo: '', usa: ja ? ja.id : antes && DIVIDE(p.liga) ? 'junto' : 'novo', rascunho: null };
  });
export const parteVazia = (liga: string, como?: string): Editavel => ({
  t: '',
  liga,
  como: como ?? medidasDe(liga)[0].como,
  on: true,
  alvo: '',
  usa: 'novo',
  rascunho: null,
});
/* a primeira parte (antes desta) que cria o hábito que esta divide */
export const liderDe = (ps: Editavel[], i: number) => {
  const j = ps.findIndex((x, k) => k < i && x.liga === ps[i].liga && x.usa === 'novo' && DIVIDE(x.liga));
  return j >= 0 ? j : null;
};
export function paraNova(e: Editavel, meus: Meu[], lider?: Editavel | null): ParteNova {
  const u = e.usa !== 'novo' && e.usa !== 'junto' ? meus.find(x => x.id === e.usa) : null;
  const a = lerNumero(e.alvo);
  return {
    t: e.t,
    liga: e.liga,
    como: e.como,
    alvo: a != null && a > 0 ? a : null,
    un: e.un ?? '',
    usa: u ? { k: u.k, id: u.id } : null,
    junto: e.usa === 'junto',
    rascunho: e.usa === 'junto' ? (lider?.rascunho ?? null) : (e.rascunho ?? null),
    ...(e.form ? { form: e.form } : {}),
    ...(e.peso && e.peso !== 1 ? { peso: e.peso } : {}),
    ...(e.passo ? { passo: e.passo } : {}),
  };
}

/* o detalhe da linha da parte: a medida e o alvo, e de onde vem */
function detalheDa(p: Editavel, ps: Editavel[], i: number, meus: Meu[]) {
  const md = medidaDe(p.liga, p.como);
  /* a medida só aparece quando diz algo além do nome ("Dias sem" na parte "Dias sem" não) */
  const nomeMd = md.nome.toLowerCase() === p.t.trim().toLowerCase() ? '' : md.nome;
  const alvo = p.alvo.trim() ? `${md.nome}: ${p.alvo}${md.un ? ` ${md.un}` : ''}` : nomeMd;
  const junta = (x: string) => (alvo ? `${alvo} · ${x}` : x.charAt(0).toUpperCase() + x.slice(1));
  if (LE[p.liga]) return junta(LE[p.liga]);
  if (p.usa === 'junto') {
    const l = liderDe(ps, i);
    return junta(`do mesmo que “${l != null ? ps[l].rascunho?.habito?.title || ps[l].t : ''}”`);
  }
  const u = p.usa !== 'novo' ? meus.find(x => x.id === p.usa) : null;
  if (u) return junta(`usa ${u.titulo}`);
  if (destinoDa(p.liga).k === 'marco') return md.nome;
  return junta(p.rascunho ? 'montado por você' : 'cria um novo');
}

/* a criação em páginas (Gus, 31/10), como as boas-vindas: uma pergunta por página, a barra com "x de 5" e o Continuar no fim.
   O nome → até quando → os passos → o que leva a cada passo → a revisão com a trilha desenhada. O modelo só preenche as
   páginas (o nome, os passos e os itens já vêm prontos); "Do meu jeito" começa em branco e sugere modelos na primeira. */
const PERGUNTA = ['O que você quer conquistar?', 'Até quando?', 'Quais são os passos até lá?', 'O que leva a cada passo?', 'Tudo certo?'];
/* uma frase curta por página (Gus, 01/11: "muito texto e muitas opções de uma vez" na primeira meta) */
const SUB_DA_ETAPA = [
  'Um nome curto. Dá para mudar depois.',
  'Com uma data, o Homya mostra se você está no ritmo.',
  'Na ordem em que você vai fazer.',
  'O que você registra no Homya soma sozinho.',
  'Dá para mudar tudo depois, em Editar.',
];
const BOTAO_DA_ETAPA = ['Continuar', 'Continuar', 'Continuar', 'Continuar', 'Criar meta'];

function PaginaModelo({
  m,
  meus,
  sug,
  aoCriar,
  aoSub,
  aoModelo,
}: {
  m: Modelo;
  meus: Meu[];
  sug?: Modelo[];
  aoCriar: () => void;
  aoSub: (s: Sub) => void;
  aoModelo?: (id: string | null) => void;
}) {
  const aviso = useAviso();
  const router = useRouter();
  const { dados, eu } = useDados();
  const { criarMeta } = useGravarMeta();
  const junto = dados.membros.length > 1;
  const livre = m.id === MODELO_LIVRE.id;
  /* a trilha do modelo: os passos e, em cada parte, o passo dela; "Do meu jeito" começa com um passo em branco */
  const [ini] = useState(() => {
    const doModelo = PASSOS_DO_MODELO[m.id] ?? [];
    const passos = doModelo.length ? doModelo.map(([t]) => ({ id: novoId(), t })) : [{ id: novoId(), t: '' }];
    const ps = deModelo(m.partes, meus).map((x, i) => {
      const j = doModelo.findIndex(([, is]) => is.includes(i));
      return j >= 0 ? { ...x, passo: passos[j].id } : { ...x, passo: passos[passos.length - 1].id };
    });
    return { passos, ps };
  });
  const [etapa, setEtapa] = useState(0);
  const [ps, setPs] = useState<Editavel[]>(ini.ps);
  const [passos, setPassos] = useState<Passo[]>(ini.passos);
  /* a página aberta por cima da etapa: uma parte (o índice) ou a escolha do tipo do item novo (e em que passo ele entra) */
  const [edit, setEdit] = useState<number | 'tipo' | null>(null);
  const [noPasso, setNoPasso] = useState<string | null>(null);
  const [nome, setNome] = useState(livre ? '' : m.titulo);
  const [prazo, setPrazo] = useState('12');
  const [dataTxt, setDataTxt] = useState('');
  const [soEu, setSoEu] = useState(true);
  const [porque, setPorque] = useState('');
  const ab = useAberta();
  const [erro, setErro] = useState<{ campo: string; frase: string } | null>(null);
  const { cores } = useTema();
  useNoTopo(etapa);
  const mudar = (i: number, patch: Partial<Editavel>) => (setPs(xs => xs.map((x, k) => (k === i ? { ...x, ...patch } : x))), setErro(null));
  /* o título e o voltar da janela: da parte para a etapa, de uma etapa para a anterior; na primeira, o da janela (o assunto) */
  const tituloParte = typeof edit === 'number' ? ps[edit]?.t : '';
  useEffect(() => {
    if (edit != null) aoSub({ titulo: edit === 'tipo' ? 'Novo item' : tituloParte || 'Novo item', voltar: () => setEdit(null) });
    else if (etapa > 0) aoSub({ titulo: livre ? 'Nova meta' : m.titulo, voltar: () => (setEtapa(e => e - 1), setErro(null)) });
    else aoSub(null);
  }, [edit, etapa, tituloParte, livre, m.titulo, aoSub]);
  const dataLida = prazo === DATA_FINAL[0] ? lerDataFinal(dataTxt, hojeStr()) : null;
  const due = dataLida ? ('due' in dataLida ? dataLida.due : null) : prazoDe(prazo, hojeStr());
  /* voltou e mudou a data, de quem é a meta ou quem faz um passo: as partes já montadas seguem junto (seguirAMeta) */
  const combinado = { due, soEu, quem: passos.map(x => `${x.id}:${x.quem ?? ''}`).join('|') };
  const [visto, setVisto] = useState(combinado);
  if (visto.due !== combinado.due || visto.soEu !== combinado.soEu || visto.quem !== combinado.quem) {
    const quemDe = (c: typeof combinado) => (id?: string) => (c.soEu ? null : (c.quem.split('|').find(x => x.startsWith(`${id}:`))?.split(':')[1] || null));
    setVisto(combinado);
    setPs(xs => seguirAMeta(xs, { due: visto.due, quem: quemDe(visto) }, { due: combinado.due, quem: quemDe(combinado) }));
  }
  if (edit === 'tipo')
    return (
      <TiposDeParte
        aoEscolher={(liga, como) => {
          const nova = [...ps, { ...parteVazia(liga, como), passo: noPasso ?? passos[passos.length - 1]?.id }];
          setPs(nova);
          setEdit(nova.length - 1);
        }}
      />
    );
  if (typeof edit === 'number' && ps[edit]) {
    const l = liderDe(ps, edit);
    return (
      <EditarParte
        key={edit}
        p={ps[edit]}
        meus={meus}
        lider={l != null ? ps[l].rascunho?.habito?.title || ps[l].t : null}
        due={due}
        aoMudar={patch => mudar(edit, patch)}
        passos={passos.map(x => [x.id, x.t] as [string, string])}
        quem={!soEu ? passos.find(x => x.id === ps[edit].passo)?.quem : null}
        aoPronto={() => setEdit(null)}
        aoTirar={() => {
          setPs(xs => xs.filter((_, k) => k !== edit));
          setEdit(null);
        }}
      />
    );
  }
  const nomeDaParte = (p: Editavel) => p.rascunho?.habito?.title || p.rascunho?.objetivo?.titulo || p.rascunho?.tarefa?.titulo || p.t || 'Sem nome';
  const linha = (i: number) => {
    const p = ps[i];
    return (
      <View key={i} className="min-h-toque flex-row items-center gap-3 py-2 pl-2 pr-4">
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`Editar ${p.t || 'item sem nome'}`}
          onPress={() => setEdit(i)}
          className="flex-1 flex-row items-center gap-3">
          <CaixaDoIcone>
            <Icone icone={ICONE_DA_LIGA[p.liga] ?? Hash} tamanho={20} cor="destaque" />
          </CaixaDoIcone>
          <View className="flex-1">
            <View className="flex-row items-center gap-1">
              <Texto numberOfLines={1} className="shrink">
                {nomeDaParte(p)}
              </Texto>
              <Icone icone={ChevronRight} tamanho={16} cor="muted-foreground" />
            </View>
            <Texto estilo="detalhe" tom="suave" numberOfLines={1}>
              {detalheDa(p, ps, i, meus)}
            </Texto>
          </View>
        </Pressable>
        <Switch
          accessibilityLabel={p.t}
          value={p.on}
          onValueChange={v => mudar(i, { on: v })}
          trackColor={{ true: cores.destaque, false: cores.input }}
          thumbColor={cores['primary-foreground']}
          {...({ activeThumbColor: cores['primary-foreground'] } as object)}
        />
      </View>
    );
  };
  const doPasso = (id: string) => ps.map((_, i) => i).filter(i => ps[i].passo === id);
  /* as partes que vão na meta (a "junto" leva o formulário de quem cria o hábito, mesmo que essa esteja desligada) */
  const partesNovas = () =>
    ps.flatMap((p, i) => {
      if (!p.on || !passos.some(x => x.id === p.passo)) return [];
      const l = liderDe(ps, i);
      const lider = l != null ? ps[l] : null;
      const e = p.usa === 'junto' && lider && !lider.on ? { ...p, usa: 'novo', rascunho: lider.rascunho } : p;
      return [paraNova(e, meus, lider)];
    });
  const tirarPasso = (j: number) => {
    const id = passos[j].id;
    const resto = passos.filter((_, k) => k !== j);
    /* os itens do passo tirado vão para o passo de antes (ou o de depois, quando era o primeiro) */
    const vai = resto[Math.max(0, j - 1)]?.id;
    setPassos(resto);
    setPs(xs => xs.map(x => (x.passo === id ? { ...x, passo: vai } : x)));
  };
  const seguir = () => {
    setErro(null);
    if (etapa === 0 && !nome.trim()) return setErro({ campo: 'titulo', frase: 'Dê um nome à meta, como “Morar fora”.' });
    if (etapa === 1 && dataLida && 'erro' in dataLida) return setErro({ campo: 'data', frase: dataLida.erro });
    if (etapa === 2) {
      const ok = passos.filter(x => x.t.trim()).map(x => ({ ...x, t: x.t.trim() }));
      if (!ok.length) return setErro({ campo: 'passo0', frase: 'Escreva pelo menos um passo, como “Tirar o passaporte”.' });
      /* os passos em branco saem, e os itens deles vão para o passo de antes */
      if (ok.length !== passos.length) {
        const ids = new Set(ok.map(x => x.id));
        setPs(xs =>
          xs.map(x => {
            if (ids.has(x.passo ?? '')) return x;
            const j = passos.findIndex(y => y.id === x.passo);
            const antes = passos.slice(0, Math.max(0, j)).reverse().find(y => ids.has(y.id));
            return { ...x, passo: (antes ?? ok[0]).id };
          }),
        );
      }
      setPassos(ok);
    }
    if (etapa === 3) {
      const e = conferirMeta(nome, partesNovas(), passos.length);
      if (e) return setErro(e);
    }
    if (etapa < 4) return setEtapa(etapa + 1);
    const r = criarMeta({ titulo: nome.trim(), due, porque, priv: soEu, partes: partesNovas(), passos });
    if (!r.g) return;
    aoCriar();
    router.push({ pathname: '/meta/[id]', params: { id: r.g.id } });
    aviso(`Meta criada: ${r.g.title}${r.onde.length ? ` · o que é novo está também em ${r.onde.join(', ')}` : ''}`, { desfazer: r.desfazer });
  };
  const q = quandoDaMeta(due, hojeStr());
  let corpo: React.ReactNode = null;
  if (etapa === 0)
    corpo = (
      <>
        <Campo
          rotulo="Nome da meta"
          value={nome}
          onChangeText={t => (setNome(t), setErro(null))}
          placeholder="Ex.: Viagem para Lisboa"
          maxLength={60}
          erro={erro?.campo === 'titulo' ? erro.frase : undefined}
        />
        {/* de quem é (Gus, 01/11: a criação não mostrava Pessoal ou Da casa): logo no começo, com o que cada uma quer dizer */}
        {junto ? (
          <View className="mb-6">
            <Texto estilo="rotulo" tom="suave" className="mb-2 px-4">
              De quem é a meta
            </Texto>
            <Segmentado
              rotulo="De quem é a meta"
              opcoes={[
                ['eu', 'Pessoal'],
                ['casa', 'Da casa'],
              ]}
              valor={soEu ? 'eu' : 'casa'}
              aoMudar={v => setSoEu(v === 'eu')}
            />
            <Texto estilo="detalhe" tom="suave" className="mt-2 px-4">
              {soEu ? 'Só você vê.' : 'Todos da casa veem, e cada passo pode ter quem faz.'}
            </Texto>
          </View>
        ) : null}
        {livre && aoModelo && sug?.length ? (
          <Grupo rotulo="Ou comece por um modelo" nota="O modelo já traz os passos e o que leva a cada um; você ajusta nas próximas páginas.">
            {sug.map(x => (
              <Linha key={x.id} titulo={x.titulo} valor={`${(PASSOS_DO_MODELO[x.id] ?? []).length} passos`} aoTocar={() => aoModelo(x.id)} />
            ))}
            <Linha titulo="Todos os modelos" icone={LayoutGrid} valor={String(MODELOS.length)} aoTocar={() => aoModelo(null)} />
          </Grupo>
        ) : null}
      </>
    );
  else if (etapa === 1)
    corpo = (
      <>
        <Grupo>
          {[...PRAZOS, DATA_FINAL].map(([v, t]) => (
            <Pressable
              key={v}
              accessibilityRole="radio"
              accessibilityState={{ checked: prazo === v }}
              onPress={() => setPrazo(v)}
              className="min-h-toque flex-row items-center gap-3 px-4 py-3 active:bg-accent">
              <Texto className="flex-1">{t}</Texto>
              {v !== '0' && v !== DATA_FINAL[0] ? (
                <Texto estilo="detalhe" tom="suave">
                  {quandoDaMeta(prazoDe(v, hojeStr()), hojeStr())?.ate ?? ''}
                </Texto>
              ) : null}
              <View className="w-[22px]">{prazo === v ? <Icone icone={Check} cor="destaque" tamanho={22} /> : null}</View>
            </Pressable>
          ))}
        </Grupo>
        {prazo === DATA_FINAL[0] ? (
          <Campo
            rotulo="Data final"
            value={dataTxt}
            onChangeText={t => (setDataTxt(t), setErro(null))}
            placeholder="Ex.: 15/07/2027"
            keyboardType="numbers-and-punctuation"
            maxLength={10}
            erro={erro?.campo === 'data' ? erro.frase : undefined}
          />
        ) : null}
      </>
    );
  else if (etapa === 2)
    corpo = (
      <>
        {passos.map((x, j) => (
          <View key={x.id} className="flex-row items-start gap-1">
            <View className="flex-1">
              <Campo
                rotulo={`Passo ${j + 1}`}
                value={x.t}
                onChangeText={t => (setPassos(xs => xs.map(y => (y.id === x.id ? { ...y, t } : y))), setErro(null))}
                placeholder={j === 0 ? 'Ex.: Tirar o passaporte' : j === 1 ? 'Ex.: Juntar R$ 8.000' : 'Ex.: Comprar as passagens'}
                maxLength={60}
                erro={erro?.campo === 'passo0' && j === 0 ? erro.frase : undefined}
              />
            </View>
            {passos.length > 1 ? (
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={`Tirar o passo ${j + 1}`}
                onPress={() => tirarPasso(j)}
                className="mt-7 min-h-toque min-w-toque items-center justify-center">
                <Icone icone={X} tamanho={20} cor="muted-foreground" />
              </Pressable>
            ) : null}
          </View>
        ))}
        <Grupo>
          <Linha titulo="Adicionar passo" icone={Plus} aoTocar={() => setPassos(xs => [...xs, { id: novoId(), t: '' }])} />
        </Grupo>
      </>
    );
  else if (etapa === 3)
    corpo = (
      <>
        {passos.map((x, j) => (
          <Grupo key={x.id} rotulo={`${j + 1}. ${x.t}`}>
            {junto && !soEu ? (
              <Escolha
                titulo="Quem faz"
                icone={UserRound}
                opcoes={[['', 'Qualquer pessoa'], ...dados.membros.map(y => [y.user_id, y.user_id === eu ? 'Você' : y.display_name] as [string, string])]}
                valor={x.quem ?? ''}
                aoEscolher={v => (setPassos(xs => xs.map(y => (y.id === x.id ? { ...y, quem: v || null } : y))), ab.fechar())}
                aberta={ab.aberta === `quem${x.id}`}
                aoAbrir={() => ab.abrir(`quem${x.id}`)}
              />
            ) : null}
            {doPasso(x.id).map(linha)}
            <Linha
              titulo={doPasso(x.id).length ? 'Adicionar a este passo' : 'Adicionar um item'}
              icone={Plus}
              aoTocar={() => (setNoPasso(x.id), setEdit('tipo'))}
            />
          </Grupo>
        ))}
      </>
    );
  else
    corpo = (
      <>
        <Grupo rotulo={`${nome.trim()} · ${passos.length} ${passos.length === 1 ? 'passo' : 'passos'}`}>
          <TrilhaDesenho
            passos={passos.map((x, j) => {
              const is = doPasso(x.id).filter(i => ps[i].on);
              return {
                titulo: x.t,
                estado: j === 0 ? 'agora' : 'depois',
                detalhe: [
                  !soEu && x.quem ? (x.quem === eu ? 'Você' : dados.membros.find(y => y.user_id === x.quem)?.display_name.split(' ')[0]) : null,
                  j === 0 ? 'Você começa aqui' : is.length ? `${is.length} ${is.length === 1 ? 'item' : 'itens'}` : 'Você marca quando fizer',
                ]
                  .filter(Boolean)
                  .join(' · '),
                /* o item com o mesmo nome do passo não se repete embaixo dele */
                itens: is.map(i => nomeDaParte(ps[i])).filter(t => t.trim().toLowerCase() !== x.t.trim().toLowerCase()),
              };
            })}
            titulo={nome.trim()}
            chegada={q ? `Chegada: ${q.ate.replace('até ', '')}` : 'Sem data'}
          />
        </Grupo>
        <Grupo>
          <Linha
            titulo="Até quando"
            valor={due && prazo === DATA_FINAL[0] ? `Até ${mostrarDataFinal(due)}` : PRAZOS.find(([v]) => v === prazo)?.[1]}
            aoTocar={() => setEtapa(1)}
          />
          {junto ? <Linha titulo="De quem é" valor={soEu ? 'Pessoal' : 'Da casa'} aoTocar={() => setEtapa(0)} /> : null}
          <Linha titulo="Passos" valor={String(passos.length)} aoTocar={() => setEtapa(2)} />
        </Grupo>
        <Campo rotulo="Por quê (opcional)" value={porque} onChangeText={setPorque} placeholder="Ex.: conhecer a terra da minha avó" maxLength={140} />
      </>
    );
  return (
    <>
      <View className="mb-6 min-h-toque flex-row items-center gap-3">
        <View className="flex-1">
          <Barra pct={(etapa + 1) / PERGUNTA.length} rotulo={`Página ${etapa + 1} de ${PERGUNTA.length}`} />
        </View>
        <Texto estilo="detalhe" tom="suave">{`${etapa + 1} de ${PERGUNTA.length}`}</Texto>
      </View>
      <Texto estilo="chamada" accessibilityRole="header" className="mb-2">
        {etapa === 3 && nome.trim() ? `O que leva a “${nome.trim()}”?` : PERGUNTA[etapa]}
      </Texto>
      <Texto estilo="detalhe" tom="suave" className="mb-6">
        {SUB_DA_ETAPA[etapa]}
      </Texto>
      {corpo}
      {erro && erro.campo === 'partes' ? (
        <Texto estilo="detalhe" tom="atrasado" className="mb-3 px-2" accessibilityLiveRegion="polite">
          {erro.frase}
        </Texto>
      ) : null}
      <Botao titulo={BOTAO_DA_ETAPA[etapa]} onPress={seguir} />
    </>
  );
}

/* a parte nova começa pelo tipo (curadoria 31/10): antes, "Como conta" decidia o que se criava e a parte nascia um contador */
type TipoDeParte = [liga: string, nome: string, como?: string];
const TIPOS_DE_PARTE: [string, TipoDeParte[]][] = [
  [
    'Dinheiro',
    [
      ['save', 'Juntar dinheiro'],
      ['debt', 'Quitar uma dívida'],
      ['conta', 'Pagar uma conta'],
      ['gastos', 'Gastar no máximo por mês'],
      ['mercado', 'Mercado dentro da verba'],
    ],
  ],
  [
    'Organizar',
    [
      ['tarefa', 'Uma tarefa'],
      ['steps', 'Um projeto com etapas'],
      ['marco', 'Um marco (feito ou não)'],
      ['tasks', 'Tarefas da casa em dia'],
    ],
  ],
  [
    'Hábitos prontos',
    PRONTOS.filter(k => k !== 'cycle').map(k => [k, TIPOS[k].l] as TipoDeParte),
  ],
  [
    'Do seu jeito',
    [
      ['habit', 'Hábito (vezes por semana)'],
      ['contador', 'Contar (somar até um número)'],
      ['number', 'Peso e medidas'],
      ['tela', 'Tempo de tela'],
    ],
  ],
];
export function TiposDeParte({ aoEscolher }: { aoEscolher: (liga: string, como?: string) => void }) {
  return (
    <>
      {TIPOS_DE_PARTE.map(([rotulo, tipos], i) => (
        <Grupo key={rotulo} rotulo={rotulo} nota={i === 0 ? 'Escolha o que é esta parte. Depois, você monta ela no formulário completo.' : undefined}>
          {tipos.map(([liga, nome, como]) => (
            <Linha key={liga} titulo={nome} icone={ICONE_DA_LIGA[liga] ?? Hash} aoTocar={() => aoEscolher(liga, como)} />
          ))}
        </Grupo>
      ))}
    </>
  );
}

/* o nome do formulário que abre logo abaixo, como a aba dele chama */
const nomeDoForm = (liga: string) => {
  const d = destinoDa(liga);
  if (d.k === 'objetivo') return d.kind === 'debt' ? 'Quitar dívida · fica em Dinheiro' : 'Juntar dinheiro · fica em Dinheiro';
  if (d.k === 'tarefa') return 'Tarefa · fica em Tarefas';
  if (d.k === 'projeto') return 'Etapas do projeto · fica em Tarefas';
  return `${TIPOS[d.kind ?? '']?.l ?? 'Hábito'} · fica em Pessoal`;
};

/* a página da parte (curadoria 31/10, Gus: "se a parte for uma tarefa, aparecem as opções de tarefa"): no alto, o que é só da meta
   (o que usa, como conta e o alvo, com a unidade já escrita); embaixo, o formulário completo do tipo, o mesmo da aba dele, cujo
   "Pronto" guarda o que foi escrito. Usando algo que já existe, só o alto; o que existe se muda na página dele */
export function EditarParte({
  p,
  meus,
  lider,
  due,
  aoMudar,
  aoPronto,
  aoTirar,
  pronto = 'Pronto',
  existente,
  passos,
  quem,
}: {
  p: Editavel;
  meus: Meu[];
  /* o nome da parte que cria o hábito que esta pode dividir */
  lider?: string | null;
  due: string | null;
  aoMudar: (x: Partial<Editavel>) => void;
  /* com a parte como ficou (o rascunho do formulário já dentro) */
  aoPronto: (fim: Editavel) => void;
  aoTirar?: () => void;
  pronto?: string;
  /* a parte que já está numa meta: o que ela usa não muda (tire e adicione outra); abre o item na página dele */
  existente?: { abrir: (() => void) | null; nome: string };
  /* os passos da trilha, para mudar a parte de passo ('' = um passo sozinha) */
  passos?: [string, string][];
  /* quem faz o passo da parte (meta da casa): a tarefa nova já vai para essa pessoa */
  quem?: string | null;
}) {
  const ab = useAberta();
  const [erro, setErro] = useState<{ campo: 'nome' | 'alvo'; frase: string } | null>(null);
  const d = destinoDa(p.liga);
  const meds = medidasDe(p.liga);
  const md = medidaDe(p.liga, p.como);
  const serve = servemPara(p.liga, meus);
  const usos: [string, string][] = [
    ['novo', 'Criar um novo'],
    ...(lider ? ([['junto', `O mesmo de “${lider}”`]] as [string, string][]) : []),
    ...serve.map(x => [x.id, x.titulo] as [string, string]),
  ];
  const comForm = !existente && p.usa === 'novo' && ['habito', 'objetivo', 'tarefa', 'projeto'].includes(d.k);
  /* o nome vai no formulário do tipo; fica aqui no marco, no projeto, no que lê Dinheiro e no que usa outro */
  const comNome = !comForm || d.k === 'projeto';
  /* a conta só pergunta o valor quando é nova */
  const pedeAlvo = md.alvo === 'parte' && !(d.k === 'conta' && (p.usa !== 'novo' || existente));
  const conferir = () => {
    if (comNome && !p.t.trim()) return (setErro({ campo: 'nome', frase: 'Dê um nome à parte, como “Passaporte”.' }), false);
    const a = lerNumero(p.alvo);
    if (pedeAlvo && !md.opcional && !(a != null && a > 0))
      return (setErro({ campo: 'alvo', frase: `Escreva aonde quer chegar, como ${md.ex}${md.un && md.un !== 'R$' ? ` ${md.un}` : ''}.` }), false);
    if (pedeAlvo && p.alvo.trim() && !(a != null && a > 0)) return (setErro({ campo: 'alvo', frase: 'Escreva um número maior que zero.' }), false);
    return true;
  };
  /* o Pronto do formulário do tipo: guarda o rascunho e o nome que a pessoa escreveu nele */
  const guardar = (r: Rascunho, t?: string) => {
    if (!conferir()) return;
    const patch = { rascunho: r, ...(t?.trim() ? { t: t.trim().slice(0, 60) } : {}) };
    aoMudar(patch);
    aoPronto({ ...p, ...patch });
  };
  const nota =
    p.como === 'bolso'
      ? `Sai do quanto você gastava por dia${lider || p.usa !== 'novo' ? '' : ' (logo abaixo)'}, vezes os dias sem. Sem um alvo, vale o que sobra até o fim dos dias sem.`
      : md.alvo === 'item'
        ? comForm
          ? 'O alvo é o do formulário logo abaixo.'
          : 'O alvo é o do que ela usa.'
        : LE[p.liga]
          ? `A parte ${LE[p.liga]}: nada novo é criado.`
          : undefined;
  return (
    <>
      {comNome ? (
        <Campo
          rotulo={existente ? 'Nome na meta' : 'Nome da parte'}
          value={p.t}
          onChangeText={t => (aoMudar({ t }), setErro(null))}
          placeholder={existente?.nome ?? (d.k === 'marco' ? 'Ex.: Passaporte' : 'Ex.: Juntar para a entrada')}
          maxLength={60}
          erro={erro?.campo === 'nome' ? erro.frase : undefined}
        />
      ) : null}
      {/* sempre à vista: o quanto a parte vale na meta */}
      <Grupo rotulo="Na meta" nota={nota}>
          {!existente && usos.length > 1 && ['habito', 'objetivo', 'projeto', 'conta'].includes(d.k) ? (
            <Escolha
              titulo="Usa"
              opcoes={usos}
              valor={p.usa}
              aoEscolher={v => (aoMudar({ usa: v }), ab.fechar())}
              aberta={ab.aberta === 'usa'}
              aoAbrir={() => ab.abrir('usa')}
            />
          ) : null}
          {meds.length > 1 ? (
            <Escolha
              titulo="Conta"
              opcoes={meds.map(x => [x.como, x.nome] as [string, string])}
              valor={md.como}
              aoEscolher={v => (aoMudar({ como: v, alvo: '' }), setErro(null), ab.fechar())}
              aberta={ab.aberta === 'como'}
              aoAbrir={() => ab.abrir('como')}
            />
          ) : (
            <Linha titulo="Conta" valor={md.nome} />
          )}
          {passos?.length ? (
            <Escolha
              titulo="Passo"
              opcoes={[...passos, ['', 'Um passo sozinha']]}
              valor={p.passo ?? ''}
              aoEscolher={v => (aoMudar({ passo: v }), ab.fechar())}
              aberta={ab.aberta === 'passo'}
              aoAbrir={() => ab.abrir('passo')}
            />
          ) : null}
          <Escolha
            titulo="Vale na meta"
            opcoes={PESOS}
            valor={String(p.peso ?? 1)}
            aoEscolher={v => (aoMudar({ peso: Number(v) }), ab.fechar())}
            aberta={ab.aberta === 'peso'}
            aoAbrir={() => ab.abrir('peso')}
          />
        </Grupo>
      {pedeAlvo ? (
        <Campo
          rotulo={`${md.pergunta}${md.un ? ` (${md.un})` : ''}${md.opcional ? ' · opcional' : ''}`}
          value={p.alvo}
          onChangeText={alvo => (aoMudar({ alvo }), setErro(null))}
          keyboardType="decimal-pad"
          placeholder={md.ex}
          erro={erro?.campo === 'alvo' ? erro.frase : undefined}
        />
      ) : null}
      {existente?.abrir ? (
        <Grupo nota="O resto (dias, lembretes, valores, etapas) muda na página dele, com todas as opções.">
          <Linha titulo={`Abrir ${existente.nome}`} icone={ICONE_DA_LIGA[p.liga] ?? Hash} aoTocar={existente.abrir} />
        </Grupo>
      ) : null}
      {comForm ? (
        <>
          <Texto estilo="rotulo" tom="suave" className="mb-2 px-4" accessibilityRole="header">
            {nomeDoForm(p.liga)}
          </Texto>
          <FormDoTipo p={p} due={due} quem={quem} aoPronto={guardar} />
        </>
      ) : (
        <Botao titulo={pronto} onPress={() => conferir() && aoPronto(p)} />
      )}
      {aoTirar ? (
        <Pressable accessibilityRole="button" onPress={aoTirar} className="mt-4 min-h-toque items-center justify-center">
          <Texto estilo="botao" tom="atrasado">
            Tirar esta parte
          </Texto>
        </Pressable>
      ) : null}
    </>
  );
}

/* o formulário completo do tipo, o mesmo da aba dele, em rascunho: começa com o que a meta já sabe (o nome, o alvo, a data) */
function FormDoTipo({ p, due, quem, aoPronto }: { p: Editavel; due: string | null; quem?: string | null; aoPronto: (r: Rascunho, t?: string) => void }) {
  const d = destinoDa(p.liga);
  const r = p.rascunho;
  if (d.k === 'objetivo')
    return (
      <FormObjetivo
        g={null}
        daCasa={false}
        aoFim={() => {}}
        rascunho={{
          f: r?.objetivo ?? { titulo: p.t, tipo: d.kind as 'save' | 'debt', prazo: due, soEu: true },
          aoPronto: f => aoPronto({ objetivo: f }, f.titulo),
        }}
      />
    );
  if (d.k === 'tarefa')
    return (
      <FormTarefaDaMeta
        rascunho={{
          f: r?.tarefa,
          inicial: { titulo: p.t, ...(quem ? { soEu: false, quem } : { soEu: true }) },
          aoPronto: f => aoPronto({ tarefa: f }, f.titulo),
        }}
      />
    );
  if (d.k === 'projeto') return <EtapasDoProjeto p={p} aoPronto={etapas => aoPronto({ etapas })} />;
  const kind = d.kind!;
  const ini: Partial<FormHabitoT> = r?.habito ?? {
    title: kind === 'quit' ? '' : p.t,
    priv: true,
    ...PADRAO_FORM[kind],
    ...p.form,
    ...formDaParte(kind, { t: p.t, alvo: null, un: p.un ?? '', liga: p.liga }),
  };
  return (
    <FormHabito
      key={kind}
      g={null}
      kind={kind}
      inicial={ini}
      aoFim={() => {}}
      rascunho={{
        aoPronto: (f, agenda) => aoPronto({ habito: f, agenda }, f.title),
        agenda: r?.agenda,
        dieta: row => aoPronto({ dieta: row }),
      }}
    />
  );
}

/* as etapas do projeto novo (os níveis A1 a C2 já vêm escritos); cada uma vira uma etapa em Tarefas › Projetos */
function EtapasDoProjeto({ p, aoPronto }: { p: Editavel; aoPronto: (etapas: string[]) => void }) {
  const [etapas, setEtapas] = useState<string[]>(() => p.rascunho?.etapas ?? (p.liga === 'niveis' ? NIVEIS : []));
  return (
    <>
      <Grupo nota="Uma etapa por linha, na ordem. Dá para mudar depois no projeto, em Tarefas.">
        {etapas.map((e, i) => (
          <View key={i} className="min-h-toque flex-row items-center pl-4 pr-1">
            <Texto className="flex-1" numberOfLines={2}>
              {e}
            </Texto>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={`Tirar a etapa ${e}`}
              onPress={() => setEtapas(xs => xs.filter((_, k) => k !== i))}
              className="min-h-toque min-w-toque items-center justify-center">
              <Icone icone={X} tamanho={18} cor="muted-foreground" />
            </Pressable>
          </View>
        ))}
        <NovaEtapa rotulo="Nova etapa" dica={etapas.length ? 'Mais uma etapa' : 'Primeira etapa, como “Pedir orçamentos”'} aoPor={t => setEtapas(xs => [...xs, t])} />
      </Grupo>
      <Botao titulo="Pronto" onPress={() => aoPronto(etapas)} />
    </>
  );
}
