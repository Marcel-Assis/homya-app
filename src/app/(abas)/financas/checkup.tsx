/* O check-up do dinheiro (Finanças completa, lote 2; telas v2-1, v2-2 e v3-2 aprovadas pelo Gus em 12/12/2026). Só no Plus (Gus 10:43Z).
   5 perguntas de um toque, uma por tela, com a barra de 5 traços no alto; depois, o resultado: o anel com o estado (no vermelho,
   apertado ou no controle), a frase grande (com dívida, em quantos meses sai pelo valor por mês das Dívidas) e os 3 próximos
   passos; sem dívida, a trilha (sair do vermelho, reserva, planejar o mês). Tudo por regra (regras/checkup.ts), sem a Mya.
   As respostas ficam só para a pessoa (money_coach) e "Refazer o check-up" muda tudo depois. No Grátis, a página mostra o que
   o check-up faria (a perda, regra do Plus) e o convite. */
import { useMemo, useState } from 'react';

import { MontarLimites } from '@/components/dinheiro/MontarLimites';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import Svg, { Circle } from 'react-native-svg';
import { Check } from 'lucide-react-native';

import { useGuardar } from '@/components/dinheiro/Guardar';
import { useJanelaPlanos, useTextoDoConvite, useTravas } from '@/components/eu/Plus';
import { BarraSeda, BotaoSeda, CartaoVidro, EtapasSeda, LinhaSeda, useAviso } from '@/components/ui';
import { Tela } from '@/components/ui/Tela';
import { useDados } from '@/dados/dados';
import { useCoach, useDividas } from '@/dados/financas';
import { completo, ESTADOS, estadoDe, fraseDoResultado, lerCheckup, passosDe, PERGUNTAS, tempoAte, type Passo, type Respostas } from '@/dados/regras/checkup';
import { ehReserva } from '@/dados/regras/caminho';
import { minimaDe, simular } from '@/dados/regras/dividas';
import { gruposDeParcelas } from '@/dados/regras/parcelas';
import { brl, mesChave } from '@/lib/datas';
import { useSeda } from '@/tema/TemaProvider';
import { ESPACO_SEDA, RAIO_SEDA } from '@/tema/seda';
import { FONTE } from '@/tema/tokens';
import { tam } from '@/tema/escala';

export default function PaginaCheckup() {
  /* objetivo: vem das boas-vindas ("O dinheiro do mês", Gus 12/12/2026 11:42), já respondido: o check-up começa na 2ª pergunta */
  const { refazer, objetivo } = useLocalSearchParams<{ refazer?: string; objetivo?: string }>();
  const objetivoOk = PERGUNTAS[0].opcoes.some(o => o.v === objetivo) ? objetivo : undefined;
  const router = useRouter();
  const { cores } = useSeda();
  const aviso = useAviso();
  const { gratis } = useTravas();
  const planos = useJanelaPlanos();
  const convite = useTextoDoConvite();
  const { dados, eu } = useDados();
  const { coach, mudarCoach } = useCoach();
  const { dividas } = useDividas();
  const guardar = useGuardar('tudo');
  const salvo = lerCheckup(coach.checkup);
  const [r, setR] = useState<Respostas>(() => (objetivoOk && !(salvo && completo(salvo.r)) ? { objetivo: objetivoOk } : refazer ? {} : (salvo?.r ?? {})));
  const [passo, setPasso] = useState(() => (salvo && !refazer && completo(salvo.r) ? PERGUNTAS.length : objetivoOk ? 1 : 0));
  /* depois das perguntas, sem limites ainda: o passo dos limites por área (Gus 12/12 13:15Z, "já no onboarding") */
  const [limites, setLimites] = useState(false);

  const reserva = guardar.lista.find(g => g.kind === 'save' && ehReserva(g.title));
  const pr = reserva ? guardar.prog(reserva) : null;
  const temPlano = !!dados.planoDinheiro?.l && Object.keys(dados.planoDinheiro.l).length > 0;
  const k = mesChave();
  const temParcelas = useMemo(() => gruposDeParcelas(dados.gastos, eu ?? '', k).length > 0, [dados.gastos, eu, k]);
  const porMes = Math.max(Number(coach.porMes) || 0, Math.ceil(dividas.reduce((t, d) => t + minimaDe(d), 0)));
  const rota = useMemo(() => (dividas.length ? simular(dividas, porMes, coach.ordem === 'menor' ? 'menor' : 'juros') : null), [dividas, porMes, coach.ordem]);

  if (gratis)
    return (
      <Tela titulo="Check-up do dinheiro" voltar={['Finanças', '/financas']} aba="financas">
        <View style={s.blocos}>
          <CartaoVidro>
            <Text style={[s.titulo, { color: cores.texto }]}>5 perguntas, 2 minutos</Text>
            <Text style={[s.texto, { color: cores['texto-suave'] }]}>
              {`O check-up pergunta o que você mais quer e como fecha o mês. Na hora, mostra como você está e os 3 próximos passos${dividas.length ? `, como em quantos meses você sai de ${dividas.length === 1 ? 'sua dívida' : `suas ${dividas.length} dívidas`}` : ''}.`}
            </Text>
            <Text style={[s.texto, { color: cores['texto-suave'] }]}>Sem o Plus, o Seu caminho segue só pelo que você anota, sem saber o seu objetivo.</Text>
            <View style={s.botoes}>
              <BotaoSeda titulo={convite} onPress={() => planos.abrir('O check-up do dinheiro faz parte do Homya Plus.')} />
            </View>
          </CartaoVidro>
        </View>
        {planos.janela}
      </Tela>
    );

  const salvar = (novo: Respostas) => {
    const desfazer = mudarCoach({ checkup: { r: novo, em: new Date().toISOString() } });
    if (salvo) aviso('Check-up refeito', { desfazer });
  };

  /* as perguntas, uma por tela */
  if (passo < PERGUNTAS.length) {
    const p = PERGUNTAS[passo];
    return (
      <Tela titulo="Check-up do dinheiro" voltar={['Finanças', '/financas']} aba="financas">
        <View style={s.blocos}>
          <EtapasSeda total={PERGUNTAS.length} atual={passo + 1} rotulo={`Pergunta ${passo + 1} de ${PERGUNTAS.length}`} />
          <Text style={[s.pergunta, { color: cores.texto }]} accessibilityRole="header">
            {p.titulo}
          </Text>
          <View style={s.opcoes}>
            {p.opcoes.map(o => {
              const sel = r[p.id] === o.v;
              return (
                <Pressable
                  key={o.v}
                  accessibilityRole="radio"
                  accessibilityState={{ selected: sel }}
                  onPress={() => setR(x => ({ ...x, [p.id]: o.v }))}
                  style={({ pressed }) => [s.opcao, { borderColor: sel ? cores.texto : cores.borda, backgroundColor: cores['superficie-2'] }, pressed && { opacity: 0.7 }]}>
                  <Text style={[s.opcaoTexto, { color: cores.texto }]}>{o.titulo}</Text>
                  {sel ? <Check size={20} strokeWidth={2} color={cores.texto} /> : null}
                </Pressable>
              );
            })}
          </View>
          <Text style={[s.nota, { color: cores['texto-suave'] }]}>Ninguém além de você vê estas respostas.</Text>
          <View style={s.botoes}>
            <BotaoSeda
              titulo={passo === PERGUNTAS.length - 1 ? 'Ver o resultado' : 'Continuar'}
              disabled={!r[p.id]}
              onPress={() => {
                if (passo === PERGUNTAS.length - 1) {
                  salvar(r);
                  if (!temPlano) setLimites(true);
                }
                setPasso(passo + 1);
              }}
            />
            {passo > 0 ? <LinhaSeda titulo="Voltar uma pergunta" aoTocar={() => setPasso(passo - 1)} /> : null}
          </View>
        </View>
      </Tela>
    );
  }

  if (limites)
    return (
      <Tela titulo="Seus limites" voltar={['Finanças', '/financas']} aba="financas">
        <View style={s.blocos}>
          <Text style={[s.nota, { color: cores['texto-suave'] }]}>Um limite para cada área deixa claro quanto ainda dá no mês e de onde tirar num imprevisto.</Text>
          <MontarLimites aoUsar={() => setLimites(false)} aoPular={() => setLimites(false)} />
        </View>
      </Tela>
    );

  /* o resultado */
  const e = estadoDe(r, dividas.length > 0);
  const E = ESTADOS[e];
  const passos = passosDe(r, { dividas: dividas.length, temReserva: !!pr?.tem, temPlano, temParcelas });
  const frase = fraseDoResultado(e, { porMes, meses: rota?.meses ?? null, dividas: dividas.length, reservaFalta: pr ? pr.resta : null });
  const ir = (x: Passo['ir']) =>
    x === 'dividas' || x === 'anotar-dividas'
      ? router.push('/financas/dividas')
      : x === 'parcelas'
        ? router.push('/financas/parcelas')
        : x === 'objetivos'
          ? router.push('/financas/objetivos')
          : x === 'plano'
            ? router.push('/financas/limites')
            : router.navigate('/financas');
  const semDivida = !dividas.length && r.dividas === 'nao';
  return (
    <Tela titulo="Seu check-up" voltar={['Finanças', '/financas']} aba="financas">
      <View style={s.blocos}>
        <Anel parte={E.parte} cor={cores[E.tom]} fundo={cores.linha} titulo={E.titulo} sub={E.sub} corSub={cores['texto-suave']} />
        <Text style={[s.frase, { color: cores.texto }]}>{frase}</Text>
        {semDivida ? (
          <CartaoVidro>
            <Trilha
              itens={[
                { t: 'Sair do vermelho', d: 'Feito', feito: true },
                {
                  t: 'Reserva para imprevistos',
                  d: pr?.alvo ? `${brl(pr.tem)} guardados · faltam ${brl(pr.resta)}` : 'Meta: 3 meses de contas',
                  parte: pr?.alvo ? pr.pct : undefined,
                  feito: !!pr?.alvo && pr.resta <= 0,
                },
                { t: 'Planejar o mês', d: 'Um limite para cada tipo de gasto', feito: temPlano },
              ]}
            />
            {pr?.alvo && pr.resta > 0 && Number(coach.guardarPorMes) > 0 ? (
              <Text style={[s.texto, { color: cores['texto-suave'] }]}>{`Guardando ${brl(Number(coach.guardarPorMes))} por mês, a reserva fica pronta em ${tempoAte(pr.resta, Number(coach.guardarPorMes))}.`}</Text>
            ) : null}
          </CartaoVidro>
        ) : null}
        {passos.length ? (
          <View style={s.blocoPequeno}>
            <Text style={[s.secao, { color: cores.texto }]}>{`Seus ${passos.length} próximos passos`}</Text>
            <CartaoVidro>
              {passos.map((x, i) => (
                <Pressable key={x.titulo} accessibilityRole="button" onPress={() => ir(x.ir)} style={({ pressed }) => [s.passo, pressed && { opacity: 0.6 }]}>
                  <View style={[s.numero, { backgroundColor: cores['superficie-2'] }]}>
                    <Text style={[s.numeroTexto, { color: i === 0 ? cores[E.tom] : cores.texto }]}>{i + 1}</Text>
                  </View>
                  <Text style={[s.passoTexto, { color: cores.texto }]}>{x.titulo}</Text>
                  {x.selo ? <Text style={[s.selo, { color: cores['texto-suave'] }]}>{x.selo}</Text> : null}
                </Pressable>
              ))}
            </CartaoVidro>
          </View>
        ) : null}
        <View style={s.botoes}>
          {passos[0] ? <BotaoSeda titulo="Começar pelo passo 1" onPress={() => ir(passos[0].ir)} /> : null}
          <LinhaSeda titulo="Refazer o check-up" detalhe="mudar as respostas" aoTocar={() => (setR({}), setPasso(0))} />
        </View>
        <Text style={[s.nota, { color: cores['texto-suave'] }]}>É uma ajuda para se organizar, não uma orientação financeira.</Text>
      </View>
    </Tela>
  );
}

function Anel({ parte, cor, fundo, titulo, sub, corSub }: { parte: number; cor: string; fundo: string; titulo: string; sub: string; corSub: string }) {
  /* o anel (Gus 12/12 12:01Z pediu melhor): maior e mais fino, o trilho mais fino que o arco e o nome com folga dentro */
  const T = tam(210),
    L = tam(9),
    R = (T - L) / 2,
    C = 2 * Math.PI * R;
  return (
    <View style={[s.anel, { width: T, height: T }]} accessibilityLabel={`${titulo}, ${sub}`}>
      <Svg width={T} height={T} style={StyleSheet.absoluteFill}>
        <Circle cx={T / 2} cy={T / 2} r={R} stroke={fundo} strokeWidth={L * 0.5} fill="none" />
        <Circle cx={T / 2} cy={T / 2} r={R} stroke={cor} strokeWidth={L} fill="none" strokeDasharray={`${C * parte} ${C}`} strokeLinecap="round" transform={`rotate(-90 ${T / 2} ${T / 2})`} />
      </Svg>
      <View style={[s.anelMeio, { width: T - L * 6 }]}>
        <Text style={[s.anelTitulo, { color: cor }]} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.7}>
          {titulo}
        </Text>
        <Text style={[s.anelSub, { color: corSub }]}>{sub}</Text>
      </View>
    </View>
  );
}

function Trilha({ itens }: { itens: { t: string; d: string; feito: boolean; parte?: number }[] }) {
  const { cores } = useSeda();
  const atual = itens.findIndex(x => !x.feito);
  return (
    <View style={s.trilha}>
      {itens.map((x, i) => {
        const apagado = atual >= 0 && i > atual;
        return (
          <View key={x.t} style={[s.trilhaLinha, apagado && { opacity: 0.5 }]}>
            <View style={[s.bola, { backgroundColor: x.feito ? cores['superficie-2'] : i === atual ? cores.acao : cores['superficie-2'] }]}>
              {x.feito ? <Check size={18} strokeWidth={2.5} color={cores.ok} /> : <Text style={[s.numeroTexto, { color: i === atual ? cores['acao-texto'] : cores['texto-suave'] }]}>{i + 1}</Text>}
            </View>
            <View style={s.flex}>
              <Text style={[s.passoTexto, { color: cores.texto }]}>{x.t}</Text>
              <Text style={[s.nota, { color: cores['texto-suave'] }]}>{x.d}</Text>
              {x.parte != null && i === atual ? (
                <View style={s.barra}>
                  <BarraSeda parte={Math.min(1, x.parte)} rotulo={x.d} />
                </View>
              ) : null}
            </View>
          </View>
        );
      })}
    </View>
  );
}

const s = StyleSheet.create({
  blocos: { gap: ESPACO_SEDA[6] },
  blocoPequeno: { gap: ESPACO_SEDA[3] },
  flex: { flex: 1, gap: tam(2) },
  titulo: { fontSize: tam(18), fontFamily: FONTE.media },
  texto: { fontSize: tam(15), lineHeight: tam(21), fontFamily: FONTE.regular, marginTop: ESPACO_SEDA[2] },
  nota: { fontSize: tam(13), lineHeight: tam(18), fontFamily: FONTE.regular },
  pergunta: { fontSize: tam(28), lineHeight: tam(34), fontFamily: FONTE.media, letterSpacing: -tam(0.5) },
  opcoes: { gap: ESPACO_SEDA[3] },
  opcao: { flexDirection: 'row', alignItems: 'center', gap: ESPACO_SEDA[3], minHeight: tam(60), paddingHorizontal: ESPACO_SEDA[5], borderWidth: 1, borderRadius: RAIO_SEDA.cartao },
  opcaoTexto: { flex: 1, fontSize: tam(17), fontFamily: FONTE.regular },
  botoes: { gap: ESPACO_SEDA[2] },
  frase: { fontSize: tam(22), lineHeight: tam(28), fontFamily: FONTE.media, textAlign: 'center' },
  secao: { fontSize: tam(17), fontFamily: FONTE.media },
  passo: { flexDirection: 'row', alignItems: 'center', gap: ESPACO_SEDA[3], minHeight: tam(56), paddingVertical: ESPACO_SEDA[2] },
  numero: { width: tam(40), height: tam(40), borderRadius: tam(12), alignItems: 'center', justifyContent: 'center' },
  numeroTexto: { fontSize: tam(16), fontFamily: FONTE.media },
  passoTexto: { flex: 1, fontSize: tam(16), fontFamily: FONTE.regular },
  selo: { fontSize: tam(13), fontFamily: FONTE.media },
  anel: { alignSelf: 'center', alignItems: 'center', justifyContent: 'center' },
  anelMeio: { alignItems: 'center', gap: tam(4) },
  anelTitulo: { fontSize: tam(24), fontFamily: FONTE.media, textAlign: 'center' },
  anelSub: { fontSize: tam(14), fontFamily: FONTE.regular },
  trilha: { gap: ESPACO_SEDA[5] },
  trilhaLinha: { flexDirection: 'row', gap: ESPACO_SEDA[3], alignItems: 'flex-start' },
  bola: { width: tam(32), height: tam(32), borderRadius: tam(16), alignItems: 'center', justifyContent: 'center' },
  barra: { marginTop: ESPACO_SEDA[2] },
});
