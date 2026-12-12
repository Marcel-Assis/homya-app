/* O momento "quitei" (Finanças completa, lote 2, tela v3-3 aprovada pelo Gus em 12/12/2026). Abre uma vez quando uma dívida sua chega
   a zero (pela página Dívidas): o mês, "<nome> quitado!", quanto a pessoa tirou da dívida e em quantos meses, e para onde vai agora o
   dinheiro dela (a próxima dívida da ordem e quando fica livre de tudo). Sem dívida depois, o próximo passo é a reserva. */
import { useEffect, useMemo, useRef } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Check } from 'lucide-react-native';

import { useGuardar } from '@/components/dinheiro/Guardar';
import { BarraSeda, BotaoSeda, CartaoVidro } from '@/components/ui';
import { Tela } from '@/components/ui/Tela';
import { useCoach, useDividas } from '@/dados/financas';
import { minimaDe, nomeDoMesLivre, simular } from '@/dados/regras/dividas';
import { brl, mesChave, nomeMes } from '@/lib/datas';
import { useSeda } from '@/tema/TemaProvider';
import { ESPACO_SEDA } from '@/tema/seda';
import { FONTE } from '@/tema/tokens';
import { tam } from '@/tema/escala';

const mesesEntre = (de: string, ate: string) => Math.max(1, (+ate.slice(0, 4) - +de.slice(0, 4)) * 12 + (+ate.slice(5, 7) - +de.slice(5, 7)));

export default function PaginaQuitei() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const { cores } = useSeda();
  const { lista, prog } = useGuardar('tudo');
  const { dividas } = useDividas();
  const { coach, mudarCoach } = useCoach();
  const g = lista.find(x => x.id === id);
  const k = mesChave();

  /* comemorada: sai da lista das que a página Dívidas acompanha (não abre de novo) */
  const feito = useRef(false);
  useEffect(() => {
    if (feito.current || !id) return;
    const abertas = Array.isArray(coach.abertas) ? (coach.abertas as string[]) : [];
    if (abertas.includes(id)) {
      feito.current = true;
      mudarCoach({ abertas: abertas.filter(x => x !== id) });
    }
  }, [id, coach.abertas, mudarCoach]);

  const resto = useMemo(() => dividas.filter(d => d.id !== id), [dividas, id]);
  const porMes = Math.max(Number(coach.porMes) || 0, Math.ceil(resto.reduce((t, d) => t + minimaDe(d), 0)));
  const rota = useMemo(() => (resto.length ? simular(resto, porMes, coach.ordem === 'menor' ? 'menor' : 'juros') : null), [resto, porMes, coach.ordem]);
  const proxima = rota ? resto.find(d => d.id === rota.ordem[0]) : null;
  const todas = lista.filter(x => x.kind === 'debt').map(prog);
  const pagoTudo = todas.reduce((t, P) => t + P.tem, 0),
    alvoTudo = todas.reduce((t, P) => t + P.alvo, 0);

  if (!g)
    return (
      <Tela titulo="Dívida quitada" voltar={['Dívidas', '/financas/dividas']} aba="financas">
        <BotaoSeda titulo="Voltar às dívidas" onPress={() => router.navigate('/financas/dividas')} />
      </Tela>
    );
  const P = prog(g);
  const meses = g.created_at ? mesesEntre(g.created_at.slice(0, 10), k) : null;
  return (
    <Tela titulo="" voltar={['Dívidas', '/financas/dividas']} aba="financas">
      <View style={s.blocos}>
        <View style={s.topo}>
          <View style={[s.check, { backgroundColor: cores.ok }]}>
            <Check size={tam(48)} strokeWidth={3} color={cores.fundo} />
          </View>
          <Text style={[s.mes, { color: cores['texto-suave'] }]}>{`${nomeMes(k)[0].toUpperCase()}${nomeMes(k).slice(1)} de ${k.slice(0, 4)}`}</Text>
          <Text style={[s.titulo, { color: cores.texto }]} accessibilityRole="header">{`${g.title} quitado!`}</Text>
          <Text style={[s.texto, { color: cores.texto }]}>
            {meses ? `Em ${meses === 1 ? '1 mês' : `${meses} meses`}, você tirou ` : 'Você tirou '}
            <Text style={{ color: cores.ok, fontFamily: FONTE.media }}>{brl(P.alvo)}</Text>
            {' dessa dívida.'}
          </Text>
        </View>
        {proxima && rota ? (
          <CartaoVidro>
            <Text style={[s.rotulo, { color: cores['texto-suave'] }]}>{`Agora o dinheiro ${g.title.toLowerCase().startsWith('cart') ? 'do cartão' : 'dela'} vai para`}</Text>
            <View style={s.linha}>
              <Text style={[s.nome, { color: cores.texto }]} numberOfLines={1}>
                {proxima.nome}
              </Text>
              <Text style={[s.nome, { color: cores.texto }]}>{`${brl(porMes)}/mês`}</Text>
            </View>
            {rota.meses != null ? (
              <Text style={[s.rotulo, { color: cores['texto-suave'] }]}>{`Livre de tudo em ${nomeDoMesLivre(k, rota.meses)} · ${rota.meses === 1 ? 'falta 1 mês' : `faltam ${rota.meses} meses`}`}</Text>
            ) : null}
            {alvoTudo > 0 ? (
              <View style={s.barra}>
                <BarraSeda parte={Math.min(1, pagoTudo / alvoTudo)} rotulo={`${Math.round((pagoTudo / alvoTudo) * 100)}% das dívidas pagas`} />
              </View>
            ) : null}
          </CartaoVidro>
        ) : (
          <CartaoVidro>
            <Text style={[s.nome, { color: cores.texto }]}>Livre das dívidas</Text>
            <Text style={[s.rotulo, { color: cores['texto-suave'] }]}>O próximo passo é a reserva para imprevistos: 3 meses das contas guardados.</Text>
          </CartaoVidro>
        )}
        <View style={s.botoes}>
          <BotaoSeda titulo="Continuar" onPress={() => router.navigate(proxima ? '/financas/dividas' : '/financas/objetivos')} />
        </View>
      </View>
    </Tela>
  );
}

const s = StyleSheet.create({
  blocos: { gap: ESPACO_SEDA[7] },
  topo: { alignItems: 'center', gap: ESPACO_SEDA[3], marginTop: ESPACO_SEDA[6] },
  check: { width: tam(110), height: tam(110), borderRadius: tam(55), alignItems: 'center', justifyContent: 'center', marginBottom: ESPACO_SEDA[3] },
  mes: { fontSize: tam(15), fontFamily: FONTE.regular },
  titulo: { fontSize: tam(36), lineHeight: tam(42), fontFamily: FONTE.media, textAlign: 'center' },
  texto: { fontSize: tam(17), lineHeight: tam(24), fontFamily: FONTE.regular, textAlign: 'center' },
  rotulo: { fontSize: tam(15), lineHeight: tam(21), fontFamily: FONTE.regular },
  linha: { flexDirection: 'row', justifyContent: 'space-between', gap: ESPACO_SEDA[3], marginVertical: ESPACO_SEDA[2] },
  nome: { fontSize: tam(18), fontFamily: FONTE.media },
  barra: { marginTop: ESPACO_SEDA[3] },
  botoes: { gap: ESPACO_SEDA[2] },
});
