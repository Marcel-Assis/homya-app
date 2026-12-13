/* A página de um produto (priceDetail do PWA; Gus, 25/10: página com endereço, /compras/produto/[k]). A capa diz o último preço,
   onde e quando; a medida para comparar (com mais de uma) fica logo abaixo. Livre: cada compra do mês.
   Plus: a variação, o menor, o maior e a média, o último preço em cada mercado (onde está mais barato) e o gráfico do preço. */
import { useState } from 'react';
import { View } from 'react-native';

import { Capa, Fichas, Grupo, Linha, PrecoNoTempo, Texto } from '@/components/ui';
import { medidasDe, precoPorLoja, serieDe, type Produto } from '@/dados/regras/compras';
import { brl, curto, diaFalado } from '@/lib/datas';
import { LinhaPlus, PreviaPlus, useTravas } from '@/components/eu/Plus';
import { FRASE_HISTORICO } from '@/dados/regras/planos';

export function PaginaProduto({ prod }: { prod: Produto }) {
  const { graficos, histDesde: desde } = useTravas();
  const medidas = medidasDe(prod);
  const [ck, setCk] = useState(medidas[0]?.ck ?? '');
  const s = serieDe(prod, medidas.some(m => m.ck === ck) ? ck : medidas[0].ck);
  const porLoja = precoPorLoja(prod.vezes);
  const fm = (v: number) => `${brl(v)}${s.suf}`;
  const dif = (a: number, b: number) => {
    const d = Math.round((a - b) * 100) / 100;
    return Math.abs(d) < 0.005 ? 'igual' : `${d > 0 ? '+' : '−'}${brl(Math.abs(d))}${s.suf} (${String(Math.round((Math.abs(d) / b) * 1000) / 10).replace('.', ',')}%)`;
  };
  const uma = s.pontos.length === 1;
  const ultimo = s.pontos[s.pontos.length - 1];
  const vistos = s.pontos.filter(p => !desde || p.dia >= desde);
  const antigos = s.pontos.length - vistos.length;
  return (
    <>
      <Capa className="mb-4">
        <Texto estilo="rotulo" className="text-capa-texto opacity-75">
          {s.pacote ?? 'Último preço'}
        </Texto>
        <Texto estilo="titulo" className="mt-2 font-regular text-capa-texto">
          {fm(s.ultimo)}
        </Texto>
        <Texto estilo="detalhe" className="mt-1 text-capa-texto opacity-80">
          {[ultimo.loja, diaFalado(ultimo.dia)].filter(Boolean).join(', ')}
        </Texto>
      </Capa>
      {medidas.length > 1 ? (
        <View className="mb-4">
          <Texto estilo="detalhe" tom="suave" className="mb-2 px-2">
            Comprado em medidas diferentes. Compare por:
          </Texto>
          <Fichas rotulo="Comparar por" opcoes={medidas.map(m => [m.ck, m.nome] as [string, string])} valor={ck} aoTocar={setCk} />
        </View>
      ) : null}

      {/* o que quer dizer (Plus; no Grátis, borrado): a variação, menor, maior e média, por mercado e o gráfico */}
      {uma ? null : (
        <PreviaPlus titulo="Veja o preço no tempo e onde está mais barato com o Homya Plus" motivo="O gráfico do preço e a comparação entre mercados são do Homya Plus.">
          <Grupo brilho rotulo={`Preço no tempo · média ${fm(s.media)}`}>
            <View className="px-4 py-4">
              <PrecoNoTempo
                pontos={s.pontos.map(p => ({ dia: p.dia, v: p.v, rotulo: `${curto(p.dia)}${p.loja ? ` · ${p.loja}` : ''}: ${fm(p.v)}` }))}
                fmt={v => brl(v).replace('R$ ', '')}
                rotulo={`Preço de ${prod.titulo} ao longo do tempo: menor ${fm(s.menor)}, maior ${fm(s.maior)}, média ${fm(s.media)}`}
              />
            </View>
          </Grupo>
          {/* no Grátis, a prévia é só o gráfico borrado: o resto daria uma prévia longa demais, e o convite já diz o que vem */}
          {graficos ? null : (
          <>
          <Grupo>
            {s.anterior != null ? <Linha titulo="Desde a compra anterior" valor={dif(s.ultimo, s.anterior)} /> : null}
            {/* com 2 compras, a primeira é a anterior: a linha repetiria a de cima */}
            {s.anterior == null || s.anterior !== s.primeiro ? <Linha titulo="Desde a primeira compra" valor={dif(s.ultimo, s.primeiro)} /> : null}
            <Linha titulo="Menor preço" valor={fm(s.menor)} />
            <Linha titulo="Maior preço" valor={fm(s.maior)} />
          </Grupo>
          {porLoja.length > 1 ? (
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
          </>
          )}
        </PreviaPlus>
      )}

      {/* o que aconteceu (livre): cada compra do mês; as de antes no Plus */}
      {vistos.length ? (
      <Grupo rotulo={`Cada compra · ${vistos.length}`}>
        {vistos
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
      ) : null}
      {antigos ? <LinhaPlus titulo={`${antigos} ${antigos === 1 ? 'compra dos meses anteriores' : 'compras dos meses anteriores'}`} motivo={FRASE_HISTORICO} /> : null}
    </>
  );
}
