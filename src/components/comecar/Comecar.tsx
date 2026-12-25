/* O começo de cada área num lugar só (Gus 25/12/2026, prints 4-por-area-v2 e 5-voltar-por-area, aprovados 04:48Z): a folha "Montar"
   (abre sozinha na 1ª visita com a área vazia), a folha "Pôr em dia" (abre sozinha na 1ª visita depois de um tempo fora) e a linha
   do alto da área para quem pulou: "Montar as Compras" enquanto a área está vazia, "Pôr em dia" enquanto há coisa velha. O guia da
   aba espera as folhas fecharem (`ocupada`), para não abrir uma janela por cima da outra. */
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { ChevronRight, Sparkles, History } from 'lucide-react-native';

import { useSeda } from '@/tema/TemaProvider';
import { ESPACO_SEDA } from '@/tema/seda';
import { FONTE } from '@/tema/tokens';
import { tam } from '@/tema/escala';
import { NOME_DA_AREA, linhasDeVolta, type Area } from '@/dados/regras/comecar';

import { MontarArea, useMontarArea } from './MontarArea';
import { PorEmDia, usePorEmDia } from './PorEmDia';

const MONTAR: Record<Area, string> = { casa: 'Montar a Casa', compras: 'Montar as Compras', financas: 'Montar as Finanças' };
const MONTAR_FRASE: Record<Area, string> = {
  casa: 'As tarefas de costume já vêm prontas. Leva 1 minuto.',
  compras: 'Os itens de costume e o limite do mercado. Leva 1 minuto.',
  financas: 'As contas de costume já vêm com valores. Leva 1 minuto.',
};

export function useComecarDaArea(area: Area) {
  const montar = useMontarArea(area);
  const emDia = usePorEmDia(area);
  return { area, montar, emDia, ocupada: montar.aberta || emDia.aberta };
}

/* `linha`: false quando a área já tem o próprio botão de montar no lugar do vazio (Casa e Finanças) */
export function ComecarDaArea({ controle, linha = true }: { controle: ReturnType<typeof useComecarDaArea>; linha?: boolean }) {
  const { area, montar, emDia } = controle;
  const texto = linhasDeVolta(emDia.velha).find(([a]) => a === area)?.[1];
  return (
    <>
      {emDia.tem && texto ? (
        <LinhaDoAlto icone="volta" titulo="Pôr em dia" frase={texto[0].toUpperCase() + texto.slice(1)} aoTocar={emDia.abrir} rotulo={`Pôr em dia ${NOME_DA_AREA[area]}: ${texto}`} />
      ) : linha && montar.vazia ? (
        <LinhaDoAlto icone="montar" titulo={MONTAR[area]} frase={MONTAR_FRASE[area]} aoTocar={montar.abrir} />
      ) : null}
      <MontarArea area={area} aberta={montar.aberta} aoFechar={montar.fechar} />
      <PorEmDia area={area} aberta={emDia.aberta} aoFechar={emDia.fechar} />
    </>
  );
}

function LinhaDoAlto({ icone, titulo, frase, aoTocar, rotulo }: { icone: 'volta' | 'montar'; titulo: string; frase: string; aoTocar: () => void; rotulo?: string }) {
  const { cores } = useSeda();
  const I = icone === 'volta' ? History : Sparkles;
  return (
    <Pressable onPress={aoTocar} accessibilityRole="button" accessibilityLabel={rotulo ?? `${titulo}. ${frase}`} style={[s.linha, { backgroundColor: cores.vidro, borderColor: cores.borda }]}>
      <I size={tam(20)} color={cores.texto} strokeWidth={2} />
      <View style={s.textos}>
        <Text style={[s.titulo, { color: cores.texto }]}>{titulo}</Text>
        <Text style={[s.frase, { color: cores['texto-suave'] }]} numberOfLines={2}>{frase}</Text>
      </View>
      <ChevronRight size={tam(18)} color={cores['texto-suave']} strokeWidth={2} />
    </Pressable>
  );
}

const s = StyleSheet.create({
  linha: { flexDirection: 'row', alignItems: 'center', gap: ESPACO_SEDA[3], minHeight: 56, borderWidth: 1, borderRadius: 18, paddingHorizontal: ESPACO_SEDA[4], paddingVertical: ESPACO_SEDA[3], marginBottom: ESPACO_SEDA[4] },
  textos: { flex: 1 },
  titulo: { fontFamily: FONTE.media, fontSize: tam(16) },
  frase: { fontFamily: FONTE.regular, fontSize: tam(13), marginTop: 2 },
});
