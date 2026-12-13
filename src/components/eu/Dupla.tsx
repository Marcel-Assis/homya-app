/* Fazer um hábito junto com alguém da casa (Gus 12/12/2026, prints aprovados em project-files/habitos-juntos, DEC-M-121 e DEC-M-122):
   a linha "Fazer junto" e a folha de escolher a pessoa (na página do hábito), o convite numa linha só no Pessoal de quem foi chamado
   (padrão das telas enxutas) com a folha do próprio alvo, o cartão da dupla (as barras de cada um até o próprio alvo e a evolução
   de cada um comparada com ela mesma, nunca um contra o outro, Gus 19:10), o dia a dia e o "Como vocês estão" do Plus.
   Cores só por token da Seda: a pessoa em verde (ok) e a outra na cor de morador. */
import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { ChevronRight, Eye, HandHeart, Lock, UserMinus, Users } from 'lucide-react-native';

import { BotaoSeda, CartaoVidro, DivisorSeda, JanelaSeda, LinhaSeda, PilulasEscolha, SecaoSeda, useAviso } from '@/components/ui';
import { useDuplas, useResumosDaDupla } from '@/dados/duplas';
import { useHabitos } from '@/dados/habitos';
import { usePerfil } from '@/dados/perfil';
import { inicio, type Ctx, type Habito } from '@/dados/regras/habitos';
import {
  ALVOS_DO_CONVITE,
  convitesParaMim,
  desdeADupla,
  duplaDoHabito,
  inicial,
  lados,
  partesDaBarra,
  podeFazerJunto,
  resumoParaDupla,
  vistaValida,
  type Dupla,
  type ResumoDupla,
} from '@/dados/regras/habitos/dupla';
import { montarHabito, PADRAO_FORM, type FormHabito } from '@/dados/regras/habitos/form';
import { fraseDoLimite } from '@/dados/regras/planos';
import { curto, somarDias } from '@/lib/datas';
import { useSeda } from '@/tema/TemaProvider';
import { ESPACO_SEDA, RAIO_SEDA } from '@/tema/seda';
import { FONTE } from '@/tema/tokens';
import { tam } from '@/tema/escala';
import { JanelaHabito, type AlvoHabito } from './JanelaHabito';
import { PreviaPlus, useJanelaPlanos } from './Plus';

const traco = (t: number) => (2 * 24) / t;
const primeiroNome = (n: string | null | undefined) => String(n ?? '').trim().split(/\s+/)[0] || 'Alguém';
const nomeDe = (c: Ctx, uid: string) => primeiroNome(c.membros.find(m => m.user_id === uid)?.display_name);
const DIAS = ['S', 'T', 'Q', 'Q', 'S', 'S', 'D'];

/* o rostinho de cada um: a pessoa em verde, a outra na cor de morador */
export function Rosto({ nome, eu, tamanho = 22 }: { nome: string; eu?: boolean; tamanho?: number }) {
  const { cores } = useSeda();
  return (
    <View style={[s.rosto, { width: tam(tamanho), height: tam(tamanho), borderRadius: tam(tamanho) / 2, backgroundColor: cores[eu ? 'ok-fundo' : 'morador-1'] }]}>
      <Text style={[s.rostoLetra, { color: cores[eu ? 'ok' : 'morador-1-texto'], fontSize: tam(tamanho * 0.48) }]}>{inicial(nome)}</Text>
    </View>
  );
}
export function RostosDaDupla({ eu, outro, tamanho = 22 }: { eu: string; outro: string; tamanho?: number }) {
  return (
    <View style={s.rostos} accessible accessibilityLabel={`Feito junto com ${outro}`}>
      <Rosto nome={eu} eu tamanho={tamanho} />
      <View style={{ marginLeft: -tam(6) }}>
        <Rosto nome={outro} tamanho={tamanho} />
      </View>
    </View>
  );
}

function Barra({ partes, eu, rotulo }: { partes: boolean[]; eu?: boolean; rotulo: string }) {
  const { cores } = useSeda();
  const cheios = partes.filter(Boolean).length;
  return (
    <View style={s.barra} accessibilityRole="progressbar" accessibilityLabel={rotulo} accessibilityValue={{ min: 0, max: partes.length, now: cheios }}>
      {partes.map((x, i) => (
        <View key={i} style={[s.pedaco, { backgroundColor: x ? cores[eu ? 'ok' : 'morador-1-texto'] : cores.barra }]} />
      ))}
    </View>
  );
}

/* a linha de cada um no cartão: o rosto, o nome, o progresso até o próprio alvo, a barra e a evolução comparada consigo mesmo */
function LadoDaDupla({ nome, eu, kind, r }: { nome: string; eu?: boolean; kind: string; r: ResumoDupla | null }) {
  const { cores } = useSeda();
  return (
    <View style={s.lado}>
      <View style={s.ladoCabeca}>
        <Rosto nome={nome} eu={eu} />
        <Text style={[s.ladoNome, { color: cores.texto }]} numberOfLines={1}>
          {eu ? 'Você' : nome}
        </Text>
        <Text style={[s.ladoValor, { color: cores['texto-suave'] }]} numberOfLines={1}>
          {r?.t ?? 'ainda não começou'}
        </Text>
      </View>
      <Barra partes={partesDaBarra(kind, r)} eu={eu} rotulo={`${eu ? 'Você' : nome}: ${r?.t ?? 'ainda não começou'}`} />
      {r?.e ? <Text style={[s.evolucao, { color: cores[eu ? 'ok' : 'morador-1-texto'] }]}>{r.e}</Text> : null}
    </View>
  );
}

/* o cartão principal da página de um hábito feito junto (no lugar da capa): os dois juntos, cada um consigo mesmo */
export function CartaoDupla({ g, c, d, aoAnotar }: { g: Habito; c: Ctx; d: Dupla; aoAnotar: () => void }) {
  const { cores } = useSeda();
  const { darForca } = useDuplas();
  const aviso = useAviso();
  const L = lados(d, c.eu);
  const outro = nomeDe(c, L.outro);
  const eu = nomeDe(c, c.eu);
  const meu = resumoParaDupla(g, c);
  const dele = vistaValida(L.vistaDoOutro, c.hoje, g.period);
  const deu = L.minhaForca === c.hoje;
  const per = g.period === 'day' ? 'Hoje' : g.period === 'month' ? 'Este mês' : 'Esta semana';
  return (
    <View style={{ marginBottom: tam(16), gap: ESPACO_SEDA[3] }}>
      <CartaoVidro>
        <View style={s.cabeca}>
          <Text style={[s.cabecaTexto, { color: cores['texto-suave'] }]}>{per}</Text>
          {d.accepted_at ? <Text style={[s.cabecaTexto, { color: cores['texto-suave'] }]}>{`juntos desde ${curto(d.accepted_at.slice(0, 10))}`}</Text> : null}
        </View>
        <LadoDaDupla nome={eu} eu kind={g.kind} r={meu} />
        <LadoDaDupla nome={outro} kind={g.kind} r={dele} />
        <View style={s.botoes}>
          <View style={{ flex: 1 }}>
            <BotaoSeda titulo="Anotar" onPress={aoAnotar} rotulo={`Anotar ${g.title.toLowerCase()}`} />
          </View>
          <View style={{ flex: 1 }}>
            <BotaoSeda
              titulo={deu ? 'Força dada' : 'Dar força'}
              contorno
              disabled={deu}
              rotulo={deu ? `Você já deu força para ${outro} hoje` : `Dar força para ${outro}`}
              onPress={() => darForca(d, c.hoje) && aviso(`${outro} vai receber a sua força`)}
            />
          </View>
        </View>
      </CartaoVidro>
      {L.forcaDoOutro === c.hoje ? (
        <CartaoVidro>
          <View style={s.forca}>
            <HandHeart color={cores['morador-1-texto']} size={tam(18)} strokeWidth={traco(tam(18))} />
            <Text style={[s.forcaTexto, { color: cores.texto }]}>{`${outro} te deu força hoje`}</Text>
          </View>
        </CartaoVidro>
      ) : null}
    </View>
  );
}

/* o dia a dia da semana: um ponto de cada um, sem placar */
export function DiaADia({ g, c, d }: { g: Habito; c: Ctx; d: Dupla }) {
  const { cores } = useSeda();
  const L = lados(d, c.eu);
  const outro = nomeDe(c, L.outro);
  const meu = resumoParaDupla(g, c).d ?? '-------';
  const dele = vistaValida(L.vistaDoOutro, c.hoje, g.period)?.d ?? '-------';
  const seg = inicio('week', c.hoje);
  return (
    <SecaoSeda titulo="Dia a dia" nota={`Você e ${outro}: um ponto de cada um quando fez.`}>
      <CartaoVidro>
        <View style={s.dias}>
          {DIAS.map((l, i) => {
            const dia = somarDias(seg, i);
            const rot = `${l}: você ${meu[i] === '1' ? 'fez' : 'não fez'}, ${outro} ${dele[i] === '1' ? 'fez' : 'não fez'}`;
            return (
              <View key={i} style={s.dia} accessible accessibilityLabel={dia > c.hoje ? `${l}: ainda não chegou` : rot}>
                <Text style={[s.diaLetra, { color: dia === c.hoje ? cores.texto : cores['texto-suave'] }]}>{l}</Text>
                <View style={s.pontos}>
                  <View style={[s.ponto, { backgroundColor: meu[i] === '1' ? cores.ok : cores.barra }]} />
                  <View style={[s.ponto, { backgroundColor: dele[i] === '1' ? cores['morador-1-texto'] : cores.barra }]} />
                </View>
              </View>
            );
          })}
        </View>
      </CartaoVidro>
    </SecaoSeda>
  );
}

/* "Como vocês estão" (análise, só no Plus, DEC-M-063): a pessoa contra ela mesma antes da dupla; no Grátis, apagado com a perda */
export function ComoVocesEstao({ g, c, d }: { g: Habito; c: Ctx; d: Dupla }) {
  const { cores } = useSeda();
  const A = desdeADupla(g, c, d.accepted_at);
  const outro = nomeDe(c, lados(d, c.eu).outro);
  const frase = A?.frase ?? 'Depois de 2 semanas de dupla, aqui aparece como você está indo comparado com você mesmo antes dela.';
  return (
    <SecaoSeda titulo="Como vocês estão">
      <PreviaPlus
        titulo="Como a dupla está ajudando você"
        motivo="As análises dos hábitos, inclusive as da dupla, são do Homya Plus."
        perda={A ? 'A comparação com o seu antes já está pronta. No Grátis, fica fechada.' : undefined}>
        <CartaoVidro>
          <Text style={[s.analise, { color: cores.texto }]}>{frase}</Text>
          <Text style={[s.analiseNota, { color: cores['texto-suave'] }]}>{`Só você vê esta comparação. ${outro} vê a dela.`}</Text>
        </CartaoVidro>
      </PreviaPlus>
    </SecaoSeda>
  );
}

/* "Sair da dupla" no fim da página: nada é apagado, cada um fica com o seu hábito */
export function SairDaDupla({ c, d }: { c: Ctx; d: Dupla }) {
  const { sair } = useDuplas();
  const aviso = useAviso();
  const outro = nomeDe(c, lados(d, c.eu).outro);
  return (
    <CartaoVidro>
      <LinhaSeda
        icone={UserMinus}
        titulo={d.status === 'open' ? `Desistir do convite para ${outro}` : 'Sair da dupla'}
        detalhe={d.status === 'open' ? undefined : 'O seu hábito continua igual.'}
        aoTocar={() => (sair(d), aviso(d.status === 'open' ? 'Convite desfeito' : `Você saiu da dupla com ${outro}`))}
      />
    </CartaoVidro>
  );
}

/* a entrada na página do hábito: "Fazer junto com alguém da casa", ou o convite que espera a resposta */
export function LinhaFazerJunto({ g, c }: { g: Habito; c: Ctx }) {
  const { duplas } = useDuplas();
  const [aberta, setAberta] = useState(false);
  const d = duplaDoHabito(g, duplas);
  const outros = c.membros.filter(m => m.user_id !== c.eu);
  if (!podeFazerJunto(g) || g.created_by !== c.eu || !outros.length) return null;
  if (d?.status === 'open' && d.created_by === c.eu)
    return (
      <View style={{ marginBottom: tam(16) }}>
        <CartaoVidro>
          <LinhaSeda icone={Users} titulo={`Convite enviado para ${nomeDe(c, d.partner)}`} detalhe="Quando aceitar, vocês veem o dia um do outro aqui." />
        </CartaoVidro>
      </View>
    );
  if (d) return null;
  return (
    <View style={{ marginBottom: tam(16) }}>
      <CartaoVidro>
        <LinhaSeda icone={Users} titulo="Fazer junto com alguém da casa" aoTocar={() => setAberta(true)} />
      </CartaoVidro>
      <FolhaFazerJunto g={g} c={c} aberta={aberta} aoFechar={() => setAberta(false)} />
    </View>
  );
}

function FolhaFazerJunto({ g, c, aberta, aoFechar }: { g: Habito; c: Ctx; aberta: boolean; aoFechar: () => void }) {
  const { cores } = useSeda();
  const { convidar } = useDuplas();
  const { cheio } = usePerfil();
  const planos = useJanelaPlanos();
  const aviso = useAviso();
  const outros = c.membros.filter(m => m.user_id !== c.eu);
  const [com, setCom] = useState<string | null>(outros.length === 1 ? outros[0].user_id : null);
  const nome = com ? nomeDe(c, com) : 'A pessoa';
  const enviar = () => {
    if (!com) return;
    if (cheio('duplas')) return (aoFechar(), planos.abrir(fraseDoLimite('duplas')));
    convidar(g, com);
    aoFechar();
    aviso(`Convite enviado para ${nome}`);
  };
  return (
    <>
      <JanelaSeda aberta={aberta} titulo="Fazer junto com alguém" aoFechar={aoFechar}>
        <Text style={[s.sub, { color: cores['texto-suave'] }]}>Cada um faz a sua parte, com o próprio alvo, e vê o dia do outro.</Text>
        <PilulasEscolha
          rotulo="Com quem?"
          opcoes={outros.map(m => ({ v: m.user_id, titulo: primeiroNome(m.display_name), rosto: { nome: m.display_name, uid: m.user_id } }))}
          valor={com}
          aoEscolher={setCom}
        />
        <View style={[s.privacidade, { backgroundColor: cores.superficie, borderColor: cores.borda }]}>
          <View style={s.privLinha}>
            <Eye color={cores.texto} size={tam(18)} strokeWidth={traco(tam(18))} />
            <Text style={[s.privTexto, { color: cores['texto-suave'] }]}>
              <Text style={{ color: cores.texto, fontFamily: FONTE.semi }}>{`${nome} vê: `}</Text>
              se você fez no dia, quanto falta para o seu alvo e como você está indo comparado com você mesmo.
            </Text>
          </View>
          <View style={s.privLinha}>
            <Lock color={cores.texto} size={tam(18)} strokeWidth={traco(tam(18))} />
            <Text style={[s.privTexto, { color: cores['texto-suave'] }]}>
              <Text style={{ color: cores.texto, fontFamily: FONTE.semi }}>Fica só seu: </Text>
              tempo, ritmo, peso, calorias, refeições, anotações e o resto do Pessoal.
            </Text>
          </View>
        </View>
        <BotaoSeda titulo={com ? `Convidar ${nome}` : 'Escolha alguém'} disabled={!com} onPress={enviar} />
      </JanelaSeda>
      {planos.janela}
    </>
  );
}

/* o convite no Pessoal de quem foi chamado: uma linha só (padrão das telas enxutas) que abre a folha do próprio alvo.
   Também manda o resumo da pessoa de cada dupla quando ele muda (o Pessoal é aberto todo dia) */
export function ConvitesDaDupla({ c }: { c: Ctx }) {
  useResumosDaDupla();
  const { cores } = useSeda();
  const { duplas } = useDuplas();
  const [aberto, setAberto] = useState<Dupla | null>(null);
  const L = convitesParaMim(duplas, c.eu, c.membros);
  if (!L.length && !aberto) return null;
  return (
    <>
      {L.length ? (
        <CartaoVidro>
          {L.map((d, i) => (
            <View key={d.id}>
              {i ? <DivisorSeda /> : null}
              <Pressable onPress={() => setAberto(d)} accessibilityRole="button" accessibilityLabel={`${nomeDe(c, d.created_by)} te chamou para fazer ${d.title} junto. Abrir o convite`} style={({ pressed }) => [s.convite, pressed && { opacity: 0.6 }]}>
                <Rosto nome={nomeDe(c, d.created_by)} tamanho={28} />
                <Text style={[s.conviteTexto, { color: cores.texto }]} numberOfLines={1}>{`${nomeDe(c, d.created_by)} te chamou: ${d.title}`}</Text>
                <ChevronRight color={cores['texto-suave']} size={tam(18)} strokeWidth={traco(tam(18))} />
              </Pressable>
            </View>
          ))}
        </CartaoVidro>
      ) : null}
      <FolhaConvite d={aberto} c={c} aoFechar={() => setAberto(null)} />
    </>
  );
}

function FolhaConvite({ d, c, aoFechar }: { d: Dupla | null; c: Ctx; aoFechar: () => void }) {
  const { cores } = useSeda();
  const { duplas, responder } = useDuplas();
  const { criar } = useHabitos();
  const { cheio } = usePerfil();
  const planos = useJanelaPlanos();
  const aviso = useAviso();
  const [alvo, setAlvo] = useState<string | null>(null);
  const [usar, setUsar] = useState<string | null>(null);
  const [form, setForm] = useState<AlvoHabito>(null);
  /* outro convite: a escolha do anterior não vale (outro tipo de hábito) */
  useEffect(() => {
    setAlvo(null);
    setUsar(null);
  }, [d?.id]);
  const meus = d ? c.habitos.filter(g => g.created_by === c.eu && g.status === 'active' && g.kind === d.kind && !duplaDoHabito(g, duplas)) : [];
  const A = d ? ALVOS_DO_CONVITE[d.kind] : undefined;
  const quem = d ? nomeDe(c, d.created_by) : '';
  const escolhido = (usar && meus.some(g => g.id === usar) ? usar : null) ?? (meus.length === 1 ? meus[0].id : null);
  const v = alvo ?? (A ? String(A.valores[1] ?? A.valores[0]) : null);
  const limite = () => (aoFechar(), planos.abrir(fraseDoLimite('duplas')));
  const aceitar = () => {
    if (!d) return;
    if (cheio('duplas')) return limite();
    let id = escolhido;
    if (!id && A && v) {
      const f = { ...PADRAO_FORM[d.kind], kind: d.kind, title: d.title, [A.campo]: v, priv: true } as FormHabito;
      const r = montarHabito(f, null, true);
      if ('erro' in r) return aviso(r.erro.frase);
      id = criar(r.row, r.tarefa).g?.id ?? null;
    }
    if (!id) return;
    responder(d, true, id);
    aoFechar();
    aviso(`Agora vocês fazem ${d.title.toLowerCase()} junto`);
  };
  const recusar = () => d && (responder(d, false, null), aoFechar());
  return (
    <>
      <JanelaSeda aberta={!!d} titulo={d ? `Convite de ${quem}` : ''} aoFechar={aoFechar}>
        <Text style={[s.sub, { color: cores['texto-suave'] }]}>Cada um tem o seu alvo. Vocês veem só o dia um do outro e como cada um está indo.</Text>
        {meus.length ? (
          meus.length > 1 ? (
            <PilulasEscolha rotulo={`Usar qual dos seus?`} opcoes={meus.map(g => ({ v: g.id, titulo: g.title }))} valor={escolhido} aoEscolher={setUsar} />
          ) : (
            <Text style={[s.usar, { color: cores.texto }]}>{`Vai usar o seu “${meus[0].title}”, do jeito que ele está.`}</Text>
          )
        ) : A ? (
          <PilulasEscolha rotulo={A.pergunta} opcoes={A.valores.map(x => ({ v: String(x), titulo: A.rotulo(x) }))} valor={v} aoEscolher={setAlvo} />
        ) : (
          <View style={{ marginBottom: ESPACO_SEDA[4] }}>
            <Text style={[s.usar, { color: cores.texto }]}>{`Primeiro, crie o seu “${d?.title ?? ''}” do seu jeito. Depois, volte aqui para aceitar.`}</Text>
            <BotaoSeda titulo="Criar o meu" contorno onPress={() => d && setForm({ novo: true, kind: d.kind })} />
          </View>
        )}
        <View style={s.botoes}>
          <View style={{ flex: 1 }}>
            <BotaoSeda titulo="Fazer junto" disabled={!escolhido && !(A && v)} onPress={aceitar} />
          </View>
          <View style={{ flex: 1 }}>
            <BotaoSeda titulo="Agora não" contorno onPress={recusar} rotulo={`Recusar o convite de ${quem}`} />
          </View>
        </View>
        <Text style={[s.nota, { color: cores['texto-suave'] }]}>{`Recusar não manda aviso para ${quem || 'a pessoa'}.`}</Text>
      </JanelaSeda>
      {form ? <JanelaHabito alvo={form} aoFechar={() => setForm(null)} /> : null}
      {planos.janela}
    </>
  );
}

const s = StyleSheet.create({
  rosto: { alignItems: 'center', justifyContent: 'center' },
  rostoLetra: { fontFamily: FONTE.semi },
  rostos: { flexDirection: 'row', alignItems: 'center' },
  cabeca: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: ESPACO_SEDA[3] },
  cabecaTexto: { fontSize: tam(15), fontFamily: FONTE.regular },
  lado: { marginBottom: ESPACO_SEDA[4] },
  ladoCabeca: { flexDirection: 'row', alignItems: 'center', gap: ESPACO_SEDA[2], marginBottom: ESPACO_SEDA[2] },
  ladoNome: { flex: 1, fontSize: tam(16), fontFamily: FONTE.media },
  ladoValor: { fontSize: tam(14), fontFamily: FONTE.regular, fontVariant: ['tabular-nums'] },
  barra: { flexDirection: 'row', gap: tam(4) },
  pedaco: { flex: 1, height: tam(5), borderRadius: tam(3) },
  evolucao: { fontSize: tam(14), fontFamily: FONTE.media, marginTop: ESPACO_SEDA[2] },
  botoes: { flexDirection: 'row', gap: ESPACO_SEDA[3] },
  forca: { flexDirection: 'row', alignItems: 'center', gap: ESPACO_SEDA[3] },
  forcaTexto: { flex: 1, fontSize: tam(15), fontFamily: FONTE.regular },
  dias: { flexDirection: 'row', justifyContent: 'space-between' },
  dia: { alignItems: 'center', gap: tam(6), minWidth: 36 },
  diaLetra: { fontSize: tam(13), fontFamily: FONTE.media },
  pontos: { flexDirection: 'row', gap: tam(4) },
  ponto: { width: tam(10), height: tam(10), borderRadius: tam(5) },
  analise: { fontSize: tam(16), lineHeight: tam(22), fontFamily: FONTE.regular },
  analiseNota: { fontSize: tam(13), lineHeight: tam(18), fontFamily: FONTE.regular, marginTop: ESPACO_SEDA[2] },
  sub: { fontSize: tam(16), lineHeight: tam(22), fontFamily: FONTE.regular, marginBottom: ESPACO_SEDA[4] },
  privacidade: { borderWidth: 1, borderRadius: RAIO_SEDA.campo, padding: ESPACO_SEDA[4], gap: ESPACO_SEDA[3], marginBottom: ESPACO_SEDA[5] },
  privLinha: { flexDirection: 'row', gap: ESPACO_SEDA[3], alignItems: 'flex-start' },
  privTexto: { flex: 1, fontSize: tam(15), lineHeight: tam(21), fontFamily: FONTE.regular },
  convite: { flexDirection: 'row', alignItems: 'center', gap: ESPACO_SEDA[3], minHeight: 48 },
  conviteTexto: { flex: 1, fontSize: tam(16), fontFamily: FONTE.regular },
  usar: { fontSize: tam(16), lineHeight: tam(22), fontFamily: FONTE.regular, marginBottom: ESPACO_SEDA[4] },
  nota: { fontSize: tam(13), fontFamily: FONTE.regular, textAlign: 'center', marginTop: ESPACO_SEDA[3] },
});
