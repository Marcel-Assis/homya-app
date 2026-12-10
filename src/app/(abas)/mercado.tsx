/* Modo mercado: a lista por corredor, na ordem em que se anda no mercado, sem o menu de baixo (foco na compra).
   O círculo põe no carrinho; tocar no nome abre o preço. Embaixo, sempre à vista, o total do carrinho, a verba e Finalizar,
   que grava a compra pela mesma função do banco que o PWA usa (finish_purchase): ela aparece no Histórico dos dois.
   No fim da lista, "Pegou algo fora da lista?" põe direto no carrinho; no carrinho, − e + mudam a quantidade (e o total).
   Ao finalizar, o resumo: o que ficou mais caro ou mais barato, a economia e os pontos da ida. */
import { GrupoBolso } from '@/components/dinheiro/Bolso';
import { BOLSO_CASA } from '@/dados/regras/dinheiro';
import { useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { LARGURA_DO_CONTEUDO, useComputador } from '@/tema/largura';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Check, ChevronDown, ChevronLeft, Minus, Plus, Receipt, Store, TrendingDown, TrendingUp, Zap } from 'lucide-react-native';

import { CampoAnotar } from '@/components/compras/CampoAnotar';
import { JanelaMercado, type PagMercado } from '@/components/compras/Mercado';
import { JanelaNota } from '@/components/compras/NotaFiscal';
import { JanelaPreco } from '@/components/compras/Preco';
import { PreviaPlus, useTravas } from '@/components/eu/Plus';

import { BarraSeda, Botao, BotaoSeda, Campo, CartaoVidro, DivisorSeda, Fichas, Grupo, Icone, Janela, Linha, LinhaAgenda, LinhaItem, LinhaSeda, Segmentado, Texto, useAviso } from '@/components/ui';
import { JanelaSeda } from '@/components/ui/JanelaSeda';
import { useSeda } from '@/tema/TemaProvider';
import { ESPACO_SEDA, RAIO_SEDA } from '@/tema/seda';
import { FONTE } from '@/tema/tokens';
import { tam } from '@/tema/escala';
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
  /* no computador o modo mercado segue sem menu, com a lista e a barra do carrinho na coluna do meio (src/tema/largura.ts) */
  const computador = useComputador();
  const { width: largura } = useWindowDimensions();
  const lado = computador ? Math.max(ESPACO_SEDA[6], (largura - LARGURA_DO_CONTEUDO) / 2) : null;
  const [aberto, setAberto] = useState<ItemLista | null>(null);
  /* o check grande já pergunta o preço ("Quanto custou?"), para o item ir ao carrinho preenchido; "Pular" põe como está */
  const [pondo, setPondo] = useState<ItemLista | null>(null);
  const [escolher, setEscolher] = useState(false);
  const { cores } = useSeda();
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
  /* o previsto da compra inteira: o carrinho mais o que falta, pelo preço da última vez */
  const previsto = total + estimado + faltam.reduce((t, i) => t + (ultimo(i)?.preco ?? 0), 0);

  return (
    <View style={[m.tela, { backgroundColor: cores.fundo }]}>
      {/* o modo mercado na Seda (redesenho aprovado pelo Gus em 10/12/2026, print 3-compras): tela cheia, sem o menu e sem o campo
          da IA; no alto, Sair e o mercado; o total do carrinho em letra grande; a lista com o check grande, que pergunta o preço */}
      <ScrollView contentContainerStyle={{ paddingTop: insets.top + ESPACO_SEDA[3], paddingBottom: insets.bottom + 140, paddingHorizontal: lado ?? ESPACO_SEDA[6] }}>
        <View style={m.topo}>
          <Pressable accessibilityRole="button" accessibilityLabel="Sair do modo mercado e voltar para Compras" onPress={paraCompras} style={m.sair} hitSlop={6}>
            <ChevronLeft color={cores.texto} size={tam(20)} strokeWidth={2} />
            <Text style={[m.sairTexto, { color: cores.texto }]}>Sair</Text>
          </Pressable>
          {lojasCmp.length >= 2 ? (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={`Mercado: ${lojaAtual ?? 'escolher'}. Trocar`}
              onPress={() => setEscolher(true)}
              style={[m.loja, { borderColor: cores.borda }]}>
              <Store color={cores['texto-suave']} size={tam(16)} strokeWidth={2} />
              <Text style={[m.lojaTexto, { color: cores.texto }]} numberOfLines={1}>
                {lojaAtual ?? 'Mercado'}
              </Text>
              <ChevronDown color={cores['texto-suave']} size={tam(16)} strokeWidth={2} />
            </Pressable>
          ) : null}
        </View>
        {/* quanto está no carrinho e quanto falta, à vista no alto (heurística 1): no mercado a pergunta é "falta muito?" */}
        <View accessibilityLiveRegion="polite" style={m.cabeca}>
          <Text style={[m.total, { color: cores.texto }]}>{estimado ? `~${brl(total + estimado)}` : brl(total)}</Text>
          <Text style={[m.pequeno, { color: cores['texto-suave'] }]}>
            {[
              'no carrinho',
              carrinho.length + faltam.length ? `${carrinho.length} de ${n(carrinho.length + faltam.length, 'item', 'itens')}` : null,
              previsto ? `previsto ~${brl(Math.round(previsto)).replace(/,00$/, '')}` : null,
            ]
              .filter(Boolean)
              .join(' · ')}
          </Text>
          {carrinho.length + faltam.length ? (
            <View style={m.barra}>
              <BarraSeda parte={carrinho.length / (carrinho.length + faltam.length)} rotulo={`${carrinho.length} de ${carrinho.length + faltam.length} itens no carrinho`} />
            </View>
          ) : null}
        </View>
        {grupos.length ? (
          <View>
            {grupos.flatMap(g => [
              <Text key={'s' + g.secao.id} style={[m.grupo, { color: cores['texto-suave'] }]}>
                {g.secao.nome.toUpperCase()}
              </Text>,
              ...g.itens.map(i => {
                const u = ultimo(i);
                return (
                  <LinhaAgenda
                    key={i.id}
                    semana=""
                    dia=""
                    semData
                    grande
                    categoria="cat-compras"
                    nome={i.title}
                    detalhe={[i.quantity ?? '', u ? `${brl(u.preco)}${naLoja(i) ? ' aqui' : ''}${i.quantity ? '' : ' da última vez'}` : ''].filter(Boolean).join(' · ') || undefined}
                    feito={false}
                    aoMarcar={() => setPondo(i)}
                    aoTocar={() => setAberto(i)}
                    rotuloTocar={`Preço de ${i.title}`}
                  />
                );
              }),
            ])}
          </View>
        ) : (
          <Text style={[m.vazio, { color: cores['texto-suave'] }]}>{carrinho.length ? 'Tudo no carrinho. Confira os preços e toque em Finalizar.' : 'Lista vazia. Anote o que precisa em Compras.'}</Text>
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
      </ScrollView>

      {/* a barra do carrinho, sempre à vista: total, verba e Finalizar */}
      <View style={[m.barraBaixo, lado != null && { paddingHorizontal: lado }, { paddingBottom: insets.bottom + 12, backgroundColor: cores.superficie, borderTopColor: cores.borda }]}>
        <View style={m.barraLinha}>
          {/* tocar no total abre a verba (e o "só nesta ida") */}
          <Pressable accessibilityRole="button" accessibilityHint="Abre o limite do mercado" onPress={() => setPag('verba')} style={m.flex}>
            <Text style={[m.barraTotal, { color: cores.texto }]} accessibilityLiveRegion="polite">
              {estimado ? `~${brl(total + estimado)}` : brl(total)}
            </Text>
            <Text style={[m.pequeno, { color: verba && verba.sobra < 0 ? cores.erro : cores['texto-suave'] }]} numberOfLines={2}>
              {fraseVerba(verba) ?? (carrinho.length ? `${n(carrinho.length, 'item', 'itens')} no carrinho${semPreco ? `, ${semPreco} sem preço de hoje${semNada ? ` (${semNada} fora do total)` : ''}` : ''}` : 'Carrinho vazio')}
            </Text>
          </Pressable>
          <View style={m.finalizar}>
            <BotaoSeda titulo="Finalizar" disabled={!carrinho.length} onPress={() => setFinalizando(true)} />
          </View>
        </View>
      </View>

      <JanelaPreco rapido item={pondo ? (dados.compras.find(i => i.id === pondo.id) ?? null) : null} aoFechar={() => setPondo(null)} />
      <JanelaSeda aberta={escolher} titulo="Em qual mercado" aoFechar={() => setEscolher(false)}>
        <CartaoVidro solido>
          {[...lojasCmp.map(l => l.nome), ...(lojaAtual && !lojasCmp.some(l => l.k === chaveLoja(lojaAtual)) ? [lojaAtual] : [])].map((x, i) => (
            <View key={x}>
              {i ? <DivisorSeda /> : null}
              <LinhaSeda icone={x === lojaAtual ? Check : Store} titulo={x} aoTocar={() => (setLojaAqui(x), setEscolher(false))} rotulo={`${x}${x === lojaAtual ? ', escolhido' : ''}`} />
            </View>
          ))}
        </CartaoVidro>
      </JanelaSeda>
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

const m = StyleSheet.create({
  tela: { flex: 1 },
  flex: { flex: 1 },
  topo: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', minHeight: ESPACO_SEDA.toque },
  sair: { flexDirection: 'row', alignItems: 'center', gap: tam(2), minHeight: ESPACO_SEDA.toque, paddingRight: ESPACO_SEDA[3] },
  sairTexto: { fontSize: tam(16), fontFamily: FONTE.regular },
  loja: { flexDirection: 'row', alignItems: 'center', gap: tam(6), minHeight: ESPACO_SEDA.toque, maxWidth: '62%', paddingHorizontal: ESPACO_SEDA[3], borderRadius: RAIO_SEDA.pilula, borderWidth: 1 },
  lojaTexto: { flexShrink: 1, fontSize: tam(15), fontFamily: FONTE.regular },
  cabeca: { marginTop: ESPACO_SEDA[4], marginBottom: ESPACO_SEDA[3] },
  total: { fontSize: tam(42), lineHeight: tam(50), letterSpacing: -tam(1), fontFamily: FONTE.regular, fontVariant: ['tabular-nums'] },
  pequeno: { fontSize: tam(14), lineHeight: tam(20), fontFamily: FONTE.regular },
  barra: { marginTop: ESPACO_SEDA[3] },
  grupo: { fontSize: tam(12), letterSpacing: tam(1.6), fontFamily: FONTE.regular, marginTop: ESPACO_SEDA[4], marginBottom: tam(2) },
  vazio: { fontSize: tam(16), lineHeight: tam(22), fontFamily: FONTE.regular, paddingVertical: ESPACO_SEDA[4] },
  barraBaixo: { position: 'absolute', left: 0, right: 0, bottom: 0, borderTopWidth: StyleSheet.hairlineWidth, paddingHorizontal: ESPACO_SEDA[4], paddingTop: ESPACO_SEDA[3] },
  barraLinha: { flexDirection: 'row', alignItems: 'center', gap: ESPACO_SEDA[3] },
  barraTotal: { fontSize: tam(22), fontFamily: FONTE.media, fontVariant: ['tabular-nums'] },
  finalizar: { width: tam(140), flexDirection: 'row' },
});
