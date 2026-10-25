/* Análises (Dinheiro › Análises): para onde foi o dinheiro. Mês: a rosca por tipo (os 5 maiores e Outros), o que já saiu
   até hoje contra o mesmo dia do mês passado, os últimos 6 meses e, morando junto, quem pagou quanto. Ano: o que saiu,
   a média, o que sobrou, o mês a mês e para onde foi no ano. Os números são os mesmos do homya.app (src/dados/regras/analises.ts). */
import { useMemo, useState } from 'react';
import { Pressable, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { ChartPie, ChevronLeft, ChevronRight } from 'lucide-react-native';

import { BarraDividida, Barras, Bloco, Blocos, Grupo, Icone, Linha, LinhaItem, Rosca, FiltroFichas, Segmentado, Texto, Troca, Vazio, corDaFatia } from '@/components/ui';
import { Tela } from '@/components/ui/Tela';
import { PainelCotacoes } from '@/components/dinheiro/Cotacoes';
import { LinhaPlus, useTravas, VazioPlus } from '@/components/eu/Plus';
import { useDadosDinheiro } from '@/dados/dinheiro';
import { useDados } from '@/dados/dados';
import { analiseDoMes, anoDinheiro, porPessoa, type Fatia } from '@/dados/regras/analises';
import type { Vista } from '@/dados/regras/dinheiro';
import { brl, curto, hojeStr, mesChave, nomeMes, semEmojis, somarMeses } from '@/lib/datas';
import { useTema } from '@/tema/TemaProvider';
import { degradeDe, type Cor } from '@/tema/tokens';

const pct = (v: number) => `${v.toFixed(1).replace('.', ',')}%`;
const Maiuscula = (s: string) => s[0].toUpperCase() + s.slice(1);
const curtoMes = (k: string) => Maiuscula(nomeMes(k).slice(0, 3));
const VISTAS: [Vista, string][] = [
  ['eu', 'Seu'],
  ['casa', 'Da casa'],
  ['tudo', 'Tudo'],
];
/* o nome do tipo na tela: os do app como estão; os criados pela pessoa já vêm com o emoji dela */
const nomeTipo = (t: string, previsto = false) => (t === 'Mercado' && previsto ? 'Mercado (previsto)' : t);
const variacao = (v: number, antes: number) => {
  if (!antes) return null;
  const d = v - antes;
  return Math.abs(d) < 0.01 ? null : `${d > 0 ? '+' : '−'}${brl(Math.abs(d))}`;
};

export default function Analises() {
  const { dados, eu } = useDados();
  const d = useDadosDinheiro();
  const { cores } = useTema();
  const router = useRouter();
  const travas = useTravas();
  const q = useLocalSearchParams<{ k?: string; vista?: Vista }>();
  const hoje = hojeStr(),
    agora = mesChave(),
    euU = eu ?? '';
  const [periodo, setPeriodo] = useState<'mes' | 'ano'>('mes');
  const [k, setK] = useState(q.k && /^\d{4}-\d{2}-01$/.test(q.k) ? q.k : agora);
  const [Y, setY] = useState(+agora.slice(0, 4));
  const varios = dados.membros.length > 1;
  const [vistaSel, setVista] = useState<Vista>(q.vista ?? 'eu');
  const vista: Vista = varios ? vistaSel : 'tudo';
  const nome = (u: string) => (u === eu ? 'Você' : (dados.membros.find(m => m.user_id === u)?.display_name ?? 'Alguém'));

  const A = useMemo(() => (periodo === 'mes' ? analiseDoMes(d, k, euU, hoje, vista) : null), [periodo, d, k, euU, hoje, vista]);
  const P = useMemo(() => (A && varios && vista !== 'eu' ? porPessoa(d, k, euU, hoje, vista, A.T.M) : []), [A, varios, vista, d, k, euU, hoje]);
  const ANO = useMemo(() => (periodo === 'ano' ? anoDinheiro(d, Y, euU, hoje, vista) : null), [periodo, d, Y, euU, hoje, vista]);
  const primeiroAno = useMemo(
    () => dados.contas.reduce((m, c) => Math.min(m, +String(c.start_month || c.month || c.created_at || agora).slice(0, 4)), +agora.slice(0, 4)),
    [dados.contas, agora],
  );

  const legenda = (l: Fatia[], previsto: boolean, mesAntes?: string) =>
    l.map((x, i) => (
      <LinhaItem
        key={x.tipo}
        titulo={semEmojis(nomeTipo(x.tipo, previsto))}
        detalhe={[pct(x.pct), x.antes != null && mesAntes && variacao(x.v, x.antes) ? `${variacao(x.v, x.antes)} vs ${mesAntes}` : ''].filter(Boolean)}
        marca={corDaFatia(cores, i, x.tipo === 'Outros' && i === 5)}
        direita={brl(x.v)}
      />
    ));

  const nav = (rotulo: string, antes: () => void, depois: () => void, podeAntes: boolean, podeDepois: boolean) => (
    <View className="mb-3 flex-row items-center justify-between">
      <Pressable accessibilityRole="button" accessibilityLabel="Anterior" disabled={!podeAntes} onPress={antes} className="min-h-toque min-w-toque items-center justify-center">
        <Icone icone={ChevronLeft} tamanho={22} cor={podeAntes ? undefined : 'muted-foreground'} />
      </Pressable>
      <Texto className="font-semi">{rotulo}</Texto>
      <Pressable accessibilityRole="button" accessibilityLabel="Próximo" disabled={!podeDepois} onPress={depois} className="min-h-toque min-w-toque items-center justify-center">
        <Icone icone={ChevronRight} tamanho={22} cor={podeDepois ? undefined : 'muted-foreground'} />
      </Pressable>
    </View>
  );

  /* no Grátis (Gus, 25/10): o mês (até 3 para trás) fica livre; mês a mês, por pessoa e o ano são do Homya Plus, no lugar */
  const travado = travas.graficos;
  return (
    <Tela titulo="Análises" voltar={['Dinheiro', '/dinheiro']} aba="dinheiro">
      <View className="mb-3">
        <Segmentado
          rotulo="Período"
          opcoes={[
            ['mes', 'Mês'],
            ['ano', 'Ano'],
          ]}
          valor={periodo}
          aoMudar={setPeriodo}
        />
      </View>
      {periodo === 'mes'
        ? nav(
            `${Maiuscula(nomeMes(k))} ${k.slice(0, 4)}`,
            () => setK(somarMeses(k, -1)),
            () => setK(somarMeses(k, 1)),
            !travas.histDesde || k > travas.histDesde,
            k < agora,
          )
        : nav(
            String(Y),
            () => setY(Y - 1),
            () => setY(Y + 1),
            Y > primeiroAno,
            Y < +agora.slice(0, 4),
          )}
      {varios ? (
        <View className="mb-5">
          <FiltroFichas rotulo="O que mostrar" opcoes={VISTAS} valor={vista} aoMudar={setVista} />
        </View>
      ) : null}

      {/* trocar o período, o mês ou de quem: o que vem abaixo entra num fade curto */}
      <Troca chave={`${periodo}-${k}-${Y}-${vista}`}>
        {A ? (
          A.total > 0 ? (
            <>
              <Grupo brilho rotulo="Para onde foi o dinheiro" nota={A.T.M.guardado ? `${brl(A.T.M.guardado)} guardados ficam fora do que saiu.` : undefined}>
                <View className="flex-row items-center gap-4 px-4 py-4">
                  <Rosca
                    fatias={A.partes.map((x, i) => {
                      const outros = x.tipo === 'Outros' && i === 5;
                      return { v: x.v, cor: corDaFatia(cores, i, outros), deg: outros || i > 3 ? undefined : degradeDe(cores, `grafico-${i + 1}` as Cor) };
                    })}
                    centro={brl(Math.round(A.total)).replace(/,00$/, '')}
                    rotulo={`Saiu ${brl(A.total)}, por tipo: ${A.partes.map(x => `${x.tipo} ${pct(x.pct)}`).join(', ')}`}
                  />
                  <View className="flex-1">
                    {/* o total mora no furo da rosca; aqui, o nome dele e o que ajuda a ler (até hoje, vs o mês antes, da renda) */}
                    <Texto className="font-semi">{k === agora && A.T.est ? 'Previsto no mês' : `Saiu em ${nomeMes(k)}`}</Texto>
                    {/* em "Seu" com mais gente na casa, o total conta a sua parte da casa e o "até hoje" não: os dois não fechariam */}
                    {A.ate && !A.T.M.parteCasa ? (
                      <Texto estilo="detalhe" tom="suave" className="mt-1">
                        {`saiu até hoje ${brl(A.ate.agora)}${A.ate.antes > 0 ? ` · ${brl(A.ate.antes)} até ${curto(A.ate.dia)}` : ''}`}
                      </Texto>
                    ) : A.antes ? (
                      <Texto estilo="detalhe" tom="suave" className="mt-1">
                        {`${variacao(A.total, A.antes) ?? 'igual'} vs ${nomeMes(somarMeses(k, -1))}`}
                      </Texto>
                    ) : null}
                    {A.daRenda != null ? (
                      <Texto estilo="detalhe" tom="suave">
                        {`${pct(A.daRenda)} da renda`}
                      </Texto>
                    ) : null}
                  </View>
                </View>
                {legenda(A.partes, A.T.mercadoPrevisto, k === agora ? undefined : nomeMes(somarMeses(k, -1)))}
              </Grupo>

              {travado ? (
                <LinhaPlus titulo="Ver mês a mês e por pessoa com o Plus" motivo="O gráfico mês a mês, as comparações e quem pagou quanto são do Homya Plus." />
              ) : (
              <Grupo brilho rotulo="Saiu mês a mês" nota="Contas, gastos, mercado e carro. O que foi guardado não entra.">
                <View className="px-4 py-4">
                  <Barras
                    rotulo="O que saiu nos últimos 6 meses"
                    aviso="Toque numa barra para ver o que saiu no mês."
                    itens={A.seis.slice(Math.max(0, Math.min(A.seis.length - 2, A.seis.findIndex(x => x.saiu > 0)))).map(x => ({
                      rotulo: curtoMes(x.k),
                      v: x.saiu,
                      dica: `${Maiuscula(nomeMes(x.k))}: ${x.est ? 'cerca de ' : ''}${brl(x.saiu)}${
                        x.saiu
                          ? ` (${[
                              ['contas', x.contas],
                              ['gastos', x.gastos],
                              ['mercado', x.mercado],
                              ['carro', x.carro],
                              ['sua parte da casa', x.parteCasa],
                            ]
                              .filter(([, v]) => (v as number) > 0)
                              .map(([n, v]) => `${n} ${brl(v as number)}`)
                              .join(' · ')})`
                          : ''
                      }`,
                    }))}
                  />
                </View>
              </Grupo>
              )}

              {!travado && P.some(x => x.v > 0 || x.falta) ? (
                <Grupo rotulo={`Por pessoa · pago ${brl(P.reduce((s, x) => s + x.v, 0))}`}>
                  {/* a barra dividida: quanto cada um pagou (como no PWA) */}
                  {P.filter(x => x.v > 0).length > 1 ? (
                    <View className="px-4 py-3">
                      <BarraDividida rotulo="Quem pagou quanto" partes={P.filter(x => x.v > 0).map(x => ({ nome: nome(x.u), v: x.v, valor: pct(x.pct) }))} />
                    </View>
                  ) : null}
                  {P.map(x => (
                    <Linha
                      key={x.u}
                      titulo={nome(x.u)}
                      detalhe={[pct(x.pct), x.falta ? `falta ${brl(x.falta.v)} em ${x.falta.n} ${x.falta.n === 1 ? 'conta' : 'contas'}` : ''].filter(Boolean).join(' · ')}
                      valor={brl(x.v)}
                    />
                  ))}
                </Grupo>
              ) : null}
            </>
          ) : (
            <Vazio icone={ChartPie} titulo="Nada para analisar" texto="Use a seta para ver outro mês, ou volte ao mês e anote as contas." />
          )
        ) : ANO && travado ? (
          <VazioPlus titulo="O ano no Homya Plus" texto="Veja o que saiu em cada mês do ano, o mês mais caro e quanto sobrou." motivo="O ano e as tendências são do Homya Plus." />
        ) : ANO ? (
          ANO.feitos.length ? (
            <>
              <Blocos>
                <Bloco
                  className="w-[48.5%]"
                  rotulo={`Saiu em ${Y}`}
                  valor={brl(ANO.total)}
                  detalhe={`média de ${brl(ANO.media)} por mês${ANO.guardou ? ` · guardou ${brl(ANO.guardou)}` : ''}`}
                />
                {ANO.comRenda ? (
                  <Bloco
                    className="w-[48.5%]"
                    rotulo={ANO.sobrou < 0 ? 'Faltou' : 'Sobrou'}
                    valor={brl(Math.abs(ANO.sobrou))}
                    detalhe={ANO.nSobra < ANO.feitos.length ? `em ${ANO.nSobra} ${ANO.nSobra === 1 ? 'mês' : 'meses'}` : 'no ano'}
                  />
                ) : (
                  <Bloco className="w-[48.5%]" rotulo="Meses" valor={String(ANO.feitos.length)} detalhe="com o que saiu anotado" />
                )}
              </Blocos>
              <View className="h-6" />
              <Grupo
                brilho
                rotulo="Mês a mês"
                nota={[
                  ANO.caro && ANO.feitos.length > 1
                    ? `${Maiuscula(nomeMes(ANO.caro.k))} foi o mês mais caro: ${brl(ANO.caro.T.saiu)}${ANO.puxou ? `, puxado por ${ANO.puxou.tipo} (${brl(ANO.puxou.v)} acima da média)` : ''}.`
                    : '',
                  ANO.semDados ? `${ANO.semDados} ${ANO.semDados === 1 ? 'mês' : 'meses'} sem dados: nada foi anotado.` : '',
                ]
                  .filter(Boolean)
                  .join(' ')}>
                <View className="px-4 py-4">
                  <Barras
                    rotulo={`O que saiu em cada mês de ${Y}`}
                    media={ANO.media}
                    inicial={ANO.linhas.findIndex(r => r.k === ANO.caro?.k)}
                    itens={ANO.linhas.map(r => ({
                      rotulo: curtoMes(r.k),
                      v: r.T?.saiu ?? 0,
                      dica: !r.tem
                        ? `${Maiuscula(nomeMes(r.k))}: sem dados`
                        : `${Maiuscula(nomeMes(r.k))}: ${brl(r.T!.saiu)}${ANO.comRenda && r.sobra != null ? ` · ${r.sobra < 0 ? 'faltou' : 'sobrou'} ${brl(Math.abs(r.sobra))}` : ''}`,
                    }))}
                  />
                </View>
              </Grupo>
              <Grupo rotulo={ANO.comRenda ? 'Sobrou em cada mês' : 'Cada mês'}>
                {ANO.feitos
                  .slice()
                  .reverse()
                  .map(r => (
                    <Linha
                      key={r.k}
                      titulo={Maiuscula(nomeMes(r.k))}
                      detalhe={`saiu ${r.T.est ? 'cerca de ' : ''}${brl(r.T.saiu)}`}
                      valor={ANO.comRenda && r.sobra != null ? `${r.sobra < 0 ? '−' : '+'}${brl(Math.abs(r.sobra))}` : undefined}
                      aoTocar={() => router.navigate({ pathname: '/dinheiro', params: { k: r.k } })}
                      rotuloAcessivel={`Ver ${nomeMes(r.k)}`}
                    />
                  ))}
              </Grupo>
              <Grupo rotulo="Para onde foi no ano">{legenda(ANO.partes, false)}</Grupo>
            </>
          ) : (
            <Vazio icone={ChartPie} titulo={`Nada em ${Y}`} texto="Marque as contas como pagas no mês: cada mês entra aqui." />
          )
        ) : null}
      </Troca>
      {/* zona 6: as cotações, recolhidas, só para consulta */}
      <PainelCotacoes />
    </Tela>
  );
}
