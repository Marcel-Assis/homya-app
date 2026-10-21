/* Compras: o que comprar? Mora dentro da Casa (volta para ela). No alto, a capa com quanto tem na lista, a previsão pelo
   último preço pago, a verba e o botão que leva ao mercado; logo abaixo, o campo "Anotar item" (anota sem abrir janela);
   depois a lista em grade, na ordem do corredor; o que costuma acabar, num toque; e as últimas compras. */
import { useEffect, useMemo, useRef, useState } from 'react';
import { Pressable, TextInput, View, useWindowDimensions } from 'react-native';
import { useRouter } from 'expo-router';
import { Plus, ShoppingCart, Store } from 'lucide-react-native';

import { Botao, Campo, Capa, type CampoRef, Grupo, Icone, Janela, Linha, Tela, Texto, Vazio, useAviso } from '@/components/ui';
import { useCompras } from '@/dados/compras';
import { useDados } from '@/dados/dados';
import { chaveProduto } from '@/dados/regras/anotar';
import { SECOES, costumaAcabar, emojiDe, fraseVerba, previsao, secaoDe, sobraDaVerba, totalCarrinho, ultimosPrecos, type Compra, type ItemLista } from '@/dados/regras/compras';
import { brl, curto, diaFalado, hojeStr } from '@/lib/datas';
import { useTema } from '@/tema/TemaProvider';

const n = (q: number, um: string, varios: string) => `${q} ${q === 1 ? um : varios}`;

export default function Compras() {
  const { dados, carregando } = useDados();
  const { anotarItem, repetir } = useCompras();
  const aviso = useAviso();
  const router = useRouter();
  const { cores } = useTema();
  const { width } = useWindowDimensions();
  const campo = useRef<CampoRef>(null);
  const [texto, setTexto] = useState('');
  const [aberto, setAberto] = useState<ItemLista | null>(null);
  const [ida, setIda] = useState<Compra | null>(null);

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
  const enviar = () => {
    if (!texto.trim()) return;
    anotar(texto);
    setTexto('');
    campo.current?.focus();
  };

  return (
    <Tela titulo="Compras" voltar={['Casa', '/casa']}>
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

      {/* 2. Anotar item: escreve e Enter, sem janela; o campo continua aberto para o próximo */}
      <View className="mb-6 min-h-[52px] flex-row items-center rounded-full border border-input bg-card pl-5 pr-1">
        <TextInput
          ref={campo}
          value={texto}
          onChangeText={setTexto}
          onSubmitEditing={enviar}
          submitBehavior="submit"
          returnKeyType="done"
          placeholder="Anotar item: leite, 2 kg de arroz…"
          placeholderTextColor={cores['muted-foreground']}
          accessibilityLabel="Anotar item"
          className="min-h-[50px] flex-1 font-regular text-corpo text-foreground"
        />
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Pôr na lista"
          disabled={!texto.trim()}
          onPress={enviar}
          className="h-11 w-11 items-center justify-center rounded-full bg-primary active:opacity-80 disabled:opacity-40">
          <Icone icone={Plus} tamanho={22} cor="primary-foreground" />
        </Pressable>
      </View>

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
                  <Texto className="text-[24px] leading-[30px]">{emojiDe(i.title, dados.secoes)}</Texto>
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
        </Grupo>
      ) : null}

      <Janela aberta={!!aberto} titulo={aberto?.title ?? ''} aoFechar={() => setAberto(null)} aoSalvar={() => setAberto(null)}>
        {aberto ? <ItemDaLista key={aberto.id} item={aberto} preco={precos.get(chaveProduto(aberto.title))} aoFechar={() => setAberto(null)} /> : null}
      </Janela>
      <Janela aberta={!!ida} titulo={ida ? `${ida.store || 'Mercado'}, ${curto(ida.purchased_on)}` : ''} aoFechar={() => setIda(null)}>
        {ida ? (
          <UmaCompra
            ida={ida}
            aoRepetir={() => {
              const q = repetir(ida);
              setIda(null);
              aviso(q ? `${n(q, 'item voltou', 'itens voltaram')} para a lista` : 'Tudo dessa compra já está na lista');
            }}
          />
        ) : null}
      </Janela>
    </Tela>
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
        <Linha titulo="Corredor" valor={`${s.emoji} ${s.nome}`} />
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

/* uma compra do Histórico: o que veio, com o preço, e "Repetir na lista" */
function UmaCompra({ ida, aoRepetir }: { ida: Compra; aoRepetir: () => void }) {
  const { dados } = useDados();
  const itens = dados.itensIdas.filter(i => i.purchase_id === ida.id);
  return (
    <>
      <Texto tom="suave" className="mb-4 px-4">
        {[diaFalado(ida.purchased_on), n(ida.item_count, 'item', 'itens'), ida.priced_count ? brl(Number(ida.total)) : ''].filter(Boolean).join(' · ')}
      </Texto>
      <Grupo>
        {itens.map(i => (
          <Linha key={i.id} titulo={i.title} detalhe={i.quantity ?? undefined} valor={i.price != null ? brl(Number(i.price)) : '—'} />
        ))}
      </Grupo>
      <Botao titulo="Repetir na lista" icone={Plus} onPress={aoRepetir} />
    </>
  );
}
