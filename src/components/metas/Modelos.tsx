/* Os modelos de meta num menu (Gus, 30/10): os assuntos, os modelos de cada um e, no modelo, as partes sugeridas, como chaves.
   As que quase sempre são necessárias vêm ligadas; as que "também podem ajudar" vêm desligadas. "Você já tem" avisa quando a
   parte pode ligar algo que a pessoa já usa (a Corrida, um objetivo de Dinheiro), em vez de criar outro. */
import { useState } from 'react';
import { View } from 'react-native';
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
  Palette,
  type LucideIcon,
} from 'lucide-react-native';

import { Botao, Grupo, Linha, LinhaChave, Texto, useAviso } from '@/components/ui';
import { Janela } from '@/components/ui/Janela';
import { CATEGORIAS, MODELOS, type Modelo } from '@/dados/regras/metas';

const ICONE_DA_CATEGORIA: Record<string, LucideIcon> = {
  viagem: Plane,
  casa: Home,
  dinheiro: Wallet,
  corpo: HeartPulse,
  estudo: Briefcase,
  familia: Users,
  pessoal: Palette,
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

/* kinds: os tipos que a pessoa já usa (hábitos e objetivos), para o "Você já tem" */
export function JanelaModelos({ aberta, inicial, kinds, aoFechar }: { aberta: boolean; inicial?: string; kinds: string[]; aoFechar: () => void }) {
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
        <PaginaModelo key={mod.id} m={mod} kinds={kinds} aoCriar={aoFechar} />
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

function PaginaModelo({ m, kinds, aoCriar }: { m: Modelo; kinds: string[]; aoCriar: () => void }) {
  const aviso = useAviso();
  const [on, setOn] = useState<boolean[]>(m.partes.map(p => !p.extra));
  const tem = new Set(kinds);
  const linha = (i: number) => {
    const p = m.partes[i];
    return (
      <View key={i}>
        <LinhaChave titulo={p.t} icone={ICONE_DA_LIGA[p.liga]} ligado={on[i]} aoMudar={v => setOn(o => o.map((x, k) => (k === i ? v : x)))} />
        <Texto estilo="detalhe" tom={tem.has(p.liga) ? 'destaque' : 'suave'} className="-mt-2 pb-2 pl-[52px] pr-4" numberOfLines={1}>
          {tem.has(p.liga) ? `${p.medida} · você já tem` : p.medida}
        </Texto>
      </View>
    );
  };
  const base = m.partes.map((p, i) => i).filter(i => !m.partes[i].extra);
  const extras = m.partes.map((p, i) => i).filter(i => m.partes[i].extra);
  const n = on.filter(Boolean).length;
  return (
    <>
      <Grupo rotulo="Sugeridas" nota="Quase toda meta assim precisa destas partes.">
        {base.map(linha)}
      </Grupo>
      {extras.length ? <Grupo rotulo="Também podem ajudar">{extras.map(linha)}</Grupo> : null}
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
