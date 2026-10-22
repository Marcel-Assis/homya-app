/* Modo mercado: a lista por corredor, na ordem em que se anda no mercado, sem o menu de baixo (foco na compra).
   O círculo põe no carrinho; tocar no nome abre o preço. Embaixo, sempre à vista, o total do carrinho, a verba e Finalizar,
   que grava a compra pela mesma função do banco que o PWA usa (finish_purchase): ela aparece no Histórico dos dois. */
import { useMemo, useState } from 'react';
import { Pressable, View } from 'react-native';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Receipt, ShoppingCart } from 'lucide-react-native';

import { JanelaMercado, type PagMercado } from '@/components/compras/Mercado';
import { JanelaNota } from '@/components/compras/NotaFiscal';
import { JanelaPreco } from '@/components/compras/Preco';

import { Botao, Campo, Fichas, Grupo, Janela, Linha, LinhaItem, Segmentado, Texto, Vazio, useAviso } from '@/components/ui';
import { Tela } from '@/components/ui/Tela';
import { useCompras } from '@/dados/compras';
import { useDados } from '@/dados/dados';
import { chaveProduto } from '@/dados/regras/anotar';
import { useLimiteIda } from '@/dados/mercado';
import { chaveDoMercado, fraseVerba, lojasDasCompras, porSecao, sequenciaDasSecoes, sobraDaIda, sobraDaVerba, totalCarrinho, ultimosPrecos, type ItemLista } from '@/dados/regras/compras';
import { brl, hojeStr, somarDias } from '@/lib/datas';

const n = (q: number, um: string, varios: string) => `${q} ${q === 1 ? um : varios}`;

export default function Mercado() {
  const { dados } = useDados();
  const { alternar } = useCompras();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const [aberto, setAberto] = useState<ItemLista | null>(null);
  const [finalizando, setFinalizando] = useState(false);
  const [pag, setPag] = useState<PagMercado | null>(null);
  const [nota, setNota] = useState<{ loja: string } | null>(null);
  const limite = useLimiteIda();

  const precos = useMemo(() => ultimosPrecos(dados.itensIdas, dados.idas), [dados.itensIdas, dados.idas]);
  const faltam = dados.compras.filter(i => !i.checked);
  const carrinho = dados.compras.filter(i => i.checked).sort((a, b) => String(b.checked_at ?? '').localeCompare(String(a.checked_at ?? '')));
  const seq = useMemo(() => sequenciaDasSecoes(dados.mercado.ordens, chaveDoMercado(dados.mercado.loja, dados.idas)), [dados.mercado.ordens, dados.mercado.loja, dados.idas]);
  const grupos = useMemo(() => porSecao(faltam, dados.secoes, seq), [faltam, dados.secoes, seq]);
  const total = totalCarrinho(dados.compras);
  const semPreco = carrinho.filter(i => i.price == null).length;
  const verba = limite ? sobraDaIda(limite, total) : sobraDaVerba(dados.mercado, total, dados.idas, hojeStr());
  const ultimo = (i: ItemLista) => precos.get(chaveProduto(i.title));
  /* o que está no carrinho sem preço entra no total pelo preço da última vez, com "~" (curadoria de 22/10, heurística 1) */
  const estimado = carrinho.reduce((s, i) => s + (i.price == null ? (ultimo(i)?.preco ?? 0) : 0), 0);
  const semNada = carrinho.filter(i => i.price == null && !ultimo(i)).length;

  return (
    <View className="flex-1 bg-background">
      <Tela titulo="No mercado" voltar={['Compras', '/compras']} direita={<View />}>
        {grupos.length ? (
          grupos.map(g => (
            <Grupo key={g.secao.id} rotulo={g.secao.nome}>
              {g.itens.map(i => {
                const u = ultimo(i);
                return (
                  <LinhaItem
                    key={i.id}
                    titulo={i.title}
                    detalhe={[i.quantity ?? '', u ? `${brl(u.preco)} da última vez` : '']}
                    rotuloConcluir={`Pôr ${i.title} no carrinho`}
                    aoConcluir={() => alternar(i)}
                    aoTocar={() => setAberto(i)}
                    rotuloTocar={`Preço de ${i.title}`}
                  />
                );
              })}
            </Grupo>
          ))
        ) : (
          <Grupo>
            <Vazio icone={ShoppingCart} titulo={carrinho.length ? 'Tudo no carrinho' : 'Lista vazia'} texto={carrinho.length ? 'Confira os preços e toque em Finalizar.' : 'Anote o que precisa em Compras.'} />
          </Grupo>
        )}

        {/* o que já está no carrinho fica no fim; tocar de novo no círculo volta para a lista */}
        {carrinho.length ? (
          <Grupo rotulo={`No carrinho · ${carrinho.length}`} nota="Toque no nome para pôr o preço.">
            {carrinho.map(i => (
              <LinhaItem
                key={i.id}
                titulo={i.title}
                detalhe={[i.quantity ?? '']}
                direita={i.price != null ? brl(Number(i.price)) : (p => (p ? `~${brl(p.preco)}` : 'sem preço'))(ultimo(i))}
                feito
                rotuloConcluir={`Tirar ${i.title} do carrinho`}
                aoDesmarcar={() => alternar(i)}
                aoTocar={() => setAberto(i)}
                rotuloTocar={`Preço de ${i.title}`}
              />
            ))}
          </Grupo>
        ) : null}
      </Tela>

      {/* a barra do carrinho, sempre à vista: total, verba e Finalizar */}
      <View className="absolute bottom-0 left-0 right-0 border-t border-vidro-borda bg-vidro px-4 pt-3" style={{ paddingBottom: insets.bottom + 12 }}>
        <View className="flex-row items-center gap-3">
          {/* tocar no total abre a verba (e o "só nesta ida") */}
          <Pressable accessibilityRole="button" accessibilityHint="Abre a verba do mercado" onPress={() => setPag('verba')} className="flex-1">
            <Texto estilo="titulo" accessibilityLiveRegion="polite">
              {estimado ? `~${brl(total + estimado)}` : brl(total)}
            </Texto>
            <Texto estilo="detalhe" tom={verba && verba.sobra < 0 ? 'atrasado' : 'suave'} numberOfLines={2}>
              {fraseVerba(verba) ?? (carrinho.length ? `${n(carrinho.length, 'item', 'itens')} no carrinho${semPreco ? `, ${semPreco} sem preço de hoje${semNada ? ` (${semNada} fora do total)` : ''}` : ''}` : 'Carrinho vazio')}
            </Texto>
          </Pressable>
          <Botao titulo="Finalizar" disabled={!carrinho.length} onPress={() => setFinalizando(true)} />
        </View>
      </View>

      <JanelaPreco item={aberto ? (dados.compras.find(i => i.id === aberto.id) ?? null) : null} aoFechar={() => setAberto(null)} />
      <JanelaMercado inicio={pag} aoFechar={() => setPag(null)} />
      <JanelaNota
        aberta={!!nota}
        loja={nota?.loja}
        aoFechar={() => {
          setNota(null);
          if (!dados.compras.some(i => i.checked)) router.navigate('/compras');
        }}
      />
      <Janela aberta={finalizando} titulo="Finalizar compra" aoFechar={() => setFinalizando(false)}>
        {finalizando ? (
          <Finalizar
            total={total}
            estimado={estimado}
            itens={carrinho.length}
            faltam={carrinho.filter(i => i.price == null).map(i => ({ i, ultimo: ultimo(i)?.preco ?? null }))}
            aoPreco={i => {
              setFinalizando(false);
              setTimeout(() => setAberto(i), 350);
            }}
            aoTerminar={() => {
              setFinalizando(false);
              router.navigate('/compras');
            }}
            aoNota={loja => {
              setFinalizando(false);
              setNota({ loja });
            }}
          />
        ) : null}
      </Janela>
    </View>
  );
}

/* finalizar: onde e quando; o resto (itens e preços) já está no carrinho. O total é o mesmo da barra (com "~" quando
   entra o preço da última vez); o que está sem preço de hoje aparece aqui, para pôr o preço ou usar o da última vez,
   porque a compra salva só soma os preços de hoje (como no PWA: o preço antigo não vira preço novo sem a pessoa pedir) */
type Falta = { i: ItemLista; ultimo: number | null };
function Finalizar({ total, estimado, itens, faltam, aoPreco, aoTerminar, aoNota }: { total: number; estimado: number; itens: number; faltam: Falta[]; aoPreco: (i: ItemLista) => void; aoTerminar: () => void; aoNota: (loja: string) => void }) {
  const { dados } = useDados();
  const { finalizar, precificar } = useCompras();
  const aviso = useAviso();
  const comUltimo = faltam.filter(f => f.ultimo != null);
  const usarUltimos = () => {
    const desfazer = comUltimo.map(f => precificar(f.i, f.ultimo));
    aviso(`${n(comUltimo.length, 'preço', 'preços')} da última vez no carrinho`, { desfazer: () => desfazer.forEach(d => d()) });
  };
  const [loja, setLoja] = useState(dados.mercado.loja ?? dados.idas[0]?.store ?? '');
  const [quando, setQuando] = useState<'hoje' | 'ontem'>('hoje');
  const lojas = lojasDasCompras(dados.idas).map(l => l.nome).slice(0, 5);
  const terminar = () => {
    const ida = finalizar(loja, quando === 'hoje' ? hojeStr() : somarDias(hojeStr(), -1));
    if (!ida) return;
    aoTerminar();
    aviso(`Compra salva: ${brl(ida.total)}${ida.item_count > ida.priced_count ? ` (${ida.item_count - ida.priced_count} sem preço)` : ''}, em Últimas compras`);
  };
  return (
    <>
      <Texto estilo="numero" className="px-2">
        {estimado ? `~${brl(total + estimado)}` : brl(total)}
      </Texto>
      <Texto tom="suave" className="mb-5 px-2">
        {`${n(itens, 'item', 'itens')}${faltam.length ? `, ${faltam.length} sem preço de hoje` : ''}`}
      </Texto>
      {faltam.length ? (
        <Grupo rotulo="Sem preço de hoje" nota="Sem preço, o item fica fora do total da compra. Dá para pôr depois, no Histórico.">
          {faltam.map(f => (
            <Linha key={f.i.id} titulo={f.i.title} detalhe={f.i.quantity ?? undefined} valor={f.ultimo != null ? `~${brl(f.ultimo)}` : 'sem preço'} aoTocar={() => aoPreco(f.i)} rotuloAcessivel={`Preço de ${f.i.title}`} />
          ))}
        </Grupo>
      ) : null}
      {comUltimo.length ? <Botao titulo={comUltimo.length === 1 ? 'Usar o preço da última vez' : 'Usar os preços da última vez'} tipo="texto" className="-mt-3 mb-4" onPress={usarUltimos} /> : null}
      <Campo rotulo="Onde" value={loja} onChangeText={setLoja} placeholder="Nome do mercado" returnKeyType="done" />
      {lojas.length ? <Fichas rotulo="Mercados" opcoes={lojas.map(x => [x, x] as [string, string])} valor={lojas.includes(loja) ? loja : null} aoTocar={setLoja} className="-mt-1 mb-4" /> : null}
      <View className="mb-6">
        <Segmentado
          rotulo="Quando"
          opcoes={[
            ['hoje', 'Hoje'],
            ['ontem', 'Ontem'],
          ]}
          valor={quando}
          aoMudar={setQuando}
        />
      </View>
      <Botao titulo="Finalizar compra" onPress={terminar} />
      <Botao titulo="Tem a nota fiscal? Ler o QR" tipo="texto" icone={Receipt} className="mt-2" onPress={() => aoNota(loja)} />
      <Texto estilo="detalhe" tom="suave" className="mt-2 px-2 text-center">
        Os itens saem da lista e passam para o Histórico.
      </Texto>
    </>
  );
}
