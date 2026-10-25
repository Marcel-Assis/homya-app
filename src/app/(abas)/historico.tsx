/* Histórico (Compras › Histórico e preços): as compras e os Preços numa página, como no PWA. Compras: todas as idas ao
   mercado, do mês mais recente para o mais antigo, com o que saiu em cada mês. Preços: a busca por produto, com o último preço
   pago; tocar abre cada vez que a casa comprou, com o menor preço e a média. */
import { useMemo, useState } from 'react';
import { View } from 'react-native';
import { ChartLine, Search, Store } from 'lucide-react-native';

import { JanelaCompra } from '@/components/compras/UmaCompra';
import { Campo, Grupo, Janela, Linha, Segmentado, Texto, Vazio, Troca } from '@/components/ui';
import { Tela } from '@/components/ui/Tela';
import { LinhaPlus, useTravas } from '@/components/eu/Plus';
import { useDados } from '@/dados/dados';
import { MIN_PRODUTOS_LOJA, ondeMaisBarato, precoPorLoja, produtos, type Compra, type Produto } from '@/dados/regras/compras';
import { brl, curto, diaFalado, hojeStr, nomeMes } from '@/lib/datas';

const n = (q: number, um: string, varios: string) => `${q} ${q === 1 ? um : varios}`;

export default function Historico() {
  const { dados } = useDados();
  const [aba, setAba] = useState<'compras' | 'precos'>('compras');
  const [busca, setBusca] = useState('');
  const [ida, setIda] = useState<Compra | null>(null);
  const [prod, setProd] = useState<Produto | null>(null);
  /* no Grátis, as compras e os preços dos últimos meses (useTravas); as de antes ficam guardadas */
  const { histDesde } = useTravas();
  const idas = useMemo(() => (histDesde ? dados.idas.filter(c => c.purchased_on >= histDesde) : dados.idas), [dados.idas, histDesde]);
  const antigas = dados.idas.length - idas.length;
  const meses = useMemo(() => {
    const g = new Map<string, Compra[]>();
    idas.forEach(c => g.set(c.purchased_on.slice(0, 7), [...(g.get(c.purchased_on.slice(0, 7)) ?? []), c]));
    return [...g];
  }, [idas]);
  const lista = useMemo(() => produtos(dados.itensIdas, idas, busca), [dados.itensIdas, idas, busca]);
  const ano = new Date().getFullYear();
  const lojas = useMemo(() => ondeMaisBarato(idas, dados.itensIdas, hojeStr()), [idas, dados.itensIdas]);
  const maisAntigas = antigas ? <LinhaPlus titulo={`${n(antigas, 'compra mais antiga', 'compras mais antigas')} no Homya Plus`} motivo="O histórico além de 3 meses é do Homya Plus." /> : null;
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
              {maisAntigas}
            </>
          ) : antigas ? (
            maisAntigas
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
            <Campo rotulo="Buscar produto" value={busca} onChangeText={setBusca} placeholder="café, leite, sabão…" returnKeyType="search" autoCapitalize="none" />
            {lista.length ? (
              <Grupo rotulo={busca ? n(lista.length, 'produto', 'produtos') : 'Último preço pago'}>
                {lista.slice(0, 80).map(p => (
                  <Linha
                    key={p.chave}
                    titulo={p.titulo}
                    detalhe={[curto(p.vezes[0].dia), p.vezes[0].loja].filter(Boolean).join(' · ')}
                    valor={brl(p.vezes[0].preco)}
                    aoTocar={() => setProd(p)}
                  />
                ))}
              </Grupo>
            ) : (
              <Grupo>
                <Vazio
                  icone={busca ? Search : ChartLine}
                  titulo={busca ? 'Nada com esse nome' : 'Sem preços ainda'}
                  texto={busca ? 'Confira a escrita, ou busque pelo começo do nome, como "cafe".' : 'Ponha os preços no Modo mercado e eles aparecem aqui, a cada compra.'}
                />
              </Grupo>
            )}
          </>
        )}
      </Troca>

      <JanelaCompra ida={ida} aoFechar={() => setIda(null)} />
      <Janela aberta={!!prod} titulo={prod?.titulo ?? ''} aoFechar={() => setProd(null)}>
        {prod ? (
          <>
            <Texto estilo="numero" className="px-2">
              {brl(prod.vezes[0].preco)}
            </Texto>
            <Texto tom="suave" className="mb-5 px-2">
              {`da última vez, ${diaFalado(prod.vezes[0].dia)}${prod.vezes[0].qtd ? ` (${prod.vezes[0].qtd})` : ''}`}
            </Texto>
            {prod.vezes.length > 1 ? (
              <Grupo>
                <Linha titulo="Menor preço" valor={brl(prod.menor)} />
                <Linha titulo="Média" valor={brl(prod.media)} />
              </Grupo>
            ) : null}
            {porLoja.length ? (
              <Grupo rotulo="Por mercado · último preço">
                {porLoja.map((r, i) => (
                  <Linha
                    key={r.k}
                    titulo={r.loja}
                    detalhe={[r.marca, curto(r.dia)].filter(Boolean).join(' · ')}
                    valor={`${brl(r.v)}${r.suf}${i === 0 ? ' · mais barato' : r.v - porLoja[0].v < 0.005 ? ' · mesmo preço' : ` · +${brl(r.v - porLoja[0].v)}`}`}
                  />
                ))}
              </Grupo>
            ) : null}
            <Grupo rotulo={`Cada compra · ${prod.vezes.length}`}>
              {prod.vezes.map((v, i) => (
                <Linha key={i} titulo={curto(v.dia)} detalhe={[v.loja, v.qtd, v.marca].filter(Boolean).join(' · ') || undefined} valor={brl(v.preco)} />
              ))}
            </Grupo>
          </>
        ) : null}
      </Janela>
    </Tela>
  );
}
