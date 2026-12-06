/* Modo mercado: a lista por corredor, na ordem em que se anda no mercado, sem o menu de baixo (foco na compra).
   O círculo põe no carrinho; tocar no nome abre o preço. Embaixo, sempre à vista, o total do carrinho, a verba e Finalizar,
   que grava a compra pela mesma função do banco que o PWA usa (finish_purchase): ela aparece no Histórico dos dois.
   No fim da lista, "Pegou algo fora da lista?" põe direto no carrinho; no carrinho, − e + mudam a quantidade (e o total).
   Ao finalizar, o resumo: o que ficou mais caro ou mais barato, a economia e os pontos da ida. */
import { GrupoBolso } from '@/components/dinheiro/Bolso';
import { BOLSO_CASA } from '@/dados/regras/dinheiro';
import { useMemo, useState } from 'react';
import { Pressable, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Check, Minus, Plus, Receipt, ShoppingCart, TrendingDown, TrendingUp, Zap } from 'lucide-react-native';

import { CampoAnotar } from '@/components/compras/CampoAnotar';
import { JanelaMercado, type PagMercado } from '@/components/compras/Mercado';
import { JanelaNota } from '@/components/compras/NotaFiscal';
import { JanelaPreco } from '@/components/compras/Preco';
import { PreviaPlus, useTravas } from '@/components/eu/Plus';

import { AbasSeda, Barra, Botao, Campo, Fichas, Grupo, Icone, Janela, Linha, LinhaItem, SecaoDoGrupo, Segmentado, Texto, Vazio, useAviso } from '@/components/ui';
import { Tela } from '@/components/ui/Tela';
import { useCompras } from '@/dados/compras';
import { useDados } from '@/dados/dados';
import { chaveProduto } from '@/dados/regras/anotar';
import { useLimiteIda } from '@/dados/mercado';
import { useJogo } from '@/dados/pontos';
import { chaveDoMercado, chaveLoja, lojasParaComparar, precosPorLoja, fraseVerba, lojasDasCompras, passoNoCarrinho, porSecao, resumoDaCompra, sugestoesAoDigitar, type Compra, sequenciaDasSecoes, sobraDaIda, sobraDaVerba, totalCarrinho, ultimosPrecos, type ItemLista } from '@/dados/regras/compras';
import { brl, hojeStr, somarDias } from '@/lib/datas';

const n = (q: number, um: string, varios: string) => `${q} ${q === 1 ? um : varios}`;

export default function Mercado() {
  const { dados } = useDados();
  const { alternar, anotarItem, precificar } = useCompras();
  const aviso = useAviso();
  const [feita, setFeita] = useState<Compra | null>(null);
  const router = useRouter();
  /* volta para a Compras de onde a pessoa entrou: o menu tira a rota repetida do caminho, e um navigate deixaria o Mercado
     vazio entre Compras e a Casa; sem histórico (aberto pelo endereço), vai direto */
  const paraCompras = () => (router.canGoBack() ? router.back() : router.navigate('/compras'));
  const insets = useSafeAreaInsets();
  const [aberto, setAberto] = useState<ItemLista | null>(null);
  const [finalizando, setFinalizando] = useState(false);
  const [pag, setPag] = useState<PagMercado | null>(null);
  const [nota, setNota] = useState<{ loja: string } | null>(null);
  const limite = useLimiteIda();

  const precos = useMemo(() => ultimosPrecos(dados.itensIdas, dados.idas), [dados.itensIdas, dados.idas]);
  /* em qual mercado (Gus 01/11): com dois mercados ou mais com preços, a pessoa escolhe no alto (Compras já manda o da capa);
     os preços da última vez e o total seguem esse mercado, e o Finalizar já vem com ele */
  const { loja: lojaDaCapa } = useLocalSearchParams<{ loja?: string }>();
  const porLoja = useMemo(() => precosPorLoja(dados.itensIdas, dados.idas, dados.precosVistos), [dados.itensIdas, dados.idas, dados.precosVistos]);
  const lojasCmp = useMemo(() => lojasParaComparar(dados.idas, porLoja, hojeStr(), dados.precosVistos), [dados.idas, porLoja, dados.precosVistos]);
  const [lojaAqui, setLojaAqui] = useState<string | null>(null);
  const lojaAtual = lojaAqui ?? lojaDaCapa ?? (lojasCmp.length >= 2 ? (lojasCmp.find(l => l.k === chaveLoja(dados.mercado.loja))?.nome ?? lojasCmp[0].nome) : null);
  const naLoja = (i: ItemLista) => (lojaAtual ? porLoja.get(chaveLoja(lojaAtual))?.get(chaveProduto(i.title)) : undefined);
  const faltam = dados.compras.filter(i => !i.checked);
  const carrinho = dados.compras.filter(i => i.checked).sort((a, b) => String(b.checked_at ?? '').localeCompare(String(a.checked_at ?? '')));
  const seq = useMemo(() => sequenciaDasSecoes(dados.mercado.ordens, chaveDoMercado(dados.mercado.loja, dados.idas)), [dados.mercado.ordens, dados.mercado.loja, dados.idas]);
  const grupos = useMemo(() => porSecao(faltam, dados.secoes, seq), [faltam, dados.secoes, seq]);
  const total = totalCarrinho(dados.compras);
  const semPreco = carrinho.filter(i => i.price == null).length;
  const verba = limite ? sobraDaIda(limite, total) : sobraDaVerba(dados.mercado, total, dados.idas, hojeStr());
  const ultimo = (i: ItemLista) => naLoja(i) ?? precos.get(chaveProduto(i.title));
  /* o que está no carrinho sem preço entra no total pelo preço da última vez, com "~" (curadoria de 22/10, heurística 1) */
  const estimado = carrinho.reduce((s, i) => s + (i.price == null ? (ultimo(i)?.preco ?? 0) : 0), 0);
  const semNada = carrinho.filter(i => i.price == null && !ultimo(i)).length;

  return (
    <View className="flex-1 bg-background">
      <Tela titulo="No mercado" voltar={['Compras', '/compras']} direita={<View />}>
        {lojasCmp.length >= 2 ? (
          /* em qual mercado: as abas sublinhadas logo abaixo do título (Homya Seda, DEC-M-022) */
          <View className="mb-4">
            <AbasSeda
              rotulo="Em qual mercado"
              opcoes={[...lojasCmp.map(l => l.nome), ...(lojaAtual && !lojasCmp.some(l => l.k === chaveLoja(lojaAtual)) ? [lojaAtual] : [])].map(x => [x, x] as [string, string])}
              valor={lojaAtual ?? ''}
              aoMudar={setLojaAqui}
            />
          </View>
        ) : null}
        {/* quanto falta, à vista no alto (heurística 1): no mercado a pergunta é "falta muito?" */}
        {carrinho.length + faltam.length ? (
          <View className="mb-4 px-2" accessibilityLiveRegion="polite">
            <Texto estilo="detalhe" tom="suave" className="mb-2">
              {faltam.length
                ? `${carrinho.length} de ${carrinho.length + faltam.length} no carrinho · ${faltam.length === 1 ? 'falta 1' : `faltam ${faltam.length}`}`
                : 'Tudo no carrinho'}
            </Texto>
            <Barra pct={carrinho.length / (carrinho.length + faltam.length)} rotulo={`${carrinho.length} de ${carrinho.length + faltam.length} itens no carrinho`} />
          </View>
        ) : null}
        {grupos.length ? (
          <Grupo>
            {grupos.flatMap(g => [
              <SecaoDoGrupo key={'s' + g.secao.id} titulo={g.secao.nome} />,
              ...g.itens.map(i => {
                const u = ultimo(i);
                return (
                  <LinhaItem
                    key={i.id}
                    titulo={i.title}
                    detalhe={[i.quantity ?? '', u ? `${brl(u.preco)}${naLoja(i) ? ' aqui' : ''} da última vez` : '']}
                    rotuloConcluir={`Pôr ${i.title} no carrinho`}
                    aoConcluir={() => alternar(i)}
                    aoTocar={() => setAberto(i)}
                    rotuloTocar={`Preço de ${i.title}`}
                  />
                );
              }),
            ])}
          </Grupo>
        ) : (
          <Grupo>
            <Vazio icone={ShoppingCart} titulo={carrinho.length ? 'Tudo no carrinho' : 'Lista vazia'} texto={carrinho.length ? 'Confira os preços e toque em Finalizar.' : 'Anote o que precisa em Compras.'} />
          </Grupo>
        )}

        {/* pegou algo que não estava na lista: entra direto no carrinho e abre o preço */}
        <CampoAnotar
          placeholder="Pegou algo fora da lista?"
          rotulo="Pôr no carrinho um item que não estava na lista"
          sugerir={t => sugestoesAoDigitar(dados.frequentes, dados.compras, t).map(f => ({ id: f.id, titulo: f.title, qtd: f.quantity }))}
          aoAnotar={(t, q) => {
            const r = anotarItem(t, q, { carrinho: true });
            if (r.ja) {
              if (!r.ja.checked) alternar(r.ja);
              return setAberto(r.ja);
            }
            if (r.id) {
              aviso(`No carrinho: ${r.titulo}`, { desfazer: r.desfazer });
              setAberto({ id: r.id, title: r.titulo!, quantity: null, checked: true });
            }
          }}
        />

        {/* o que já está no carrinho fica no fim; tocar de novo no círculo volta para a lista */}
        {carrinho.length ? (
          <Grupo rotulo={`No carrinho · ${carrinho.length}`} nota="Toque no nome para pôr o preço.">
            {carrinho.map(i => (
              <LinhaItem
                key={i.id}
                titulo={i.title}
                detalhe={[i.quantity ?? '', i.price != null ? brl(Number(i.price)) : (p => (p ? `~${brl(p.preco)}` : 'sem preço'))(ultimo(i))]}
                controle={<Passos i={i} aoMudar={(q, p) => precificar(i, p, q)} />}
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
          <Pressable accessibilityRole="button" accessibilityHint="Abre o limite do mercado" onPress={() => setPag('verba')} className="flex-1">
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
          if (!dados.compras.some(i => i.checked)) paraCompras();
        }}
      />
      <Janela
        aberta={!!feita}
        titulo="Compra registrada"
        aoFechar={() => {
          setFeita(null);
          paraCompras();
        }}>
        {feita ? (
          <Resumo
            ida={feita}
            aoVer={() => {
              const c = feita;
              setFeita(null);
              /* a compra abre como página, por cima de Compras: o voltar leva para a lista */
              if (c) setTimeout(() => (paraCompras(), router.push({ pathname: '/compras/compra/[id]', params: { id: c.id, de: 'compras' } })), 350);
            }}
            aoFechar={() => {
              setFeita(null);
              paraCompras();
            }}
          />
        ) : null}
      </Janela>
      <Janela aberta={finalizando} titulo="Finalizar compra" aoFechar={() => setFinalizando(false)}>
        {finalizando ? (
          <Finalizar
            lojaInicial={lojaAtual}
            total={total}
            estimado={estimado}
            itens={carrinho.length}
            faltam={carrinho.filter(i => i.price == null).map(i => ({ i, ultimo: ultimo(i)?.preco ?? null }))}
            aoPreco={i => {
              setFinalizando(false);
              setTimeout(() => setAberto(i), 350);
            }}
            aoTerminar={ida => {
              setFinalizando(false);
              setTimeout(() => setFeita(ida), 350);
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
function Finalizar({ lojaInicial, total, estimado, itens, faltam, aoPreco, aoTerminar, aoNota }: { lojaInicial: string | null; total: number; estimado: number; itens: number; faltam: Falta[]; aoPreco: (i: ItemLista) => void; aoTerminar: (ida: Compra) => void; aoNota: (loja: string) => void }) {
  const { dados } = useDados();
  const { finalizar, precificar } = useCompras();
  const aviso = useAviso();
  const comUltimo = faltam.filter(f => f.ultimo != null);
  const usarUltimos = () => {
    const desfazer = comUltimo.map(f => precificar(f.i, f.ultimo));
    aviso(`${n(comUltimo.length, 'preço', 'preços')} da última vez no carrinho`, { desfazer: () => desfazer.forEach(d => d()) });
  };
  const [loja, setLoja] = useState(lojaInicial ?? dados.mercado.loja ?? dados.idas[0]?.store ?? '');
  const [quando, setQuando] = useState<'hoje' | 'ontem'>('hoje');
  const [bolso, setBolso] = useState<string>(BOLSO_CASA);
  const lojas = lojasDasCompras(dados.idas).map(l => l.nome).slice(0, 5);
  const terminar = () => {
    const ida = finalizar(loja, quando === 'hoje' ? hojeStr() : somarDias(hojeStr(), -1), bolso);
    if (!ida) return;
    aoTerminar(ida);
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
      <GrupoBolso valor={bolso} aoMudar={setBolso} className="-mt-2 mb-6" />
      <Botao titulo="Finalizar compra" onPress={terminar} />
      <Botao titulo="Tem a nota fiscal? Ler o QR" tipo="texto" icone={Receipt} className="mt-2" onPress={() => aoNota(loja)} />
      <Texto estilo="detalhe" tom="suave" className="mt-2 px-2 text-center">
        Os itens saem da lista e passam para o Histórico.
      </Texto>
    </>
  );
}

/* − e + na linha do carrinho (44 px cada): passo em un e kg, embalagem em g, ml e L; o total acompanha */
function Passos({ i, aoMudar }: { i: ItemLista; aoMudar: (q: string | null, preco: number | null) => void }) {
  const menos = passoNoCarrinho(i.quantity, i.price, -1), mais = passoNoCarrinho(i.quantity, i.price, 1);
  const botao = (r: typeof mais, ic: typeof Plus, rotulo: string) => (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${rotulo} ${i.title}`}
      accessibilityState={{ disabled: !r }}
      disabled={!r}
      onPress={() => r && aoMudar(r.quantity, r.price)}
      className={r ? 'h-11 w-11 items-center justify-center rounded-full active:bg-accent' : 'h-11 w-11 items-center justify-center rounded-full opacity-40'}>
      <Icone icone={ic} tamanho={18} />
    </Pressable>
  );
  return (
    <View className="-mr-2 flex-row items-center">
      {botao(menos, Minus, 'Menos')}
      {botao(mais, Plus, 'Mais')}
    </View>
  );
}

/* o resumo logo depois de finalizar (a compra "fresh" do PWA): o total, o que mudou de preço, a economia e os pontos */
function Resumo({ ida, aoVer, aoFechar }: { ida: Compra; aoVer: () => void; aoFechar: () => void }) {
  const { dados } = useDados();
  const { jogo } = useJogo();
  const r = resumoDaCompra(ida, dados.itensIdas, dados.idas);
  const voces = dados.membros.length > 1;
  const { graficos } = useTravas();
  return (
    <>
      <View className="mb-5 flex-row items-center gap-3 px-2">
        <View className="h-11 w-11 items-center justify-center rounded-full bg-success">
          <Icone icone={Check} tamanho={24} cor="background" />
        </View>
        <View className="flex-1">
          <Texto estilo="numero">{brl(Number(ida.total))}</Texto>
          <Texto tom="suave">{[n(ida.item_count, 'item', 'itens'), ida.store].filter(Boolean).join(' · ')}</Texto>
        </View>
      </View>
      {/* o que mudou de preço desde a última vez é análise: no Grátis, borrado, com o convite do Plus por cima (Gus, 25/10) */}
      {r.caros || r.baratos || r.economia > 0 ? (
        <PreviaPlus titulo="Veja o que mudou de preço com o Homya Plus" motivo="A comparação com a última compra é do Homya Plus.">
          <View className={graficos ? 'min-h-[180px]' : undefined}>
            <Grupo nota={r.caros || r.baratos ? 'Comparado com a última compra de cada produto, na mesma medida (kg, litro ou unidade).' : undefined}>
              {r.caros ? <Linha icone={TrendingUp} titulo={n(r.caros, 'ficou mais caro', 'ficaram mais caros')} /> : null}
              {r.baratos ? <Linha icone={TrendingDown} titulo={n(r.baratos, 'ficou mais barato', 'ficaram mais baratos')} /> : null}
              {r.economia > 0 ? <Linha icone={TrendingDown} titulo={`${voces ? 'Vocês economizaram' : 'Você economizou'} ${brl(r.economia)}`} detalhe="em relação à última vez" /> : null}
            </Grupo>
          </View>
        </PreviaPlus>
      ) : null}
      {r.semValor || jogo ? (
        <Grupo>
          {r.semValor ? <Linha icone={Receipt} titulo={n(r.semValor, 'item sem valor', 'itens sem valor')} detalhe="Dá para pôr o preço na compra" /> : null}
          {jogo ? <Linha icone={Zap} titulo={`+${r.pontos} pts`} detalhe="para o desafio da semana" /> : null}
        </Grupo>
      ) : null}
      <Botao titulo="Pronto" onPress={aoFechar} />
      <Botao titulo="Ver a compra" tipo="texto" className="mt-2" onPress={aoVer} />
    </>
  );
}
