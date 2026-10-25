/* Histórico (Compras › Histórico e preços): as compras e os Preços numa página, como no PWA. Compras: o cartão do mercado
   do mês (o que saiu, a comparação com o mês anterior até o mesmo dia e as barras dos últimos 4 meses), todas as idas ao
   mercado por mês e, em "Ver mais", para onde foi o dinheiro (rosca por produto ou por seção). Preços: os nomes que parecem
   o mesmo produto (Juntar), a busca por nome, marca ou mercado e os mais comprados, com ↑/↓; tocar abre o produto: último,
   menor, maior, a variação desde a primeira compra, o gráfico do preço no tempo e cada compra. */
import { useEffect, useMemo, useState } from 'react';
import { View } from 'react-native';
import { ChartLine, ChartPie, Search, Store } from 'lucide-react-native';

import { JanelaCompra } from '@/components/compras/UmaCompra';
import { Barras, Botao, Campo, Fichas, Grupo, Janela, Linha, LinhaItem, PrecoNoTempo, Rosca, Segmentado, Texto, Vazio, Troca, corDaFatia, useAviso } from '@/components/ui';
import { Tela } from '@/components/ui/Tela';
import { useCompras } from '@/dados/compras';
import { useDados } from '@/dados/dados';
import {
  MIN_PRODUTOS_LOJA, buscarProdutos, direcaoDoPreco, medidasDe, mercadoDoMes, nomesParecidos, ondeMaisBarato, paraOndeFoi, porMedida, precoPorLoja, produtos, serieDe,
  type Compra, type Produto,
} from '@/dados/regras/compras';
import { brl, curto, diaFalado, hojeStr, nomeMes } from '@/lib/datas';
import { gravar, ler } from '@/lib/guardado';
import { useTema } from '@/tema/TemaProvider';
import { degradeDe, type Cor } from '@/tema/tokens';

const n = (q: number, um: string, varios: string) => `${q} ${q === 1 ? um : varios}`;

export default function Historico() {
  const { dados } = useDados();
  const [aba, setAba] = useState<'compras' | 'precos'>('compras');
  const [busca, setBusca] = useState('');
  const [ida, setIda] = useState<Compra | null>(null);
  const [prod, setProd] = useState<Produto | null>(null);
  const meses = useMemo(() => {
    const g = new Map<string, Compra[]>();
    dados.idas.forEach(c => g.set(c.purchased_on.slice(0, 7), [...(g.get(c.purchased_on.slice(0, 7)) ?? []), c]));
    return [...g];
  }, [dados.idas]);
  const todos = useMemo(() => produtos(dados.itensIdas, dados.idas), [dados.itensIdas, dados.idas]);
  const lista = useMemo(() => buscarProdutos(todos, busca), [todos, busca]);
  const mes = useMemo(() => mercadoDoMes(dados.idas, hojeStr()), [dados.idas]);
  const [maisAberto, setMaisAberto] = useState(false);
  const [porSecao, setPorSecao] = useState<'produto' | 'secao'>('produto');
  const foi = useMemo(() => paraOndeFoi(dados.itensIdas, dados.idas, hojeStr(), porSecao === 'secao', dados.secoes), [dados.itensIdas, dados.idas, porSecao, dados.secoes]);
  const { cores } = useTema();
  const { juntarNomes } = useCompras();
  const aviso = useAviso();
  /* o "Não" dos nomes parecidos fica lembrado neste aparelho, como no PWA */
  const [nao, setNao] = useState<string[]>([]);
  useEffect(() => void ler<string[]>('homya-juntar-nao', []).then(setNao), []);
  const parecidos = useMemo(() => nomesParecidos(dados.itensIdas, nao), [dados.itensIdas, nao]);
  const ano = new Date().getFullYear();
  const lojas = useMemo(() => ondeMaisBarato(dados.idas, dados.itensIdas, hojeStr()), [dados.idas, dados.itensIdas]);
  const porLoja = useMemo(() => (prod ? precoPorLoja(prod.vezes) : []), [prod]);

  return (
    <Tela titulo="Histórico" voltar={['Compras', '/compras']}>
      <View className="mb-6">
        <Segmentado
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
            {/* o mercado do mês: o que saiu, a comparação até o mesmo dia e as barras dos últimos 4 meses (a média é dos meses fechados) */}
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
                  aviso={mes.media ? `Média por mês: ${brl(mes.media)} (a linha tracejada)` : undefined}
                  rotulo={`No mercado por mês: ${mes.barras.map(b => `${b.nome} ${brl(b.v)}`).join(', ')}`}
                />
              </View>
            </Grupo>
            {meses.map(([m, cs]) => {
              const saiu = cs.reduce((s, c) => s + Number(c.total || 0), 0), nm = nomeMes(m + '-01');
              return (
                <Grupo key={m} rotulo={`${nm[0].toUpperCase() + nm.slice(1)}${+m.slice(0, 4) !== ano ? ` de ${m.slice(0, 4)}` : ''} · ${brl(saiu)}`}>
                  {cs.map(c => (
                    <Linha
                      key={c.id}
                      icone={Store}
                      titulo={c.store || 'Mercado'}
                      detalhe={`${diaFalado(c.purchased_on)} · ${n(c.item_count, 'item', 'itens')}`}
                      valor={c.priced_count ? brl(Number(c.total)) : undefined}
                      aoTocar={() => setIda(c)}
                    />
                  ))}
                </Grupo>
              );
            })}
            {/* Ver mais (nível 3): para onde foi o dinheiro nos últimos 30 dias, por produto ou por seção */}
            {foi.total > 0 || maisAberto ? (
              <Grupo>
                <Linha icone={ChartPie} titulo={maisAberto ? 'Ver menos' : 'Ver mais'} aoTocar={() => setMaisAberto(!maisAberto)} />
              </Grupo>
            ) : null}
            {maisAberto ? (
              <Grupo brilho rotulo="Para onde foi o dinheiro · últimos 30 dias">
                <View className="gap-4 px-4 py-4">
                  <Segmentado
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
                  <LinhaItem key={f.nome} titulo={f.nome} marca={corDaFatia(cores, i, f.nome === 'Outros' && i === 5)} direita={`${brl(f.v)} · ${Math.round((f.v / foi.total) * 100)}%`} />
                ))}
              </Grupo>
            ) : null}
            </>
          ) : (
            <Grupo>
              <Vazio icone={Store} titulo="Nenhuma compra ainda" texto="Finalize uma ida ao mercado e ela aparece aqui, com o que veio e quanto custou." />
            </Grupo>
          )
        ) : (
          <>
            {/* onde sai mais barato: só os produtos comprados em dois mercados ou mais, pelo último preço, na mesma medida */}
            {!busca && lojas.linhas.length >= 2 ? (
              <Grupo
                rotulo={lojas.melhor ? `Onde sai mais barato: ${lojas.melhor.nome}` : 'Por mercado'}
                nota={
                  lojas.melhor
                    ? `Teve o menor preço em ${lojas.melhor.ganhou} de ${lojas.melhor.n} produtos que a casa comprou em mais de um mercado, nos últimos 6 meses. O total de cada compra não entra: cada ida leva coisas diferentes.`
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
                        onPress={() => {
                          juntarNomes(x.de.titulo, x.para.titulo);
                          aviso(`Pronto: agora é tudo ${x.para.titulo}`);
                        }}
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
                      valor={`${brl(s.ultimo)}${s.suf}${dir ? (dir < 0 ? ' ↓' : ' ↑') : ''}`}
                      rotuloAcessivel={`${p.titulo}, ${brl(s.ultimo)}${s.suf}${dir ? (dir < 0 ? ', baixou' : ', subiu') : ''}`}
                      aoTocar={() => setProd(p)}
                    />
                  );
                })}
              </Grupo>
            ) : (
              <Grupo>
                <Vazio
                  icone={busca ? Search : ChartLine}
                  titulo={busca ? 'Nada com esse nome' : 'Sem preços ainda'}
                  texto={busca ? 'Tente uma palavra só, como "arroz", ou a marca.' : 'Ponha os preços no Modo mercado e eles aparecem aqui, a cada compra.'}
                />
              </Grupo>
            )}
          </>
        )}
      </Troca>

      <JanelaCompra ida={ida} aoFechar={() => setIda(null)} />
      <Janela aberta={!!prod} titulo={prod?.titulo ?? ''} aoFechar={() => setProd(null)}>
        {prod ? <DoProduto prod={prod} porLoja={porLoja} /> : null}
      </Janela>
    </Tela>
  );
}

/* a página de um produto (priceDetail do PWA): a medida para comparar (com mais de uma), o último preço e a variação, o menor,
   o maior e a média, o último preço em cada mercado, o gráfico do preço no tempo e cada compra */
function DoProduto({ prod, porLoja }: { prod: Produto; porLoja: ReturnType<typeof precoPorLoja> }) {
  const medidas = medidasDe(prod);
  const [ck, setCk] = useState(medidas[0]?.ck ?? '');
  const s = serieDe(prod, medidas.some(m => m.ck === ck) ? ck : medidas[0].ck);
  const fm = (v: number) => `${brl(v)}${s.suf}`;
  const dif = (a: number, b: number) => {
    const d = Math.round((a - b) * 100) / 100;
    return Math.abs(d) < 0.005 ? 'igual' : `${d > 0 ? '+' : '−'}${brl(Math.abs(d))}${s.suf} (${String(Math.round((Math.abs(d) / b) * 1000) / 10).replace('.', ',')}%)`;
  };
  const uma = s.pontos.length === 1;
  return (
    <>
      {medidas.length > 1 ? (
        <View className="mb-4">
          <Texto estilo="detalhe" tom="suave" className="mb-2 px-2">
            Comprado em medidas diferentes. Compare por:
          </Texto>
          <Fichas rotulo="Comparar por" opcoes={medidas.map(m => [m.ck, m.nome] as [string, string])} valor={ck} aoTocar={setCk} />
        </View>
      ) : null}
      <Texto estilo="numero" className="px-2">
        {fm(s.ultimo)}
      </Texto>
      <Texto tom="suave" className="px-2">
        {`${s.pacote ?? 'último preço'}, ${diaFalado(s.pontos[s.pontos.length - 1].dia)}`}
      </Texto>
      {s.anterior != null ? (
        <Texto estilo="detalhe" tom={s.ultimo > s.anterior ? 'atrasado' : s.ultimo < s.anterior ? 'feito' : 'suave'} className="px-2">
          {`${dif(s.ultimo, s.anterior)} desde a compra anterior`}
        </Texto>
      ) : null}
      <View className="mb-5" />
      {!uma ? (
        <Grupo>
          <Linha titulo="Desde a primeira compra" valor={dif(s.ultimo, s.primeiro)} />
          <Linha titulo="Menor preço" valor={fm(s.menor)} />
          <Linha titulo="Maior preço" valor={fm(s.maior)} />
          <Linha titulo="Média" valor={fm(s.media)} />
        </Grupo>
      ) : null}
      {porLoja.length ? (
        <Grupo rotulo="Por mercado · último preço">
          {porLoja.map((r, i) => (
            <Linha
              key={r.k}
              titulo={r.loja}
              detalhe={[r.marca, curto(r.dia), i === 0 ? 'mais barato' : r.v - porLoja[0].v < 0.005 ? 'mesmo preço' : `+${brl(r.v - porLoja[0].v)}`].filter(Boolean).join(' · ')}
              valor={`${brl(r.v)}${r.suf}`}
            />
          ))}
        </Grupo>
      ) : null}
      {!uma ? (
        <Grupo brilho rotulo={`Preço no tempo · média ${fm(s.media)}`}>
          <View className="px-4 py-4">
            <PrecoNoTempo
              pontos={s.pontos.map(p => ({ dia: p.dia, v: p.v, rotulo: `${curto(p.dia)}${p.loja ? ` · ${p.loja}` : ''}: ${fm(p.v)}` }))}
              fmt={v => brl(v).replace('R$ ', '')}
              rotulo={`Preço de ${prod.titulo} ao longo do tempo: menor ${fm(s.menor)}, maior ${fm(s.maior)}, média ${fm(s.media)}`}
            />
          </View>
        </Grupo>
      ) : null}
      <Grupo rotulo={`Cada compra · ${s.pontos.length}`}>
        {s.pontos
          .slice()
          .reverse()
          .map((v, i) => (
            <Linha
              key={i}
              titulo={curto(v.dia)}
              detalhe={[v.loja, s.pacote ? null : v.qtd, v.marca].filter(Boolean).join(' · ') || undefined}
              valor={s.pacote ? `${brl(v.total)} · ${brl(v.porMedida)}${v.suf}` : `${fm(v.v)}${v.qtd ? ` · ${brl(v.total)}` : ''}`}
            />
          ))}
      </Grupo>
    </>
  );
}
