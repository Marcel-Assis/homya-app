/* O formulário do hábito (objSheet e o form de cada pronto no PWA): o quê → quanto → quando → quem vê → por quê. As regras e as
   frases de erro moram em montarHabito (sem tela); aqui só os campos, na ordem certa, e a frase embaixo do campo que errou.
   Novo grava e abre o hábito; editar salva só o que mudou, com Desfazer. A dieta tem o dela (FormDieta). */
import { useLiberadoSaude } from '@/dados/aceiteSaude';
import { useMemo, useState } from 'react';
import { Pressable, View } from 'react-native';
import { Bell, CalendarDays, CalendarRange, Check, Hash, Link2, ListOrdered, Moon, Pill, Plus, Repeat, Ruler, Target, Timer, Trash2, Wind } from 'lucide-react-native';

import { Botao, Campo, Fichas, Grupo, Icone, LinhaChave, MaisOpcoes, ChaveQuemVe, paraQuem, Escolha, Texto, useAberta, useAviso } from '@/components/ui';
import { useDados } from '@/dados/dados';
import { useNasceSoMeu } from '@/dados/origem';
import { useTema } from '@/tema/TemaProvider';
import { CORES_DO_HABITO, NOMES_DO_HABITO } from '@/tema/tokens';
import { useHabitos } from '@/dados/habitos';
import { formDe, montarHabito, PADRAO_FORM, soEuPadrao, type ErroForm, type FormHabito as Form } from '@/dados/regras/habitos/form';
import { MAX_ATIVOS, type Habito } from '@/dados/regras/habitos';
import { meusAtivos } from '@/dados/regras/habitos/progresso';
import { TIPOS } from '@/dados/regras/habitos/tipos';
import { MODELOS, OPCOES_MODELO } from '@/dados/regras/habitos/treino';
import { agendaEmTarefas, itensDaAgenda } from '@/dados/regras/habitos/agenda';
import { JANELAS } from '@/dados/regras/habitos/jejum';
import { useAgendaDoHabito } from '@/dados/agendaHabito';
import { HORAS_ESTUDO } from '@/dados/regras/habitos/estudo';
import { CONTRACEPTIVOS } from '@/dados/regras/habitos/ciclo';
import { lerData } from '@/dados/regras/carro';
import { litros as emLitros, mlDoTexto, pesoConhecido, sugestaoAgua } from '@/dados/regras/habitos/agua';
import { lerNumero } from '@/dados/regras/habitos/base';
import { curto, hojeStr, somarDias, ymd } from '@/lib/datas';
import { FormDieta } from './FormDieta';
import { alternar, DIAS_FICHAS, Erro, Rotulo } from './campos';

/* "20/11" ou "20/11/2026": a data que ainda vai chegar (a prova) */
function dataFutura(t: string, hoje: string) {
  const m = t.trim().match(/^(\d{1,2})\/(\d{1,2})(?:\/(\d{2}|\d{4}))?$/);
  if (!m) return null;
  let a = m[3] ? +m[3] : +hoje.slice(0, 4);
  if (a < 100) a += 2000;
  const x = new Date(a, +m[2] - 1, +m[1]);
  if (x.getMonth() !== +m[2] - 1) return null;
  let s = ymd(x);
  if (!m[3] && s < hoje) s = ymd(new Date(a + 1, +m[2] - 1, +m[1]));
  return s;
}

function Nota({ children }: { children: string }) {
  return (
    <Texto estilo="detalhe" tom="suave" className="-mt-2 mb-5 ml-2">
      {children}
    </Texto>
  );
}

/* rascunho (a parte de uma meta, curadoria 31/10): o mesmo formulário, mas "Pronto" só confere e devolve o que foi escrito; a meta
   cria tudo junto ao tocar em "Criar meta". agenda: o "Pôr em Tarefas" ligado */
export type RascunhoHabito = { aoPronto: (f: Form, agenda: boolean) => void; agenda?: boolean; dieta?: (row: Record<string, unknown>) => void };
type Props = { g: Habito | null; kind: string; inicial?: Partial<Form>; aoFim: (id: string | null) => void; rascunho?: RascunhoHabito };

export function FormHabito(p: Props) {
  /* ciclo ou humor novo: antes, o aceite de dados de saúde (print s1, DEC-M-104); "Agora não" volta */
  const liberado = useLiberadoSaude(!p.g && (p.kind === 'cycle' || p.kind === 'mood') ? (p.kind === 'cycle' ? 'ciclo' : 'humor') : null, () => p.aoFim(null));
  if (!liberado) return null;
  if (p.kind === 'diet') return <FormDieta g={p.g} aoFim={p.aoFim} rascunho={p.rascunho?.dieta} />;
  return <FormComum {...p} />;
}

function FormComum({ g, kind, inicial, aoFim, rascunho }: Props) {
  const { dados, eu } = useDados();
  const { ctx, criar, salvar } = useHabitos();
  const aviso = useAviso();
  const hoje = hojeStr();
  const sozinho = dados.membros.length <= 1;
  const { cores, paleta } = useTema();
  const soMeu = useNasceSoMeu(); // criado a partir do Pessoal nasce "Só eu" (Gus, 06/12/2026)
  /* água nova: com o peso da dieta, a meta já nasce pela conta (o que veio escrito em `inicial` vale mais) */
  const metaPeloPeso = kind === 'water' && !g ? sugestaoAgua(pesoConhecido(dados.habitos, eu)) : 0;
  const [f, setF] = useState<Form>(() =>
    g ? formDe(g) : { kind, title: TIPOS[kind]?.pronto ? TIPOS[kind].l : '', priv: soMeu || soEuPadrao(kind), why: '', ...PADRAO_FORM[kind], ...(metaPeloPeso ? { ml: String(metaPeloPeso) } : {}), ...inicial },
  );
  const [erro, setErro] = useState<ErroForm | null>(null);
  const [nova, setNova] = useState('');
  const [prova, setProva] = useState(() => (f.exam ? curto(f.exam) : ''));
  const [ultima, setUltima] = useState(() => (kind === 'quit' && f.qsince && ![0, 1, 7].some(n => somarDias(hoje, -n) === f.qsince) ? curto(f.qsince) : ''));
  /* Parar de: o dia em que parou (Hoje, Ontem, Há 7 dias ou outro dia) */
  const parouEm = f.qsince || hoje;
  const opParou: [string, string][] = [
    [hoje, 'Hoje'],
    [somarDias(hoje, -1), 'Ontem'],
    [somarDias(hoje, -7), 'Há 7 dias'],
    ['outro', 'Outro dia'],
  ];
  const [parouOutro, setParouOutro] = useState(() => kind === 'quit' && !!ultima);
  const lin = useAberta();
  /* água: o peso dá a meta (35 ml por kg); vem pronto do corpo da dieta, se a pessoa já deu */
  const [peso, setPeso] = useState(() => (kind === 'water' && !g ? String(pesoConhecido(dados.habitos, eu) ?? '').replace('.', ',') : ''));
  const pelaConta = sugestaoAgua(lerNumero(peso));
  const metasAgua: [string, string][] = [1500, 2000, 2500, 3000, ...(f.ml && ![1500, 2000, 2500, 3000].includes(+f.ml) ? [+f.ml] : [])]
    .sort((a, b) => a - b)
    .map(v => [String(v), emLitros(v)]);
  /* "Outro": a meta e o copo escritos à mão (a meta em litros, 2,7, ou em ml, 2700) */
  const [aguaLivre, setAguaLivre] = useState(''),
    [copoLivre, setCopoLivre] = useState(false);
  const COPOS = ['200', '250', '300', '500'];
  /* a agenda em Tarefas (treino, corrida, luta e estudo com dias): nova, liga; na edição, como está em Tarefas */
  const comAgenda = ['gym', 'run', 'fight', 'study'].includes(kind);
  const porNaAgenda = useAgendaDoHabito();
  const [mkTask, setMkTask] = useState(() => (g ? agendaEmTarefas(itensDaAgenda(g), dados.tarefas, eu || '') : (rascunho?.agenda ?? true)));
  const mudar = (k: keyof Form, v: unknown) => (setF(x => ({ ...x, [k]: v })), erro?.campo === k && setErro(null));
  const e = (k: string) => (erro?.campo === k ? erro.frase : null);
  /* o campo de número: liga ao formulário e mostra a frase embaixo */
  const num = (k: keyof Form, rotulo: string, extra: Partial<React.ComponentProps<typeof Campo>> = {}) => (
    <Campo rotulo={rotulo} value={String(f[k] ?? '')} onChangeText={t => mudar(k, t)} keyboardType="decimal-pad" erro={e(k)} {...extra} />
  );
  /* as tarefas que se repetem, para o hábito contar sozinho quando ela é concluída */
  const tarefas = useMemo(
    () =>
      [...new Set(dados.tarefas.filter(t => t.status === 'open' && t.recurrence_days && (!t.private || t.created_by === eu)).map(t => t.title))]
        .sort((a, b) => a.localeCompare(b, 'pt-BR'))
        .slice(0, 6),
    [dados.tarefas, eu],
  );

  const salvarForm = () => {
    let F = f;
    if (kind === 'study') {
      const ex = prova.trim() ? dataFutura(prova, hoje) : null;
      if (prova.trim() && !ex) return setErro({ campo: 'exam', frase: 'Escreva a data como 20/11.' });
      F = { ...F, exam: ex || '', subj: nova.trim() ? [...(F.subj || []), { n: nova.trim() }] : F.subj };
    }
    if (kind === 'quit' && parouOutro) {
      /* "15/10" ou "5" (há 5 dias) */
      const t = ultima.trim(),
        n = /^\d{1,4}$/.test(t) ? +t : null;
      const d = n != null ? (n <= 3650 ? somarDias(hoje, -n) : null) : lerData(t, hoje);
      if (!d || d > hoje) return setErro({ campo: 'qsince', frase: 'Escreva o dia em que parou, como 15/10, ou há quantos dias, como 5.' });
      F = { ...F, qsince: d };
    }
    if (kind === 'cycle' && !g && ultima.trim()) {
      const d = lerData(ultima, hoje);
      if (!d) return setErro({ campo: 'clast', frase: 'Escreva a data como 02/10.' });
      F = { ...F, clast: d };
    }
    if (!g && !rascunho && ctx && meusAtivos(ctx).length >= MAX_ATIVOS)
      return setErro({ campo: 'title', frase: `Você já tem ${MAX_ATIVOS} hábitos ativos. Pause ou conclua um para começar outro.` });
    const r = montarHabito(F, g, sozinho, hoje);
    if ('erro' in r) return setErro(r.erro);
    /* na meta: conferido, volta para ela com o que foi escrito (cria junto com a meta) */
    if (rascunho) return rascunho.aoPronto(F, comAgenda && mkTask);
    const agenda = () =>
      comAgenda
        ? porNaAgenda(mkTask ? itensDaAgenda({ kind, title: String(r.row.title ?? g?.title ?? ''), cfg: (r.row.cfg as Habito['cfg']) ?? g?.cfg ?? null }) : [], g ? itensDaAgenda(g) : [])
        : { n: 0, desfazer: () => {} };
    if (g) {
      const desfazer = salvar(g, r.row),
        A = agenda();
      aoFim(g.id);
      return aviso('Hábito salvo', { desfazer: () => (A.desfazer(), desfazer()) });
    }
    const { g: novo, desfazer } = criar(r.row, r.tarefa);
    const A = agenda();
    aoFim(novo?.id ?? null);
    aviso(`${r.row.title} começou${r.tarefa || A.n ? ' · as tarefas estão em Tarefas' : ''}`, { desfazer: () => (A.desfazer(), desfazer()) });
  };

  /* o que fica em Mais detalhes (DEC-M-116): o nome dos prontos e os ajustes de cada tipo */
  const pronto = !!TIPOS[kind]?.pronto;
  const CAMPOS_DETALHE: Record<string, string[]> = {
    habit: ['newTask'],
    count: ['start'],
    water: ['cup', 'from', 'to', 'every'],
    study: ['focus', 'pause', 'exam'],
    read: ['bn', 'ba'],
    cycle: ['clast', 'bch'],
    quit: ['qcost'],
  };
  const erroOculto = !!erro && ((pronto && erro.campo === 'title') || (CAMPOS_DETALHE[kind] ?? []).includes(erro.campo));
  const resumoDetalhes =
    ({
      habit: 'Tarefa ligada, por que importa e cor',
      count: 'Unidade, quanto já tem e cor',
      water: 'Peso, copo, lembrete e cor',
      study: 'Foco, pausa, prova e cor',
      calm: 'Quantas vezes e cor',
      fight: 'Descanso, aviso de som e cor',
      read: 'Livro, por que importa e cor',
      quit: 'Quanto gastava, por que importa e cor',
      cycle: 'Último ciclo, anticoncepcional e cor',
      mood: 'Nome e cor',
    } as Record<string, string>)[kind] ?? (pronto ? 'Nome, por que importa e cor' : 'Por que importa e cor');

  const nomeCampo = (
    <Campo
      rotulo="Nome"
      value={f.title}
      onChangeText={t => mudar('title', t)}
      maxLength={60}
      placeholder={kind === 'quit' ? 'Parar de fumar' : kind === 'habit' ? 'Ler 20 minutos' : kind === 'count' ? 'Livros lidos' : kind === 'number' ? 'Peso' : TIPOS[kind]?.l}
      erro={e('title')}
    />
  );

  /* Quem vê no alto, logo depois de escolher o tipo (DEC-M-124); humor, ciclo, parar de e jejum são sempre só seus */
  const temQuemVe = !(sozinho || kind === 'mood' || kind === 'cycle' || kind === 'quit' || kind === 'fast');
  return (
    <View>
      {temQuemVe ? <ChaveQuemVe soEu={!!f.priv} aoMudar={v => mudar('priv', v)} notaCasa="A casa vê o seu progresso." notaEu="Só você vê o seu progresso." /> : null}
      {pronto ? null : nomeCampo}

      {kind === 'habit' ? (
        <>
          {num('target', 'Quantas vezes', { placeholder: '3', keyboardType: 'number-pad' })}
          <Grupo>
            <Escolha
              titulo="Período"
              icone={CalendarRange}
              opcoes={[
                ['day', 'Por dia'],
                ['week', 'Por semana'],
                ['month', 'Por mês'],
              ]}
              valor={(f.period as 'day' | 'week' | 'month') || 'week'}
              aoEscolher={v => (mudar('period', v), lin.fechar())}
              aberta={lin.aberta === 's1'}
              aoAbrir={() => lin.abrir('s1')}
            />
          </Grupo>
        </>
      ) : null}

      {kind === 'count' ? (
        <>
          {num('target', 'Aonde quer chegar', { placeholder: '12' })}
        </>
      ) : null}

      {kind === 'number' ? (
        <>
          <Grupo>
            <Escolha
              titulo="Medida"
              icone={Ruler}
              opcoes={[
                ['kg', 'kg'],
                ['cm', 'cm'],
                ['%', '%'],
              ]}
              valor={(['kg', 'cm', '%'].includes(f.unit || '') ? f.unit : 'kg') as 'kg' | 'cm' | '%'}
              aoEscolher={v => (mudar('unit', v), lin.fechar())}
              aberta={lin.aberta === 's2'}
              aoAbrir={() => lin.abrir('s2')}
            />
          </Grupo>
          {num('start', 'Hoje está em', { placeholder: f.unit === 'kg' ? '80' : '' })}
          {num('target', 'Aonde quer chegar', { placeholder: f.unit === 'kg' ? '75' : '' })}
        </>
      ) : null}

      {kind === 'tasks' ? (
        <>
          {num('target', 'Quantas', { placeholder: '10', keyboardType: 'number-pad' })}
          <Grupo>
            <Escolha
              titulo="Contar"
              icone={Hash}
              opcoes={[
                ['', 'Tarefas'],
                ['pts', 'Pontos'],
              ]}
              valor={f.unit === 'pts' ? 'pts' : ''}
              aoEscolher={v => (mudar('unit', v), lin.fechar())}
              aberta={lin.aberta === 's3'}
              aoAbrir={() => lin.abrir('s3')}
            />
            <Escolha
              titulo="Período"
              icone={CalendarRange}
              opcoes={[
                ['week', 'Por semana'],
                ['month', 'Por mês'],
              ]}
              valor={f.period === 'month' ? 'month' : 'week'}
              aoEscolher={v => (mudar('period', v), lin.fechar())}
              aberta={lin.aberta === 's4'}
              aoAbrir={() => lin.abrir('s4')}
            />
          </Grupo>
        </>
      ) : null}

      {kind === 'water' ? (
        <>
          <Rotulo>Quanto por dia</Rotulo>
          <Fichas
            rotulo="Quanto por dia"
            className="mb-2"
            opcoes={[...(aguaLivre ? metasAgua.filter(([v]) => [1500, 2000, 2500, 3000].includes(+v)) : metasAgua), ['outro', 'Outro']]}
            valor={aguaLivre ? 'outro' : f.ml}
            aoTocar={v => (v === 'outro' ? (setAguaLivre(' '), mudar('ml', '0')) : (setAguaLivre(''), mudar('ml', v)))}
          />
          {aguaLivre ? (
            <Campo
              rotulo="Seu valor por dia"
              placeholder="Ex.: 2,7 (litros) ou 2700 (ml)"
              value={aguaLivre.trim()}
              onChangeText={t => {
                setAguaLivre(t || ' ');
                mudar('ml', String(mlDoTexto(t)));
              }}
              keyboardType="decimal-pad"
              erro={e('ml')}
              dica="Escreva em litros (2,7) ou em ml (2700)."
            />
          ) : (
            <Erro frase={e('ml')} />
          )}
        </>
      ) : null}

      {kind === 'mood' ? <Nota>Um toque por dia: como você está e o que pesou. Só você vê.</Nota> : null}

      {kind === 'run' ? (
        <>
          <Grupo>
            <Escolha
              titulo="Alvo da semana"
              icone={Target}
              opcoes={[
                ['km', 'Distância'],
                ['days', 'Dias'],
              ]}
              valor={f.rmode || 'km'}
              aoEscolher={v => (mudar('rmode', v), lin.fechar())}
              aberta={lin.aberta === 's5'}
              aoAbrir={() => lin.abrir('s5')}
            />
          </Grupo>
          {f.rmode === 'days' ? (
            <>
              <Rotulo>Em que dias</Rotulo>
              <Fichas rotulo="Dias da corrida" className="mb-2" opcoes={DIAS_FICHAS} valores={f.rwd || []} aoTocar={d => mudar('rwd', alternar(f.rwd, d))} />
              <Erro frase={e('rt')} />
              <Nota>Sem dias marcados, escreva quantos por semana.</Nota>
              {(f.rwd || []).length ? null : num('rt', 'Dias por semana', { keyboardType: 'number-pad', placeholder: '3' })}
            </>
          ) : (
            num('rt', 'Km por semana', { placeholder: '10' })
          )}
        </>
      ) : null}

      {kind === 'gym' ? <PlanoTreino f={f} mudar={mudar} erro={e('plan') || e('gt')} novo={!g} /> : null}

      {kind === 'study' ? (
        <>
          <Rotulo>Matérias</Rotulo>
          <Grupo>
            {(f.subj || []).map((m, i) => (
              <View key={m.id || `${m.n}${i}`} className="min-h-toque flex-row items-center px-4">
                <Texto className="flex-1" numberOfLines={1}>
                  {m.n}
                </Texto>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={`Tirar ${m.n}`}
                  onPress={() =>
                    mudar(
                      'subj',
                      (f.subj || []).filter((_, j) => j !== i),
                    )
                  }
                  className="min-h-toque min-w-toque items-center justify-center">
                  <Icone icone={Trash2} tamanho={18} cor="muted-foreground" />
                </Pressable>
              </View>
            ))}
            <View className="min-h-toque flex-row items-center gap-2 pl-4 pr-1">
              <View className="flex-1 pt-4">
                <Campo
                  rotulo="Nova matéria"
                  value={nova}
                  onChangeText={setNova}
                  placeholder="Matemática"
                  maxLength={40}
                  returnKeyType="done"
                  onSubmitEditing={() => {
                    if (!nova.trim()) return;
                    mudar('subj', [...(f.subj || []), { n: nova.trim() }].slice(0, 10));
                    setNova('');
                  }}
                />
              </View>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Adicionar matéria"
                onPress={() => {
                  if (!nova.trim()) return;
                  mudar('subj', [...(f.subj || []), { n: nova.trim() }].slice(0, 10));
                  setNova('');
                }}
                className="min-h-toque min-w-toque items-center justify-center">
                <Icone icone={Plus} tamanho={22} cor="destaque" />
              </Pressable>
            </View>
          </Grupo>
          <Erro frase={e('subj')} />
          <Rotulo>Quanto por dia</Rotulo>
          <Fichas rotulo="Horas por dia" className="mb-2" opcoes={HORAS_ESTUDO} valor={String(f.sh).replace(',', '.')} aoTocar={v => mudar('sh', v)} />
          <Erro frase={e('sh')} />
        </>
      ) : null}

      {kind === 'calm' ? (
        <>
          <Grupo>
            <Escolha
              titulo="O que fazer"
              icone={Wind}
              opcoes={[
                ['breathe', 'Respirar'],
                ['meditate', 'Meditar'],
              ]}
              valor={f.cmode === 'meditate' ? 'meditate' : 'breathe'}
              aoEscolher={v => (mudar('cmode', v), lin.fechar())}
              aberta={lin.aberta === 's7'}
              aoAbrir={() => lin.abrir('s7')}
            />
          </Grupo>
          <Rotulo>Quanto tempo</Rotulo>
          <Fichas
            rotulo="Minutos"
            className="mb-2"
            opcoes={[
              ['3', '3 min'],
              ['5', '5 min'],
              ['10', '10 min'],
              ['15', '15 min'],
            ]}
            valor={f.cmin}
            aoTocar={v => mudar('cmin', v)}
          />
          <Erro frase={e('cmin')} />
        </>
      ) : null}

      {kind === 'fight' ? (
        <>
          <Rotulo>Rounds</Rotulo>
          <Fichas
            rotulo="Rounds"
            className="mb-4"
            opcoes={[
              ['3x3', '3 × 3 min'],
              ['5x3', '5 × 3 min'],
              ['10x3', '10 × 3 min'],
              ['?', 'Outro'],
            ]}
            valor={f.fpre}
            aoTocar={v => mudar('fpre', v)}
          />
          {f.fpre === '?' ? (
            <View className="flex-row gap-3">
              <View className="flex-1">{num('frounds', 'Rounds', { keyboardType: 'number-pad' })}</View>
              <View className="flex-1">{num('fmin', 'Minutos cada', {})}</View>
            </View>
          ) : null}
          <Rotulo>Em que dias</Rotulo>
          <Fichas rotulo="Dias de treino" className="mb-4" opcoes={DIAS_FICHAS} valores={f.fwd || []} aoTocar={d => mudar('fwd', alternar(f.fwd, d))} />
          {(f.fwd || []).length ? null : (
            <>
              <Rotulo>Ou quantos por semana</Rotulo>
              <Fichas
                rotulo="Treinos por semana"
                className="mb-4"
                opcoes={[
                  ['2', '2'],
                  ['3', '3'],
                  ['5', '5'],
                ]}
                valor={f.ft}
                aoTocar={v => mudar('ft', v)}
              />
            </>
          )}
        </>
      ) : null}

      {kind === 'read' ? (
        <>
          <Rotulo>Páginas por dia</Rotulo>
          <Fichas
            rotulo="Páginas por dia"
            className="mb-2"
            opcoes={[
              ['10', '10'],
              ['20', '20'],
              ['30', '30'],
              ['50', '50'],
            ]}
            valor={f.pages}
            aoTocar={v => mudar('pages', v)}
          />
          <Erro frase={e('pages')} />
        </>
      ) : null}

      {kind === 'fast' ? (
        <>
          <Rotulo>Janela</Rotulo>
          <Fichas rotulo="Janela do jejum" className="mb-2" opcoes={JANELAS} valor={f.jh} aoTocar={v => mudar('jh', v)} />
          <Nota>{`${f.jh || 16} horas sem comer e ${Math.max(0, 24 - Number(f.jh || 16))} para comer. O 16:8 é o mais comum para começar.`}</Nota>
          <Erro frase={e('jh')} />
          <Rotulo>Dias na semana</Rotulo>
          <Fichas
            rotulo="Dias de jejum na semana"
            className="mb-2"
            opcoes={['3', '5', '7'].map(v => [v, v === '7' ? 'Todo dia' : `${v} dias`] as [string, string])}
            valor={f.jd}
            aoTocar={v => mudar('jd', v)}
          />
          <Erro frase={e('jd')} />
          <Nota>Jejum não é para todo mundo: grávidas, quem amamenta, tem diabetes ou já teve transtorno alimentar deve falar antes com um médico.</Nota>
        </>
      ) : null}
      {kind === 'quit' ? (
        <>
          <Rotulo>Chegar a quantos dias sem</Rotulo>
          <Fichas
            rotulo="Chegar a quantos dias sem"
            className="mb-2"
            opcoes={[
              ['7', '7'],
              ['30', '30'],
              ['90', '90'],
              ['365', '1 ano'],
            ]}
            valor={f.qdays}
            aoTocar={v => mudar('qdays', v)}
          />
          <Erro frase={e('qdays')} />
          {/* o dia em que parou, também depois de criado (parou faz uns dias e só registrou hoje, Gus 02/11) */}
          <Grupo>
            <Escolha
              titulo="Parou em"
              icone={CalendarDays}
              opcoes={opParou}
              valor={parouOutro ? 'outro' : parouEm}
              mostra={parouOutro ? (/^\d{1,4}$/.test(ultima.trim()) ? `Há ${ultima.trim()} ${ultima.trim() === '1' ? 'dia' : 'dias'}` : ultima.trim() || 'Outro dia') : undefined}
              aoEscolher={v => (v === 'outro' ? setParouOutro(true) : (setParouOutro(false), mudar('qsince', v), lin.fechar()), erro?.campo === 'qsince' && setErro(null))}
              aberta={lin.aberta === 'parou'}
              aoAbrir={() => lin.abrir('parou')}
              extra={
                parouOutro ? (
                  <Campo
                    rotulo="Dia em que parou, ou há quantos dias"
                    value={ultima}
                    onChangeText={t => (setUltima(t), erro?.campo === 'qsince' && setErro(null))}
                    placeholder="15/10 ou 5"
                    mascara="data"
                    autoFocus
                  />
                ) : null
              }
            />
          </Grupo>
          <Erro frase={e('qsince')} />
          <Nota>Só você vê. O que deixar de gastar pode ir para um objetivo de juntar dinheiro, em Finanças.</Nota>
        </>
      ) : null}

      {kind === 'cycle' ? (
        <>
          <View className="flex-row gap-3">
            <View className="flex-1">{num('clen', 'Ciclo (dias)', { keyboardType: 'number-pad' })}</View>
            <View className="flex-1">{num('cdur', 'Menstruação (dias)', { keyboardType: 'number-pad' })}</View>
          </View>
          <Nota>Só você vê. A previsão é aproximada e não serve para evitar gravidez.</Nota>
        </>
      ) : null}

      {kind === 'sleep' ? (
        <>
          <Grupo>
            <Escolha
              titulo="O alvo"
              icone={Moon}
              opcoes={[
                ['hours', 'Horas de sono'],
                ['times', 'Horários'],
              ]}
              valor={f.smodeSono === 'times' ? 'times' : 'hours'}
              aoEscolher={v => (mudar('smodeSono', v), lin.fechar())}
              aberta={lin.aberta === 's10'}
              aoAbrir={() => lin.abrir('s10')}
            />
          </Grupo>
          {f.smodeSono === 'times' ? (
            <View className="flex-row gap-3">
              <View className="flex-1">{num('bed', 'Deitar', { mascara: 'hora' })}</View>
              <View className="flex-1">{num('wake', 'Acordar', { mascara: 'hora' })}</View>
            </View>
          ) : (
            <>
              {num('hours', 'Horas por noite', { placeholder: '8' })}
              {num('wake', 'Acordar às', { mascara: 'hora' })}
            </>
          )}
          <Rotulo>Em que noites</Rotulo>
          <Fichas rotulo="Noites" className="mb-2" opcoes={DIAS_FICHAS} valores={f.days || []} aoTocar={d => mudar('days', alternar(f.days, d))} />
          <Erro frase={e('days')} />
        </>
      ) : null}

      {/* formulários simples (Gus 12/12/2026, DEC-M-116): à vista só o essencial do tipo; o nome pronto, os ajustes do tipo, o porquê,
          e a cor ficam em Mais detalhes (o Quem vê mora na chave do alto, DEC-M-124) (abre sozinho quando o erro é de um campo dali) */}
      <MaisOpcoes resumo={resumoDetalhes} aberta={erroOculto}>
      {pronto ? nomeCampo : null}
      {kind === 'habit' ? (
        <>
          {g ? null : (
            <>
              <Grupo nota="Com uma tarefa ligada, concluir em Tarefas já marca o hábito.">
                <Escolha
                  titulo="Tarefa ligada"
                  icone={Link2}
                  opcoes={[['', 'Nenhuma'] as [string, string], ['@nova', 'Nova tarefa'] as [string, string], ...tarefas.map(t => [t, t] as [string, string])]}
                  valor={f.taskTitle ?? ''}
                  aoEscolher={v => (mudar('taskTitle', v || null), lin.fechar())}
                  aberta={lin.aberta === 'tarefa'}
                  aoAbrir={() => lin.abrir('tarefa')}
                />
              </Grupo>
              {f.taskTitle === '@nova' ? (
                <>
                  <Campo rotulo="Nome da tarefa" value={f.newTask ?? f.title} onChangeText={t => mudar('newTask', t)} maxLength={80} erro={e('newTask')} />
                  <Campo
                    rotulo="Horário (opcional)"
                    value={f.newTime ?? ''}
                    onChangeText={t => mudar('newTime', t)}
                    placeholder="07:30"
                    mascara="hora"
                  />
                </>
              ) : null}
            </>
          )}
        </>
      ) : null}
      {kind === 'count' ? (
        <>
          <Campo rotulo="Unidade (opcional)" value={f.unit ?? ''} onChangeText={t => mudar('unit', t)} placeholder="livros" maxLength={20} />
          {num('start', 'Já tem quantos (opcional)', { placeholder: '0' })}
        </>
      ) : null}
      {kind === 'water' ? (
        <>
          <Campo
            rotulo="Seu peso (kg), para calcular"
            placeholder="Ex.: 70"
            value={peso}
            onChangeText={t => {
              setPeso(t);
              const s = sugestaoAgua(lerNumero(t));
              if (s) (mudar('ml', String(s)), setAguaLivre(''));
            }}
            keyboardType="decimal-pad"
            dica={pelaConta ? `Com ${peso} kg, o certo é cerca de ${emLitros(pelaConta)} por dia (35 ml por kg). Já mudamos o "Quanto por dia".` : 'Escreva seu peso e o app calcula quanta água beber.'}
          />
          <Rotulo>Tamanho do copo</Rotulo>
          <Fichas
            rotulo="Tamanho do copo"
            className="mb-2"
            opcoes={[...COPOS.map(c => [c, `${c} ml`] as [string, string]), ['outro', 'Outro']]}
            valor={copoLivre || (f.cup && !COPOS.includes(String(f.cup))) ? 'outro' : f.cup}
            aoTocar={v => (v === 'outro' ? (setCopoLivre(true), mudar('cup', '')) : (setCopoLivre(false), mudar('cup', v)))}
          />
          {copoLivre || (f.cup && !COPOS.includes(String(f.cup))) ? (
            num('cup', 'Tamanho do copo (ml)', { placeholder: 'Ex.: 350', keyboardType: 'number-pad', dica: 'Quanto cabe no seu copo ou garrafa, em ml.' })
          ) : (
            <Erro frase={e('cup')} />
          )}
          <View className="h-4" />
          <Grupo>
            <Escolha
              titulo="Lembrete"
              icone={Bell}
              opcoes={[
                ['0', 'Sem lembrete'],
                ['60', 'A cada 1 h'],
                ['120', 'A cada 2 h'],
                ['180', 'A cada 3 h'],
              ]}
              valor={f.every || '0'}
              aoEscolher={v => (mudar('every', v), lin.fechar())}
              aberta={lin.aberta === 'lembrete'}
              aoAbrir={() => lin.abrir('lembrete')}
            />
          </Grupo>
          {f.every && f.every !== '0' ? (
            <View className="flex-row gap-3">
              <View className="flex-1">{num('from', 'Das', { mascara: 'hora' })}</View>
              <View className="flex-1">{num('to', 'Até', { mascara: 'hora' })}</View>
            </View>
          ) : null}
        </>
      ) : null}
      {kind === 'study' ? (
        <>
          <View className="mt-3 flex-row gap-3">
            <View className="flex-1">{num('focus', 'Foco (min)', { keyboardType: 'number-pad' })}</View>
            <View className="flex-1">{num('pause', 'Pausa (min)', { keyboardType: 'number-pad' })}</View>
          </View>
          <Grupo>
            <Escolha
              titulo="Ordem"
              icone={ListOrdered}
              opcoes={[
                ['wd', 'Por dia da semana'],
                ['cycle', 'Ciclo'],
              ]}
              valor={f.smode === 'cycle' ? 'cycle' : 'wd'}
              aoEscolher={v => (mudar('smode', v), lin.fechar())}
              aberta={lin.aberta === 's6'}
              aoAbrir={() => lin.abrir('s6')}
            />
          </Grupo>
          <Campo
            rotulo="Data da prova (opcional)"
            value={prova}
            onChangeText={t => (setProva(t), erro?.campo === 'exam' && setErro(null))}
            placeholder="20/11"
            mascara="data"
            erro={e('exam')}
          />
        </>
      ) : null}
      {kind === 'calm' ? (
        <>
          <Grupo>
            <Escolha
              titulo="Quantas vezes"
              icone={Repeat}
              opcoes={[
                ['1d', '1 por dia'],
                ['2d', '2 por dia'],
                ['5w', '5 na semana'],
              ]}
              valor={(f.cfreq as '1d') || '1d'}
              aoEscolher={v => (mudar('cfreq', v), lin.fechar())}
              aberta={lin.aberta === 's8'}
              aoAbrir={() => lin.abrir('s8')}
            />
          </Grupo>
        </>
      ) : null}
      {kind === 'fight' ? (
        <>
          <Grupo>
            <Escolha
              titulo="Descanso"
              icone={Timer}
              opcoes={[
                ['30', '30 s'],
                ['60', '1 min'],
                ['120', '2 min'],
              ]}
              valor={(f.frest as '60') || '60'}
              aoEscolher={v => (mudar('frest', v), lin.fechar())}
              aberta={lin.aberta === 's9'}
              aoAbrir={() => lin.abrir('s9')}
            />
          </Grupo>
          <Grupo nota="Toca o aviso no começo e no fim de cada round, com a tela bloqueada.">
            <LinhaChave titulo="Aviso de som" ligado={f.fwarn !== false} aoMudar={v => mudar('fwarn', v)} />
          </Grupo>
        </>
      ) : null}
      {kind === 'read' ? (
        <>
          {g ? null : (
            <>
              <Campo rotulo="Livro que está lendo (opcional)" value={f.bt ?? ''} onChangeText={t => mudar('bt', t)} maxLength={80} placeholder="Dom Casmurro" />
              {f.bt?.trim() ? (
                <View className="flex-row gap-3">
                  <View className="flex-1">{num('bn', 'Páginas do livro', { keyboardType: 'number-pad', placeholder: '256' })}</View>
                  <View className="flex-1">{num('ba', 'Está na página', { keyboardType: 'number-pad', placeholder: '0' })}</View>
                </View>
              ) : null}
            </>
          )}
        </>
      ) : null}
      {kind === 'quit' ? (
        <>
          {num('qcost', 'Quanto gastava por dia com isso (opcional)', { placeholder: '12,00', mascara: 'decimal' })}
        </>
      ) : null}
      {kind === 'cycle' ? (
        <>
          {g ? null : (
            <Campo
              rotulo="Começou por último em (opcional)"
              value={ultima}
              onChangeText={t => (setUltima(t), erro?.campo === 'clast' && setErro(null))}
              placeholder="02/10"
              mascara="data"
              erro={e('clast')}
            />
          )}
          <Grupo>
            <Escolha
              titulo="Anticoncepcional"
              icone={Pill}
              opcoes={[['', 'Nenhum'] as [string, string], ...Object.entries(CONTRACEPTIVOS).map(([k, v]) => [k, v[0]] as [string, string])]}
              valor={f.bct ?? ''}
              aoEscolher={v => (mudar('bct', v), lin.fechar())}
              aberta={lin.aberta === 'bct'}
              aoAbrir={() => lin.abrir('bct')}
            />
          </Grupo>
          {f.bct === 'pill' ? num('bch', 'Horário da pílula', { mascara: 'hora' }) : null}
        </>
      ) : null}
      {kind === 'mood' || kind === 'cycle' ? null : (
        <Campo rotulo="Por que isso importa (opcional)" value={f.why ?? ''} onChangeText={t => mudar('why', t)} maxLength={140} placeholder="Para ter mais energia" />
      )}

      {/* a cor do cartão em Pessoal (Gus 01/11), como as cores das listas no Lembretes: tocar de novo volta para a automática */}
      <Rotulo>Cor do cartão</Rotulo>
      <View className="mb-6 flex-row gap-1" accessibilityRole="radiogroup">
        {CORES_DO_HABITO.map(c => {
          const sel = f.cor === c.id;
          return (
            <Pressable
              key={c.id}
              accessibilityRole="radio"
              accessibilityState={{ checked: sel }}
              accessibilityLabel={NOMES_DO_HABITO[paleta][c.id] ?? c.nome}
              onPress={() => mudar('cor', sel ? '' : c.id)}
              className="h-11 w-11 items-center justify-center">
              <View className={sel ? 'h-9 w-9 items-center justify-center rounded-full border-2' : 'h-9 w-9 items-center justify-center'} style={sel ? { borderColor: cores[c.id] } : undefined}>
                <View className="h-7 w-7 items-center justify-center rounded-full" style={{ backgroundColor: cores[c.id] }}>
                  {sel ? <Icone icone={Check} tamanho={14} cor="background" /> : null}
                </View>
              </View>
            </Pressable>
          );
        })}
      </View>

      </MaisOpcoes>

      <Erro
        frase={
          erro &&
          ![
            'title',
            'target',
            'start',
            'ml',
            'cup',
            'every',
            'from',
            'to',
            'rt',
            'plan',
            'gt',
            'subj',
            'sh',
            'focus',
            'pause',
            'exam',
            'cmin',
            'frounds',
            'fmin',
            'pages',
            'bn',
            'ba',
            'clen',
            'cdur',
            'clast',
            'bch',
            'hours',
            'bed',
            'wake',
            'days',
            'newTask',
          ].includes(erro.campo)
            ? erro.frase
            : null
        }
      />
      {comAgenda ? (
        <Grupo nota={`Uma tarefa só sua em cada dia ${kind === 'study' ? 'de cada matéria' : kind === 'gym' ? 'de cada treino' : 'escolhido'}. Concluir a tarefa já marca o hábito.`}>
          <LinhaChave titulo="Pôr em Tarefas" ligado={mkTask} aoMudar={setMkTask} />
        </Grupo>
      ) : null}
      <Botao titulo={g ? 'Salvar' : rascunho ? 'Pronto' : temQuemVe ? `Começar ${paraQuem(!!f.priv)}` : 'Começar'} onPress={salvarForm} />
    </View>
  );
}

/* o modelo que o plano ainda segue (os mesmos treinos, na mesma ordem): a ficha fica marcada até a pessoa mudar os nomes */
const modeloDoPlano = (plan: { n: string }[]) =>
  Object.keys(MODELOS).find(k => MODELOS[k].length === plan.length && MODELOS[k].every((p, i) => p.n === plan[i].n)) ?? null;
/* os treinos da semana: o modelo pronto (AB, ABC…) e cada treino com os dias e os exercícios, um por linha */
function PlanoTreino({ f, mudar, erro, novo }: { f: Form; mudar: (k: keyof Form, v: unknown) => void; erro: string | null; novo: boolean }) {
  const plan = f.plan || [];
  const troca = (i: number, patch: Partial<(typeof plan)[number]>) =>
    mudar(
      'plan',
      plan.map((p, j) => (j === i ? { ...p, ...patch } : p)),
    );
  return (
    <>
      {novo ? (
        <>
          <Rotulo>Comece de um modelo</Rotulo>
          <Fichas
            rotulo="Modelo de treino"
            className="mb-5"
            opcoes={OPCOES_MODELO}
            valor={modeloDoPlano(plan)}
            aoTocar={k =>
              mudar(
                'plan',
                MODELOS[k].map((p, i) => ({ id: `n${i}`, ...p, ex: [...p.ex] })),
              )
            }
          />
        </>
      ) : null}
      {plan.map((p, i) => (
        <View key={p.id} className="mb-5 rounded-lg border border-border p-4">
          <View className="flex-row items-start gap-2">
            <View className="flex-1">
              <Campo rotulo={`Treino ${String.fromCharCode(65 + i)}`} value={p.n} onChangeText={t => troca(i, { n: t })} maxLength={30} />
            </View>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={`Tirar o treino ${p.n}`}
              onPress={() =>
                mudar(
                  'plan',
                  plan.filter((_, j) => j !== i),
                )
              }
              className="mt-7 min-h-toque min-w-toque items-center justify-center">
              <Icone icone={Trash2} tamanho={18} cor="muted-foreground" />
            </Pressable>
          </View>
          <Rotulo>Dias</Rotulo>
          <Fichas rotulo={`Dias do treino ${p.n}`} className="mb-4" opcoes={DIAS_FICHAS} valores={p.wd} aoTocar={d => troca(i, { wd: alternar(p.wd, d) })} />
          <Campo rotulo="Exercícios, um por linha" value={p.ex.join('\n')} onChangeText={t => troca(i, { ex: t.split('\n') })} multiline className="min-h-[120px] rounded-lg" />
        </View>
      ))}
      {plan.length < 7 ? (
        <Botao titulo="Adicionar treino" tipo="contorno" icone={Plus} className="mb-5" onPress={() => mudar('plan', [...plan, { id: `n${Date.now()}`, n: '', wd: [], ex: [] }])} />
      ) : null}
      <Erro frase={erro} />
      {plan.some(p => p.wd.length) ? null : num2('Treinos por semana', f.gt, v => mudar('gt', v))}
    </>
  );
}
const num2 = (rotulo: string, v: string | undefined, aoMudar: (v: string) => void) => (
  <Campo rotulo={rotulo} value={v ?? ''} onChangeText={aoMudar} keyboardType="number-pad" placeholder="3" />
);
