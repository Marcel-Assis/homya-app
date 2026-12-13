/* O que o Plus fez pela casa no presente de 14 dias (pente fino comercial, Gus 13/12/2026, DEC-M-163; prints plus-vieses/v1 3, 4 e 5):
   a mesma lista no cartão do Plus (Seu perfil), no aviso de 2 dias antes e na janela do fim. Cada linha: o que aconteceu, o número
   à direita e, embaixo, os nomes (Aluguel, Luz e mais 3). O mês livre das dívidas entra quando a pessoa tem dívidas de verdade.
   A regra está em regras/presentePlus.ts (feitoPeloPlus). */
import { useContext } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { LivreDasDividas } from '@/components/eu/blocoDoDinheiro';
import { DivisorSeda } from '@/components/ui/SedaLista';
import { useDados } from '@/dados/dados';
import { feitoPeloPlus, type LinhaDoFeito } from '@/dados/regras/presentePlus';
import { useUsoGuardado } from '@/dados/usoIA';
import { useSeda } from '@/tema/TemaProvider';
import { ESPACO_SEDA } from '@/tema/seda';
import { tam } from '@/tema/escala';
import { FONTE } from '@/tema/tokens';

/* as linhas do período (de/ate = "AAAA-MM-DD"); max corta as primeiras (a ordem da regra já põe o que mais pesa em cima) */
export function useFeitoDoPlus(de: string, ate: string): LinhaDoFeito[] {
  const { dados } = useDados();
  const uso = useUsoGuardado();
  const livre = useContext(LivreDasDividas)();
  /* só o uso do presente (teste) conta: é o do período inteiro, não volta no dia 1 */
  const linhas = feitoPeloPlus(dados, de, ate, uso?.teste ? uso.usados : null);
  return livre ? [...linhas, { chave: 'dividas', titulo: 'O plano das dívidas', numero: 0, detalhe: `livre das dívidas em ${livre}` }] : linhas;
}

export function ListaDoFeito({ linhas, max }: { linhas: LinhaDoFeito[]; max?: number }) {
  const { cores } = useSeda();
  const l = max ? linhas.slice(0, max) : linhas;
  return (
    <View>
      {l.map((x, i) => (
        <View key={x.titulo}>
          {i ? <DivisorSeda /> : null}
          <View style={s.linha} accessible accessibilityLabel={`${x.titulo}${x.numero ? `: ${x.numero}` : ''}${x.detalhe ? `. ${x.detalhe}` : ''}`}>
            <View style={s.flex}>
              <Text style={[s.titulo, { color: cores.texto }]}>{x.titulo}</Text>
              {x.detalhe ? <Text style={[s.detalhe, { color: cores['texto-suave'] }]}>{x.detalhe}</Text> : null}
            </View>
            {x.numero ? <Text style={[s.numero, { color: cores.texto }]}>{x.numero}</Text> : null}
          </View>
        </View>
      ))}
    </View>
  );
}

const s = StyleSheet.create({
  linha: { flexDirection: 'row', alignItems: 'center', gap: ESPACO_SEDA[3], paddingVertical: ESPACO_SEDA[3] },
  flex: { flex: 1 },
  titulo: { fontSize: tam(15), lineHeight: tam(21), fontFamily: FONTE.regular },
  detalhe: { fontSize: tam(13), lineHeight: tam(18), fontFamily: FONTE.regular, marginTop: 2 },
  numero: { fontSize: tam(17), fontFamily: FONTE.media },
});
