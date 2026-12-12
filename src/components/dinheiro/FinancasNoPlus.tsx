/* Finanças no Grátis (Gus, 06/12/2026: "o dinheiro todo bloqueado, mas quando o usuário abrir, mostrar o que lhe aguarda"): no lugar da
   aba, a prévia do módulo inteiro, na ordem da aba de verdade (o que falta pagar, para onde foi, quem deve para quem, o mercado contra o
   combinado e a sobra), e embaixo o presente de 14 dias com as datas (DEC-M-064). Com dados da casa, a prévia usa os dados dela e os nomes de cada um;
   sem dados, um exemplo marcado como exemplo, sem nome de pessoa. Urgência só verdadeira: quantos dias faltam para o mês fechar.
   Finanças explicada (Gus, 06/12/2026, 20:28Z: "não quero que a finanças seja aberta no grátis, mas que fique claro pro usuário como
   funciona e como pode facilitar o dia a dia dele com as automatizações e organização visual"; prints v1 3 e 3b): o que o Homya
   faz sozinho, em quatro passos (desde 12/12/2026 logo depois da prévia: os gráficos vêm primeiro); quem já anotou contas e gastos vê que estão guardados; embaixo, planilha × Homya.
   O seu plano está guardado (Gus 12/12/2026 11:42, print v5-financas-no-gratis): depois do presente, quem montou dívidas ou o plano
   vê no alto, com os números dela, o mês em que ficaria livre das dívidas (ou o Seu plano) e "Voltar ao Plus". */
import { useCallback, useEffect, useMemo, useRef, useState, type ComponentRef, type ReactNode, type RefObject } from 'react';
import { StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { Bell, CalendarCheck, RefreshCw, Users } from 'lucide-react-native';

import { JanelaPlanos } from '@/components/eu/Planos';
import { PreviaAcerto, PreviaBarras, PreviaNumero } from '@/components/eu/Previas';
import { nomeDoTipo } from '@/components/dinheiro/tipos';
import { BotaoSeda, CartaoVidro, LinhaAgenda } from '@/components/ui/Seda';
import { useFocusEffect } from 'expo-router';
import { TelaSeda } from '@/components/ui/TelaSeda';
import { tirarOMais } from '@/components/ui/rolagem';
import { DivisorSeda } from '@/components/ui/SedaLista';
import { useDados } from '@/dados/dados';
import { useDadosDinheiro } from '@/dados/dinheiro';
import { analiseDoMes } from '@/dados/regras/analises';
import { quemDeve, totalDoMes } from '@/dados/regras/dinheiro';
import { corDoTipo, fraseDoAcerto } from '@/dados/regras/dinheiroSeda';
import { CaixaDaPerda } from '@/components/eu/CaixaDaPerda';
import { CartaoLivreDasDividas, CartaoSeuPlano, useResumoDoDinheiro } from '@/components/dinheiro/ResumoDoPlus';
import { linhaDoPresente, presenteLivre, textoDoConvite } from '@/dados/regras/planos';
import { diasParaFecharOMes, guardadoDaCasa, precoEnquadrado, quemPagouNoMes, textoGuardados } from '@/dados/regras/resultadoPlus';
import { brl, hojeStr, mesChave, nomeMes, somarDias } from '@/lib/datas';
import { useSeda } from '@/tema/TemaProvider';
import { ESPACO_SEDA } from '@/tema/seda';
import { FONTE } from '@/tema/tokens';
import { tam } from '@/tema/escala';

const nada = () => {};
/* o que o Homya faz sozinho em Finanças, em quatro passos (prints v1 3) */
const SOZINHO: [typeof RefreshCw, string, string][] = [
  [RefreshCw, 'A conta se repete todo mês', 'Aluguel, luz e internet entram sozinhos, com quem paga cada um.'],
  [Bell, 'Avisa antes de vencer', 'Ninguém paga juros por esquecimento.'],
  [Users, 'Avisa a casa quando alguém paga', 'Sem “você pagou a luz?” no grupo.'],
  [CalendarCheck, 'No dia 1, o mês fecha', 'Para onde foi cada real, a sobra e quem deve para quem.'],
];
const Maiuscula = (s: string) => s.slice(0, 1).toUpperCase() + s.slice(1);

/* um bloco da prévia: o rótulo pequeno da seção da aba e o desenho dela */
function Bloco({ rotulo, exemplo, children }: { rotulo: string; exemplo?: boolean; children: ReactNode }) {
  const { cores } = useSeda();
  return (
    <View style={s.bloco}>
      <Text style={[s.blocoRotulo, { color: cores['texto-suave'] }]}>{exemplo ? `${rotulo} · EXEMPLO` : rotulo}</Text>
      {children}
    </View>
  );
}

/* a aba no Grátis: o botão do teste fica fixo embaixo enquanto a pessoa desce a prévia e sai quando o cartão do fim (com o mesmo
   botão) aparece, para nunca ficarem dois (Gus, 06/12/2026, cartão das 14:5xZ) */
export function TelaFinancasNoPlus({ contexto }: { contexto: string }) {
  const [aberta, setAberta] = useState(false);
  const [fimAVista, setFimAVista] = useState(false);
  const { dados } = useDados();
  /* depois do presente, o botão abre o que está guardado (DEC-M-081) */
  const livre = presenteLivre(dados.perfil.planos);
  const convite = livre ? textoDoConvite(true) : 'Abrir com o Plus';
  const fim = useRef<ComponentRef<typeof View>>(null);
  const { height } = useWindowDimensions();
  /* aqui não há o que criar: o + sai enquanto a tela está à vista, para não cobrir o botão do presente (varredura de UX 11/12/2026) */
  useFocusEffect(useCallback(() => tirarOMais(), []));
  const conferir = useCallback(() => fim.current?.measureInWindow((_x: number, y: number) => setFimAVista(y < height - 140)), [height]);
  useEffect(() => {
    const t = setTimeout(conferir, 600); // a tela já cabe toda (aparelho alto): o fim pode estar à vista sem rolar
    return () => clearTimeout(t);
  }, [conferir]);
  return (
    <TelaSeda
      contexto={contexto}
      titulo="Finanças"
      aoRolarTela={conferir}
      fixo={fimAVista ? undefined : <BotaoSeda titulo={convite} onPress={() => setAberta(true)} />}>
      <FinancasNoPlus fim={fim} aoExperimentar={() => setAberta(true)} />
      <JanelaPlanos aberta={aberta} motivo="As finanças da casa ficam no Homya Plus." aoFechar={() => setAberta(false)} />
    </TelaSeda>
  );
}

function FinancasNoPlus({ fim, aoExperimentar }: { fim: RefObject<ComponentRef<typeof View> | null>; aoExperimentar: () => void }) {
  const { dados, eu } = useDados();
  const d0 = useDadosDinheiro();
  const { cores } = useSeda();
  const k = mesChave(),
    hoje = hojeStr(),
    euU = eu ?? '',
    varios = dados.membros.length > 1,
    mes = nomeMes(k);
  const p = useMemo(() => {
    const vista = varios ? 'casa' : 'eu';
    const fatias = analiseDoMes(d0, k, euU, hoje, vista).partes.slice(0, 3);
    return {
      fatias,
      maior: Math.max(...fatias.map(x => x.v), 1),
      saiu: totalDoMes(d0, k, euU, hoje, vista, true).saiu,
      divida: varios ? (quemDeve(d0, k, hoje)[0] ?? null) : null,
    };
  }, [d0, k, euU, hoje, varios]);
  const nomeDe = (u: string) => dados.membros.find(m => m.user_id === u)?.display_name ?? '?';
  const curto = (u: string) => (u === eu ? 'Você' : nomeDe(u).split(' ')[0]);
  const exemplo = !p.fatias.length && !p.divida;
  const guardados = textoGuardados(d0.contas.filter(c => c.active !== false).length, d0.gastos.filter(x => String(x.day).startsWith(k.slice(0, 7))).length, mes);
  const faltam = diasParaFecharOMes(hoje);
  const livre = presenteLivre(dados.perfil.planos);
  /* depois do presente (ou de um Plus que acabou), com algo anotado: o dinheiro da casa guardado, fechado e inteiro (DEC-M-081, print 2) */
  const g = guardadoDaCasa(d0.contas, d0.pagamentos, d0.gastos, k);
  const quem = quemPagouNoMes(d0.pagamentos, d0.gastos, k, d0.contas).slice(0, 3);
  const guardado = !livre && !!guardados;
  const dinheiro = useResumoDoDinheiro();
  const planoGuardado = !livre && !dinheiro.exemplo;
  return (
    <View style={s.tudo}>
      {planoGuardado && dinheiro.dividas ? (
        <CartaoLivreDasDividas r={dinheiro.dividas} rotulo="O SEU PLANO ESTÁ GUARDADO" detalhe="a data volta a contar quando a casa tiver o Plus">
          <View style={s.voltar}>
            <BotaoSeda titulo="Voltar ao Plus" onPress={aoExperimentar} />
          </View>
        </CartaoLivreDasDividas>
      ) : planoGuardado && dinheiro.plano ? (
        <View style={s.voltarPlano}>
          <CartaoSeuPlano r={dinheiro.plano} />
          <BotaoSeda titulo="Voltar ao Plus" onPress={aoExperimentar} />
        </View>
      ) : null}
      {guardado ? (
        <>
          <View style={s.alto}>
            <Text style={[s.rotulo, { color: cores['texto-suave'] }]}>GUARDADO PARA VOCÊS</Text>
            <Text style={[s.chamada, { color: cores.texto }]} accessibilityRole="header">
              O dinheiro da casa continua aqui, só está fechado
            </Text>
            <Text style={[s.sub, { color: cores['texto-suave'] }]}>Nada foi apagado. Assinou, volta tudo como estava.</Text>
          </View>
          <View style={s.numeros}>
            {(
              [
                [String(g.contas), g.contas === 1 ? 'conta guardada' : 'contas guardadas'],
                [brl(g.anotado), `anotados em ${mes}`],
                [String(g.pagas), g.pagas === 1 ? `conta paga em ${mes}` : `contas pagas em ${mes}`],
              ] as const
            ).map(([n, t]) => (
              <View key={t} style={[s.numero, { backgroundColor: cores.superficie, borderColor: cores.borda }]}>
                <Text style={[s.numeroValor, { color: cores.texto }]} numberOfLines={1} adjustsFontSizeToFit>
                  {n}
                </Text>
                <Text style={[s.nota, { color: cores['texto-suave'] }]}>{t}</Text>
              </View>
            ))}
          </View>
          {quem.length ? (
            <CartaoVidro>
              <Text style={[s.blocoRotulo, { color: cores['texto-suave'] }]}>UM EXEMPLO DO QUE ABRE</Text>
              <Text style={[s.linhaTitulo, s.quemTitulo, { color: cores.texto }]}>{`Quem pagou o quê em ${mes}`}</Text>
              {quem.map(x => (
                <View key={x.user_id} style={s.quemLinha}>
                  <Text style={[s.linhaTitulo, s.flex, { color: cores.texto }]}>{curto(x.user_id)}</Text>
                  <Text style={[s.linhaTitulo, { color: cores.texto, fontFamily: FONTE.semi }]}>{brl(x.v)}</Text>
                </View>
              ))}
              <Text style={[s.nota, { color: cores['texto-suave'] }]}>Com os números de vocês, não um exemplo pronto.</Text>
            </CartaoVidro>
          ) : null}
        </>
      ) : (
      <>
      <View style={s.alto}>
        <Text style={[s.rotulo, { color: cores.marca }]}>NO HOMYA PLUS</Text>
        <Text style={[s.chamada, { color: cores.texto }]} accessibilityRole="header">
          Saia da planilha do mês
        </Text>
        {guardados ? null : <Text style={[s.sub, { color: cores['texto-suave'] }]}>O Homya faz sozinho o que a planilha pede para você fazer à mão.</Text>}
      </View>

      {/* o que a casa já anotou (no presente de 14 dias ou antes) fica guardado: aversão à perda, verdadeira */}
      {guardados ? (
        <CartaoVidro>
          <Text style={[s.linhaTitulo, { color: cores.texto }]}>{guardados}</Text>
          <Text style={[s.linhaDetalhe, { color: cores['texto-suave'] }]}>Nada foi apagado. Voltam inteiros quando a casa tiver o Plus.</Text>
        </CartaoVidro>
      ) : null}
      </>
      )}

      <Text style={[s.sub, { color: cores['texto-suave'] }]}>
        {exemplo ? 'Assim fica o mês de uma casa no Plus (exemplo):' : `Assim fica ${mes} de vocês no Plus, com o que a casa já anotou:`}
      </Text>

      {/* a prévia não recebe toque: é o desenho da aba, não a aba */}
      <CartaoVidro>
        <View style={s.dentro} pointerEvents="none">
          {/* contas, limite e sobra: sempre exemplo (sem o Plus a casa não monta essas partes), marcado no rótulo quando o resto é de verdade */}
          <Bloco rotulo="O QUE FALTA PAGAR" exemplo={!exemplo}>
            <PreviaNumero rotulo={`Até o fim de ${mes}`} valor={brl(305.9)} />
            <View>
              <LinhaAgenda semana="DIA" dia="05" categoria="cat-casa" nome="Aluguel" detalhe="R$ 2.400 · pago, a casa foi avisada" feito aoMarcar={nada} />
              <LinhaAgenda semana="DIA" dia="10" categoria="cat-servicos" nome="Luz" detalhe="R$ 186 · sua vez" feito={false} aoMarcar={nada} />
              <LinhaAgenda semana="DIA" dia="15" categoria="cat-compras" nome="Internet" detalhe="R$ 119,90 · dividida em 2" feito={false} aoMarcar={nada} />
            </View>
          </Bloco>
          <DivisorSeda />
          <Bloco rotulo="PARA ONDE FOI">
            {exemplo ? (
              <>
                <PreviaNumero rotulo={`${Maiuscula(mes)} custou para a casa`} valor={brl(3713.35)} />
                <PreviaBarras
                  linhas={[
                    { nome: 'Moradia', valor: brl(2400), parte: 1, cor: corDoTipo('Moradia') },
                    { nome: 'Mercado', valor: brl(699.55), parte: 0.29, cor: corDoTipo('Mercado') },
                    { nome: 'Lazer', valor: brl(310), parte: 0.13, cor: corDoTipo('Lazer') },
                  ]}
                />
              </>
            ) : (
              <>
                <PreviaNumero rotulo={`${Maiuscula(mes)} custou ${varios ? 'para a casa' : 'para você'}`} valor={brl(p.saiu)} />
                {p.fatias.length ? (
                  <PreviaBarras linhas={p.fatias.map(x => ({ nome: nomeDoTipo(x.tipo), valor: brl(x.v), parte: x.v / p.maior, cor: corDoTipo(x.tipo) }))} />
                ) : null}
              </>
            )}
          </Bloco>
          <DivisorSeda />
          <Bloco rotulo="QUEM DEVE PARA QUEM">
            {p.divida ? (
              <PreviaAcerto de={nomeDe(p.divida.de)} para={nomeDe(p.divida.para)} frase={fraseDoAcerto(p.divida.de, p.divida.para, eu, curto)} valor={brl(p.divida.v)} />
            ) : (
              /* o exemplo nunca usa nome de pessoa (Gus 05/12) */
              <PreviaAcerto de="Outra" para="Você" frase="Alguém da casa te deve" valor={brl(293)} />
            )}
          </Bloco>
          <DivisorSeda />
          <Bloco rotulo="O MERCADO CONTRA O COMBINADO" exemplo={!exemplo}>
            <PreviaBarras linhas={[{ nome: 'Mercado', valor: `${brl(612)} de ${brl(800)}`, parte: 0.77, cor: 'ok' }]} />
            <Text style={[s.nota, { color: cores['texto-suave'] }]}>Avisamos antes de passar do limite.</Text>
          </Bloco>
          <DivisorSeda />
          <Bloco rotulo="O QUE SOBRA" exemplo={!exemplo}>
            <PreviaNumero rotulo="Sobra prevista no fim do mês" valor={brl(1840)} nota="Com a renda de cada um e as contas que ainda vêm." />
          </Bloco>
        </View>
      </CartaoVidro>

      {/* os gráficos de Finanças vêm primeiro e o que o Homya faz sozinho logo depois (Gus 12/12/2026, print da tela do Plus) */}
      <CartaoVidro>
        <Text style={[s.blocoRotulo, { color: cores['texto-suave'] }]}>O QUE O HOMYA FAZ SOZINHO</Text>
        <View style={s.passos}>
          {SOZINHO.map(([Ic, titulo, detalhe]) => (
            <View key={titulo} style={s.linha}>
              <View style={[s.icone, { backgroundColor: cores.superficie, borderColor: cores.borda }]}>
                <Ic color={cores.texto} size={tam(18)} strokeWidth={(2 * 24) / tam(18)} />
              </View>
              <View style={s.flex}>
                <Text style={[s.linhaTitulo, { color: cores.texto }]}>{titulo}</Text>
                <Text style={[s.linhaDetalhe, { color: cores['texto-suave'] }]}>{detalhe}</Text>
              </View>
            </View>
          ))}
        </View>
      </CartaoVidro>

      <CartaoVidro>
        <View style={s.lado}>
          <View style={s.flex}>
            <Text style={[s.blocoRotulo, { color: cores['texto-suave'] }]}>COM PLANILHA</Text>
            <Text style={[s.nota, { color: cores['texto-suave'] }]}>Anotar, somar, cobrar e lembrar todo mês.</Text>
          </View>
          <View style={s.flex}>
            <Text style={[s.blocoRotulo, { color: cores.marca }]}>COM O HOMYA</Text>
            <Text style={[s.nota, { color: cores['texto-suave'] }]}>Falar uma frase. O resto é sozinho.</Text>
          </View>
        </View>
      </CartaoVidro>
      <CaixaDaPerda />

      <View ref={fim} collapsable={false}>
      <CartaoVidro>
        {/* urgência verdadeira: o mês fecha mesmo; no Grátis, o mês que passou não fica para comparar */}
        <Text style={[s.urgencia, { color: cores.texto }]}>
          {faltam <= 1 ? `${Maiuscula(mes)} fecha amanhã.` : `${Maiuscula(mes)} fecha em ${faltam} dias.`} Comece agora e o mês já fecha com tudo no lugar.
        </Text>
        <View style={s.botao}>
          <BotaoSeda titulo={livre ? textoDoConvite(true) : 'Abrir com o Plus'} onPress={aoExperimentar} />
        </View>
        <View style={s.teste}>
          {(livre ? linhaDoPresente(hoje, nomeMes, somarDias) : []).map(([quando, oque], i, l) => (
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
        <Text style={[s.preco, { color: cores['texto-suave'] }]}>{`Depois, ${precoEnquadrado(dados.membros.length)} Cancele quando quiser.`}</Text>
      </CartaoVidro>
      </View>
    </View>
  );
}

const s = StyleSheet.create({
  tudo: { gap: ESPACO_SEDA[5] },
  voltar: { marginTop: ESPACO_SEDA[4] },
  voltarPlano: { gap: ESPACO_SEDA[3] },
  alto: { gap: ESPACO_SEDA[2] },
  rotulo: { fontSize: tam(12), letterSpacing: tam(1.4), fontFamily: FONTE.semi },
  chamada: { fontSize: tam(28), lineHeight: tam(34), letterSpacing: -tam(0.7), fontFamily: FONTE.leve },
  sub: { fontSize: tam(15), lineHeight: tam(21), fontFamily: FONTE.regular },
  dentro: { gap: ESPACO_SEDA[5] },
  passos: { gap: ESPACO_SEDA[4], marginTop: ESPACO_SEDA[3] },
  linha: { flexDirection: 'row', gap: ESPACO_SEDA[3], alignItems: 'flex-start' },
  icone: { width: tam(36), height: tam(36), borderRadius: tam(12), borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  linhaTitulo: { fontSize: tam(16), lineHeight: tam(22), fontFamily: FONTE.media },
  linhaDetalhe: { fontSize: tam(14), lineHeight: tam(19), fontFamily: FONTE.regular },
  lado: { flexDirection: 'row', gap: ESPACO_SEDA[3] },
  bloco: { gap: ESPACO_SEDA[3] },
  blocoRotulo: { fontSize: tam(11), letterSpacing: tam(1.2), fontFamily: FONTE.semi },
  nota: { fontSize: tam(13), lineHeight: tam(18), fontFamily: FONTE.regular },
  urgencia: { fontSize: tam(16), lineHeight: tam(22), fontFamily: FONTE.media },
  botao: { marginTop: ESPACO_SEDA[4] },
  teste: { marginTop: ESPACO_SEDA[5] },
  passo: { flexDirection: 'row', gap: ESPACO_SEDA[3] },
  marcaCol: { alignItems: 'center', width: tam(10) },
  ponto: { width: tam(10), height: tam(10), borderRadius: tam(5), marginTop: tam(5) },
  fio: { width: 2, flex: 1, marginVertical: tam(2) },
  flex: { flex: 1 },
  numeros: { flexDirection: 'row', gap: ESPACO_SEDA[2] },
  numero: { flex: 1, borderRadius: tam(14), borderWidth: 1, padding: ESPACO_SEDA[3], gap: ESPACO_SEDA[1] },
  numeroValor: { fontSize: tam(20), lineHeight: tam(26), fontFamily: FONTE.semi },
  quemTitulo: { marginTop: ESPACO_SEDA[2], marginBottom: ESPACO_SEDA[1] },
  quemLinha: { flexDirection: 'row', alignItems: 'center', minHeight: 44, gap: ESPACO_SEDA[3] },
  quando: { fontSize: tam(15), lineHeight: tam(21), fontFamily: FONTE.media },
  oque: { fontSize: tam(14), lineHeight: tam(19), fontFamily: FONTE.regular, paddingBottom: ESPACO_SEDA[3] },
  preco: { fontSize: tam(13), lineHeight: tam(18), fontFamily: FONTE.regular, textAlign: 'center' },
});
