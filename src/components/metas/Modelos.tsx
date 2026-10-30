/* Os modelos de meta num menu (Gus, 30/10): os assuntos, os modelos de cada um e, no modelo, as partes sugeridas, como chaves.
   As que quase sempre são necessárias vêm ligadas; as que "também podem ajudar" vêm desligadas. Quando a pessoa já tem algo que
   serve para a parte (o Estudo, um objetivo de Dinheiro), a linha diz o que vai usar ("usa o seu Estudo: Inglês"), em vez de criar outro. */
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
  type LucideIcon,
} from 'lucide-react-native';

import { Botao, Grupo, Linha, LinhaChave, Texto, useAviso } from '@/components/ui';
import { Janela } from '@/components/ui/Janela';
import { CATEGORIAS, MODELOS, type Modelo } from '@/dados/regras/metas';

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

function PaginaModelo({ m, meus, aoCriar }: { m: Modelo; meus: Meu[]; aoCriar: () => void }) {
  const aviso = useAviso();
  const [on, setOn] = useState<boolean[]>(m.partes.map(p => !p.extra));
  const linha = (i: number) => {
    const p = m.partes[i];
    const meu = meus.find(x => x.kind === p.liga);
    return (
      <View key={i}>
        <LinhaChave titulo={p.t} icone={ICONE_DA_LIGA[p.liga]} ligado={on[i]} aoMudar={v => setOn(o => o.map((x, k) => (k === i ? v : x)))} />
        <Texto estilo="detalhe" tom="suave" className="-mt-2 pl-[52px] pr-4" numberOfLines={1}>
          {meu ? `${p.medida} · usa o seu ${meu.onde}:` : `${p.medida} · cria um novo`}
        </Texto>
        {meu ? (
          <Texto estilo="detalhe" tom="destaque" className="pb-2 pl-[52px] pr-4" numberOfLines={1}>
            {meu.titulo}
          </Texto>
        ) : (
          <View className="pb-2" />
        )}
      </View>
    );
  };
  const base = m.partes.map((p, i) => i).filter(i => !m.partes[i].extra);
  const extras = m.partes.map((p, i) => i).filter(i => m.partes[i].extra);
  const n = on.filter(Boolean).length;
  return (
    <>
      <Grupo rotulo="Sugeridas" nota="Quase toda meta assim precisa destas partes. O que você já registra no Homya passa a contar aqui; o que é novo aparece também na aba dele (Eu, Tarefas ou Dinheiro).">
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
