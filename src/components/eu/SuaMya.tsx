/* Pessoal › Aparência › Sua Mya (Gus 10/12/2026, print 11; lote 2 às 11:46Z, prints em project-files/mya/lote2): a pessoa monta a Mya
   dela. No alto, a prévia se mexendo (tocar passa pelos momentos: Esperando, Ouvindo, Pensando, Respondendo, Pronto); embaixo, as
   Prontas para usar (combinações de um toque) e um grupo por parte (Forma, Olhos, Bochechas, Enfeite, Brilho, Cor do brilho, Quando ela
   termina, Jeito de se mexer, Jeito de falar). Nada muda antes de "Usar esta Mya".
   Grátis × Plus: no Grátis a Mya fica apagada e as partes do Plus aparecem acesas, com a estrelinha. Tocar numa delas acende a prévia
   e mostra o que a pessoa está perdendo ("Conhecer o Plus" ou "Voltar ao que é do Grátis"); nada do Plus fica guardado no Grátis.
   O catálogo das partes fica em src/components/ui/mya/partes.ts: liberar uma parte nova não mexe nesta tela. */
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Lock, Sparkle } from 'lucide-react-native';

import { BotaoSeda, CartaoVidro, useAviso } from '@/components/ui';
import {
  aplicarPronta,
  coresDoBrilho,
  DICA_DO_MEXER,
  EXEMPLO_DA_FALA,
  GRUPOS_MYA,
  GRUPOS_SO_DO_PLUS,
  MOMENTOS_MYA,
  Mya,
  MYA_PADRAO,
  NOME_DO_MOMENTO,
  PARTES_MYA,
  PRONTAS_MYA,
  partesDoPlusEm,
  prontaDaAparencia,
  semPartesDoPlus,
  trocarAparenciaMya,
  useAparenciaMya,
  type AparenciaMya,
  type GrupoMya,
  type MomentoMya,
  type ParteMya,
} from '@/components/ui/mya';
import { useSeda, useTema } from '@/tema/TemaProvider';
import { iconeDisponivel, trocarIcone } from '@/dados/icone';
import { FRASE_ICONE, iconeDaMya, podeUsarIcone } from '@/dados/regras/icone';
import { useJanelaPlanos, useTravas } from './Plus';
import { ESPACO_SEDA, RAIO_SEDA } from '@/tema/seda';
import { FONTE } from '@/tema/tokens';
import { tam } from '@/tema/escala';

/* quantas partes o Plus acrescenta (fora as do padrão), para a faixa do Grátis dizer o que a pessoa está perdendo */
const PECAS_DO_PLUS = GRUPOS_MYA.reduce((n, g) => n + (PARTES_MYA[g].partes as ParteMya<string>[]).filter(p => p.plus && p.id !== MYA_PADRAO[g]).length, 0);
const FRASE_DA_MYA = 'No Homya Plus, a sua Mya ganha o brilho, as cores, os enfeites e o jeito de falar.';
/* os grupos que viram pílulas (não têm desenho próprio) */
const EM_PILULAS: GrupoMya[] = ['mexer', 'falar'];

export function SuaMya() {
  const { cores } = useSeda();
  const aviso = useAviso();
  const salva = useAparenciaMya();
  const { gratis } = useTravas();
  const planos = useJanelaPlanos();
  const [a, setA] = useState<AparenciaMya>(() => (gratis ? semPartesDoPlus(salva) : salva));
  const [momento, setMomento] = useState<MomentoMya>('esperando');
  /* no Grátis, tocou numa parte do Plus (mesmo a do padrão, como o brilho "Em cima"): a prévia acende */
  const [provou, setProvou] = useState(false);
  const doPlus = partesDoPlusEm(a);
  const provando = gratis && (provou || doPlus.length > 0);
  const mudou = GRUPOS_MYA.some(g => a[g] !== salva[g]);
  const pronta = prontaDaAparencia(a);
  const proximo = () => setMomento(m => MOMENTOS_MYA[(MOMENTOS_MYA.indexOf(m) + 1) % MOMENTOS_MYA.length]);
  const trocar = <G extends GrupoMya>(g: G, v: AparenciaMya[G], plus: boolean) => {
    setA(x => ({ ...x, [g]: v }));
    if (gratis && plus) setProvou(true);
    /* escolher uma parte dá o pulinho do Pronto, para a pessoa ver a Mya reagir (e o que ela faz quando termina) */
    setMomento('pronto');
  };
  const usarPronta = (p: (typeof PRONTAS_MYA)[number]) => {
    const nova = aplicarPronta(p, a);
    setA(nova);
    if (gratis && partesDoPlusEm(nova).length) setProvou(true);
    setMomento('pronto');
  };
  const usar = () => {
    trocarAparenciaMya(a);
    setMomento('pronto');
    aviso('Pronto. A sua Mya já aparece assim em todo lugar.');
  };
  const voltarAoGratis = () => {
    setA(semPartesDoPlus(a));
    setProvou(false);
    setMomento('pronto');
  };
  /* a Mya no ícone do app (Gus 10/12/2026): o Seixo na cor do brilho dela; só no app instalado (a web não troca o ícone) */
  const { corDaCasa } = useTema();
  const icone = iconeDaMya(a.cor, corDaCasa);
  const porNoIcone = async () => {
    if (!podeUsarIcone(icone, gratis)) return planos.abrir(FRASE_ICONE);
    if (mudou && !provando) trocarAparenciaMya(a);
    aviso((await trocarIcone(icone.id)) ? 'Pronto. A Mya está no ícone do app.' : 'O celular não trocou o ícone agora. Tente de novo daqui a pouco.');
  };

  const selo = (
    <View style={[s.selo, { backgroundColor: cores['anel-ouro'] }]}>
      <Sparkle color={cores.fundo} fill={cores.fundo} size={tam(10)} strokeWidth={2} />
    </View>
  );
  const rotulo = (nome: string, plus: boolean, liberada = true) => (!liberada ? `${nome}, em breve` : gratis && plus ? `${nome}, do Plus` : nome);

  /* uma peça com a Mya desenhada: só a parte dela sobre a Mya da marca (na cor escolhida), para ver o que ela muda */
  const peca = (g: GrupoMya, p: ParteMya<string>) => {
    const on = a[g] === p.id;
    const so = { ...MYA_PADRAO, cor: a.cor, [g]: p.id } as AparenciaMya;
    const acesa = !gratis || p.plus;
    return (
      <Pressable
        key={p.id}
        disabled={!p.liberada}
        onPress={() => trocar(g, p.id as AparenciaMya[typeof g], p.plus)}
        accessibilityRole="radio"
        accessibilityState={{ checked: on, disabled: !p.liberada }}
        accessibilityLabel={rotulo(p.nome, p.plus, p.liberada)}
        style={[s.peca, { borderColor: on ? cores.texto : cores.borda, borderWidth: on ? 1.5 : 1, backgroundColor: cores.vidro }]}>
        {p.liberada ? (
          <Mya tamanho={tam(60)} aparencia={so} momento={g === 'festa' ? 'pronto' : 'esperando'} instante={g === 'festa' ? 0.6 : undefined} parada acesa={acesa} />
        ) : (
          <View style={[s.vaga, { borderColor: cores.borda }]}>
            <Lock color={cores['texto-suave']} size={tam(14)} strokeWidth={2} />
          </View>
        )}
        <Text numberOfLines={2} style={[s.pecaNome, { color: p.liberada ? cores.texto : cores['texto-suave'] }]}>
          {p.liberada ? p.nome : 'Em breve'}
        </Text>
        {gratis && p.plus ? selo : null}
      </Pressable>
    );
  };
  const bolinha = (p: ParteMya<string>) => {
    const on = a.cor === p.id;
    const c = coresDoBrilho(p.id as AparenciaMya['cor'], cores);
    return (
      <Pressable
        key={p.id}
        disabled={!p.liberada}
        onPress={() => trocar('cor', p.id as AparenciaMya['cor'], p.plus)}
        accessibilityRole="radio"
        accessibilityState={{ checked: on, disabled: !p.liberada }}
        accessibilityLabel={rotulo(p.nome, p.plus, p.liberada)}
        style={s.corToque}>
        <View style={[s.bolinhaToque, on && { borderColor: cores.texto }]}>
          <View style={[s.bolinha, { backgroundColor: c[1], borderColor: c[0], opacity: p.liberada ? 1 : 0.35 }]}>
            <View style={[s.bolinhaMeia, { backgroundColor: c[2] }]} />
            {!p.liberada ? <Lock color={cores.texto} size={tam(14)} strokeWidth={2} /> : null}
          </View>
          {gratis && p.plus ? <View style={s.seloCor}>{selo}</View> : null}
        </View>
        <Text numberOfLines={1} style={[s.corNome, { color: cores['texto-suave'] }]}>
          {p.nome}
        </Text>
      </Pressable>
    );
  };
  const pilula = (g: GrupoMya, p: ParteMya<string>) => {
    const on = a[g] === p.id;
    return (
      <Pressable
        key={p.id}
        onPress={() => trocar(g, p.id as AparenciaMya[typeof g], p.plus)}
        accessibilityRole="radio"
        accessibilityState={{ checked: on }}
        accessibilityLabel={rotulo(p.nome, p.plus)}
        style={[s.ficha, on ? { backgroundColor: cores.acao, borderColor: cores.acao } : { borderColor: cores.borda }]}>
        <Text style={[s.fichaTexto, { color: on ? cores['acao-texto'] : cores.texto }]}>{p.nome}</Text>
      </Pressable>
    );
  };

  return (
    <View style={s.tela}>
      <Pressable onPress={proximo} accessibilityRole="button" accessibilityLabel={`Prévia da sua Mya, ${NOME_DO_MOMENTO[momento]}. Toque para ver como ela se mexe.`}>
        <CartaoVidro estilo={[s.previa, provando ? { borderColor: cores['anel-ouro'] } : null]}>
          {/* tudo no meio e sempre no mesmo lugar (Gus 10/12/2026, 12:36Z: "a disposição da Mya e dos textos está incoerente"): a Mya,
              o momento numa pílula de altura fixa e a dica embaixo, que não muda de tamanho quando o momento troca */}
          <View style={s.previaDentro}>
            <Mya tamanho={tam(176)} momento={momento} aparencia={a} acesa={!gratis || provando} />
            <View style={[s.momento, { borderColor: cores.borda }]}>
              <Text style={[s.momentoTexto, { color: cores.texto }]}>{NOME_DO_MOMENTO[momento]}</Text>
            </View>
            <Text style={[s.legenda, { color: cores['texto-suave'] }]}>{provando ? 'Assim ela fica com o Plus' : 'Toque nela para ver como ela se mexe'}</Text>
          </View>
        </CartaoVidro>
      </Pressable>

      {/* no Grátis, a Mya fica sem o brilho (Gus 10/12/2026); a faixa diz o que vem com o Plus, com o número real de peças */}
      {gratis ? (
        <View style={[s.faixa, { backgroundColor: cores.vidro, borderColor: provando ? cores['anel-ouro'] : cores.borda }]}>
          {provando ? (
            <Sparkle color={cores['anel-ouro']} fill={cores['anel-ouro']} size={tam(16)} strokeWidth={2} />
          ) : (
            <Mya tamanho={tam(36)} aparencia={MYA_PADRAO} parada acesa />
          )}
          <Text style={[s.faixaTexto, { color: cores.texto }]}>
            {provando
              ? 'Assim ela fica no Plus: com o brilho e as peças marcadas com a estrelinha. No Grátis ela fica apagada e sem elas.'
              : `No Grátis, a sua Mya fica apagada. Com o Plus ela ganha o brilho e mais ${PECAS_DO_PLUS} peças. Toque numa peça com a estrelinha para ver como fica.`}
          </Text>
        </View>
      ) : null}

      <View style={s.grupo}>
        <Text style={[s.titulo, { color: cores['texto-suave'] }]} accessibilityRole="header">
          Prontas para usar
        </Text>
        {/* pílulas e fileiras numa linha só, com rolagem para o lado (Gus 02/11) */}
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={s.fila} accessibilityRole="radiogroup" accessibilityLabel="Prontas para usar">
          {PRONTAS_MYA.map(p => {
            const ap = aplicarPronta(p, a);
            const plus = partesDoPlusEm(ap).length > 0;
            const on = pronta === p.id;
            return (
              <Pressable
                key={p.id}
                onPress={() => usarPronta(p)}
                accessibilityRole="radio"
                accessibilityState={{ checked: on }}
                accessibilityLabel={rotulo(p.nome, plus)}
                style={[s.peca, { borderColor: on ? cores.texto : cores.borda, borderWidth: on ? 1.5 : 1, backgroundColor: cores.vidro }]}>
                <Mya tamanho={tam(60)} aparencia={ap} parada acesa={!gratis || plus} />
                <Text numberOfLines={1} style={[s.pecaNome, { color: cores.texto }]}>
                  {p.nome}
                </Text>
                {gratis && plus ? selo : null}
              </Pressable>
            );
          })}
        </ScrollView>
      </View>

      {GRUPOS_MYA.map(g => {
        const partes = PARTES_MYA[g].partes as ParteMya<string>[];
        const tudoPlus = GRUPOS_SO_DO_PLUS.includes(g);
        return (
          <View key={g} style={s.grupo}>
            <View style={s.tituloLinha}>
              <Text style={[s.titulo, { color: cores['texto-suave'] }]} accessibilityRole="header">
                {PARTES_MYA[g].titulo}
              </Text>
              {gratis && tudoPlus ? (
                <View style={[s.tag, { backgroundColor: cores['anel-ouro'] }]}>
                  <Sparkle color={cores.fundo} fill={cores.fundo} size={tam(10)} strokeWidth={2} />
                  <Text style={[s.tagTexto, { color: cores.fundo }]}>Plus</Text>
                </View>
              ) : null}
            </View>
            {g === 'cor' ? (
              <View style={s.cores} accessibilityRole="radiogroup" accessibilityLabel={PARTES_MYA[g].titulo}>
                {partes.map(bolinha)}
              </View>
            ) : EM_PILULAS.includes(g) ? (
              <>
                <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={s.fila} accessibilityRole="radiogroup" accessibilityLabel={PARTES_MYA[g].titulo}>
                  {partes.map(p => pilula(g, p))}
                </ScrollView>
                {g === 'falar' ? (
                  <View style={[s.exemplo, { backgroundColor: cores.vidro, borderColor: cores.borda }]}>
                    <Text style={[s.exemploTexto, { color: cores.texto }]}>{EXEMPLO_DA_FALA[a.falar]}</Text>
                  </View>
                ) : null}
                <Text style={[s.dica, { color: cores['texto-suave'] }]}>
                  {g === 'mexer' ? DICA_DO_MEXER[a.mexer] : 'Muda só o jeito de escrever. O que ela faz continua igual.'}
                </Text>
              </>
            ) : (
              <View style={s.grade} accessibilityRole="radiogroup" accessibilityLabel={PARTES_MYA[g].titulo}>
                {partes.map(p => peca(g, p))}
              </View>
            )}
          </View>
        );
      })}
      <View style={s.nota}>
        <Lock color={cores['texto-suave']} size={tam(14)} strokeWidth={2} />
        <Text style={[s.notaTexto, { color: cores['texto-suave'] }]}>Fica só neste aparelho. Ela aparece igual no chat, nos cartões e nas sugestões.</Text>
      </View>
      {provando ? (
        <>
          <BotaoSeda titulo="Conhecer o Plus" onPress={() => planos.abrir(FRASE_DA_MYA)} />
          <BotaoSeda titulo="Voltar ao que é do Grátis" contorno onPress={voltarAoGratis} />
        </>
      ) : (
        <BotaoSeda titulo="Usar esta Mya" onPress={usar} disabled={!mudou} />
      )}
      {iconeDisponivel() ? <BotaoSeda titulo="Pôr a Mya no ícone do app" contorno onPress={porNoIcone} /> : null}
      {planos.janela}
    </View>
  );
}

const s = StyleSheet.create({
  tela: { gap: ESPACO_SEDA[6], paddingBottom: ESPACO_SEDA[8] },
  previa: { paddingVertical: ESPACO_SEDA[5], borderWidth: 1 },
  previaDentro: { alignSelf: 'stretch', alignItems: 'center', gap: ESPACO_SEDA[2] },
  momento: { minHeight: tam(28), justifyContent: 'center', paddingHorizontal: ESPACO_SEDA[3], borderRadius: RAIO_SEDA.pilula, borderWidth: 1 },
  momentoTexto: { fontSize: tam(13), fontFamily: FONTE.media },
  legenda: { fontSize: tam(14), fontFamily: FONTE.regular, textAlign: 'center' },
  faixa: { flexDirection: 'row', alignItems: 'center', gap: ESPACO_SEDA[3], padding: ESPACO_SEDA[3], borderRadius: RAIO_SEDA.botao, borderWidth: 1 },
  faixaTexto: { flex: 1, fontSize: tam(14), lineHeight: tam(20), fontFamily: FONTE.regular },
  grupo: { gap: ESPACO_SEDA[3] },
  tituloLinha: { flexDirection: 'row', alignItems: 'center', gap: ESPACO_SEDA[2] },
  titulo: { fontSize: tam(15), fontFamily: FONTE.media },
  tag: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: ESPACO_SEDA[2], paddingVertical: 2, borderRadius: RAIO_SEDA.pilula },
  tagTexto: { fontSize: tam(13), fontFamily: FONTE.media },
  grade: { flexDirection: 'row', flexWrap: 'wrap', gap: ESPACO_SEDA[2] },
  fila: { gap: ESPACO_SEDA[2], paddingRight: ESPACO_SEDA[4] },
  peca: { width: tam(78), minHeight: 44, borderRadius: RAIO_SEDA.botao, alignItems: 'center', paddingVertical: ESPACO_SEDA[2], paddingHorizontal: 2, gap: ESPACO_SEDA[1] },
  pecaNome: { fontSize: tam(13), lineHeight: tam(16), fontFamily: FONTE.media, textAlign: 'center' },
  vaga: { width: tam(46), height: tam(46), borderRadius: tam(23), borderWidth: 1, borderStyle: 'dashed', alignItems: 'center', justifyContent: 'center' },
  selo: { position: 'absolute', top: 5, right: 5, width: tam(18), height: tam(18), borderRadius: tam(9), alignItems: 'center', justifyContent: 'center' },
  cores: { flexDirection: 'row', flexWrap: 'wrap', gap: ESPACO_SEDA[2] },
  corToque: { width: tam(64), alignItems: 'center', gap: ESPACO_SEDA[1] },
  corNome: { fontSize: tam(12), fontFamily: FONTE.regular },
  bolinhaToque: { width: 48, height: 48, borderRadius: 24, borderWidth: 2, borderColor: 'transparent', alignItems: 'center', justifyContent: 'center' },
  bolinha: { width: 38, height: 38, borderRadius: 19, borderWidth: 3, overflow: 'hidden', alignItems: 'center', justifyContent: 'center' },
  bolinhaMeia: { position: 'absolute', right: 0, top: 0, bottom: 0, width: 16 },
  seloCor: { position: 'absolute', top: -6, right: -6 },
  ficha: { minHeight: 44, flexDirection: 'row', alignItems: 'center', gap: ESPACO_SEDA[1], paddingHorizontal: ESPACO_SEDA[4], borderRadius: RAIO_SEDA.pilula, borderWidth: 1 },
  fichaTexto: { fontSize: tam(15), fontFamily: FONTE.media },
  exemplo: { borderWidth: 1, borderRadius: RAIO_SEDA.botao, padding: ESPACO_SEDA[3] },
  exemploTexto: { fontSize: tam(15), lineHeight: tam(21), fontFamily: FONTE.regular },
  dica: { fontSize: tam(14), lineHeight: tam(20), fontFamily: FONTE.regular },
  nota: { flexDirection: 'row', gap: ESPACO_SEDA[2], alignItems: 'flex-start' },
  notaTexto: { flex: 1, fontSize: tam(14), lineHeight: tam(20), fontFamily: FONTE.regular },
});
