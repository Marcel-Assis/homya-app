/* O bloco de resumo das abas que organizam (Gus, 24/12/2026, DEC-M-240, print 2-telas de project-files/resumo-nas-abas): uma parte da
   casa (Tarefas, Cômodos, Pets, Lista do mercado…) num cartão curto. No alto, o ícone, o nome da parte e o link que abre a página;
   no meio, o estado em uma frase e um detalhe; embaixo, a barra (quando há) e os botões de organizar numa linha só que rola para o
   lado (regra das pílulas, Gus 02/11). Fazer, marcar e pagar ficam no Hoje: aqui só se cria, divide e programa.
   BotaoCriarOutra é a linha tracejada do fim da aba ("Criar outra coisa na casa"). */
import { type ReactNode } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { ArrowRight, ChevronRight, Plus, type LucideIcon } from 'lucide-react-native';

import { useSeda } from '@/tema/TemaProvider';
import { CADERNO, ESPACO_SEDA, RAIO_SEDA } from '@/tema/seda';
import { FONTE } from '@/tema/tokens';
import { tam } from '@/tema/escala';
import { CartaoVidro } from './Seda';
import { BarraSeda, BotaoPilula } from './SedaLista';

const traco = (t: number) => (2 * 24) / t;

export type AcaoDoBloco = { titulo: string; aoTocar: () => void; principal?: boolean; rotulo?: string };

type Props = {
  icone: LucideIcon;
  titulo: string;
  /* o link do alto à direita ("Ver todas ›", "Faxina ›"); sem texto, só a seta */
  link?: string;
  aoAbrir?: () => void;
  frase: string;
  detalhe?: string | null;
  barra?: { parte: number; tom?: 'ok' | 'alerta' | 'erro'; rotulo: string } | null;
  acoes?: AcaoDoBloco[];
  /* algo a mais embaixo da frase (raro: a Casa nova põe o "Montar a casa") */
  children?: ReactNode;
};

export function BlocoResumo({ icone: I, titulo, link, aoAbrir, frase, detalhe, barra, acoes, children }: Props) {
  const { cores, caderno } = useSeda();
  if (caderno) return <BlocoCaderno {...{ titulo, link, aoAbrir, frase, detalhe, acoes, children }} />;
  return (
    <CartaoVidro>
      <Pressable
        disabled={!aoAbrir}
        accessibilityRole={aoAbrir ? 'button' : undefined}
        accessibilityLabel={[titulo, frase, detalhe].filter(Boolean).join('. ')}
        onPress={aoAbrir}
        style={({ pressed }) => [pressed && { opacity: 0.7 }]}>
        <View style={s.topo}>
          <I color={cores['texto-suave']} size={tam(16)} strokeWidth={traco(tam(16))} />
          <Text style={[s.titulo, { color: cores['texto-suave'] }]} numberOfLines={1}>
            {titulo}
          </Text>
          {aoAbrir ? (
            <View style={s.link}>
              {link ? <Text style={[s.titulo, { color: cores['texto-suave'] }]}>{link}</Text> : null}
              <ChevronRight color={cores['texto-suave']} size={tam(14)} strokeWidth={traco(tam(14))} />
            </View>
          ) : null}
        </View>
        <Text style={[s.frase, { color: cores.texto }]}>{frase}</Text>
        {detalhe ? <Text style={[s.detalhe, { color: cores['texto-suave'] }]}>{detalhe}</Text> : null}
      </Pressable>
      {barra ? (
        <View style={s.barra}>
          <BarraSeda parte={barra.parte} tom={barra.tom ?? 'ok'} rotulo={barra.rotulo} />
        </View>
      ) : null}
      {children}
      {acoes?.length ? (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={s.acoes} contentContainerStyle={s.acoesDentro}>
          {acoes.map(a => (
            <BotaoPilula key={a.titulo} titulo={a.titulo} aoTocar={a.aoTocar} principal={a.principal} rotulo={a.rotulo} />
          ))}
        </ScrollView>
      ) : null}
    </CartaoVidro>
  );
}

/* O mesmo bloco no Caderno (DEC-M-242, prancha 1-abas de project-files/tema-caderno): sem cartão e sem barra; o nome da parte vira o título
   do bloco, grande, com o link à direita em cinza; a frase e o detalhe embaixo; as ações em negrito, com + quando criam e seta quando
   abrem ("+ Tarefa", "Quem fez o quê →") */
function BlocoCaderno({ titulo, link, aoAbrir, frase, detalhe, acoes, children }: Omit<Props, 'icone' | 'barra'>) {
  const { cores } = useSeda();
  return (
    <View style={s.blocoCaderno}>
      <Pressable
        disabled={!aoAbrir}
        accessibilityRole={aoAbrir ? 'button' : undefined}
        accessibilityLabel={[titulo, frase, detalhe].filter(Boolean).join('. ')}
        onPress={aoAbrir}
        style={({ pressed }) => [pressed && { opacity: 0.7 }]}>
        <View style={s.topoCaderno}>
          <Text style={[s.tituloCaderno, { color: cores.texto }]} numberOfLines={1}>
            {titulo}
          </Text>
          {aoAbrir ? (
            <View style={s.link}>
              {link ? <Text style={[s.linkCaderno, { color: cores['texto-suave'] }]}>{link}</Text> : null}
              <ChevronRight color={cores['texto-suave']} size={tam(16)} strokeWidth={traco(tam(16))} />
            </View>
          ) : null}
        </View>
        <Text style={[s.fraseCaderno, { color: cores.texto }]}>{frase}</Text>
        {detalhe ? <Text style={[s.detalheCaderno, { color: cores['texto-suave'] }]}>{detalhe}</Text> : null}
      </Pressable>
      {children}
      {acoes?.length ? (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={s.acoesCaderno} contentContainerStyle={s.acoesCadernoDentro}>
          {acoes.map(a => {
            const cria = a.titulo.startsWith('+');
            return (
              <Pressable
                key={a.titulo}
                onPress={a.aoTocar}
                accessibilityRole="button"
                accessibilityLabel={a.rotulo ?? a.titulo.replace(/^\+\s*/, '')}
                style={({ pressed }) => [s.acaoCaderno, pressed && { opacity: 0.6 }]}>
                {cria ? <Plus color={cores.texto} size={tam(18)} strokeWidth={traco(tam(18))} /> : null}
                <Text style={[s.acaoCadernoTexto, { color: cores.texto }]}>{cria ? a.titulo.replace(/^\+\s*/, '') : a.titulo}</Text>
                {cria ? null : <ArrowRight color={cores.texto} size={tam(18)} strokeWidth={traco(tam(18))} />}
              </Pressable>
            );
          })}
        </ScrollView>
      ) : null}
    </View>
  );
}

export function BotaoCriarOutra({ titulo, aoTocar }: { titulo: string; aoTocar: () => void }) {
  const { cores, caderno } = useSeda();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={titulo}
      onPress={aoTocar}
      style={({ pressed }) => [s.criar, caderno ? s.criarCaderno : { borderColor: cores.borda }, pressed && { opacity: 0.6 }]}>
      <Plus color={caderno ? cores.texto : cores['texto-suave']} size={tam(18)} strokeWidth={traco(tam(18))} />
      <Text style={[s.criarTexto, caderno ? s.acaoCadernoTexto : null, { color: caderno ? cores.texto : cores['texto-suave'] }]}>{titulo}</Text>
    </Pressable>
  );
}

const s = StyleSheet.create({
  topo: { flexDirection: 'row', alignItems: 'center', gap: ESPACO_SEDA[2] },
  titulo: { fontSize: tam(13), fontFamily: FONTE.regular, flexShrink: 1 },
  link: { marginLeft: 'auto', flexDirection: 'row', alignItems: 'center', gap: tam(2), minHeight: tam(24) },
  frase: { fontSize: tam(17), lineHeight: tam(23), fontFamily: FONTE.media, marginTop: ESPACO_SEDA[2] },
  detalhe: { fontSize: tam(13), lineHeight: tam(18), fontFamily: FONTE.regular, marginTop: tam(2) },
  barra: { marginTop: ESPACO_SEDA[3] },
  acoes: { marginTop: ESPACO_SEDA[3], marginHorizontal: -ESPACO_SEDA[4] },
  acoesDentro: { gap: ESPACO_SEDA[2], paddingHorizontal: ESPACO_SEDA[4] },
  criar: { flexDirection: 'row', alignItems: 'center', gap: ESPACO_SEDA[3], minHeight: ESPACO_SEDA.toque + tam(8), paddingHorizontal: ESPACO_SEDA[4], borderWidth: 1, borderStyle: 'dashed', borderRadius: RAIO_SEDA.cartao },
  criarTexto: { fontSize: tam(16), fontFamily: FONTE.regular },
  criarCaderno: { borderWidth: 0, paddingHorizontal: 0, gap: ESPACO_SEDA[2] },
  blocoCaderno: { paddingVertical: ESPACO_SEDA[2] },
  topoCaderno: { flexDirection: 'row', alignItems: 'center', gap: ESPACO_SEDA[2], minHeight: 44 },
  tituloCaderno: { fontSize: tam(22), lineHeight: tam(28), letterSpacing: -tam(0.4), fontFamily: CADERNO.fonteTitulo, flexShrink: 1 },
  linkCaderno: { fontSize: tam(15), fontFamily: FONTE.regular },
  fraseCaderno: { fontSize: tam(18), lineHeight: tam(24), fontFamily: FONTE.semi },
  detalheCaderno: { fontSize: tam(15), lineHeight: tam(20), fontFamily: FONTE.regular, marginTop: tam(2) },
  acoesCaderno: { marginTop: ESPACO_SEDA[1] },
  acoesCadernoDentro: { gap: ESPACO_SEDA[6] },
  acaoCaderno: { flexDirection: 'row', alignItems: 'center', gap: tam(6), minHeight: 44 },
  acaoCadernoTexto: { fontSize: tam(16), fontFamily: FONTE.forte },
});
