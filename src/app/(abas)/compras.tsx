/* Compras: o que comprar? Mora dentro da Casa (volta para ela). No alto, as fichas das listas (Mercado, Farmácia, Livros… e
   + para uma nova); o Mercado abre primeiro. No Mercado: a capa com quanto tem na lista, a previsão pelo último preço pago,
   a verba e o botão que leva ao mercado; logo abaixo, o campo "Anotar item" (com o código de barras); depois a lista em grade,
   na ordem do corredor; o que costuma acabar, num toque; e as últimas compras, com o Histórico e os Preços. */
import { useEffect, useMemo, useRef, useState } from 'react';
import { Pressable, ScrollView, View, useWindowDimensions } from 'react-native';
import { useRouter } from 'expo-router';
import { ChartLine, Lock, Plus, ScanBarcode, ShoppingCart, Store } from 'lucide-react-native';

import { CampoAnotar } from '@/components/compras/CampoAnotar';
import { JanelaCodigo } from '@/components/compras/CodigoDeBarras';
import { JanelaNovaLista, ListaOutra } from '@/components/compras/Outras';
import { JanelaCompra } from '@/components/compras/UmaCompra';
import { Botao, Campo, Capa, Grupo, Icone, Janela, Linha, Tela, Texto, Vazio, useAviso } from '@/components/ui';
import { IconeProduto } from '@/components/IconeProduto';
import { useCompras } from '@/dados/compras';
import { useDados } from '@/dados/dados';
import { chaveProduto } from '@/dados/regras/anotar';
import { SECOES, costumaAcabar, fraseVerba, listasOutras, previsao, secaoDe, sobraDaVerba, totalCarrinho, ultimosPrecos, type Compra, type ItemLista } from '@/dados/regras/compras';
import { brl, curto, diaFalado, hojeStr } from '@/lib/datas';
import { cn } from '@/lib/cn';

const n = (q: number, um: string, varios: string) => `${q} ${q === 1 ? um : varios}`;

export default function Compras() {
  const { dados } = useDados();
  const [atual, setAtual] = useState<string | null>(null); // null: o Mercado
  const [nova, setNova] = useState(false);
  const listas = listasOutras(dados.outros);
  const aberta = atual && listas.includes(atual) ? atual : null;
  const ficha = (sel: boolean, rotulo: string, aoTocar: () => void, conteudo: React.ReactNode, n = 0) => (
    <Pressable
      key={rotulo}
      accessibilityRole="tab"
      accessibilityState={{ selected: sel }}
      accessibilityLabel={n ? `${rotulo}: ${n} para comprar` : rotulo}
      onPress={aoTocar}
      className={cn('min-h-[40px] flex-row items-center gap-1.5 rounded-full border px-4', sel ? 'border-primary bg-primary' : 'border-border bg-card active:bg-accent')}>
      {conteudo}
    </Pressable>
  );
  const nome = (sel: boolean, t: string) => (
    <Texto estilo="detalhe" className={cn(sel ? 'font-semi text-primary-foreground' : 'font-media')}>
      {t}
    </Texto>
  );

  return (
    <Tela titulo="Compras" voltar={['Casa', '/casa']}>
      {/* as listas: Mercado, cada outra lista e + para uma nova (filtro da zona 3, botões pequenos) */}
      <ScrollView horizontal showsHorizontalScrollIndicator={false} className="-mx-4 mb-4" contentContainerClassName="gap-2 px-4" accessibilityRole="tablist">
        {ficha(!aberta, 'Mercado', () => setAtual(null), nome(!aberta, 'Mercado'))}
        {listas.map(l => {
          const sel = aberta === l, priv = dados.outros.some(o => o.list === l && o.private);
          return ficha(sel, l, () => setAtual(l), (
            <>
              {priv ? <Icone icone={Lock} tamanho={13} cor={sel ? 'primary-foreground' : 'foreground'} /> : null}
              {nome(sel, l)}
            </>
          ), dados.outros.filter(o => o.list === l && !o.done).length);
        })}
        {ficha(false, 'Nova lista', () => setNova(true), <Icone icone={Plus} tamanho={18} />)}
      </ScrollView>

      {aberta ? <ListaOutra key={aberta} lista={aberta} /> : <ListaMercado />}

      <JanelaNovaLista
        aberta={nova}
        aoFechar={() => setNova(false)}
        aoCriar={l => {
          setNova(false);
          setAtual(l);
        }}
      />
    </Tela>
  );
}

function ListaMercado() {
  const { dados, carregando } = useDados();
  const { anotarItem } = useCompras();
  const aviso = useAviso();
  const router = useRouter();
  const { width } = useWindowDimensions();
  const [aberto, setAberto] = useState<ItemLista | null>(null);
  const [ida, setIda] = useState<Compra | null>(null);
  const [codigo, setCodigo] = useState(false);

  const lista = useMemo(
    () => dados.compras.filter(i => !i.checked).sort((a, b) => secaoDe(a.title, dados.secoes) - secaoDe(b.title, dados.secoes)),
    [dados.compras, dados.secoes],
  );
  const noCarrinho = dados.compras.filter(i => i.checked).length;
  const precos = useMemo(() => ultimosPrecos(dados.itensIdas, dados.idas), [dados.itensIdas, dados.idas]);
  const prev = previsao(lista, precos);
  const verba = sobraDaVerba(dados.mercado, totalCarrinho(dados.compras), dados.idas, hojeStr());
  const acabar = costumaAcabar(dados.frequentes, dados.compras);
  /* a grade: 3 por linha no celular (343 px úteis no iPhone SE), 4 no tablet */
  const util = Math.min(width, 640) - 32, porLinha = util >= 480 ? 4 : 3, lado = Math.floor((util - (porLinha - 1) * 8) / porLinha);

  const anotar = (t: string, qtd?: string | null) => {
    const r = anotarItem(t, qtd);
    if (r.ja) return aviso(`${r.ja.title} já está na lista`);
    if (r.titulo) aviso(`Na lista: ${r.titulo}`, { desfazer: r.desfazer });
  };

  return (
    <>
      {/* 1. O resumo que decide: quanto tem na lista, quanto deve dar e o botão do mercado */}
      <Capa className="mb-4">
        <Texto estilo="rotulo" className="text-capa-texto opacity-75">
          Na lista
        </Texto>
        <Texto estilo="titulo" className="mt-2 font-regular text-capa-texto">
          {carregando && !dados.compras.length ? 'Abrindo a lista…' : lista.length ? n(lista.length, 'item', 'itens') : 'Nada para comprar'}
        </Texto>
        <Texto estilo="detalhe" className="mt-1 text-capa-texto opacity-80" numberOfLines={2}>
          {lista.length && prev.conhecidos
            ? `Deve dar uns ${brl(prev.total)}${prev.conhecidos < prev.de ? ` (pelo preço de ${prev.conhecidos})` : ''}`
            : lista.length
              ? 'O total aparece quando você puser os preços no mercado.'
              : 'Anote abaixo o que acabou.'}
        </Texto>
        {verba ? (
          <Texto estilo="detalhe" className="mt-1 text-capa-texto opacity-80" numberOfLines={2}>
            {fraseVerba(verba)}
          </Texto>
        ) : null}
        {lista.length || noCarrinho ? (
          <View className="mt-4 flex-row">
            <Pressable
              accessibilityRole="button"
              onPress={() => router.navigate('/mercado')}
              className="min-h-toque flex-row items-center gap-2 rounded-full bg-capa-texto px-5 active:opacity-80">
              <Icone icone={ShoppingCart} tamanho={18} cor="capa" />
              <Texto estilo="botao" className="text-capa">
                {noCarrinho ? `Continuar · ${noCarrinho} no carrinho` : 'Ir ao mercado'}
              </Texto>
            </Pressable>
          </View>
        ) : null}
      </Capa>

      {/* 2. Anotar item: escreve e Enter, sem janela; ou o código de barras */}
      <CampoAnotar
        placeholder="Anotar item: leite, arroz…"
        rotulo="Anotar item"
        aoAnotar={t => anotar(t)}
        extra={
          <Pressable accessibilityRole="button" accessibilityLabel="Ler o código de barras" onPress={() => setCodigo(true)} className="h-11 w-11 items-center justify-center rounded-full active:bg-accent">
            <Icone icone={ScanBarcode} tamanho={22} />
          </Pressable>
        }
      />

      {/* 3. A lista, em grade, na ordem do corredor */}
      {lista.length ? (
        <View className="mb-6">
          <Texto estilo="rotulo" tom="suave" className="mb-2 px-4" accessibilityRole="header">
            {`Na lista · ${lista.length}`}
          </Texto>
          <View className="flex-row flex-wrap gap-2">
            {lista.map(i => {
              const s = SECOES[secaoDe(i.title, dados.secoes)];
              return (
                <Pressable
                  key={i.id}
                  accessibilityRole="button"
                  accessibilityLabel={[i.title, i.quantity, s.nome].filter(Boolean).join(', ')}
                  onPress={() => setAberto(i)}
                  style={{ width: lado }}
                  className="min-h-[104px] justify-between rounded-lg border border-border bg-card p-3 active:bg-accent">
                  <IconeProduto titulo={i.title} escolhas={dados.secoes} />
                  <View>
                    <Texto estilo="detalhe" numberOfLines={2} className="font-media">
                      {i.title}
                    </Texto>
                    {i.quantity ? (
                      <Texto estilo="detalhe" tom="suave" numberOfLines={1}>
                        {i.quantity}
                      </Texto>
                    ) : null}
                  </View>
                </Pressable>
              );
            })}
          </View>
        </View>
      ) : !carregando ? (
        <Grupo rotulo="Na lista">
          <Vazio icone={ShoppingCart} titulo="Lista em dia" texto="Anote no campo acima o que acabou, ou toque num item que costuma acabar." />
        </Grupo>
      ) : null}

      {/* 4. Costuma acabar: os frequentes que não estão na lista, num toque */}
      {acabar.length ? (
        <View className="mb-6">
          <Texto estilo="rotulo" tom="suave" className="mb-2 px-4" accessibilityRole="header">
            Costuma acabar
          </Texto>
          <View className="flex-row flex-wrap gap-2">
            {acabar.map(f => (
              <Pressable
                key={f.id}
                accessibilityRole="button"
                accessibilityLabel={`Pôr ${f.title} na lista`}
                onPress={() => anotar(f.title, f.quantity)}
                className="min-h-toque flex-row items-center gap-1.5 rounded-full border border-border bg-card pl-3 pr-4 active:bg-accent">
                <Icone icone={Plus} tamanho={16} cor="muted-foreground" />
                <Texto estilo="detalhe">{f.title}</Texto>
              </Pressable>
            ))}
          </View>
        </View>
      ) : null}

      {/* 5. Acompanhamento: as últimas compras (o Histórico inteiro e os Preços chegam na segunda parte) */}
      {dados.idas.length ? (
        <Grupo rotulo="Últimas compras">
          {dados.idas.slice(0, 4).map(c => (
            <Linha
              key={c.id}
              icone={Store}
              titulo={c.store || 'Mercado'}
              detalhe={`${diaFalado(c.purchased_on)} · ${n(c.item_count, 'item', 'itens')}`}
              valor={c.priced_count ? brl(Number(c.total)) : undefined}
              aoTocar={() => setIda(c)}
            />
          ))}
          <Linha icone={ChartLine} titulo="Histórico e preços" aoTocar={() => router.navigate('/historico')} />
        </Grupo>
      ) : null}

      <Janela aberta={!!aberto} titulo={aberto?.title ?? ''} aoFechar={() => setAberto(null)} aoSalvar={() => setAberto(null)}>
        {aberto ? <ItemDaLista key={aberto.id} item={aberto} preco={precos.get(chaveProduto(aberto.title))} aoFechar={() => setAberto(null)} /> : null}
      </Janela>
      <JanelaCompra ida={ida} aoFechar={() => setIda(null)} />
      <JanelaCodigo aberta={codigo} aoFechar={() => setCodigo(false)} />
    </>
  );
}

/* a janela do item: o nome e a quantidade (salva ao fechar), o último preço pago e Excluir com Desfazer */
function ItemDaLista({ item, preco, aoFechar }: { item: ItemLista; preco?: { preco: number; dia: string; qtd: string | null }; aoFechar: () => void }) {
  const { dados } = useDados();
  const { mudarItem, excluir } = useCompras();
  const aviso = useAviso();
  const [titulo, setTitulo] = useState(item.title);
  const [qtd, setQtd] = useState(item.quantity ?? '');
  /* salva ao fechar (o Salvar do alto, o arrastar para baixo); excluído, não salva */
  const atual = useRef({ titulo, qtd, fora: false });
  atual.current = { ...atual.current, titulo, qtd };
  useEffect(
    () => () => {
      const { titulo: t0, qtd: q0, fora } = atual.current, t = t0.trim(), q = q0.trim() || null;
      if (!fora && t && (t !== item.title || q !== (item.quantity ?? null))) mudarItem(item, { title: t, quantity: q });
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [],
  );
  const s = SECOES[secaoDe(item.title, dados.secoes)];
  return (
    <View>
      <Campo rotulo="O quê" value={titulo} onChangeText={setTitulo} returnKeyType="done" />
      <Campo rotulo="Quanto" value={qtd} onChangeText={setQtd} placeholder="2 kg, 1 pacote, 12 un" returnKeyType="done" />
      <Grupo>
        <Linha titulo="Corredor" valor={s.nome} />
        <Linha titulo="Última vez" valor={preco ? `${brl(preco.preco)} em ${curto(preco.dia)}` : 'Sem preço ainda'} />
      </Grupo>
      <Botao
        titulo="Excluir"
        tipo="perigo"
        onPress={() => {
          atual.current.fora = true;
          aoFechar();
          aviso(`Excluído: ${item.title}`, { desfazer: excluir(item) });
        }}
      />
    </View>
  );
}
