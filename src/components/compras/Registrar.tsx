/* Registrar compra (Gus 01/11): a compra que a pessoa já sabe quanto foi, sem o modo mercado. Uma janela, um passo:
   "Item por item" marca o que comprou na lista (o preço vem do último daquele mercado, e o toque muda) e põe o que veio
   fora dela; "Só o total" grava quanto foi e, se quiser, tira itens da lista. Onde e quando como no Finalizar.
   Grava pela finish_purchase (useCompras().registrar) e avisa com Desfazer. */
import { GrupoBolso } from '@/components/dinheiro/Bolso';
import { BOLSO_CASA } from '@/dados/regras/dinheiro';
import { useMemo, useState } from 'react';
import { View } from 'react-native';

import { Botao, Campo, Divisoria, Fichas, Grupo, Janela, LinhaItem, Segmentado, Texto, useAviso } from '@/components/ui';
import { useCompras } from '@/dados/compras';
import { useDados } from '@/dados/dados';
import { chaveProduto, lerQtd } from '@/dados/regras/anotar';
import {
  chaveLoja, contaPacotes, ehEmbalagem, lerValor, nomesDasLojas, porSecao, precoNaQtd, precosPorLoja, somaDoRegistro, sugestoesAoDigitar, textoDaMedida, textoDosPacotes, TOTAL_DA_COMPRA, ultimosPrecos, type ItemLista,
} from '@/dados/regras/compras';
import { brl, hojeStr, somarDias } from '@/lib/datas';
import { CampoAnotar } from './CampoAnotar';
import { CampoDinheiro, Erro, Pacotes } from './pecas';

type Modo = 'itens' | 'total';
/* o que entra na compra: da lista (sid) ou de fora dela; "mexido" = a pessoa escreveu o preço (trocar o mercado não muda) */
type Marcado = { id: string; sid?: string; title: string; quantity: string | null; price: number | null; mexido?: boolean };

export function JanelaRegistrar({ aberta, aoFechar }: { aberta: boolean; aoFechar: () => void }) {
  const [preco, setPreco] = useState<Marcado | null>(null);
  const [chave, setChave] = useState(0);
  const fechar = () => {
    setPreco(null);
    setChave(k => k + 1); // a próxima vez abre limpa
    aoFechar();
  };
  return (
    <Janela aberta={aberta} titulo={preco ? preco.title : 'Registrar compra'} aoFechar={fechar} aoVoltar={preco ? () => setPreco(null) : undefined}>
      {aberta ? <Registrar key={chave} preco={preco} setPreco={setPreco} aoFechar={fechar} /> : null}
    </Janela>
  );
}

function Registrar({ preco, setPreco, aoFechar }: { preco: Marcado | null; setPreco: (m: Marcado | null) => void; aoFechar: () => void }) {
  const { dados } = useDados();
  // o bolso da compra (v172): Casa, ou o Pessoal quando a pessoa está numa lista só dela
  const [bolso, setBolso] = useState<string>(BOLSO_CASA);
  const { registrar } = useCompras();
  const aviso = useAviso();
  const [modo, setModo] = useState<Modo>('itens');
  const [loja, setLoja] = useState(dados.mercado.loja ?? dados.idas.find(c => c.store)?.store ?? '');
  const [quando, setQuando] = useState<'hoje' | 'ontem'>('hoje');
  const [marcados, setMarcados] = useState<Marcado[]>([]);
  const [fora, setFora] = useState<Marcado[]>([]);
  const [tirar, setTirar] = useState<string[]>([]);
  const [total, setTotal] = useState('');
  const [erro, setErro] = useState<{ itens?: string; total?: string }>({});

  const lojas = [...nomesDasLojas(dados.idas, dados.precosVistos).values()].slice(0, 5);
  const geral = useMemo(() => ultimosPrecos(dados.itensIdas, dados.idas), [dados.itensIdas, dados.idas]);
  const porLoja = useMemo(() => precosPorLoja(dados.itensIdas, dados.idas, dados.precosVistos), [dados.itensIdas, dados.idas, dados.precosVistos]);
  /* o preço que vem sozinho: o daquele mercado; sem ele, o da última vez em qualquer lugar, na quantidade de agora (IA-018) */
  const sugerido = (titulo: string, qtd: string | null, l = loja) => {
    const p = chaveProduto(titulo), u = porLoja.get(chaveLoja(l))?.get(p) ?? geral.get(p);
    return u ? precoNaQtd(u, qtd) : null;
  };
  const lista = useMemo(() => porSecao(dados.compras, dados.secoes).flatMap(g => g.itens), [dados.compras, dados.secoes]);
  const todos = [...marcados, ...fora];
  const soma = somaDoRegistro(todos);
  const semPreco = todos.filter(m => m.price == null).length;

  /* trocar o mercado refaz os preços que vieram sozinhos */
  const mudarLoja = (l: string) => {
    setLoja(l);
    const refaz = (ms: Marcado[]) => ms.map(m => (m.mexido ? m : { ...m, price: sugerido(m.title, m.quantity, l) }));
    setMarcados(refaz);
    setFora(refaz);
  };
  const marcar = (i: ItemLista) => {
    setErro({});
    setMarcados(ms => (ms.some(m => m.sid === i.id) ? ms.filter(m => m.sid !== i.id) : [...ms, { id: i.id, sid: i.id, title: i.title, quantity: i.quantity, price: i.price ?? sugerido(i.title, i.quantity) }]));
  };
  const abrirPreco = (i: ItemLista) => {
    const ja = marcados.find(m => m.sid === i.id);
    const m = ja ?? { id: i.id, sid: i.id, title: i.title, quantity: i.quantity, price: i.price ?? sugerido(i.title, i.quantity) };
    if (!ja) setMarcados(ms => [...ms, m]);
    setPreco(m);
  };
  const salvarPreco = (m: Marcado, v: number | null, quantity = m.quantity) => {
    const troca = (ms: Marcado[]) => ms.map(x => (x.id === m.id ? { ...x, price: v, quantity, mexido: true } : x));
    setMarcados(troca);
    setFora(troca);
    setPreco(null);
  };

  const terminar = () => {
    const dia = quando === 'hoje' ? hojeStr() : somarDias(hojeStr(), -1);
    let its: { sid?: string; title: string; quantity: string | null; price: number | null }[];
    if (modo === 'itens') {
      if (!todos.length) return setErro({ itens: 'Marque o que você comprou, ou escreva em "Comprou algo fora da lista?".' });
      its = todos.map(({ sid, title, quantity, price }) => ({ sid, title, quantity, price }));
    } else {
      const v = lerValor(total);
      if (v == null || Number.isNaN(v) || v <= 0) return setErro({ total: 'Escreva quanto foi a compra, como 230,00.' });
      const saem = dados.compras.filter(i => tirar.includes(i.id));
      its = [{ title: TOTAL_DA_COMPRA, quantity: null, price: v }, ...saem.map(i => ({ sid: i.id, title: i.title, quantity: i.quantity, price: null }))];
    }
    const r = registrar(loja, dia, its, bolso);
    if (!r) return;
    aoFechar();
    aviso(`Compra registrada: ${brl(Number(r.ida.total))}${r.ida.store ? ` · ${r.ida.store}` : ''}`, { desfazer: r.desfazer });
  };

  /* a página do preço de um item, dentro da janela */
  if (preco) return <PaginaPreco m={todos.find(x => x.id === preco.id) ?? preco} aoSalvar={salvarPreco} />;

  const ondeEQuando = (
    <>
      <Campo rotulo="Onde" value={loja} onChangeText={mudarLoja} placeholder="Nome do mercado" returnKeyType="done" />
      {lojas.length ? <Fichas rotulo="Mercados" opcoes={lojas.map(x => [x, x] as [string, string])} valor={lojas.includes(loja) ? loja : null} aoTocar={mudarLoja} className="-mt-1 mb-4" /> : null}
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
    </>
  );

  return (
    <>
      <View className="mb-6">
        <Segmentado
          rotulo="Como registrar"
          opcoes={[
            ['itens', 'Item por item'],
            ['total', 'Só o total'],
          ]}
          valor={modo}
          aoMudar={m => (setModo(m), setErro({}))}
        />
      </View>

      {modo === 'total' ? (
        <>
          <CampoDinheiro rotulo="Quanto foi" valor={total} aoMudar={v => (setTotal(v), setErro({}))} erro={erro.total} aoEnviar={terminar} />
          {ondeEQuando}
          {lista.length ? (
            <View className="mb-6">
              <Divisoria titulo="Tirar da lista (opcional)" />
              <Fichas<string>
                rotulo="Itens comprados"
                opcoes={lista.map(i => [i.id, i.title] as [string, string])}
                valores={tirar}
                aoTocar={id => setTirar(t => (t.includes(id) ? t.filter(x => x !== id) : [...t, id]))}
              />
              <Texto estilo="detalhe" tom="suave" className="mt-2 px-2">
                Sem o preço de cada item, a compra entra no Histórico e em Finanças pelo total.
              </Texto>
            </View>
          ) : null}
          <Botao titulo={lerValor(total) ? `Registrar ${brl(lerValor(total)!)}` : 'Registrar compra'} onPress={terminar} />
        </>
      ) : (
        <>
          {ondeEQuando}
          {lista.length ? (
            <Grupo rotulo="O que você comprou" nota={loja.trim() ? `O preço vem do ${loja.trim()} da última vez. Toque no nome para mudar.` : 'O preço vem da última vez. Toque no nome para mudar.'}>
              {lista.map(i => {
                const m = marcados.find(x => x.sid === i.id), s = m ? m.price : sugerido(i.title, i.quantity);
                return (
                  <LinhaItem
                    key={i.id}
                    titulo={i.title}
                    detalhe={i.quantity ? [i.quantity] : []}
                    direita={m ? (s != null ? brl(s) : 'sem preço') : s != null ? `~${brl(s)}` : undefined}
                    feito={!!m}
                    rotuloConcluir={m ? `Tirar ${i.title} da compra` : `Marcar ${i.title} como comprado`}
                    aoConcluir={() => marcar(i)}
                    aoDesmarcar={() => marcar(i)}
                    aoTocar={() => abrirPreco(i)}
                    rotuloTocar={`Preço de ${i.title}`}
                  />
                );
              })}
            </Grupo>
          ) : null}
          {fora.length ? (
            <Grupo rotulo="Fora da lista">
              {fora.map(m => (
                <LinhaItem
                  key={m.id}
                  titulo={m.title}
                  detalhe={m.quantity ? [m.quantity] : []}
                  direita={m.price != null ? brl(m.price) : 'sem preço'}
                  feito
                  rotuloConcluir={`Tirar ${m.title} da compra`}
                  aoDesmarcar={() => setFora(f => f.filter(x => x.id !== m.id))}
                  aoTocar={() => setPreco(m)}
                  rotuloTocar={`Preço de ${m.title}`}
                />
              ))}
            </Grupo>
          ) : null}
          <CampoAnotar
            placeholder="Comprou algo fora da lista?"
            rotulo="Pôr na compra um item que não estava na lista"
            sugerir={t => sugestoesAoDigitar(dados.frequentes, dados.compras, t).map(f => ({ id: f.id, titulo: f.title, qtd: f.quantity }))}
            aoAnotar={(t, q) => {
              const lido = lerQtd(t), titulo = lido.titulo.trim().slice(0, 80);
              if (!titulo) return;
              setErro({});
              const quantity = (q ?? lido.qtd) || null;
              const m: Marcado = { id: 'f' + Date.now(), title: titulo, quantity, price: sugerido(titulo, quantity) };
              setFora(f => [...f, m]);
              if (m.price == null) setPreco(m);
            }}
          />
          <Erro frase={erro.itens} />
          <View className="mb-4 mt-2 flex-row items-baseline justify-between px-2">
            <Texto tom="suave">{todos.length ? `${todos.length === 1 ? '1 item' : `${todos.length} itens`}${semPreco ? `, ${semPreco} sem preço` : ''}` : 'Nada marcado'}</Texto>
            <Texto estilo="numero" accessibilityLiveRegion="polite">
              {brl(soma)}
            </Texto>
          </View>
          <Botao titulo="Registrar compra" onPress={terminar} />
          <Texto estilo="detalhe" tom="suave" className="mt-2 px-2 text-center">
            Os marcados saem da lista e vão para o Histórico.
          </Texto>
        </>
      )}
    </>
  );
}

/* o preço de um item da compra: o que pagou por ele (o total da linha); com pacotes iguais, o preço de um e quantos, e a conta embaixo.
   "Sem preço" deixa para pôr depois no Histórico */
function PaginaPreco({ m, aoSalvar }: { m: Marcado; aoSalvar: (m: Marcado, v: number | null, quantity?: string | null) => void }) {
  const conta = contaPacotes(m.quantity);
  const [n, setN] = useState(conta?.n ?? 1);
  const um = m.price != null ? m.price / (conta?.n || 1) : null;
  const [valor, setValor] = useState(um != null ? um.toFixed(2).replace('.', ',') : '');
  const [erro, setErro] = useState<string | null>(null);
  const v = lerValor(valor);
  const ok = v != null && !Number.isNaN(v) && v > 0;
  const qtd = conta ? textoDosPacotes(conta.base, n, m.quantity) : m.quantity;
  const salvar = () => {
    if (v != null && !ok) return setErro('Escreva o preço em reais, como 9,90.');
    aoSalvar(m, v == null ? null : Math.round(v * n * 100) / 100, qtd);
  };
  const tamanho = conta?.base && ehEmbalagem(conta.base.unidade) ? textoDaMedida(conta.base) : null;
  const rotulo = n > 1 ? (tamanho ? `Preço de 1 pacote (${tamanho})` : conta?.base ? 'Preço de 1' : 'Preço de 1 pacote') : m.quantity && !conta ? `Quanto pagou (${m.quantity})` : tamanho ? `Quanto pagou (${tamanho})` : 'Quanto pagou';
  return (
    <>
      <CampoDinheiro rotulo={rotulo} valor={valor} aoMudar={x => (setValor(x), setErro(null))} erro={erro} aoEnviar={salvar} />
      {conta ? <Pacotes n={n} aoMudar={setN} rotulo={conta.base && !ehEmbalagem(conta.base.unidade) ? 'Quantos' : 'Pacotes iguais'} /> : null}
      {conta && n > 1 && ok ? (
        <Texto estilo="detalhe" tom="suave" className="mb-4 px-4" accessibilityLiveRegion="polite">
          {`${n} × ${brl(v!)} = ${brl(Math.round(v! * n * 100) / 100)}`}
        </Texto>
      ) : null}
      <Botao titulo="Pronto" onPress={salvar} />
      <Botao titulo="Sem preço" tipo="texto" className="mt-2" onPress={() => aoSalvar(m, null, qtd)} />
    </>
  );
}
