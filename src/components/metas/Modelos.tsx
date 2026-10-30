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
  TrendingUp,
  ChevronRight,
  Plus,
  type LucideIcon,
} from 'lucide-react-native';

import { Botao, Campo, Escolha, Grupo, Icone, Linha, Texto, useAberta, useAviso } from '@/components/ui';
import { useTema } from '@/tema/TemaProvider';
import { Janela } from '@/components/ui/Janela';
import { CATEGORIAS, MODELOS, type Modelo, type ParteSugerida } from '@/dados/regras/metas';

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

type Pagina = { p: 'assuntos' } | { p: 'assunto'; id: string } | { p: 'modelo'; id: string; de?: string };

/* meus: o que a pessoa já usa (hábitos, projetos e objetivos), para a parte usar o que existe */
export type Meu = { kind: string; titulo: string; onde: string };
export function JanelaModelos({ aberta, inicial, meus, aoFechar }: { aberta: boolean; inicial?: string; meus: Meu[]; aoFechar: () => void }) {
  const [pg, setPg] = useState<Pagina>(inicial ? { p: 'modelo', id: inicial } : { p: 'assuntos' });
  const [abertaAntes, setAbertaAntes] = useState(aberta);
  /* cada vez que abre, começa no modelo tocado ou nos assuntos */
  if (aberta !== abertaAntes) {
    setAbertaAntes(aberta);
    if (aberta) setPg(inicial ? { p: 'modelo', id: inicial } : { p: 'assuntos' });
  }
  const cat = pg.p === 'assunto' ? CATEGORIAS.find(c => c.id === pg.id) : null;
  const mod = pg.p === 'modelo' ? MODELOS.find(m => m.id === pg.id) : null;
  const titulo = cat ? cat.titulo : mod ? mod.titulo : 'Modelos de meta';
  const voltar = pg.p === 'assunto' ? () => setPg({ p: 'assuntos' }) : pg.p === 'modelo' && pg.de ? () => setPg({ p: 'assunto', id: pg.de! }) : undefined;
  return (
    <Janela aberta={aberta} titulo={titulo} aoFechar={aoFechar} aoVoltar={voltar}>
      {mod ? (
        <PaginaModelo key={mod.id} m={mod} meus={meus} aoCriar={aoFechar} />
      ) : cat ? (
        <Grupo nota="Toque num modelo para ver as partes que ele sugere.">
          {cat.modelos.map(m => (
            <Linha key={m.id} titulo={m.titulo} valor={`${m.partes.filter(p => !p.extra).length} partes`} aoTocar={() => setPg({ p: 'modelo', id: m.id, de: cat.id })} />
          ))}
        </Grupo>
      ) : (
        <Grupo nota="Cada modelo já monta as partes; você liga ou desliga o que quiser e ajusta os números.">
          {CATEGORIAS.map(c => (
            <Linha key={c.id} titulo={c.titulo} icone={ICONE_DA_CATEGORIA[c.id]} valor={String(c.modelos.length)} aoTocar={() => setPg({ p: 'assunto', id: c.id })} />
          ))}
        </Grupo>
      )}
    </Janela>
  );
}

/* como a parte conta (as 9 medidas da proposta, mais o feito ou não do marco) e o nome que aparece na linha */
const COMO: [string, string][] = [
  ['soma', 'Somar até o alvo'],
  ['inicio', 'Do início ao alvo'],
  ['recorde', 'Melhor marca'],
  ['frequencia', 'Vezes por semana'],
  ['media', 'Média'],
  ['maximo', 'No máximo'],
  ['sequencia', 'Dias seguidos'],
  ['etapas', 'Etapas'],
  ['niveis', 'Níveis'],
  ['marco', 'Feito ou não'],
];
const comoDa = (p: ParteSugerida) =>
  p.liga === 'marco' ? 'marco' : p.liga === 'steps' ? 'etapas' : p.liga === 'niveis' ? 'niveis' : p.liga === 'limite' ? 'maximo' : p.liga === 'quit' ? 'sequencia' : /média/.test(p.medida) ? 'media' : /melhor/.test(p.medida) ? 'recorde' : /do início/.test(p.medida) ? 'inicio' : /por semana|por mês/.test(p.medida) ? 'frequencia' : 'soma';

/* a parte que a pessoa monta: a do modelo, mudada ou nova; usa: o id de algo que já existe (o título em Meu) ou 'novo' */
type Editavel = ParteSugerida & { on: boolean; como: string; alvo: string; un: string; usa: string };
const deModelo = (p: ParteSugerida, meus: Meu[]): Editavel => ({ ...p, on: !p.extra, como: comoDa(p), alvo: '', un: '', usa: meus.find(x => x.kind === p.liga)?.titulo ?? 'novo' });

function PaginaModelo({ m, meus, aoCriar }: { m: Modelo; meus: Meu[]; aoCriar: () => void }) {
  const aviso = useAviso();
  const [ps, setPs] = useState<Editavel[]>(() => m.partes.map(p => deModelo(p, meus)));
  const [edit, setEdit] = useState<number | null>(null);
  const mudar = (i: number, patch: Partial<Editavel>) => setPs(xs => xs.map((x, k) => (k === i ? { ...x, ...patch } : x)));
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
    return (
      <View key={i} className="min-h-toque flex-row items-center gap-3 py-2 pl-4 pr-4">
        <Pressable accessibilityRole="button" accessibilityLabel={`Editar ${p.t}`} onPress={() => setEdit(i)} className="flex-1 flex-row items-center gap-3">
          <View className="w-6 items-center">
            <Icone icone={ICONE_DA_LIGA[p.liga] ?? Hash} tamanho={20} cor="destaque" />
          </View>
          <View className="flex-1">
            <View className="flex-row items-center gap-1">
              <Texto numberOfLines={1} className="shrink">
                {p.t}
              </Texto>
              <Icone icone={ChevronRight} tamanho={16} cor="muted-foreground" />
            </View>
            <Texto estilo="detalhe" tom="suave" numberOfLines={1}>
              {p.usa !== 'novo' ? `${det} · usa:` : `${det} · cria um novo`}
            </Texto>
            {p.usa !== 'novo' ? (
              <Texto estilo="detalhe" tom="destaque" numberOfLines={1}>
                {p.usa}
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
  const { cores } = useTema();
  const base = ps.map((_, i) => i).filter(i => !ps[i].extra);
  const extras = ps.map((_, i) => i).filter(i => ps[i].extra);
  const n = ps.filter(p => p.on).length;
  return (
    <>
      <Grupo rotulo="Sugeridas" nota="Toque no nome para mudar como conta, o alvo ou o que usa. O que você já registra no Homya passa a contar aqui; o que é novo aparece também na aba dele.">
        {base.map(linha)}
      </Grupo>
      {extras.length ? <Grupo rotulo="Também podem ajudar">{extras.map(linha)}</Grupo> : null}
      <Grupo>
        <Linha
          titulo="Adicionar parte"
          icone={Plus}
          aoTocar={() => {
            setPs(xs => [...xs, { t: '', medida: 'somar até o alvo', liga: 'contador', on: true, como: 'soma', alvo: '', un: '', usa: 'novo' }]);
            setEdit(ps.length);
          }}
        />
      </Grupo>
      <Botao
        titulo={n ? `Criar meta com ${n} ${n === 1 ? 'parte' : 'partes'}` : 'Escolha pelo menos uma parte'}
        onPress={() => {
          if (!n) return;
          aoCriar();
          aviso(`Meta criada: ${m.titulo}. Ajuste a data e os alvos de cada parte.`);
        }}
      />
    </>
  );
}

/* mudar uma parte (ou montar a nova): o nome, de onde vem (algo que já existe ou novo), como conta e o alvo com a unidade */
function EditarParte({ p, meus, aoMudar, aoPronto, aoTirar }: { p: Editavel; meus: Meu[]; aoMudar: (x: Partial<Editavel>) => void; aoPronto: () => void; aoTirar: () => void }) {
  const ab = useAberta();
  const [erro, setErro] = useState<string | undefined>();
  const usos: [string, string][] = [['novo', 'Criar um novo'], ...meus.map(x => [x.titulo, `${x.onde}: ${x.titulo}`] as [string, string])];
  const semAlvo = p.como === 'marco' || p.como === 'etapas' || p.como === 'niveis';
  return (
    <>
      <Campo rotulo="Nome da parte" value={p.t} onChangeText={t => (aoMudar({ t }), setErro(undefined))} placeholder="Ex.: Palavras aprendidas" erro={erro} />
      <Grupo>
        <Escolha titulo="Usa" opcoes={usos} valor={p.usa} aoEscolher={v => (aoMudar({ usa: v }), ab.fechar())} aberta={ab.aberta === 'usa'} aoAbrir={() => ab.abrir('usa')} />
        <Escolha titulo="Como conta" opcoes={COMO} valor={p.como} aoEscolher={v => (aoMudar({ como: v }), ab.fechar())} aberta={ab.aberta === 'como'} aoAbrir={() => ab.abrir('como')} />
      </Grupo>
      {semAlvo ? null : (
        <View className="flex-row gap-3">
          <View className="flex-1">
            <Campo rotulo="Alvo" value={p.alvo} onChangeText={alvo => aoMudar({ alvo })} keyboardType="decimal-pad" placeholder="1500" />
          </View>
          <View className="flex-1">
            <Campo rotulo="Unidade" value={p.un} onChangeText={un => aoMudar({ un })} placeholder="palavras" />
          </View>
        </View>
      )}
      <Botao titulo="Pronto" onPress={() => (p.t.trim() ? aoPronto() : setErro('Dê um nome à parte, como "Palavras aprendidas".'))} />
      <Pressable accessibilityRole="button" onPress={aoTirar} className="mt-4 min-h-toque items-center justify-center">
        <Texto estilo="botao" tom="atrasado">
          Tirar esta parte
        </Texto>
      </Pressable>
    </>
  );
}
