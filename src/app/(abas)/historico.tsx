/* Histórico (Compras › Histórico e preços): as compras e os Preços numa página, como no PWA. Compras: todas as idas ao
   mercado, do mês mais recente para o mais antigo, com o que saiu em cada mês. Preços: a busca por produto, com o último preço
   pago; tocar abre cada vez que a casa comprou, com o menor preço e a média. */
import { useMemo, useState } from 'react';
import { View } from 'react-native';
import { ChartLine, Search, Store } from 'lucide-react-native';

import { JanelaCompra } from '@/components/compras/UmaCompra';
import { Campo, Grupo, Janela, Linha, Segmentado, Tela, Texto, Vazio } from '@/components/ui';
import { useDados } from '@/dados/dados';
import { produtos, type Compra, type Produto } from '@/dados/regras/compras';
import { brl, curto, diaFalado, nomeMes } from '@/lib/datas';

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
  const lista = useMemo(() => produtos(dados.itensIdas, dados.idas, busca), [dados.itensIdas, dados.idas, busca]);
  const ano = new Date().getFullYear();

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

      {aba === 'compras' ? (
        meses.length ? (
          meses.map(([m, cs]) => {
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
          })
        ) : (
          <Grupo>
            <Vazio icone={Store} titulo="Nenhuma compra ainda" texto="Finalize uma ida ao mercado e ela aparece aqui, com o que veio e quanto custou." />
          </Grupo>
        )
      ) : (
        <>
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
