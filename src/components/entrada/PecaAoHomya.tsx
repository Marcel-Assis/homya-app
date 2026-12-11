/* A primeira vez no Hoje com a IA liberada (lote 8, Gus 04/12/2026, prints v38-entrada): uma janela curta que mostra o que o campo
   do alto faz, com três exemplos sem nome de ninguém (tira dúvidas, monta estratégias, cria e lembra) e o Entendi. Abre uma vez
   por aparelho (PECA_VISTO); sem a IA liberada, não abre. No alto, a própria Mya (Gus 10/12/2026). */
import { useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { BotaoSeda, JanelaSeda, Mya } from '@/components/ui';
import { ler, gravar } from '@/lib/guardado';
import { useComputador } from '@/tema/largura';
import { tam } from '@/tema/escala';
import { useSeda } from '@/tema/TemaProvider';
import { FONTE } from '@/tema/tokens';

export const PECA_VISTO = 'homya.pecaAoHomya.visto';
export const EXEMPLOS_DA_IA: [string, string][] = [
  ['Tira dúvidas', '“Quanto gastamos no mercado este mês?”'],
  ['Monta estratégias', '“Monte uma faxina de sábado para a casa”'],
  ['Cria e lembra', '“Conta de luz todo dia 10, dividida por dois”'],
];

export function PecaAoHomya({ comIA }: { comIA: boolean }) {
  const { cores } = useSeda();
  /* no computador a Mya mora no menu da lateral (src/tema/largura.ts) */
  const computador = useComputador();
  const [aberta, setAberta] = useState(false);
  useEffect(() => {
    if (!comIA) return;
    let vivo = true;
    ler(PECA_VISTO, false).then(v => vivo && !v && setAberta(true));
    return () => {
      vivo = false;
    };
  }, [comIA]);
  const fechar = () => {
    setAberta(false);
    gravar(PECA_VISTO, true);
  };
  return (
    <JanelaSeda aberta={aberta} titulo="Peça à Mya" aoFechar={fechar}>
      {/* a própria Mya, do jeito que a pessoa deixou em Sua Mya (Gus 10/12/2026: "mostrar a Mya aqui") */}
      <View style={s.mya}>
        <Mya tamanho={tam(120)} />
      </View>
      <Text style={[s.intro, { color: cores['texto-suave'] }]}>{computador ? 'A Mya, no menu da esquerda, entende frases.' : 'A Mya, no canto de baixo de cada aba, entende frases.'} Ela responde, monta e mostra antes de aplicar.</Text>
      {EXEMPLOS_DA_IA.map(([k, frase], i) => (
        <View key={k} style={[s.ex, i ? { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: cores.linha } : null]}>
          <Text style={[s.k, { color: cores['texto-suave'] }]}>{k}</Text>
          <Text style={[s.frase, { color: cores.texto }]}>{frase}</Text>
        </View>
      ))}
      <View style={s.botao}>
        <BotaoSeda titulo="Entendi" onPress={fechar} />
      </View>
    </JanelaSeda>
  );
}

const s = StyleSheet.create({
  mya: { alignItems: 'center', marginTop: tam(4), marginBottom: tam(12) },
  intro: { fontFamily: FONTE.regular, fontSize: tam(15), lineHeight: tam(21), marginBottom: tam(8) },
  ex: { paddingVertical: tam(12) },
  k: { fontFamily: FONTE.regular, fontSize: tam(12), marginBottom: tam(2) },
  frase: { fontFamily: FONTE.regular, fontSize: tam(16), lineHeight: tam(22) },
  botao: { marginTop: tam(16) },
});
