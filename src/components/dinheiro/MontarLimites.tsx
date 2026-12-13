/* Montar os limites (Gus 12/12/2026 13:15Z a 13:19Z: "ajudar o usuário a definir verbas para cada área", "ajusta de um lado, seja
   valor ou porcentagem, e automaticamente já ajusta o restante", "mostre sugestões que funcionam, como a 50/30/20, e explique o
   porquê", "quero montar uma estrutura de finanças pra eu seguir"). A renda, as divisões prontas com o porquê (a sugerida pelo peso
   das contas fixas), as 3 partes em % e em reais (mexeu numa, as outras se ajustam) e, dentro do Essencial e dos Desejos, as áreas
   (comer fora, lazer, transporte…) começando pela média do que a casa gasta (subiu uma, as outras da parte descem). "Usar estes
   limites" grava a divisão e os limites no Plano, com Desfazer; tudo pode ser mudado depois. Usado em /financas/limites e no
   check-up (só Plus). Regras em regras/mesFlexivel.ts. */
import { useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { nomeNoPlano, usePlanoAtivo } from '@/components/dinheiro/Plano';
import { BotaoSeda, Campo, CartaoVidro, DeslizarSeda, DivisorSeda, JanelaSeda, Pilula, PilulasEscolha, useAviso } from '@/components/ui';
import { useDados } from '@/dados/dados';
import { useDadosDinheiro } from '@/dados/dinheiro';
import { lerValor } from '@/dados/regras/compras';
import { totalDoMes } from '@/dados/regras/dinheiro';
import { DIVISOES_EXPLICADAS, divisaoSugerida, limitesParaAreas, rebalancear } from '@/dados/regras/mesFlexivel';
import { comDivisao, comLimite, configDoPlano, limitesDoPlano, parteDoTipo, PARTES, planoDoMes, type Parte } from '@/dados/regras/plano';
import { brl, hojeStr, mesChave, somarMeses } from '@/lib/datas';
import { useSeda } from '@/tema/TemaProvider';
import { ESPACO_SEDA } from '@/tema/seda';
import { FONTE } from '@/tema/tokens';
import { tam } from '@/tema/escala';

type Area = { c: string; v: number; g: Parte };
const real = (v: number) => brl(v).replace(/,00$/, '');
const piso10 = (v: number) => Math.max(0, Math.floor(v / 10) * 10);

export function MontarLimites({ aoUsar, aoPular }: { aoUsar?: () => void; aoPular?: () => void }) {
  const { cores } = useSeda();
  const aviso = useAviso();
  const { eu } = useDados();
  const d = useDadosDinheiro();
  const { plano, gravar } = usePlanoAtivo();
  const k = mesChave(),
    hoje = hojeStr();

  const X = useMemo(() => planoDoMes(d, plano, k, eu ?? '', hoje, 'tudo'), [d, plano, k, eu, hoje]);
  const renda = X.renda;
  const sugestoes = useMemo(() => {
    const meses = [1, 2, 3].map(n => totalDoMes(d, somarMeses(k, -n), eu ?? '', hoje, 'tudo', true).tipos);
    const atuais = limitesDoPlano(plano);
    const l = limitesParaAreas({ meses, renda, atuais });
    // os limites que a casa já tem e não vieram na sugestão também entram (para não sumir nada)
    for (const [c, v] of Object.entries(atuais)) if (Number(v) > 0 && !l.some(x => x.c === c) && parteDoTipo(plano, c) !== 's') l.push({ c, v: Number(v), de: 'media', atual: Number(v) });
    return l;
  }, [d, k, eu, hoje, plano, renda]);
  const areaSet = useMemo(() => new Set(sugestoes.map(x => x.c)), [sugestoes]);
  /* as contas fixas de cada parte: o que já vai nela este mês fora das áreas */
  const fixas = useMemo(() => X.gs.map(g => g.its.filter(x => !areaSet.has(x.c)).reduce((t, x) => t + x.v, 0)), [X, areaSet]);
  const sugerida = divisaoSugerida(fixas[0], renda);

  const [p, setP] = useState<number[]>(() => (plano?.p ? configDoPlano(plano).p : DIVISOES_EXPLICADAS[sugerida].p));
  const [areas, setAreas] = useState<Area[]>(() => sugestoes.map(x => ({ c: x.c, v: x.atual ?? x.v, g: parteDoTipo(plano, x.c) })));
  const [editar, setEditar] = useState<{ tipo: 'parte'; i: number } | { tipo: 'area'; c: string } | null>(null);
  const [escrito, setEscrito] = useState('');
  const [erro, setErro] = useState('');

  const alvo = (i: number) => Math.round((renda * p[i]) / 100);
  const disp = (i: number, pp = p) => Math.max(0, Math.round((renda * pp[i]) / 100) - fixas[i]);
  const iDaParte = (g: Parte) => PARTES.findIndex(x => x[0] === g);
  const preset = DIVISOES_EXPLICADAS.findIndex(x => x.p.every((v, j) => v === p[j]));

  /* mudar a divisão: as áreas de cada parte acompanham o que sobra para elas (na proporção) */
  const mudarP = (novo: number[]) => {
    setAreas(as =>
      as.map(a => {
        const i = iDaParte(a.g),
          antes = disp(i),
          depois = disp(i, novo);
        if (antes > 0 && depois !== antes) return { ...a, v: piso10((a.v * depois) / antes) };
        /* a parte estava zerada e voltou: as áreas voltam na proporção da sugestão (senão, por igual) */
        if (antes <= 0 && depois > 0 && as.filter(x => x.g === a.g).every(x => !x.v)) {
          const daParte = sugestoes.filter(x => parteDoTipo(plano, x.c) === a.g);
          const soma = daParte.reduce((t, x) => t + x.v, 0);
          const meu = daParte.find(x => x.c === a.c)?.v ?? 0;
          return { ...a, v: piso10(soma > 0 ? (depois * meu) / soma : depois / Math.max(1, daParte.length)) };
        }
        return a;
      }),
    );
    setP(novo);
  };
  const mudarArea = (c: string, v: number) =>
    setAreas(as => {
      const g = as.find(a => a.c === c)!.g;
      const daParte = as.filter(a => a.g === g);
      // soma zero: não há o que trocar, muda só esta
      if (!daParte.some(a => a.v > 0)) return as.map(a => (a.c === c ? { ...a, v: piso10(v) } : a));
      const novos = rebalancear(
        daParte.map(a => a.v),
        daParte.findIndex(a => a.c === c),
        v,
        10,
      );
      return as.map(a => (a.g === g ? { ...a, v: novos[daParte.findIndex(x => x.c === a.c)] } : a));
    });
  /* a área sozinha na parte não tem com quem trocar: muda só ela */
  const mudarAreaSo = (c: string, v: number) => setAreas(as => as.map(a => (a.c === c ? { ...a, v: piso10(v) } : a)));

  const abrir = (e: NonNullable<typeof editar>) => {
    setErro('');
    setEscrito(e.tipo === 'parte' ? String(alvo(e.i)) : String(areas.find(a => a.c === e.c)?.v ?? ''));
    setEditar(e);
  };
  const salvarEscrito = () => {
    const v = lerValor(escrito);
    if (!editar) return;
    if (v == null || v < 0) return setErro('Escreva um valor, como 500,00.');
    if (editar.tipo === 'parte') {
      if (!(renda > 0)) return setEditar(null);
      if (v > renda) return setErro(`Até ${real(renda)}, que é a renda.`);
      mudarP(rebalancear(p, editar.i, Math.round((v / renda) * 100)));
    } else {
      const a = areas.find(x => x.c === editar.c)!;
      if (areas.filter(x => x.g === a.g).length > 1) mudarArea(a.c, v);
      else mudarAreaSo(a.c, v);
    }
    setEditar(null);
  };

  const usar = () => {
    let novo = comDivisao(plano, p);
    for (const a of areas) novo = comLimite(novo, a.c, a.v);
    aviso('Limites prontos: Finanças mostra quanto ainda dá em cada área', { desfazer: gravar(novo) });
    aoUsar?.();
  };

  if (!(renda > 0))
    return (
      <CartaoVidro>
        <Text style={[s.texto, { color: cores.texto }]}>Diga quanto entra por mês em Sua renda. Aí o Homya divide a renda e sugere um limite para cada área.</Text>
        {aoPular ? (
          <View style={s.botoesSemRenda}>
            <BotaoSeda titulo="Agora não" contorno onPress={aoPular} />
          </View>
        ) : null}
      </CartaoVidro>
    );

  return (
    <View style={s.blocos}>
      <CartaoVidro>
        <View style={s.linhaTopo}>
          <Text style={[s.rotulo, { color: cores['texto-suave'] }]}>Renda do mês</Text>
          <Text style={[s.valorGrande, { color: cores.texto }]}>{real(renda)}</Text>
        </View>
        <View style={s.vao} />
        <PilulasEscolha
          rotulo="Como dividir"
          opcoes={[...DIVISOES_EXPLICADAS.map((x, i) => ({ v: String(i), titulo: i === sugerida ? `${x.nome} ✓` : x.nome })), ...(preset < 0 ? [{ v: 'meu', titulo: 'Do seu jeito' }] : [])]}
          valor={preset >= 0 ? String(preset) : 'meu'}
          aoEscolher={v => (v === 'meu' ? undefined : mudarP([...DIVISOES_EXPLICADAS[+v].p]))}
        />
        <Text style={[s.texto, { color: cores['texto-suave'] }]}>
          {preset >= 0 ? DIVISOES_EXPLICADAS[preset].porque : 'Do seu jeito: a divisão que você montou. Toque numa pronta para voltar a ela.'}
          {preset === sugerida ? ' É a que cabe melhor nas suas contas fixas.' : ''}
        </Text>
      </CartaoVidro>

      {PARTES.map(([g, nome], i) => {
        const as = areas.filter(a => a.g === g);
        const somaAreas = as.reduce((t, a) => t + a.v, 0);
        const passou = g !== 's' && somaAreas > disp(i) ? somaAreas - disp(i) : 0;
        return (
          <CartaoVidro key={g}>
            <View style={s.linhaTopo}>
              <Text style={[s.nomeParte, { color: cores.texto }]}>{nome}</Text>
              <Pressable accessibilityRole="button" accessibilityLabel={`${nome}: ${p[i]}%, ${real(alvo(i))}. Escrever o valor`} onPress={() => abrir({ tipo: 'parte', i })} hitSlop={8}>
                <Text style={[s.valorParte, { color: cores.texto }]}>
                  {`${p[i]}% · `}
                  <Text style={s.sublinhado}>{real(alvo(i))}</Text>
                </Text>
              </Pressable>
            </View>
            <DeslizarSeda valor={p[i]} min={0} max={100} passo={1} aoMudar={v => mudarP(rebalancear(p, i, v))} rotulo={`${nome} em porcentagem da renda`} texto={v => `${v}%`} />
            {g === 's' ? (
              <Text style={[s.detalhe, { color: cores['texto-suave'] }]}>Vai para a reserva, os objetivos ou o extra da dívida.</Text>
            ) : (
              <Text style={[s.detalhe, { color: cores['texto-suave'] }]}>
                {fixas[i] > 0 ? `Contas fixas ${real(fixas[i])} · sobram ${real(disp(i))} para as áreas` : `${real(disp(i))} para as áreas`}
              </Text>
            )}
            {as.map(a => (
              <View key={a.c}>
                <DivisorSeda />
                <View style={s.linhaTopo}>
                  <Text style={[s.nomeArea, { color: cores.texto }]} numberOfLines={1}>
                    {nomeNoPlano(a.c)}
                  </Text>
                  <Pressable accessibilityRole="button" accessibilityLabel={`${nomeNoPlano(a.c)}: ${real(a.v)} por mês. Escrever o valor`} onPress={() => abrir({ tipo: 'area', c: a.c })} hitSlop={8}>
                    <Text style={[s.valorArea, s.sublinhado, { color: cores.texto }]}>{real(a.v)}</Text>
                  </Pressable>
                </View>
                <DeslizarSeda
                  valor={a.v}
                  min={0}
                  max={Math.max(disp(i), somaAreas, a.v, 50)}
                  passo={10}
                  aoMudar={v => (as.length > 1 ? mudarArea(a.c, v) : mudarAreaSo(a.c, v))}
                  rotulo={`Limite de ${nomeNoPlano(a.c)}`}
                  texto={real}
                />
              </View>
            ))}
            {passou ? (
              <View style={s.pilula}>
                <Pilula tom="alerta">{`As áreas passam ${real(passou)} do que cabe em ${nome}`}</Pilula>
              </View>
            ) : null}
          </CartaoVidro>
        );
      })}

      <Text style={[s.nota, { color: cores['texto-suave'] }]}>
        {sugestoes.some(x => x.de === 'media') ? 'As áreas começam pela média do que a casa gastou nos últimos 3 meses.' : 'Sem gastos nos 3 meses anteriores: as áreas começam por um ponto de partida pela renda.'} Mexeu em uma, as outras se ajustam. Dá para mudar depois no Plano.
      </Text>
      <View style={s.botoes}>
        <BotaoSeda titulo="Usar estes limites" onPress={usar} />
        {aoPular ? <BotaoSeda titulo="Agora não" contorno onPress={aoPular} /> : null}
      </View>

      <JanelaSeda aberta={!!editar} titulo={editar?.tipo === 'parte' ? `Quanto para ${PARTES[editar.i][1].toLowerCase()}` : editar ? `Limite de ${nomeNoPlano(editar.c).toLowerCase()}` : ''} aoFechar={() => setEditar(null)}>
        <Campo rotulo="Por mês (R$)" value={escrito} onChangeText={v => (setEscrito(v), setErro(''))} mascara="decimal" placeholder="0,00" erro={erro} autoFocus />
        <BotaoSeda titulo="Pronto" onPress={salvarEscrito} />
      </JanelaSeda>
    </View>
  );
}

const s = StyleSheet.create({
  blocos: { gap: ESPACO_SEDA[5] },
  linhaTopo: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: ESPACO_SEDA[3], minHeight: 44 },
  rotulo: { fontSize: tam(15), fontFamily: FONTE.regular },
  valorGrande: { fontSize: tam(24), fontFamily: FONTE.media },
  vao: { height: ESPACO_SEDA[3] },
  texto: { fontSize: tam(15), lineHeight: tam(22), fontFamily: FONTE.regular },
  nomeParte: { fontSize: tam(18), fontFamily: FONTE.media },
  valorParte: { fontSize: tam(17), fontFamily: FONTE.media },
  sublinhado: { textDecorationLine: 'underline' },
  detalhe: { fontSize: tam(14), lineHeight: tam(20), fontFamily: FONTE.regular, marginTop: ESPACO_SEDA[2], marginBottom: ESPACO_SEDA[2] },
  nomeArea: { flex: 1, fontSize: tam(16), fontFamily: FONTE.regular },
  valorArea: { fontSize: tam(16), fontFamily: FONTE.media },
  pilula: { marginTop: ESPACO_SEDA[3], alignItems: 'flex-start' },
  nota: { fontSize: tam(14), lineHeight: tam(20), fontFamily: FONTE.regular, paddingHorizontal: ESPACO_SEDA[2] },
  botoes: { gap: ESPACO_SEDA[3] },
  botoesSemRenda: { marginTop: ESPACO_SEDA[5] },
});
