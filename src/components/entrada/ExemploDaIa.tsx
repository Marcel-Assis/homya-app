/* A tela inicial na Homya Seda (lote 8, Gus 04/12/2026, prints v38-entrada): exemplos do que a IA faz, sem nome de ninguém
   (Gus: "a pessoa pode ter outro nome"). Um pedido em balão à direita e o cartão de vidro com o que fica pronto; os exemplos trocam
   sozinhos (contas, tarefas, compras e uma dúvida, Gus 04/12: "mais exemplos, não só o do dinheiro"), com os pontos embaixo.
   Quem pediu menos movimento vê só o primeiro.
   O cartão é sólido, sem o desfoque: no iPhone, o vidro dentro da abertura que desliza borrava o próprio texto do exemplo
   (Gus 06/12/2026, print: "Está borrado"). */
import { useEffect, useState } from 'react';
import { AccessibilityInfo, StyleSheet, Text, View } from 'react-native';

import { CartaoVidro, Pilula } from '@/components/ui';
import { RAIO_SEDA } from '@/tema/seda';
import { FONTE } from '@/tema/tokens';
import { tam } from '@/tema/escala';
import { useSeda } from '@/tema/TemaProvider';

type Exemplo = { pedido: string; rotulo: string; valor: string; pilula: string; tom: 'ok' | 'alerta'; detalhe: string; leitura: string };

export const EXEMPLOS_DA_ENTRADA: Exemplo[] = [
  {
    pedido: 'Coloque as contas fixas da casa',
    rotulo: 'PRONTO PARA APLICAR',
    valor: '5 contas',
    pilula: 'todo mês',
    tom: 'ok',
    detalhe: 'Aluguel, condomínio, luz, água e internet, cada uma com o dia e quem paga.',
    leitura: 'você pede as contas fixas da casa e o Homya monta 5 contas, cada uma com o dia e quem paga.',
  },
  {
    pedido: 'Monte uma faxina de sábado',
    rotulo: 'PRONTO PARA APLICAR',
    valor: '4 tarefas',
    pilula: 'revezando',
    tom: 'ok',
    detalhe: 'Banheiro, cozinha, sala e lixo, trocando quem faz a cada semana.',
    leitura: 'você pede uma faxina de sábado e o Homya monta 4 tarefas, revezando quem faz a cada semana.',
  },
  {
    pedido: 'Faça a lista do mercado da semana',
    rotulo: 'PRONTO PARA APLICAR',
    valor: '12 itens',
    pilula: 'na lista',
    tom: 'ok',
    detalhe: 'O que costuma acabar em casa, separado por corredor do mercado.',
    leitura: 'você pede a lista do mercado e o Homya monta 12 itens com o que costuma acabar em casa.',
  },
  {
    pedido: 'Quanto gastamos no mercado este mês?',
    rotulo: 'RESPOSTA',
    valor: 'R$ 860',
    pilula: '+12%',
    tom: 'alerta',
    detalhe: 'Mais que no mês passado. Uma lista fixa ajuda a gastar menos.',
    leitura: 'você pergunta quanto gastou no mercado e o Homya responde 860 reais, 12% a mais que no mês passado.',
  },
];

/* um pouco mais lento que as sugestões do campo (1,5 s): aqui se lê o cartão inteiro (Gus 04/12: 3,5 s era demais) */
const TROCA_MS = 2500;

export function ExemploDaIa() {
  const { cores } = useSeda();
  const [i, setI] = useState(0);
  const [menos, setMenos] = useState(false);
  useEffect(() => {
    AccessibilityInfo.isReduceMotionEnabled()
      .then(setMenos)
      .catch(() => {});
    const sub = AccessibilityInfo.addEventListener('reduceMotionChanged', setMenos);
    return () => sub.remove();
  }, []);
  useEffect(() => {
    if (menos) return;
    const t = setInterval(() => setI(x => (x + 1) % EXEMPLOS_DA_ENTRADA.length), TROCA_MS);
    return () => clearInterval(t);
  }, [menos]);
  const e = EXEMPLOS_DA_ENTRADA[i];
  return (
    <View accessible accessibilityLabel={`Exemplo: ${e.leitura}`}>
      <View style={[s.balao, { backgroundColor: cores['superficie-2'] }]}>
        <Text style={[s.balaoTexto, { color: cores.texto }]}>{e.pedido}</Text>
      </View>
      <CartaoVidro solido estilo={s.cartao}>
        <Text style={[s.rotulo, { color: cores['texto-suave'] }]}>{e.rotulo}</Text>
        <View style={s.linha}>
          <Text style={[s.valor, { color: cores.texto }]}>{e.valor}</Text>
          <Pilula tom={e.tom}>{e.pilula}</Pilula>
        </View>
        <Text style={[s.detalhe, { color: cores['texto-suave'] }]}>{e.detalhe}</Text>
      </CartaoVidro>
      <View style={s.pontos}>
        {EXEMPLOS_DA_ENTRADA.map((x, k) => (
          <View key={x.pedido} style={[s.ponto, { backgroundColor: k === i ? cores['texto-suave'] : cores.barra }]} />
        ))}
      </View>
    </View>
  );
}

const s = StyleSheet.create({
  balao: { alignSelf: 'flex-end', maxWidth: '85%', borderRadius: RAIO_SEDA.cartao, borderBottomRightRadius: tam(6), paddingHorizontal: tam(14), paddingVertical: tam(10), marginBottom: tam(10) },
  balaoTexto: { fontFamily: FONTE.regular, fontSize: tam(16), lineHeight: tam(22) },
  /* altura fixa para a tela não pular quando o exemplo troca */
  cartao: { padding: tam(16), minHeight: tam(124) },
  rotulo: { fontFamily: FONTE.media, fontSize: tam(11), letterSpacing: 1.4, marginBottom: tam(6) },
  linha: { flexDirection: 'row', alignItems: 'center', gap: tam(8) },
  valor: { fontFamily: FONTE.leve, fontSize: tam(30), lineHeight: tam(36) },
  detalhe: { fontFamily: FONTE.regular, fontSize: tam(14), lineHeight: tam(20), marginTop: tam(4) },
  pontos: { flexDirection: 'row', justifyContent: 'center', gap: tam(6), marginTop: tam(12) },
  ponto: { width: tam(6), height: tam(6), borderRadius: 999 },
});
