/* A Rotina no Hoje (Gus, 12/11: "bater o olho e saber o que me aguarda"): a capa Seu dia com o tipo de hoje (que abre o Mudar o dia
   de hoje), a faixa do dia do acordar ao dormir com o agora, e o que é agora e o que vem depois; à noite, a capa vira a Hora de
   dormir com o Antes de dormir para marcar e o amanhã. "Para hoje" se divide nos momentos do dia (antes do trabalho, no trabalho,
   depois), com os blocos da rotina e as tarefas e contas do dia, cada uma no momento da hora dela. */
import { useEffect, useMemo, useState, type ReactNode } from 'react';
import { Pressable, View } from 'react-native';
import { useRouter } from 'expo-router';
import { ChevronRight, Moon, Play } from 'lucide-react-native';

import { CaixaDoIcone, Divisoria, Icone, LinhaItem, Texto, useAviso } from '@/components/ui';
import { cn } from '@/lib/cn';
import { hojeStr } from '@/lib/datas';
import { useDados } from '@/dados/dados';
import { useHabitos } from '@/dados/habitos';
import { useMetas } from '@/dados/metas';
import { useGravarRotina } from '@/dados/rotina';
import { estadoDaMeta } from '@/dados/regras/metas';
import type { ItemHoje } from '@/dados/regras/hoje';
import {
  agoraEDepois,
  duracaoTexto,
  horaCurta,
  limitesDoTipo,
  linhaDoDia,
  LIVRE,
  marcasDaFaixa,
  minDe,
  momentoDe,
  momentosDe,
  mudouNoDia,
  noiteDe,
  type CfgRotina,
  type MarcaDaFaixa,
  type NaLinha,
  type TipoDia,
} from '@/dados/regras/rotina';
import { conteudoDaLiga } from '@/dados/regras/rotinaLigas';
import { fazPassoAPasso, minutosDoBloco } from '@/dados/regras/rotinaFoco';
import { FazerBloco } from './FazerBloco';
import { iconeDoBloco } from './icones';

/* os minutos de agora, que andam a cada minuto */
export function useAgora() {
  const ler = () => {
    const d = new Date();
    return d.getHours() * 60 + d.getMinutes();
  };
  const [m, setM] = useState(ler);
  useEffect(() => {
    const t = setInterval(() => setM(ler()), 30000);
    return () => clearInterval(t);
  }, []);
  return m;
}

/* a etiqueta do tipo de hoje: abre o Mudar o dia de hoje */
function Etiqueta({ texto, icone, aoTocar, rotulo }: { texto: string; icone: Parameters<typeof Icone>[0]['icone']; aoTocar: () => void; rotulo: string }) {
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={rotulo} onPress={aoTocar} className="min-h-toque shrink justify-center active:opacity-70">
      <View className="flex-row items-center gap-1.5 rounded-full bg-secondary px-3 py-1.5">
        <Icone icone={icone} tamanho={16} cor="secondary-foreground" />
        <Texto estilo="detalhe" numberOfLines={1} className="shrink font-media text-secondary-foreground">
          {texto}
        </Texto>
      </View>
    </Pressable>
  );
}

/* a faixa do dia: do acordar ao dormir, o turno na cor de destaque, o Antes de dormir na cor do gráfico e o agora */
export function FaixaDoDia({ linha, agora, marcas = [] }: { linha: NaLinha[]; agora: number; marcas?: MarcaDaFaixa[] }) {
  /* as bolinhas (Gus 12/11): o que tem hora no dia; tocar mostra o que é, logo abaixo da faixa, e tocar de novo fecha */
  const grupos = useMemo(() => marcasDaFaixa(linha, marcas), [linha, marcas]);
  const [sel, setSel] = useState<number | null>(null);
  const aberto = sel != null ? grupos[sel] : null;
  const ini = linha[0]?.s ?? 0,
    fim = linha[linha.length - 1]?.s ?? 1440;
  const total = Math.max(60, fim - ini);
  const pct = (m: number) => `${Math.min(100, Math.max(0, ((m - ini) / total) * 100))}%` as const;
  const turno = linha.find(b => b.papel === 'turno');
  const antes = linha.find(b => b.papel === 'antes');
  const meio = ini + Math.round(total / 2);
  return (
    <View accessibilityRole="image" accessibilityLabel={`O seu dia, das ${horaCurta(ini)} às ${horaCurta(fim)}${turno ? `, ${turno.t} das ${horaCurta(turno.s)} às ${horaCurta(turno.e)}` : ''}`}>
      <View className="mt-4 h-11 justify-center">
        <View className="h-3 rounded-full bg-muted" />
        {turno ? <View className="absolute h-3 rounded-full bg-primary" style={{ left: pct(turno.s), width: `${(Math.min(turno.e, fim) - turno.s) / total * 100}%` }} /> : null}
        {antes ? <View className="absolute h-3 rounded-full bg-grafico-4 opacity-60" style={{ left: pct(antes.s), right: 0 }} /> : null}
        {grupos.map((g, k) => (
          <Pressable
            key={`${g.s}-${k}`}
            accessibilityRole="button"
            accessibilityLabel={`${horaCurta(g.s)}: ${g.itens.map(x => x.t).join(', ')}`}
            accessibilityState={{ expanded: sel === k }}
            onPress={() => setSel(x => (x === k ? null : k))}
            hitSlop={4}
            className="absolute h-11 w-11 items-center justify-center"
            style={{ left: pct(g.s), marginLeft: -22 }}>
            <View className={cn('h-3.5 w-3.5 rounded-full border-2 border-primary', sel === k ? 'bg-primary' : 'bg-card')} />
          </Pressable>
        ))}
        {agora >= ini && agora <= fim ? (
          <View pointerEvents="none" className="absolute items-center" style={{ left: pct(agora), marginLeft: -5 }}>
            <View className="h-2.5 w-2.5 rounded-full bg-foreground" />
            <View className="h-6 w-[3px] rounded-full bg-foreground" />
          </View>
        ) : null}
      </View>
      <View className="flex-row justify-between">
        <Texto estilo="detalhe" tom="suave">{horaCurta(ini)}</Texto>
        <Texto estilo="detalhe" tom="suave">{horaCurta(meio)}</Texto>
        <Texto estilo="detalhe" tom="suave">{horaCurta(fim)}</Texto>
      </View>
      {aberto ? (
        <Pressable accessibilityRole="button" accessibilityLabel="Fechar" onPress={() => setSel(null)} className="mt-3 gap-1 rounded-[16px] bg-muted px-4 py-3 active:opacity-80">
          {aberto.itens.map((x, k) => (
            <View key={k} className="flex-row gap-3">
              <Texto estilo="detalhe" tom="suave" className="w-12">
                {horaCurta(x.s)}
              </Texto>
              <Texto estilo="detalhe" className="flex-1" numberOfLines={2}>
                {x.t}
              </Texto>
            </View>
          ))}
        </Pressable>
      ) : null}
    </View>
  );
}

/* "Começar": abre o bloco um passo por vez (TDAH, Gus 12/11), com quantos passos faltam e quanto leva */
function BotaoComecar({ b, feitas, aoTocar }: { b: NaLinha; feitas: Set<string>; aoTocar: () => void }) {
  const faltam = (b.itens ?? []).filter(x => !feitas.has(x.id)).length;
  if (!faltam) return null;
  const min = minutosDoBloco(b);
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={`Começar ${b.t}, um passo por vez`} onPress={aoTocar} className="min-h-toque self-start justify-center active:opacity-70">
      <View className="flex-row items-center gap-1.5 rounded-full bg-primary px-4 py-2">
        <Icone icone={Play} tamanho={14} cor="primary-foreground" />
        <Texto estilo="detalhe" className="font-media text-primary-foreground">
          Começar · {faltam} {faltam === 1 ? 'passo' : 'passos'}{min ? ` · ${duracaoTexto(min)}` : ''}
        </Texto>
      </View>
    </Pressable>
  );
}

const textoDoBloco = (b: NaLinha | null) => (b ? (b.papel === 'turno' || b.dur ? `${horaCurta(b.s)} às ${horaCurta(b.e)}` : b.papel === 'dormir' ? `às ${horaCurta(b.s)}` : `${horaCurta(b.s)}`) : '');

/* a capa do Hoje com a rotina: o dia (faixa, agora e depois) ou, à noite, a hora de dormir */
export function CapaDaRotina({ c, tipo, aoMudar, rodape, marcas }: { c: CfgRotina; tipo: TipoDia; aoMudar: () => void; rodape?: ReactNode; marcas?: MarcaDaFaixa[] }) {
  const agora = useAgora();
  const hoje = hojeStr();
  const { marcar, feitasNoDia } = useGravarRotina();
  const aviso = useAviso();
  const linha = useMemo(() => linhaDoDia(tipo, c.atrasos?.[hoje]), [tipo, c.atrasos, hoje]);
  const N = noiteDe(c, hoje, agora);
  /* sem selo de trabalho ou de escala (Gus 12/11: "a rotina não é pra ser baseada no trabalho"): só o "Mudar", em texto, que abre o Mudar o dia */
  const pill = (
    <Pressable accessibilityRole="button" accessibilityLabel="Mudar o dia de hoje" onPress={aoMudar} className="min-h-toque justify-center px-1 active:opacity-70">
      <Texto estilo="botao" tom="destaque">
        {mudouNoDia(c, hoje) ? 'Mudado hoje' : 'Mudar'}
      </Texto>
    </Pressable>
  );
  const feitas = feitasNoDia(hoje);
  const [fazendo, setFazendo] = useState<NaLinha | null>(null);
  const fazer = <FazerBloco bloco={fazendo} aoFechar={() => setFazendo(null)} />;

  if (N?.noite) {
    const itens = N.antes?.itens ?? [];
    return (
      <View className="mb-6 rounded-[24px] border border-border bg-capa p-5">
        <View className="flex-row items-center justify-between gap-3">
          <Texto estilo="rotulo" tom="suave">
            Hora de dormir
          </Texto>
          <Etiqueta texto={N.falta > 0 ? `em ${duracaoTexto(N.falta)}` : 'já passou'} icone={Moon} aoTocar={aoMudar} rotulo="Mudar o dia de hoje" />
        </View>
        <View className="mt-1 flex-row flex-wrap items-baseline gap-x-2">
          <Texto estilo="numero">{horaCurta(N.dormir)}</Texto>
          {N.acordarAmanha != null && N.sono != null ? (
            <Texto estilo="detalhe" tom="suave" className="shrink">
              para acordar às {horaCurta(N.acordarAmanha)}, com {duracaoTexto(N.sono)} de sono
            </Texto>
          ) : null}
        </View>
        {itens.length ? (
          <>
            <Divisoria titulo="Antes de dormir" className="mt-4" />
            {N.antes && fazPassoAPasso(N.antes) ? <BotaoComecar b={N.antes as NaLinha} feitas={feitas} aoTocar={() => setFazendo(N.antes as NaLinha)} /> : null}
            <View className="gap-2">
              {itens.map(x => (
                <LinhaItem
                  key={x.id}
                  titulo={x.t}
                  feito={feitas.has(x.id)}
                  rotuloConcluir={feitas.has(x.id) ? `Desmarcar ${x.t}` : `Marcar ${x.t}`}
                  aoConcluir={() => aviso(`${x.t}: feito`, { desfazer: marcar(x.id, N.antes!.id) })}
                  aoDesmarcar={() => marcar(x.id, N.antes!.id)}
                />
              ))}
            </View>
          </>
        ) : null}
        {N.amanha ? (
          <Texto estilo="detalhe" tom="suave" className="mt-3">
            Amanhã: {N.amanha.nome}
            {N.acordarAmanha != null ? `, acordar às ${horaCurta(N.acordarAmanha)}` : ''}
          </Texto>
        ) : null}
        {fazer}
      </View>
    );
  }

  const { agora: A, depois: D } = agoraEDepois(linha, agora);
  return (
    <View className="mb-6 rounded-[24px] border border-border bg-capa p-5">
      <View className="flex-row items-center justify-between gap-3">
        <Texto estilo="rotulo" tom="suave">
          Seu dia
        </Texto>
        {pill}
      </View>
      {tipo.id === LIVRE || !linha.length ? (
        <>
          <Texto estilo="titulo" className="mt-2 font-regular">
            {tipo.id === LIVRE ? 'Dia livre' : 'Nada marcado para hoje'}
          </Texto>
          <Texto estilo="detalhe" tom="suave" className="mt-1">
            {tipo.id === LIVRE ? 'Sem rotina hoje. Amanhã ela volta.' : 'Toque em Mudar para escolher outro dia.'}
          </Texto>
        </>
      ) : (
        <>
          <FaixaDoDia linha={linha} agora={agora} marcas={marcas} />
          <View className="mt-4 flex-row gap-4">
            <View className="flex-1">
              <Texto estilo="rotulo" tom="suave">
                Agora
              </Texto>
              <Texto className="font-media" numberOfLines={2}>
                {A ? A.t : agora < linha[0].s ? 'Dormindo' : 'Livre'}
              </Texto>
              {A ? (
                <Texto estilo="detalhe" tom="suave">
                  até {horaCurta(A.e)}
                </Texto>
              ) : null}
            </View>
            {D ? (
              <View className="flex-1">
                <Texto estilo="rotulo" tom="suave">
                  Depois
                </Texto>
                <Texto className="font-media" numberOfLines={2}>
                  {D.t}
                </Texto>
                <Texto estilo="detalhe" tom="suave">
                  {textoDoBloco(D)}
                </Texto>
              </View>
            ) : null}
          </View>
          {A && fazPassoAPasso(A) ? (
            <View className="mt-3">
              <BotaoComecar b={A} feitas={feitas} aoTocar={() => setFazendo(A)} />
            </View>
          ) : A && A.itens?.length === 1 ? (
            /* uma coisa só (no Dia difícil, o mínimo do bloco): marca ali mesmo */
            <View className="mt-3 overflow-hidden rounded-[20px] bg-card">
              <LinhaItem
                titulo={A.itens[0].t}
                feito={feitas.has(A.itens[0].id)}
                rotuloConcluir={feitas.has(A.itens[0].id) ? `Desmarcar ${A.itens[0].t}` : `Marcar ${A.itens[0].t}`}
                aoConcluir={() => aviso(`${A.itens![0].t}: feito`, { desfazer: marcar(A.itens![0].id, A.id) })}
                aoDesmarcar={() => marcar(A.itens![0].id, A.id)}
              />
            </View>
          ) : null}
        </>
      )}
      {rodape}
      {fazer}
    </View>
  );
}

/* "Para hoje" nos momentos do dia: os blocos da rotina (com as coisas para marcar e o que o bloco ligado mostra) e os itens do
   dia, cada um no momento da hora dele; o que venceu e o que não tem hora ficam no momento de agora (ou no bloco com Tarefas sem hora) */
export function ParaHojeNaRotina({ c, tipo, itens, linha: linhaDoItem, fim }: { c: CfgRotina; tipo: TipoDia; itens: ItemHoje[]; linha: (i: ItemHoje) => ReactNode; fim?: ReactNode }) {
  const agora = useAgora();
  const hoje = hojeStr();
  const router = useRouter();
  const aviso = useAviso();
  const { dados } = useDados();
  const { ctx } = useHabitos();
  const { metas, fontes } = useMetas();
  const { marcar, feitasNoDia } = useGravarRotina();
  const feitas = feitasNoDia(hoje);
  const linha = useMemo(() => linhaDoDia(tipo, c.atrasos?.[hoje]), [tipo, c.atrasos, hoje]);
  const ms = momentosDe(tipo);
  const deAgora = momentoDe(ms, null, agora);
  const qd = linha.find(b => b.qd);
  /* as tarefas que um bloco já mostra não se repetem na lista */
  const ligadas = new Set(linha.flatMap(b => (b.liga?.k === 'tarefa' && b.liga.id ? [b.liga.id] : [])));
  const ondeVai = (i: ItemHoje) => (i.estado === 'atrasado' ? deAgora : i.hora ? momentoDe(ms, minDe(i.hora), agora) : qd ? momentoDe(ms, qd.s, agora) : deAgora);
  const visiveis = linha.filter(b => b.papel !== 'acordar' && b.papel !== 'antes' && !(b.papel === 'turno' && !b.itens?.length && !b.liga));
  const antes = linha.find(b => b.papel === 'antes');

  const blocoHtml = (b: NaLinha) => {
    const g = b.liga?.k === 'habito' ? dados.habitos.find(x => x.id === b.liga!.id) ?? null : null;
    const m = b.liga?.k === 'meta' ? metas.find(x => x.id === b.liga!.id) ?? null : null;
    const t = b.liga?.k === 'tarefa' ? dados.tarefas.find(x => x.id === b.liga!.id) ?? null : null;
    const C = conteudoDaLiga(b.liga, {
      habito: g,
      ctx,
      c,
      dia: hoje,
      proxDaMeta: m ? estadoDaMeta(m, fontes).prox?.titulo ?? null : null,
      itensDoMercado: dados.compras.filter(x => !x.checked).length,
    });
    const abrir =
      g ? () => router.navigate({ pathname: '/habito/[id]', params: { id: g.id, de: 'hoje' } })
      : m ? () => router.navigate({ pathname: '/meta/[id]', params: { id: m.id } })
      : b.liga?.k === 'mercado' ? () => router.navigate('/compras')
      : t ? () => router.navigate('/tarefas')
      : () => router.navigate({ pathname: '/eu/rotina/[tipo]', params: { tipo: tipo.id } });
    const detalhe =
      b.papel === 'dormir'
        ? antes?.itens?.length
          ? `antes: ${antes.itens.length} ${antes.itens.length === 1 ? 'coisa' : 'coisas'} a partir das ${horaCurta(antes.s)}`
          : `${duracaoTexto(Math.max(0, limitesDoTipo(tipo).dormir - limitesDoTipo(tipo).acordar))} acordado hoje`
        : [C?.titulo, t ? (t.status === 'done' ? 'feita' : t.title) : null].filter(Boolean).join(' · ');
    return (
      <View key={b.id} className="gap-2">
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`${b.t}, ${textoDoBloco(b)}. Abrir`}
          onPress={abrir}
          className="min-h-[56px] flex-row items-center gap-3 rounded-[20px] bg-card py-2 pl-2 pr-4 active:opacity-80">
          <CaixaDoIcone>
            <Icone icone={iconeDoBloco(b, tipo.icone)} cor="destaque" tamanho={22} />
          </CaixaDoIcone>
          <View className="flex-1">
            <Texto className="font-media" numberOfLines={1}>
              {b.t}
            </Texto>
            {detalhe ? (
              <Texto estilo="detalhe" tom="suave" numberOfLines={2}>
                {detalhe}
              </Texto>
            ) : null}
          </View>
          <Texto estilo="detalhe" tom="suave">
            {b.papel === 'dormir' ? horaCurta(b.s) : b.dur && b.papel !== 'turno' ? `${horaCurta(b.s)} · ${duracaoTexto(b.dur)}` : horaCurta(b.s)}
          </Texto>
          <Icone icone={ChevronRight} cor="muted-foreground" tamanho={18} />
        </Pressable>
        {C?.linhas.length ? (
          <View className="ml-14 gap-1 pb-1">
            {C.linhas.slice(0, 8).map((l, k) => (
              <Texto key={k} estilo="detalhe" tom="suave" numberOfLines={1}>
                {l}
              </Texto>
            ))}
          </View>
        ) : null}
        {(b.itens ?? []).map(x => (
          <View key={x.id} className="overflow-hidden rounded-[20px] bg-card">
            <LinhaItem
              titulo={x.t}
              feito={feitas.has(x.id)}
              rotuloConcluir={feitas.has(x.id) ? `Desmarcar ${x.t}` : `Marcar ${x.t}`}
              aoConcluir={() => aviso(`${x.t}: feito`, { desfazer: marcar(x.id, b.id) })}
              aoDesmarcar={() => marcar(x.id, b.id)}
            />
          </View>
        ))}
      </View>
    );
  };

  return (
    <View className="mb-6">
      {ms.map(mo => {
        const bs = visiveis.filter(b => momentoDe(ms, b.s, agora) === mo.id);
        const is = itens.filter(i => !ligadas.has(i.id) && ondeVai(i) === mo.id);
        if (!bs.length && !is.length) return null;
        /* os blocos e os itens com hora na ordem do relógio; o que não tem hora vem logo depois do bloco com Tarefas sem hora (ou no começo de agora) */
        const comHora = [
          ...bs.map(b => ({ s: b.s, el: blocoHtml(b), qd: !!b.qd })),
          ...is.filter(i => i.hora && i.estado !== 'atrasado').map(i => ({ s: minDe(i.hora)!, el: <View key={i.id} className="overflow-hidden rounded-[20px] bg-card">{linhaDoItem(i)}</View>, qd: false })),
        ].sort((a, b) => a.s - b.s);
        const semHora = is.filter(i => !i.hora || i.estado === 'atrasado').map(i => (
          <View key={i.id} className="overflow-hidden rounded-[20px] bg-card">
            {linhaDoItem(i)}
          </View>
        ));
        const iQd = comHora.findIndex(x => x.qd);
        const els = iQd >= 0 ? [...comHora.slice(0, iQd + 1).map(x => x.el), ...semHora, ...comHora.slice(iQd + 1).map(x => x.el)] : [...semHora, ...comHora.map(x => x.el)];
        return (
          <View key={mo.id} className={cn(mo.e <= agora && mo.id !== deAgora && 'opacity-90')}>
            <Divisoria titulo={mo.nome} />
            <View className="gap-2">{els}</View>
          </View>
        );
      })}
      {fim}
    </View>
  );
}
