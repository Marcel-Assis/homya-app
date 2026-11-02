/* A página da meta (Gus, 30/10): a capa com o % geral, a data e o porquê; Partes (uma linha por parte, com a barra e o %, que abre
   o que ela já é no app: o objetivo, o projeto, o hábito),    Ritmo (o % semana a semana contra a linha ideal e, por parte, se está no ritmo ou perdendo ritmo; o gráfico é do Plus). */
import { useEffect, useRef, useState } from 'react';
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
  Receipt,
  Repeat,
  Salad,
  Scale,
  ShoppingCart,
  Smartphone,
  UserRound,
  Users,
  Wallet,
  type LucideIcon,
} from 'lucide-react-native';
import { LinhaNota } from '@/components/casa/Notas';
import { useNotas } from '@/dados/notas';

import { Barra, Botao, CaixaDoIcone, Campo, Capa, Escolha, Grupo, Icone, JanelaExcluir, Linha, QuemVe, Segmentado, Texto, useAberta, useAviso, Vazio, Divisoria } from '@/components/ui';
import { novoId } from '@/dados/fila';
import { Janela } from '@/components/ui/Janela';
import { DicaUmaVez } from '@/components/ui/Dica';
import { ListaOrdenar } from '@/components/ui/Ordenar';
import { Tela } from '@/components/ui/Tela';
import { EditarParte, nomeDoPeso, parteVazia, paraNova, TiposDeParte, type Editavel } from '@/components/metas/Modelos';
import { ChegadaDaTrilha } from '@/components/metas/Previa';
import { useDados } from '@/dados/dados';
import { useGravarMeta, useMetas, useMeus } from '@/dados/metas';
import type { Habito } from '@/dados/regras/habitos/base';
import {
  conferirMeta,
  contaDaMeta,
  itensDaMeta,
  lerParte,
  partesDe,
  passosDe,
  trilhaDaMeta,
  PRAZOS,
  prazoDe,
  DATA_FINAL,
  lerDataFinal,
  notasDaMeta,
  pastaDaMeta,
  estadoDaMeta,
  
  passoDaParte,
  
  quandoDaMeta,
  ritmoDaMeta,
  type CfgMeta,
  type EstadoRitmo,
  fraseDoRitmo,
  deQuemE,
  type Fontes,
  type LeituraParte,
  type LeituraPasso,
  type Parte,
} from '@/dados/regras/metas';
import { lerNumero, tarefasDoHabito } from '@/dados/regras/habitos/base';
import { useCtxHabitos } from '@/dados/habitos';
import { PreviaPlus, useTravas } from '@/components/eu/Plus';
import { FioDoAlto } from '@/components/ui/Brilho';
import { degradeDe } from '@/tema/tokens';
import { useTema } from '@/tema/TemaProvider';
import Svg, { Circle, Defs, Line, LinearGradient, Path, Stop, Text as SvgText } from 'react-native-svg';
import { cn } from '@/lib/cn';
import { curto, hojeStr } from '@/lib/datas';
import { porItem } from '@/lib/porItem';

type Secao = 'trilha' | 'ritmo' | 'notas';

function PaginaMeta() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { metas, fontes } = useMetas();
  const [sec, setSec] = useState<Secao>('trilha');
  const [editar, setEditar] = useState(false);
  const [tirar, setTirar] = useState(false);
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
            ['trilha', 'Trilha'],
            ['ritmo', 'Ritmo'],
            ['notas', 'Anotações'],
          ]}
          valor={sec}
          aoMudar={setSec}
        />
      </View>
      {sec === 'trilha' ? <Trilha m={m} f={fontes} /> : sec === 'ritmo' ? <Ritmo m={m} f={fontes} /> : <NotasDaMeta m={m} />}
      <JanelaEditar m={m} aberta={editar} aoFechar={() => setEditar(false)} aoExcluir={() => (setEditar(false), setTirar(true))} />
      <ExcluirMeta m={m} aberta={tirar} aoFechar={() => setTirar(false)} />
    </Tela>
  );
}

/* a capa (curadoria 31/10): o %, a barra com o traço de onde deveria estar hoje (a linha do ritmo do Strides), o estado em
   palavras e o porquê. "Como chegamos a 35%" abre a conta, parte por parte (no Griply a conta não aparece, e é a queixa mais comum) */
function CapaDaMeta({ m, f }: { m: Habito; f: Fontes }) {
  const { dados } = useDados();
  const de = deQuemE(m, dados.membros.length > 1);
  const E = estadoDaMeta(m, f, hojeStr());
  const q = quandoDaMeta(m.due, hojeStr());
  const porque = (m.cfg as CfgMeta | null)?.porque;
  const [conta, setConta] = useState(false);
  const pct = Math.round(E.pct * 100);
  const frase = fraseDoRitmo(E);
  return (
    <Capa className="mb-5">
      <Texto estilo="rotulo" className="text-capa-texto opacity-75">
        {q ? `${q.ate} · ${q.falta}` : 'Sem data'}
      </Texto>
      {/* o % e, à direita, de quem é a meta (Gus, 01/11: "não mostra qual é qual") */}
      <View className="mt-2 flex-row items-center justify-between gap-3">
        <Texto estilo="tituloGrande" className="text-capa-texto">
          {`${pct}%`}
        </Texto>
        {de ? (
          <View className="flex-row items-center gap-1.5">
            <Icone icone={m.private ? UserRound : Users} tamanho={18} cor="capa-texto" />
            <Texto estilo="detalhe" className="text-capa-texto">
              {de}
            </Texto>
          </View>
        ) : null}
      </View>
      <View className="mt-3">
        <Barra pct={E.pct} rotulo={`${m.title}: ${pct}%`} cor={E.pct >= 1 ? 'success' : 'grafico-1'} sobreCapa marca={E.ideal} />
      </View>
      <Texto estilo="detalhe" className="mt-3 font-semi text-capa-texto">
        {frase}
      </Texto>
      {porque ? (
        <Texto estilo="detalhe" className="mt-1 text-capa-texto opacity-80">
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
  const C = contaDaMeta(m, f);
  const comPassos = passosDe(m).length > 0;
  /* a parte pequena aparece com uma casa ("+0,4%") para a soma não parecer errada */
  const mais = (v: number) => `+${(v < 0.01 && v > 0 ? (Math.round(v * 1000) / 10).toFixed(1) : String(Math.round(v * 100))).replace('.', ',')}%`;
  return (
    <Janela aberta={aberta} titulo="Como chegamos ao %" aoFechar={aoFechar}>
      <Grupo
        rotulo="Cada parte"
        nota={
          comPassos
            ? 'Cada passo vale igual. Dentro do passo, cada item conta o quanto já andou, mesmo sem terminar (30 de 60 dias é 50%). O mais importante pode valer 2×, em Editar › a parte.'
            : 'Cada parte conta o quanto já andou, mesmo sem terminar (30 de 60 dias é 50%), e soma a parte dela no %. Todas valem igual; a mais importante pode valer 2×, em Editar › a parte.'
        }>
        {C.linhas.map(x => (
          <Linha
            key={x.chave}
            titulo={x.titulo}
            detalhe={[`${x.texto} (${Math.round(x.pct * 100)}%)`, nomeDoPeso(x.peso)].filter(Boolean).join(' · ')}
            valor={mais(x.contrib)}
          />
        ))}
        <Linha titulo="A meta" valor={`${Math.round(C.pct * 100)}%`} />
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
    : x.p.k === 'conta'
    ? Receipt
    : x.p.k === 'objetivo'
    ? PiggyBank
    : x.p.k === 'projeto'
      ? ClipboardList
      : x.p.k === 'tarefa'
        ? CircleCheck
        : x.p.k === 'marco'
          ? Flag
          : (h => (h?.kind === 'number' && h.unit === 'min' ? Smartphone : (ICONE_DO_TIPO[h?.kind ?? ''] ?? Repeat)))(f.habitos.find(h => h.id === x.p.id));

/* a linha de uma parte (um item do passo): o ícone (o marco é um círculo de marcar), o nome, o %, o detalhe com o passo até a
   data e a barra com o traço do ritmo */
/* compacta: dentro do passo de agora, na trilha (sem a caixa do ícone, alinhada ao nome do passo) */
function LinhaParte({ x, m, f, ideal, aoTocar, compacta }: { x: LeituraParte; m: Habito; f: Fontes; ideal: number | null; aoTocar: () => void; compacta?: boolean }) {
  const pct = Math.round(x.pct * 100);
  const passo = passoDaParte(x, m.due);
  const peso = nomeDoPeso(x.p.peso);
  /* tarefa, conta e marco são feito ou não: sem "0%" na linha (curadoria 01/11); o detalhe já diz "a fazer" */
  const sim = x.p.k === 'marco' || x.p.k === 'tarefa' || x.p.k === 'conta';
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={x.p.k === 'marco' ? `${x.titulo}: ${x.texto}. Toque para ${x.p.feito ? 'desmarcar' : 'marcar como feito'}` : sim ? `${x.titulo}, ${x.texto}` : `${x.titulo}, ${x.texto}, ${pct}%`}
      onPress={aoTocar}
      className={cn('min-h-toque flex-row items-center gap-3', compacta ? 'py-2' : 'px-4 py-3')}>
      {(ic => (compacta ? ic : <CaixaDoIcone>{ic}</CaixaDoIcone>))(
        x.p.k === 'marco' ? (
          <View className={cn('h-6 w-6 items-center justify-center rounded-full border-2', x.p.feito ? 'border-success bg-success' : 'border-primary')}>
            {x.p.feito ? <Icone icone={Check} tamanho={14} cor="background" /> : null}
          </View>
        ) : (
          <Icone icone={iconeDa(x, f)} tamanho={20} cor="destaque" />
        ),
      )}
      <View className="flex-1 gap-1">
        <View className="flex-row items-baseline justify-between gap-2">
          <Texto className="flex-1">
            {x.titulo}
          </Texto>
          {x.pct >= 1 || !sim ? (
            <Texto estilo="detalhe" className={cn('font-semi', x.pct >= 1 ? 'text-success' : 'text-foreground')}>
              {x.pct >= 1 ? 'feito' : `${pct}%`}
            </Texto>
          ) : null}
        </View>
        <Texto estilo="detalhe" tom="suave">
          {[x.texto, passo ?? x.onde, peso].filter(Boolean).join(' · ')}
        </Texto>
        {sim ? null : (
          <Barra pct={x.pct} rotulo={`${x.titulo}: ${pct}%`} cor={x.pct >= 1 ? 'success' : 'grafico-1'} marca={ideal} />
        )}
      </View>
    </Pressable>
  );
}

/* quem faz o passo, pelo primeiro nome (meta da casa) */
function useQuem() {
  const { dados, eu } = useDados();
  return (id?: string | null) => {
    if (!id) return null;
    if (id === eu) return 'Você';
    const n = dados.membros.find(x => x.user_id === id)?.display_name;
    return n ? n.split(' ')[0] : null;
  };
}

/* o detalhe do passo na trilha: onde a pessoa está, o que foi feito antes da hora e quanto falta nos outros */
function detalheDoPasso(x: LeituraPasso) {
  const feitos = x.itens.filter(y => y.pct >= 1).length;
  const faltam = x.itens.length - feitos;
  const itens =
    x.itens.length > 1 ? (x.estado === 'agora' ? (faltam === 1 ? 'falta 1 item' : `faltam ${faltam} itens`) : `${feitos} de ${x.itens.length} itens`) : x.itens.length ? x.itens[0].texto : x.estado === 'agora' ? 'toque para marcar' : '';
  if (x.estado === 'agora') return `Você está aqui${itens ? ` · ${itens}` : ''}`;
  if (x.estado === 'adiantado') return 'Feito antes da hora';
  if (x.estado === 'feito') return x.itens.length > 1 ? `${x.itens.length} itens feitos` : 'feito';
  return [itens, x.pct > 0 ? `${Math.round(x.pct * 100)}%` : null].filter(Boolean).join(' · ');
}

/* a Trilha (Gus, 31/10: "gostei muito e queria que fosse o padrão"): a meta é um passo a passo que sobe até a chegada (de baixo para cima, Gus 01/11), e cada passo
   junta o que leva até ele (tarefas, contas, hábitos, objetivos, marcos). O passo de agora abre os itens ali mesmo; tocar num
   passo abre a página dele. Passo feito antes de um que vem antes fica com o ✓ e "Feito antes da hora", e o caminho só pinta de
   verde até o primeiro que falta, para não parecer que a pessoa pulou um passo */
function Trilha({ m, f }: { m: Habito; f: Fontes }) {
  const router = useRouter();
  const aviso = useAviso();
  const { marcarMarco, marcarPasso, mudarTrilha } = useGravarMeta();
  const E = estadoDaMeta(m, f, hojeStr());
  const T = trilhaDaMeta(m, f);
  const q = quandoDaMeta(m.due, hojeStr());
  const [aberto, setAberto] = useState<string | null>(null);
  const [novo, setNovo] = useState<string | null>(null);
  const feitos = T.filter(x => x.pct >= 1).length;
  const quem = useQuem();
  const comQuem = (x: LeituraPasso) => [!m.private ? quem(x.passo?.quem) : null, detalheDoPasso(x)].filter(Boolean).join(' · ');
  const tocarParte = (x: LeituraParte) => {
    if (x.p.k === 'marco') {
      const volta = marcarMarco(m, x.p.id);
      return aviso(x.p.feito ? `Desmarcado: ${x.titulo}` : `Feito: ${x.titulo}`, { desfazer: volta });
    }
    if (x.rota) router.push(x.rota as never);
  };
  /* o passo sem itens se marca tocando no círculo */
  const tocarPasso = (x: LeituraPasso) => {
    if (x.passo && !x.itens.length) {
      const volta = marcarPasso(m, x.passo.id);
      return aviso(x.pct >= 1 ? `Desmarcado: ${x.titulo}` : `Feito: ${x.titulo}`, { desfazer: volta });
    }
    if (!x.passo && x.itens.length === 1) return tocarParte(x.itens[0]);
    setAberto(x.id);
  };
  /* o caminho fica verde até o primeiro passo que falta */
  const ate = T.findIndex(x => x.pct < 1);
  return (
    <>
      <DicaUmaVez chave="dicatrilha" texto="Cada passo junta o que leva até ele. O que você registra em Pessoal, Dinheiro e Tarefas soma sozinho; o marco você marca tocando nele." />
      <Grupo rotulo={`${feitos} de ${T.length} passos`}>
        <View className="px-4 pt-3">
          {/* de baixo para cima (Gus, 01/11): a chegada no alto e o primeiro passo embaixo; o fio sobe verde até o primeiro que falta */}
          <ChegadaDaTrilha titulo={m.title} detalhe={q ? `Chegada: ${q.ate.replace('até ', '')}` : 'Sem data'} verde={ate < 0} comFio={T.length > 0} />
          {T.map((x, i) => ({ x, i })).reverse().map(({ x, i }) => {
            const verde = ate < 0 || i - 1 < ate;
            const ok = x.pct >= 1;
            return (
              <View key={x.id} className="flex-row gap-3">
                <View className="w-11 items-center">
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel={`${x.titulo}: ${detalheDoPasso(x)}`}
                    onPress={() => tocarPasso(x)}
                    className="min-h-toque min-w-toque items-center justify-center">
                    <View
                      className={cn(
                        'h-8 w-8 items-center justify-center rounded-full border-2',
                        ok ? 'border-success bg-success' : x.estado === 'agora' ? 'border-primary bg-secondary' : 'border-border bg-card',
                      )}>
                      {ok ? (
                        <Icone icone={Check} tamanho={16} cor="background" />
                      ) : x.estado === 'agora' ? (
                        <View className="h-3 w-3 rounded-full bg-primary" />
                      ) : (
                        <Texto estilo="detalhe" tom="suave">
                          {String(i + 1)}
                        </Texto>
                      )}
                    </View>
                  </Pressable>
                  {i > 0 ? <View className={cn('w-0.5 flex-1', verde ? 'bg-success' : 'bg-border')} style={{ minHeight: 14 }} /> : null}
                </View>
                <View className="flex-1 pb-4">
                  <Pressable accessibilityRole="button" onPress={() => setAberto(x.id)} className="min-h-toque justify-center">
                    <View className="flex-row items-baseline justify-between gap-2">
                      <Texto tom={ok && x.estado === 'feito' ? 'suave' : 'normal'} className={cn('flex-1', x.estado === 'agora' && 'font-semi')}>
                        {x.titulo}
                      </Texto>
                      {!ok && x.pct > 0 && x.estado === 'agora' ? (
                        <Texto estilo="detalhe" className="font-semi">
                          {`${Math.round(x.pct * 100)}%`}
                        </Texto>
                      ) : null}
                    </View>
                    <Texto
                      estilo="detalhe"
                      tom={x.estado === 'agora' ? 'destaque' : x.estado === 'adiantado' ? 'feito' : 'suave'}>
                      {comQuem(x)}
                    </Texto>
                  </Pressable>
                  {/* o passo de agora mostra o que mora nele, para agir sem abrir nada */}
                  {x.estado === 'agora' && x.passo && x.itens.length ? (
                    <View className="mt-1">
                      {[...x.itens.filter(y => y.pct < 1), ...x.itens.filter(y => y.pct >= 1)].map((y, j) => (
                        <LinhaParte key={y.p.k + y.p.id + j} x={y} m={m} f={f} ideal={E.ideal} aoTocar={() => tocarParte(y)} compacta />
                      ))}
                    </View>
                  ) : null}
                </View>
              </View>
            );
          })}
        </View>
      </Grupo>
      <Grupo nota="Um passo junta o que leva até ele: tarefas, contas, hábitos, objetivos de Dinheiro e marcos. Dá para fazer um passo antes do outro; o ✓ fica e o “Você está aqui” continua no primeiro que falta.">
        <Linha titulo="Adicionar passo" icone={Plus} aoTocar={() => setNovo('')} />
      </Grupo>
      <Janela aberta={novo != null} titulo="Novo passo" aoFechar={() => setNovo(null)}>
        <Campo rotulo="Nome do passo" value={novo ?? ''} onChangeText={setNovo} placeholder="Ex.: Tirar os documentos" maxLength={60} />
        <Botao
          titulo="Adicionar passo"
          onPress={() => {
            const t = (novo ?? '').trim();
            if (!t) return aviso('Dê um nome ao passo, como “Tirar os documentos”.');
            const volta = mudarTrilha(m, [...passosDe(m), { id: novoId(), t: t.slice(0, 60), feito: null }]);
            setNovo(null);
            aviso(`Passo adicionado: ${t}`, { desfazer: volta });
          }}
        />
      </Janela>
      <PaginaPasso m={m} f={f} id={aberto} aoFechar={() => setAberto(null)} />
    </>
  );
}

/* a página do passo: o % dele, o que mora nele (com o mesmo toque da trilha), adicionar um item (o mesmo "Nova parte": tarefa,
   conta, hábito, objetivo, marco), marcar o passo sem itens e tirar o passo (os itens continuam na meta, cada um como um passo) */
function PaginaPasso({ m, f, id, aoFechar }: { m: Habito; f: Fontes; id: string | null; aoFechar: () => void }) {
  const router = useRouter();
  const aviso = useAviso();
  const meus = useMeus();
  const { marcarMarco, marcarPasso, adicionarParte, mudarTrilha, quemDoPasso } = useGravarMeta();
  const [nova, setNova] = useState<Editavel | 'tipo' | null>(null);
  const { dados, eu } = useDados();
  const { notas } = useNotas();
  const ab = useAberta();
  const quem = useQuem();
  const E = estadoDaMeta(m, f, hojeStr());
  /* a janela fica montada e fecha pelo "aberta", como a JanelaTarefa (Gus 01/11: no iPhone, o X da página do passo não
     fechava); o último passo continua desenhado enquanto ela desce */
  const achado = id ? trilhaDaMeta(m, f).find(y => y.id === id) : undefined;
  const ultimo = useRef(achado);
  if (achado) ultimo.current = achado;
  const x = achado ?? ultimo.current;
  const fechar = () => (setNova(null), aoFechar());
  if (!x) return <Janela aberta={false} titulo="" aoFechar={aoFechar} children={null} />;
  const tocarParte = (y: LeituraParte) => {
    if (y.p.k === 'marco') {
      const volta = marcarMarco(m, y.p.id);
      return aviso(y.p.feito ? `Desmarcado: ${y.titulo}` : `Feito: ${y.titulo}`, { desfazer: volta });
    }
    if (y.rota) (fechar(), router.push(y.rota as never));
  };
  if (nova)
    return (
      <Janela
        aberta={!!achado}
        titulo={nova === 'tipo' ? 'Novo item do passo' : nova.t || 'Novo item'}
        aoFechar={fechar}
        aoVoltar={() => setNova(nova === 'tipo' ? null : 'tipo')}>
        {nova === 'tipo' ? (
          <TiposDeParte aoEscolher={(liga, como) => setNova(parteVazia(liga, como))} />
        ) : (
          <EditarParte
            p={nova}
            meus={meus}
            due={m.due}
            pronto="Adicionar ao passo"
            aoMudar={v => setNova(a => (a && a !== 'tipo' ? { ...a, ...v } : a))}
            aoPronto={fim => {
              const n = paraNova(fim, meus);
              const e = conferirMeta(m.title, [n]);
              if (e) return aviso(e.frase);
              const r = adicionarParte(m, n, x.passo?.id);
              setNova(null);
              if (r) aviso(`Adicionado a ${x.titulo}: ${n.t.trim()}${r.onde ? ` · está também em ${r.onde}` : ''}`, { desfazer: r.desfazer });
            }}
          />
        )}
      </Janela>
    );
  const pct = Math.round(x.pct * 100);
  return (
    <Janela aberta={!!achado} titulo={x.titulo} aoFechar={fechar}>
      <View className="mb-5 px-1">
        <View className="mb-2 flex-row items-baseline justify-between">
          <Texto estilo="titulo">{x.pct >= 1 ? 'Passo feito' : `${pct}%`}</Texto>
          <Texto estilo="detalhe" tom={x.estado === 'adiantado' ? 'feito' : 'suave'}>
            {detalheDoPasso(x)}
          </Texto>
        </View>
        <Barra pct={x.pct} rotulo={`${x.titulo}: ${pct}%`} cor={x.pct >= 1 ? 'success' : 'grafico-1'} />
      </View>
      {x.itens.length ? (
        <Grupo rotulo="O que leva até este passo">
          {[...x.itens.filter(y => y.pct < 1), ...x.itens.filter(y => y.pct >= 1)].map(y => (
            <LinhaParte key={y.p.k + y.p.id} x={y} m={m} f={f} ideal={E.ideal} aoTocar={() => tocarParte(y)} />
          ))}
        </Grupo>
      ) : null}
      {x.passo && !m.private && dados.membros.length > 1 ? (
        <Grupo nota="A tarefa nova deste passo já vai para essa pessoa.">
          <Escolha
            titulo="Quem faz"
            icone={UserRound}
            opcoes={[['', 'Qualquer pessoa'], ...dados.membros.map(y => [y.user_id, y.user_id === eu ? 'Você' : y.display_name] as [string, string])]}
            valor={x.passo.quem ?? ''}
            aoEscolher={v => {
              const volta = quemDoPasso(m, x.passo!.id, v || null);
              ab.fechar();
              aviso(v ? `${quem(v)} faz: ${x.titulo}` : `Qualquer pessoa faz: ${x.titulo}`, { desfazer: volta });
            }}
            aberta={ab.aberta === 'quem'}
            aoAbrir={() => ab.abrir('quem')}
          />
        </Grupo>
      ) : null}
      {x.passo ? (
        <Grupo nota={x.itens.length ? 'O passo fica feito quando tudo o que mora nele termina.' : 'Sem itens, o passo fica feito quando você marca.'}>
          <Linha titulo="Adicionar ao passo" icone={Plus} aoTocar={() => setNova('tipo')} />
          {!x.itens.length ? (
            <Linha
              titulo={x.pct >= 1 ? 'Desmarcar o passo' : 'Marcar como feito'}
              icone={Check}
              aoTocar={() => {
                const volta = marcarPasso(m, x.passo!.id);
                aviso(x.pct >= 1 ? `Desmarcado: ${x.titulo}` : `Feito: ${x.titulo}`, { desfazer: volta });
              }}
            />
          ) : null}
        </Grupo>
      ) : null}
      {x.passo ? (
        <Grupo rotulo="Anotações">
          {(notasDaMeta(m, notas).porPasso[x.passo.id] ?? []).map(n => (
            <LinhaNota
              key={n.id}
              n={n}
              minha={n.created_by === eu}
              busca={false}
              varias={dados.membros.length > 1}
              aoTocar={() => (fechar(), router.push({ pathname: '/nota/[id]', params: { id: n.id, meta: m.id } }))}
            />
          ))}
          <Linha
            titulo="Nova anotação"
            icone={Plus}
            aoTocar={() => (fechar(), router.push({ pathname: '/nota/[id]', params: { id: 'nova', meta: m.id, passo: x.passo!.id } }))}
          />
        </Grupo>
      ) : null}
      {x.passo ? (
        <Pressable
          accessibilityRole="button"
          onPress={() => {
            const volta = mudarTrilha(
              m,
              passosDe(m).filter(p => p.id !== x.passo!.id),
              partesDe(m).map(p => (p.passo === x.passo!.id ? { ...p, passo: undefined } : p)),
            );
            fechar();
            aviso(`Passo tirado: ${x.titulo}${x.itens.length ? ' · os itens continuam na meta' : ''}`, { desfazer: volta });
          }}
          className="mt-4 min-h-toque items-center justify-center">
          <Texto estilo="botao" tom="atrasado">
            Tirar este passo
          </Texto>
        </Pressable>
      ) : null}
    </Janela>
  );
}

/* as anotações da meta (Gus, 31/10: "juntar informações num espaço só"): as da meta toda e as de cada passo, na ordem da trilha.
   São anotações de verdade (com lista, lembrete e vence em), na pasta da meta, e aparecem também em Anotações */
function NotasDaMeta({ m }: { m: Habito }) {
  const router = useRouter();
  const { notas } = useNotas();
  const { dados, eu } = useDados();
  const N = notasDaMeta(m, notas);
  const varias = dados.membros.length > 1;
  const abrir = (id: string, passo?: string) => router.push({ pathname: '/nota/[id]', params: { id, meta: m.id, ...(passo ? { passo } : {}) } });
  const linhas = (xs: typeof notas) =>
    xs.map(n => <LinhaNota key={n.id} n={n} minha={n.created_by === eu} busca={false} varias={varias} aoTocar={() => abrir(n.id)} />);
  return (
    <>
      <Grupo
        rotulo="Da meta"
        nota={`Documentos, links, ideias e listas da meta. Ficam também em Anotações, na pasta ${pastaDaMeta(m.title)}.`}>
        {linhas(N.meta)}
        <Linha titulo="Nova anotação" icone={Plus} aoTocar={() => abrir('nova')} />
      </Grupo>
      {passosDe(m).map((p, j) => (
        <Grupo key={p.id} rotulo={`${j + 1}. ${p.t}`}>
          {linhas(N.porPasso[p.id] ?? [])}
          <Linha titulo="Anotar neste passo" icone={Plus} aoTocar={() => abrir('nova', p.id)} />
        </Grupo>
      ))}
    </>
  );
}

/* Editar (Gus, 30/10): o nome, a data, quem vê e o porquê; as partes (mudar o nome, o alvo, como conta, ou tirar, com Desfazer:
   o item ligado continua na aba dele); e excluir a meta, que também não apaga as partes */
function JanelaEditar({ m, aberta, aoFechar, aoExcluir }: { m: Habito; aberta: boolean; aoFechar: () => void; aoExcluir: () => void }) {
  const aviso = useAviso();
  const router = useRouter();
  const { dados } = useDados();
  const meus = useMeus();
  const { mudarMeta, trocarPartes, mudarTrilha } = useGravarMeta();
  const ab = useAberta();
  const junto = dados.membros.length > 1;
  const inicio = () => ({ nome: m.title, prazo: m.due ? 'manter' : '0', data: '', soEu: !!m.private, porque: (m.cfg as CfgMeta | null)?.porque ?? '' });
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
  const prazos: [string, string][] = [...(m.due ? [['manter', `Até ${curto(m.due)}/${m.due.slice(0, 4)}`] as [string, string]] : []), ...PRAZOS, DATA_FINAL];
  const [erroData, setErroData] = useState<string | undefined>();
  const salvar = () => {
    if (!f.nome.trim()) return setErro('Dê um nome à meta, como “Morar fora”.');
    const lida = f.prazo === DATA_FINAL[0] ? lerDataFinal(f.data, hojeStr()) : null;
    if (lida && 'erro' in lida) return (setErroData(lida.erro), ab.abrir('prazo'));
    const due = lida ? lida.due : f.prazo === 'manter' ? m.due : prazoDe(f.prazo, hojeStr());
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
      passo: p.passo ?? '',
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
          passos={passosDe(m).map(x => [x.id, x.t] as [string, string])}
          pronto="Salvar parte"
          aoMudar={x => setEd(v => (v ? { ...v, ...x } : v))}
          aoPronto={fim => {
            const a = lerNumero(fim.alvo);
            const { peso: _velho, passo: _antes, ...semPeso } = p;
            const nova: Parte = {
              ...semPeso,
              ...(fim.passo ? { passo: fim.passo } : {}),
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
          aoEscolher={prazo => (setF(x => ({ ...x, prazo })), prazo !== DATA_FINAL[0] && ab.fechar())}
          aberta={ab.aberta === 'prazo'}
          aoAbrir={() => ab.abrir('prazo')}
          mostra={f.prazo === DATA_FINAL[0] && f.data ? f.data : undefined}
          extra={
            f.prazo === DATA_FINAL[0] ? (
              <Campo
                rotulo="Data final"
                value={f.data}
                onChangeText={data => (setF(x => ({ ...x, data })), setErroData(undefined))}
                placeholder="Ex.: 15/07/2027"
                keyboardType="numbers-and-punctuation"
                maxLength={10}
                autoFocus
                erro={erroData}
              />
            ) : null
          }
        />
        {junto ? <QuemVe soEu={f.soEu} aoMudar={soEu => setF(x => ({ ...x, soEu }))} aberta={ab.aberta === 've'} aoAbrir={() => ab.abrir('ve')} /> : null}
      </Grupo>
      {passosDe(m).length > 1 ? (
        <>
          <Divisoria titulo="Ordem dos passos" />
          <ListaOrdenar
            itens={passosDe(m).map(x => ({ id: x.id, titulo: x.t }))}
            aoMudar={ids => {
              const ps = passosDe(m);
              const volta = mudarTrilha(m, ids.map(id => ps.find(x => x.id === id)!).filter(Boolean));
              aviso('Ordem dos passos salva', { desfazer: volta });
            }}
          />
          <Texto estilo="detalhe" tom="suave" className="mb-6 mt-2 px-4">
            Arraste pela alça. A trilha segue essa ordem.
          </Texto>
        </>
      ) : null}
      {partes.length ? (
        <Grupo rotulo="Itens da meta" nota="Toque para mudar o nome, o passo, como conta e quanto vale. Tirar um item não apaga o que ele usa: o hábito, o projeto e o objetivo continuam nas abas deles.">
          {partes.map((p, i) => (
            <Linha key={p.k + p.id} titulo={nomeDa(p)} valor={passosDe(m).find(x => x.id === p.passo)?.t} aoTocar={() => abrirParte(i)} />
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
        onPress={aoExcluir}
        className="mt-4 min-h-toque items-center justify-center">
        <Texto estilo="botao" tom="atrasado">
          Excluir meta
        </Texto>
      </Pressable>
    </Janela>
  );
}

const ICONE_DO_ITEM: Partial<Record<Parte['k'], LucideIcon>> = { habito: Repeat, projeto: ClipboardList, objetivo: PiggyBank, tarefa: CircleCheck, conta: Receipt };

/* Excluir a meta (Gus, 31/10): a janela mostra os itens da meta e onde moram, e a pessoa escolhe se saem junto. O que outra meta
   usa, ou outra pessoa criou, fica (e diz por quê). Sem item nenhum, exclui direto, com Desfazer. */
function ExcluirMeta({ m, aberta, aoFechar }: { m: Habito; aberta: boolean; aoFechar: () => void }) {
  const aviso = useAviso();
  const router = useRouter();
  const { eu } = useDados();
  const { metas, fontes } = useMetas();
  const { excluirMeta } = useGravarMeta();
  const itens = itensDaMeta(m, metas, fontes, eu ?? '');
  const saem = itens.filter(x => x.sai);
  /* as tarefas que os hábitos da meta puseram em Tarefas (o treino, a corrida): saem junto com eles e deixam o Hoje */
  const ctx = useCtxHabitos();
  const nTarefas = ctx
    ? saem.reduce((s, x) => {
        const g = x.k === 'habito' ? ctx.habitos.find(y => y.id === x.id) : undefined;
        return s + (g ? tarefasDoHabito(g, ctx).length : 0);
      }, 0)
    : 0;
  const feito = (junto: string[]) => {
    const volta = excluirMeta(m, junto);
    aoFechar();
    router.replace('/metas');
    const n = junto.length;
    aviso(
      n
        ? `Meta excluída com ${n} ${n === 1 ? 'item' : 'itens'}: ${m.title}${volta.tarefas ? ` · ${volta.tarefas === 1 ? 'uma tarefa saiu' : `${volta.tarefas} tarefas saíram`} de Tarefas` : ''}`
        : `Meta excluída: ${m.title} · os itens continuam nas abas deles`,
      { desfazer: volta },
    );
  };
  /* sem nada que possa sair junto, não pergunta: exclui e oferece o Desfazer */
  const direto = aberta && !saem.length;
  useEffect(() => {
    if (direto) feito([]);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [direto]);
  if (!saem.length) return null;
  return (
    <JanelaExcluir
      aberta={aberta}
      titulo="Excluir meta"
      frase={`Os itens de ${m.title} moram nas abas deles. Quer que saiam junto com a meta?`}
      rotulo="Itens da meta"
      nota={`${nTarefas ? `Os hábitos levam ${nTarefas === 1 ? 'a tarefa que puseram' : `as ${nTarefas} tarefas que puseram`} em Tarefas, e o Hoje fica sem ${nTarefas === 1 ? 'ela' : 'elas'}. ` : ''}O que tem registro some com ele. Depois, o Desfazer traz tudo de volta.`}
      ligados={itens.map(x => ({ id: x.id, titulo: x.titulo, onde: x.onde, icone: ICONE_DO_ITEM[x.k], fica: x.sai ? undefined : x.porque }))}
      aoFechar={aoFechar}
      opcoes={[
        { titulo: saem.length === 1 ? 'Excluir a meta e o item' : `Excluir a meta e os ${saem.length} itens`, tipo: 'perigo', aoTocar: () => feito(saem.map(x => x.id)) },
        { titulo: 'Excluir só a meta', tipo: 'contorno', aoTocar: () => feito([]) },
      ]}
    />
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
      <View className="mb-6 overflow-hidden rounded-[20px] bg-card">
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
              <Texto>{x.titulo}</Texto>
              <Texto estilo="detalhe" tom="suave">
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

export default porItem(PaginaMeta, 'id');
