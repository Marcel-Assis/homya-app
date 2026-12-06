/* Homya Plus na Homya Seda (Gus, 05/12/2026: os planos pagos ficam ativos já na 1.0). A janela dos planos (para quem bate numa trava) e a
   página Seu perfil › Homya Plus, no tema da pessoa, com as peças da Seda: no alto, o que muda; o período em abas sublinhadas (Mensal ·
   Anual, com quanto economiza); um cartão de vidro só, o Homya Plus de quem assina, em todas as casas dela (Gus, 25/10), com a IA do Homya
   primeiro (PLAN_IA: os pedidos por mês, os mesmos da função homya-mcp); o que o Grátis tem; as perguntas. No celular, a assinatura é pela
   loja (src/dados/loja.ts): o preço vem da loja, o botão compra, e embaixo ficam a frase da renovação, Restaurar compras e Gerenciar
   assinatura, como a Apple e a Play pedem; Termos e Privacidade ficam sempre. Sem a loja (site, Expo Go), "Testar 7 dias grátis" só anota o interesse. */
import { useEffect, useState } from 'react';
import { Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { Check, ChevronDown } from 'lucide-react-native';

import { useAviso } from '@/components/ui';
import { JanelaSeda } from '@/components/ui/JanelaSeda';
import { CaixaDaPerda } from './CaixaDaPerda';
import { PreviaDaCasa } from '@/components/eu/PreviaDaCasa';
import { BotaoSeda, CartaoVidro, Pilula } from '@/components/ui/Seda';
import { AbasSeda, DivisorSeda, SecaoSeda } from '@/components/ui/SedaLista';
import { abrirPrivacidade, abrirTermos } from '@/components/eu/Conta';
import { useDados } from '@/dados/dados';
import { lojaComprar, lojaDisponivel, lojaGerenciar, lojaPacotes, lojaRestaurar, type Pacote } from '@/dados/loja';
import { nivelDaLoja, pacoteDe, precoDaLoja, temTeste, type Periodo } from '@/dados/regras/loja';
import { usePerfil } from '@/dados/perfil';
import { medir } from '@/dados/uso';
import { portaDoPlus } from '@/dados/uso-regras';
import { economiaDoAnual, linhaDoTeste, PLAN_FAQ, PLAN_GRATIS, PLAN_MONEY, PLAN_NAME, PLAN_PITCH, PLAN_PLUS, PLAN_TRIAL, type Nivel } from '@/dados/regras/planos';
import { brl, hojeStr, nomeMes, somarDias } from '@/lib/datas';
import { PROMESSA_DO_PLUS, RESULTADO_DO_PLUS } from '@/dados/regras/resultadoPlus';
import { useSeda } from '@/tema/TemaProvider';
import { ESPACO_SEDA, RAIO_SEDA } from '@/tema/seda';
import { FONTE } from '@/tema/tokens';
import { tam } from '@/tema/escala';

const traco = (t: number) => (2 * 24) / t;

/* a janela, para quem bate numa trava (Ver com o Plus) e volta para onde estava */
export function JanelaPlanos({ aberta, motivo, aoFechar }: { aberta: boolean; motivo?: string; aoFechar: () => void }) {
  return (
    <JanelaSeda aberta={aberta} titulo="Homya Plus" aoFechar={aoFechar}>
      <Planos ativo={aberta} motivo={motivo} aoFim={aoFechar} />
    </JanelaSeda>
  );
}

/* um link de texto da Seda (Restaurar compras, Termos): texto suave, 44 px de toque */
function LinkSeda({ titulo, onPress, enviando, disabled }: { titulo: string; onPress: () => void; enviando?: boolean; disabled?: boolean }) {
  const { cores } = useSeda();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled: !!(disabled || enviando), busy: !!enviando }}
      disabled={disabled || enviando}
      onPress={onPress}
      style={({ pressed }) => [s.link, (pressed || enviando) && { opacity: 0.6 }]}>
      <Text style={[s.linkTexto, { color: cores['texto-suave'] }]}>{enviando ? `${titulo}…` : titulo}</Text>
    </Pressable>
  );
}

/* o conteúdo, na janela e na página Seu perfil › Homya Plus (app/(abas)/eu/plus.tsx); aoFim sai depois de assinar */
export function Planos({ ativo = true, motivo, aoFim }: { ativo?: boolean; motivo?: string; aoFim: () => void }) {
  const aoFechar = aoFim;
  const { plano } = usePerfil();
  const aviso = useAviso();
  /* o Anual já escolhido: o valor por mês dele (R$ 9,99) faz do Mensal a âncora (estratégia do Plus, Gus 05/12/2026) */
  const [per, setPer] = useState<Periodo>('ano');
  const [mais, setMais] = useState(false);
  const [faq, setFaq] = useState<number | null>(null);
  const { recarregar, dados } = useDados();
  const loja = lojaDisponivel();
  const [pacotes, setPacotes] = useState<Pacote[] | null>(null);
  const [enviando, setEnviando] = useState<string | null>(null);
  useEffect(() => {
    if (ativo && loja && !pacotes) lojaPacotes().then(setPacotes);
  }, [ativo, loja, pacotes]);
  /* para o painel (Marketing › Homya Plus): abriu, e por qual porta */
  useEffect(() => {
    if (ativo) medir('planos', { k: portaDoPlus(motivo) });
  }, [ativo]); // eslint-disable-line react-hooks/exhaustive-deps
  /* o servidor grava o plano quando a loja confirma; relê logo e mais uma vez, para o aviso chegar */
  const pronto = (n: Nivel) => {
    recarregar(['perfil']);
    setTimeout(() => recarregar(['perfil']), 4000);
    if (n !== 'free') {
      aoFechar();
      aviso(`Pronto, você está no ${PLAN_NAME[n]}.`);
    }
  };
  const testar = async () => {
    const t = 'plus';
    medir('plan_want', { v: t, per });
    const p = pacoteDe(pacotes, per);
    if (!loja || !p) {
      aoFechar();
      aviso(loja ? 'A assinatura ainda não abriu na loja. Tente de novo mais tarde.' : `Anotamos que você quer o ${PLAN_NAME[t]}. Avisamos quando a assinatura abrir no app.`);
      return;
    }
    setEnviando(t);
    const r = await lojaComprar(p);
    setEnviando(null);
    if (r.ok) pronto(nivelDaLoja(r.ativos));
    else if (r.erro) aviso(r.erro);
  };
  const restaurar = async () => {
    setEnviando('restaurar');
    const r = await lojaRestaurar();
    setEnviando(null);
    if (!r.ok) return aviso(r.erro || 'Não deu para falar com a loja.');
    const n = nivelDaLoja(r.ativos);
    n === 'free' ? aviso('Não achamos assinatura nesta conta da loja.') : pronto(n);
  };
  const { cores } = useSeda();
  const moradores = dados.membros.length;
  const v = PLAN_MONEY.plus[per],
    atual = plano === 'plus',
    p = pacoteDe(pacotes, per),
    /* sem a loja, o teste da tabela; com ela, só se o produto tem os dias grátis */
    teste = !loja || !p || temTeste(p);
  return (
    <View style={s.tudo}>
      <View style={s.alto}>
        <Text style={[s.chamada, { color: cores.texto }]} accessibilityRole="header">
          {PROMESSA_DO_PLUS}
        </Text>
        <Text style={[s.sub, { color: cores['texto-suave'] }]}>
          {motivo || (plano === 'free' ? `Você está no ${PLAN_NAME.free}. Uma assinatura libera o Plus para a casa toda.` : `Você está no ${PLAN_NAME[plano]}.`)}
        </Text>
      </View>

      {/* o que fica de fora no Grátis, com os números da casa (Gus 06/12/2026: todo convite mostra a perda) */}
      <CaixaDaPerda />

      {/* a prévia do mês de vocês, como o Plus mostra (Gus 05/12/2026: no lugar do diamante) */}
      <PreviaDaCasa />

      <AbasSeda
        rotulo="Período"
        opcoes={[
          ['mes', 'Mensal'],
          ['ano', `Anual · −${economiaDoAnual()}%`],
        ]}
        valor={per}
        aoMudar={setPer}
      />

      <CartaoVidro>
        <View style={s.linhaPreco}>
          <Text style={[s.nome, { color: cores.texto }]}>{PLAN_NAME.plus}</Text>
          <Text style={[s.preco, { color: cores.texto }]}>{`${precoDaLoja(p, brl(v))}/${per === 'ano' ? 'ano' : 'mês'}`}</Text>
        </View>
        <Text style={[s.pitch, { color: cores['texto-suave'] }]}>{per === 'ano' ? `${PLAN_PITCH} · só ${brl(v / 12)} por mês` : PLAN_PITCH}</Text>
        {moradores > 1 ? <Text style={[s.porPessoa, { color: cores.ok }]}>{`${brl((per === 'ano' ? v / 12 : v) / moradores)} por pessoa por mês, com ${moradores} na casa`}</Text> : null}
        <DivisorSeda />
        <View style={s.resultado}>
          {RESULTADO_DO_PLUS.map(x => (
            <View key={x.titulo} style={s.linhaResultado}>
              <View style={[s.faixa, { backgroundColor: cores.ok }]} />
              <View style={s.flex}>
                <Text style={[s.resultadoTitulo, { color: cores.texto }]}>{x.titulo}</Text>
                <Text style={[s.resultadoDetalhe, { color: cores['texto-suave'] }]}>{x.detalhe}</Text>
              </View>
            </View>
          ))}
        </View>
        <Pressable
          accessibilityRole="button"
          accessibilityState={{ expanded: mais }}
          onPress={() => setMais(!mais)}
          style={({ pressed }) => [s.maisLinha, pressed && { opacity: 0.6 }]}>
          <Text style={[s.maisTexto, { color: cores['texto-suave'] }]}>E mais: hábitos, bolsos, histórico…</Text>
          <View style={{ transform: [{ rotate: mais ? '180deg' : '0deg' }] }}>
            <ChevronDown color={cores['texto-suave']} size={tam(18)} strokeWidth={traco(tam(18))} />
          </View>
        </Pressable>
        {mais ? (
          <View style={s.lista}>
            {PLAN_PLUS.map(x => (
              <View key={x} style={s.item}>
                <Check color={cores.ok} size={tam(18)} strokeWidth={traco(tam(18))} />
                <Text style={[s.itemTexto, { color: cores.texto }]}>{x}</Text>
              </View>
            ))}
          </View>
        ) : null}
        {atual ? (
          <View style={s.ja}>
            <Pilula tom="ok">Você já tem o Plus</Pilula>
          </View>
        ) : (
          <View style={s.botao}>
            <BotaoSeda
              titulo={teste ? `Experimentar ${PLAN_TRIAL} dias grátis` : 'Assinar o Homya Plus'}
              enviando={enviando === 'plus'}
              disabled={!!enviando}
              onPress={testar}
            />
            {teste ? (
              <View style={s.teste} accessibilityLabel="Como funciona o teste grátis">
                {linhaDoTeste(hojeStr(), nomeMes, somarDias).map(([quando, oque], i, l) => (
                  <View key={quando} style={s.passo}>
                    <View style={s.marcaCol}>
                      <View style={[s.ponto, { backgroundColor: i ? cores['texto-suave'] : cores.ok }]} />
                      {i < l.length - 1 ? <View style={[s.fio, { backgroundColor: cores.borda }]} /> : null}
                    </View>
                    <View style={s.flex}>
                      <Text style={[s.quando, { color: cores.texto }]}>{quando}</Text>
                      <Text style={[s.oque, { color: cores['texto-suave'] }]}>{oque}</Text>
                    </View>
                  </View>
                ))}
              </View>
            ) : null}
          </View>
        )}
      </CartaoVidro>

      <View style={s.rodape}>
        {loja ? (
          <>
            <Text style={[s.renova, { color: cores['texto-suave'] }]}>
              {`A assinatura renova sozinha ao fim de cada período, pelo preço da loja, e é cobrada na sua conta da ${Platform.OS === 'ios' ? 'Apple' : 'Google Play'} depois dos ${PLAN_TRIAL} dias grátis. Cancele na loja até 24 horas antes da renovação.`}
            </Text>
            <View style={s.links}>
              <LinkSeda titulo="Restaurar compras" enviando={enviando === 'restaurar'} disabled={!!enviando} onPress={restaurar} />
              {plano !== 'free' ? <LinkSeda titulo="Gerenciar assinatura" onPress={lojaGerenciar} /> : null}
            </View>
          </>
        ) : null}
        <View style={s.links}>
          <LinkSeda titulo="Termos" onPress={abrirTermos} />
          <LinkSeda titulo="Privacidade" onPress={abrirPrivacidade} />
        </View>
      </View>

      <SecaoSeda titulo="No Grátis" nota="Nada some: no limite, você só não cria mais.">
        <CartaoVidro>
          <View style={s.lista}>
            {PLAN_GRATIS.map(x => (
              <Text key={x} style={[s.gratis, { color: cores['texto-suave'] }]}>
                {x}
              </Text>
            ))}
          </View>
        </CartaoVidro>
      </SecaoSeda>

      <SecaoSeda titulo="Perguntas">
        <CartaoVidro>
          {PLAN_FAQ.map(([q, r], i) => (
            <View key={q}>
              {i ? <DivisorSeda /> : null}
              <Pressable
                accessibilityRole="button"
                accessibilityState={{ expanded: faq === i }}
                onPress={() => setFaq(faq === i ? null : i)}
                style={({ pressed }) => [s.pergunta, pressed && { opacity: 0.6 }]}>
                <View style={s.perguntaLinha}>
                  <Text style={[s.perguntaTexto, { color: cores.texto }]}>{q}</Text>
                  <View style={{ transform: [{ rotate: faq === i ? '180deg' : '0deg' }] }}>
                    <ChevronDown color={cores['texto-suave']} size={tam(18)} strokeWidth={traco(tam(18))} />
                  </View>
                </View>
                {faq === i ? <Text style={[s.resposta, { color: cores['texto-suave'] }]}>{r}</Text> : null}
              </Pressable>
            </View>
          ))}
        </CartaoVidro>
      </SecaoSeda>
    </View>
  );
}

const s = StyleSheet.create({
  tudo: { gap: ESPACO_SEDA[6], paddingBottom: ESPACO_SEDA[6] },
  alto: { gap: ESPACO_SEDA[2], paddingTop: ESPACO_SEDA[2] },
  chamada: { fontSize: tam(32), lineHeight: tam(38), letterSpacing: -tam(0.9), fontFamily: FONTE.leve, textAlign: 'left' },
  sub: { fontSize: tam(15), lineHeight: tam(21), fontFamily: FONTE.regular },
  linhaPreco: { flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between', gap: ESPACO_SEDA[3] },
  nome: { fontSize: tam(20), fontFamily: FONTE.media },
  preco: { fontSize: tam(20), fontFamily: FONTE.media, fontVariant: ['tabular-nums'] },
  porPessoa: { fontSize: tam(14), fontFamily: FONTE.semi, marginBottom: ESPACO_SEDA[2] },
  pitch: { fontSize: tam(14), lineHeight: tam(19), fontFamily: FONTE.regular, marginTop: tam(2), marginBottom: ESPACO_SEDA[2] },
  lista: { gap: ESPACO_SEDA[2], paddingVertical: ESPACO_SEDA[2] },
  resultado: { gap: ESPACO_SEDA[4], paddingTop: ESPACO_SEDA[3], paddingBottom: ESPACO_SEDA[2] },
  linhaResultado: { flexDirection: 'row', gap: ESPACO_SEDA[3] },
  faixa: { width: 3, borderRadius: RAIO_SEDA.faixa },
  flex: { flex: 1, gap: tam(2) },
  resultadoTitulo: { fontSize: tam(16), lineHeight: tam(22), fontFamily: FONTE.media },
  resultadoDetalhe: { fontSize: tam(14), lineHeight: tam(19), fontFamily: FONTE.regular },
  maisLinha: { minHeight: ESPACO_SEDA.toque, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  maisTexto: { fontSize: tam(14), fontFamily: FONTE.media },
  teste: { marginTop: ESPACO_SEDA[5] },
  passo: { flexDirection: 'row', gap: ESPACO_SEDA[3] },
  marcaCol: { alignItems: 'center', width: tam(10) },
  ponto: { width: tam(10), height: tam(10), borderRadius: tam(5), marginTop: tam(5) },
  fio: { width: 2, flex: 1, marginVertical: tam(2) },
  quando: { fontSize: tam(15), lineHeight: tam(21), fontFamily: FONTE.media },
  oque: { fontSize: tam(14), lineHeight: tam(19), fontFamily: FONTE.regular, paddingBottom: ESPACO_SEDA[3] },
  item: { flexDirection: 'row', alignItems: 'flex-start', gap: ESPACO_SEDA[3] },
  itemTexto: { flex: 1, fontSize: tam(15), lineHeight: tam(20), fontFamily: FONTE.regular },
  ja: { alignItems: 'center', marginTop: ESPACO_SEDA[3] },
  botao: { marginTop: ESPACO_SEDA[3] },
  rodape: { alignItems: 'center', gap: ESPACO_SEDA[1] },
  renova: { fontSize: tam(13), lineHeight: tam(18), fontFamily: FONTE.regular, textAlign: 'center' },
  links: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', columnGap: ESPACO_SEDA[5] },
  link: { minHeight: ESPACO_SEDA.toque, minWidth: ESPACO_SEDA.toque, justifyContent: 'center', alignItems: 'center' },
  linkTexto: { fontSize: tam(14), fontFamily: FONTE.media },
  gratis: { fontSize: tam(15), lineHeight: tam(20), fontFamily: FONTE.regular },
  pergunta: { minHeight: ESPACO_SEDA.toque, justifyContent: 'center', paddingVertical: tam(6) },
  perguntaLinha: { flexDirection: 'row', alignItems: 'center', gap: ESPACO_SEDA[2] },
  perguntaTexto: { flex: 1, fontSize: tam(16), fontFamily: FONTE.media },
  resposta: { fontSize: tam(14), lineHeight: tam(20), fontFamily: FONTE.regular, marginTop: ESPACO_SEDA[2] },
});
