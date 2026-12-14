/* Seu espaço (o Pessoal no redesenho aprovado pelo Gus em 10/12/2026, prints 5-pessoal-v2 e 5b-pessoal-registrar): o cartão
   "Seus hábitos hoje" só com a barra do dia, a linha de cada coisa que a pessoa acompanha com o registro rápido à direita e as folhas
   curtas da comida ("O que você comeu?") e da leitura ("Quantas páginas hoje?"). A água soma um copo na hora, com Desfazer; o treino e
   o sono abrem a página. Nenhuma regra mudou: as gravações são as mesmas da página do hábito (useHabitos, pela fila). */
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Check, ChevronRight, Minus, Plus, type LucideIcon } from 'lucide-react-native';

import { BotaoPilula, BotaoSeda, CartaoVidro, JanelaSeda, NumeroDoCartao, useAviso } from '@/components/ui';
import { useHabitos } from '@/dados/habitos';
import { cfgDe, doDia, fmt, num, podeMarcar, type Ctx, type Habito } from '@/dados/regras/habitos';
import { AGUA, aguaDoDia } from '@/dados/regras/habitos/agua';
import { cfgDieta, diaDeDieta, extras, feitas, infoDoDia } from '@/dados/regras/habitos/dieta';
import { balancoDoDia } from '@/dados/regras/habitos/energia';
import { HUMORES } from '@/dados/regras/habitos/humor';
import { cfgDosLivros, erroDoRegistro, livroAtual, livrosDepois, paginas } from '@/dados/regras/habitos/leitura';
import { economia } from '@/dados/regras/habitos/parar';
import { progresso } from '@/dados/regras/habitos/progresso';
import { noite } from '@/dados/regras/habitos/sono';
import { textoDasTarefas } from '@/dados/regras/habitos/tarefas';
import { detalheDaComida, detalheDoSono, paginaDepois, paginasDaFolha, fraseDosHabitos, toqueDoEspaco, voceHoje } from '@/dados/regras/pessoalSeda';
import { segmentos } from '@/dados/regras/hojeSeda';
import { brl, somarDias } from '@/lib/datas';
import { useSeda } from '@/tema/TemaProvider';
import { ESPACO_SEDA } from '@/tema/seda';
import { FONTE, ROTULO_DO_CARTAO } from '@/tema/tokens';
import { tam } from '@/tema/escala';
import { ICONE_HUMOR, iconeDo } from './IconeHabito';
import { ForaDoPlano } from './Registrar';
import { RostosDaDupla } from './Dupla';
import { useDuplas } from '@/dados/duplas';
import { duplaDoHabito, fraseDoOutro, lados, vistaValida } from '@/dados/regras/habitos/dupla';

/* o traço do Lucide fica com 2 px na tela, seja qual for o tamanho do ícone (como em SedaLista) */
const traco = (t: number) => (2 * 24) / t;

/* o cartão do alto: "Seus hábitos hoje", quantos em dia e a barra do dia, sem números espalhados */
export function CartaoHabitosHoje({ ativos, c }: { ativos: Habito[]; c: Ctx }) {
  const { cores } = useSeda();
  const V = voceHoje(ativos, c);
  const frase = fraseDosHabitos(V.nomes, V.total);
  return (
    <CartaoVidro>
      <Text style={[ROTULO_DO_CARTAO, { color: cores['texto-suave'] }]}>Seus hábitos hoje</Text>
      {/* o molde dos cartões das 5 abas (DEC-M-186): número grande, a barra e uma linha sobre os próprios hábitos */}
      <NumeroDoCartao valor={`${V.feitos} de ${V.total}`} unidade="no alvo" />
      <View style={e.barra} accessibilityRole="progressbar" accessibilityLabel={`${V.feitos} de ${V.total} hábitos em dia hoje`} accessibilityValue={{ min: 0, max: V.total, now: V.feitos }}>
        {segmentos(V.feitos, V.total, 10).map((cheio, i) => (
          <View key={i} style={[e.segmento, { backgroundColor: cheio ? cores.ok : cores.barra }]} />
        ))}
      </View>
      {frase ? <Text style={[e.linhaDoCartao, { color: cores['texto-suave'] }]}>{frase}</Text> : null}
    </CartaoVidro>
  );
}

type Acao = { icone: LucideIcon; rot: string; fn: () => void; feito?: boolean };

/* uma linha de "O que você acompanha": o ícone numa caixinha, o nome, como está agora e o toque da direita */
export function LinhaDoEspaco({
  g,
  c,
  aoAbrir,
  aoComida,
  aoLeitura,
  aoRespirar,
  aoLutar,
}: {
  g: Habito;
  c: Ctx;
  aoAbrir: () => void;
  aoComida: () => void;
  aoLeitura: () => void;
  aoRespirar: () => void;
  aoLutar: () => void;
}) {
  const { cores } = useSeda();
  const { marcar, definirDia } = useHabitos();
  const { duplas } = useDuplas();
  const aviso = useAviso();
  const P = progresso(g, c);
  const pode = podeMarcar(g, c);
  const tocar = (r: { texto: string; desfazer?: () => void }) => r.texto && aviso(r.texto, r.desfazer ? { desfazer: r.desfazer } : undefined);
  const dietaHoje = g.kind === 'diet' ? diaDeDieta(cfgDieta(g), c.hoje) : true;
  const toque = toqueDoEspaco(g.kind, dietaHoje);
  /* sem o "hoje" repetido no fim: a lista já é a de hoje (DEC-M-120) */
  let detalhe = [P.val, P.de ? `de ${P.de}` : ''].filter(Boolean).join(' ').replace(/ hoje$/, '');
  let acao: Acao | null = null;

  if (g.kind === 'water') {
    const cup = num(cfgDe(g, AGUA).cup) || 250,
      tem = aguaDoDia(g, c),
      alvo = Math.max(1, Math.round(num(g.target) / cup));
    detalhe = `${Math.round(tem / cup)} de ${alvo} copos`;
  } else if (g.kind === 'diet') {
    const B = balancoDoDia(g, c);
    detalhe = detalheDaComida(B.comeu, B.meta ? B.meta + B.gasto.total : null, { feitas: feitas(g, c).length, total: cfgDieta(g).meals.length });
  } else if (g.kind === 'sleep') {
    const n = [doDia(g, c), doDia(g, c, somarDias(c.hoje, -1))].find(Boolean);
    detalhe = detalheDoSono(n ? noite(n).h : null, num(g.target));
  } else if (g.kind === 'quit') {
    const E = economia(g, c);
    detalhe = [`${P.cur} ${P.cur === 1 ? 'dia sem' : 'dias sem'}`, E ? `${brl(E.total)} no bolso` : ''].filter(Boolean).join(' · ');
  } else if (g.kind === 'habit' && doDia(g, c)) detalhe = ['feito hoje', detalhe].filter(Boolean).join(' · ');

  if (pode) {
    if (toque === 'copo') {
      const cup = num(cfgDe(g, AGUA).cup) || 250,
        tem = aguaDoDia(g, c);
      acao = { icone: Plus, rot: `Tomei mais um copo: ${g.title}`, fn: () => aviso('Mais 1 copo de água', { desfazer: definirDia(g, tem + cup) }) };
    } else if (toque === 'comida') acao = { icone: Plus, rot: `Anotar o que comeu: ${g.title}`, fn: aoComida };
    else if (toque === 'leitura') acao = { icone: Plus, rot: `Anotar as páginas de hoje: ${g.title}`, fn: aoLeitura };
    else if (toque === 'somar') acao = { icone: Plus, rot: `Somar 1 em ${g.title}`, fn: () => tocar(marcar(g)) };
    else if (toque === 'marcar') {
      const fez = !!doDia(g, c);
      acao = { icone: Check, rot: fez ? `Desfazer o de hoje em ${g.title}` : `Fiz hoje: ${g.title}`, fn: () => tocar(marcar(g)), feito: fez };
    } else if (toque === 'respirar') acao = { icone: Plus, rot: 'Respirar agora', fn: aoRespirar };
    else if (toque === 'lutar') acao = { icone: Plus, rot: 'Começar os rounds', fn: aoLutar };
    /* um botão só em toda linha (varredura de UX, Gus 11/12/2026: eram 4 sinais, + > ✓ ▷): o + registra o de hoje e o ✓ mostra
       que já fez; o que se registra na página (corrida, treino, sono) abre a página pelo mesmo + */ else
      acao = { icone: Plus, rot: `Anotar o de hoje: ${g.title}`, fn: aoAbrir };
  }

  /* feito junto com alguém da casa (DEC-M-121): os dois rostos ao lado do nome e se o outro já fez hoje, nunca um placar */
  const D = duplaDoHabito(g, duplas);
  const outroId = D?.status === 'active' ? lados(D, c.eu).outro : null;
  const outro = outroId ? c.membros.find(m => m.user_id === outroId) : null;
  /* a frase do outro entra no lugar do fim "na semana"/"hoje", para caber numa linha */
  if (D && outro) detalhe = [detalhe?.replace(/ (na|nesta) semana$| hoje$/, ''), fraseDoOutro(outro.display_name.trim().split(/\s+/)[0], g.kind, vistaValida(lados(D, c.eu).vistaDoOutro, c.hoje, g.period))].filter(Boolean).join(' · ');
  const eu = c.membros.find(m => m.user_id === c.eu)?.display_name ?? 'Você';

  const I = iconeDo(g.kind);
  return (
    <View style={e.linha}>
      <Pressable onPress={aoAbrir} accessibilityRole="button" accessibilityLabel={[g.title, detalhe].filter(Boolean).join(', ')} style={({ pressed }) => [e.toque, pressed && { opacity: 0.6 }]}>
        <View style={[e.caixa, { borderColor: cores.borda, backgroundColor: cores.vidro }]}>
          <I color={cores.texto} size={tam(20)} strokeWidth={traco(tam(20))} />
        </View>
        <View style={e.texto}>
          <View style={e.nomeLinha}>
            <Text style={[e.nome, { color: cores.texto, flexShrink: 1 }]} numberOfLines={1}>
              {g.title}
            </Text>
            {D && outro ? <RostosDaDupla eu={eu} outro={outro.display_name} tamanho={20} /> : null}
          </View>
          {detalhe ? (
            <Text style={[e.detalhe, { color: cores['texto-suave'] }]} numberOfLines={1}>
              {detalhe}
            </Text>
          ) : null}
        </View>
      </Pressable>
      {acao ? (
        <Pressable onPress={acao.fn} accessibilityRole="button" accessibilityLabel={acao.rot} style={e.acaoToque}>
          <View style={[e.acao, { backgroundColor: acao.feito ? cores.acao : cores.superficie, borderColor: acao.feito ? cores.acao : cores.borda }]}>
            <acao.icone color={acao.feito ? cores['acao-texto'] : cores.texto} size={tam(18)} strokeWidth={traco(tam(18))} />
          </View>
        </Pressable>
      ) : (
        <Pressable onPress={aoAbrir} style={e.acaoToque} accessibilityElementsHidden importantForAccessibility="no">
          <ChevronRight color={cores['texto-suave']} size={tam(20)} strokeWidth={traco(tam(20))} />
        </Pressable>
      )}
    </View>
  );
}

/* a folha da comida: as refeições de hoje para marcar e, embaixo, a busca do que comeu fora do plano (as mesmas da página da dieta) */
export function JanelaComida({ g, c, aoFechar, aoAbrirPagina }: { g: Habito | null; c: Ctx; aoFechar: () => void; aoAbrirPagina: () => void }) {
  const { cores } = useSeda();
  const { definirDia } = useHabitos();
  const aviso = useAviso();
  if (!g) return <JanelaSeda aberta={false} titulo="O que você comeu?" aoFechar={aoFechar}>{null}</JanelaSeda>;
  const cf = cfgDieta(g),
    d = feitas(g, c),
    B = balancoDoDia(g, c);
  const alternar = (id: string, n: string) => {
    const L = d.includes(id) ? d.filter(x => x !== id) : [...d, id];
    const desfazer = definirDia(g, L.length, c.hoje, null, infoDoDia(L, extras(g, c)));
    aviso(d.includes(id) ? `Refeição desmarcada: ${n}` : `Refeição marcada: ${n}`, { desfazer });
  };
  return (
    <JanelaSeda aberta titulo="O que você comeu?" aoFechar={aoFechar}>
      <Text style={[e.sub, { color: cores['texto-suave'] }]}>
        {`${detalheDaComida(B.comeu, B.meta ? B.meta + B.gasto.total : null, { feitas: d.length, total: cf.meals.length })} hoje`.replace(' hoje hoje', ' hoje')}
      </Text>
      {cf.meals.length ? (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={e.fichas} style={e.fichasRolagem} accessibilityLabel="Refeições de hoje">
          {cf.meals.map(m => (
            <BotaoPilula key={m.id} titulo={m.n} principal={d.includes(m.id)} aoTocar={() => alternar(m.id, m.n)} rotulo={d.includes(m.id) ? `Desmarcar ${m.n}` : `Marcar ${m.n}`} />
          ))}
        </ScrollView>
      ) : null}
      <ForaDoPlano g={g} c={c} />
      <BotaoSeda titulo="Ver a dieta inteira" contorno onPress={() => (aoFechar(), aoAbrirPagina())} />
    </JanelaSeda>
  );
}

/* a folha da leitura: quantas páginas hoje, com − e +, os atalhos de 5, 10 e 20 e "Terminei o livro" */
export function JanelaLeitura({ g, c, aoFechar }: { g: Habito | null; c: Ctx; aoFechar: () => void }) {
  const { cores } = useSeda();
  const { registrar, definirDia, mudarCfg } = useHabitos();
  const aviso = useAviso();
  const [n, setN] = useState(10);
  const [erro, setErro] = useState<string | null>(null);
  const b = g ? livroAtual(g) : null;
  const F = paginasDaFolha(b ?? null);
  const salvar = () => {
    if (!g) return;
    const f = { b: b?.id ?? null, mode: 'n' as const, n: String(n) };
    const er = erroDoRegistro(g, f);
    if (er) return setErro(er);
    const note = b ? b.id : null,
      o = c.entradas.find(x => x.goal_id === g.id && x.user_id === c.eu && x.on_day === c.hoje && (x.note || null) === note);
    const r = o ? { desfazer: definirDia(g, num(o.amount) + n, c.hoje, o.note), n: 0 } : registrar(g, n, { note, dia: c.hoje });
    const dep = livrosDepois(g, f, c.hoje),
      voltaCfg = b ? mudarCfg(g, cfgDosLivros(g, dep.books, (g.cfg?.cur as string) ?? null)) : null;
    aoFechar();
    setN(10);
    aviso((dep.fim && b ? `Você terminou ${b.t}!` : `${paginas(n)} anotadas`) + textoDasTarefas(r.n), { desfazer: () => (r.desfazer(), voltaCfg?.()) });
  };
  const mudar = (v: number) => (setN(Math.max(1, Math.min(2000, v))), setErro(null));
  return (
    <JanelaSeda aberta={!!g} titulo="Quantas páginas hoje?" aoFechar={aoFechar}>
      <Text style={[e.sub, { color: cores['texto-suave'] }]}>{b ? `${b.t} · você parou na página ${fmt(b.at || 0)}` : 'Conte as páginas que você leu hoje'}</Text>
      <View style={e.passo}>
        <Pressable onPress={() => mudar(n - 1)} accessibilityRole="button" accessibilityLabel="Uma página a menos" style={[e.passoBotao, { backgroundColor: cores.superficie, borderColor: cores.borda }]}>
          <Minus color={cores.texto} size={tam(22)} strokeWidth={traco(tam(22))} />
        </Pressable>
        <Text style={[e.passoNumero, { color: cores.texto }]} accessibilityLiveRegion="polite" accessibilityLabel={paginas(n)}>
          {n}
        </Text>
        <Pressable onPress={() => mudar(n + 1)} accessibilityRole="button" accessibilityLabel="Uma página a mais" style={[e.passoBotao, { backgroundColor: cores.superficie, borderColor: cores.borda }]}>
          <Plus color={cores.texto} size={tam(22)} strokeWidth={traco(tam(22))} />
        </Pressable>
      </View>
      {b ? <Text style={[e.vai, { color: cores['texto-suave'] }]}>{`vai para a página ${fmt(paginaDepois(b, n))}`}</Text> : null}
      {erro ? <Text style={[e.vai, { color: cores.erro }]}>{erro}</Text> : null}
      <View style={e.atalhos}>
        {F.atalhos.map(p => (
          <BotaoPilula key={p} titulo={String(p)} principal={n === p} aoTocar={() => mudar(p)} rotulo={paginas(p)} />
        ))}
        {F.terminar ? <BotaoPilula titulo="Terminei o livro" principal={n === F.terminar} aoTocar={() => mudar(F.terminar!)} /> : null}
      </View>
      <BotaoSeda titulo="Registrar" onPress={salvar} />
    </JanelaSeda>
  );
}

/* "Como você está hoje?": as cinco carinhas do humor, numa folha */
export function JanelaHumor({ g, c, aoFechar }: { g: Habito | null; c: Ctx; aoFechar: () => void }) {
  const { cores } = useSeda();
  const { definirDia } = useHabitos();
  const aviso = useAviso();
  const humor = g ? (doDia(g, c)?.amount ?? null) : null;
  return (
    <JanelaSeda aberta={!!g} titulo="Como você está hoje?" aoFechar={aoFechar}>
      <View style={e.humores} accessibilityRole="radiogroup" accessibilityLabel="Como você está hoje">
        {HUMORES.map(([v, , nome]) => {
          const H = ICONE_HUMOR[v]!;
          const sel = humor === v;
          return (
            <Pressable
              key={v}
              accessibilityRole="radio"
              accessibilityState={{ selected: sel }}
              accessibilityLabel={nome}
              onPress={() => g && (aoFechar(), aviso(`Humor de hoje: ${nome.toLowerCase()}`, { desfazer: definirDia(g, v) }))}
              style={[e.humor, { borderColor: cores.borda }, sel && { backgroundColor: cores.acao, borderColor: cores.acao }]}>
              <H color={sel ? cores['acao-texto'] : cores.texto} size={tam(24)} strokeWidth={traco(tam(24))} />
              <Text style={[e.humorNome, { color: sel ? cores['acao-texto'] : cores['texto-suave'] }]} numberOfLines={1}>
                {nome}
              </Text>
            </Pressable>
          );
        })}
      </View>
    </JanelaSeda>
  );
}

const e = StyleSheet.create({
  /* a barra e a linha no molde dos cartões das abas (as mesmas medidas do Hoje e da Casa, DEC-M-186) */
  barra: { flexDirection: 'row', gap: tam(3), marginTop: ESPACO_SEDA[4] },
  segmento: { flex: 1, height: tam(6), borderRadius: tam(3) },
  linhaDoCartao: { fontSize: tam(15), lineHeight: tam(21), fontFamily: FONTE.regular, marginTop: ESPACO_SEDA[3] },
  linha: { flexDirection: 'row', alignItems: 'center', minHeight: tam(68) },
  toque: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: ESPACO_SEDA[3], paddingVertical: ESPACO_SEDA[2] },
  caixa: { width: 44, height: 44, borderRadius: tam(14), borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  texto: { flex: 1 },
  nome: { fontSize: tam(17), fontFamily: FONTE.media },
  nomeLinha: { flexDirection: 'row', alignItems: 'center', gap: ESPACO_SEDA[2] },
  detalhe: { fontSize: tam(14), fontFamily: FONTE.regular, marginTop: tam(2) },
  acaoToque: { width: 48, height: 48, alignItems: 'center', justifyContent: 'center', marginRight: -tam(4), marginLeft: ESPACO_SEDA[2] },
  acao: { width: tam(38), height: tam(38), borderRadius: tam(19), borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  sub: { fontSize: tam(16), lineHeight: tam(22), fontFamily: FONTE.regular, marginBottom: ESPACO_SEDA[4] },
  fichasRolagem: { marginHorizontal: -ESPACO_SEDA[4], marginBottom: ESPACO_SEDA[4], flexGrow: 0 },
  fichas: { gap: ESPACO_SEDA[2], paddingHorizontal: ESPACO_SEDA[4] },
  passo: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: ESPACO_SEDA[6], marginTop: ESPACO_SEDA[2] },
  passoBotao: { width: 56, height: 56, borderRadius: 28, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  passoNumero: { fontSize: tam(48), lineHeight: tam(56), minWidth: tam(80), textAlign: 'center', fontFamily: FONTE.leve, fontVariant: ['tabular-nums'] },
  vai: { fontSize: tam(15), fontFamily: FONTE.regular, textAlign: 'center', marginTop: ESPACO_SEDA[2] },
  atalhos: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: ESPACO_SEDA[2], marginVertical: ESPACO_SEDA[5] },
  humores: { flexDirection: 'row', justifyContent: 'space-between', gap: ESPACO_SEDA[2] },
  humor: { flex: 1, minHeight: 72, borderRadius: tam(16), borderWidth: 1, alignItems: 'center', justifyContent: 'center', gap: tam(4) },
  humorNome: { fontSize: tam(12), fontFamily: FONTE.regular },
});
