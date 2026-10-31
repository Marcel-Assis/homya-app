/* Os modelos de meta num menu (Gus, 30/10): os assuntos, os modelos de cada um e, no modelo, as partes sugeridas, como chaves.
   As que quase sempre são necessárias vêm ligadas; as que "também podem ajudar" vêm desligadas. Quando a pessoa já tem algo que
   serve para a parte (o Estudo, um objetivo de Dinheiro), a linha diz o que vai usar ("usa o seu Estudo: Inglês"), em vez de criar outro. */
import { useState } from 'react';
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
  ChevronRight,
  Plus,
  type LucideIcon,
} from 'lucide-react-native';

import { useRouter } from 'expo-router';

import { Botao, CaixaDoIcone, Campo, Escolha, Grupo, Icone, Linha, QuemVe, Texto, useAberta, useAviso } from '@/components/ui';
import { useTema } from '@/tema/TemaProvider';
import { Janela } from '@/components/ui/Janela';
import { useDados } from '@/dados/dados';
import { useGravarMeta } from '@/dados/metas';
import { CATEGORIAS, conferirMeta, MODELOS, PRAZOS, prazoDe, type Modelo, type ParteNova, type ParteSugerida, type TipoParte } from '@/dados/regras/metas';
import { lerNumero } from '@/dados/regras/habitos/base';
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
  limite: Ban,
  gastos: Wallet,
  mercado: ShoppingCart,
  tela: Smartphone,
  steps: ClipboardList,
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

/* meus: o que a pessoa já usa (hábitos, projetos e objetivos), para a parte usar o que existe */
export type Meu = { id: string; k: TipoParte; kind: string; titulo: string; onde: string };
/* "Do meu jeito": a meta sem modelo, com o nome em branco e só o "Adicionar parte" */
export const MODELO_LIVRE: Modelo = { id: 'livre', titulo: 'Do meu jeito', partes: [] };
export function JanelaModelos({ aberta, inicial, meus, aoFechar }: { aberta: boolean; inicial?: string; meus: Meu[]; aoFechar: () => void }) {
  const [pg, setPg] = useState<Pagina>(inicial ? { p: 'modelo', id: inicial } : { p: 'assuntos' });
  const [abertaAntes, setAbertaAntes] = useState(aberta);
  /* cada vez que abre, começa no modelo tocado ou nos assuntos */
  if (aberta !== abertaAntes) {
    setAbertaAntes(aberta);
    if (aberta) setPg(inicial ? { p: 'modelo', id: inicial } : { p: 'assuntos' });
  }
  const cat = pg.p === 'assunto' ? CATEGORIAS.find(c => c.id === pg.id) : null;
  const mod = pg.p === 'modelo' ? (pg.id === MODELO_LIVRE.id ? MODELO_LIVRE : MODELOS.find(m => m.id === pg.id)) : null;
  const titulo = cat ? cat.titulo : mod ? (mod === MODELO_LIVRE ? 'Nova meta' : mod.titulo) : 'Modelos de meta';
  const voltar = pg.p === 'assunto' ? () => setPg({ p: 'assuntos' }) : pg.p === 'modelo' && pg.de ? () => setPg({ p: 'assunto', id: pg.de! }) : undefined;
  return (
    <Janela aberta={aberta} titulo={titulo} aoFechar={aoFechar} aoVoltar={voltar}>
      {mod ? (
        <PaginaModelo key={mod.id} m={mod} meus={meus} aoCriar={aoFechar} />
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
        <Grupo nota="Cada modelo já monta as partes; você liga ou desliga o que quiser e ajusta os números.">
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

/* como a parte conta (as 9 medidas da proposta, mais o feito ou não do marco) e o nome que aparece na linha */
export const COMO: [string, string][] = [
  ['soma', 'Somar até o alvo'],
  ['inicio', 'Do início ao alvo'],
  ['recorde', 'Melhor marca'],
  ['frequencia', 'Dias feitos'],
  ['media', 'Média'],
  ['maximo', 'No máximo (dias dentro)'],
  ['sequencia', 'Dias seguidos'],
  ['etapas', 'Etapas'],
  ['niveis', 'Níveis'],
  ['marco', 'Feito ou não'],
];
const comoDa = (p: ParteSugerida) =>
  p.liga === 'marco'
    ? 'marco'
    : p.liga === 'steps'
      ? 'etapas'
      : p.liga === 'niveis'
        ? 'niveis'
        : p.liga === 'limite' || p.liga === 'gastos' || p.liga === 'mercado' || p.liga === 'tela'
          ? 'maximo'
          : p.liga === 'quit'
            ? 'sequencia'
            : /média/.test(p.medida)
              ? 'media'
              : /melhor/.test(p.medida)
                ? 'recorde'
                : /do início/.test(p.medida)
                  ? 'inicio'
                  : /por semana|por mês|dias/.test(p.medida)
                    ? 'frequencia'
                    : 'soma';

/* a parte que a pessoa monta: a do modelo, mudada ou nova; usa: o id de algo que já existe ou 'novo' */
export type Editavel = ParteSugerida & { on: boolean; como: string; alvo: string; un: string; usa: string };
const deModelo = (p: ParteSugerida, meus: Meu[]): Editavel => ({
  ...p,
  on: !p.extra,
  como: comoDa(p),
  alvo: '',
  un: '',
  usa: meus.find(x => x.kind === p.liga)?.id ?? 'novo',
});
export const PARTE_VAZIA: Editavel = { t: '', medida: 'somar até o alvo', liga: 'contador', on: true, como: 'soma', alvo: '', un: '', usa: 'novo' };
/* a escolha "Como conta" decide o que se cria: etapas viram projeto, níveis a escada A1 a C2, feito ou não um marco */
const ligaDoComo = (e: Editavel) =>
  e.como === 'marco'
    ? 'marco'
    : e.como === 'etapas'
      ? e.liga === 'steps'
        ? e.liga
        : 'steps'
      : e.como === 'niveis'
        ? 'niveis'
        : e.liga === 'marco' || e.liga === 'steps' || e.liga === 'niveis'
          ? 'contador'
          : e.liga;
export function paraNova(e: Editavel, meus: Meu[]): ParteNova {
  const u = e.usa !== 'novo' ? meus.find(x => x.id === e.usa) : null;
  const a = lerNumero(e.alvo);
  return { t: e.t, liga: ligaDoComo(e), como: e.como, alvo: a != null && a > 0 ? a : null, un: e.un, usa: u ? { k: u.k, id: u.id } : null };
}

function PaginaModelo({ m, meus, aoCriar }: { m: Modelo; meus: Meu[]; aoCriar: () => void }) {
  const aviso = useAviso();
  const router = useRouter();
  const { dados } = useDados();
  const { criarMeta } = useGravarMeta();
  const ab = useAberta();
  const junto = dados.membros.length > 1;
  const [ps, setPs] = useState<Editavel[]>(() => m.partes.map(p => deModelo(p, meus)));
  const [edit, setEdit] = useState<number | null>(null);
  const [nome, setNome] = useState(m.id === MODELO_LIVRE.id ? '' : m.titulo);
  const [prazo, setPrazo] = useState('12');
  const [soEu, setSoEu] = useState(true);
  const [porque, setPorque] = useState('');
  const [erro, setErro] = useState<{ campo: string; frase: string } | null>(null);
  const mudar = (i: number, patch: Partial<Editavel>) => (setPs(xs => xs.map((x, k) => (k === i ? { ...x, ...patch } : x))), setErro(null));
  const { cores } = useTema();
  if (edit != null && ps[edit])
    return (
      <EditarParte
        p={ps[edit]}
        meus={meus}
        aoMudar={patch => mudar(edit, patch)}
        aoPronto={() => setEdit(null)}
        aoTirar={() => {
          setPs(xs => xs.filter((_, k) => k !== edit));
          setEdit(null);
        }}
      />
    );
  const linha = (i: number) => {
    const p = ps[i];
    const nomeComo = COMO.find(c => c[0] === p.como)?.[1] ?? p.medida;
    const det = p.alvo ? `${nomeComo}: ${p.alvo}${p.un ? ' ' + p.un : ''}` : p.medida;
    const usa = p.usa !== 'novo' ? meus.find(x => x.id === p.usa) : null;
    return (
      <View key={i} className="min-h-toque flex-row items-center gap-3 py-2 pl-4 pr-4">
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`Editar ${p.t || 'parte sem nome'}`}
          onPress={() => setEdit(i)}
          className="flex-1 flex-row items-center gap-3">
          <CaixaDoIcone>
            <Icone icone={ICONE_DA_LIGA[p.liga] ?? Hash} tamanho={20} cor="destaque" />
          </CaixaDoIcone>
          <View className="flex-1">
            <View className="flex-row items-center gap-1">
              <Texto numberOfLines={1} className="shrink">
                {p.t || 'Sem nome'}
              </Texto>
              <Icone icone={ChevronRight} tamanho={16} cor="muted-foreground" />
            </View>
            <Texto estilo="detalhe" tom="suave" numberOfLines={1}>
              {usa ? `${det} · usa:` : `${det} · ${LE[p.liga] ?? 'cria um novo'}`}
            </Texto>
            {usa ? (
              <Texto estilo="detalhe" tom="destaque" numberOfLines={1}>
                {`${usa.onde}: ${usa.titulo}`}
              </Texto>
            ) : null}
          </View>
        </Pressable>
        <Switch
          accessibilityLabel={p.t}
          value={p.on}
          onValueChange={v => mudar(i, { on: v })}
          trackColor={{ true: cores.destaque, false: cores.input }}
          thumbColor={cores['capa-texto']}
          {...({ activeThumbColor: cores['capa-texto'] } as object)}
        />
      </View>
    );
  };
  const base = ps.map((_, i) => i).filter(i => !ps[i].extra);
  const extras = ps.map((_, i) => i).filter(i => ps[i].extra);
  const n = ps.filter(p => p.on).length;
  const criar = () => {
    const partes = ps.filter(p => p.on).map(p => paraNova(p, meus));
    const e = conferirMeta(nome, partes);
    if (e) return setErro(e);
    const r = criarMeta({ titulo: nome, due: prazoDe(prazo, hojeStr()), porque, priv: soEu, partes });
    if (!r.g) return;
    aoCriar();
    router.push({ pathname: '/meta/[id]', params: { id: r.g.id } });
    aviso(`Meta criada: ${r.g.title}${r.onde.length ? ` · o que é novo está também em ${r.onde.join(', ')}` : ''}`, { desfazer: r.desfazer });
  };
  return (
    <>
      <Campo
        rotulo="Nome da meta"
        value={nome}
        onChangeText={t => (setNome(t), setErro(null))}
        placeholder="Ex.: Morar fora"
        maxLength={60}
        erro={erro?.campo === 'titulo' ? erro.frase : undefined}
      />
      <Grupo>
        <Escolha
          titulo="Até quando"
          opcoes={PRAZOS}
          valor={prazo}
          aoEscolher={v => (setPrazo(v), ab.fechar())}
          aberta={ab.aberta === 'prazo'}
          aoAbrir={() => ab.abrir('prazo')}
        />
        {junto ? <QuemVe soEu={soEu} aoMudar={setSoEu} aberta={ab.aberta === 've'} aoAbrir={() => ab.abrir('ve')} /> : null}
      </Grupo>
      {base.length ? (
        <Grupo
          rotulo="Partes"
          nota="Toque no nome para mudar como conta, o alvo ou o que usa. O que você já registra no Homya passa a contar aqui; o que é novo aparece também na aba dele.">
          {base.map(linha)}
        </Grupo>
      ) : null}
      {extras.length ? <Grupo rotulo="Também podem ajudar">{extras.map(linha)}</Grupo> : null}
      <Grupo nota={ps.length ? undefined : 'Cada parte é algo que leva até a meta: juntar dinheiro, um hábito, um projeto ou um marco, como “Passaporte”.'}>
        <Linha
          titulo="Adicionar parte"
          icone={Plus}
          aoTocar={() => {
            setPs(xs => [...xs, { ...PARTE_VAZIA }]);
            setEdit(ps.length);
          }}
        />
      </Grupo>
      <Campo rotulo="Por quê (opcional)" value={porque} onChangeText={setPorque} placeholder="Ex.: viver uma experiência nova" maxLength={140} />
      <Botao titulo={n ? `Criar meta com ${n} ${n === 1 ? 'parte' : 'partes'}` : 'Criar meta'} onPress={criar} />
      {erro && erro.campo !== 'titulo' ? (
        <Texto estilo="detalhe" tom="atrasado" className="mt-2 text-center">
          {erro.frase}
        </Texto>
      ) : null}
    </>
  );
}

/* mudar uma parte (ou montar a nova): o nome, de onde vem (algo que já existe ou novo), como conta e o alvo com a unidade */
export function EditarParte({
  p,
  meus,
  aoMudar,
  aoPronto,
  aoTirar,
  pronto = 'Pronto',
  semUsa,
  semComo,
}: {
  p: Editavel;
  meus: Meu[];
  aoMudar: (x: Partial<Editavel>) => void;
  aoPronto: () => void;
  aoTirar?: () => void;
  pronto?: string;
  /* a parte que já está na meta: o que ela usa não muda (tire e adicione outra) */
  semUsa?: boolean;
  /* o objetivo, o projeto e o marco contam do jeito deles */
  semComo?: boolean;
}) {
  const ab = useAberta();
  const [erro, setErro] = useState<string | undefined>();
  const usos: [string, string][] = [['novo', 'Criar um novo'], ...meus.map(x => [x.id, `${x.onde}: ${x.titulo}`] as [string, string])];
  const semAlvo = semComo || p.como === 'marco' || p.como === 'etapas' || p.como === 'niveis';
  /* gastos e mercado leem Dinheiro e Compras: só o máximo do mês, em reais (o mercado sem ele usa a verba) */
  const din = p.liga === 'gastos' || p.liga === 'mercado';
  return (
    <>
      <Campo
        rotulo="Nome da parte"
        value={p.t}
        onChangeText={t => (aoMudar({ t }), setErro(undefined))}
        placeholder="Ex.: Palavras aprendidas"
        maxLength={60}
        erro={erro}
      />
      {din || (semUsa && semComo) ? null : (
        <Grupo>
          {semUsa ? null : (
            <Escolha
              titulo="Usa"
              opcoes={usos}
              valor={p.usa}
              aoEscolher={v => (aoMudar({ usa: v }), ab.fechar())}
              aberta={ab.aberta === 'usa'}
              aoAbrir={() => ab.abrir('usa')}
            />
          )}
          {semComo ? null : (
            <Escolha
              titulo="Como conta"
              opcoes={COMO}
              valor={p.como}
              aoEscolher={v => (aoMudar({ como: v }), ab.fechar())}
              aberta={ab.aberta === 'como'}
              aoAbrir={() => ab.abrir('como')}
            />
          )}
        </Grupo>
      )}
      {din ? (
        <Campo
          rotulo="No máximo por mês (R$)"
          value={p.alvo}
          onChangeText={alvo => aoMudar({ alvo })}
          keyboardType="decimal-pad"
          placeholder={p.liga === 'mercado' ? 'a sua verba' : '3000'}
        />
      ) : semAlvo ? null : (
        <View className="flex-row gap-3">
          <View className="flex-1">
            <Campo rotulo="Alvo" value={p.alvo} onChangeText={alvo => aoMudar({ alvo })} keyboardType="decimal-pad" placeholder="1500" />
          </View>
          <View className="flex-1">
            <Campo rotulo="Unidade" value={p.un} onChangeText={un => aoMudar({ un })} placeholder="palavras" maxLength={20} />
          </View>
        </View>
      )}
      <Botao titulo={pronto} onPress={() => (p.t.trim() ? aoPronto() : setErro('Dê um nome à parte, como "Palavras aprendidas".'))} />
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
