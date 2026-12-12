/* Sair das dívidas com a Mya (Finanças completa, lote 4; telas m1 e m2 aprovadas pelo Gus em 12/12/2026 09:50Z). Só no Plus.
   Uma conversa de toques: a Mya conta as dívidas, pergunta do rotativo (e explica quanto ele custa), se o banco ofereceu parcelar a
   fatura, quanto dá por mês e se vai entrar dinheiro extra; depois monta a rota (regras/coach.ts: rotaDaMya) com o mês de ficar
   livre. Tudo por regra, sem gastar pedidos: a Mya só conversa, nunca indica banco, empréstimo ou investimento. "Usar esta rota"
   grava o valor por mês e a ordem no plano pessoal (money_coach), com o Desfazer; "Mudar algo" refaz as perguntas. "Escreva para a
   Mya" abre o chat. No Grátis, um exemplo da conversa (o que a pessoa perde, regra do Plus) e o convite. */
import { useEffect, useMemo, useState, type ReactNode } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';

import { useJanelaPlanos, useTextoDoConvite, useTravas } from '@/components/eu/Plus';
import { BotaoSeda, Campo, CartaoVidro, DivisorSeda, Pilula, useAviso } from '@/components/ui';
import { Mya } from '@/components/ui/mya';
import { Tela } from '@/components/ui/Tela';
import { pedirFocoNoChat } from '@/dados/focoDoChat';
import { useCoach, useDividas } from '@/dados/financas';
import { custoDoRotativo, ehRotativo, rotaDaMya } from '@/dados/regras/coach';
import { lerValor } from '@/dados/regras/compras';
import { mesLivre, somaDasMinimas, type Ordem } from '@/dados/regras/dividas';
import { brl, mesChave, nomeMes } from '@/lib/datas';
import { useSeda } from '@/tema/TemaProvider';
import { ESPACO_SEDA, RAIO_SEDA } from '@/tema/seda';
import { FONTE } from '@/tema/tokens';
import { tam } from '@/tema/escala';

const real = (v: number) => brl(v).replace(/,00$/, '');
const para50 = (v: number) => Math.ceil(v / 50) * 50;
type Parcelar = 'ja' | 'naosei' | 'nao';
const PARCELAR: { v: Parcelar; titulo: string }[] = [
  { v: 'ja', titulo: 'Já ofereceu' },
  { v: 'naosei', titulo: 'Não sei' },
  { v: 'nao', titulo: 'Não ofereceu' },
];
const EXTRAS = [0, 300, 500, 1000];

export default function PaginaCoach() {
  const router = useRouter();
  const aviso = useAviso();
  const { cores } = useSeda();
  const { gratis } = useTravas();
  const planos = useJanelaPlanos();
  const convite = useTextoDoConvite();
  const { dividas } = useDividas();
  const { coach, mudarCoach } = useCoach();
  const k = mesChave();

  /* as respostas, uma por vez (null = ainda não respondeu) */
  const [rotativo, setRotativo] = useState<boolean | null>(null);
  const [parcelar, setParcelar] = useState<Parcelar | null>(null);
  const [porMes, setPorMes] = useState<number | null>(null);
  const [extra, setExtra] = useState<number | null>(null);
  const [outroExtra, setOutroExtra] = useState<string | null>(null);
  const [outroPorMes, setOutroPorMes] = useState<string | null>(null);
  const [erroPorMes, setErroPorMes] = useState<string | undefined>();
  const [erroExtra, setErroExtra] = useState<string | undefined>();
  const [montando, setMontando] = useState(false);
  const [verPorque, setVerPorque] = useState(false);

  const cartao = useMemo(() => [...dividas].filter(ehRotativo).sort((a, b) => b.juros - a.juros)[0] ?? null, [dividas]);
  const total = dividas.reduce((t, d) => t + d.saldo, 0);
  const minimas = Math.ceil(somaDasMinimas(dividas));
  const salvo = Number(coach.porMes) || 0;
  /* os valores por mês em um toque: o que já está nas Dívidas, um pouco acima das mínimas e um esforço maior */
  const opcoesPorMes = useMemo(() => [...new Set([salvo >= minimas ? salvo : 0, para50(minimas * 1.2), para50(minimas * 1.5), para50(minimas * 2)].filter(v => v >= minimas))].sort((a, b) => a - b).slice(0, 4), [salvo, minimas]);
  const ordem: Ordem = rotativo ? 'juros' : coach.ordem === 'menor' ? 'menor' : 'juros';
  const pronta = porMes != null && extra != null;
  useEffect(() => {
    if (!pronta) return;
    setMontando(true);
    const t = setTimeout(() => setMontando(false), 900);
    return () => clearTimeout(t);
  }, [pronta]);
  const r = useMemo(
    () => (pronta ? rotaDaMya({ k, dividas, porMes: porMes!, ordem, rotativo: !!rotativo, parcelar, extra: extra! }) : null),
    [pronta, k, dividas, porMes, ordem, rotativo, parcelar, extra],
  );

  const recomecar = () => (setRotativo(null), setParcelar(null), setPorMes(null), setExtra(null), setOutroExtra(null), setOutroPorMes(null), setVerPorque(false));
  const escrever = () => (pedirFocoNoChat(), router.push('/pedir'));

  if (gratis)
    return (
      <Tela titulo="Sair das dívidas com a Mya" voltar={['Dívidas', '/financas/dividas']} aba="financas">
        <View style={s.blocos}>
          <View style={s.exemplo} accessibilityLabel="Exemplo de conversa com a Mya">
            <Fala>Vi 3 dívidas, somando R$ 6.600. O cartão está no rotativo?</Fala>
            <Resposta>Sim, pago só o mínimo</Resposta>
            <Fala>Então ele vem primeiro. Cada R$ 100 no rotativo custa R$ 14 por mês. Em 1 ano, viram R$ 482.</Fala>
          </View>
          <CartaoVidro>
            <Text style={[s.titulo, { color: cores.texto }]}>A Mya monta a sua rota para sair das dívidas</Text>
            <Text style={[s.texto, { color: cores['texto-suave'] }]}>Ela pergunta o que importa, explica os juros e mostra mês a mês o que pagar, até o mês em que você fica livre.</Text>
            <View style={s.botoes}>
              <BotaoSeda titulo={convite} onPress={() => planos.abrir('A Mya como coach das dívidas faz parte do Homya Plus.')} />
            </View>
          </CartaoVidro>
        </View>
        {planos.janela}
      </Tela>
    );

  if (!dividas.length)
    return (
      <Tela titulo="Sair das dívidas com a Mya" voltar={['Dívidas', '/financas/dividas']} aba="financas">
        <View style={s.blocos}>
          <Fala>Você não tem dívida anotada. Anote cartão, empréstimo ou crediário e eu monto a sua rota.</Fala>
          <BotaoSeda titulo="Anotar uma dívida" onPress={() => router.replace('/financas/dividas')} />
        </View>
      </Tela>
    );

  const custo = cartao ? custoDoRotativo(cartao.juros) : null;
  /* a ordem das perguntas: rotativo (só se há cartão de juros altos) → parcelar (só se sim) → por mês → extra */
  const precisaRotativo = !!cartao;
  const vezDoPorMes = !precisaRotativo || rotativo === false || (rotativo === true && parcelar != null);
  const livre = r?.rota.meses != null ? mesLivre(k, r.rota.meses) : null;

  return (
    <Tela titulo="Sair das dívidas com a Mya" voltar={['Dívidas', '/financas/dividas']} aba="financas">
      <View style={s.blocos}>
        <Fala>
          {`Vi ${dividas.length === 1 ? '1 dívida' : `${dividas.length} dívidas`}, somando ${real(Math.round(total))}.${precisaRotativo ? ` Antes de montar a rota, uma pergunta: o ${cartao!.nome} está no rotativo?` : ''}`}
        </Fala>
        {precisaRotativo && rotativo == null ? (
          <Escolhas
            opcoes={[
              { titulo: 'Sim, pago só o mínimo', aoTocar: () => setRotativo(true) },
              { titulo: 'Não', aoTocar: () => setRotativo(false) },
            ]}
          />
        ) : null}
        {rotativo != null ? <Resposta>{rotativo ? 'Sim, pago só o mínimo' : 'Não'}</Resposta> : null}

        {rotativo && custo ? (
          <Fala>{`Então ele vem primeiro. Cada R$ 100 que fica no rotativo custa R$ ${custo.porMes} por mês. Em 1 ano, viram ${real(custo.emUmAno)}.\n\nSeu banco já ofereceu parcelar a fatura?`}</Fala>
        ) : null}
        {rotativo && parcelar == null ? <Escolhas opcoes={PARCELAR.map(p => ({ titulo: p.titulo, aoTocar: () => setParcelar(p.v) }))} /> : null}
        {parcelar ? <Resposta>{PARCELAR.find(p => p.v === parcelar)!.titulo}</Resposta> : null}

        {vezDoPorMes ? <Fala>{`Quanto dá para pagar por mês, somando todas? Só as parcelas mínimas dão ${real(minimas)}.`}</Fala> : null}
        {vezDoPorMes && porMes == null ? (
          outroPorMes == null ? (
            <Escolhas opcoes={[...opcoesPorMes.map(v => ({ titulo: real(v), aoTocar: () => setPorMes(v) })), { titulo: 'Outro valor', aoTocar: () => setOutroPorMes('') }]} />
          ) : (
            <View>
              <Campo rotulo="Quanto por mês (R$)" value={outroPorMes} onChangeText={t => (setOutroPorMes(t), setErroPorMes(undefined))} mascara="decimal" placeholder="0,00" erro={erroPorMes} autoFocus />
              <BotaoSeda
                titulo="Pronto"
                onPress={() => {
                  const v = lerValor(outroPorMes);
                  if (v == null || Number.isNaN(v) || v < minimas) return setErroPorMes(`Escreva ${real(minimas)} ou mais (a soma das mínimas).`);
                  setPorMes(v);
                }}
              />
            </View>
          )
        ) : null}
        {porMes != null ? <Resposta>{real(porMes)}</Resposta> : null}

        {porMes != null ? <Fala>Vai entrar algum dinheiro extra, como 13º, férias ou restituição?</Fala> : null}
        {porMes != null && extra == null ? (
          outroExtra == null ? (
            <Escolhas opcoes={[...EXTRAS.map(v => ({ titulo: v ? real(v) : 'Não', aoTocar: () => setExtra(v) })), { titulo: 'Outro valor', aoTocar: () => setOutroExtra('') }]} />
          ) : (
            <View>
              <Campo rotulo="Quanto vai entrar (R$)" value={outroExtra} onChangeText={t => (setOutroExtra(t), setErroExtra(undefined))} mascara="decimal" placeholder="0,00" erro={erroExtra} autoFocus />
              <BotaoSeda
                titulo="Pronto"
                onPress={() => {
                  const v = lerValor(outroExtra);
                  if (v == null || Number.isNaN(v) || v < 0) return setErroExtra('Escreva só o número, como 800,00.');
                  setExtra(v);
                }}
              />
            </View>
          )
        ) : null}
        {extra != null ? <Resposta>{extra ? real(extra) : 'Não'}</Resposta> : null}

        {pronta && montando ? <Fala pensando>Montando a sua rota…</Fala> : null}
        {r && !montando ? (
          <>
            <Fala>
              {r.rota.meses != null
                ? 'Aqui está a sua rota. Ela muda sozinha se entrar um imprevisto ou uma renda extra.'
                : 'Com esse valor, os juros crescem mais que o pagamento e as dívidas não acabam. Tente um valor maior por mês.'}
            </Fala>
            {r.rota.meses != null ? (
              <CartaoVidro>
                <View style={s.rotaTopo}>
                  <Text style={[s.titulo, s.flex, { color: cores.texto }]}>Sua rota</Text>
                  {livre ? <Pilula tom="ok">{`livres em ${nomeMes(livre).slice(0, 3)}/${livre.slice(0, 4)}`}</Pilula> : null}
                </View>
                {r.passos.map((p, i) => (
                  <View key={i}>
                    {i ? <DivisorSeda /> : null}
                    <View style={s.passo}>
                      <View style={[s.numero, { backgroundColor: p.extra ? cores['ok-fundo'] : cores.superficie }]}>
                        <Text style={[s.numeroTexto, { color: p.extra ? cores.ok : cores.texto }]}>{p.extra ? '+' : String(i + 1)}</Text>
                      </View>
                      <View style={s.flex}>
                        <Text style={[s.passoTitulo, { color: cores.texto }]}>{p.titulo}</Text>
                        <Text style={[s.passoTexto, { color: cores['texto-suave'] }]}>{p.texto}</Text>
                      </View>
                    </View>
                  </View>
                ))}
              </CartaoVidro>
            ) : null}
            {verPorque ? <Fala>{r.porque}</Fala> : null}
            <Text style={[s.nota, { color: cores['texto-suave'] }]}>A Mya explica caminhos, mas não indica banco, empréstimo ou investimento.</Text>
            <View style={s.botoes}>
              {r.rota.meses != null ? (
                <BotaoSeda
                  titulo="Usar esta rota"
                  onPress={() => {
                    aviso(`Rota salva: ${real(porMes!)} por mês`, { desfazer: mudarCoach({ porMes: porMes!, ordem }) });
                    router.replace('/financas/dividas');
                  }}
                />
              ) : null}
              <View style={s.lado}>
                {r.rota.meses != null && !verPorque ? <BotaoSeda titulo="Por que nessa ordem?" contorno onPress={() => setVerPorque(true)} /> : null}
                <BotaoSeda titulo="Mudar algo" contorno onPress={recomecar} />
              </View>
            </View>
          </>
        ) : null}

        <Pressable accessibilityRole="button" accessibilityLabel="Escreva para a Mya" onPress={escrever} style={({ pressed }) => [s.campo, { borderColor: cores.borda, backgroundColor: cores.superficie }, pressed && { opacity: 0.7 }]}>
          <Text style={[s.texto, s.flex, { color: cores['texto-suave'] }]}>Escreva para a Mya</Text>
          <Mya tamanho={32} parada />
        </Pressable>
      </View>
    </Tela>
  );
}

function Fala({ children, pensando }: { children: ReactNode; pensando?: boolean }) {
  const { cores } = useSeda();
  return (
    <View style={s.fala}>
      <Mya tamanho={36} momento={pensando ? 'pensando' : 'pronto'} parada={!pensando} />
      <Text style={[pensando ? s.pensando : s.falaTexto, s.flex, { color: pensando ? cores['texto-suave'] : cores.texto }]} accessibilityLiveRegion="polite">
        {children}
      </Text>
    </View>
  );
}

function Resposta({ children }: { children: string }) {
  const { cores } = useSeda();
  return (
    <View style={[s.resposta, { backgroundColor: cores.superficie }]}>
      <Text style={[s.falaTexto, { color: cores.texto }]}>{children}</Text>
    </View>
  );
}

/* as respostas em um toque: pílulas com contorno numa linha só, com rolagem (regra das pílulas, Gus 02/11) */
function Escolhas({ opcoes }: { opcoes: { titulo: string; aoTocar: () => void }[] }) {
  const { cores } = useSeda();
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={s.escolhas}>
      {opcoes.map(o => (
        <Pressable key={o.titulo} accessibilityRole="button" onPress={o.aoTocar} style={({ pressed }) => [s.escolha, { borderColor: cores.borda }, pressed && { opacity: 0.7 }]}>
          <Text style={[s.escolhaTexto, { color: cores.texto }]}>{o.titulo}</Text>
        </Pressable>
      ))}
    </ScrollView>
  );
}

const s = StyleSheet.create({
  blocos: { gap: ESPACO_SEDA[5] },
  flex: { flex: 1 },
  exemplo: { gap: ESPACO_SEDA[4], opacity: 0.85 },
  titulo: { fontSize: tam(18), fontFamily: FONTE.media },
  texto: { fontSize: tam(16), lineHeight: tam(22), fontFamily: FONTE.regular, marginTop: ESPACO_SEDA[2] },
  nota: { fontSize: tam(13), lineHeight: tam(18), fontFamily: FONTE.regular },
  botoes: { gap: ESPACO_SEDA[2] },
  lado: { flexDirection: 'row', gap: ESPACO_SEDA[2], flexWrap: 'wrap' },
  fala: { flexDirection: 'row', alignItems: 'flex-start', gap: ESPACO_SEDA[3] },
  falaTexto: { fontSize: tam(17), lineHeight: tam(24), fontFamily: FONTE.regular },
  pensando: { fontSize: tam(15), lineHeight: tam(36), fontFamily: FONTE.regular },
  resposta: { alignSelf: 'flex-end', maxWidth: '85%', borderRadius: RAIO_SEDA.pilula, paddingHorizontal: ESPACO_SEDA[4], paddingVertical: ESPACO_SEDA[3] },
  escolhas: { flexDirection: 'row', gap: ESPACO_SEDA[2] },
  escolha: { minHeight: 44, borderRadius: RAIO_SEDA.pilula, borderWidth: 1, paddingHorizontal: ESPACO_SEDA[4], justifyContent: 'center' },
  escolhaTexto: { fontSize: tam(16), fontFamily: FONTE.regular },
  rotaTopo: { flexDirection: 'row', alignItems: 'center', gap: ESPACO_SEDA[2], marginBottom: ESPACO_SEDA[2] },
  passo: { flexDirection: 'row', gap: ESPACO_SEDA[3], paddingVertical: ESPACO_SEDA[3] },
  numero: { width: tam(30), height: tam(30), borderRadius: tam(15), alignItems: 'center', justifyContent: 'center' },
  numeroTexto: { fontSize: tam(15), fontFamily: FONTE.media },
  passoTitulo: { fontSize: tam(17), fontFamily: FONTE.media },
  passoTexto: { fontSize: tam(15), lineHeight: tam(21), fontFamily: FONTE.regular, marginTop: 2 },
  campo: { flexDirection: 'row', alignItems: 'center', gap: ESPACO_SEDA[3], minHeight: 56, borderRadius: RAIO_SEDA.pilula, borderWidth: 1, paddingHorizontal: ESPACO_SEDA[4], marginTop: ESPACO_SEDA[4] },
});
