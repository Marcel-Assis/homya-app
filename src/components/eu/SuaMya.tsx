/* Pessoal › Aparência › Sua Mya (Gus 10/12/2026, print 11): a pessoa monta a Mya dela com as partes que já saíram. No alto, a prévia
   se mexendo (tocar passa pelos momentos: Esperando, Ouvindo, Pensando, Respondendo, Pronto); embaixo, um grupo por parte (Forma,
   Brilho, Cor do brilho, Olhos, Enfeite). O que ainda não saiu aparece trancado, "Em breve". Nada muda antes de "Usar esta Mya".
   O catálogo das partes fica em src/components/ui/mya/partes.ts: liberar uma parte nova não mexe nesta tela.
   "Jeito de falar" e "Nome" ainda não foram aprovados (mudam a IA, não só o visual): não entram aqui. */
import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Lock } from 'lucide-react-native';

import { BotaoSeda, CartaoVidro, useAviso } from '@/components/ui';
import {
  GRUPOS_MYA,
  MOMENTOS_MYA,
  Mya,
  NOME_DO_MOMENTO,
  PARTES_MYA,
  trocarAparenciaMya,
  useAparenciaMya,
  useMyaAcesa,
  coresDoBrilho,
  type AparenciaMya,
  type GrupoMya,
  type MomentoMya,
} from '@/components/ui/mya';
import { useSeda, useTema } from '@/tema/TemaProvider';
import { iconeDisponivel, trocarIcone } from '@/dados/icone';
import { FRASE_ICONE, iconeDaMya, podeUsarIcone } from '@/dados/regras/icone';
import { useJanelaPlanos, useTravas } from './Plus';
import { ESPACO_SEDA, RAIO_SEDA } from '@/tema/seda';
import { FONTE } from '@/tema/tokens';
import { tam } from '@/tema/escala';

export function SuaMya() {
  const { cores } = useSeda();
  const aviso = useAviso();
  const salva = useAparenciaMya();
  const acesa = useMyaAcesa();
  const [a, setA] = useState<AparenciaMya>(salva);
  const [momento, setMomento] = useState<MomentoMya>('esperando');
  const mudou = GRUPOS_MYA.some(g => a[g] !== salva[g]);
  const proximo = () => setMomento(m => MOMENTOS_MYA[(MOMENTOS_MYA.indexOf(m) + 1) % MOMENTOS_MYA.length]);
  const trocar = <G extends GrupoMya>(g: G, v: AparenciaMya[G]) => {
    setA(x => ({ ...x, [g]: v }));
    /* escolher uma parte dá o pulinho do Pronto, para a pessoa ver a Mya reagir */
    setMomento('pronto');
  };
  const usar = () => {
    trocarAparenciaMya(a);
    setMomento('pronto');
    aviso('Pronto. A sua Mya já aparece assim em todo lugar.');
  };
  /* a Mya no ícone do app (Gus 10/12/2026): o Seixo na cor do brilho dela; só no app instalado (a web não troca o ícone) */
  const { corDaCasa } = useTema();
  const { gratis } = useTravas();
  const planos = useJanelaPlanos();
  const icone = iconeDaMya(a.cor, corDaCasa);
  const porNoIcone = async () => {
    if (!podeUsarIcone(icone, gratis)) return planos.abrir(FRASE_ICONE);
    if (mudou) trocarAparenciaMya(a);
    aviso((await trocarIcone(icone.id)) ? 'Pronto. A Mya está no ícone do app.' : 'O celular não trocou o ícone agora. Tente de novo daqui a pouco.');
  };

  return (
    <View style={s.tela}>
      <Pressable onPress={proximo} accessibilityRole="button" accessibilityLabel={`Prévia da sua Mya, ${NOME_DO_MOMENTO[momento]}. Toque para ver como ela se mexe.`}>
        <CartaoVidro estilo={s.previa}>
          <Mya tamanho={tam(150)} momento={momento} aparencia={a} />
          <Text style={[s.legenda, { color: cores['texto-suave'] }]}>{momento === 'esperando' ? 'Toque nela para ver como ela se mexe' : `${NOME_DO_MOMENTO[momento]}`}</Text>
        </CartaoVidro>
      </Pressable>
      {/* no Grátis, a Mya fica sem o brilho (Gus 10/12/2026); a prévia mostra o que vem com o Plus */}
      {!acesa ? (
        <View style={s.plus}>
          <Mya tamanho={tam(44)} aparencia={a} parada acesa />
          <Text style={[s.notaTexto, { color: cores['texto-suave'] }]}>No Homya Plus, a Mya ganha o brilho e passa a fazer as coisas por você.</Text>
        </View>
      ) : null}

      {GRUPOS_MYA.map(g => (
        <View key={g} style={s.grupo}>
          <Text style={[s.titulo, { color: cores['texto-suave'] }]} accessibilityRole="header">
            {PARTES_MYA[g].titulo}
          </Text>
          <View style={s.grade} accessibilityRole="radiogroup" accessibilityLabel={PARTES_MYA[g].titulo}>
            {PARTES_MYA[g].partes.map(p => {
              const on = a[g] === p.id;
              const comEsta = { ...a, [g]: p.id } as AparenciaMya;
              if (g === 'cor') {
                const c = coresDoBrilho(comEsta.cor, cores);
                return (
                  <Pressable
                    key={p.id}
                    disabled={!p.liberada}
                    onPress={() => trocar('cor', p.id as AparenciaMya['cor'])}
                    accessibilityRole="radio"
                    accessibilityState={{ checked: on, disabled: !p.liberada }}
                    accessibilityLabel={p.liberada ? p.nome : `${p.nome}, em breve`}
                    style={[s.bolinhaToque, on && { borderColor: cores.texto }]}>
                    <View style={[s.bolinha, { backgroundColor: c[1], borderColor: c[0], opacity: p.liberada ? 1 : 0.35 }]}>
                      {p.id === 'casa' ? <View style={[s.bolinhaMeia, { backgroundColor: c[2] }]} /> : null}
                      {!p.liberada ? <Lock color={cores.texto} size={tam(14)} strokeWidth={2} /> : null}
                    </View>
                  </Pressable>
                );
              }
              if (g === 'enfeite') {
                return (
                  <Pressable
                    key={p.id}
                    disabled={!p.liberada}
                    onPress={() => trocar('enfeite', p.id as AparenciaMya['enfeite'])}
                    accessibilityRole="radio"
                    accessibilityState={{ checked: on, disabled: !p.liberada }}
                    accessibilityLabel={p.liberada ? p.nome : `${p.nome}, em breve`}
                    style={[s.ficha, on ? { backgroundColor: cores.acao, borderColor: cores.acao } : { borderColor: cores.borda }]}>
                    {!p.liberada ? <Lock color={cores['texto-suave']} size={tam(13)} strokeWidth={2} /> : null}
                    <Text style={[s.fichaTexto, { color: on ? cores['acao-texto'] : p.liberada ? cores.texto : cores['texto-suave'] }]}>{p.nome}</Text>
                  </Pressable>
                );
              }
              return (
                <Pressable
                  key={p.id}
                  disabled={!p.liberada}
                  onPress={() => trocar(g, p.id as AparenciaMya[typeof g])}
                  accessibilityRole="radio"
                  accessibilityState={{ checked: on, disabled: !p.liberada }}
                  accessibilityLabel={p.liberada ? p.nome : `${p.nome}, em breve`}
                  style={[s.peca, { borderColor: on ? cores.texto : cores.borda, backgroundColor: cores.vidro }]}>
                  {p.liberada ? (
                    <Mya tamanho={tam(46)} aparencia={comEsta} parada />
                  ) : (
                    <View style={[s.vaga, { borderColor: cores.borda }]}>
                      <Lock color={cores['texto-suave']} size={tam(14)} strokeWidth={2} />
                    </View>
                  )}
                  <Text numberOfLines={1} style={[s.pecaNome, { color: p.liberada ? cores.texto : cores['texto-suave'] }]}>
                    {p.liberada ? p.nome : 'Em breve'}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </View>
      ))}
      <View style={s.nota}>
        <Lock color={cores['texto-suave']} size={tam(14)} strokeWidth={2} />
        <Text style={[s.notaTexto, { color: cores['texto-suave'] }]}>Novas formas, cores e enfeites chegam com o tempo. Ela aparece igual no chat, nos cartões e nas sugestões. Fica só neste aparelho.</Text>
      </View>
      <BotaoSeda titulo="Usar esta Mya" onPress={usar} disabled={!mudou} />
      {iconeDisponivel() ? <BotaoSeda titulo="Pôr a Mya no ícone do app" contorno onPress={porNoIcone} /> : null}
      {planos.janela}
    </View>
  );
}

const s = StyleSheet.create({
  tela: { gap: ESPACO_SEDA[6], paddingBottom: ESPACO_SEDA[8] },
  previa: { alignItems: 'center', paddingVertical: ESPACO_SEDA[6], gap: ESPACO_SEDA[2] },
  legenda: { fontSize: tam(15), fontFamily: FONTE.regular },
  grupo: { gap: ESPACO_SEDA[3] },
  titulo: { fontSize: tam(15), fontFamily: FONTE.media },
  grade: { flexDirection: 'row', flexWrap: 'wrap', gap: ESPACO_SEDA[3] },
  peca: { width: tam(78), minHeight: 44, borderRadius: RAIO_SEDA.botao, borderWidth: 1, alignItems: 'center', paddingVertical: ESPACO_SEDA[2], gap: ESPACO_SEDA[1] },
  pecaNome: { fontSize: tam(13), fontFamily: FONTE.media },
  vaga: { width: tam(46), height: tam(46), borderRadius: tam(23), borderWidth: 1, borderStyle: 'dashed', alignItems: 'center', justifyContent: 'center' },
  bolinhaToque: { width: 48, height: 48, borderRadius: 24, borderWidth: 2, borderColor: 'transparent', alignItems: 'center', justifyContent: 'center' },
  bolinha: { width: 38, height: 38, borderRadius: 19, borderWidth: 3, overflow: 'hidden', alignItems: 'center', justifyContent: 'center' },
  bolinhaMeia: { position: 'absolute', right: 0, top: 0, bottom: 0, width: 16 },
  ficha: { minHeight: 44, flexDirection: 'row', alignItems: 'center', gap: ESPACO_SEDA[1], paddingHorizontal: ESPACO_SEDA[4], borderRadius: RAIO_SEDA.pilula, borderWidth: 1 },
  fichaTexto: { fontSize: tam(15), fontFamily: FONTE.media },
  plus: { flexDirection: 'row', alignItems: 'center', gap: ESPACO_SEDA[3] },
  nota: { flexDirection: 'row', gap: ESPACO_SEDA[2], alignItems: 'flex-start' },
  notaTexto: { flex: 1, fontSize: tam(14), lineHeight: tam(20), fontFamily: FONTE.regular },
});
