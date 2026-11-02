/* Compras: o que comprar? Mora dentro da Casa (volta para ela). No alto, as fichas das listas (Mercado, Farmácia, Livros… e
   + para uma nova); o Mercado abre primeiro. No Mercado: a capa com quanto tem na lista, a previsão pelo último preço pago,
   a verba e o botão que leva ao mercado; logo abaixo, o campo "Anotar item" (com o código de barras); depois a lista em grade,
   na ordem do corredor; o que costuma acabar, num toque; e as últimas compras, com o Histórico e os Preços. */
import { PreviaDaSecao, useComoFunciona } from '@/components/previas/Previas';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { Pressable, ScrollView, Share, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { ChartLine, Check, ChevronDown, ClipboardCheck, Lightbulb, Lock, Plus, Receipt, Repeat, ScanBarcode, Settings2, Share2, ShoppingCart, Store, Trash2 } from 'lucide-react-native';

import { CampoAnotar } from '@/components/compras/CampoAnotar';
import { JanelaCodigo } from '@/components/compras/CodigoDeBarras';
import { JanelaEmCasa } from '@/components/compras/EmCasa';
import { JanelaItem } from '@/components/compras/Item';
import { JanelaMercado, type PagMercado } from '@/components/compras/Mercado';
import { JanelaNota } from '@/components/compras/NotaFiscal';
import { JanelaNovaLista } from '@/components/compras/Outras';
import { JanelaRegistrar } from '@/components/compras/Registrar';
import { useJanelaPlanos } from '@/components/eu/Plus';
import { usePerfil } from '@/dados/perfil';
import { Atalhos, Barra, Botao, Capa, Divisoria, Grupo, Icone, Janela, Linha, LinhaChave, LinhaItem, SecaoDoGrupo, Texto, useAviso } from '@/components/ui';
import { Tela } from '@/components/ui/Tela';
import { IconeProduto } from '@/components/IconeProduto';
import { useCompras } from '@/dados/compras';
import { useDados } from '@/dados/dados';
import { useLimiteIda } from '@/dados/mercado';
import { BLOCOS_COMPRAS } from '@/dados/regras/telas';
import { useTela } from '@/dados/telas';
import {
  candidatoRepetir, chaveDoMercado, chaveLoja, lojasParaComparar, precoDoItemNaLoja, precosPorLoja, previsaoNaLoja, costumaAcabar, podeAcabar, porSecao, somarQuantidade, sugestoesAoDigitar, emCasa, fraseVerba, listasOutras, posicaoDaSecao, previsao, proximaIda, quandoMercado, secaoDe,
  sequenciaDasSecoes, sobraDaIda, sobraDaVerba, textoDaLista, totalCarrinho, ultimosPrecos, type ItemLista,
} from '@/dados/regras/compras';
import { brl, hojeStr } from '@/lib/datas';
import { chaveProduto, lerQtd } from '@/dados/regras/anotar';
import { cn } from '@/lib/cn';
import { COR_DO_ASSUNTO } from '@/tema/tokens';

const n = (q: number, um: string, varios: string) => `${q} ${q === 1 ? um : varios}`;

export default function Compras() {
  const { dados } = useDados();
  const [nova, setNova] = useState(false);
  const router = useRouter();
  /* outra lista além da do mercado é do Homya Plus: no limite, o + abre os planos */
  const { cheio } = usePerfil();
  const planos = useJanelaPlanos();
  const listas = listasOutras(dados.outros);
  /* cada outra lista é uma página (/compras/lista/[k]); a ficha leva até ela */
  const abrir = (l: string) => router.push({ pathname: '/compras/lista/[k]', params: { k: l } });
  const ficha = (sel: boolean, rotulo: string, aoTocar: () => void, conteudo: React.ReactNode, n = 0) => (
    <Pressable
      key={rotulo}
      accessibilityRole="tab"
      accessibilityState={{ selected: sel }}
      accessibilityLabel={n ? `${rotulo}: ${n} para comprar` : rotulo}
      onPress={aoTocar}
      className={cn('min-h-[40px] flex-row items-center gap-1.5 rounded-full border px-4', sel ? 'border-primary bg-secondary' : 'border-border bg-card active:bg-accent')}>
      {conteudo}
    </Pressable>
  );
  const nome = (sel: boolean, t: string) => (
    <Texto estilo="detalhe" className={cn(sel ? 'font-semi text-secondary-foreground' : 'font-media')}>
      {t}
    </Texto>
  );

  const comoFunciona = useComoFunciona('compras'); // o ? do alto reabre o Como funciona
  return (
    <Tela titulo="Compras" voltar={['Casa', '/casa']} ajuda={comoFunciona.abrir}>
      <PreviaDaSecao secao="compras" controle={comoFunciona} />
      {/* as listas: Mercado, cada outra lista e + para uma nova (filtro da zona 3, botões pequenos) */}
      <ScrollView horizontal showsHorizontalScrollIndicator={false} className="-mx-4 mb-4" contentContainerClassName="gap-2 px-4" accessibilityRole="tablist">
        {ficha(true, 'Mercado', () => {}, nome(true, 'Mercado'))}
        {listas.map(l => {
          const sel = false, priv = dados.outros.some(o => o.list === l && o.private);
          return ficha(sel, l, () => abrir(l), (
            <>
              {priv ? <Icone icone={Lock} tamanho={13} cor={sel ? 'secondary-foreground' : 'foreground'} /> : null}
              {nome(sel, l)}
            </>
          ), dados.outros.filter(o => o.list === l && !o.done).length);
        })}
        {ficha(false, 'Nova lista', () => (cheio('others') ? planos.abrir('Outras listas além da do mercado são do Homya Plus. As que você já tem continuam aqui.') : setNova(true)), <Icone icone={Plus} tamanho={18} />)}
      </ScrollView>

      <ListaMercado />

      <JanelaNovaLista
        aberta={nova}
        aoFechar={() => setNova(false)}
        aoCriar={l => {
          setNova(false);
          abrir(l);
        }}
      />
      {planos.janela}
    </Tela>
  );
}

function ListaMercado() {
  const { dados, carregando } = useDados();
  const { anotarItem, anotarColada, alternar, excluir, mudarItem, repetirNaLista, naoSugerirRepetir } = useCompras();
  const aviso = useAviso();
  const router = useRouter();
  const [aberto, setAberto] = useState<ItemLista | null>(null);
  const [codigo, setCodigo] = useState(false);
  const [mercado, setMercado] = useState<PagMercado | null>(null);
  const [estoque, setEstoque] = useState(false);
  const [nota, setNota] = useState(false);
  const [registrando, setRegistrando] = useState(false);
  const [editar, setEditar] = useState(false);
  /* da busca do Anotar: abre a página do mercado da casa que a pessoa procurou */
  const { abrir } = useLocalSearchParams<{ abrir?: string }>();
  useEffect(() => {
    if (abrir === 'emcasa') setEstoque(true);
    else if (abrir === 'nota') setNota(true);
    else if (abrir === 'registrar') setRegistrando(true);
    else if (abrir === 'verba' || abrir === 'dia' || abrir === 'ordem') setMercado(abrir);
  }, [abrir]);
  const tela = useTela('compras');
  const mostra = useCallback((k: string) => tela.ligado(k, true), [tela]);

  /* a lista na ordem das seções do mercado de vocês (a do Dia do mercado, a da casa ou a do app) */
  const k = chaveDoMercado(dados.mercado.loja, dados.idas);
  const seq = useMemo(() => sequenciaDasSecoes(dados.mercado.ordens, k), [dados.mercado.ordens, k]);
  const lista = useMemo(() => {
    const r = posicaoDaSecao(seq);
    return dados.compras.filter(i => !i.checked).sort((a, b) => r(secaoDe(a.title, dados.secoes)) - r(secaoDe(b.title, dados.secoes)));
  }, [dados.compras, dados.secoes, seq]);
  const noCarrinho = dados.compras.filter(i => i.checked).length;
  const precos = useMemo(() => ultimosPrecos(dados.itensIdas, dados.idas), [dados.itensIdas, dados.idas]);
  /* preço por mercado (Gus 01/11): com dois mercados ou mais com preços, a capa troca entre os dois mais frequentes e a
     previsão usa o preço de cada um; a linha do item diz o preço ali ou onde está mais barato */
  const porLoja = useMemo(() => precosPorLoja(dados.itensIdas, dados.idas, dados.precosVistos), [dados.itensIdas, dados.idas, dados.precosVistos]);
  const lojasCmp = useMemo(() => lojasParaComparar(dados.idas, porLoja, hojeStr(), dados.precosVistos), [dados.idas, porLoja, dados.precosVistos]);
  const [lojaEscolhida, setLojaEscolhida] = useState<string | null>(null);
  const comparar = lojasCmp.length >= 2 && mostra('previsao');
  const lojaSel = comparar ? (lojasCmp.find(l => l.k === (lojaEscolhida ?? chaveLoja(dados.mercado.loja))) ?? lojasCmp[0]) : null;
  /* a previsão em cada mercado (Gus 01/11: no lugar das pílulas, uma linha que abre todos, para caber 2, 3 ou 4 mercados) */
  const prevs = useMemo(() => (comparar ? lojasCmp.map(l => ({ ...l, p: previsaoNaLoja(lista, l.k, porLoja, precos, lojasCmp) })) : []), [comparar, lojasCmp, lista, porLoja, precos]);
  const prevLoja = lojaSel ? prevs.find(x => x.k === lojaSel.k)!.p : null;
  const maisBarata = prevs.length ? [...prevs].sort((a, b) => a.p.total - b.p.total)[0] : null;
  const [escolherLoja, setEscolherLoja] = useState(false);
  const prev = prevLoja ?? previsao(lista, precos);
  const limite = useLimiteIda();
  const carrinho = totalCarrinho(dados.compras);
  const verba = mostra('verba') ? (limite ? sobraDaIda(limite, carrinho) : sobraDaVerba(dados.mercado, carrinho, dados.idas, hojeStr())) : null;
  const ida = mostra('mercado') ? proximaIda(dados.mercado, hojeStr()) : null;
  const acabando = useMemo(() => emCasa(dados.frequentes, dados.compras, dados.itensIdas, dados.idas).filter(x => x.nivel < 2 && !x.naLista).length, [dados.frequentes, dados.compras, dados.itensIdas, dados.idas]);
  const enviar = () => {
    const t = textoDaLista(dados.compras, dados.secoes, seq, dados.casa.nome || null, dados.casa.sozinho ? null : (dados.casa.convite ?? null));
    if (!t) return aviso('A lista está vazia');
    void Share.share({ message: t });
  };
  /* o que pode estar acabando (pelo ritmo das compras, e os marcados "Acabando" em Em casa) e, para completar, o que a casa
     mais compra; "há 9 dias" mostra o ritmo */
  const acabar = useMemo(() => {
    if (!mostra('sugestao')) return [];
    const ritmo = podeAcabar(dados.frequentes, dados.compras, dados.itensIdas, dados.idas, hojeStr());
    const ja = new Set(ritmo.map(r => r.chave));
    const mais = costumaAcabar(dados.frequentes, dados.compras)
      .filter(f => !ja.has(chaveProduto(f.title)))
      .map(f => ({ chave: f.id, titulo: f.title, quantidade: f.quantity, ha: null }));
    return [...ritmo, ...mais].slice(0, 6);
  }, [dados.frequentes, dados.compras, dados.itensIdas, dados.idas, mostra]);
  const acabando1 = useMemo(() => new Set(dados.frequentes.filter(f => f.stock === 1).map(f => chaveProduto(f.title))), [dados.frequentes]);
  const sugestao = useMemo(
    () => (mostra('sugestao') ? candidatoRepetir(dados.frequentes, dados.compras, dados.itensIdas, dados.idas) : null),
    [dados.frequentes, dados.compras, dados.itensIdas, dados.idas, mostra],
  );
  /* com 4 itens ou mais, a lista se divide pelas seções do mercado, cada uma com o seu título (como no PWA) */
  const grupos = useMemo(() => (lista.length >= 4 ? porSecao(lista, dados.secoes, seq) : null), [lista, dados.secoes, seq]);
  const voces = dados.membros.length > 1;

  const anotar = (t: string, qtd?: string | null) => {
    /* uma lista colada (a do WhatsApp): um item por linha, sem o que já está na lista nem o que veio riscado */
    const col = anotarColada(t);
    if (col) {
      const n = col.titulos.length,
        fora = col.fora ? ` · ${col.fora} já ${col.fora === 1 ? 'estava' : 'estavam'} na lista ou ${col.fora === 1 ? 'veio riscado' : 'vieram riscados'}` : '';
      if (!n) return aviso('Esses itens já estão na lista');
      return aviso(`${n === 1 ? `Na lista: ${col.titulos[0]}` : `${n} itens na lista`}${fora}`, { desfazer: col.desfazer });
    }
    const r = anotarItem(t, qtd);
    if (r.ja) {
      /* o mesmo item já está na lista: oferece somar a quantidade (L5 do PWA) */
      const ja = r.ja, soma = somarQuantidade(ja.quantity, qtd !== undefined ? qtd : lerQtd(t).qtd);
      return aviso(`${ja.title} já está na lista${ja.quantity ? ` (${ja.quantity})` : ''}`, soma ? { alt: [`Somar: ${soma}`, () => aviso(`${ja.title}: ${soma}`, { desfazer: mudarItem(ja, { quantity: soma }) })] } : undefined);
    }
    if (r.titulo) aviso(`Na lista: ${r.titulo}`, { desfazer: r.desfazer });
  };
  const linha = (i: ItemLista) => (
    <LinhaItem
      cor={COR_DO_ASSUNTO.mercado}
      key={i.id}
      titulo={i.title}
      figura={<IconeProduto titulo={i.title} escolhas={dados.secoes} tamanho={20} />}
      detalhe={[i.quantity ?? '', lojaSel ? (p => (p.melhor ? `mais barato no ${p.melhor.nome}` : p.aqui ? `${brl(p.aqui.preco)} no ${lojaSel.nome}` : ''))(precoDoItemNaLoja(i.title, lojaSel.k, porLoja, lojasCmp)) : ''].filter(Boolean)}
      rotuloConcluir={`Pôr ${i.title} no carrinho`}
      aoConcluir={() => aviso(`No carrinho: ${i.title}`, { desfazer: alternar(i) })}
      aoTocar={() => setAberto(i)}
      rotuloTocar={`Abrir ${i.title}`}
      acoes={[{ titulo: 'Excluir', icone: Trash2, perigo: true, aoTocar: () => aviso(`${i.title} saiu da lista`, { desfazer: excluir(i) }) }]}
    />
  );
  const ordenar = { titulo: 'Ordenar', rotulo: 'Ordenar as seções na ordem do mercado', aoTocar: () => setMercado('ordem' as PagMercado) };

  return (
    <>
      {/* 1. O resumo que decide: quanto tem na lista, quanto deve dar e o botão do mercado */}
      <Capa className="mb-4">
        {/* curadoria de espaço (Gus 01/11, "a verba no topo, junto com os preços"): o previsto e a verba lado a lado, com a barra */}
        <Texto estilo="rotulo" tom="suave">
          {lista.length ? `Para comprar · ${n(lista.length, 'item', 'itens')}` : 'Para comprar'}
        </Texto>
        {lista.length && prev.conhecidos && mostra('previsao') ? (
          <View className="mt-2 flex-row items-end justify-between gap-3">
            <View className="shrink">
              <Texto estilo="numero">{`~${brl(Math.round(prev.total)).replace(/,00$/, '')}`}</Texto>
              {lojaSel ? (
                /* o mercado da previsão: toca e escolhe entre todos, com o previsto de cada um */
                <Pressable accessibilityRole="button" accessibilityLabel={`Previsto no ${lojaSel.nome}. Trocar o mercado`} onPress={() => setEscolherLoja(true)} className="min-h-toque flex-row items-center gap-1">
                  <Texto estilo="detalhe" tom="destaque" className="shrink font-media" numberOfLines={1}>
                    {`previsto no ${lojaSel.nome}`}
                  </Texto>
                  <Icone icone={ChevronDown} tamanho={16} cor="destaque" />
                </Pressable>
              ) : (
                <Texto estilo="detalhe" tom="suave" numberOfLines={1}>
                  {prev.conhecidos < prev.de ? `previsto, pelo preço de ${prev.conhecidos}` : 'previsto'}
                </Texto>
              )}
            </View>
            {verba ? (
              <Pressable accessibilityRole="button" accessibilityHint="Abre a verba do mercado" onPress={() => setMercado('verba')} className="items-end">
                <Texto estilo="titulo">{brl(verba.verba).replace(/,00$/, '')}</Texto>
                <Texto estilo="detalhe" tom="suave">
                  de verba
                </Texto>
              </Pressable>
            ) : null}
          </View>
        ) : (
          <Texto estilo="titulo" className="mt-2">
            {carregando && !dados.compras.length ? 'Abrindo a lista…' : lista.length ? 'O total aparece quando você puser os preços' : 'Lista em dia'}
          </Texto>
        )}
        {lojaSel && maisBarata && lista.length && prev.conhecidos ? (
          <Texto estilo="detalhe" tom={maisBarata.k === lojaSel.k ? 'feito' : 'suave'} numberOfLines={2}>
            {maisBarata.k === lojaSel.k
              ? `O mais barato dos ${prevs.length} mercados`
              : `Mais barato no ${maisBarata.nome}: ~${brl(Math.round(maisBarata.p.total)).replace(/,00$/, '')}`}
          </Texto>
        ) : null}
        {verba && lista.length && prev.conhecidos ? (
          <View className="mt-3">
            <Barra pct={(verba.usado + prev.total) / verba.verba} marca={verba.usado / verba.verba || null} rotulo="Previsto e já gasto, perto da verba" cor={verba.sobra - prev.total < 0 ? 'destructive' : 'primary'} />
          </View>
        ) : null}
        {verba || ida ? (
          <Texto estilo="detalhe" tom="suave" className="mt-2" numberOfLines={2}>
            {[
              verba && lista.length && prev.conhecidos
                ? verba.sobra - prev.total >= 0
                  ? `Sobram ${brl(verba.sobra - prev.total)} ${verba.ate}`
                  : `Passa ${brl(prev.total - verba.sobra)} da verba`
                : fraseVerba(verba) ?? '',
              ida ? `mercado ${quandoMercado(ida, dados.mercado.hora, hojeStr()).toLowerCase()}` : '',
            ]
              .filter(Boolean)
              .join(' · ')}
          </Texto>
        ) : null}
        {lista.length || noCarrinho ? (
          <View className="mt-4 flex-row">
            <Pressable
              accessibilityRole="button"
              onPress={() => router.navigate(lojaSel ? { pathname: '/mercado', params: { loja: lojaSel.nome } } : '/mercado')}
              className="min-h-toque flex-row items-center gap-2 rounded-full bg-primary px-5 active:opacity-80">
              <Icone icone={ShoppingCart} tamanho={18} cor="primary-foreground" />
              <Texto estilo="botao" className="text-primary-foreground">
                {noCarrinho ? `Continuar · ${noCarrinho} no carrinho` : lojaSel ? `Ir ao ${lojaSel.nome}` : 'Ir ao mercado'}
              </Texto>
            </Pressable>
          </View>
        ) : null}
      </Capa>

      {/* 2. Anotar item: escreve e Enter, sem janela; ou o código de barras */}
      <CampoAnotar
        placeholder="Anotar item: leite, arroz…"
        rotulo="Anotar item"
        colar
        aoAnotar={(t, q) => anotar(t, q)}
        sugerir={t => sugestoesAoDigitar(dados.frequentes, dados.compras, t).map(f => ({ id: f.id, titulo: f.title, qtd: f.quantity }))}
        extra={
          <Pressable accessibilityRole="button" accessibilityLabel="Ler o código de barras" onPress={() => setCodigo(true)} className="h-11 w-11 items-center justify-center rounded-full active:bg-accent">
            <Icone icone={ScanBarcode} tamanho={22} cor="destaque" />
          </Pressable>
        }
      />

      <Atalhos
        rotulo="Atalhos do mercado"
        itens={[
          { icone: ClipboardCheck, titulo: 'Registrar compra', aoTocar: () => setRegistrando(true) },
          { icone: ChartLine, titulo: 'Histórico', aoTocar: () => router.navigate('/historico') },
          { icone: Receipt, titulo: 'Nota fiscal', aoTocar: () => setNota(true) },
          ...(lista.length ? [{ icone: Share2, titulo: 'Enviar', aoTocar: enviar }] : []),
        ]}
      />

      {/* 3. A lista em linhas com o círculo (como no resto do app), na ordem do corredor; o círculo põe no carrinho */}
      {grupos ? (
        <Grupo rotulo={`Na lista · ${lista.length}`} acao={ordenar}>
          {grupos.flatMap(g => [<SecaoDoGrupo key={'s' + g.secao.id} titulo={g.secao.nome} />, ...g.itens.map(linha)])}
        </Grupo>
      ) : lista.length ? (
        <Grupo rotulo={`Na lista · ${lista.length}`}>{lista.map(linha)}</Grupo>
      ) : null}
      {/* a lista vazia: a capa já diz "Lista em dia" e ensina o campo; o cartão vazio repetia o mesmo (curadoria 01/11) */}

      {/* 4. Pode estar acabando: pelo ritmo das compras ("há 9 dias") e o que a casa mais compra, num toque */}
      {acabar.length ? (
        <View className="mb-6">
          <Divisoria titulo="Pode estar acabando" />
          <ScrollView horizontal showsHorizontalScrollIndicator={false} className="-mx-4 grow-0" contentContainerClassName="gap-2 px-4">
            {acabar.map(f => {
              const det = f.ha != null ? `há ${f.ha} dias` : acabando1.has(f.chave) ? 'acabando' : '';
              return (
                <Pressable
                  key={f.chave}
                  accessibilityRole="button"
                  accessibilityLabel={`Pôr ${f.titulo} na lista${det ? `, comprado ${det}` : ''}`}
                  onPress={() => anotar(f.titulo, f.quantidade)}
                  className="min-h-toque flex-row items-center gap-1.5 rounded-full border border-border bg-card pl-3 pr-4 active:bg-accent">
                  <Icone icone={Plus} tamanho={16} cor="muted-foreground" />
                  <Texto estilo="detalhe">{f.titulo}</Texto>
                  {det ? (
                    <Texto estilo="detalhe" tom="suave">
                      {det}
                    </Texto>
                  ) : null}
                </Pressable>
              );
            })}
          </ScrollView>
        </View>
      ) : null}

      {/* a sugestão de repetir: um produto comprado num ritmo regular, que ainda não volta sozinho */}
      {sugestao ? (
        <Grupo>
          <View className="gap-3 px-4 py-4">
            <View className="flex-row items-center gap-2">
              <Icone icone={Lightbulb} tamanho={18} cor="destaque" />
              <Texto estilo="botao">Sugestão</Texto>
            </View>
            <Texto>{`${voces ? 'Vocês compram' : 'Você compra'} ${sugestao.titulo} a cada ${sugestao.dias} dias. Quer que ele volte para a lista sozinho?`}</Texto>
            <View className="flex-row flex-wrap items-center gap-2">
              <Botao
                titulo={`Repetir a cada ${sugestao.dias} dias`}
                icone={Repeat}
                pequeno
                onPress={() => {
                  repetirNaLista(sugestao.titulo, sugestao.dias);
                  aviso(`${sugestao.titulo} volta para a lista a cada ${sugestao.dias} dias`);
                }}
              />
              <Botao titulo="Agora não" tipo="texto" pequeno onPress={() => aviso('Não vou sugerir de novo', { desfazer: naoSugerirRepetir(sugestao.titulo) })} />
            </View>
          </View>
        </Grupo>
      ) : null}

      {/* curadoria de espaço (Gus 01/11): as últimas compras e os ajustes do mercado moram em Compras › Mercado da casa */}
      <Grupo junto>
        <Linha icone={Settings2} titulo="Mercado da casa" valor={[ida ? quandoMercado(ida, dados.mercado.hora, hojeStr()) : '', acabando ? `${acabando} acabando` : ''].filter(Boolean).join(' · ') || undefined} aoTocar={() => router.push('/compras/mercado-da-casa')} />
      </Grupo>

      {/* Editar Compras: "Editar" discreto no fim, como o Editar Hoje */}
      <View className="mb-6 items-center">
        <Botao titulo="Editar" tipo="texto" pequeno onPress={() => setEditar(true)} accessibilityLabel="Editar Compras" />
      </View>
      <Janela aberta={editar} titulo="Editar Compras" aoFechar={() => setEditar(false)}>
        <Texto tom="suave" className="mb-4 px-1">
          Escolha o que aparece no seu Mercado.
        </Texto>
        <Grupo rotulo="No Mercado" nota="Só muda para você, em todos os seus aparelhos. A verba continua valendo no carrinho.">
          {BLOCOS_COMPRAS.filter(([k]) => k !== 'verba' || mostra('mercado')).map(([k, nome, padrao]) => (
            <LinhaChave key={k} titulo={nome} ligado={tela.ligado(k, padrao)} aoMudar={v => tela.trocar(k, v, padrao)} />
          ))}
        </Grupo>
        <Botao titulo="Pronto" onPress={() => setEditar(false)} />
      </Janela>

      <JanelaItem item={aberto} aoFechar={() => setAberto(null)} />
      <JanelaMercado inicio={mercado} aoFechar={() => setMercado(null)} />
      <JanelaEmCasa aberta={estoque} aoFechar={() => setEstoque(false)} aoNota={() => (setEstoque(false), setNota(true))} />
      <JanelaNota aberta={nota} aoFechar={() => setNota(false)} />
      <JanelaRegistrar aberta={registrando} aoFechar={() => setRegistrando(false)} />
      <Janela aberta={escolherLoja} titulo="Mercados" aoFechar={() => setEscolherLoja(false)}>
        <Grupo nota="Pelo último preço de cada item naquele mercado; o que nunca foi comprado lá entra pelo da última vez em qualquer lugar.">
          {prevs.map(x => (
            <Linha
              key={x.k}
              icone={x.k === lojaSel?.k ? Check : Store}
              titulo={x.nome}
              detalhe={x.p.comparados ? `${x.p.baratos} de ${x.p.comparados} mais baratos aqui` : undefined}
              valor={`~${brl(Math.round(x.p.total)).replace(/,00$/, '')}`}
              aoTocar={() => (setLojaEscolhida(x.k), setEscolherLoja(false))}
              rotuloAcessivel={`${x.nome}, ~${brl(Math.round(x.p.total))}${x.k === lojaSel?.k ? ', escolhido' : ''}`}
            />
          ))}
        </Grupo>
      </Janela>
      <JanelaCodigo aberta={codigo} aoFechar={() => setCodigo(false)} />
    </>
  );
}
