/* Análises (Finanças › Análises), na Homya Seda e mais completas (Gus 06/12/2026: "muito simples pra podermos esconder; mais
   detalhada e exata pro usuário entender sua vida financeira, com uma IA pra avaliar e sugerir melhorias"). Só com o que já
   saiu, sem previsão (Gus 22/11: a previsão mora na Sobra de Finanças). Mês, de cima para baixo:
   1. o mês em números: o que saiu, contra o mesmo dia do mês passado, o que entrou, o que foi guardado, o que sobrou e por dia;
   2. a avaliação da IA (1 pedido; fica guardada no aparelho);
   3. para onde foi: a barra por tipo e cada tipo abre os itens dele (os itens somam o tipo, os tipos somam o total);
   4. de todo mês e do dia a dia; 5. as maiores saídas; 6. as contas que vieram diferentes da média; 7. os limites;
   8. o mercado; 9. os últimos 6 meses; 10. por bolso e por pessoa.
   Ano: o que saiu, a média, o que sobrou, o mês a mês e para onde foi no ano. Regras em src/dados/regras/analises.ts e analisesMais.ts. */
import { useEffect, useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import { ChartPie, ChevronDown, ChevronLeft, ChevronRight, ChevronUp, Sparkles } from 'lucide-react-native';

import { AbasSeda, BarraSeda, BotaoSeda, CartaoVidro, DivisorSeda, LinhaSeda, SecaoSeda, Troca, Vazio } from '@/components/ui';
import { Tela } from '@/components/ui/Tela';
import { PainelCotacoes } from '@/components/dinheiro/Cotacoes';
import { PreviaPlus } from '@/components/eu/Plus';
import { PreviaDivisao } from '@/components/eu/Previas';
import { nomeDoTipo } from '@/components/dinheiro/tipos';
import { nomeNoPlano } from '@/components/dinheiro/Plano';
import { useDadosDinheiro } from '@/dados/dinheiro';
import { useDados } from '@/dados/dados';
import { useBolsos } from '@/dados/bolsos';
import { usePerfil } from '@/dados/perfil';
import { avaliacaoGuardada, avaliarMes, type Avaliacao } from '@/dados/avaliarFinancas';
import { analiseDoMes, anoDinheiro, porPessoa, type Fatia } from '@/dados/regras/analises';
import { contasQueMudaram, fixasEDiaADia, itensDaFatia, itensQueSairam, mercadoDoMes, resumoParaIA, ritmo } from '@/dados/regras/analisesMais';
import { porBolso, totalDoMes, type Vista } from '@/dados/regras/dinheiro';
import { planoDoMes } from '@/dados/regras/plano';
import { corDoTipo } from '@/dados/regras/dinheiroSeda';
import { useFiltroDeBolso } from '@/components/dinheiro/Bolso';
import { brl, curto, deYmd, hojeStr, mesChave, nomeMes, somarMeses } from '@/lib/datas';
import { useSeda } from '@/tema/TemaProvider';
import { ESPACO_SEDA, RAIO_SEDA, type CorSeda } from '@/tema/seda';
import { FONTE } from '@/tema/tokens';
import { tam } from '@/tema/escala';

const pct = (v: number) => `${v.toFixed(1).replace('.', ',')}%`;
const Maiuscula = (s: string) => s[0].toUpperCase() + s.slice(1);
const curtoMes = (k: string) => Maiuscula(nomeMes(k).slice(0, 3));
const curtinho = (v: number) => (!v ? '—' : v >= 1000 ? `${(v / 1000).toFixed(1).replace('.', ',')} mil` : String(Math.round(v)));
const curtinho = (v: number) => (!v ? '—' : v >= 1000 ? `${(v / 1000).toFixed(1).replace('.', ',')} mil` : String(Math.round(v)));
const sinal = (d: number) => `${d > 0 ? '+' : '−'}${brl(Math.abs(d))}`;
const corDaFatia = (t: string): CorSeda => (t === 'Outros' ? 'cat-outros' : t === 'Sua parte da casa' ? 'cat-casa' : corDoTipo(t));
const PESSOAS: CorSeda[] = ['morador-1-texto', 'morador-2-texto', 'cat-compras', 'cat-servicos'];

export default function Analises() {
  const { dados, eu } = useDados();
  const d0 = useDadosDinheiro();
  const { cores } = useSeda();
  const { plano, ligados } = usePerfil();
  const q = useLocalSearchParams<{ k?: string; vista?: Vista; periodo?: string; bolso?: string }>();
  const hoje = hojeStr(),
    agora = mesChave(),
    euU = eu ?? '';
  const [periodo, setPeriodo] = useState<'mes' | 'ano'>(q.periodo === 'ano' ? 'ano' : 'mes');
  const [k, setK] = useState(q.k && /^\d{4}-\d{2}-01$/.test(q.k) ? q.k : agora);
  const [Y, setY] = useState(+agora.slice(0, 4));
  const [aberta, setAberta] = useState<string | null>(null);
  const varios = dados.membros.length > 1;
  // o mesmo filtro de Finanças: Pessoal · Casa · os bolsos criados · Tudo (abre no que estava aberto lá)
  const { d, vista, bolso, filtros, filtro, mudar: mudarFiltro } = useFiltroDeBolso(d0, euU, varios, periodo === 'mes' ? k : null, hoje, q.vista ?? (varios ? 'eu' : 'tudo'), q.bolso ?? null);
  const PB = useMemo(() => (periodo === 'mes' && vista === 'tudo' && bolso == null && filtros.length > 2 ? porBolso(d0, k, euU, hoje, true) : []), [periodo, vista, bolso, filtros.length, d0, k, euU, hoje]);
  const nome = (u: string) => (u === eu ? 'Você' : (dados.membros.find(m => m.user_id === u)?.display_name ?? 'Alguém'));
  const { cfg: cfgBolso } = useBolsos();
  const planoAt = bolso ? (cfgBolso(bolso)?.plan ?? null) : dados.planoDinheiro;

  const A = useMemo(() => (periodo === 'mes' ? analiseDoMes(d, k, euU, hoje, vista) : null), [periodo, d, k, euU, hoje, vista]);
  const P = useMemo(() => (A && varios && vista !== 'eu' ? porPessoa(d, k, euU, hoje, vista) : []), [A, varios, vista, d, k, euU, hoje]);
  const ANO = useMemo(() => (periodo === 'ano' ? anoDinheiro(d, Y, euU, hoje, vista, true) : null), [periodo, d, Y, euU, hoje, vista]);
  const primeiroAno = useMemo(
    () => dados.contas.reduce((m, c) => Math.min(m, +String(c.start_month || c.month || c.created_at || agora).slice(0, 4)), +agora.slice(0, 4)),
    [dados.contas, agora],
  );
  // o detalhe do mês (analisesMais): os itens, de todo mês × dia a dia, o ritmo, as contas que mudaram, o mercado e os limites
  const X = useMemo(() => {
    if (!A) return null;
    const itens = itensQueSairam(A.T.M);
    const antes = totalDoMes(d, somarMeses(k, -1), euU, hoje, vista, true).M;
    const lims = k === agora ? planoDoMes(d, planoAt, k, euU, hoje, 'tudo').lims : [];
    return { itens, fd: fixasEDiaADia(itens), r: ritmo(A.total, k, hoje), mudaram: contasQueMudaram(d, k, vista), mk: mercadoDoMes(A.T.M, antes), lims };
  }, [A, d, k, euU, hoje, vista, agora, planoAt]);
  const atual = k === agora;
  const sobrou = A ? A.T.M.renda - A.total - A.T.M.guardado : 0;

  /* a avaliação da IA: a guardada deste mês e desta vista aparece na hora; pedir de novo gasta 1 pedido */
  const [aval, setAval] = useState<Avaliacao | null>(null);
  const [avaliando, setAvaliando] = useState(false);
  const [erroIA, setErroIA] = useState('');
  useEffect(() => {
    let vivo = true;
    setAval(null);
    setErroIA('');
    avaliacaoGuardada(euU, k, filtro).then(a => vivo && setAval(a));
    return () => {
      vivo = false;
    };
  }, [euU, k, filtro]);
  const avaliar = async () => {
    if (!A || !X) return;
    setAvaliando(true);
    setErroIA('');
    const resumo = resumoParaIA({
      mes: `${nomeMes(k)} de ${k.slice(0, 4)}`, atual, dia: deYmd(hoje).getDate(), renda: A.T.M.renda, saiu: A.total, guardado: A.T.M.guardado,
      antes: A.ate ? A.ate.antes : A.antes, fatias: A.partes, fixas: X.fd.fixas, dia_a_dia: X.fd.dia, maiores: X.itens, mudaram: X.mudaram, mercado: X.mk,
      limites: X.lims, seis: A.seis,
    });
    const r = await avaliarMes(euU, k, filtro, resumo);
    setAvaliando(false);
    if (r.ok) setAval(r.a);
    else setErroIA(r.erro);
  };
  const temIA = !ligados || plano !== 'free';

  const nav = (rotulo: string, antes: () => void, depois: () => void, podeAntes: boolean, podeDepois: boolean) => (
    <View style={s.nav}>
      <Pressable accessibilityRole="button" accessibilityLabel="Anterior" disabled={!podeAntes} onPress={antes} style={s.seta}>
        <ChevronLeft color={podeAntes ? cores.texto : cores['texto-suave']} size={tam(22)} strokeWidth={2} />
      </Pressable>
      <Text style={[s.navTexto, { color: cores.texto }]}>{rotulo}</Text>
      <Pressable accessibilityRole="button" accessibilityLabel="Próximo" disabled={!podeDepois} onPress={depois} style={s.seta}>
        <ChevronRight color={podeDepois ? cores.texto : cores['texto-suave']} size={tam(22)} strokeWidth={2} />
      </Pressable>
    </View>
  );

  /* uma linha por tipo, com a cor dele; o toque abre os itens que somam o tipo */
  const fatiasComItens = (l: Fatia[], mesAntes?: string) =>
    l.map(f => {
      const ab = aberta === f.tipo, its = X ? itensDaFatia(X.itens, f.tipo, l) : [];
      const dif = f.antes != null && mesAntes ? f.v - f.antes : 0;
      return (
        <View key={f.tipo}>
          <Pressable
            accessibilityRole="button"
            accessibilityState={{ expanded: ab }}
            accessibilityLabel={`${nomeDoTipo(f.tipo)}: ${brl(f.v)}, ${pct(f.pct)}. ${ab ? 'Fechar' : 'Ver o que entrou aqui'}`}
            onPress={() => setAberta(ab ? null : f.tipo)}
            disabled={!its.length}
            style={({ pressed }) => [s.fatia, pressed && { opacity: 0.6 }]}>
            <View style={[s.ponto, { backgroundColor: cores[corDaFatia(f.tipo)] }]} />
            <View style={s.flex}>
              <Text style={[s.fatiaNome, { color: cores.texto }]}>{nomeDoTipo(f.tipo)}</Text>
              <Text style={[s.pequeno, { color: cores['texto-suave'] }]}>
                {[pct(f.pct), Math.abs(dif) >= 1 ? `${sinal(dif)} vs ${mesAntes}` : ''].filter(Boolean).join(' · ')}
              </Text>
            </View>
            <Text style={[s.fatiaValor, { color: cores.texto }]}>{brl(f.v)}</Text>
            {its.length ? ab ? <ChevronUp color={cores['texto-suave']} size={tam(18)} strokeWidth={2} /> : <ChevronDown color={cores['texto-suave']} size={tam(18)} strokeWidth={2} /> : null}
          </Pressable>
          {ab ? (
            <View style={[s.itens, { borderLeftColor: cores[corDaFatia(f.tipo)] }]}>
              {its.map((x, i) => (
                <View key={`${x.t}-${x.d}-${i}`} style={s.item} accessibilityLabel={`${x.t}, ${x.d ? curto(x.d) : x.sub}, ${brl(x.v)}`}>
                  <View style={s.flex}>
                    <Text style={[s.itemNome, { color: cores.texto }]} numberOfLines={1}>
                      {x.t}
                    </Text>
                    <Text style={[s.pequeno, { color: cores['texto-suave'] }]}>{[x.d ? curto(x.d) : '', x.sub, f.tipo === 'Outros' ? nomeDoTipo(x.tipo) : ''].filter(Boolean).join(' · ')}</Text>
                  </View>
                  <Text style={[s.itemValor, { color: cores.texto }]}>{brl(x.v)}</Text>
                </View>
              ))}
            </View>
          ) : null}
        </View>
      );
    });

  /* as colunas do mês a mês (o mais alto cheio), com o valor curto embaixo */
  const colunas = (l: { k: string; v: number }[], destaque: string, media?: number) => {
    const max = Math.max(1, ...l.map(x => x.v));
    return (
      <View style={s.colunas} accessibilityLabel={l.map(x => `${nomeMes(x.k)}: ${brl(x.v)}`).join(', ')}>
        {l.map(x => (
          <View key={x.k} style={s.coluna}>
            <Text style={[s.colunaValor, { color: cores['texto-suave'] }]} numberOfLines={1}>
              {curtinho(x.v)}
            </Text>
            <View style={[s.colunaTrilho, { backgroundColor: cores.barra }]}>
              <View style={{ height: `${Math.max(2, (x.v / max) * 100)}%`, backgroundColor: x.k === destaque ? cores.marca : cores['texto-suave'], borderRadius: RAIO_SEDA.pilula, opacity: x.k === destaque ? 1 : 0.55 }} />
            </View>
            <Text style={[s.pequeno, { color: x.k === destaque ? cores.texto : cores['texto-suave'] }]}>{curtoMes(x.k)}</Text>
          </View>
        ))}
        {media ? <Text style={[s.media, { color: cores['texto-suave'] }]}>{`média ${brl(media)}`}</Text> : null}
      </View>
    );
  };

  const numeroPequeno = (rotulo: string, valor: string, tom?: CorSeda) => (
    <View style={s.mini}>
      <Text style={[s.pequeno, { color: cores['texto-suave'] }]}>{rotulo}</Text>
      <Text style={[s.miniValor, { color: cores[tom ?? 'texto'] }]} numberOfLines={1}>
        {valor}
      </Text>
    </View>
  );

  return (
    <Tela titulo="Análises" voltar={['Finanças', '/financas']} aba="financas">
      <PreviaPlus titulo="Análises no Homya Plus" motivo="As análises e os gráficos são do Homya Plus." altura={680}>
        <View style={s.topo}>
          {filtros.length > 2 ? (
            <AbasSeda
              rotulo="O que mostrar"
              opcoes={filtros}
              valor={filtro}
              aoMudar={mudarFiltro}
              acao={{ titulo: periodo === 'mes' ? 'Ver o ano' : 'Ver o mês', aoTocar: () => setPeriodo(periodo === 'mes' ? 'ano' : 'mes') }}
            />
          ) : (
            <AbasSeda
              rotulo="Período"
              opcoes={[
                ['mes', 'Mês'],
                ['ano', 'Ano'],
              ]}
              valor={periodo}
              aoMudar={setPeriodo}
            />
          )}
          {periodo === 'mes'
            ? nav(`${Maiuscula(nomeMes(k))} ${k.slice(0, 4)}`, () => setK(somarMeses(k, -1)), () => setK(somarMeses(k, 1)), true, k < agora)
            : nav(String(Y), () => setY(Y - 1), () => setY(Y + 1), Y > primeiroAno, Y < +agora.slice(0, 4))}
        </View>

        <Troca chave={`${periodo}-${k}-${Y}-${filtro}`}>
          {A && X ? (
            A.total > 0 ? (
              <View style={s.blocos}>
                {/* 1. o mês em números */}
                <CartaoVidro>
                  <Text style={[s.rotulo, { color: cores['texto-suave'] }]}>{atual ? 'SAIU ATÉ HOJE' : `SAIU EM ${nomeMes(k).toUpperCase()}`}</Text>
                  <Text style={[s.numero, { color: cores.texto }]} accessibilityLiveRegion="polite">
                    {brl(A.total)}
                  </Text>
                  {A.ate && A.ate.antes > 0 && !A.T.M.parteCasa ? (
                    <Text style={[s.detalhe, { color: A.total > A.ate.antes ? cores.alerta : cores.ok }]}>
                      {Math.abs(A.total - A.ate.antes) < 1 ? `Igual a ${curto(A.ate.dia)}` : `${brl(Math.abs(A.total - A.ate.antes))} ${A.total > A.ate.antes ? 'a mais' : 'a menos'} que até ${curto(A.ate.dia)}`}
                    </Text>
                  ) : A.antes ? (
                    <Text style={[s.detalhe, { color: A.total > A.antes ? cores.alerta : cores.ok }]}>
                      {`${brl(Math.abs(A.total - A.antes))} ${A.total > A.antes ? 'a mais' : 'a menos'} que ${nomeMes(somarMeses(k, -1))}`}
                    </Text>
                  ) : null}
                  {A.T.M.renda > 0 ? (
                    <View style={s.rendaBarra}>
                      <BarraSeda parte={A.total / A.T.M.renda} tom={A.total > A.T.M.renda ? 'erro' : A.total > A.T.M.renda * 0.8 ? 'alerta' : 'ok'} rotulo={`Saiu ${pct((A.total / A.T.M.renda) * 100)} da renda`} />
                      <Text style={[s.pequeno, { color: cores['texto-suave'] }]}>{`${pct((A.total / A.T.M.renda) * 100)} do que entrou`}</Text>
                    </View>
                  ) : null}
                  <View style={s.minis}>
                    {A.T.M.renda > 0 ? numeroPequeno('Entrou', brl(A.T.M.renda)) : null}
                    {A.T.M.guardado > 0 ? numeroPequeno('Guardou', brl(A.T.M.guardado), 'ok') : null}
                    {A.T.M.renda > 0 ? numeroPequeno(atual ? 'Sobra até agora' : 'Sobrou', `${sobrou < 0 ? '−' : ''}${brl(Math.abs(sobrou))}`, sobrou < 0 ? 'erro' : undefined) : null}
                    {numeroPequeno('Por dia', brl(X.r.porDia))}
                  </View>
                  {atual ? <Text style={[s.pequeno, { color: cores['texto-suave'] }]}>Só o que já saiu. O que falta pagar fica em Finanças.</Text> : null}
                </CartaoVidro>

                {/* 2. a avaliação da IA */}
                {temIA ? (
                  <SecaoSeda titulo="O que a IA acha do seu mês">
                    <CartaoVidro>
                      {aval ? (
                        <View style={s.aval}>
                          {aval.bem.length ? <Grupinho titulo="Está indo bem" linhas={aval.bem} cor="ok" /> : null}
                          {aval.atencao.length ? <Grupinho titulo="Pede atenção" linhas={aval.atencao} cor="alerta" /> : null}
                          {aval.ideias.length ? <Grupinho titulo="Ideias para sobrar mais" linhas={aval.ideias} cor="marca" numerada /> : null}
                          <Text style={[s.pequeno, { color: cores['texto-suave'] }]}>{`Feita em ${curto(aval.em.slice(0, 10))} com os números desta tela. A IA pode errar: confira antes de mudar algo.`}</Text>
                          <BotaoSeda titulo="Avaliar de novo (1 pedido)" contorno enviando={avaliando} onPress={avaliar} />
                        </View>
                      ) : (
                        <View style={s.aval}>
                          <View style={s.iaLinha}>
                            <Sparkles color={cores.marca} size={tam(20)} strokeWidth={2} />
                            <Text style={[s.detalhe, s.flex, { color: cores.texto }]}>
                              A IA lê os números desta tela e diz o que está indo bem, o que pede atenção e até 3 ideias para sobrar mais no mês.
                            </Text>
                          </View>
                          <BotaoSeda titulo="Avaliar meu mês (1 pedido)" enviando={avaliando} onPress={avaliar} />
                        </View>
                      )}
                      {erroIA ? <Text style={[s.pequeno, { color: cores.erro }]}>{erroIA}</Text> : null}
                    </CartaoVidro>
                  </SecaoSeda>
                ) : null}

                {/* 3. para onde foi, com os itens de cada tipo */}
                <SecaoSeda titulo="Para onde foi" nota="Toque num tipo para ver cada coisa que entrou nele.">
                  <CartaoVidro>
                    <View style={[s.barraTipos, { backgroundColor: cores.barra }]} accessibilityLabel={`Por tipo: ${A.partes.map(f => `${nomeDoTipo(f.tipo)} ${pct(f.pct)}`).join(', ')}`}>
                      {A.partes.map(f => (
                        <View key={f.tipo} style={{ flex: Math.max(0.01, f.v), backgroundColor: cores[corDaFatia(f.tipo)] }} />
                      ))}
                    </View>
                    {fatiasComItens(A.partes, atual ? undefined : nomeMes(somarMeses(k, -1)))}
                  </CartaoVidro>
                </SecaoSeda>

                {/* 4. de todo mês × do dia a dia */}
                {X.fd.fixas > 0 && X.fd.dia > 0 ? (
                  <SecaoSeda titulo="Contas fixas e dia a dia" nota="Fixas: as contas de todo mês. Dia a dia: gastos, mercado e carro, onde dá para mexer mais rápido.">
                    <CartaoVidro>
                      <PreviaDivisao
                        linhas={[
                          { nome: 'Contas fixas', parte: X.fd.fixas / X.fd.total, cor: 'cat-casa', detalhe: brl(X.fd.fixas) },
                          { nome: 'Dia a dia', parte: X.fd.dia / X.fd.total, cor: 'cat-servicos', detalhe: brl(X.fd.dia) },
                        ]}
                      />
                    </CartaoVidro>
                  </SecaoSeda>
                ) : null}

                {/* 5. as maiores saídas */}
                <SecaoSeda titulo="As maiores saídas">
                  <CartaoVidro>
                    {X.itens.slice(0, 5).map((x, i) => (
                      <View key={`${x.t}-${i}`}>
                        {i ? <DivisorSeda /> : null}
                        <LinhaSeda titulo={x.t} detalhe={[nomeDoTipo(x.tipo), x.d ? curto(x.d) : ''].filter(Boolean).join(' · ')} valor={brl(x.v)} />
                      </View>
                    ))}
                  </CartaoVidro>
                </SecaoSeda>

                {/* 6. as contas que vieram diferentes */}
                {X.mudaram.length ? (
                  <SecaoSeda titulo="Contas que mudaram" nota="Comparadas com a média do que você pagou nos meses antes.">
                    <CartaoVidro>
                      {X.mudaram.map((x, i) => (
                        <View key={x.t}>
                          {i ? <DivisorSeda /> : null}
                          <LinhaSeda
                            titulo={x.t}
                            detalhe={`${brl(x.v)} agora · média de ${brl(x.media)} em ${x.meses} ${x.meses === 1 ? 'mês' : 'meses'}`}
                            valor={sinal(x.dif)}
                            tomValor={x.dif > 0 ? 'alerta' : 'ok'}
                          />
                        </View>
                      ))}
                    </CartaoVidro>
                  </SecaoSeda>
                ) : null}

                {/* 7. os limites do mês */}
                {X.lims.length ? (
                  <SecaoSeda titulo="Limites do mês">
                    <CartaoVidro>
                      {X.lims.map(x => (
                        <View key={x.c} style={s.limite}>
                          <View style={s.limiteLinha}>
                            <Text style={[s.fatiaNome, s.flex, { color: cores.texto }]}>{nomeNoPlano(x.c)}</Text>
                            <Text style={[s.pequeno, { color: x.sobra < 0 ? cores.erro : cores['texto-suave'] }]}>
                              {x.sobra < 0 ? `passou ${brl(-x.sobra)}` : `${brl(x.v)} de ${brl(x.L)}`}
                            </Text>
                          </View>
                          <BarraSeda parte={x.v / x.L} tom={x.sobra < 0 ? 'erro' : x.sobra < x.L * 0.2 ? 'alerta' : 'ok'} rotulo={`${nomeNoPlano(x.c)}: ${brl(x.v)} de ${brl(x.L)}`} />
                        </View>
                      ))}
                    </CartaoVidro>
                  </SecaoSeda>
                ) : null}

                {/* 8. o mercado */}
                {X.mk.n ? (
                  <SecaoSeda titulo="Mercado">
                    <CartaoVidro>
                      <View style={s.minis}>
                        {numeroPequeno('Idas', String(X.mk.n))}
                        {numeroPequeno('Por ida', brl(X.mk.porIda))}
                        {numeroPequeno('No mês', brl(X.mk.total))}
                      </View>
                      {X.mk.antes ? (
                        <Text style={[s.pequeno, { color: cores['texto-suave'] }]}>
                          {`${Maiuscula(nomeMes(somarMeses(k, -1)))} inteiro: ${brl(X.mk.antes)} em ${X.mk.nAntes} ${X.mk.nAntes === 1 ? 'ida' : 'idas'}.`}
                        </Text>
                      ) : null}
                    </CartaoVidro>
                  </SecaoSeda>
                ) : null}

                {/* 9. os últimos 6 meses */}
                <SecaoSeda titulo="Saiu mês a mês" nota="Contas, gastos, mercado e carro. O que foi guardado não entra.">
                  <CartaoVidro>
                    {colunas(
                      A.seis.slice(Math.max(0, Math.min(A.seis.length - 2, A.seis.findIndex(x => x.saiu > 0)))).map(x => ({ k: x.k, v: x.saiu })),
                      k,
                    )}
                  </CartaoVidro>
                </SecaoSeda>

                {/* 10. por bolso e por pessoa */}
                {PB.length > 1 ? (
                  <SecaoSeda titulo="Por bolso" nota="Toque num bolso para ver só ele.">
                    <CartaoVidro>
                      {PB.map((x, i) => (
                        <View key={x.b || 'pessoal'}>
                          {i ? <DivisorSeda /> : null}
                          <LinhaSeda titulo={x.nome} valor={brl(x.v)} aoTocar={() => mudarFiltro(x.b === 'casa' ? 'casa' : varios && !x.b ? 'eu' : `b:${x.b}`)} />
                        </View>
                      ))}
                    </CartaoVidro>
                  </SecaoSeda>
                ) : null}
                {P.filter(x => x.v > 0).length > 1 ? (
                  <SecaoSeda titulo="Quem pagou quanto">
                    <CartaoVidro>
                      <PreviaDivisao
                        linhas={P.filter(x => x.v > 0).map((x, i) => ({
                          nome: nome(x.u),
                          parte: x.pct / 100,
                          cor: PESSOAS[i % PESSOAS.length],
                          detalhe: [brl(x.v), x.falta ? `falta ${brl(x.falta.v)}` : ''].filter(Boolean).join(' · '),
                        }))}
                      />
                    </CartaoVidro>
                  </SecaoSeda>
                ) : null}
              </View>
            ) : (
              <Vazio icone={ChartPie} titulo="Nada para analisar" texto="Use a seta para ver outro mês, ou volte ao mês e anote as contas." />
            )
          ) : ANO ? (
            ANO.feitos.length ? (
              <View style={s.blocos}>
                <CartaoVidro>
                  <Text style={[s.rotulo, { color: cores['texto-suave'] }]}>{`SAIU EM ${Y}`}</Text>
                  <Text style={[s.numero, { color: cores.texto }]}>{brl(ANO.total)}</Text>
                  <View style={s.minis}>
                    {numeroPequeno('Por mês', brl(ANO.media))}
                    {ANO.guardou ? numeroPequeno('Guardou', brl(ANO.guardou), 'ok') : null}
                    {ANO.comRenda ? numeroPequeno(ANO.sobrou < 0 ? 'Faltou' : 'Sobrou', brl(Math.abs(ANO.sobrou)), ANO.sobrou < 0 ? 'erro' : undefined) : null}
                  </View>
                  {ANO.caro && ANO.feitos.length > 1 ? (
                    <Text style={[s.detalhe, { color: cores['texto-suave'] }]}>
                      {`${Maiuscula(nomeMes(ANO.caro.k))} foi o mês mais caro: ${brl(ANO.caro.T.saiu)}${ANO.puxou ? `, puxado por ${nomeDoTipo(ANO.puxou.tipo)} (${brl(ANO.puxou.v)} acima da média)` : ''}.`}
                    </Text>
                  ) : null}
                </CartaoVidro>
                <SecaoSeda titulo="Mês a mês" nota={ANO.semDados ? `${ANO.semDados} ${ANO.semDados === 1 ? 'mês' : 'meses'} sem dados: nada foi anotado.` : undefined}>
                  <CartaoVidro>{colunas(ANO.linhas.map(r => ({ k: r.k, v: r.T?.saiu ?? 0 })), ANO.caro?.k ?? '', ANO.media)}</CartaoVidro>
                </SecaoSeda>
                <SecaoSeda titulo="Para onde foi no ano">
                  <CartaoVidro>
                    {ANO.partes.map((f, i) => (
                      <View key={f.tipo}>
                        {i ? <DivisorSeda /> : null}
                        <LinhaSeda titulo={nomeDoTipo(f.tipo)} detalhe={pct(f.pct)} valor={brl(f.v)} />
                      </View>
                    ))}
                  </CartaoVidro>
                </SecaoSeda>
                <SecaoSeda titulo={ANO.comRenda ? 'Sobrou em cada mês' : 'Cada mês'}>
                  <CartaoVidro>
                    {ANO.feitos
                      .slice()
                      .reverse()
                      .map((r, i) => (
                        <View key={r.k}>
                          {i ? <DivisorSeda /> : null}
                          <LinhaSeda
                            titulo={Maiuscula(nomeMes(r.k))}
                            detalhe={`saiu ${brl(r.T.saiu)}`}
                            valor={ANO.comRenda && r.sobra != null ? `${r.sobra < 0 ? '−' : '+'}${brl(Math.abs(r.sobra))}` : undefined}
                            tomValor={r.sobra != null && r.sobra < 0 ? 'erro' : undefined}
                            aoTocar={() => {
                              setK(r.k);
                              setPeriodo('mes');
                            }}
                            rotulo={`Ver a análise de ${nomeMes(r.k)}`}
                          />
                        </View>
                      ))}
                  </CartaoVidro>
                </SecaoSeda>
              </View>
            ) : (
              <Vazio icone={ChartPie} titulo={`Nada em ${Y}`} texto="Marque as contas como pagas no mês: cada mês entra aqui." />
            )
          ) : null}
        </Troca>
      </PreviaPlus>
      <View style={s.cotacoes}>
        <PainelCotacoes />
      </View>
    </Tela>
  );
}

/* um grupo da avaliação: o título na cor dele e as linhas */
function Grupinho({ titulo, linhas, cor, numerada }: { titulo: string; linhas: string[]; cor: CorSeda; numerada?: boolean }) {
  const { cores } = useSeda();
  return (
    <View style={s.grupinho}>
      <Text style={[s.rotulo, { color: cores[cor] }]}>{titulo.toUpperCase()}</Text>
      {linhas.map((l, i) => (
        <View key={l} style={s.iaLinha}>
          <Text style={[s.detalhe, { color: cores[cor], minWidth: tam(14) }]}>{numerada ? `${i + 1}.` : '•'}</Text>
          <Text style={[s.detalhe, s.flex, { color: cores.texto }]}>{l}</Text>
        </View>
      ))}
    </View>
  );
}

const s = StyleSheet.create({
  flex: { flex: 1 },
  topo: { gap: ESPACO_SEDA[2], marginBottom: ESPACO_SEDA[3] },
  nav: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  seta: { minWidth: 44, minHeight: 44, alignItems: 'center', justifyContent: 'center' },
  navTexto: { fontSize: tam(17), fontFamily: FONTE.semi },
  blocos: { gap: ESPACO_SEDA[6] },
  rotulo: { fontSize: tam(12), letterSpacing: tam(1.4), fontFamily: FONTE.semi },
  numero: { fontSize: tam(34), lineHeight: tam(40), fontFamily: FONTE.media, marginTop: ESPACO_SEDA[1] },
  detalhe: { fontSize: tam(15), lineHeight: tam(21), fontFamily: FONTE.regular },
  pequeno: { fontSize: tam(13), lineHeight: tam(18), fontFamily: FONTE.regular },
  rendaBarra: { gap: ESPACO_SEDA[1], marginTop: ESPACO_SEDA[3] },
  minis: { flexDirection: 'row', flexWrap: 'wrap', gap: ESPACO_SEDA[4], marginVertical: ESPACO_SEDA[3] },
  mini: { minWidth: '20%', gap: 2 },
  miniValor: { fontSize: tam(16), fontFamily: FONTE.semi },
  aval: { gap: ESPACO_SEDA[3] },
  iaLinha: { flexDirection: 'row', gap: ESPACO_SEDA[2], alignItems: 'flex-start' },
  grupinho: { gap: ESPACO_SEDA[1] },
  barraTipos: { flexDirection: 'row', height: tam(12), borderRadius: RAIO_SEDA.pilula, overflow: 'hidden', gap: 2, marginBottom: ESPACO_SEDA[2] },
  fatia: { flexDirection: 'row', alignItems: 'center', gap: ESPACO_SEDA[3], minHeight: 52, paddingVertical: ESPACO_SEDA[2] },
  ponto: { width: tam(10), height: tam(10), borderRadius: tam(5) },
  fatiaNome: { fontSize: tam(16), fontFamily: FONTE.media },
  fatiaValor: { fontSize: tam(16), fontFamily: FONTE.semi },
  itens: { borderLeftWidth: 2, marginLeft: tam(4), paddingLeft: ESPACO_SEDA[3], marginBottom: ESPACO_SEDA[2] },
  item: { flexDirection: 'row', alignItems: 'center', gap: ESPACO_SEDA[3], minHeight: 44, paddingVertical: ESPACO_SEDA[1] },
  itemNome: { fontSize: tam(15), fontFamily: FONTE.regular },
  itemValor: { fontSize: tam(15), fontFamily: FONTE.media },
  limite: { gap: ESPACO_SEDA[1], paddingVertical: ESPACO_SEDA[2] },
  limiteLinha: { flexDirection: 'row', alignItems: 'center', gap: ESPACO_SEDA[2] },
  colunas: { flexDirection: 'row', alignItems: 'flex-end', gap: ESPACO_SEDA[2], height: tam(150), paddingTop: ESPACO_SEDA[2] },
  coluna: { flex: 1, alignItems: 'center', gap: ESPACO_SEDA[1], height: '100%' },
  colunaValor: { fontSize: tam(11), fontFamily: FONTE.regular },
  colunaTrilho: { flex: 1, width: '70%', borderRadius: RAIO_SEDA.pilula, justifyContent: 'flex-end', overflow: 'hidden' },
  media: { position: 'absolute', right: 0, top: -ESPACO_SEDA[2], fontSize: tam(11), fontFamily: FONTE.regular },
  cotacoes: { marginTop: ESPACO_SEDA[6] },
});
