/* A página da meta (Gus, 30/10): a capa com o % geral, a data e o porquê; Partes (uma linha por parte, com a barra e o %, que abre
   o que ela já é no app: o objetivo, o projeto, o hábito), Trilha (as paradas do caminho, do que já foi feito ao que falta) e
   Ritmo (o % semana a semana contra a linha ideal e, por parte, se está no ritmo ou perdendo ritmo; o gráfico é do Plus). */
import { useState } from 'react';
import { Pressable, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import {
  Check,
  CircleCheck,
  ClipboardList,
  Dumbbell,
  Flag,
  Footprints,
  GraduationCap,
  PiggyBank,
  Plus,
  Repeat,
  Salad,
  Scale,
  ShoppingCart,
  Smartphone,
  Wallet,
  type LucideIcon,
} from 'lucide-react-native';

import { Barra, CaixaDoIcone, Campo, Capa, Escolha, Grupo, Icone, Linha, QuemVe, Segmentado, Texto, useAberta, useAviso, Vazio } from '@/components/ui';
import { Janela } from '@/components/ui/Janela';
import { DicaUmaVez } from '@/components/ui/Dica';
import { Tela } from '@/components/ui/Tela';
import { EditarParte, nomeDoPeso, parteVazia, paraNova, TiposDeParte, type Editavel } from '@/components/metas/Modelos';
import { useDados } from '@/dados/dados';
import { useGravarMeta, useMetas, useMeus } from '@/dados/metas';
import type { Habito } from '@/dados/regras/habitos/base';
import {
  conferirMeta,
  lerParte,
  partesDe,
  PRAZOS,
  prazoDe,
  estadoDaMeta,
  NOME_DO_ESTADO,
  passoDaParte,
  progressoDaMeta,
  quandoDaMeta,
  ritmoDaMeta,
  type CfgMeta,
  type EstadoRitmo,
  type Fontes,
  type LeituraParte,
  type Parte,
} from '@/dados/regras/metas';
import { lerNumero } from '@/dados/regras/habitos/base';
import { PreviaPlus, useTravas } from '@/components/eu/Plus';
import { FioDoAlto } from '@/components/ui/Brilho';
import { degradeDe } from '@/tema/tokens';
import { useTema } from '@/tema/TemaProvider';
import Svg, { Circle, Defs, Line, LinearGradient, Path, Stop, Text as SvgText } from 'react-native-svg';
import { cn } from '@/lib/cn';
import { curto, hojeStr } from '@/lib/datas';

type Secao = 'partes' | 'ritmo';

export default function PaginaMeta() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { metas, fontes } = useMetas();
  const [sec, setSec] = useState<Secao>('partes');
  const [editar, setEditar] = useState(false);
  const m = metas.find(x => x.id === id);
  const voltar: [string, '/metas'] = ['Metas', '/metas'];
  if (!m)
    return (
      <Tela titulo="Meta" voltar={voltar} aba="metas">
        <Grupo>
          <Vazio icone={Flag} titulo="Não existe mais" texto="Esta meta foi excluída." />
        </Grupo>
      </Tela>
    );
  return (
    <Tela
      titulo={m.title}
      voltar={voltar}
      aba="metas"
      direita={
        <Pressable accessibilityRole="button" onPress={() => setEditar(true)} className="min-h-toque justify-center px-2">
          <Texto estilo="botao" tom="destaque">
            Editar
          </Texto>
        </Pressable>
      }>
      <CapaDaMeta m={m} f={fontes} />
      <View className="mb-5">
        <Segmentado
          rotulo="Seções da meta"
          opcoes={[
            ['partes', 'Partes'],
            ['ritmo', 'Ritmo'],
          ]}
          valor={sec}
          aoMudar={setSec}
        />
      </View>
      {sec === 'partes' ? <Partes m={m} f={fontes} /> : <Ritmo m={m} f={fontes} />}
      <JanelaEditar m={m} aberta={editar} aoFechar={() => setEditar(false)} />
    </Tela>
  );
}

/* a capa (curadoria 31/10): o %, a barra com o traço de onde deveria estar hoje (a linha do ritmo do Strides), o estado em
   palavras e o porquê. "Como chegamos a 35%" abre a conta, parte por parte (no Griply a conta não aparece, e é a queixa mais comum) */
function CapaDaMeta({ m, f }: { m: Habito; f: Fontes }) {
  const E = estadoDaMeta(m, f, hojeStr());
  const q = quandoDaMeta(m.due, hojeStr());
  const porque = (m.cfg as CfgMeta | null)?.porque;
  const [conta, setConta] = useState(false);
  const pct = Math.round(E.pct * 100);
  const frase =
    E.estado === 'sem data'
      ? 'Dê uma data para ver o ritmo.'
      : E.estado === 'feita'
        ? 'Meta concluída!'
        : `${NOME_DO_ESTADO[E.estado]} · o ideal hoje é ${Math.round((E.ideal ?? 0) * 100)}%`;
  return (
    <Capa className="mb-5">
      <Texto estilo="rotulo" className="text-capa-texto opacity-75">
        {q ? `${q.ate} · ${q.falta}` : 'Sem data'}
      </Texto>
      <Texto estilo="tituloGrande" className="mt-2 text-capa-texto" numberOfLines={1}>
        {`${pct}%`}
      </Texto>
      <View className="mt-3">
        <Barra pct={E.pct} rotulo={`${m.title}: ${pct}%`} cor={E.pct >= 1 ? 'success' : 'grafico-1'} sobreCapa marca={E.ideal} />
      </View>
      <Texto estilo="detalhe" className="mt-3 font-semi text-capa-texto">
        {frase}
      </Texto>
      {porque ? (
        <Texto estilo="detalhe" className="mt-1 text-capa-texto opacity-80" numberOfLines={2}>
          {`Por quê: ${porque}`}
        </Texto>
      ) : null}
      <Pressable accessibilityRole="button" onPress={() => setConta(true)} className="mt-1 min-h-toque justify-center self-start">
        <Texto estilo="detalhe" className="text-capa-texto underline">
          {`Como chegamos a ${pct}%`}
        </Texto>
      </Pressable>
      <JanelaConta m={m} f={f} aberta={conta} aoFechar={() => setConta(false)} />
    </Capa>
  );
}

/* a conta do %: cada parte com o % dela e o quanto vale; o geral é a média com esses pesos */
function JanelaConta({ m, f, aberta, aoFechar }: { m: Habito; f: Fontes; aberta: boolean; aoFechar: () => void }) {
  const P = progressoDaMeta(m, f);
  const soma = P.partes.reduce((s, x) => s + (x.p.peso ?? 1), 0) || 1;
  return (
    <Janela aberta={aberta} titulo="Como chegamos ao %" aoFechar={aoFechar}>
      <Grupo
        rotulo="Cada parte"
        nota="Cada parte conta o quanto já andou, mesmo sem terminar (30 de 60 dias é 50%), e soma a parte dela no %. Todas valem igual; a mais importante pode valer 2×, em Editar › a parte.">
        {P.partes.map(x => (
          <Linha
            key={x.p.k + x.p.id}
            titulo={x.titulo}
            detalhe={[`${x.texto} (${Math.round(x.pct * 100)}%)`, nomeDoPeso(x.p.peso)].filter(Boolean).join(' · ')}
            valor={`+${Math.round(((x.pct * (x.p.peso ?? 1)) / soma) * 100)}%`}
          />
        ))}
        <Linha titulo="A meta" valor={`${Math.round(P.pct * 100)}%`} />
      </Grupo>
    </Janela>
  );
}

const ICONE_DO_TIPO: Record<string, LucideIcon> = { gym: Dumbbell, run: Footprints, study: GraduationCap, number: Scale, diet: Salad };
const iconeDa = (x: LeituraParte, f: Fontes): LucideIcon =>
  x.p.k === 'dinheiro'
    ? x.p.id === 'mercado'
      ? ShoppingCart
      : Wallet
    : x.p.k === 'objetivo'
    ? PiggyBank
    : x.p.k === 'projeto'
      ? ClipboardList
      : x.p.k === 'tarefa'
        ? CircleCheck
        : x.p.k === 'marco'
          ? Flag
          : (h => (h?.kind === 'number' && h.unit === 'min' ? Smartphone : (ICONE_DO_TIPO[h?.kind ?? ''] ?? Repeat)))(f.habitos.find(h => h.id === x.p.id));

function Partes({ m, f }: { m: Habito; f: Fontes }) {
  const router = useRouter();
  const aviso = useAviso();
  const meus = useMeus();
  const { marcarMarco, adicionarParte } = useGravarMeta();
  /* a parte nova: primeiro o tipo ('tipo'), depois a página dela */
  const [nova, setNova] = useState<Editavel | 'tipo' | null>(null);
  const E = estadoDaMeta(m, f, hojeStr());
  /* o que falta vem antes; o que já foi feito, no fim (Strides: Due antes de Done) */
  const lista = [...E.partes.filter(x => x.pct < 1), ...E.partes.filter(x => x.pct >= 1)];
  /* o marco se marca aqui mesmo (não mora em outra aba); o resto abre onde ele mora */
  const tocar = (x: LeituraParte) => {
    if (x.p.k === 'marco') {
      const volta = marcarMarco(m, x.p.id);
      return aviso(x.p.feito ? `Desmarcado: ${x.titulo}` : `Feito: ${x.titulo}`, { desfazer: volta });
    }
    if (x.rota) router.push(x.rota as never);
  };
  return (
    <>
      <DicaUmaVez chave="dicametas" texto="O que você registra em Eu, Dinheiro e Tarefas soma aqui sozinho. O marco você marca tocando nele, nesta lista." />
      <Grupo rotulo="O que leva até lá">
        {lista.map(x => {
          const pct = Math.round(x.pct * 100);
          const passo = passoDaParte(x, m.due);
          const peso = nomeDoPeso(x.p.peso);
          return (
            <Pressable
              key={x.p.k + x.p.id}
              accessibilityRole="button"
              accessibilityLabel={
                x.p.k === 'marco' ? `${x.titulo}: ${x.texto}. Toque para ${x.p.feito ? 'desmarcar' : 'marcar como feito'}` : `${x.titulo}, ${x.texto}, ${pct}%`
              }
              onPress={() => tocar(x)}
              className="min-h-toque flex-row items-center gap-3 px-4 py-3">
              <CaixaDoIcone>
                {x.p.k === 'marco' ? (
                  <View className={cn('h-6 w-6 items-center justify-center rounded-full border-2', x.p.feito ? 'border-success bg-success' : 'border-primary')}>
                    {x.p.feito ? <Icone icone={Check} tamanho={14} cor="background" /> : null}
                  </View>
                ) : (
                  <Icone icone={iconeDa(x, f)} tamanho={20} cor="destaque" />
                )}
              </CaixaDoIcone>
              <View className="flex-1 gap-1">
                <View className="flex-row items-baseline justify-between gap-2">
                  <Texto className="flex-1" numberOfLines={1}>
                    {x.titulo}
                  </Texto>
                  <Texto estilo="detalhe" className={cn('font-semi', x.pct >= 1 ? 'text-success' : 'text-foreground')}>
                    {x.pct >= 1 ? 'feito' : `${pct}%`}
                  </Texto>
                </View>
                <Texto estilo="detalhe" tom="suave" numberOfLines={1}>
                  {[x.texto, passo ?? x.onde, peso].filter(Boolean).join(' · ')}
                </Texto>
                <Barra
                  pct={x.pct}
                  rotulo={`${x.titulo}: ${pct}%`}
                  cor={x.pct >= 1 ? 'success' : 'grafico-1'}
                  marca={x.p.k === 'marco' || x.p.k === 'tarefa' ? null : E.ideal}
                />
              </View>
            </Pressable>
          );
        })}
      </Grupo>
      <Grupo nota="Ligue um objetivo de Dinheiro, um projeto ou um hábito que você já tem, crie um novo ou um marco só da meta, como “Passaporte”.">
        <Linha titulo="Adicionar parte" icone={Plus} aoTocar={() => setNova('tipo')} />
      </Grupo>
      <Janela
        aberta={!!nova}
        titulo={nova === 'tipo' || !nova ? 'Nova parte' : nova.t || 'Nova parte'}
        aoFechar={() => setNova(null)}
        aoVoltar={nova && nova !== 'tipo' ? () => setNova('tipo') : undefined}>
        {nova === 'tipo' ? (
          <TiposDeParte aoEscolher={(liga, como) => setNova(parteVazia(liga, como))} />
        ) : nova ? (
          <EditarParte
            p={nova}
            meus={meus}
            due={m.due}
            pronto="Adicionar parte"
            aoMudar={x => setNova(v => (v && v !== 'tipo' ? { ...v, ...x } : v))}
            aoPronto={fim => {
              const n = paraNova(fim, meus);
              const e = conferirMeta(m.title, [n]);
              if (e) return aviso(e.frase);
              const r = adicionarParte(m, n);
              setNova(null);
              if (r) aviso(`Parte adicionada: ${n.t.trim()}${r.onde ? ` · está também em ${r.onde}` : ''}`, { desfazer: r.desfazer });
            }}
          />
        ) : null}
      </Janela>
    </>
  );
}

/* Editar (Gus, 30/10): o nome, a data, quem vê e o porquê; as partes (mudar o nome, o alvo, como conta, ou tirar, com Desfazer:
   o item ligado continua na aba dele); e excluir a meta, que também não apaga as partes */
function JanelaEditar({ m, aberta, aoFechar }: { m: Habito; aberta: boolean; aoFechar: () => void }) {
  const aviso = useAviso();
  const router = useRouter();
  const { dados } = useDados();
  const meus = useMeus();
  const { mudarMeta, trocarPartes, excluirMeta } = useGravarMeta();
  const ab = useAberta();
  const junto = dados.membros.length > 1;
  const inicio = () => ({ nome: m.title, prazo: m.due ? 'manter' : '0', soEu: !!m.private, porque: (m.cfg as CfgMeta | null)?.porque ?? '' });
  const [f, setF] = useState(inicio);
  const [parte, setParte] = useState<number | null>(null);
  const [ed, setEd] = useState<Editavel | null>(null);
  const [erro, setErro] = useState<string | undefined>();
  const [antes, setAntes] = useState(aberta);
  if (aberta !== antes) {
    setAntes(aberta);
    if (aberta) (setF(inicio()), setParte(null), setErro(undefined));
  }
  const partes = partesDe(m);
  const { fontes } = useMetas();
  /* o nome que aparece na página (o do item ligado quando a parte não tem um) */
  const nomeDa = (p: Parte) => p.t || lerParte(m, p, fontes)?.titulo || 'Parte';
  const prazos: [string, string][] = m.due ? [['manter', `Até ${curto(m.due)}/${m.due.slice(0, 4)}`], ...PRAZOS] : PRAZOS;
  const salvar = () => {
    if (!f.nome.trim()) return setErro('Dê um nome à meta, como “Morar fora”.');
    const due = f.prazo === 'manter' ? m.due : prazoDe(f.prazo, hojeStr());
    const volta = mudarMeta(m, { titulo: f.nome, due, porque: f.porque, priv: f.soEu });
    aoFechar();
    aviso('Meta salva', { desfazer: volta });
  };
  /* a liga da parte que já existe: o tipo do hábito (a tela é o peso e medidas em minutos), o do objetivo, ou o da parte */
  const ligaDa = (p: Parte) => {
    if (p.k === 'habito') {
      const h = dados.habitos.find(x => x.id === p.id);
      return h?.kind === 'number' && p.como === 'maximo' ? 'tela' : h?.kind === 'count' ? 'contador' : (h?.kind ?? 'habit');
    }
    if (p.k === 'objetivo') return dados.objetivos.find(x => x.id === p.id)?.kind === 'debt' ? 'debt' : 'save';
    if (p.k === 'projeto') return 'steps';
    if (p.k === 'dinheiro') return p.id;
    return p.k;
  };
  const abrirParte = (i: number) => {
    const p = partes[i];
    setParte(i);
    setEd({
      ...parteVazia(ligaDa(p), p.como),
      t: p.t ?? '',
      alvo: p.alvo ? String(p.alvo).replace('.', ',') : '',
      un: p.un ?? '',
      usa: p.id,
      peso: p.peso,
    });
  };
  if (parte != null && ed && partes[parte]) {
    const p = partes[parte];
    return (
      <Janela aberta={aberta} titulo="Parte da meta" aoFechar={aoFechar} aoVoltar={() => setParte(null)}>
        <EditarParte
          p={ed}
          meus={meus}
          due={m.due}
          existente={{
            nome: lerParte(m, p, fontes)?.titulo ?? 'a parte',
            abrir: (r => (r ? () => (aoFechar(), router.push(r as never)) : null))(lerParte(m, p, fontes)?.rota ?? null),
          }}
          pronto="Salvar parte"
          aoMudar={x => setEd(v => (v ? { ...v, ...x } : v))}
          aoPronto={fim => {
            const a = lerNumero(fim.alvo);
            const { peso: _velho, ...semPeso } = p;
            const nova: Parte = {
              ...semPeso,
              ...(fim.peso && fim.peso !== 1 ? { peso: fim.peso } : {}),
              t: fim.t.trim().slice(0, 60),
              ...(p.k === 'habito' || p.k === 'dinheiro' ? { como: fim.como, alvo: a != null && a > 0 ? a : undefined, un: fim.un?.trim() || undefined } : {}),
            };
            const volta = trocarPartes(
              m,
              partes.map((x, i) => (i === parte ? nova : x)),
            );
            setParte(null);
            aviso('Parte salva · o % já mudou', { desfazer: volta });
          }}
          aoTirar={() => {
            const volta = trocarPartes(
              m,
              partes.filter((_, i) => i !== parte),
            );
            setParte(null);
            aviso(`Parte tirada: ${nomeDa(p)}${p.k === 'marco' ? '' : ' · continua na aba dela'}`, { desfazer: volta });
          }}
        />
      </Janela>
    );
  }
  return (
    <Janela aberta={aberta} titulo="Editar meta" aoFechar={aoFechar} aoSalvar={salvar}>
      <Campo rotulo="Nome da meta" value={f.nome} onChangeText={nome => (setF(x => ({ ...x, nome })), setErro(undefined))} maxLength={60} erro={erro} />
      <Grupo>
        <Escolha
          titulo="Até quando"
          opcoes={prazos}
          valor={f.prazo}
          aoEscolher={prazo => (setF(x => ({ ...x, prazo })), ab.fechar())}
          aberta={ab.aberta === 'prazo'}
          aoAbrir={() => ab.abrir('prazo')}
        />
        {junto ? <QuemVe soEu={f.soEu} aoMudar={soEu => setF(x => ({ ...x, soEu }))} aberta={ab.aberta === 've'} aoAbrir={() => ab.abrir('ve')} /> : null}
      </Grupo>
      {partes.length ? (
        <Grupo rotulo="Partes" nota="Tirar uma parte não apaga o que ela usa: o hábito, o projeto e o objetivo continuam nas abas deles.">
          {partes.map((p, i) => (
            <Linha key={p.k + p.id} titulo={nomeDa(p)} aoTocar={() => abrirParte(i)} />
          ))}
        </Grupo>
      ) : null}
      <Campo
        rotulo="Por quê (opcional)"
        value={f.porque}
        onChangeText={porque => setF(x => ({ ...x, porque }))}
        placeholder="Ex.: viver uma experiência nova"
        maxLength={140}
      />
      <Pressable
        accessibilityRole="button"
        onPress={() => {
          const volta = excluirMeta(m);
          aoFechar();
          router.replace('/metas');
          aviso(`Meta excluída: ${m.title} · as partes continuam nas abas delas`, { desfazer: volta });
        }}
        className="mt-4 min-h-toque items-center justify-center">
        <Texto estilo="botao" tom="atrasado">
          Excluir meta
        </Texto>
      </Pressable>
    </Janela>
  );
}

const MES = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];
const mesAno = (d: string) => `${MES[Number(d.slice(5, 7)) - 1]}/${d.slice(0, 4)}`;
const TOM_DO_ESTADO: Record<EstadoRitmo, 'feito' | 'normal' | 'atencao'> = {
  feita: 'feito',
  adiantada: 'feito',
  'no ritmo': 'normal',
  'perdendo ritmo': 'atencao',
};

function Ritmo({ m, f }: { m: Habito; f: Fontes }) {
  const R = ritmoDaMeta(m, f, hojeStr());
  const agora = R.pontos[R.pontos.length - 1].v;
  const pct = (v: number) => `${Math.round(v * 100)}%`;
  const atras = R.ideal != null && agora < R.ideal - 0.05;
  /* no Grátis, a comparação com o ideal fica com o gráfico, dentro da prévia do Plus (Gus, 30/10) */
  const { graficos } = useTravas();
  return (
    <>
      <View className="mb-6 overflow-hidden rounded-lg border border-border bg-card">
        <FioDoAlto quente={atras} />
        <View className="p-4">
          <Texto estilo="titulo" tom={atras ? 'atencao' : 'normal'}>
            {atras ? 'Perdendo ritmo' : 'No ritmo'}
          </Texto>
          <Texto estilo="detalhe" tom="suave" className="mt-1">
            {R.ideal != null && !graficos
              ? `Você está em ${pct(agora)}; para chegar na data, o ideal hoje seria ${pct(R.ideal)}.`
              : `Você está em ${pct(agora)}.`}
          </Texto>
          <View className="mt-4">
            <PreviaPlus titulo="O ritmo da meta" motivo="O gráfico semana a semana e a previsão de chegada são do Homya Plus.">
              <GraficoRitmo pontos={R.pontos} />
              <Texto estilo="detalhe" tom="suave" className="mt-2">
                {R.chegada
                  ? `No ritmo das últimas semanas (+${pct(R.porSemana)} por semana), você chega em ${mesAno(R.chegada)}.`
                  : 'Sem avanço nas últimas semanas: ainda não dá para prever a chegada.'}
              </Texto>
            </PreviaPlus>
          </View>
        </View>
      </View>
      <Grupo rotulo="Cada parte" nota="Perdendo ritmo: parada há 14 dias ou bem abaixo do ideal para a data.">
        {R.partes.map(x => (
          <View key={x.p.k + x.p.id} className="min-h-toque flex-row items-center gap-3 px-4 py-3">
            <CaixaDoIcone>
              <Icone icone={iconeDa(x, f)} tamanho={20} cor="destaque" />
            </CaixaDoIcone>
            <View className="flex-1">
              <Texto numberOfLines={1}>{x.titulo}</Texto>
              <Texto estilo="detalhe" tom="suave" numberOfLines={1}>
                {x.estado === 'feita' ? x.texto : x.parada ? 'nada novo há 14 dias' : `+${pct(x.ganho)} em 2 semanas`}
              </Texto>
            </View>
            <Texto estilo="detalhe" tom={TOM_DO_ESTADO[x.estado]} className="font-semi">
              {x.estado}
            </Texto>
          </View>
        ))}
      </Grupo>
    </>
  );
}

/* a linha do % semana a semana (no degradê da marca) e a ideal tracejada, de 0 a 100% */
function GraficoRitmo({ pontos }: { pontos: { dia: string; v: number; ideal: number | null }[] }) {
  const { cores } = useTema();
  const [a, b] = degradeDe(cores);
  const W = 320,
    H = 150,
    L = 4,
    Rr = 40,
    T = 10,
    B = 22,
    pw = W - L - Rr,
    ph = H - T - B;
  const n = pontos.length;
  const X = (i: number) => L + (n > 1 ? (pw * i) / (n - 1) : pw / 2);
  const Y = (v: number) => T + ph * (1 - v);
  const linha = pontos.map((p, i) => `${i ? 'L' : 'M'}${X(i).toFixed(1)},${Y(p.v).toFixed(1)}`).join(' ');
  const id = pontos.filter(p => p.ideal != null);
  const fim = pontos[n - 1];
  const rotulo = `O seu % semana a semana: de ${Math.round(pontos[0].v * 100)}% a ${Math.round(fim.v * 100)}%`;
  return (
    <View accessible accessibilityRole="image" accessibilityLabel={rotulo}>
      <Svg width="100%" height={H} viewBox={`0 0 ${W} ${H}`}>
        <Defs>
          <LinearGradient id="ritmo-l" x1="0" y1="0" x2="1" y2="0">
            <Stop offset="0" stopColor={a} />
            <Stop offset="1" stopColor={b} />
          </LinearGradient>
        </Defs>
        {[0, 0.5, 1].map(v => (
          <Line key={v} x1={L} x2={L + pw} y1={Y(v)} y2={Y(v)} stroke={cores.border} strokeWidth={1} />
        ))}
        {[0.5, 1].map(v => (
          <SvgText key={v} x={L + pw + 6} y={Y(v) + 4} fill={cores['muted-foreground']} fontSize={11}>
            {`${v * 100}%`}
          </SvgText>
        ))}
        {id.length > 1 ? (
          <Path
            d={id.map((p, i) => `${i ? 'L' : 'M'}${X(pontos.indexOf(p)).toFixed(1)},${Y(p.ideal!).toFixed(1)}`).join(' ')}
            fill="none"
            stroke={cores['muted-foreground']}
            strokeWidth={1.5}
            strokeDasharray="4 4"
          />
        ) : null}
        <Path d={linha} fill="none" stroke="url(#ritmo-l)" strokeWidth={3} strokeLinejoin="round" strokeLinecap="round" />
        <Circle cx={X(n - 1)} cy={Y(fim.v)} r={5} fill={b} />
        <SvgText x={L} y={H - 4} fill={cores['muted-foreground']} fontSize={11}>
          {pontos[0].dia.slice(8, 10) + '/' + pontos[0].dia.slice(5, 7)}
        </SvgText>
        <SvgText x={L + pw} y={H - 4} fill={cores['muted-foreground']} fontSize={11} textAnchor="end">
          hoje
        </SvgText>
      </Svg>
      <View className="mt-1 flex-row gap-4">
        <Texto estilo="detalhe" tom="suave">
          — você
        </Texto>
        <Texto estilo="detalhe" tom="suave">
          - - ideal até a data
        </Texto>
      </View>
    </View>
  );
}
