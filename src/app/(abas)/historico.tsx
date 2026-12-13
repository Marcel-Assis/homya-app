/* Histórico (Compras › Histórico e preços): as compras e os Preços numa página, como no PWA. Compras: o cartão do mercado
   do mês (o que saiu, a comparação com o mês anterior até o mesmo dia e as barras dos últimos 4 meses), todas as idas ao
   mercado por mês e, em "Ver mais", para onde foi o dinheiro (rosca por produto ou por seção). Preços: os nomes que parecem
   o mesmo produto (Juntar), a busca por nome, marca ou mercado e os mais comprados, com ↑/↓; tocar abre a página do produto
   (/compras/produto/[k]) e a compra abre a página dela (/compras/compra/[id]). No Grátis, o mês atual; as barras, a
   comparação, a rosca, onde sai mais barato e o ↑/↓ ficam no Plus (Gus, 25/10), com a linha do Plus no lugar. */
import { useEffect, useMemo, useState } from 'react';
import { View } from 'react-native';
import { ChartLine, ChartPie, History, Search, Store } from 'lucide-react-native';

import { Barras, Botao, Campo, Grupo, Janela, Linha, LinhaItem, Rosca, AbasSeda, Texto, Vazio, Troca, corDaFatia, useAviso } from '@/components/ui';
import { Tela } from '@/components/ui/Tela';
import { LinhaPlus, PreviaPlus, useTravas } from '@/components/eu/Plus';
import { FRASE_HISTORICO } from '@/dados/regras/planos';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useCompras } from '@/dados/compras';
import { useDados } from '@/dados/dados';
import {
  MIN_PRODUTOS_LOJA, buscarProdutos, direcaoDoPreco, mercadoDoMes, nomesParecidos, ondeMaisBarato, paraOndeFoi, porMedida, produtos, serieDe,
  type Compra,
} from '@/dados/regras/compras';
import { brl, diaFalado, hojeStr, nomeMes } from '@/lib/datas';
import { gravar, ler } from '@/lib/guardado';
import { useTema } from '@/tema/TemaProvider';
import { degradeDe, type Cor } from '@/tema/tokens';

const n = (q: number, um: string, varios: string) => `${q} ${q === 1 ? um : varios}`;

export default function Historico() {
  const { dados } = useDados();
  const { aba: abaPedida } = useLocalSearchParams<{ aba?: string }>();
  const [aba, setAba] = useState<'compras' | 'precos'>(abaPedida === 'precos' ? 'precos' : 'compras');
  const [busca, setBusca] = useState('');
  const router = useRouter();
  /* no Grátis: as compras do mês; gráficos e comparações no Plus (no lugar, com a linha do Plus) */
  const { graficos, histDesde: desde } = useTravas();
  const meses = useMemo(() => {
    const g = new Map<string, Compra[]>();
    dados.idas.filter(c => !desde || c.purchased_on >= desde).forEach(c => g.set(c.purchased_on.slice(0, 7), [...(g.get(c.purchased_on.slice(0, 7)) ?? []), c]));
    return [...g];
  }, [dados.idas, desde]);
  const antigas = desde ? dados.idas.filter(c => c.purchased_on < desde).length : 0;
  /* no Grátis, só as compras do mês entram nos produtos e na comparação dos mercados */
  const idasVistas = useMemo(() => (desde ? dados.idas.filter(c => c.purchased_on >= desde) : dados.idas), [dados.idas, desde]);
  const todos = useMemo(() => produtos(dados.itensIdas, idasVistas), [dados.itensIdas, idasVistas]);
  const lista = useMemo(() => buscarProdutos(todos, busca), [todos, busca]);
  const mes = useMemo(() => mercadoDoMes(dados.idas, hojeStr()), [dados.idas]);
  const [maisAberto, setMaisAberto] = useState(false);
  const [porSecao, setPorSecao] = useState<'produto' | 'secao'>('produto');
  const foi = useMemo(() => paraOndeFoi(dados.itensIdas, dados.idas, hojeStr(), porSecao === 'secao', dados.secoes), [dados.itensIdas, dados.idas, porSecao, dados.secoes]);
  const { cores } = useTema();
  const { juntarNomes } = useCompras();
  const aviso = useAviso();
  /* Juntar vale para a casa toda e não volta atrás: confirma antes, dizendo o que muda */
  const [juntar, setJuntar] = useState<{ de: string; para: string } | null>(null);
  /* o "Não" dos nomes parecidos fica lembrado neste aparelho, como no PWA */
  const [nao, setNao] = useState<string[]>([]);
  useEffect(() => void ler<string[]>('homya-juntar-nao', []).then(setNao), []);
  const parecidos = useMemo(() => nomesParecidos(dados.itensIdas, nao), [dados.itensIdas, nao]);
  const ano = new Date().getFullYear();
  const lojas = useMemo(() => ondeMaisBarato(dados.idas, dados.itensIdas, hojeStr()), [dados.idas, dados.itensIdas]);

  return (
    <Tela titulo="Histórico" voltar={['Compras', '/compras']}>
      <View className="mb-6">
        <AbasSeda
          rotulo="Mostrar"
          opcoes={[
            ['compras', 'Compras'],
            ['precos', 'Preços'],
          ]}
          valor={aba}
          aoMudar={setAba}
        />
      </View>

      {/* trocar Compras · Preços: o que vem abaixo entra num fade curto */}
      <Troca chave={aba}>
        {aba === 'compras' ? (
          meses.length ? (
            <>
            {/* o mercado do mês: o que saiu, a comparação até o mesmo dia e as barras dos últimos 4 meses (a média é dos meses fechados);
               no Grátis, borrado, com o convite do Plus por cima */}
            <PreviaPlus titulo="Veja o seu mês no mercado com o Homya Plus" motivo="Os gráficos e as comparações do mercado são do Homya Plus.">
            <Grupo brilho>
              <View className="px-4 py-4">
                <Texto estilo="rotulo" tom="suave">{`Mercado em ${mes.nome}`}</Texto>
                <Texto estilo="numero" className="mt-1">
                  {brl(mes.total)}
                </Texto>
                {mes.pct != null ? (
                      <Texto estilo="detalhe" tom={mes.pct < 0 ? 'feito' : mes.pct > 0 ? 'atencao' : 'suave'} className="mb-3">
                        {mes.pct === 0 ? `igual a ${mes.antes} até o dia ${mes.dia}` : `${Math.abs(mes.pct)}% a ${mes.pct < 0 ? 'menos' : 'mais'} que ${mes.antes} até o dia ${mes.dia}`}
                      </Texto>
                    ) : (
                      <View className="mb-3" />
                    )}
                    <Barras
                      itens={mes.barras.map((b, i) => ({ rotulo: b.rotulo, v: b.v, dica: `${b.nome[0].toUpperCase() + b.nome.slice(1)}: ${brl(b.v)}${i === mes.barras.length - 1 ? ' (até agora)' : ''}` }))}
                      media={mes.media}
                      aviso={mes.media ? `Média por mês: ${brl(mes.media)} (a linha tracejada)` : 'Toque numa barra para ver o mês.'}
                      rotulo={`No mercado por mês: ${mes.barras.map(b => `${b.nome} ${brl(b.v)}`).join(', ')}`}
                    />
              </View>
            </Grupo>
            </PreviaPlus>
            {/* o total do mês de agora já está no cartão de cima: aparece uma vez só (pente fino de UX, Gus 13/12/2026) */}
            {meses.map(([m, cs]) => {
              const saiu = cs.reduce((s, c) => s + Number(c.total || 0), 0), nm = nomeMes(m + '-01');
              return (
                <Grupo key={m} rotulo={`${nm[0].toUpperCase() + nm.slice(1)}${+m.slice(0, 4) !== ano ? ` de ${m.slice(0, 4)}` : ''}${!desde && m === hojeStr().slice(0, 7) ? '' : ` · ${brl(saiu)}`}`}>
                  {cs.map(c => (
                    <Linha
                      key={c.id}
                      icone={Store}
                      titulo={c.store || 'Mercado'}
                      detalhe={`${diaFalado(c.purchased_on)} · ${n(c.item_count, 'item', 'itens')}`}
                      valor={c.priced_count ? brl(Number(c.total)) : undefined}
                      aoTocar={() => router.push({ pathname: '/compras/compra/[id]', params: { id: c.id } })}
                    />
                  ))}
                </Grupo>
              );
            })}
            {antigas ? <LinhaPlus titulo={n(antigas, 'compra dos meses anteriores', 'compras dos meses anteriores')} motivo={FRASE_HISTORICO} /> : null}
            {/* Ver mais (nível 3): para onde foi o dinheiro nos últimos 30 dias, por produto ou por seção */}
            {foi.total > 0 || maisAberto ? (
              <Grupo>
                <Linha icone={ChartPie} titulo={maisAberto ? 'Esconder para onde foi' : 'Ver para onde foi'} aoTocar={() => setMaisAberto(!maisAberto)} />
              </Grupo>
            ) : null}
            {maisAberto ? (
              <PreviaPlus titulo="Veja para onde foi o dinheiro com o Homya Plus" motivo="Os gráficos e as comparações do mercado são do Homya Plus.">
              <Grupo brilho rotulo="Para onde foi · últimos 30 dias">
                <View className="gap-4 px-4 py-4">
                  <AbasSeda
                    rotulo="Ver por"
                    opcoes={[
                      ['produto', 'Por produto'],
                      ['secao', 'Por seção'],
                    ]}
                    valor={porSecao}
                    aoMudar={setPorSecao}
                  />
                  {foi.total > 0 ? (
                    <View className="items-center">
                      <Rosca
                        fatias={foi.fatias.map((f, i) => {
                          const outros = f.nome === 'Outros' && i === 5;
                          return { v: f.v, cor: corDaFatia(cores, i, outros), deg: outros || i > 3 ? undefined : degradeDe(cores, `grafico-${i + 1}` as Cor) };
                        })}
                        centro={brl(Math.round(foi.total)).replace(/,00$/, '')}
                        rotulo={`Saiu ${brl(foi.total)}: ${foi.fatias.map(f => `${f.nome} ${brl(f.v)}`).join(', ')}`}
                      />
                    </View>
                  ) : (
                    <Texto tom="suave">Sem compras com preço nos últimos 30 dias.</Texto>
                  )}
                </View>
                {foi.fatias.map((f, i) => (
                  <LinhaItem key={f.nome} titulo={f.nome} marca={f.nome === 'Outros' && i === 5 ? corDaFatia(cores, i, true) : i > 3 ? corDaFatia(cores, i, false) : degradeDe(cores, `grafico-${i + 1}` as Cor)[0]} direita={`${brl(f.v)} · ${Math.round((f.v / foi.total) * 100)}%`} />
                ))}
              </Grupo>
              </PreviaPlus>
            ) : null}
            </>
          ) : antigas ? (
            <LinhaPlus titulo={n(antigas, 'compra dos meses anteriores', 'compras dos meses anteriores')} motivo={FRASE_HISTORICO} />
          ) : (
            <Grupo>
              <Vazio icone={Store} titulo="Nenhuma compra ainda" texto="Finalize uma ida ao mercado e ela aparece aqui, com o que veio e quanto custou." />
            </Grupo>
          )
        ) : (
          <>
            {/* o ritmo de compra mora aqui desde que saiu da aba Compras (telas enxutas, DEC-M-120) */}
            {!busca ? (
              <Grupo>
                <Linha icone={History} titulo="De quanto em quanto tempo" detalhe="quanto dura cada coisa" aoTocar={() => router.push('/compras/ritmo')} />
              </Grupo>
            ) : null}
            {/* onde sai mais barato: só os produtos comprados em dois mercados ou mais, pelo último preço, na mesma medida */}
            {!busca && lojas.linhas.length >= 2 ? (
              <PreviaPlus titulo="Veja onde sai mais barato com o Homya Plus" motivo="Os gráficos e as comparações do mercado são do Homya Plus.">
              <Grupo
                rotulo={lojas.melhor ? `Onde sai mais barato: ${lojas.melhor.nome}` : 'Por mercado'}
                nota={
                  lojas.melhor
                    ? `Teve o menor preço em ${lojas.melhor.ganhou} de ${lojas.melhor.n} produtos que a casa comprou em mais de um mercado, nos últimos 6 meses. O total da compra não entra na conta, porque cada ida leva coisas diferentes.`
                    : lojas.produtos
                      ? `Por enquanto, ${lojas.produtos === 1 ? '1 produto foi comprado' : `${lojas.produtos} produtos foram comprados`} em mais de um mercado. A partir de ${MIN_PRODUTOS_LOJA}, o app mostra onde sai mais barato.`
                      : 'Quando o mesmo produto for comprado em mercados diferentes, o app mostra aqui onde ele sai mais barato.'
                }>
                {lojas.linhas.map((o, i) => (
                  <Linha
                    key={o.k}
                    titulo={o.nome}
                    detalhe={o.n ? `Menor preço em ${o.ganhou} de ${o.n}` : `${o.idas} ${o.idas === 1 ? 'compra' : 'compras'}`}
                    valor={o.pct == null ? 'sem produto em comum' : !lojas.melhor ? undefined : i === 0 ? 'mais barato' : o.pct < 0.05 ? 'mesmo preço' : `${o.pct.toFixed(1).replace('.', ',')}% mais caro`}
                  />
                ))}
              </Grupo>
              </PreviaPlus>
            ) : null}
            {/* nomes que parecem o mesmo produto: Juntar faz o menos usado virar o outro (histórico, lista e frequentes) */}
            {!busca && parecidos.length ? (
              <Grupo rotulo="Parece o mesmo produto?" nota="Juntando, o nome menos usado passa a ser o outro no histórico, na lista e nos frequentes, e os preços se comparam.">
                {parecidos.map(x => (
                  <View key={x.par} className="gap-2 px-4 py-3">
                    <Texto>{`${x.de.titulo} e ${x.para.titulo}`}</Texto>
                    <View className="flex-row gap-2">
                      <Botao
                        titulo="Juntar"
                        pequeno
                        onPress={() => setJuntar({ de: x.de.titulo, para: x.para.titulo })}
                      />
                      <Botao
                        titulo="Não"
                        tipo="contorno"
                        pequeno
                        onPress={() => {
                          const l = [...nao, x.par].slice(-200);
                          setNao(l);
                          void gravar('homya-juntar-nao', l);
                        }}
                      />
                    </View>
                  </View>
                ))}
              </Grupo>
            ) : null}
            <Campo rotulo="Buscar produto" value={busca} onChangeText={setBusca} placeholder="Produto, marca ou mercado" returnKeyType="search" autoCapitalize="none" />
            {lista.length ? (
              <Grupo rotulo={busca ? n(lista.length, 'produto', 'produtos') : 'Mais comprados'}>
                {lista.slice(0, 80).map(p => {
                  const s = serieDe(p, porMedida(p.vezes[0].preco, p.vezes[0].qtd).ck), dir = direcaoDoPreco(p);
                  return (
                    <Linha
                      key={p.chave}
                      titulo={p.titulo}
                      detalhe={s.pacote ?? n(p.vezes.length, 'compra', 'compras')}
                      valor={`${brl(s.ultimo)}${s.suf}${dir && !graficos ? (dir < 0 ? ' ↓' : ' ↑') : ''}`}
                      rotuloAcessivel={`${p.titulo}, ${brl(s.ultimo)}${s.suf}${dir ? (dir < 0 ? ', baixou' : ', subiu') : ''}`}
                      aoTocar={() => router.push({ pathname: '/compras/produto/[k]', params: { k: p.chave } })}
                    />
                  );
                })}
              </Grupo>
            ) : (
              <Grupo>
                <Vazio
                  icone={busca ? Search : ChartLine}
                  titulo={busca ? 'Nada com esse nome' : 'Sem preços ainda'}
                  texto={busca ? 'Tente uma palavra só, como "arroz", ou a marca.' : 'Ponha os preços ao comprar (em Começar compra) e eles aparecem aqui, a cada compra.'}
                />
              </Grupo>
            )}
          </>
        )}
      </Troca>

      <Janela aberta={!!juntar} titulo="Juntar os nomes?" aoFechar={() => setJuntar(null)}>
        {juntar ? (
          <>
            <Texto className="mb-5 px-2">{`"${juntar.de}" passa a ser "${juntar.para}" para a casa toda: no histórico, na lista, nos frequentes e no código de barras, e também na sua dieta. Isso não se desfaz.`}</Texto>
            <Botao
              titulo={`Juntar em ${juntar.para}`}
              onPress={() => {
                juntarNomes(juntar.de, juntar.para);
                setJuntar(null);
                aviso(`Pronto: agora é tudo ${juntar.para}`);
              }}
            />
            <Botao titulo="Cancelar" tipo="contorno" className="mt-2" onPress={() => setJuntar(null)} />
          </>
        ) : null}
      </Janela>
    </Tela>
  );
}

