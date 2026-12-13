/* O toque do dia de cada hábito, dentro da janela dele (o detail de cada pronto no PWA): água copo a copo, as carinhas do humor,
   a noite do sono, a corrida, as séries do treino, o tempo de estudo, as páginas da leitura, o ciclo, as refeições da dieta e o
   "Marcar hoje" do hábito do seu jeito. Tudo grava na hora pela fila e o aviso traz o Desfazer. */
import { PreviaPlus } from './Plus';
import { useEffect, useState } from 'react';
import { useRouter } from 'expo-router';
import { Pressable, ScrollView, Vibration, View } from 'react-native';
import { Check, ChevronLeft, ChevronRight, Minus, Pause, PiggyBank, Plus, Play, RotateCcw, ShoppingCart, Timer } from 'lucide-react-native';

import { Anel, Barra, Barras, Botao, Campo, Fichas, FioDoAlto, Grupo, Icone, Linha, LinhaItem, Segmentado, Texto, useAviso, useNoTopo, EntradaDeTexto, Divisoria } from '@/components/ui';
import { cn } from '@/lib/cn';
import { useTema } from '@/tema/TemaProvider';
import { ICONE_HUMOR } from './IconeHabito';
import { useHabitos } from '@/dados/habitos';
import { useDados } from '@/dados/dados';
import { useCompras } from '@/dados/compras';
import { doDia, fmt, lerNumero, num, type Ctx, type Entrada, type Habito } from '@/dados/regras/habitos';
import { textoDasTarefas } from '@/dados/regras/habitos/tarefas';
import { AGUA, aguaDoDia, ml } from '@/dados/regras/habitos/agua';
import { HUMORES, PESOU, leituraHumor } from '@/dados/regras/habitos/humor';
import { ACORDOU, horasDeSono, noite, noHorario, sonoDe, dicaSono } from '@/dados/regras/habitos/sono';
import { km, minutosDaCorrida, ritmo } from '@/dados/regras/habitos/corrida';
import {
  DESCANSOS,
  descanso,
  evolucao,
  exercicios,
  lerSeries,
  linhasDoExercicio,
  nomeDoExercicio,
  previstoDe,
  textoPrevisto,
  planos,
  recordeDe,
  relogio,
  series,
  sugestaoCarga,
  todosDoTreino,
  treinoDoDia,
  treinou,
  ultimaVez,
  ESFORCOS,
  esforcoDe,
  type LinhaSerie,
  type Plano,
} from '@/dados/regras/habitos/treino';
import { ESTUDO, daVez, deHoje, estadoPomodoro, hm as hmEstudo, type Pomodoro } from '@/dados/regras/habitos/estudo';
import { começar as começarPomodoro, parar as pararPomodoroAgora, pausarOuContinuar, pularPausa, usePomodoro } from '@/dados/pomodoro';
import { cfgCalma } from '@/dados/regras/habitos/respirar';
import { cfgLuta, lutaTexto } from '@/dados/regras/habitos/luta';
import { erroDoRegistro, livroAtual, livros, livrosDepois, paginas, paginasDoRegistro, previsao, cfgDosLivros } from '@/dados/regras/habitos/leitura';
import { diaDoCiclo, FLUXOS, infoCiclo, limparInfo, listaDeSintomas, AVISO_CICLO } from '@/dados/regras/habitos/ciclo';
import {
  avisoDoPlano,
  BASE_DIETA,
  cfgDieta,
  diaDeDieta,
  extras,
  EXTRAS_MAX,
  feitas,
  grupoTexto,
  infoDoDia,
  infoDoAlimento,
  alimentosTexto,
  OPCOES_PERIODO_DIETA,
  PERIODOS_DIETA,
  planoDaLista,
  planoVazio,
  quantoTexto,
  somaDaDieta,
  trocas,
  type Extra,
  type PeriodoDieta,
} from '@/dados/regras/habitos/dieta';
import { alvoMacros, balancoDoDia, corpoDe, KCAL_GASTA_MAX, kcalEscrita, macrosDasRefeicoes, type Macros } from '@/dados/regras/habitos/energia';
import { daBase, nutrientes, type ItemBase } from '@/dados/regras/habitos/alimentos';
import { macrosTexto, SugestoesAlimento } from './Alimentos';
import { cfgDe } from '@/dados/regras/habitos';
import { cfgParar, economia } from '@/dados/regras/habitos/parar';
import { cfgJejum, emJejum, ETAPAS_JEJUM, etapaDoJejum, horaDaEtapa, horasTexto, jejumEncerrado } from '@/dados/regras/habitos/jejum';
import { useDinheiro } from '@/dados/dinheiro';
import { brl, hora } from '@/lib/datas';
import { curto, hojeStr, somarDias } from '@/lib/datas';
import { chaveProduto } from '@/dados/regras/anotar';

type Props = { g: Habito; c: Ctx; aoRespirar?: () => void; aoLutar?: () => void };

function Rotulo({ children }: { children: string }) {
  return (
    <Divisoria titulo={children} />
  );
}
function Nota({ children }: { children: string }) {
  return (
    <Texto estilo="detalhe" tom="suave" className="mb-5 mt-2 px-2">
      {children}
    </Texto>
  );
}
/* o dia esquecido: as setas trocam o dia, até 6 dias antes (o banco aceita até 7) */
function TrocarDia({ dia, aoMudar }: { dia: string; aoMudar: (d: string) => void }) {
  const hoje = hojeStr(),
    min = somarDias(hoje, -6);
  const nome = dia === hoje ? 'Hoje' : dia === somarDias(hoje, -1) ? 'Ontem' : curto(dia);
  return (
    <View className="mb-3 flex-row items-center justify-between">
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Dia anterior"
        disabled={dia <= min}
        onPress={() => aoMudar(somarDias(dia, -1))}
        className="min-h-toque min-w-toque items-center justify-center">
        <Icone icone={ChevronLeft} cor={dia <= min ? 'border' : 'foreground'} />
      </Pressable>
      <Texto estilo="botao" accessibilityLiveRegion="polite">
        {nome}
      </Texto>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Próximo dia"
        disabled={dia >= hoje}
        onPress={() => aoMudar(somarDias(dia, 1))}
        className="min-h-toque min-w-toque items-center justify-center">
        <Icone icone={ChevronRight} cor={dia >= hoje ? 'border' : 'foreground'} />
      </Pressable>
    </View>
  );
}

/* na página do hábito, cada seção mostra a sua parte: aoExercicio abre a página do exercício; parte separa o Hoje e o Plano da dieta */
export function Registrar({ g, c, aoRespirar, aoLutar, aoExercicio, parte, treino }: Props & { aoExercicio?: (ex: string) => void; parte?: 'hoje' | 'plano'; treino?: string }) {
  const pode = g.status === 'active';
  if (!pode) return null;
  switch (g.kind) {
    case 'water':
      return <Agua g={g} c={c} />;
    case 'mood':
      return <Humor g={g} c={c} />;
    case 'sleep':
      return <Sono g={g} c={c} />;
    case 'run':
      return <Corrida g={g} c={c} />;
    case 'gym':
      return <Treino g={g} c={c} aoAbrir={aoExercicio} treino={treino} />;
    case 'fast':
      return <Jejum g={g} c={c} />;
    case 'study':
      return <Estudo g={g} c={c} />;
    case 'calm':
      return <Calma g={g} c={c} aoRespirar={aoRespirar} />;
    case 'fight':
      return <Luta g={g} c={c} aoLutar={aoLutar} />;
    case 'read':
      return <Leitura g={g} c={c} />;
    case 'cycle':
      return <Ciclo g={g} c={c} />;
    case 'diet':
      return <Dieta g={g} c={c} parte={parte} />;
    case 'number':
      return <Numero g={g} c={c} />;
    case 'tasks':
      return null;
    case 'quit':
      return <Parar g={g} c={c} />;
    default:
      return <Marcar g={g} c={c} />;
  }
}

/* ---------- parar de… ---------- */
/* a recaída zera a contagem sem culpa (com Desfazer); o que deixou de gastar vai para um objetivo de juntar dinheiro, em Finanças */
function Parar({ g, c }: Props) {
  const { registrar, mudarCfg } = useHabitos();
  const { dados } = useDados();
  const { lancar } = useDinheiro();
  const aviso = useAviso();
  const router = useRouter();
  const E = economia(g, c);
  const caixas = dados.objetivos.filter(o => o.kind === 'save' && o.status === 'active' && (!o.private || o.created_by === c.eu));
  const [para, setPara] = useState<string | null>(caixas[0]?.id ?? null);
  const alvo = caixas.find(o => o.id === para) ?? caixas[0];
  const guardar = () => {
    if (!E || !alvo) return;
    const v = E.livre,
      d1 = lancar(alvo, v, c.hoje),
      d2 = mudarCfg(g, { saved: num(cfgParar(g).saved) + v });
    aviso(`${brl(v)} em ${alvo.title}`, { desfazer: () => (d1(), d2?.()) });
  };
  return (
    <View className="mb-6">
      {E ? (
        <>
          <Grupo nota={E.livre > 0 ? undefined : 'Tudo o que deixou de gastar já está guardado.'}>
            <Linha titulo="Deixou de gastar" icone={PiggyBank} valor={brl(E.total)} />
            {!caixas.length ? <Linha titulo="Criar um objetivo de juntar dinheiro" icone={Plus} aoTocar={() => router.navigate('/financas')} /> : null}
          </Grupo>
          {alvo && E.livre > 0 ? (
            <>
              {caixas.length > 1 ? (
                <>
                  <Rotulo>Guardar em</Rotulo>
                  <Fichas rotulo="Guardar em" className="mb-3" opcoes={caixas.map(o => [o.id, o.title] as [string, string])} valor={alvo.id} aoTocar={setPara} />
                </>
              ) : null}
              <Botao titulo={`Guardar ${brl(E.livre)}`} icone={PiggyBank} onPress={guardar} className="mb-3" />
            </>
          ) : null}
        </>
      ) : null}
      <Botao
        titulo="Tive uma recaída"
        icone={RotateCcw}
        tipo="contorno"
        onPress={() => aviso('Recomeçar faz parte. A contagem volta a zero hoje.', { desfazer: registrar(g, 1).desfazer })}
      />
    </View>
  );
}

/* ---------- do seu jeito ---------- */
function Marcar({ g, c }: Props) {
  const { marcar } = useHabitos();
  const aviso = useAviso();
  const [dia, setDia] = useState(c.hoje);
  const quando = dia === c.hoje ? 'hoje' : dia === somarDias(c.hoje, -1) ? 'ontem' : curto(dia);
  const feitoHoje = g.kind === 'habit' && c.entradas.some(e => e.goal_id === g.id && e.user_id === c.eu && e.on_day === dia);
  const toque = () => {
    const r = marcar(g, dia);
    if (r.texto) aviso(r.texto, r.desfazer ? { desfazer: r.desfazer } : undefined);
  };
  return (
    <View className="mb-6">
      <TrocarDia dia={dia} aoMudar={setDia} />
      <Botao
        titulo={g.kind === 'habit' ? (feitoHoje ? `Desmarcar ${quando}` : `Marcar ${quando}`) : '+1'}
        icone={g.kind === 'habit' ? Check : Plus}
        tipo={feitoHoje ? 'contorno' : 'principal'}
        onPress={toque}
      />
    </View>
  );
}
function Numero({ g }: Props) {
  const { registrar } = useHabitos();
  const aviso = useAviso();
  const [v, setV] = useState('');
  const [dia, setDia] = useState(hojeStr());
  const [erro, setErro] = useState<string | null>(null);
  const salvar = () => {
    const n = lerNumero(v);
    if (n == null) return setErro(`Escreva o número${g.unit ? `, em ${g.unit}` : ''}, como 80,5.`);
    const { desfazer, n: nt } = registrar(g, n, { dia });
    setV('');
    aviso(`Anotado: ${fmt(n)}${g.unit ? ` ${g.unit}` : ''}${textoDasTarefas(nt)}`, { desfazer });
  };
  return (
    <View className="mb-6">
      <TrocarDia dia={dia} aoMudar={setDia} />
      <Campo
        rotulo={`Quanto está ${dia === hojeStr() ? 'hoje' : 'nesse dia'}${g.unit ? ` (${g.unit})` : ''}`}
        value={v}
        onChangeText={t => (setV(t), setErro(null))}
        mascara="decimal"
        returnKeyType="done"
        onSubmitEditing={salvar}
        erro={erro}
      />
      <Botao titulo="Anotar" onPress={salvar} />
    </View>
  );
}

/* ---------- água ---------- */
function Agua({ g, c }: Props) {
  const { definirDia } = useHabitos();
  const aviso = useAviso();
  const [dia, setDia] = useState(c.hoje);
  const copo = num(g.cfg?.cup) || AGUA.cup,
    cur = aguaDoDia(g, c, dia),
    T = num(g.target);
  const mudar = (d: number) => {
    const novo = Math.max(0, cur + d);
    const desfazer = definirDia(g, novo, dia);
    aviso(d > 0 ? `${ml(novo)} de água${dia === c.hoje ? ' hoje' : ` em ${curto(dia)}`}` : `Tirado um copo · ${ml(novo)}`, { desfazer });
  };
  return (
    <View className="mb-6">
      <TrocarDia dia={dia} aoMudar={setDia} />
      {/* o de hoje já está na capa logo acima: o número só aparece para outro dia */}
      {dia === c.hoje ? <View className="h-2" /> : (
        <Texto estilo="detalhe" tom="suave" className="mb-3 text-center">
          {`${Math.round(cur / copo)} de ${Math.max(1, Math.round(T / copo))} copos`}
        </Texto>
      )}
      <View className="flex-row gap-2">
        <Botao titulo="Tomei um copo" accessibilityLabel={`Tomei um copo de ${ml(copo)}`} icone={Plus} className="flex-1" onPress={() => mudar(copo)} />
        {cur > 0 ? <Botao titulo="Tirar um copo" tipo="contorno" icone={Minus} className="flex-1" onPress={() => mudar(-copo)} /> : null}
      </View>
    </View>
  );
}

/* ---------- humor ---------- */
function Humor({ g, c }: Props) {
  const { definirDia } = useHabitos();
  const aviso = useAviso();
  const [dia, setDia] = useState(c.hoje);
  const e = doDia(g, c, dia),
    v = num(e?.amount),
    tags = String(e?.note || '')
      .split(',')
      .map(x => x.trim())
      .filter(Boolean);
  const escolher = (n: number) => {
    const desfazer = definirDia(g, n, dia, e?.note ?? null);
    aviso(`Humor: ${HUMORES[n - 1][2].toLowerCase()}${dia === c.hoje ? ' hoje' : ` em ${curto(dia)}`}`, { desfazer });
  };
  const tag = (t: string) => {
    if (!v) return;
    const L = tags.includes(t) ? tags.filter(x => x !== t) : [...tags, t];
    definirDia(g, v, dia, L.join(', ') || null);
  };
  return (
    <View className="mb-6">
      <TrocarDia dia={dia} aoMudar={setDia} />
      <View accessibilityRole="radiogroup" accessibilityLabel="Como você está?" className="mb-4 flex-row justify-between">
        {HUMORES.map(([n, , nome]) => (
          <Pressable
            key={n}
            accessibilityRole="radio"
            accessibilityLabel={nome}
            accessibilityState={{ selected: v === n }}
            onPress={() => escolher(n)}
            className={`min-h-[64px] flex-1 items-center justify-center rounded-lg border ${v === n ? 'border-primary bg-accent' : 'border-transparent'}`}>
            <Icone icone={ICONE_HUMOR[n]} tamanho={30} cor={v === n ? 'foreground' : 'muted-foreground'} />
          </Pressable>
        ))}
      </View>
      {v ? (
        <>
          <Rotulo>O que pesou (opcional)</Rotulo>
          <Fichas rotulo="O que pesou" opcoes={PESOU.map(t => [t, t] as [string, string])} valores={tags} aoTocar={tag} />
        </>
      ) : null}
      <Nota>{leituraHumor(g, c)}</Nota>
    </View>
  );
}

/* ---------- sono ---------- */
function Sono({ g, c }: Props) {
  const { registrar, apagarRegistro } = useHabitos();
  const aviso = useAviso();
  const s = sonoDe(g);
  const [dia, setDia] = useState(c.hoje);
  const hoje = doDia(g, c, dia);
  const [bed, setBed] = useState(hoje ? noite(hoje).bed || s.bed : s.bed);
  const [wake, setWake] = useState(hoje ? noite(hoje).wake || s.wake : s.wake);
  const [acordou, setAcordou] = useState(hoje?.info?.a ? String(hoje.info.a) : '');
  /* trocar o dia mostra a noite daquele dia (ou o plano, quando não foi anotada) */
  const trocarDia = (d: string) => {
    const e = doDia(g, c, d);
    setDia(d);
    setBed(e ? noite(e).bed || s.bed : s.bed);
    setWake(e ? noite(e).wake || s.wake : s.wake);
    setAcordou(e?.info?.a ? String(e.info.a) : '');
    setErro(null);
  };
  const [erro, setErro] = useState<{ campo: string; frase: string } | null>(null);
  const ok = (t: string) => /^\d{1,2}:\d{2}$/.test(t);
  const salvar = () => {
    if (!ok(bed) || !ok(wake)) return setErro({ campo: ok(bed) ? 'wake' : 'bed', frase: 'Escreva o horário, como 23:00.' });
    const h = horasDeSono(bed, wake);
    if (h < 1 || h > 16) return setErro({ campo: 'wake', frase: 'Confira os horários: a noite precisa ter de 1 a 16 horas.' });
    const volta = hoje ? apagarRegistro(hoje) : null;
    const { desfazer, n } = registrar(g, h, { note: `${bed}|${wake}`, dia, ...(acordou ? { info: { a: +acordou } } : {}) });
    aviso((noHorario(g, { bed, h }) ? 'Noite no horário' : 'Noite anotada') + textoDasTarefas(n), { desfazer: () => (desfazer(), volta?.()) });
  };
  const dica = dicaSono(g, c);
  return (
    <View className="mb-6">
      <TrocarDia dia={dia} aoMudar={trocarDia} />
      <Rotulo>{hoje ? (dia === c.hoje ? 'A noite de hoje' : 'A noite desse dia') : 'Como foi a noite?'}</Rotulo>
      <View className="flex-row gap-3">
        <View className="flex-1">
          <Campo
            rotulo="Deitou"
            value={bed}
            onChangeText={t => (setBed(t), setErro(null))}
            mascara="hora"
            erro={erro?.campo === 'bed' ? erro.frase : null}
          />
        </View>
        <View className="flex-1">
          <Campo
            rotulo="Acordou"
            value={wake}
            onChangeText={t => (setWake(t), setErro(null))}
            mascara="hora"
            erro={erro?.campo === 'wake' ? erro.frase : null}
          />
        </View>
      </View>
      <Rotulo>Como acordou? (se quiser)</Rotulo>
      <Fichas className="mb-4" rotulo="Como acordou" opcoes={ACORDOU} valor={acordou} aoTocar={v => setAcordou(a => (a === v ? '' : v))} />
      <Botao titulo={hoje ? 'Salvar a noite' : 'Anotar a noite'} onPress={salvar} />
      {dica ? <Nota>{typeof dica === 'string' ? dica : String(dica)}</Nota> : null}
    </View>
  );
}

/* ---------- corrida ---------- */
function Corrida({ g, c }: Props) {
  const { registrar, definirDia } = useHabitos();
  const trocar = (d: string) => setDia(d);
  const aviso = useAviso();
  const [k, setK] = useState('');
  const [t, setT] = useState('');
  const [kc, setKc] = useState('');
  /* o dia esquecido (Strava): as setas levam até 6 dias antes */
  const [dia, setDia] = useState(c.hoje);
  const [erro, setErro] = useState<{ campo: string; frase: string } | null>(null);
  /* o ritmo aparece enquanto a pessoa digita, como no Nike Run Club */
  const kv = num(lerNumero(k)),
    tv = t.trim() ? minutosDaCorrida(t) : 0,
    rv = kv > 0 && tv >= 1 ? ritmo(tv, kv) : '';
  const salvar = () => {
    const d = lerNumero(k),
      min = t.trim() ? Math.round(minutosDaCorrida(t) * 100) / 100 : 0;
    if (!(d != null && d > 0 && d < 300))
      return setErro({
        campo: 'km',
        frase: 'Escreva a distância em km, como 5 ou 5,2.',
      });
    if (t.trim() && !(min >= 1 && min < 1440))
      return setErro({
        campo: 'min',
        frase: 'Escreva o tempo como 32 ou 32:30.',
      });
    /* as kcal do relógio (Gus, 02/11): opcionais; somam com as de outra corrida do mesmo dia e descontam nas calorias da dieta */
    const kn = kc.trim() ? Math.round(num(lerNumero(kc))) : 0;
    if (kc.trim() && !(kn > 0 && kn <= KCAL_GASTA_MAX)) return setErro({ campo: 'kc', frase: 'Escreva as kcal do relógio, como 350 (até 5.000).' });
    const o = c.entradas.find(e => e.goal_id === g.id && e.user_id === c.eu && e.on_day === dia);
    const r = o
      ? {
          desfazer: definirDia(g, Math.round((num(o.amount) + d) * 100) / 100, dia, String(Math.round((num(o.note) + min) * 100) / 100 || '') || null, kn ? { ...(o.info || {}), kc: kcalEscrita(o) + kn } : undefined),
          n: 0,
        }
      : registrar(g, d, { note: min ? String(min) : null, dia, ...(kn ? { info: { kc: kn } } : {}) });
    setK('');
    setT('');
    setKc('');
    aviso(`${km(d)} anotados${dia === c.hoje ? '' : ` em ${curto(dia)}`}${min ? ` · ${ritmo(min, d).replace(' por km', '/km')}` : ''}${textoDasTarefas(r.n)}`, { desfazer: r.desfazer });
  };
  return (
    <View className="mb-6">
      <TrocarDia dia={dia} aoMudar={trocar} />
      <View className="flex-row gap-3">
        <View className="flex-1">
          <Campo
            rotulo="Distância (km)"
            value={k}
            onChangeText={x => (setK(x), setErro(null))}
            mascara="decimal"
            erro={erro?.campo === 'km' ? erro.frase : null}
          />
        </View>
        <View className="flex-1">
          <Campo
            rotulo="Tempo (opcional)"
            placeholder="ex.: 32 min"
            value={t}
            onChangeText={x => (setT(x), setErro(null))}
            mascara="tempo"
            erro={erro?.campo === 'min' ? erro.frase : null}
          />
        </View>
      </View>
      {rv ? (
        <Texto estilo="detalhe" tom="suave" className="-mt-2 mb-4 ml-2" accessibilityLiveRegion="polite">
          {`Ritmo: ${rv}`}
        </Texto>
      ) : null}
      <Campo
        rotulo="Kcal gastas (opcional)"
        placeholder="Do relógio, como 350"
        value={kc}
        onChangeText={x => (setKc(x), setErro(null))}
        keyboardType="number-pad"
        maxLength={5}
        erro={erro?.campo === 'kc' ? erro.frase : null}
      />
      <Botao titulo={dia === c.hoje ? 'Anotar corrida' : `Anotar em ${curto(dia)}`} onPress={salvar} />
      <Texto estilo="detalhe" tom="suave" className="mt-2 px-2">
        As kcal descontam nas calorias de hoje da dieta. Sem elas, o Homya estima pela distância e pelo seu peso.
      </Texto>
    </View>
  );
}

/* as kcal que o relógio ou o aparelho mostrou (Gus, 02/11): opcionais, no dia que já tem o treino, a corrida ou a luta; ficam no
   registro do dia (info.kc) e descontam nas calorias de hoje da dieta. Vazio, a dieta estima pelo peso. No treino, vão no registro
   "@treino" do dia (o mesmo do "Já treinei"), que não muda a contagem dos dias */
function KcalGastas({ g, c, dia, plano }: Props & { dia: string; plano?: string }) {
  const { registrar, mudarRegistro } = useHabitos();
  const aviso = useAviso();
  const E = c.entradas.filter(e => e.goal_id === g.id && e.user_id === c.eu && e.on_day === dia),
    atual = E.reduce((s, e) => s + kcalEscrita(e), 0);
  const [v, setV] = useState('');
  const [erro, setErro] = useState<string | null>(null);
  if (!E.length) return null;
  const salvar = () => {
    const n = Math.round(num(lerNumero(v)));
    if (!v.trim() || n < 0 || n > KCAL_GASTA_MAX) return setErro('Escreva as kcal que o relógio mostrou, como 350 (de 0 a 5.000).');
    const alvo = E.find(e => kcalEscrita(e) > 0) ?? (g.kind === 'gym' ? E.find(e => String(e.note || '').startsWith('@')) : E[0]);
    let desfazer: () => void;
    if (alvo) {
      const antes = alvo.info ?? null;
      mudarRegistro(alvo, { info: { ...(antes || {}), kc: n } });
      desfazer = () => mudarRegistro(alvo, { info: antes });
    } else desfazer = registrar(g, 0, { dia, note: `@${plano || ''}`, info: { kc: n } }).desfazer;
    setV('');
    setErro(null);
    aviso(n ? `${n.toLocaleString('pt-BR')} kcal gastas${dia === c.hoje ? ' hoje' : ` em ${curto(dia)}`}` : 'Kcal gastas tiradas', { desfazer });
  };
  return (
    <View className="mt-6">
      <View className="flex-row items-start gap-3">
        <View className="flex-1">
          <Campo
            rotulo={`Kcal gastas${dia === c.hoje ? ' hoje' : ` em ${curto(dia)}`} (opcional)`}
            placeholder={atual ? `${atual.toLocaleString('pt-BR')} anotadas` : 'Como 350'}
            value={v}
            onChangeText={x => (setV(x), setErro(null))}
            keyboardType="number-pad"
            maxLength={5}
            erro={erro}
          />
        </View>
        <Botao titulo="Salvar" tipo="contorno" className="mt-7" onPress={salvar} />
      </View>
      <Nota>O número do relógio ou do aparelho desconta nas calorias de hoje da dieta. Sem ele, o Homya estima pelo seu peso.</Nota>
    </View>
  );
}

/* ---------- treino: um exercício por vez, as séries de hoje ---------- */
/* na página do exercício (habito/[id]/[ex]): as séries de um exercício só; Salvar volta para o treino */
export function SeriesDoExercicio({ g, c, ex, aoSair }: { g: Habito; c: Ctx; ex: string; aoSair: () => void }) {
  return <Treino g={g} c={c} exFixo={ex} aoSair={aoSair} />;
}

function Treino({ g, c, exFixo, aoSair, aoAbrir, treino }: Props & { exFixo?: string; aoSair?: () => void; aoAbrir?: (ex: string) => void; treino?: string }) {
  const { anotarExercicio, mudarCfg, registrar } = useHabitos();
  const aviso = useAviso();
  const { cores } = useTema();
  /* o treino de hoje: o da tarefa aberta (Registrar treino em "Treino de superiores"), o planejado para o dia, ou outro que a pessoa
     escolhe (treinou o B na terça) */
  const P = planos(g),
    doDia = treinoDoDia(g, c.hoje);
  const [pid, setPid] = useState<string | null>(treino && P.some(p => p.id === treino) ? treino : null);
  const plano = P.find(p => p.id === pid) ?? doDia,
    todos = exercicios(g),
    lista = plano && plano.id !== 'all' ? plano.ex.map(id => todos.find(x => x.id === id)).filter((x): x is { id: string; n: string } => !!x) : todos;
  const [novoEx, setNovoEx] = useState('');
  /* exercício novo no meio do treino (kitgymadd do PWA): entra nos exercícios e no treino aberto */
  const porExercicio = () => {
    const n = novoEx.trim().slice(0, 40);
    if (!n) return;
    const ex = todos.slice();
    let x = ex.find(o => o.n.toLowerCase() === n.toLowerCase());
    if (!x) ex.push((x = { id: Math.random().toString(36).slice(2, 8), n }));
    const plan = (g.cfg?.plan as Plano[] | undefined)?.map(p => (plano && p.id === plano.id && !p.ex.includes(x!.id) ? { ...p, ex: [...p.ex, x!.id].slice(0, 15) } : p));
    const desfazer = mudarCfg(g, { ex: ex.slice(-80), ...(plan ? { plan } : {}) });
    setNovoEx('');
    aviso(`${n} no treino`, { desfazer });
  };
  /* sem anotar exercício (karatê, dança, um treino livre): só marca o dia, como o gymMark do PWA */
  const marcarDia = () => {
    const { desfazer, n } = registrar(g, 0, { note: `@${plano && plano.id !== 'all' ? plano.id : ''}` });
    aviso(`Treino de hoje marcado${textoDasTarefas(n)}`, { desfazer });
  };
  const jaMarcou = treinou(g, c, plano, c.hoje);
  const [ex, setEx0] = useState<string | null>(exFixo ?? null);
  const setEx = (x: string | null) => (x === null && aoSair ? aoSair() : setEx0(x));
  useNoTopo(ex); // o exercício aberto, e a lista de volta, começam no alto
  const [linhas, setLinhas] = useState<LinhaSerie[]>(() =>
    exFixo ? linhasDoExercicio(ultimaVez(g, c, exFixo, c.hoje), todosDoTreino(g, c).find(x => x.ex === exFixo && x.dia === c.hoje), previstoDe(g, exFixo)) : [],
  );
  const [erro, setErro] = useState<{ i: number; campo: 'kg' | 'r'; frase: string } | null>(null);
  /* o esforço (opcional) e a hora da 1ª série marcada: dão o tempo do treino e o "puxado demais" nas análises */
  const [esforco, setEsforco] = useState(() => (exFixo ? esforcoDe(c, todosDoTreino(g, c).find(x => x.ex === exFixo && x.dia === c.hoje)?.id) : ''));
  const [inicioEx, setInicioEx] = useState<string | null>(null);
  /* o descanso entre séries: começa ao marcar uma série feita e fica à vista também na lista */
  const [pausa, setPausa] = useState<{ fim: number; n: string } | null>(null);
  const rest = descanso(g);
  const doDiaDe = (id: string) => todosDoTreino(g, c).find(x => x.ex === id && x.dia === c.hoje);
  const abrir = (id: string) => {
    if (aoAbrir) return aoAbrir(id);
    setEx(id);
    setLinhas(linhasDoExercicio(ultimaVez(g, c, id, c.hoje), doDiaDe(id), previstoDe(g, id)));
    setEsforco(esforcoDe(c, doDiaDe(id)?.id));
    setInicioEx(null);
    setErro(null);
  };
  const muda = (i: number, k: 'kg' | 'r', v: string) => (setLinhas(L => L.map((y, j) => (j === i ? { ...y, [k]: v } : y))), setErro(null));
  const feita = (i: number) => {
    const y = linhas[i];
    setLinhas(L => L.map((z, j) => (j === i ? { ...z, feita: !z.feita } : z)));
    if (!y.feita && !inicioEx) setInicioEx(horaDeAgora());
    if (!y.feita && i < linhas.length - 1) setPausa({ fim: Date.now() + rest * 1000, n: nomeDoExercicio(g, ex!) });
  };
  const salvar = () => {
    const algum = linhas.some(y => y.feita),
      r = lerSeries(linhas, lerNumero, algum ? y => y.feita : undefined);
    if ('erro' in r) return setErro({ i: r.i, campo: r.campo, frase: r.erro });
    const ant = ultimaVez(g, c, ex!, c.hoje),
      rec = recordeDe(g, c, ex!, doDiaDe(ex!)?.id),
      kg = Math.max(0, ...r.s.map(y => y[0]));
    const desfazer = anotarExercicio(g, ex!, c.hoje, r.s, linhas.map(y => y.p), { ...(esforco ? { e: +esforco } : {}), ...(inicioEx ? { i: inicioEx } : {}) });
    aviso(rec > 0 && kg > rec ? `Recorde: ${nomeDoExercicio(g, ex!)}, ${fmt(kg)} kg` : ant && kg > ant.kg ? `Novo peso: +${fmt(kg - ant.kg)} kg` : 'Anotado', { desfazer });
    setEx(null);
  };
  const barra = pausa ? <Descanso p={pausa} total={rest} aoFim={() => setPausa(null)} aoSomar={s => setPausa(x => (x ? { ...x, fim: Math.min(x.fim + s * 1000, Date.now() + 600000) } : x))} /> : null;
  if (ex) {
    const u = ultimaVez(g, c, ex, c.hoje),
      sug = !linhas.every(y => y.feita) ? sugestaoCarga(u) : null,
      E = evolucao(g, c, ex);
    return (
      <View className="mb-6">
        {barra}
        <Rotulo>{`${exFixo ? 'Séries de hoje' : nomeDoExercicio(g, ex)}${previstoDe(g, ex) ? ` · ${textoPrevisto(previstoDe(g, ex)!)} previsto` : ''}`}</Rotulo>
        {sug ? (
          <View className="mb-3 flex-row items-center gap-2 px-2">
            <Texto estilo="detalhe" tom="suave" className="flex-1">{`Da última vez você fez tudo: ${sug.txt}.`}</Texto>
            <Pressable
              accessibilityRole="button"
              onPress={() => setLinhas(L => L.map(y => (sug.kg ? { ...y, kg: fmt(num(lerNumero(y.kg || '0')) + sug.kg) } : { ...y, r: String(y.p + 1) })))}
              className="min-h-toque justify-center px-2">
              <Texto estilo="botao" tom="destaque">
                Usar
              </Texto>
            </Pressable>
          </View>
        ) : null}
        <Grupo nota="Toque no círculo ao terminar cada série: o descanso começa sozinho. Sem marcar nenhuma, Salvar anota todas.">
          <View className="flex-row items-center gap-2 py-2 pl-14 pr-4" importantForAccessibility="no-hide-descendants">
            <Texto estilo="detalhe" tom="suave" className="w-6">
              {' '}
            </Texto>
            <Texto estilo="detalhe" tom="suave" className="flex-1">
              {u ? 'Última' : ''}
            </Texto>
            <Texto estilo="detalhe" tom="suave" className="w-20 text-center">
              kg
            </Texto>
            <Texto estilo="detalhe" tom="suave" className="w-16 text-center" numberOfLines={1} adjustsFontSizeToFit>
              Repetições
            </Texto>
          </View>
          {linhas.map((y, i) => {
            const pv = u?.s[i];
            return (
              <View key={i} className="min-h-toque flex-row items-center gap-2 py-1 pl-2 pr-4">
                <Pressable
                  accessibilityRole="checkbox"
                  accessibilityState={{ checked: y.feita }}
                  accessibilityLabel={`Série ${i + 1} feita`}
                  onPress={() => feita(i)}
                  className="h-11 w-11 items-center justify-center">
                  <View className={cn('h-[24px] w-[24px] items-center justify-center rounded-full border-2', y.feita ? 'border-success bg-success' : 'border-input')}>
                    {y.feita ? <Icone icone={Check} tamanho={14} cor="background" /> : null}
                  </View>
                </Pressable>
                <Texto estilo="detalhe" className="w-6">
                  {String(i + 1)}
                </Texto>
                <Texto estilo="detalhe" tom="suave" className="flex-1" accessibilityLabel={`Última vez: ${pv ? `${pv.kg ? `${fmt(pv.kg)} kg, ` : ''}${pv.r} repetições` : 'nada'}`}>
                  {pv ? `${pv.kg ? `${fmt(pv.kg)}×` : ''}${pv.r}` : '—'}
                </Texto>
                <CampoSerie valor={y.kg} aoMudar={v => muda(i, 'kg', v)} rotulo={`Peso da série ${i + 1} (kg)`} decimal erro={erro?.i === i && erro.campo === 'kg'} largo />
                <CampoSerie valor={y.r} aoMudar={v => muda(i, 'r', v)} rotulo={`Repetições da série ${i + 1}`} erro={erro?.i === i && erro.campo === 'r'} />
              </View>
            );
          })}
          <View className="min-h-toque flex-row items-center justify-between px-4">
            {linhas.length < 12 ? (
              <Pressable
                accessibilityRole="button"
                onPress={() => setLinhas(L => [...L, { ...(L[L.length - 1] || { kg: '', r: '10', p: 10 }), feita: false }])}
                className="min-h-toque flex-row items-center gap-1">
                <Icone icone={Plus} tamanho={16} cor="destaque" />
                <Texto estilo="detalhe" tom="destaque">
                  Adicionar série
                </Texto>
              </Pressable>
            ) : (
              <View />
            )}
            {linhas.length > 1 ? (
              <Pressable accessibilityRole="button" onPress={() => setLinhas(L => L.slice(0, -1))} className="min-h-toque justify-center">
                <Texto estilo="detalhe" tom="suave">
                  Tirar a última
                </Texto>
              </Pressable>
            ) : null}
          </View>
        </Grupo>
        {erro ? (
          <Texto estilo="detalhe" tom="atrasado" className="-mt-4 mb-4 ml-2" accessibilityLiveRegion="polite">
            {`Série ${erro.i + 1}: ${erro.frase}`}
          </Texto>
        ) : null}
        <Rotulo>Esforço (se quiser)</Rotulo>
        <Fichas className="mb-4" rotulo="Esforço" opcoes={ESFORCOS} valor={esforco} aoTocar={v => setEsforco(a => (a === v ? '' : v))} />
        <View className="mb-5">
          <Segmentado rotulo="Descanso entre séries" opcoes={DESCANSOS.map(([v, l]) => [String(v), l] as [string, string])} valor={String(rest)} aoMudar={v => mudarCfg(g, { rest: +v })} />
        </View>
        <View className="mb-6 flex-row gap-2">
          {exFixo ? null : <Botao titulo="Voltar" tipo="contorno" className="flex-1" onPress={() => setEx(null)} />}
          <Botao titulo="Salvar" className="flex-1" onPress={salvar} />
        </View>
        {E.pontos.length > 1 ? (
          <PreviaPlus titulo="A evolução do peso" motivo="O gráfico da evolução de cada exercício é do Homya Plus.">
            <Evolucao g={g} c={c} ex={ex} />
          </PreviaPlus>
        ) : null}
      </View>
    );
  }
  return (
    <>
      {barra}
      {P.length > 1 ? (
        <Fichas
          rotulo="Treino de hoje"
          className="mb-4"
          opcoes={P.map(p => [p.id, p.n] as [string, string])}
          valor={plano?.id ?? null}
          aoTocar={v => setPid(v)}
        />
      ) : null}
      <Grupo rotulo={plano && plano.id !== 'all' ? `Hoje: ${plano.n}` : 'Exercícios'} nota="Toque num exercício para anotar as séries de hoje.">
        {lista.map(x => {
          const hj = doDiaDe(x.id);
          const u = ultimaVez(g, c, x.id);
          const pv = previstoDe(g, x.id);
          const feito = hj ? `hoje: ${series(hj)}` : u ? `última: ${series(u)}` : '';
          return (
            <Linha
              key={x.id}
              titulo={x.n}
              detalhe={[pv ? `${textoPrevisto(pv)} previsto` : '', feito].filter(Boolean).join(' · ') || undefined}
              direita={hj ? <Icone icone={Check} cor="success" /> : undefined}
              aoTocar={() => abrir(x.id)}
            />
          );
        })}
        <View className="min-h-toque flex-row items-center gap-2 px-4 py-2">
          <EntradaDeTexto
            value={novoEx}
            onChangeText={setNovoEx}
            onSubmitEditing={porExercicio}
            accessibilityLabel="Exercício novo"
            placeholder="Exercício novo"
            placeholderTextColor={cores.exemplo}
            maxLength={40}
            className="min-h-[44px] flex-1 font-regular text-campo text-foreground outline-none"
          />
          <Pressable accessibilityRole="button" accessibilityLabel="Pôr o exercício no treino" onPress={porExercicio} className="min-h-toque min-w-toque items-center justify-center">
            <Icone icone={Plus} tamanho={20} cor={novoEx.trim() ? 'destaque' : 'muted-foreground'} />
          </Pressable>
        </View>
      </Grupo>
      {jaMarcou ? null : <Botao titulo="Já treinei, marcar o dia" tipo="contorno" icone={Check} className="mb-6" onPress={marcarDia} />}
      <KcalGastas g={g} c={c} dia={c.hoje} plano={plano && plano.id !== 'all' ? plano.id : ''} />
    </>
  );
}
/* o campo pequeno da série: peso ou repetições, com a letra de 17 px (o iPhone não dá zoom) */
function CampoSerie({ valor, aoMudar, rotulo, decimal, erro, largo }: { valor: string; aoMudar: (v: string) => void; rotulo: string; decimal?: boolean; erro?: boolean; largo?: boolean }) {
  const { cores } = useTema();
  return (
    <EntradaDeTexto
      value={valor}
      onChangeText={aoMudar}
      accessibilityLabel={rotulo}
      keyboardType={decimal ? 'decimal-pad' : 'number-pad'}
      maxLength={decimal ? 5 : 3}
      placeholder="0"
      placeholderTextColor={cores.exemplo}
      selectTextOnFocus
      className={cn(
        'min-h-[44px] rounded-full border bg-card px-2 text-center font-regular text-campo text-foreground outline-none',
        largo ? 'w-20' : 'w-16',
        erro ? 'border-destructive' : 'border-input focus:border-ring',
      )}
    />
  );
}
/* a barra do descanso: o tempo que falta e "Pular"; no fim, vibra e avisa */
function Descanso({ p, total, aoFim, aoSomar }: { p: { fim: number; n: string }; total: number; aoFim: () => void; aoSomar: (s: number) => void }) {
  const aviso = useAviso();
  const [falta, setFalta] = useState(() => Math.max(0, Math.ceil((p.fim - Date.now()) / 1000)));
  /* com o +30 s o descanso fica maior que o escolhido: a barra conta do maior */
  const [maior, setMaior] = useState(total);
  useEffect(() => {
    const t = setInterval(() => {
      const s = Math.max(0, Math.ceil((p.fim - Date.now()) / 1000));
      setFalta(s);
      setMaior(m => Math.max(m, s));
      if (s <= 0) {
        clearInterval(t);
        Vibration.vibrate([0, 200, 100, 200]);
        aviso('Descanso acabou: hora da próxima série');
        aoFim();
      }
    }, 250);
    return () => clearInterval(t);
  }, [p.fim]); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <View className="mb-5 overflow-hidden rounded-[20px] bg-card px-4 py-3" accessibilityLiveRegion="polite">
      <FioDoAlto />
      <View className="mb-2 flex-row items-center">
        <Icone icone={Timer} tamanho={18} cor="destaque" />
        <Texto className="ml-2 flex-1" numberOfLines={1}>{`Descanso · ${p.n}`}</Texto>
        <Texto estilo="botao" className="tabular-nums">
          {relogio(falta)}
        </Texto>
        <Pressable accessibilityRole="button" accessibilityLabel="Mais 30 segundos de descanso" onPress={() => aoSomar(30)} className="ml-3 min-h-toque justify-center">
          <Texto estilo="botao" tom="destaque">
            +30 s
          </Texto>
        </Pressable>
        <Pressable accessibilityRole="button" accessibilityLabel="Pular o descanso" onPress={aoFim} className="ml-3 min-h-toque justify-center">
          <Texto estilo="botao" tom="destaque">
            Pular
          </Texto>
        </Pressable>
      </View>
      <Barra pct={1 - falta / maior} rotulo="Descanso" />
    </View>
  );
}
/* a evolução do exercício, como no Hevy: o maior peso de cada treino (sem peso, as repetições) e o recorde */
function Evolucao({ g, c, ex }: { g: Habito; c: Ctx; ex: string }) {
  const E = evolucao(g, c, ex),
    rec = recordeDe(g, c, ex),
    un = E.comPeso ? 'kg' : 'repetições';
  const itens = E.pontos.map(x => ({ rotulo: curto(x.dia).replace(/\s.*$/, ''), v: x.v, dica: `${curto(x.dia)}: ${fmt(x.v)} ${un}` }));
  return (
    <View className="mb-6">
      <Rotulo>Evolução</Rotulo>
      <View className="overflow-hidden rounded-[20px] bg-card p-4">
        <FioDoAlto />
        <Texto estilo="detalhe" tom="suave" className="mb-3">
          {E.comPeso ? `Recorde: ${fmt(rec)} kg` : `Melhor: ${fmt(Math.max(...E.pontos.map(x => x.v)))} repetições`}
        </Texto>
        <Barras itens={itens} rotulo={E.comPeso ? 'Maior peso por treino' : 'Repetições por treino'} />
      </View>
    </View>
  );
}

/* ---------- estudo ---------- */
function Estudo({ g, c }: Props) {
  const { registrar, mudarRegistro } = useHabitos();
  const aviso = useAviso();
  const pomo = usePomodoro();
  const x = cfgDe(g, ESTUDO),
    vez = daVez(g, c, x),
    deHj = deHoje(x, c.hoje);
  const [sid, setSid] = useState<string>(vez?.id || deHj[0]?.id || x.subj[0]?.id || '');
  const [min, setMin] = useState(String(x.focus || 25));
  const [outro, setOutro] = useState(!['25', '50', '60', '90'].includes(String(x.focus || 25)));
  const [erro, setErro] = useState<string | null>(null);
  /* depois do pomodoro: o registro que acabou de entrar, para o "Como foi" anotar nele */
  const [comoFoi, setComoFoi] = useState<{ e: Entrada; n: string; m: number } | null>(null);
  const nome = (id: string) => x.subj.find(s => s.id === id)?.n || 'estudo';
  const salvar = () => {
    const m = Math.round(num(lerNumero(min)));
    if (!(m >= 1 && m <= 600)) return setErro('Escreva quantos minutos, de 1 a 600.');
    const { desfazer, n } = registrar(g, m, { note: sid || null });
    aviso(`${hmEstudo(m)} de ${nome(sid)}${textoDasTarefas(n)}`, { desfazer });
  };
  /* parar soma os minutos de foco no dia em que o pomodoro começou e abre o "Como foi" */
  const pararPomodoro = () => {
    const r = pararPomodoroAgora();
    if (!r) return;
    if (r.minutos < 1) return aviso('Pomodoro parado');
    const { e, n } = registrar(g, r.minutos, { dia: r.dia, note: r.sid || null });
    if (e) setComoFoi({ e, n: nome(r.sid), m: r.minutos });
    aviso(`${hmEstudo(r.minutos)} de estudo somados${textoDasTarefas(n)}`);
  };
  /* o esquecido para sozinho depois de 4 horas, com o que contou */
  const acabou = !!pomo && pomo.gid === g.id && estadoPomodoro(pomo).acabou;
  useEffect(() => {
    if (acabou) pararPomodoro();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [acabou]);

  if (comoFoi) return <ComoFoi {...comoFoi} aoFim={info => (info && mudarRegistro(comoFoi.e, { info: { ...(comoFoi.e.info || {}), ...info } }), setComoFoi(null))} />;
  if (pomo && pomo.gid === g.id) return <PomodoroAgora p={pomo} n={nome(pomo.sid)} hoje={hmEstudo(minutosHoje(g, c, pomo.sid) + estadoPomodoro(pomo).minutosDeFoco)} aoParar={pararPomodoro} />;
  return (
    <View className="mb-6">
      {vez ? <Nota>{`Pelo ciclo, a vez é de ${vez.n}.`}</Nota> : null}
      {x.subj.length ? (
        <>
          <Rotulo>Matéria</Rotulo>
          <Fichas className="mb-4" rotulo="Matéria" opcoes={x.subj.map(s => [s.id, s.n] as [string, string])} valor={sid} aoTocar={setSid} />
        </>
      ) : null}
      {/* o pomodoro: foco e pausa contados pelo Homya, como no Forest e no Focus To-Do */}
      <Botao
        titulo="Começar pomodoro"
        icone={Play}
        onPress={() => (pomo ? aviso('Já tem um pomodoro contando. Pare aquele antes.') : começarPomodoro(g.id, sid, nome(sid), num(x.focus) || 25, num(x.pause) || 5))}
      />
      <Texto estilo="detalhe" tom="suave" className="mb-6 mt-2 px-2">
        {`${num(x.focus) || 25} min de foco e ${num(x.pause) || 5} de pausa. Pode fechar o app: o tempo continua contando.`}
      </Texto>
      <Rotulo>Ou anote quanto estudou</Rotulo>
      <Fichas
        className="mb-3"
        rotulo="Quanto tempo"
        opcoes={[
          ['25', '25 min'],
          ['50', '50 min'],
          ['60', '1 h'],
          ['90', '1h30'],
          ['outro', 'Outro'],
        ]}
        valor={outro ? 'outro' : min}
        aoTocar={v => (setOutro(v === 'outro'), v !== 'outro' && setMin(v), setErro(null))}
      />
      {/* o campo de minutos só abre em "Outro" (kitSegFree do PWA): as fichas já dizem o tempo */}
      {outro ? <Campo rotulo="Minutos" value={min} onChangeText={t => (setMin(t), setErro(null))} keyboardType="number-pad" erro={erro} autoFocus /> : null}
      <Botao titulo="Adicionar tempo" tipo="contorno" onPress={salvar} />
    </View>
  );
}

/* a hora de agora, "HH:MM" */
const horaDeAgora = () => {
  const d = new Date();
  return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
};

/* os minutos de estudo de hoje na matéria (o que já entrou no hábito) */
const minutosHoje = (g: Habito, c: Ctx, sid: string) =>
  c.entradas.filter(e => e.goal_id === g.id && e.user_id === c.eu && e.on_day === c.hoje && e.note === sid).reduce((s, e) => s + num(e.amount), 0);

/* o pomodoro contando: o anel da fase, o relógio, pausar, pular a pausa e parar */
function PomodoroAgora({ p, n, hoje, aoParar }: { p: Pomodoro; n: string; hoje: string; aoParar: () => void }) {
  const e = estadoPomodoro(p),
    total = (e.foco ? p.f : p.p) * 60;
  return (
    <View className="mb-6 items-center">
      <Texto estilo="rotulo" tom="suave" className="mb-4">{`${e.foco ? 'Foco' : 'Pausa'} · ${n}`}</Texto>
      <Anel pct={1 - e.resta / total} meio={relogio(e.resta)} rotulo={`${e.foco ? 'Foco' : 'Pausa'}: faltam ${relogio(e.resta)}`} tamanho={200} />
      <Texto estilo="detalhe" tom="suave" className="mb-1 mt-4">
        {p.paused ? 'Pausado: o tempo não conta até você continuar.' : e.foco ? `Ciclo ${e.ciclo}` : 'Respire, alongue, beba água.'}
      </Texto>
      <Texto estilo="detalhe" tom="suave" className="mb-6">{`${hoje} de ${n} hoje`}</Texto>
      {!e.foco && !p.paused ? <Botao titulo="Pular a pausa" tipo="texto" className="mb-2" onPress={pularPausa} /> : null}
      <View className="w-full flex-row gap-3">
        <Botao className="flex-1" titulo={p.paused ? 'Continuar' : 'Pausar'} tipo="contorno" icone={p.paused ? Play : Pause} onPress={pausarOuContinuar} />
        <Botao className="flex-1" titulo="Parar e salvar" onPress={aoParar} />
      </View>
    </View>
  );
}

/* "Como foi" (studyend do PWA): o assunto e as questões, os dois opcionais; Pular fecha sem anotar */
function ComoFoi({ n, m, aoFim }: { n: string; m: number; aoFim: (info: { r?: string[]; q?: number; a?: number } | null) => void }) {
  const [assunto, setAssunto] = useState('');
  const [fiz, setFiz] = useState('');
  const [certas, setCertas] = useState('');
  const [erro, setErro] = useState<{ campo: 'q' | 'a'; frase: string } | null>(null);
  const salvar = () => {
    const q = Math.round(num(lerNumero(fiz))),
      a = Math.round(num(lerNumero(certas))),
      t = assunto.replace(/\s+/g, ' ').trim().slice(0, 40);
    if (fiz && !(q >= 1 && q <= 500)) return setErro({ campo: 'q', frase: 'Escreva quantas questões você fez, de 1 a 500.' });
    if (certas && !fiz) return setErro({ campo: 'q', frase: 'Escreva quantas questões você fez.' });
    if (fiz && !certas) return setErro({ campo: 'a', frase: 'Escreva quantas você acertou (0 se nenhuma).' });
    if (fiz && !(a >= 0 && a <= q)) return setErro({ campo: 'a', frase: `Os acertos vão de 0 a ${q}, as questões que você fez.` });
    aoFim(t || fiz ? { ...(t ? { r: [t] } : {}), ...(fiz ? { q, a } : {}) } : null);
  };
  return (
    <View className="mb-6">
      <Texto estilo="chamada" className="mb-1 px-2">Como foi</Texto>
      <Texto estilo="detalhe" tom="suave" className="mb-4 px-2">{`${n} · ${hmEstudo(m)}. Os dois são opcionais.`}</Texto>
      <Campo rotulo="Assunto" value={assunto} onChangeText={setAssunto} placeholder="Frações" maxLength={40} />
      <View className="flex-row gap-3">
        <View className="flex-1">
          <Campo rotulo="Questões feitas" value={fiz} onChangeText={t => (setFiz(t), setErro(null))} keyboardType="number-pad" placeholder="10" erro={erro?.campo === 'q' ? erro.frase : null} />
        </View>
        <View className="flex-1">
          <Campo rotulo="Acertei" value={certas} onChangeText={t => (setCertas(t), setErro(null))} keyboardType="number-pad" placeholder="8" erro={erro?.campo === 'a' ? erro.frase : null} />
        </View>
      </View>
      <Botao titulo="Salvar" onPress={salvar} />
      <Botao titulo="Pular" tipo="texto" className="mt-2" onPress={() => aoFim(null)} />
    </View>
  );
}

/* ---------- respirar e meditar ---------- */
function Calma({ g, c, aoRespirar }: Props & { aoRespirar?: () => void }) {
  const { definirDia } = useHabitos();
  const aviso = useAviso();
  const [dia, setDia] = useState(c.hoje);
  const x = cfgCalma(g),
    n = num(doDia(g, c, dia)?.amount);
  return (
    <View className="mb-6 gap-2">
      <TrocarDia dia={dia} aoMudar={setDia} />
      {aoRespirar && dia === c.hoje ? <Botao titulo={`Começar · ${x.min} min`} icone={Play} onPress={aoRespirar} /> : null}
      <Botao titulo="Já fiz, marcar" tipo="contorno" icone={Check} onPress={() => aviso('Sessão anotada', { desfazer: definirDia(g, n + 1, dia) })} />
    </View>
  );
}

/* ---------- luta ---------- */
function Luta({ g, c, aoLutar }: Props & { aoLutar?: () => void }) {
  const { definirDia } = useHabitos();
  const aviso = useAviso();
  const [dia, setDia] = useState(c.hoje);
  const x = cfgLuta(g),
    n = num(doDia(g, c, dia)?.amount);
  return (
    <View className="mb-6 gap-2">
      <TrocarDia dia={dia} aoMudar={setDia} />
      <Nota>{`${lutaTexto(x)}, ${x.rest} s de descanso`}</Nota>
      {aoLutar && dia === c.hoje ? <Botao titulo="Começar o treino" icone={Play} onPress={aoLutar} /> : null}
      <Botao titulo="Já treinei, marcar" tipo="contorno" icone={Check} onPress={() => aviso('Treino anotado', { desfazer: definirDia(g, n + 1, dia) })} />
      <KcalGastas g={g} c={c} dia={dia} />
    </View>
  );
}

/* ---------- leitura ---------- */
function Leitura({ g, c }: Props) {
  const { registrar, definirDia, mudarCfg } = useHabitos();
  const aviso = useAviso();
  const b = livroAtual(g);
  const [modo, setModo] = useState<'p' | 'n'>(b ? 'p' : 'n');
  const [v, setV] = useState('');
  const [erro, setErro] = useState<string | null>(null);
  const [novo, setNovo] = useState<{ t: string; n: string; at: string } | null>(null);
  const [dia, setDia] = useState(c.hoje);
  const pv = previsao(g, c);
  const salvar = () => {
    const f = { b: b?.id ?? null, mode: b ? modo : ('n' as const), pg: v, n: v };
    const e = erroDoRegistro(g, f);
    if (e) return setErro(e);
    const n = paginasDoRegistro(g, f),
      note = b ? b.id : null,
      o = c.entradas.find(x => x.goal_id === g.id && x.user_id === c.eu && x.on_day === dia && (x.note || null) === note);
    const r = o ? { desfazer: definirDia(g, num(o.amount) + n, dia, o.note), n: 0 } : registrar(g, n, { note, dia }),
      volta = r.desfazer;
    const dep = livrosDepois(g, f, dia),
      voltaCfg = b ? mudarCfg(g, cfgDosLivros(g, dep.books, (g.cfg?.cur as string) ?? null)) : null;
    setV('');
    aviso((dep.fim && b ? `Você terminou ${b.t}!` : `${paginas(n)} anotadas`) + textoDasTarefas(r.n), { desfazer: () => (volta(), voltaCfg?.()) });
  };
  const salvarLivro = () => {
    if (!novo) return;
    const t = novo.t.trim().slice(0, 80),
      n = Math.round(num(lerNumero(novo.n))),
      at = Math.round(num(lerNumero(novo.at)));
    if (!t) return setErro('Escreva o nome do livro.');
    if (n && at > n) return setErro('A página atual passa do total do livro.');
    const nb = { id: Math.random().toString(36).slice(2, 8), t, ...(n > 0 ? { n } : {}), at: Math.max(0, at) };
    const desfazer = mudarCfg(g, cfgDosLivros(g, [...livros(g), nb], nb.id));
    setNovo(null);
    setModo('p');
    aviso(`${t}: bom começo!`, { desfazer });
  };
  if (novo)
    return (
      <View className="mb-6">
        <Campo rotulo="Nome do livro" value={novo.t} onChangeText={t => (setNovo({ ...novo, t }), setErro(null))} placeholder="Ex.: Dom Casmurro" erro={erro} />
        <View className="flex-row gap-3">
          <View className="flex-1">
            <Campo rotulo="Páginas do livro" value={novo.n} onChangeText={t => setNovo({ ...novo, n: t })} keyboardType="number-pad" placeholder="256" />
          </View>
          <View className="flex-1">
            <Campo rotulo="Está na página" value={novo.at} onChangeText={t => setNovo({ ...novo, at: t })} keyboardType="number-pad" placeholder="0" />
          </View>
        </View>
        <View className="flex-row gap-2">
          <Botao titulo="Voltar" tipo="contorno" className="flex-1" onPress={() => setNovo(null)} />
          <Botao titulo="Começar a ler" className="flex-1" onPress={salvarLivro} />
        </View>
      </View>
    );
  return (
    <View className="mb-6">
      <TrocarDia dia={dia} aoMudar={setDia} />
      {b ? (
        <Nota>{`${b.t} · página ${fmt(b.at || 0)}${b.n ? ` de ${fmt(b.n)}` : ''}${pv ? `. No seu ritmo, você termina em uns ${pv.dias} dia${pv.dias === 1 ? '' : 's'}.` : ''}`}</Nota>
      ) : null}
      {b ? (
        <View className="mb-4">
          <Segmentado
            rotulo="Como anotar"
            opcoes={[
              ['p', 'Página onde parei'],
              ['n', 'Páginas lidas'],
            ]}
            valor={modo}
            aoMudar={setModo}
          />
        </View>
      ) : null}
      <Campo rotulo={b && modo === 'p' ? 'Parei na página' : 'Quantas páginas leu'} placeholder={b && modo === 'p' && b.at ? `a última foi a ${fmt(b.at)}` : undefined} value={v} onChangeText={t => (setV(t), setErro(null))} keyboardType="number-pad" erro={erro} />
      <Botao titulo="Anotar leitura" onPress={salvar} />
      <Botao titulo={b ? 'Começar outro livro' : 'Qual livro você está lendo?'} tipo="texto" className="mt-2" onPress={() => setNovo({ t: '', n: '', at: '' })} />
    </View>
  );
}

/* ---------- ciclo ---------- */
function Ciclo({ g, c }: Props) {
  const { definirDia, apagarRegistro } = useHabitos();
  const aviso = useAviso();
  const [dia, setDia] = useState(c.hoje);
  const e = diaDoCiclo(g, c, dia),
    fl = String(Math.round(num(e?.amount))),
    info = (e?.info || {}) as Record<string, any>,
    sym: string[] = info.s || [];
  const I = infoCiclo(g, c);
  const por = (amount: number, inf: Record<string, any> | null) => {
    const limpa = limparInfo(inf);
    if (!amount && !limpa) return e ? apagarRegistro(e) : () => {};
    return definirDia(g, amount, dia, null, limpa);
  };
  return (
    <View className="mb-6">
      <TrocarDia dia={dia} aoMudar={setDia} />
      <Rotulo>Menstruação</Rotulo>
      <View className="mb-4">
        <Segmentado
          rotulo="Fluxo"
          opcoes={FLUXOS as [string, string][]}
          valor={fl}
          aoMudar={v => aviso(`${dia === c.hoje ? 'Hoje' : curto(dia)} salvo`, { desfazer: por(Number(v), info) })}
        />
      </View>
      <Rotulo>Sintomas</Rotulo>
      <Fichas
        className="mb-4"
        rotulo="Sintomas"
        opcoes={listaDeSintomas(g)}
        valores={sym}
        aoTocar={k => por(num(e?.amount), { ...info, s: sym.includes(k) ? sym.filter(x => x !== k) : [...sym, k].slice(0, 20) })}
      />
      <Nota>{`${I.phase ? I.phase + '. ' : ''}${AVISO_CICLO}`}</Nota>
    </View>
  );
}

/* ---------- dieta: as kcal de hoje, as refeições, quanto custa no período e pôr na lista ---------- */
function Dieta({ g, c, parte }: Props & { parte?: 'hoje' | 'plano' }) {
  const { definirDia } = useHabitos();
  const { dados } = useDados();
  const { anotarItem } = useCompras();
  const aviso = useAviso();
  const cf = cfgDieta(g),
    on = diaDeDieta(cf, c.hoje),
    d = feitas(g, c);
  const [per, setPer] = useState<PeriodoDieta>(cf.per);
  const [aberto, setAberto] = useState<string | null>(null);
  const alternar = (id: string, n: string) => {
    const L = d.includes(id) ? d.filter(x => x !== id) : [...d, id];
    const desfazer = definirDia(g, L.length, c.hoje, null, infoDoDia(L, extras(g, c)));
    aviso(d.includes(id) ? `Refeição desmarcada: ${n}` : `Refeição marcada: ${n}`, { desfazer });
  };
  const porNaLista = () => {
    const P = planoDaLista(cf, per, c.precos || [], dados.compras, new Set(dados.frequentes.filter(f => (f as { stock?: number }).stock === 2).map(f => chaveProduto(f.title))));
    const volta = P.add.map(x => anotarItem(`${x.title}`, x.quantity).desfazer).filter(Boolean) as (() => void)[];
    aviso(avisoDoPlano(P), volta.length ? { desfazer: () => volta.forEach(f => f()) } : undefined);
  };
  const S0 = somaDaDieta(cf, per, c.precos || []),
    pw = PERIODOS_DIETA[per][2],
    pesa = S0.bud && S0.tot > S0.bud && S0.L[0]?.cost ? S0.L[0] : null;
  return (
    <View className={parte === 'hoje' ? undefined : 'mb-6'}>
      {/* a Dieta que nasceu de uma meta, ainda sem alimentos: o convite para montar o plano, no lugar das kcal */}
      {planoVazio(g) ? (
        <Nota>Seu plano ainda está vazio. Toque em Editar, no alto, e escreva o que come em cada refeição: o Homya calcula as kcal, o preço e o que comprar.</Nota>
      ) : parte !== 'plano' && on ? (
        <KcalDeHoje g={g} c={c} />
      ) : null}
      {parte === 'plano' ? null : on ? (
        <Grupo rotulo="Refeições de hoje" nota="Marque o que comeu. Com horário, a refeição também aparece no Hoje.">
          {cf.meals.map(m => (
            <LinhaItem
              key={m.id}
              titulo={m.n}
              detalhe={[m.at ? hora(m.at) : '', alimentosTexto(m)].filter(Boolean)}
              feito={d.includes(m.id)}
              aoConcluir={() => alternar(m.id, m.n)}
              aoDesmarcar={() => alternar(m.id, m.n)}
              rotuloConcluir={`Marcar ${m.n}`}
            />
          ))}
        </Grupo>
      ) : (
        <Nota>Hoje é dia livre na dieta.</Nota>
      )}
      {parte === 'plano' ? null : <ForaDoPlano g={g} c={c} />}
      {parte !== 'hoje' && S0.L.length ? (
        <>
          <View className="mb-4">
            <Segmentado rotulo="Período" opcoes={OPCOES_PERIODO_DIETA} valor={per} aoMudar={(v: PeriodoDieta) => (setPer(v), setAberto(null))} />
          </View>
          <View className="mb-6 overflow-hidden rounded-[20px] bg-card p-4">
            <FioDoAlto />
            <Texto estilo="detalhe" tom="suave">{`Estimativa ${pw.replace(/^na /, 'da ').replace(/^no /, 'do ')}`}</Texto>
            <Texto estilo="numero" className="mb-2">
              {brl(S0.tot)}
            </Texto>
            {S0.bud ? <Barra pct={S0.tot / S0.bud} rotulo={`Limite: ${Math.round((S0.tot / S0.bud) * 100)}%`} cor="grafico-2" /> : null}
            <Texto estilo="detalhe" tom="suave" className="mt-2">
              {S0.bud ? `Limite ${brl(S0.bud)} · ` : 'Sem limite: ponha um em Editar'}
              {S0.bud ? <Texto estilo="detalhe" tom={S0.tot > S0.bud ? 'atrasado' : 'suave'}>{S0.tot > S0.bud ? `${brl(S0.tot - S0.bud)} acima` : `ainda sobra ${brl(S0.bud - S0.tot)}`}</Texto> : null}
              {S0.none ? ` · ${S0.none} sem preço` : ''}
            </Texto>
          </View>
          {pesa ? <Nota>{`O que mais pesa: ${pesa.n.toLowerCase()}, ${Math.round(((pesa.cost || 0) / S0.tot) * 100)}% ${pw.replace(/^na /, 'da ').replace(/^no /, 'do ')}. Toque nele para ver uma troca mais barata.`}</Nota> : null}
          <Grupo
            rotulo={`O que comprar ${pw}`}
            nota={`Preço da última compra, o mesmo da Lista de Compras${cf.ppl > 1 ? `, para ${cf.ppl} pessoas` : ''}. O valor é o que você come; o que sobra do pacote fica para o próximo período.`}>
            {S0.L.map(x => {
              const T = aberto === x.key ? trocas(x.fd, c.precos || [], per, cf.ppl) : [];
              return (
                <View key={x.key}>
                  <Linha
                    titulo={x.n}
                    detalhe={[
                      quantoTexto(x.dim, x.amt, x.n),
                      x.cost == null ? 'sem preço' : x.pack ? `compra ${x.pack.t}` : x.pr?.src === 'you' ? 'seu preço' : `${brl(x.pr!.up)}/${BASE_DIETA[x.dim]}`,
                    ].join(' · ')}
                    valor={x.cost == null ? '—' : brl(x.cost)}
                    aoTocar={() => setAberto(aberto === x.key ? null : x.key)}
                  />
                  {aberto === x.key ? (
                    <Texto estilo="detalhe" tom="suave" className="px-4 pb-3" accessibilityLiveRegion="polite">
                      {T.length
                        ? `Troca mais barata, com a mesma ${grupoTexto(infoDoAlimento(x.n)?.grp || 'p')}: ${T.map(t => `${t.n.toLowerCase()} (${t.q} ${t.u}), ${brl(t.save)} a menos ${pw}`).join('; ')}.`
                        : 'Sem troca mais barata nas suas compras.'}
                    </Texto>
                  ) : null}
                </View>
              );
            })}
          </Grupo>
        </>
      ) : null}
      {parte === 'hoje' ? null : <Botao titulo="Pôr na lista de Compras" tipo="contorno" icone={ShoppingCart} onPress={porNaLista} />}
    </View>
  );
}
/* as calorias de hoje (Gus, 02/11: "igual no MyFitnessPal"): o que resta = a meta − o que comeu + o que o treino, a corrida e a luta
   gastaram (escrito no registro ou estimado pelo peso). O anel enche com o que comeu e diz no meio o que resta; embaixo, Meta, Comeu e
   Gastou em pílulas numa linha só; depois, a proteína, o carboidrato e a gordura. Sem meta, só o convite para ela */
function KcalDeHoje({ g, c }: Props) {
  const ex = extras(g, c),
    d = feitas(g, c),
    feitasHoje = cfgDieta(g).meals.filter(m => d.includes(m.id)),
    m0 = macrosDasRefeicoes(feitasHoje),
    mac: Macros = { p: m0.p + ex.reduce((s, x) => s + num(x.p), 0), c: m0.c + ex.reduce((s, x) => s + num(x.c), 0), g: m0.g + ex.reduce((s, x) => s + num(x.g), 0) },
    { meta, comeu, gasto } = balancoDoDia(g, c),
    corpo = corpoDe(g.cfg);
  if (!meta) return <Nota>Ponha o seu peso, altura e idade em Editar para ter a meta de kcal do dia, com o treino, a corrida e a luta descontando.</Nota>;
  const nf = (v: number) => Math.round(v).toLocaleString('pt-BR'),
    alvo = meta + gasto.total,
    resta = alvo - comeu,
    A = alvoMacros(alvo, corpo?.kg ?? null, corpo?.obj);
  const partes = [gasto.treino ? `treino ${nf(gasto.treino)}` : '', gasto.corrida ? `corrida ${nf(gasto.corrida)}` : '', gasto.luta ? `luta ${nf(gasto.luta)}` : ''].filter(Boolean);
  const pilulas: [string, string][] = [
    ['Meta', nf(meta)],
    ['Comeu', nf(comeu)],
    ['Gastou', nf(gasto.total)],
  ];
  /* proteína, carboidrato e gordura do dia contra o alvo de cada um (Gus, 25/10), no degradê do gráfico */
  const MAC: [keyof Macros, string, 'grafico-1' | 'grafico-2' | 'grafico-3'][] = [
    ['p', 'Proteína', 'grafico-1'],
    ['c', 'Carboidrato', 'grafico-2'],
    ['g', 'Gordura', 'grafico-3'],
  ];
  return (
    <View className="mb-6 overflow-hidden rounded-[20px] bg-card p-4">
      <FioDoAlto />
      <Texto estilo="rotulo" tom="suave">
        Calorias de hoje
      </Texto>
      <View className="mt-3 items-center">
        <Anel
          pct={alvo > 0 ? comeu / alvo : 0}
          rotulo={`Meta ${nf(meta)} kcal, comeu ${nf(comeu)}, gastou ${nf(gasto.total)}: ${resta >= 0 ? `restam ${nf(resta)}` : `${nf(-resta)} acima`}`}
          tamanho={148}
          largura={6}>
          <Texto estilo="numero" tom={resta < -50 ? 'atrasado' : 'normal'}>
            {nf(Math.abs(resta))}
          </Texto>
          <Texto estilo="detalhe" tom="suave">
            {resta >= 0 ? 'restam' : 'acima'}
          </Texto>
        </Anel>
      </View>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} className="-mx-4 mt-4" contentContainerClassName="grow justify-center gap-2 px-4">
        {pilulas.map(([nome, v]) => (
          <View key={nome} className="min-w-[88px] items-center rounded-full bg-muted px-4 py-2" importantForAccessibility="no-hide-descendants" accessibilityElementsHidden>
            <Texto estilo="detalhe" tom="suave">
              {nome}
            </Texto>
            <Texto estilo="botao">{v}</Texto>
          </View>
        ))}
      </ScrollView>
      <Texto estilo="detalhe" tom="suave" className="mt-3 text-center">
        {partes.length ? `${partes.join(', ').replace(/^./, l => l.toUpperCase())} kcal${gasto.escrito ? '' : ', estimado pelo seu peso'}` : 'O treino, a corrida e a luta de hoje descontam aqui.'}
      </Texto>
      {MAC.map(([k, nome, cor]) => (
        <View key={k} className="mt-4" accessible accessibilityLabel={`${nome}: ${nf(mac[k])} de ${nf(A[k])} gramas`}>
          <View className="mb-1 flex-row justify-between">
            <Texto estilo="detalhe">{nome}</Texto>
            <Texto estilo="detalhe" tom="suave">{`${nf(mac[k])} de ${nf(A[k])} g`}</Texto>
          </View>
          <Barra pct={A[k] ? mac[k] / A[k] : 0} rotulo={nome} cor={cor} />
        </View>
      ))}
    </View>
  );
}

/* o que comeu fora do plano (Gus, 25/10: "uma barra de proteína, um copo de whey"): escolhe na base, diz quanto e soma no dia,
   nas kcal e nos macros. Fica no registro do dia (info.x); o − da linha tira, com Desfazer */
export function ForaDoPlano({ g, c }: Props) {
  const { definirDia } = useHabitos();
  const aviso = useAviso();
  const L = extras(g, c),
    d = feitas(g, c);
  const [nome, setNome] = useState('');
  const [b, setB] = useState<ItemBase | null>(null);
  const [q, setQ] = useState('');
  const [kc, setKc] = useState('');
  const [erro, setErro] = useState<{ campo: 'n' | 'q' | 'kc'; frase: string } | null>(null);
  const qn = num(lerNumero(q)),
    est = b && qn > 0 ? nutrientes(b, qn) : null,
    u = b?.u ?? 'g';
  const gravar = (x: Extra[], msg: string) => aviso(msg, { desfazer: definirDia(g, d.length, c.hoje, null, infoDoDia(d, x)) });
  const escolher = (x: ItemBase) => (setNome(x.n), setB(x), setQ(String(x.q).replace('.', ',')), setKc(''), setErro(null));
  const adicionar = () => {
    const n = nome.trim().slice(0, 30);
    if (!n) return setErro({ campo: 'n', frase: 'Escreva o que comeu, como “barra de proteína”.' });
    if (L.length >= EXTRAS_MAX) return setErro({ campo: 'n', frase: `Até ${EXTRAS_MAX} por dia fora do plano. Ponha os de sempre numa refeição em Editar.` });
    if (!(qn > 0)) return setErro({ campo: 'q', frase: `Escreva quanto, como ${u === 'un' ? '1' : '30'}.` });
    const own = num(lerNumero(kc));
    if (!b && !(own > 0)) return setErro({ campo: 'kc', frase: 'O Homya não conhece este: escreva as kcal, como 200.' });
    if (own > 5000) return setErro({ campo: 'kc', frase: 'Confira as kcal, de 1 a 5.000.' });
    const m = b ? nutrientes(b, qn) : { k: 0, p: 0, c: 0, g: 0 };
    const x: Extra = { id: Math.random().toString(36).slice(2, 7), n, q: qn, u, k: own > 0 ? Math.round(own) : m.k, p: m.p, c: m.c, g: m.g };
    gravar([...L, x], `${n}: ${x.k} kcal no dia`);
    setNome('');
    setB(null);
    setQ('');
    setKc('');
  };
  return (
    <>
      <Grupo rotulo="Fora do plano" nota="O que comeu além das refeições soma nas kcal e nos macros de hoje.">
        {L.map(x => (
          <Linha
            key={x.id}
            titulo={x.n}
            detalhe={`${String(x.q).replace('.', ',')} ${x.u} · ${x.k} kcal${x.p ? ` · ${Math.round(x.p)} g de proteína` : ''}`}
            direita={
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={`Tirar ${x.n}`}
                onPress={() => gravar(L.filter(y => y.id !== x.id), `${x.n} saiu do dia`)}
                className="min-h-toque min-w-toque items-center justify-center">
                <Icone icone={Minus} tamanho={18} cor="muted-foreground" />
              </Pressable>
            }
          />
        ))}
        <View className="px-4 pt-3">
          <Campo
            rotulo="O que comeu"
            value={nome}
            onChangeText={t => (setNome(t), setB(daBase(t)), setErro(null))}
            maxLength={30}
            placeholder="Barra de proteína"
            erro={erro?.campo === 'n' ? erro.frase : null}
          />
          <SugestoesAlimento texto={nome} aoEscolher={escolher} />
          {nome.trim() ? (
            <>
              <View className="flex-row gap-2">
                <View className="flex-1">
                  <Campo
                    rotulo={`Quanto (${u === 'un' ? 'unidades' : u})`}
                    value={q}
                    onChangeText={t => (setQ(t), setErro(null))}
                    keyboardType="decimal-pad"
                    maxLength={5}
                    placeholder={u === 'un' ? '1' : '30'}
                    erro={erro?.campo === 'q' ? erro.frase : null}
                  />
                </View>
                <View className="flex-1">
                  <Campo
                    rotulo="Kcal (opcional)"
                    value={kc}
                    onChangeText={t => (setKc(t), setErro(null))}
                    keyboardType="number-pad"
                    maxLength={4}
                    placeholder={est ? String(est.k) : '200'}
                    erro={erro?.campo === 'kc' ? erro.frase : null}
                  />
                </View>
              </View>
              {est ? (
                <Texto estilo="detalhe" tom="suave" className="-mt-2 mb-3 px-2">
                  {macrosTexto(num(lerNumero(kc)) > 0 ? { ...est, k: num(lerNumero(kc)) } : est)}
                </Texto>
              ) : null}
              <Botao titulo="Adicionar no dia" icone={Plus} className="mb-4" onPress={adicionar} />
            </>
          ) : null}
        </View>
      </Grupo>
    </>
  );
}

/* ---------- jejum intermitente: o relógio do jejum, começar (agora ou há pouco) e encerrar ---------- */
function Jejum({ g, c }: Props) {
  const { mudarCfg, registrar } = useHabitos();
  const aviso = useAviso();
  /* o relógio redesenha a cada 30 s; a hora é lida a cada desenho, para bater com o resumo do alto */
  const [, setTique] = useState(0);
  const agora = new Date();
  const [antes, setAntes] = useState('0');
  useEffect(() => {
    const t = setInterval(() => setTique(n => n + 1), 30000);
    return () => clearInterval(t);
  }, []);
  const x = cfgJejum(g),
    h = emJejum(g, agora);
  const comecar = () => {
    const on = new Date(Date.now() - +antes * 36e5).toISOString();
    aviso(`Jejum começou${+antes ? ` há ${antes} h` : ''}: ${x.h} horas`, { desfazer: mudarCfg(g, { on }) });
    setAntes('0');
  };
  const encerrar = () => {
    const r = jejumEncerrado(g, new Date(), c.hoje);
    if (!r) return;
    const reg = registrar(g, r.amount, { dia: r.on_day, info: r.info }),
      volta = reg.desfazer,
      volta2 = mudarCfg(g, { on: null });
    aviso((r.amount >= x.h - 0.05 ? `Jejum de ${horasTexto(r.amount)}: janela batida!` : `Jejum de ${horasTexto(r.amount)} anotado`) + textoDasTarefas(reg.n), {
      desfazer: () => (volta(), volta2()),
    });
  };
  if (h != null) {
    /* o resumo do alto já diz quanto falta e a que horas termina: aqui, a hora em que começou */
    const d = new Date(String(x.on)),
      ini = `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
    const E = etapaDoJejum(h);
    return (
      <>
      <View className="mb-6 items-center overflow-hidden rounded-[20px] bg-card p-4">
        <FioDoAlto />
        <Anel pct={Math.min(1, h / x.h)} tamanho={160} meio={horasTexto(h)} rotulo={`${horasTexto(h)} de ${x.h} horas de jejum`} />
        <Texto className="mt-3 text-center">{E.etapa[1]}</Texto>
        <Texto estilo="detalhe" tom={h >= x.h ? 'feito' : 'suave'} className="mb-4 mt-1 text-center">
          {h >= x.h ? `${x.h} horas feitas. Encerre quando comer.` : `Começou ${d.toDateString() === agora.toDateString() ? 'às' : 'ontem às'} ${ini}`}
        </Texto>
        <Botao titulo="Encerrar o jejum" icone={Check} className="self-stretch" onPress={encerrar} />
      </View>
      <EtapasDoJejum h={h} on={String(x.on)} agora={agora} />
      </>
    );
  }
  return (
    <View className="mb-6">
      <Rotulo>Parei de comer</Rotulo>
      <Fichas
        rotulo="Parei de comer"
        className="mb-4"
        opcoes={[
          ['0', 'Agora'],
          ['1', 'Há 1 h'],
          ['2', 'Há 2 h'],
          ['3', 'Há 3 h'],
        ]}
        valor={antes}
        aoTocar={setAntes}
      />
      <Botao titulo={`Começar o jejum de ${x.h} horas`} icone={Play} onPress={comecar} />
      <Nota>Durante o jejum, o relógio mostra em que etapa você está: digestão, queima de gordura, cetose e autofagia.</Nota>
    </View>
  );
}

/* as etapas do jejum (Zero, Fastic): as que passaram com o ✓, a de agora com o que acontece no corpo e as próximas com a hora */
function EtapasDoJejum({ h, on, agora }: { h: number; on: string; agora: Date }) {
  const E = etapaDoJejum(h);
  return (
    <Grupo rotulo="Etapas do jejum" nota="Valores aproximados, que mudam de pessoa para pessoa. Se sentir tontura ou mal-estar, coma e encerre o jejum.">
      {ETAPAS_JEJUM.map(([a, n, frase], i) => {
        const passou = i < E.i,
          agoraE = i === E.i;
        return (
          <View
            key={n}
            accessible
            accessibilityLabel={`${n}: ${passou ? 'já passou' : agoraE ? `agora. ${frase}` : `começa ${horaDaEtapa(on, a, agora)}`}`}
            className={cn('min-h-toque flex-row gap-3 px-4 py-3', i ? 'border-t border-border' : '')}>
            <View className={cn('mt-[3px] h-[20px] w-[20px] items-center justify-center rounded-full border-2', passou ? 'border-success bg-success' : agoraE ? 'border-primary' : 'border-input')}>
              {passou ? <Icone icone={Check} tamanho={12} cor="background" /> : agoraE ? <View className="h-[8px] w-[8px] rounded-full bg-primary" /> : null}
            </View>
            <View className="flex-1">
              <View className="flex-row items-center justify-between gap-2">
                <Texto tom={passou ? 'suave' : 'normal'}>{n}</Texto>
                <Texto estilo="detalhe" tom={agoraE ? 'destaque' : 'suave'}>
                  {agoraE ? 'agora' : passou ? `${a} h` : horaDaEtapa(on, a, agora)}
                </Texto>
              </View>
              {agoraE ? (
                <Texto estilo="detalhe" tom="suave" className="mt-1">
                  {E.prox ? `${frase} ${E.prox.nome} em ${horasTexto(E.prox.falta)}.` : frase}
                </Texto>
              ) : null}
            </View>
          </View>
        );
      })}
    </Grupo>
  );
}
