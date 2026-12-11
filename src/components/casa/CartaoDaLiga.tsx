/* A liga das casas em destaque na Casa (Gus 04/12/2026: "quero que a liga fique bastante presente em casa, para o usuário saber que
   existe essa dinâmica de competir com outras casas"; prints v42 aprovados às 21:28Z). Logo abaixo de "A casa na semana": o escudo e a
   liga do mês com o lugar da casa, a barra até a próxima liga (na cor da liga, com o brilho da Seda), quem passar e quando fecha, e as
   três casas em volta da sua. "Ver a liga" abre Casa › Liga. As contas são de cartaoDaLiga (regras/ligas.ts). Some com a liga desligada. */
import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { ChevronRight } from 'lucide-react-native';

import { AvatarCasa } from '@/components/casa/AvatarCasa';
import { Escudo, corDaLiga } from '@/components/casa/Escudo';
import { CartaoVidro } from '@/components/ui';
import { useJogo, useRanking } from '@/dados/pontos';
import { abaixoDaMinha, cartaoDaLiga, quemPassou, type Ranking } from '@/dados/regras/ligas';
import { gravar, ler } from '@/lib/guardado';
import { nomeMes } from '@/lib/datas';
import { useSeda, useTema } from '@/tema/TemaProvider';
import { ESPACO_SEDA } from '@/tema/seda';
import { FONTE } from '@/tema/tokens';
import { tam } from '@/tema/escala';

/* o aviso "a casa X passou vocês" (DEC-M-083): as casas que estavam abaixo da sua na última visita, guardadas no aparelho por mês */
function useAbaixoAntes(D: Ranking | null) {
  const chave = D ? `homya-liga-abaixo-${String(D.ws).slice(0, 10)}` : null;
  const [antes, setAntes] = useState<string[] | null>(null);
  useEffect(() => {
    if (!chave) return;
    let vivo = true;
    ler<string[]>(chave, []).then(v => vivo && setAntes(Array.isArray(v) ? v : []));
    return () => {
      vivo = false;
    };
  }, [chave]);
  useEffect(() => {
    if (chave && antes !== null && D) void gravar(chave, abaixoDaMinha(D));
  }, [chave, antes, D]);
  return antes ?? [];
}

export function CartaoDaLiga() {
  const { liga } = useJogo();
  const { D } = useRanking(liga);
  const { cores } = useSeda();
  const { cores: tons } = useTema();
  const router = useRouter();
  const antes = useAbaixoAntes(D);
  if (!liga) return null;
  const abrir = () => router.push('/casa/liga');
  const topo = (
    <View style={s.linhaTopo}>
      <Text style={[s.rotulo, { color: cores['texto-suave'] }]} numberOfLines={1}>
        {D ? `LIGA DAS CASAS · ${nomeMes(D.ws.slice(0, 10)).toUpperCase()}` : 'LIGA DAS CASAS'}
      </Text>
      <Pressable accessibilityRole="link" accessibilityLabel="Ver a liga das casas" onPress={abrir} hitSlop={12}>
        <Text style={[s.link, { color: cores['texto-suave'] }]}>Ver a liga ›</Text>
      </Pressable>
    </View>
  );
  if (!D)
    return (
      <CartaoVidro>
        {topo}
        <Text style={[s.detalhe, s.espaco, { color: cores['texto-suave'] }]}>A sua casa disputa com outras casas todo mês. A liga abre com internet.</Text>
      </CartaoVidro>
    );
  const c = cartaoDaLiga(D, new Date(), antes);
  const cor = tons[corDaLiga(c.liga)];
  return (
    <CartaoVidro>
      {topo}
      <Pressable style={s.cabeca} accessibilityRole="button" accessibilityLabel={`${c.nome}, ${c.lugar}. Ver a liga`} onPress={abrir}>
        <Escudo liga={c.liga} tamanho={tam(40)} />
        <View style={s.flex}>
          <Text style={[s.nome, { color: cores.texto }]} numberOfLines={1}>
            {c.nome}
          </Text>
          <Text style={[s.detalhe, { color: cores['texto-suave'] }]}>{c.lugar}</Text>
        </View>
      </Pressable>
      {c.subir ? (
        <>
          <View style={[s.linhaTopo, s.espaco]}>
            <Text style={[s.pequeno, { color: cores['texto-suave'] }]}>{`${c.pts} pts`}</Text>
            <Text style={[s.pequeno, { color: cores['texto-suave'] }]}>{c.subir.texto}</Text>
          </View>
          <View
            style={[s.trilho, { backgroundColor: cores.barra }]}
            accessibilityRole="progressbar"
            accessibilityLabel={`${c.pts} pontos, ${c.subir.texto}`}
            accessibilityValue={{ min: 0, max: 100, now: Math.round(c.subir.fracao * 100) }}
          >
            <View style={[s.cheio, { width: `${Math.max(4, c.subir.fracao * 100)}%`, backgroundColor: cor, shadowColor: cor }]} />
          </View>
        </>
      ) : null}
      {c.frase ? <Text style={[s.detalhe, s.espaco, { color: cores.texto }]}>{c.frase}</Text> : null}
      {c.vizinhas.length ? (
        <View style={s.lista}>
          {c.vizinhas.map(r => (
            <View key={r.id} style={[s.casa, { borderTopColor: cores.linha }]} accessible accessibilityLabel={`${r.pos}º, ${r.name}${r.me ? ', a sua casa' : ''}, ${r.pts} pontos`}>
              <Text style={[s.pos, { color: r.me ? cores.texto : cores['texto-suave'], fontFamily: r.me ? FONTE.semi : FONTE.regular }]}>{`${r.pos}º`}</Text>
              <AvatarCasa avatar={r.avatar} tamanho={tam(26)} />
              <Text style={[s.casaNome, { color: cores.texto, fontFamily: r.me ? FONTE.semi : FONTE.regular }]} numberOfLines={1}>
                {r.name}
                {r.me ? <Text style={{ color: cores['texto-suave'], fontFamily: FONTE.regular }}> · a sua</Text> : null}
              </Text>
              <Text style={[s.pequeno, { color: cores['texto-suave'] }]}>{`${r.pts} pts`}</Text>
            </View>
          ))}
        </View>
      ) : null}
    </CartaoVidro>
  );
}

const s = StyleSheet.create({
  linhaTopo: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: ESPACO_SEDA[3] },
  rotulo: { flexShrink: 1, fontSize: tam(12), letterSpacing: tam(1.8), fontFamily: FONTE.regular },
  link: { fontSize: tam(14), fontFamily: FONTE.regular },
  cabeca: { flexDirection: 'row', alignItems: 'center', gap: ESPACO_SEDA[3], marginTop: ESPACO_SEDA[3], minHeight: ESPACO_SEDA.toque },
  flex: { flex: 1 },
  nome: { fontSize: tam(26), lineHeight: tam(32), letterSpacing: -tam(0.5), fontFamily: FONTE.leve },
  detalhe: { fontSize: tam(15), lineHeight: tam(21), fontFamily: FONTE.regular },
  espaco: { marginTop: ESPACO_SEDA[3] },
  pequeno: { fontSize: tam(13), fontFamily: FONTE.regular, fontVariant: ['tabular-nums'] },
  trilho: { height: tam(6), borderRadius: tam(3), marginTop: ESPACO_SEDA[2], overflow: 'hidden' },
  /* o brilho da Seda na barra: a sombra na cor da liga (no Android, sem sombra colorida, fica só a barra) */
  cheio: { height: '100%', borderRadius: tam(3), shadowOpacity: 0.8, shadowRadius: tam(6), shadowOffset: { width: 0, height: 0 } },
  lista: { marginTop: ESPACO_SEDA[2] },
  casa: { flexDirection: 'row', alignItems: 'center', gap: ESPACO_SEDA[3], minHeight: ESPACO_SEDA.toque, borderTopWidth: StyleSheet.hairlineWidth },
  pos: { width: tam(24), fontSize: tam(14), fontVariant: ['tabular-nums'] },
  casaNome: { flex: 1, fontSize: tam(15) },
  linhaLiga: { flexDirection: 'row', alignItems: 'center', gap: ESPACO_SEDA[3], minHeight: ESPACO_SEDA.toque },
  linhaLigaNome: { fontSize: tam(16), fontFamily: FONTE.media },
  linhaLigaDetalhe: { fontSize: tam(14), fontFamily: FONTE.regular, marginTop: tam(2) },
});

/* a liga numa linha dentro do cartão do alto da Casa (redesenho aprovado pelo Gus em 10/12/2026, print 2-casa-v3): o escudo, a liga
   do mês, o lugar e o que falta para subir; o toque abre Casa › Liga. Some com a liga desligada */
export function LinhaDaLiga() {
  const { liga } = useJogo();
  const { D } = useRanking(liga);
  const { cores } = useSeda();
  const router = useRouter();
  const antes = useAbaixoAntes(D);
  if (!liga) return null;
  const c = D ? cartaoDaLiga(D, new Date(), antes) : null;
  const passou = quemPassou(D, antes)[0];
  const titulo = c ? `${c.nome}${D ? ` de ${nomeMes(D.ws.slice(0, 10))}` : ''}` : 'Liga das casas';
  const detalhe = c
    ? passou
      ? `${c.lugar} · ${passou.name} passou vocês`
      : [c.lugar, c.subir?.texto].filter(Boolean).join(' · ')
    : 'A sua casa disputa com outras casas todo mês';
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${titulo}: ${detalhe}. Ver a liga`}
      onPress={() => router.push('/casa/liga')}
      style={({ pressed }) => [s.linhaLiga, pressed && { opacity: 0.7 }]}>
      {c ? <Escudo liga={c.liga} tamanho={tam(28)} /> : null}
      <View style={s.flex}>
        <Text style={[s.linhaLigaNome, { color: cores.texto }]} numberOfLines={1}>
          {titulo}
        </Text>
        <Text style={[s.linhaLigaDetalhe, { color: cores['texto-suave'] }]} numberOfLines={2}>
          {detalhe}
        </Text>
      </View>
      <ChevronRight color={cores['texto-suave']} size={tam(18)} strokeWidth={2} />
    </Pressable>
  );
}
