/* Compras › De quanto em quanto tempo (Gus 11/12/2026, prints aprovados em project-files/ritmo-de-compra): cada produto com
   "a cada 32 dias", há quanto tempo foi a última compra e uma barrinha até a próxima. No alto, o que deve acabar esta semana,
   com "Pôr na lista" para tudo de uma vez. A página do produto mostra as datas das compras numa linha e oferece o Repetir na
   lista. É do Plus (as análises são do Plus, DEC-M-062): no Grátis, um produto de verdade fica à vista e o resto borrado. */
import { useMemo } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { Check, History, Plus } from 'lucide-react-native';

import { PreviaPlus, useTravas } from '@/components/eu/Plus';
import { BarraSeda, BotaoSeda, CartaoVidro, DivisorSeda, Pilula, SecaoSeda, useAviso, Vazio } from '@/components/ui';
import { Tela } from '@/components/ui/Tela';
import { useCompras } from '@/dados/compras';
import { useDados } from '@/dados/dados';
import { fraseDoHa, fraseDoRitmo, juntarNomes, ritmoDeCompra, type Ritmo } from '@/dados/regras/ritmo';
import { nomeRepetirLista } from '@/dados/regras/compras';
import { brl, hojeStr } from '@/lib/datas';
import { useSeda } from '@/tema/TemaProvider';
import { ESPACO_SEDA, RAIO_SEDA } from '@/tema/seda';
import { FONTE } from '@/tema/tokens';
import { tam } from '@/tema/escala';

const MESES = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];
const MESES_LONGOS = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];
const diaMes = (d: string) => `${+d.slice(8, 10)} de ${MESES[+d.slice(5, 7) - 1]}`;
const n = (x: number, um: string, varios: string) => `${x} ${x === 1 ? um : varios}`;
const MOTIVO = 'Ver de quanto em quanto tempo vocês compram cada coisa é do Homya Plus.';

export function useRitmos() {
  const { dados } = useDados();
  return useMemo(() => ritmoDeCompra(dados.frequentes, dados.compras, dados.itensIdas, dados.idas, hojeStr()), [dados.frequentes, dados.compras, dados.itensIdas, dados.idas]);
}

/* pôr na lista com o aviso de sempre (e o Desfazer) */
function usePorNaLista() {
  const { anotarItem } = useCompras();
  const aviso = useAviso();
  return (rs: Ritmo[]) => {
    const feitos = rs.filter(r => !r.naLista).map(r => anotarItem(r.titulo, r.quantidade)).filter(x => x.titulo);
    if (!feitos.length) return aviso(rs.length === 1 ? `${rs[0].titulo} já está na lista` : 'Já estão na lista');
    aviso(feitos.length === 1 ? `Na lista: ${feitos[0].titulo}` : `${feitos.length} itens na lista`, { desfazer: () => feitos.forEach(f => f.desfazer?.()) });
  };
}

/* a linha: "A CADA 32 DIAS" na coluna da esquerda, a faixa, o nome, há quanto tempo, quando deve acabar e a barrinha */
export function LinhaRitmo({ r, aoTocar, aoPor }: { r: Ritmo; aoTocar?: () => void; aoPor?: () => void }) {
  const { cores } = useSeda();
  const frase = fraseDoRitmo(r);
  return (
    <View style={s.linha}>
      <Pressable onPress={aoTocar} disabled={!aoTocar} style={({ pressed }) => [s.toque, pressed && { opacity: 0.6 }]} accessibilityRole={aoTocar ? 'button' : undefined} accessibilityLabel={`${r.titulo}, a cada ${r.dias} dias, ${fraseDoHa(r.ha)}, ${frase}`}>
        <View style={s.coluna}>
          <Text style={[s.pequeno, { color: cores['texto-suave'] }]}>A CADA</Text>
          <Text style={[s.numero, { color: cores.texto }]}>{r.dias}</Text>
          <Text style={[s.pequeno, { color: cores['texto-suave'] }]}>{r.dias === 1 ? 'DIA' : 'DIAS'}</Text>
        </View>
        <View style={[s.faixa, { backgroundColor: cores['cat-compras'] }]} />
        <View style={s.texto}>
          <Text style={[s.nome, { color: cores.texto }]}>{r.titulo}</Text>
          <Text style={[s.detalhe, { color: cores['texto-suave'] }]}>{fraseDoHa(r.ha)}</Text>
          <Text style={[s.detalhe, { color: r.logo ? cores.alerta : cores['texto-suave'] }]}>{frase}</Text>
          <View style={s.barra}>
            <BarraSeda parte={Math.min(1, r.parte)} tom={r.logo ? 'alerta' : 'ok'} rotulo={`${Math.round(Math.min(1, r.parte) * 100)}% do tempo de costume`} />
          </View>
        </View>
      </Pressable>
      {r.naLista ? (
        <View style={[s.marca, { backgroundColor: cores['ok-fundo'] }]}>
          <Check color={cores.ok} size={tam(14)} strokeWidth={2} />
          <Text style={[s.marcaTexto, { color: cores.ok }]}>na lista</Text>
        </View>
      ) : r.volta ? (
        <View style={[s.marca, { backgroundColor: cores.superficie }]}>
          <History color={cores['texto-suave']} size={tam(14)} strokeWidth={2} />
          <Text style={[s.marcaTexto, { color: cores['texto-suave'] }]}>volta sozinho</Text>
        </View>
      ) : aoPor ? (
        <Pressable onPress={aoPor} hitSlop={4} accessibilityRole="button" accessibilityLabel={`Pôr ${r.titulo} na lista`} style={({ pressed }) => [s.acao, { backgroundColor: cores.superficie, borderColor: cores.borda }, pressed && { opacity: 0.7 }]}>
          <Plus color={cores.texto} size={tam(16)} strokeWidth={2} />
          <Text style={[s.acaoTexto, { color: cores.texto }]}>Lista</Text>
        </Pressable>
      ) : null}
    </View>
  );
}

function Grupo({ titulo, rs, nota }: { titulo: string; rs: Ritmo[]; nota?: string }) {
  const router = useRouter();
  const por = usePorNaLista();
  if (!rs.length) return null;
  return (
    <SecaoSeda titulo={titulo} nota={nota}>
      <CartaoVidro>
        {rs.map((r, i) => (
          <View key={r.chave}>
            {i ? <DivisorSeda /> : null}
            <LinhaRitmo r={r} aoTocar={() => router.push({ pathname: '/compras/ritmo/[k]', params: { k: r.chave } })} aoPor={() => por([r])} />
          </View>
        ))}
      </CartaoVidro>
    </SecaoSeda>
  );
}

/* o cartão do alto: o que deve acabar esta semana (o que já passou de 85% do costume) */
function CartaoDoAlto({ logo, gratis, total }: { logo: Ritmo[]; gratis: boolean; total: number }) {
  const { cores } = useSeda();
  const por = usePorNaLista();
  const fora = logo.filter(r => !r.naLista && !r.volta);
  return (
    <CartaoVidro>
      <View style={s.altoTopo}>
        <Text style={[s.rotulo, { color: cores['texto-suave'] }]}>Deve acabar esta semana</Text>
        {gratis ? <Pilula tom="ok">Plus</Pilula> : null}
      </View>
      <Text style={[s.grande, { color: cores.texto }]}>{logo.length ? n(logo.length, 'coisa', 'coisas') : 'Nada'}</Text>
      <Text style={[s.frase, { color: cores['texto-suave'] }]}>
        {gratis
          ? `O Homya já sabe de quanto em quanto tempo vocês compram ${n(total, 'coisa', 'coisas')}.`
          : logo.length
            ? `${juntarNomes(logo.slice(0, 4).map(r => r.titulo))}${logo.length > 4 ? ' e mais' : ''}. Pelo jeito que vocês costumam comprar.`
            : 'Pelo jeito que vocês costumam comprar, nada deve acabar nos próximos dias.'}
      </Text>
      {!gratis && fora.length ? (
        <View style={s.altoBotao}>
          <BotaoSeda titulo={fora.length === 1 ? 'Pôr na lista' : `Pôr as ${fora.length} na lista`} onPress={() => por(fora)} />
        </View>
      ) : null}
    </CartaoVidro>
  );
}

export function PaginaRitmo() {
  const { cores } = useSeda();
  const { gratis } = useTravas();
  const { ritmos, aprendendo } = useRitmos();
  const logo = ritmos.filter(r => r.logo);
  /* o cartão do alto conta o que acaba nos próximos 7 dias (o que passou de 85% do costume e o que acaba em ~7 dias ou menos):
     só o corte dos 85% dizia "Nada" com o arroz que "acaba em ~2 dias" logo abaixo */
  const semana = ritmos.filter(r => r.logo || r.falta <= 7);
  const emDia = ritmos.filter(r => !r.logo);
  const por = usePorNaLista();
  const vazio = !ritmos.length && !aprendendo.length;
  const aprendendoCartao = aprendendo.length ? (
    <SecaoSeda titulo="Ainda aprendendo">
      <CartaoVidro>
        {aprendendo.slice(0, 12).map((a, i) => (
          <View key={a.chave}>
            {i ? <DivisorSeda /> : null}
            <View style={s.aprendendo}>
              <View style={[s.faixa, { backgroundColor: cores.linha }]} />
              <View style={s.texto}>
                <Text style={[s.nome, { color: cores.texto }]}>{a.titulo}</Text>
                <Text style={[s.detalhe, { color: cores['texto-suave'] }]}>{`comprou 1 vez, ${a.ha === 0 ? 'hoje' : a.ha === 1 ? 'ontem' : `há ${a.ha} dias`}`}</Text>
              </View>
            </View>
          </View>
        ))}
        <Text style={[s.nota, { color: cores['texto-suave'] }]}>Depois da 2ª compra, o Homya mostra de quanto em quanto tempo vocês compram.</Text>
      </CartaoVidro>
    </SecaoSeda>
  ) : null;
  return (
    <Tela titulo="De quanto em quanto tempo" voltar={['Compras', '/compras']} aba="compras">
      {vazio ? (
        <Vazio
          icone={History}
          titulo="Ainda não há compras com os itens"
          texto="Quando vocês registrarem compras com os itens (em Começar compra, pela nota fiscal ou em Registrar compra), o Homya mostra aqui de quanto em quanto tempo compram cada coisa."
        />
      ) : gratis ? (
        <View style={s.pilha}>
          <CartaoDoAlto logo={semana} gratis total={ritmos.length} />
          {ritmos.length ? (
            <>
              <SecaoSeda titulo="Veja um exemplo">
                <CartaoVidro>
                  <LinhaRitmo r={ritmos[0]} aoPor={() => por([ritmos[0]])} />
                </CartaoVidro>
              </SecaoSeda>
              {ritmos.length > 1 ? (
                <PreviaPlus
                  titulo={`Faltam ${ritmos.length - 1} para você ver`}
                  motivo={MOTIVO}
                  altura={360}
                  perda={
                    semana.filter(r => r !== ritmos[0]).length
                      ? `${juntarNomes(semana.filter(r => r !== ritmos[0]).slice(0, 2).map(r => r.titulo))} também ${semana.filter(r => r !== ritmos[0]).length > 1 ? 'devem' : 'deve'} acabar esta semana. Com o Plus, você vê tudo e põe na lista com um toque.`
                      : 'Com o Plus, você vê de quanto em quanto tempo compra cada coisa e põe na lista com um toque.'
                  }>
                  <CartaoVidro>
                    {ritmos.slice(1, 6).map((r, i) => (
                      <View key={r.chave}>
                        {i ? <DivisorSeda /> : null}
                        <LinhaRitmo r={r} />
                      </View>
                    ))}
                  </CartaoVidro>
                </PreviaPlus>
              ) : null}
            </>
          ) : null}
          {aprendendoCartao}
        </View>
      ) : (
        <View style={s.pilha}>
          <CartaoDoAlto logo={semana} gratis={false} total={ritmos.length} />
          <Grupo titulo="Deve acabar logo" rs={logo} />
          <Grupo titulo="Em dia" rs={emDia} />
          {aprendendoCartao}
        </View>
      )}
    </Tela>
  );
}

/* a linha do tempo: as últimas compras em bolinhas, o intervalo em cima e a próxima prevista tracejada no fim */
function LinhaDoTempo({ r }: { r: Ritmo }) {
  const { cores } = useSeda();
  const datas = r.datas.slice(-5);
  const gaps = r.intervalos.slice(-(datas.length - 1));
  const pontos = [...datas, r.proxima];
  const passo = 100 / (pontos.length - 1);
  return (
    <View style={s.tempo} accessibilityLabel={`Compras em ${datas.map(diaMes).join(', ')}. A próxima deve ser por volta de ${diaMes(r.proxima)}.`}>
      <View style={[s.trilho, { left: 0, right: `${passo}%`, backgroundColor: cores['texto-suave'] }]} />
      <View style={[s.trilhoProx, { left: `${100 - passo}%`, right: 0, borderColor: cores.alerta }]} />
      {gaps.map((g, i) => (
        <Text key={`g${i}`} style={[s.gap, { left: `${(i + 0.5) * passo}%`, color: cores.texto }]}>{`${g}d`}</Text>
      ))}
      {pontos.map((d, i) => {
        const prox = i === pontos.length - 1;
        return (
          <View key={`p${i}`} style={[s.ponto, { left: `${i * passo}%` }]}>
            <View style={[s.bolinha, prox ? { borderWidth: 2, borderStyle: 'dashed', borderColor: cores.alerta } : { backgroundColor: cores['cat-compras'] }]} />
            <Text style={[s.data, { color: prox ? cores.alerta : cores['texto-suave'] }]}>{`${prox ? '~' : ''}${+d.slice(8, 10)}\n${MESES[+d.slice(5, 7) - 1]}`}</Text>
          </View>
        );
      })}
    </View>
  );
}

export function PaginaRitmoItem({ chave }: { chave: string }) {
  const { cores } = useSeda();
  const { dados, eu } = useDados();
  const { repetirNaLista } = useCompras();
  const aviso = useAviso();
  const por = usePorNaLista();
  const { ritmos } = useRitmos();
  const r = ritmos.find(x => x.chave === chave);
  if (!r) {
    return (
      <Tela titulo="Produto" voltar={['De quanto em quanto tempo', '/compras/ritmo']} aba="compras">
        <Vazio icone={History} titulo="Ainda sem ritmo" texto="Este produto ainda não tem 2 compras registradas. Os outros estão em De quanto em quanto tempo." />
      </Tela>
    );
  }
  const voces = dados.membros.length > 1;
  const quem = r.quem ? (r.quem === eu ? 'Você' : (dados.membros.find(m => m.user_id === r.quem)?.display_name ?? null)) : null;
  const vezes = r.datas.length;
  const capa = (
    <CartaoVidro>
      <View style={s.altoTopo}>
        <Text style={[s.rotulo, { color: cores['texto-suave'] }]}>{voces ? 'Vocês compram' : 'Você compra'}</Text>
        {r.certinho ? <Pilula tom="ok">bem certinho</Pilula> : null}
      </View>
      <Text style={[s.grande, { color: cores.texto }]}>{r.dias === 1 ? 'todo dia' : `a cada ${r.dias} dias`}</Text>
      <Text style={[s.frase, { color: cores['texto-suave'] }]}>
        {`${n(vezes, 'compra', 'compras')} desde ${MESES_LONGOS[+r.datas[0].slice(5, 7) - 1]}${r.datas[0].slice(0, 4) !== hojeStr().slice(0, 4) ? ` de ${r.datas[0].slice(0, 4)}` : ''}.`}
        {r.menor !== r.maior ? ` O mais rápido foi ${r.menor} dias, o mais demorado ${r.maior}.` : ''}
      </Text>
      <LinhaDoTempo r={r} />
    </CartaoVidro>
  );
  return (
    <Tela titulo={r.titulo} voltar={['De quanto em quanto tempo', '/compras/ritmo']} aba="compras">
      <PreviaPlus titulo={`Veja de quanto em quanto tempo ${voces ? 'vocês compram' : 'você compra'} ${r.titulo.toLocaleLowerCase('pt-BR')}`} motivo={MOTIVO} altura={300} perda="Já está calculado com as suas compras. No Grátis, fica fechado.">
        <View style={s.pilha}>
          {capa}
          {/* o banco aceita repetir até 365 dias (shopping_templates_repeat_days_check) */}
          {!r.volta && !r.naLista && r.dias <= 365 ? (
            <CartaoVidro>
              <Text style={[s.sugestao, { color: cores.texto }]}>{`Quer que ${r.titulo.toLocaleLowerCase('pt-BR')} volte para a lista sozinho a cada ${r.dias} dias?`}</Text>
              <View style={s.altoBotao}>
                <BotaoSeda
                  titulo={`Repetir a cada ${r.dias} dias`}
                  onPress={() => {
                    repetirNaLista(r.titulo, r.dias);
                    aviso(`${r.titulo} volta para a lista a cada ${r.dias} dias`);
                  }}
                />
              </View>
            </CartaoVidro>
          ) : null}
          <SecaoSeda titulo="Agora">
            <CartaoVidro>
              <Info rotulo="Última compra" valor={`${diaMes(r.datas[r.datas.length - 1])}, ${r.ha === 0 ? 'hoje' : r.ha === 1 ? 'ontem' : `há ${r.ha} dias`}`} />
              <Info rotulo="Deve acabar" valor={r.falta < 0 ? fraseDoRitmo(r) : `por volta de ${diaMes(r.proxima)}`} alerta={r.logo} />
              {r.quantidade || r.preco != null ? <Info rotulo="Costuma levar" valor={[r.quantidade, r.preco != null ? brl(r.preco) : null].filter(Boolean).join(' · ')} /> : null}
              {voces && quem ? <Info rotulo="Quem mais compra" valor={`${quem}, ${r.quemVezes} de ${vezes}`} /> : null}
              {r.volta ? <Info rotulo="Repetir na lista" valor={nomeRepetirLista(dados.frequentes.find(f => f.title === r.titulo)?.repeat_days ?? r.dias)} /> : null}
              {!r.naLista ? (
                <View style={s.altoBotao}>
                  <BotaoSeda titulo="Pôr na lista agora" onPress={() => por([r])} />
                </View>
              ) : null}
            </CartaoVidro>
          </SecaoSeda>
        </View>
      </PreviaPlus>
    </Tela>
  );
}

function Info({ rotulo, valor, alerta }: { rotulo: string; valor: string; alerta?: boolean }) {
  const { cores } = useSeda();
  return (
    <View style={s.info}>
      <Text style={[s.infoRotulo, { color: cores['texto-suave'] }]}>{rotulo}</Text>
      <Text style={[s.infoValor, { color: alerta ? cores.alerta : cores.texto }]}>{valor}</Text>
    </View>
  );
}

const s = StyleSheet.create({
  pilha: { gap: ESPACO_SEDA[6] },
  linha: { flexDirection: 'row', alignItems: 'center', gap: ESPACO_SEDA[3] },
  toque: { flex: 1, flexDirection: 'row', alignItems: 'stretch', gap: ESPACO_SEDA[3], paddingVertical: tam(10), minHeight: ESPACO_SEDA.toque },
  coluna: { width: 48, alignItems: 'center', justifyContent: 'center' },
  pequeno: { fontSize: tam(10), letterSpacing: tam(1), fontFamily: FONTE.regular },
  numero: { fontSize: tam(18), fontFamily: FONTE.media, fontVariant: ['tabular-nums'] },
  faixa: { width: tam(3), borderRadius: RAIO_SEDA.faixa },
  texto: { flex: 1, justifyContent: 'center' },
  nome: { fontSize: tam(16), fontFamily: FONTE.media },
  detalhe: { fontSize: tam(14), lineHeight: tam(19), fontFamily: FONTE.regular },
  barra: { marginTop: ESPACO_SEDA[2], maxWidth: 180 },
  marca: { flexDirection: 'row', alignItems: 'center', gap: ESPACO_SEDA[1], paddingHorizontal: ESPACO_SEDA[3], paddingVertical: ESPACO_SEDA[1], borderRadius: RAIO_SEDA.pilula },
  marcaTexto: { fontSize: tam(13), fontFamily: FONTE.media },
  acao: { flexDirection: 'row', alignItems: 'center', gap: ESPACO_SEDA[1], minHeight: ESPACO_SEDA.toque, paddingHorizontal: ESPACO_SEDA[4], borderRadius: RAIO_SEDA.pilula, borderWidth: 1 },
  acaoTexto: { fontSize: tam(15), fontFamily: FONTE.semi },
  aprendendo: { flexDirection: 'row', alignItems: 'stretch', gap: ESPACO_SEDA[3], paddingVertical: tam(10) },
  nota: { fontSize: tam(14), lineHeight: tam(19), fontFamily: FONTE.regular, marginTop: ESPACO_SEDA[2] },
  altoTopo: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: ESPACO_SEDA[2] },
  rotulo: { fontSize: tam(14), fontFamily: FONTE.regular },
  grande: { fontSize: tam(34), lineHeight: tam(40), fontFamily: FONTE.media, letterSpacing: -0.6, marginTop: ESPACO_SEDA[2] },
  frase: { fontSize: tam(15), lineHeight: tam(21), fontFamily: FONTE.regular, marginTop: ESPACO_SEDA[1] },
  altoBotao: { marginTop: ESPACO_SEDA[4] },
  sugestao: { fontSize: tam(16), lineHeight: tam(22), fontFamily: FONTE.regular },
  tempo: { height: 64, marginTop: ESPACO_SEDA[8], marginHorizontal: ESPACO_SEDA[3] },
  trilho: { position: 'absolute', top: 6, height: 2, opacity: 0.5 },
  trilhoProx: { position: 'absolute', top: 6, borderTopWidth: 2, borderStyle: 'dashed' },
  gap: { position: 'absolute', top: -22, width: 40, marginLeft: -20, textAlign: 'center', fontSize: tam(13), fontFamily: FONTE.media, fontVariant: ['tabular-nums'] },
  ponto: { position: 'absolute', top: 0, width: 40, marginLeft: -20, alignItems: 'center' },
  bolinha: { width: 14, height: 14, borderRadius: 7 },
  data: { marginTop: ESPACO_SEDA[1], fontSize: tam(12), lineHeight: tam(14), textAlign: 'center', fontFamily: FONTE.regular },
  info: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline', gap: ESPACO_SEDA[3], paddingVertical: ESPACO_SEDA[2] },
  infoRotulo: { fontSize: tam(15), fontFamily: FONTE.regular },
  infoValor: { flexShrink: 1, textAlign: 'right', fontSize: tam(15), fontFamily: FONTE.media, fontVariant: ['tabular-nums'] },
});
