/* Negociar uma dívida (Finanças completa, lote 4; tela n4 aprovada pelo Gus em 12/12/2026 10:15Z). No alto, quanto falta e os juros;
   depois, as 3 perguntas para fazer antes de aceitar (marcar uma a uma) e as propostas que a pessoa recebeu (até 4: em vezes ou à
   vista). O Homya compara pelo total e pelo que cabe: a parcela cabe se for até a parcela de hoje mais o que sobra no mês; o à vista
   cabe se a reserva cobre. Selos "melhor", "mais cara" e "não dá" e uma frase com a diferença (regras/coach.ts). "Aceitei a X" muda a
   dívida (quanto falta = o total, a parcela = a da proposta, sem juros) com o Desfazer, e tudo pode ser mudado depois na janela da
   dívida. As propostas ficam no cfg da dívida (goals.cfg.neg), sem migração. Nunca indica banco, empréstimo ou investimento. */
import { useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Check } from 'lucide-react-native';

import { useGuardar } from '@/components/dinheiro/Guardar';
import { BotaoSeda, Campo, CartaoVidro, DivisorSeda, JanelaSeda, Pilula, PilulasEscolha, SecaoSeda, useAviso } from '@/components/ui';
import { Tela } from '@/components/ui/Tela';
import { useDados } from '@/dados/dados';
import { useDadosDinheiro, useDinheiro } from '@/dados/dinheiro';
import { useDividas } from '@/dados/financas';
import { ehReserva } from '@/dados/regras/caminho';
import { avaliarPropostas, LETRA, lerNegocia, MAX_PROPOSTAS, PERGUNTAS_ANTES, type Avaliada, type Proposta } from '@/dados/regras/coach';
import { lerValor } from '@/dados/regras/compras';
import { pagamentoDe, totalDoMes } from '@/dados/regras/dinheiro';
import { minimaDe } from '@/dados/regras/dividas';
import { centavos } from '@/dados/regras/partes';
import { podeLancar } from '@/dados/regras/guardar';
import { brl, hojeStr, mesChave, somarMeses } from '@/lib/datas';
import { useSeda } from '@/tema/TemaProvider';
import { ESPACO_SEDA, RAIO_SEDA } from '@/tema/seda';
import { FONTE } from '@/tema/tokens';
import { tam } from '@/tema/escala';

/* sem os centavos quando o valor é redondo (R$ 260, não R$ 260,00) */
const real = (v: number) => brl(v).replace(/,00$/, '');
const escrito = (v: number | undefined) => (v ? v.toFixed(2).replace('.', ',') : '');

export default function PaginaNegociar() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const router = useRouter();
  const aviso = useAviso();
  const { cores } = useSeda();
  const { dados, eu } = useDados();
  const d0 = useDadosDinheiro();
  const { dividas, salvarDivida, mudarCfg, mudarLinha } = useDividas();
  const { mudarRepeticao } = useDinheiro();
  const { lista, prog } = useGuardar('tudo');
  const d = dividas.find(x => x.id === id) ?? null;
  /* a dívida ligada a uma conta de Finanças: ao aceitar, a conta muda junto (Gus 12/12 14:37Z) */
  const conta = d?.g.bill_id ? (dados.contas.find(c => c.id === d.g.bill_id) ?? null) : null;
  const neg = useMemo(() => lerNegocia(d?.g.cfg?.neg), [d?.g.cfg?.neg]);
  const [janela, setJanela] = useState<{ i: number | null } | null>(null);

  /* o que dá por mês para esta dívida: a parcela de hoje mais o que sobra no mês; à vista, o que tem na reserva */
  const k = mesChave(),
    hoje = hojeStr();
  /* com sinal: no vermelho, a folga encolhe (a parcela nova só cabe se cobrir também o que falta no mês) */
  const sobra = useMemo(() => totalDoMes(d0, k, eu ?? '', hoje, 'tudo').sobra, [d0, k, eu, hoje]);
  const reserva = lista.find(g => g.kind === 'save' && ehReserva(g.title) && podeLancar(g, eu ?? '', dados.membros));
  const naReserva = reserva ? prog(reserva).tem : 0;
  const folga = d ? minimaDe(d) + sobra : 0;
  const av = useMemo(() => avaliarPropostas(neg.p, { folga, reserva: naReserva }), [neg.p, folga, naReserva]);

  if (!d)
    return (
      <Tela titulo="Negociar" voltar={['Dívidas', '/financas/dividas']} aba="financas">
        <CartaoVidro>
          <Text style={[s.texto, { color: cores['texto-suave'] }]}>Esta dívida acabou ou não está mais com você.</Text>
        </CartaoVidro>
      </Tela>
    );

  const gravar = (patch: Partial<typeof neg>, msg?: string) => {
    const desfazer = mudarCfg(d, { neg: { ...neg, ...patch } });
    if (msg) aviso(msg, { desfazer });
  };
  const aceitar = (i: number) => {
    const p = neg.p[i];
    const total = av.lista[i].total;
    const msg = p.av ? `${d.nome}: à vista de ${real(p.v)}` : `${d.nome}: ${p.n}x de ${real(p.v)}`;
    const cfg = { ...(d.g.cfg ?? {}), juros: undefined, minimo: p.v, neg: undefined };
    const semConta = () => salvarDivida({ nome: d.nome, falta: total, juros: 0, minimo: p.v, dia: d.dia, cfg: { neg: undefined } }, d);
    if (conta) {
      /* a conta ligada vira a do acordo: a antiga encerra (os meses pagos ficam no histórico) e a nova começa no primeiro mês sem
         registro (pago ou "deixar neste mês"; à vista: uma vez só), em reais (o valor da proposta é em reais) e no mesmo bolso; a
         dívida passa a contar só a conta nova, então o alvo = o que já foi pago fora dela + o total */
      const temRegistro = !!pagamentoDe(conta, k, dados.pagamentos);
      const r = mudarRepeticao(
        {
          titulo: conta.title,
          valor: p.v,
          varia: false,
          dia: conta.due_day ?? d.dia ?? 10,
          repete: p.av ? '0' : 'p',
          parcelas: p.av ? null : (p.n ?? 1),
          mes: temRegistro ? somarMeses(k, 1) : k,
          soEu: !!conta.private,
          bolso: conta.pocket ?? null,
          moeda: null,
          quemPaga: conta.assigned_to ?? null,
        },
        conta,
        k,
      );
      if (r.id) {
        const pagoFora = prog({ ...d.g, bill_id: null }).tem;
        const volta = mudarLinha(d, { bill_id: r.id, target: centavos(pagoFora + total), cfg });
        aviso(msg, { desfazer: () => (volta(), r.desfazer()) });
      } else {
        /* não deu para criar a conta do acordo: a antiga volta como estava e só a dívida muda */
        r.desfazer();
        aviso(msg, { desfazer: semConta() });
      }
    } else aviso(msg, { desfazer: semConta() });
    router.replace('/financas/dividas');
  };

  return (
    <Tela titulo={`Negociar ${d.nome.toLowerCase()}`} voltar={['Dívidas', '/financas/dividas']} aba="financas">
      <View style={s.blocos}>
        <Text style={[s.sub, { color: cores['texto-suave'] }]}>{[`Deve ${real(d.saldo)}`, d.juros ? `${String(d.juros).replace('.', ',')}% ao mês` : null].filter(Boolean).join(' · ')}</Text>

        <CartaoVidro>
          <Text style={[s.titulo, { color: cores.texto }]}>Pergunte antes de aceitar</Text>
          {PERGUNTAS_ANTES.map((q, i) => (
            <Pressable
              key={q}
              accessibilityRole="checkbox"
              accessibilityState={{ checked: neg.q[i] }}
              onPress={() => gravar({ q: neg.q.map((x, j) => (j === i ? !x : x)) })}
              style={({ pressed }) => [s.pergunta, pressed && { opacity: 0.7 }]}>
              <Text style={[s.texto, s.flex, { color: cores.texto }]}>{q}</Text>
              <View style={[s.check, neg.q[i] ? { backgroundColor: cores.texto, borderColor: cores.texto } : { borderColor: cores['texto-suave'] }]}>
                {neg.q[i] ? <Check color={cores.fundo} size={tam(16)} strokeWidth={3} /> : null}
              </View>
            </Pressable>
          ))}
        </CartaoVidro>

        <SecaoSeda
          titulo="Propostas que você recebeu"
          acao={neg.p.length < MAX_PROPOSTAS ? { titulo: 'Anotar ›', aoTocar: () => setJanela({ i: null }), rotulo: 'Anotar uma proposta' } : undefined}>
          {neg.p.length ? (
            <CartaoVidro>
              {av.lista.map((p, i) => (
                <View key={i}>
                  {i ? <DivisorSeda /> : null}
                  <LinhaProposta p={p} i={i} naReserva={naReserva} aoTocar={() => setJanela({ i })} />
                </View>
              ))}
            </CartaoVidro>
          ) : (
            <CartaoVidro>
              <Text style={[s.texto, { color: cores['texto-suave'] }]}>Anote cada proposta do banco ou da loja: em quantas vezes e de quanto, ou o valor à vista. O Homya mostra qual sai mais barato e cabe no seu mês.</Text>
              <View style={s.botoes}>
                <BotaoSeda titulo="Anotar uma proposta" onPress={() => setJanela({ i: null })} />
              </View>
            </CartaoVidro>
          )}
        </SecaoSeda>

        {av.frase ? (
          <CartaoVidro>
            <Text style={[s.frase, { color: cores.texto }]} accessibilityLiveRegion="polite">
              {av.frase}
            </Text>
          </CartaoVidro>
        ) : null}

        {av.melhor >= 0 && conta ? (
          <Text style={[s.nota, { color: cores['texto-suave'] }]}>{`Ao aceitar, a conta “${conta.title}” em Finanças muda junto para o valor e as vezes novos. Os meses já pagos ficam no histórico.`}</Text>
        ) : null}
        {av.melhor >= 0 ? <BotaoSeda titulo={`Aceitei a ${LETRA(av.melhor)}`} onPress={() => aceitar(av.melhor)} /> : null}
        <Text style={[s.nota, { color: cores['texto-suave'] }]}>O Homya compara as propostas que você escreveu. Não indica banco nem empréstimo.</Text>
      </View>

      <JanelaSeda aberta={!!janela} titulo={janela?.i != null ? `Proposta ${LETRA(janela.i)}` : 'Nova proposta'} aoFechar={() => setJanela(null)}>
        {janela ? (
          <FormProposta
            key={janela.i ?? 'nova'}
            p={janela.i != null ? neg.p[janela.i] : null}
            aoSalvar={p => {
              setJanela(null);
              const ps = janela.i != null ? neg.p.map((x, j) => (j === janela.i ? p : x)) : [...neg.p, p];
              gravar({ p: ps }, janela.i != null ? 'Proposta salva' : 'Proposta anotada');
            }}
            aoTirar={
              janela.i != null
                ? () => {
                    const i = janela.i!;
                    setJanela(null);
                    gravar({ p: neg.p.filter((_, j) => j !== i) }, 'Proposta tirada');
                  }
                : undefined
            }
          />
        ) : null}
      </JanelaSeda>
    </Tela>
  );
}

function LinhaProposta({ p, i, naReserva, aoTocar }: { p: Avaliada; i: number; naReserva: number; aoTocar: () => void }) {
  const { cores } = useSeda();
  return (
    <Pressable accessibilityRole="button" onPress={aoTocar} style={({ pressed }) => [s.proposta, pressed && { opacity: 0.7 }]}>
      <View style={s.flex}>
        <Text style={[s.propostaTitulo, { color: cores.texto }]}>{`${LETRA(i)} · ${p.av ? `à vista ${real(p.v)}` : `${p.n}x de ${real(p.v)}`}`}</Text>
        <Text style={[s.pequeno, { color: cores['texto-suave'] }]}>{p.av && !p.cabe ? `você tem ${real(naReserva)} na reserva` : `total ${real(p.total)}`}</Text>
      </View>
      {p.selo === 'melhor' ? (
        <Pilula tom="ok">melhor</Pilula>
      ) : p.selo === 'mais cara' ? (
        <Pilula tom="erro">mais cara</Pilula>
      ) : p.selo === 'não dá' ? (
        <View style={[s.selo, { backgroundColor: cores.superficie, borderColor: cores.borda }]}>
          <Text style={[s.seloTexto, { color: cores['texto-suave'] }]}>não dá</Text>
        </View>
      ) : null}
    </Pressable>
  );
}

function FormProposta({ p, aoSalvar, aoTirar }: { p: Proposta | null; aoSalvar: (p: Proposta) => void; aoTirar?: () => void }) {
  const { cores } = useSeda();
  const [como, setComo] = useState<'vezes' | 'vista'>(p?.av ? 'vista' : 'vezes');
  const [vezes, setVezes] = useState(p?.n ? String(p.n) : '');
  const [valor, setValor] = useState(escrito(p?.v));
  const [e, setE] = useState<{ vezes?: string; valor?: string }>({});
  const salvar = () => {
    const v = lerValor(valor),
      n = Number(vezes);
    const x: typeof e = {};
    if (como === 'vezes' && (!Number.isInteger(n) || n < 1 || n > 120)) x.vezes = 'De 1 a 120 vezes.';
    if (v == null || Number.isNaN(v) || v <= 0) x.valor = como === 'vista' ? 'Escreva o valor à vista, como 2.900,00.' : 'Escreva o valor da parcela, como 330,00.';
    setE(x);
    if (Object.keys(x).length) return;
    aoSalvar(como === 'vista' ? { v: v as number, av: true } : { n, v: v as number });
  };
  return (
    <View>
      <PilulasEscolha
        rotulo="Como é"
        opcoes={[
          { v: 'vezes', titulo: 'Em vezes' },
          { v: 'vista', titulo: 'À vista' },
        ]}
        valor={como}
        aoEscolher={v => (setComo(v as 'vezes' | 'vista'), setE({}))}
      />
      {como === 'vezes' ? (
        <Campo rotulo="Quantas vezes" value={vezes} onChangeText={t => (setVezes(t.replace(/\D/g, '').slice(0, 3)), setE({}))} keyboardType="number-pad" maxLength={3} erro={e.vezes} autoFocus={!p} />
      ) : null}
      <Campo rotulo={como === 'vista' ? 'Valor à vista (R$)' : 'Valor de cada parcela (R$)'} value={valor} onChangeText={t => (setValor(t), setE({}))} mascara="decimal" placeholder="0,00" erro={e.valor} />
      <View style={s.botoes}>
        <BotaoSeda titulo="Salvar" onPress={salvar} />
        {aoTirar ? <BotaoSeda titulo="Tirar esta proposta" contorno onPress={aoTirar} /> : null}
      </View>
      <Text style={[s.nota, { color: cores['texto-suave'] }]}>Vale anotar mesmo a que parece ruim: comparar pelo total mostra quanto cada uma custa de verdade.</Text>
    </View>
  );
}

const s = StyleSheet.create({
  blocos: { gap: ESPACO_SEDA[6] },
  flex: { flex: 1 },
  sub: { fontSize: tam(15), fontFamily: FONTE.regular, marginTop: -ESPACO_SEDA[4] },
  titulo: { fontSize: tam(17), fontFamily: FONTE.media, marginBottom: ESPACO_SEDA[2] },
  texto: { fontSize: tam(16), lineHeight: tam(22), fontFamily: FONTE.regular },
  frase: { fontSize: tam(17), lineHeight: tam(24), fontFamily: FONTE.regular },
  pequeno: { fontSize: tam(14), fontFamily: FONTE.regular, marginTop: 2, fontVariant: ['tabular-nums'] },
  nota: { fontSize: tam(13), lineHeight: tam(18), fontFamily: FONTE.regular, marginTop: ESPACO_SEDA[3] },
  botoes: { gap: ESPACO_SEDA[2], marginTop: ESPACO_SEDA[3] },
  pergunta: { flexDirection: 'row', alignItems: 'center', gap: ESPACO_SEDA[3], minHeight: 48 },
  check: { width: tam(26), height: tam(26), borderRadius: tam(8), borderWidth: 2, alignItems: 'center', justifyContent: 'center' },
  proposta: { flexDirection: 'row', alignItems: 'center', gap: ESPACO_SEDA[3], minHeight: 64, paddingVertical: ESPACO_SEDA[2] },
  propostaTitulo: { fontSize: tam(17), fontFamily: FONTE.media, fontVariant: ['tabular-nums'] },
  selo: { borderRadius: RAIO_SEDA.pilula, borderWidth: 1, paddingHorizontal: ESPACO_SEDA[3], paddingVertical: ESPACO_SEDA[1] },
  seloTexto: { fontSize: tam(14), fontFamily: FONTE.media },
});
