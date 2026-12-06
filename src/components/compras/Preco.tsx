/* O preço no mercado (SHEETS.price do PWA): o nome, a quantidade com − e +, o preço como na etiqueta (de cada, do kg, do litro
   ou o total, com "Tenho só o total" para trocar), o total à vista, "Mesmo preço da última" num toque e a comparação com a
   última vez. A marca e as embalagens iguais ficam em Mais opções. Pôr no carrinho (ou "Sem valor") no fim; aberto do
   carrinho, salva ao fechar ("Salvar" no alto) e tem "Devolver para a lista".
   Rápido (o check da lista de Compras, Gus 06/12/2026: "já perguntar o preço, marca, quantidade, vezes, pra já ir pro carrinho
   preenchido"): a marca e as embalagens iguais ficam à vista, sem Mais opções, e "Pular" põe no carrinho como está. */
import { useEffect, useMemo, useRef, useState } from 'react';
import { Pressable, View } from 'react-native';
import { Bookmark, Copy, Repeat } from 'lucide-react-native';

import { Botao, Campo, Fichas, Grupo, Icone, Janela, Linha, Texto, useAviso } from '@/components/ui';
import { useCompras } from '@/dados/compras';
import { useDados } from '@/dados/dados';
import { chaveProduto } from '@/dados/regras/anotar';
import {
  comparaUltimo, contaDoItem, lerMedida, lerValor, marcasDe, precoNoCampo, rotuloDoPreco, soTotalDe, textoDaMedida, totalDoItem, trocaDoPreco, ultimoNaMedida, ultimosPrecos,
  type ItemLista, type Medida,
} from '@/dados/regras/compras';
import { brl, curto } from '@/lib/datas';
import { CampoDinheiro, Pacotes, Quantidade, Rotulo, valorEscrito } from './pecas';

type Pag = 'inicio' | 'marca' | 'embalagens';

export function JanelaPreco({ item, aoFechar, rapido }: { item: ItemLista | null; aoFechar: () => void; rapido?: boolean }) {
  const [pg, setPg] = useState<Pag>('inicio');
  const salvar = useRef<() => boolean>(() => true);
  const fechar = () => {
    if (salvar.current()) {
      setPg('inicio');
      aoFechar();
    }
  };
  const titulo = pg === 'marca' ? 'Marca' : pg === 'embalagens' ? 'Embalagens iguais' : item?.checked ? 'Item no carrinho' : 'Pôr no carrinho';
  return (
    <Janela aberta={!!item} titulo={titulo} aoFechar={fechar} aoSalvar={item?.checked && pg === 'inicio' ? fechar : undefined} aoVoltar={pg === 'inicio' ? undefined : () => setPg('inicio')}>
      {item ? <Preco key={item.id} item={item} rapido={rapido} pg={pg} setPg={setPg} salvar={salvar} aoFechar={() => (setPg('inicio'), aoFechar())} /> : null}
    </Janela>
  );
}

function Preco({ item, rapido, pg, setPg, salvar, aoFechar }: { item: ItemLista; rapido?: boolean; pg: Pag; setPg: (p: Pag) => void; salvar: React.RefObject<() => boolean>; aoFechar: () => void }) {
  const { dados } = useDados();
  const { precificar, alternar } = useCompras();
  const aviso = useAviso();
  /* no carrinho tem quantidade: sem nada, já vem 1 un */
  const m0 = useMemo(() => {
    const m = lerMedida(item.quantity);
    return m.qtd || m.unidade ? m : { qtd: '1', unidade: 'un' as const, embalagens: 1 };
  }, [item.quantity]);
  const [m, setM] = useState<Medida>(m0);
  const [soTotal, setSoTotal] = useState(() => soTotalDe(item.title, m0, dados.secoes));
  const [valor, setValor] = useState(valorEscrito(precoNoCampo(item.price, m0, soTotalDe(item.title, m0, dados.secoes))));
  const [titulo, setTitulo] = useState(item.title);
  const [marca, setMarca] = useState(item.brand ?? '');
  const [erro, setErro] = useState<{ preco?: string; titulo?: string; un?: string }>({});

  const precos = useMemo(() => ultimosPrecos(dados.itensIdas, dados.idas), [dados.itensIdas, dados.idas]);
  const ult = precos.get(chaveProduto(item.title));
  const naMedida = ultimoNaMedida(ult, m, soTotal);
  const marcas = useMemo(() => marcasDe(item.title, dados.itensIdas, dados.idas), [item.title, dados.itensIdas, dados.idas]);
  const v = lerValor(valor);
  const conta = contaDoItem(v, m, soTotal);
  const cmp = comparaUltimo(v, naMedida);
  const emb = m.unidade === 'g' || m.unidade === 'ml' || m.unidade === 'L';

  /* o que vai para o carrinho; com erro, null (a janela fica aberta e a frase aparece embaixo do campo) */
  const ler = () => {
    const t = titulo.replace(/\s+/g, ' ').trim();
    if (!t) return setErro({ titulo: 'Escreva o nome do item, como Leite.' }), null;
    if (Number.isNaN(v)) return setErro({ preco: 'Escreva o preço com vírgula, como 5,49.' }), null;
    const mm = m.qtd.trim() ? m : { ...m, qtd: '1', unidade: m.unidade || ('un' as const) };
    if (!mm.unidade && !/[^\d.,\s]/.test(mm.qtd)) return setErro({ un: 'Escolha a unidade: un, kg, g, L, ml ou pct.' }), null;
    return { t, q: textoDaMedida(mm), total: totalDoItem(v, mm, soTotal) ?? null, brand: marca.trim() || null };
  };
  const gravar = (comPreco: boolean) => {
    const r = ler();
    if (!r) return false;
    const preco = comPreco ? r.total : null;
    const mudou = preco !== (item.price ?? null) || r.q !== (item.quantity ?? null) || r.brand !== (item.brand ?? null) || r.t !== item.title;
    if (!item.checked || mudou) {
      const desfazer = precificar(item, preco, r.q, { brand: r.brand, title: r.t });
      aviso(item.checked ? 'Alterações salvas' : `No carrinho: ${r.t}`, { desfazer });
    }
    return true;
  };
  /* no carrinho, fechar (Salvar, arrastar) grava o que mudou; o novo só entra pelo botão */
  const atual = useRef(gravar);
  atual.current = gravar;
  useEffect(() => {
    salvar.current = () => (item.checked ? atual.current(true) : true);
    return () => {
      salvar.current = () => true;
    };
  }, [item.checked, salvar]);

  if (pg === 'marca')
    return (
      <>
        <Campo rotulo="Marca" value={marca} onChangeText={setMarca} placeholder="Tio João" autoCapitalize="words" maxLength={40} autoFocus returnKeyType="done" onSubmitEditing={() => setPg('inicio')} />
        {marcas.length ? <Fichas rotulo="Marcas que a casa já comprou" opcoes={marcas.map(b => [b, b] as [string, string])} valor={marcas.find(b => b.toLowerCase() === marca.trim().toLowerCase()) ?? null} aoTocar={b => setMarca(marca === b ? '' : b)} className="mb-6" /> : null}
        <Botao titulo="Pronto" onPress={() => setPg('inicio')} />
      </>
    );
  if (pg === 'embalagens')
    return (
      <>
        <Texto tom="suave" className="mb-4 px-2">
          Pegou duas ou mais iguais, como 2 × 700 g? O preço é o de uma embalagem; o app multiplica.
        </Texto>
        <Quantidade
          rotulo="Quantas embalagens"
          m={{ qtd: String(m.embalagens), unidade: 'un', embalagens: 1 }}
          aoMudar={x => setM({ ...m, embalagens: Math.max(1, Math.round(parseFloat(x.qtd.replace(',', '.')) || 1)) })}
        />
        <Botao titulo="Pronto" onPress={() => setPg('inicio')} />
      </>
    );

  return (
    <>
      <Campo rotulo="O quê" value={titulo} onChangeText={t => (setTitulo(t), setErro({}))} maxLength={80} returnKeyType="done" erro={erro.titulo} />
      <Texto estilo="detalhe" tom="suave" className="-mt-2 mb-4 px-2">
        {ult ? `Última compra: ${brl(ult.preco)}${ult.qtd ? ` (${ult.qtd})` : ''} em ${curto(ult.dia)}${naMedida?.suf ? ` · ${brl(naMedida.valor)}${naMedida.suf}` : ''}` : 'Sem preço da última vez para este item.'}
      </Texto>
      <Quantidade
        m={m}
        erro={erro.un}
        aoMudar={x => {
          setErro({});
          if (x.unidade !== m.unidade) setSoTotal(soTotalDe(item.title, x, dados.secoes));
          setM(x);
        }}
      />
      <View className="flex-row items-center justify-between">
        <Rotulo>{rotuloDoPreco(m, soTotal)}</Rotulo>
        {m.unidade && m.unidade !== 'un' && m.unidade !== 'pct' ? (
          <Pressable accessibilityRole="button" onPress={() => setSoTotal(x => !x)} className="mb-1 min-h-toque justify-center px-2">
            <Texto estilo="detalhe" className="font-semi">
              {trocaDoPreco(m, soTotal)}
            </Texto>
          </Pressable>
        ) : null}
      </View>
      <CampoDinheiro semRotulo rotulo={rotuloDoPreco(m, soTotal)} valor={valor} aoMudar={x => (setValor(x), setErro({}))} erro={erro.preco} placeholder={naMedida ? valorEscrito(naMedida.valor) : '0,00'} aoEnviar={() => gravar(true) && aoFechar()} />
      {!valor.trim() && naMedida && naMedida.valor > 0 ? (
        <Pressable
          accessibilityRole="button"
          onPress={() => setValor(valorEscrito(naMedida.valor))}
          className="-mt-1 mb-4 min-h-toque flex-row items-center gap-2 self-start rounded-full border border-border bg-card px-4 active:bg-accent">
          <Icone icone={Repeat} tamanho={16} cor="destaque" />
          <Texto estilo="detalhe">{`Mesmo preço da última: ${brl(naMedida.valor)}${naMedida.suf}`}</Texto>
        </Pressable>
      ) : null}
      {conta || cmp ? (
        <View className="-mt-1 mb-5 gap-1 px-2" accessibilityLiveRegion="polite">
          {conta ? (
            <Texto estilo="detalhe">
              {`${conta.conta} · `}
              <Texto estilo="detalhe" className="font-semi">{`Total ${brl(conta.total)}`}</Texto>
            </Texto>
          ) : null}
          {cmp ? (
            <Texto estilo="detalhe" tom={cmp.tom}>
              {cmp.frase}
            </Texto>
          ) : null}
        </View>
      ) : null}
      {rapido ? (
        <>
          <Campo rotulo="Marca (se quiser)" value={marca} onChangeText={setMarca} placeholder={marcas[0] ?? 'Tio João'} autoCapitalize="words" maxLength={40} returnKeyType="done" />
          {marcas.length ? <Fichas rotulo="Marcas que a casa já comprou" opcoes={marcas.map(b => [b, b] as [string, string])} valor={marcas.find(b => b.toLowerCase() === marca.trim().toLowerCase()) ?? null} aoTocar={b => setMarca(marca === b ? '' : b)} className="-mt-2 mb-4" /> : null}
          {emb ? <Pacotes rotulo="Embalagens iguais" n={m.embalagens} aoMudar={k => setM({ ...m, embalagens: k })} /> : null}
        </>
      ) : (
        <Grupo rotulo="Mais opções">
          <Linha icone={Bookmark} titulo="Marca" valor={marca.trim() || 'Nenhuma'} aoTocar={() => setPg('marca')} />
          {emb ? <Linha icone={Copy} titulo="Embalagens iguais" valor={`× ${m.embalagens}`} aoTocar={() => setPg('embalagens')} /> : null}
        </Grupo>
      )}
      {item.checked ? (
        <Botao
          titulo="Devolver para a lista"
          tipo="texto"
          onPress={() => {
            salvar.current = () => true;
            aoFechar();
            aviso(`De volta à lista: ${item.title}`, { desfazer: alternar(item) });
          }}
        />
      ) : (
        <View className="flex-row gap-3">
          <View className="flex-1">
            {rapido ? (
              /* sem atrito: vai para o carrinho como está, sem preço nem marca */
              <Botao
                titulo="Pular"
                tipo="contorno"
                onPress={() => {
                  aoFechar();
                  aviso(`No carrinho: ${item.title}`, { desfazer: alternar(item) });
                }}
              />
            ) : (
              <Botao titulo="Sem valor" tipo="contorno" onPress={() => gravar(false) && aoFechar()} />
            )}
          </View>
          <View className="flex-1">
            <Botao titulo="Pôr no carrinho" onPress={() => gravar(true) && aoFechar()} />
          </View>
        </View>
      )}
    </>
  );
}
