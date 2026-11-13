/* Montar a rotina em etapas (Gus, 12/11: "fácil de configurar"), cerca de 1 minuto: como você trabalha (12x36, 24x48, 6x1, 5x2,
   todo dia igual ou o seu ciclo) → quando é um dia de trabalho → os horários do trabalho → os da folga. O que fazer em cada dia
   vem depois, na página do tipo. Trocar de escala (modo 'escala') usa as mesmas etapas, com "a partir de quando" e os tipos que já
   existem: os dias de antes continuam como eram. */
import { useEffect, useState } from 'react';
import { Pressable, View } from 'react-native';
import { Check, Minus, Plus } from 'lucide-react-native';

import { Botao, Campo, Escolha, Etapas, Fichas, Grupo, Icone, Texto, useAberta, useAviso } from '@/components/ui';
import { hojeStr, somarDias } from '@/lib/datas';
import { useGravarRotina, useRotina } from '@/dados/rotina';
import {
  dataDoCampo,
  ESCALAS,
  escalaComTipos,
  HORARIOS_PADRAO,
  horaDoCampo,
  minDe,
  montarRotina,
  novaEscala,
  TODO_DIA,
  tiposAtivos,
  type EscalaPronta,
  type Horarios,
} from '@/dados/regras/rotina';

/* o dia normal primeiro (Gus 12/11: a rotina não precisa ser de trabalho e folga); depois as escalas */
const TODAS: EscalaPronta[] = [TODO_DIA, ...ESCALAS.filter(e => e.id !== 'livre'), ESCALAS.find(e => e.id === 'livre')!];
type Quando = 'hoje' | 'amanha' | 'ontem' | 'outro';
const QUANDO: [Quando, string][] = [
  ['hoje', 'Hoje'],
  ['amanha', 'Amanhã'],
  ['ontem', 'Ontem'],
  ['outro', 'Outro dia'],
];
const curtaDoCampo = (h: string) => {
  const m = minDe(h);
  return m == null ? '' : `${Math.floor(m / 60)}:${String(m % 60).padStart(2, '0')}`;
};

/* uma lista de escolha com o ✓, como a das boas-vindas */
function Opcoes<T extends string>({ opcoes, valor, aoEscolher }: { opcoes: { v: T; t: string; d?: string }[]; valor: T | null; aoEscolher: (v: T) => void }) {
  return (
    <View className="mb-6 overflow-hidden rounded-[20px] bg-card" accessibilityRole="radiogroup">
      {opcoes.map((o, i) => (
        <View key={o.v}>
          {i ? <View className="ml-4 h-px bg-border" /> : null}
          <Pressable
            accessibilityRole="radio"
            accessibilityState={{ selected: valor === o.v }}
            accessibilityLabel={[o.t, o.d].filter(Boolean).join(', ')}
            onPress={() => aoEscolher(o.v)}
            className="min-h-toque flex-row items-center gap-3 px-4 py-3 active:bg-accent">
            <View className="flex-1">
              <Texto className="font-media">{o.t}</Texto>
              {o.d ? (
                <Texto estilo="detalhe" tom="suave">
                  {o.d}
                </Texto>
              ) : null}
            </View>
            {valor === o.v ? <Icone icone={Check} cor="primary" tamanho={20} /> : null}
          </Pressable>
        </View>
      ))}
    </View>
  );
}

export function MontarRotina({ aberta, modo, aoFechar, aoPronto }: { aberta: boolean; modo: 'nova' | 'escala'; aoFechar: () => void; aoPronto?: () => void }) {
  const { cfg } = useRotina();
  const { gravar } = useGravarRotina();
  const aviso = useAviso();
  const hoje = hojeStr();
  const lin = useAberta();
  const [i, setI] = useState(0);
  const [esc, setEsc] = useState<string | null>(null);
  const [ciclo, setCiclo] = useState<('t' | 'f')[]>(['t', 'f']);
  const [quando, setQuando] = useState<Quando | null>(null);
  const [outro, setOutro] = useState('');
  const [h, setH] = useState<Horarios>(HORARIOS_PADRAO);
  const [campos, setCampos] = useState<Record<keyof Horarios, string>>(() => Object.fromEntries(Object.entries(HORARIOS_PADRAO).map(([k, v]) => [k, curtaDoCampo(v)])) as Record<keyof Horarios, string>);
  const [tT, setTT] = useState<string | null>(null);
  const [tF, setTF] = useState<string | null>(null);
  const [erro, setErro] = useState<string | null>(null);
  const [erros, setErros] = useState<Partial<Record<keyof Horarios | 'outro', string>>>({});
  useEffect(() => {
    if (!aberta) return;
    setI(0);
    setErro(null);
    setErros({});
    setQuando(modo === 'escala' ? 'amanha' : null);
    setEsc(null);
    if (modo === 'escala' && cfg) {
      const at = tiposAtivos(cfg);
      setTT(at.find(t => t.nome === 'Trabalho')?.id ?? at[0]?.id ?? null);
      setTF(at.find(t => t.nome === 'Folga')?.id ?? at[1]?.id ?? at[0]?.id ?? null);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [aberta]);

  const e = TODAS.find(x => x.id === esc) ?? null;
  const semana = !!e?.semana;
  const temFolga = !!e && (e.semana ?? (e.id === 'livre' ? ciclo : e.ciclo) ?? []).includes('f');
  /* as etapas de cada modo */
  const passos: ('escala' | 'quando' | 'trabalho' | 'folga' | 'tipos')[] =
    modo === 'nova' ? ['escala', ...(semana ? [] : (['quando'] as const)), 'trabalho', ...(temFolga ? (['folga'] as const) : [])] : ['escala', 'quando', 'tipos'];
  const n = passos.length;
  const passo = passos[Math.min(i, n - 1)];
  const desde = (): string | null =>
    semana && modo === 'nova' ? hoje : quando === 'hoje' ? hoje : quando === 'amanha' ? somarDias(hoje, 1) : quando === 'ontem' ? somarDias(hoje, -1) : quando === 'outro' ? dataDoCampo(outro, hoje) : null;

  const lerHoras = (ks: (keyof Horarios)[]) => {
    const novo = { ...h },
      es: typeof erros = {};
    for (const k of ks) {
      const v = horaDoCampo(campos[k]);
      if (!v) es[k] = 'Escreva a hora, como 7 ou 7:30.';
      else novo[k] = v;
    }
    setErros(es);
    setH(novo);
    return Object.keys(es).length ? null : novo;
  };

  const terminar = (hs: Horarios) => {
    const d = desde();
    if (!e || !d) return;
    if (modo === 'nova') {
      const c = montarRotina(e, d, hs, e.id === 'livre' ? ciclo : undefined);
      const volta = gravar(c, null);
      aviso('Rotina pronta. Agora diga o que fazer em cada dia.', { desfazer: volta });
    } else if (cfg && tT) {
      const c = novaEscala(cfg, escalaComTipos(e, d, tT, tF ?? tT, e.id === 'livre' ? ciclo : undefined));
      const volta = gravar(c);
      aviso(`Escala ${e.nome} a partir de ${d.slice(8, 10)}/${d.slice(5, 7)}. Os dias de antes ficam como eram.`, { desfazer: volta });
    }
    aoFechar();
    aoPronto?.();
  };

  const continuar = () => {
    setErro(null);
    if (passo === 'escala') {
      if (!e) return setErro('Escolha como é a sua rotina.');
      if (e.id === 'livre' && !ciclo.includes('t')) return setErro('Marque pelo menos um dia de trabalho no ciclo.');
    }
    if (passo === 'quando') {
      if (!quando) return setErro('Escolha o dia.');
      if (quando === 'outro' && !dataDoCampo(outro, hoje)) return setErros({ outro: 'Escreva o dia, como 15/11.' });
    }
    if (passo === 'trabalho') {
      const hs = lerHoras(['acordar', 'entra', 'sai', 'dormir']);
      if (!hs) return;
      if (i >= n - 1) return terminar(hs);
    }
    if (passo === 'folga') {
      const hs = lerHoras(['fAcordar', 'fDormir']);
      if (!hs) return;
      return terminar(hs);
    }
    if (passo === 'tipos') {
      if (!tT) return setErro('Escolha o dia de trabalho.');
      return terminar(h);
    }
    setI(x => Math.min(n - 1, x + 1));
  };

  const campo = (k: keyof Horarios, rotulo: string) => (
    <Campo
      key={k}
      rotulo={rotulo}
      mascara="hora"
      value={campos[k]}
      onChangeText={v => (setCampos(c => ({ ...c, [k]: v })), setErros(x => ({ ...x, [k]: undefined })))}
      erro={erros[k]}
    />
  );

  const PERGUNTA = {
    escala: modo === 'nova' ? 'Como é a sua rotina?' : 'Como os dias se repetem agora?',
    quando: modo === 'nova' ? (e?.id === 'todo' ? 'Desde quando?' : 'Quando é um dia de trabalho?') : 'A partir de quando?',
    trabalho: e?.id === 'todo' ? 'Os horários do seu dia' : 'Os horários do dia de trabalho',
    folga: 'Os horários da folga',
    tipos: 'Qual modelo vai em cada dia?',
  };
  const SUB = {
    escala: modo === 'nova' ? 'Dá para mudar tudo depois.' : 'Os dias que já passaram ficam como foram.',
    quando: modo === 'nova' ? (e?.id === 'todo' ? 'A rotina começa neste dia.' : 'Hoje, amanhã ou um que já passou: a escala conta a partir dele.') : 'O jeito novo começa neste dia.',
    trabalho: 'A hora de dormir é a que você quer ir para a cama.',
    folga: 'Acordar e dormir no dia de folga.',
    tipos: 'Os dias que você já montou continuam, com tudo dentro.',
  };
  const ativos = cfg ? [...tiposAtivos(cfg), ...cfg.tipos.filter(t => t.arq)] : [];

  return (
    <Etapas
      aberta={aberta}
      i={Math.min(i, n - 1)}
      n={n}
      pergunta={PERGUNTA[passo]}
      sub={SUB[passo]}
      botao={i >= n - 1 ? (modo === 'nova' ? 'Montar a rotina' : 'Salvar') : 'Continuar'}
      aoContinuar={continuar}
      aoVoltar={() => (setErro(null), setI(x => Math.max(0, x - 1)))}
      aoFechar={aoFechar}
      erro={erro}>
      {passo === 'escala' ? (
        <>
          <Opcoes opcoes={TODAS.map(x => ({ v: x.id, t: x.id === 'todo' ? 'Um dia normal' : x.id === 'livre' ? 'Do meu jeito' : `Escala ${x.nome}`, d: x.frase }))} valor={esc} aoEscolher={v => (setEsc(v), setErro(null))} />
          {esc === 'livre' ? (
            <View className="-mt-2 mb-6">
              <Texto estilo="detalhe" tom="suave" className="mb-2 px-1">
                Toque nos dias de trabalho do seu ciclo. Os outros são folga.
              </Texto>
              <Fichas
                rotulo="Os dias do ciclo"
                opcoes={ciclo.map((_, k) => [k, `Dia ${k + 1}: ${ciclo[k] === 't' ? 'trabalho' : 'folga'}`] as [number, string])}
                valores={ciclo.flatMap((x, k) => (x === 't' ? [k] : []))}
                aoTocar={k => setCiclo(c => c.map((x, j) => (j === k ? (x === 't' ? 'f' : 't') : x)))}
              />
              <View className="mt-3 flex-row gap-2">
                <Botao titulo="Um dia a menos" tipo="contorno" pequeno icone={Minus} disabled={ciclo.length <= 2} onPress={() => setCiclo(c => c.slice(0, -1))} className="flex-1" />
                <Botao titulo="Mais um dia" tipo="contorno" pequeno icone={Plus} disabled={ciclo.length >= 28} onPress={() => setCiclo(c => [...c, 'f'])} className="flex-1" />
              </View>
            </View>
          ) : null}
        </>
      ) : passo === 'quando' ? (
        <>
          <Opcoes opcoes={QUANDO.map(([v, t]) => ({ v, t }))} valor={quando} aoEscolher={v => (setQuando(v), setErro(null))} />
          {quando === 'outro' ? <Campo rotulo="Qual dia" mascara="data" value={outro} onChangeText={v => (setOutro(v), setErros({}))} erro={erros.outro} autoFocus /> : null}
        </>
      ) : passo === 'trabalho' ? (
        <>
          {campo('acordar', 'Acordar')}
          {e?.id === 'todo' ? null : campo('entra', 'Começa a trabalhar')}
          {e?.id === 'todo' ? null : campo('sai', 'Termina')}
          {campo('dormir', 'Dormir')}
          {e?.id !== 'todo' ? (
            <Texto estilo="detalhe" tom="suave" className="-mt-2 mb-6 px-1">
              Termina no dia seguinte? Escreva a hora, como 7:00: o Homya entende que passou da meia-noite.
            </Texto>
          ) : null}
        </>
      ) : passo === 'folga' ? (
        <>
          {campo('fAcordar', 'Acordar')}
          {campo('fDormir', 'Dormir')}
        </>
      ) : (
        <Grupo>
          <Escolha
            titulo="Dia de trabalho"
            opcoes={ativos.map(t => [t.id, t.nome] as [string, string])}
            valor={tT}
            aoEscolher={v => (setTT(v), lin.fechar())}
            aberta={lin.aberta === 't'}
            aoAbrir={() => lin.abrir('t')}
          />
          {temFolga ? (
            <Escolha
              titulo="Dia de folga"
              opcoes={ativos.map(t => [t.id, t.nome] as [string, string])}
              valor={tF}
              aoEscolher={v => (setTF(v), lin.fechar())}
              aberta={lin.aberta === 'f'}
              aoAbrir={() => lin.abrir('f')}
            />
          ) : null}
        </Grupo>
      )}
    </Etapas>
  );
}

