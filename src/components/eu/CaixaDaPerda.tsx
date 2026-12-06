/* O que a pessoa está perdendo sem o Plus (Gus, 06/12/2026 20:02Z: em todo convite ao Plus). Os números são os da própria casa
   (perdasDoGratis, em resultadoPlus.ts): o que já saiu no mês, o acerto, os meses anotados, as idas com preço, o mês que fecha e a IA.
   Fica no alto da tela do Plus (onde todo convite chega) e no fim de Finanças no Grátis. Só no Grátis: quem já assina não vê. */
import { useMemo } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Lock } from 'lucide-react-native';

import { CartaoVidro } from '@/components/ui/Seda';
import { useDados } from '@/dados/dados';
import { useDadosDinheiro } from '@/dados/dinheiro';
import { usePerfil } from '@/dados/perfil';
import { quemDeve, totalDoMes } from '@/dados/regras/dinheiro';
import { diasParaFecharOMes, perdasDoGratis } from '@/dados/regras/resultadoPlus';
import { itensQueSairam } from '@/dados/regras/analisesMais';
import { hojeStr, mesChave, nomeMes } from '@/lib/datas';
import { useSeda } from '@/tema/TemaProvider';
import { ESPACO_SEDA } from '@/tema/seda';
import { FONTE } from '@/tema/tokens';
import { tam } from '@/tema/escala';

const traco = (t: number) => (2 * 24) / t; // traço 2 do Lucide em qualquer tamanho

export function CaixaDaPerda() {
  const { plano } = usePerfil();
  const { dados, eu } = useDados();
  const d0 = useDadosDinheiro();
  const { cores } = useSeda();
  const linhas = useMemo(() => {
    const k = mesChave(),
      hoje = hojeStr(),
      euU = eu ?? '',
      varios = dados.membros.length > 1;
    const div = varios ? (quemDeve(d0, k, hoje)[0] ?? null) : null;
    const nome = (u: string) => (u === eu ? 'Você' : (dados.membros.find(m => m.user_id === u)?.display_name ?? 'Alguém').split(' ')[0]);
    const antes = new Set<string>();
    for (const g of d0.gastos) if (g.day.slice(0, 7) + '-01' < k) antes.add(g.day.slice(0, 7));
    for (const p of d0.pagamentos) if (p.paid !== false && String(p.month).slice(0, 10) < k) antes.add(String(p.month).slice(0, 7));
    // o valor e a contagem do mesmo conjunto: o que saiu no mês na mesma vista (contas pagas, gastos, mercado e carro; Codex no #393)
    const T = totalDoMes(d0, k, euU, hoje, varios ? 'casa' : 'eu', true);
    return perdasDoGratis({
      saiu: T.saiu,
      itens: itensQueSairam(T.M).length,
      divida: div ? { quem: nome(div.de), valor: div.v } : null,
      mesesAntes: antes.size,
      idasComPreco: d0.idas.filter(i => i.priced_count > 0).length,
      mes: nomeMes(k),
      faltam: diasParaFecharOMes(hoje),
    });
  }, [d0, dados.membros, eu]);
  if (plano !== 'free') return null;
  return (
    <CartaoVidro>
      <Text style={[s.rotulo, { color: cores['texto-suave'] }]}>O QUE FICA DE FORA NO GRÁTIS</Text>
      <View style={s.lista}>
        {linhas.map(l => (
          <View key={l} style={s.linha}>
            <Lock color={cores['texto-suave']} size={tam(16)} strokeWidth={traco(tam(16))} style={s.icone} />
            <Text style={[s.texto, { color: cores.texto }]}>{l}</Text>
          </View>
        ))}
      </View>
    </CartaoVidro>
  );
}

const s = StyleSheet.create({
  rotulo: { fontSize: tam(12), letterSpacing: tam(1.4), fontFamily: FONTE.semi },
  lista: { gap: ESPACO_SEDA[3], marginTop: ESPACO_SEDA[3] },
  linha: { flexDirection: 'row', gap: ESPACO_SEDA[2], alignItems: 'flex-start' },
  icone: { marginTop: tam(2) },
  texto: { flex: 1, fontSize: tam(15), lineHeight: tam(21), fontFamily: FONTE.media },
});
