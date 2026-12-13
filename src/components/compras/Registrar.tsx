/* Registrar compra (Gus 01/11): a compra que a pessoa já sabe quanto foi, sem o modo mercado. Uma janela, um passo.
   Formulários simples (Gus 12/12/2026, DEC-M-116): a pergunta é uma, "Quanto foi"; dia, mercado e bolso vêm prontos em pílulas e
   marcar o que comprou da lista é opcional, num toque. "Anotar o preço de cada item" leva ao item por item (o preço vem do último
   daquele mercado, e o toque muda; dá para pôr o que veio fora da lista).
   Grava pela finish_purchase (useCompras().registrar) e avisa com Desfazer. */
import { GrupoBolso } from '@/components/dinheiro/Bolso';
import { BOLSO_CASA, nomeDoBolso } from '@/dados/regras/dinheiro';
import { Calendar, ListChecks, Receipt, Store, Wallet } from 'lucide-react-native';
import { useMemo, useState } from 'react';
import { View } from 'react-native';

import { Botao, Campo, Fichas, Grupo, Janela, Linha, LinhaItem, PilulasEscolha, PilulasProntas, Texto, useAviso } from '@/components/ui';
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

/* aoNota: a nota fiscal mora aqui dentro desde DEC-M-120 (Gus 12/12/2026), numa linha no alto; a linha de Compras saiu */
export function JanelaRegistrar({ aberta, aoFechar, aoNota }: { aberta: boolean; aoFechar: () => void; aoNota?: () => void }) {
  const [preco, setPreco] = useState<Marcado | null>(null);
  const [chave, setChave] = useState(0);
  const fechar = () => {
    setPreco(null);
    setChave(k => k + 1); // a próxima vez abre limpa
    aoFechar();
  };
  return (
    <Janela aberta={aberta} titulo={preco ? preco.title : 'Registrar compra'} aoFechar={fechar} aoVoltar={preco ? () => setPreco(null) : undefined}>
      {aberta && aoNota && !preco ? <View className="mb-3"><Linha icone={Receipt} titulo="Pela nota fiscal" detalhe="ler o QR Code da nota" aoTocar={() => (fechar(), aoNota())} /></View> : null}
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
  /* formulários simples (DEC-M-116): começa só pelo total; o preço de cada item é opcional */
  const [modo, setModo] = useState<Modo>('total');
  const [verLista, setVerLista] = useState(false);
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

  /* o dia, o mercado e o bolso já vêm escolhidos em pílulas (hoje, o último mercado, Casa); tocar numa abre só aquela escolha */
  const ondeEQuando = <PilulasDaCompra quando={quando} aoQuando={setQuando} loja={loja} aoLoja={mudarLoja} lojas={lojas} bolso={bolso} aoBolso={setBolso} />;

  return (
    <>
      {modo === 'total' ? (
        <>
          <CampoDinheiro rotulo="Quanto foi" valor={total} aoMudar={v => (setTotal(v), setErro({}))} erro={erro.total} aoEnviar={terminar} />
          {ondeEQuando}
          {lista.length ? (
            verLista ? (
              <Grupo rotulo="O que comprou da lista" nota="Os marcados saem da lista. Sem o preço de cada item, a compra entra em Finanças pelo total.">
                {lista.map(i => (
                  <LinhaItem
                    key={i.id}
                    titulo={i.title}
                    detalhe={i.quantity ? [i.quantity] : []}
                    feito={tirar.includes(i.id)}
                    rotuloConcluir={`Marcar ${i.title} como comprado`}
                    aoConcluir={() => setTirar(t => [...t, i.id])}
                    aoDesmarcar={() => setTirar(t => t.filter(x => x !== i.id))}
                  />
                ))}
              </Grupo>
            ) : (
              <Grupo>
                <Linha
                  titulo="Marcar o que comprou da lista"
                  icone={ListChecks}
                  detalhe={`Opcional · ${lista.length === 1 ? '1 item' : `${lista.length} itens`} na lista`}
                  aoTocar={() => setVerLista(true)}
                />
              </Grupo>
            )
          ) : null}
          <Botao titulo={lerValor(total) ? `Registrar ${brl(lerValor(total)!)}` : 'Registrar compra'} onPress={terminar} />
          <Botao titulo="Anotar o preço de cada item" tipo="texto" className="mt-2" onPress={() => (setModo('itens'), setErro({}))} />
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
          <Botao titulo="Só o total" tipo="texto" className="mt-2" onPress={() => (setModo('total'), setErro({}))} />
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

/* Quando, Mercado e Bolso da compra em pílulas prontas: as mesmas no Registrar compra e no Finalizar do modo mercado
   (pente fino de UX, Gus 13/12/2026: as duas perguntavam o mesmo de dois jeitos) */
export function PilulasDaCompra({ quando, aoQuando, loja, aoLoja, lojas, bolso, aoBolso }: {
  quando: 'hoje' | 'ontem';
  aoQuando: (v: 'hoje' | 'ontem') => void;
  loja: string;
  aoLoja: (v: string) => void;
  lojas: string[];
  bolso: string;
  aoBolso: (b: string) => void;
}) {
  return (
    <PilulasProntas
      itens={[
        {
          id: 'quando',
          rotulo: 'Quando',
          icone: Calendar,
          valor: quando === 'hoje' ? 'Hoje' : 'Ontem',
          conteudo: fechar => (
            <PilulasEscolha
              rotulo="Quando"
              opcoes={[
                { v: 'hoje', titulo: 'Hoje' },
                { v: 'ontem', titulo: 'Ontem' },
              ]}
              valor={quando}
              aoEscolher={v => (fechar(), aoQuando(v as 'hoje' | 'ontem'))}
            />
          ),
        },
        {
          id: 'loja',
          rotulo: 'Mercado',
          icone: Store,
          valor: loja.trim() || 'Qual mercado?',
          conteudo: fechar => (
            <View className="pb-2">
              <Campo rotulo="Onde" value={loja} onChangeText={aoLoja} placeholder="Nome do mercado" returnKeyType="done" onSubmitEditing={fechar} />
              {lojas.length ? (
                <Fichas rotulo="Mercados" opcoes={lojas.map(x => [x, x] as [string, string])} valor={lojas.includes(loja) ? loja : null} aoTocar={l => (aoLoja(l), fechar())} className="-mt-1 mb-2" />
              ) : null}
            </View>
          ),
        },
        {
          id: 'bolso',
          rotulo: 'Bolso',
          icone: Wallet,
          valor: nomeDoBolso(bolso),
          conteudo: fechar => <GrupoBolso valor={bolso} aoMudar={b => (aoBolso(b), fechar())} className="mb-3" />,
        },
      ]}
    />
  );
}
