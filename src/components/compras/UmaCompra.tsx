/* Uma compra do Histórico (SHEETS.purchase do PWA): o que veio, com o preço, e "Repetir na lista". A compra se corrige ali:
   tocar num item corrige o nome, a quantidade, o preço e a marca (ou tira da compra); "Incluir item esquecido"; Data e mercado
   e Desconto em Mais opções; Excluir compra com Desfazer. O total se ajusta sozinho. É uma página (/compras/compra/[id]). */
import { useState } from 'react';
import { Calendar, Plus, Receipt } from 'lucide-react-native';

import { Botao, Campo, Capa, Fichas, Grupo, Janela, Linha, MaisOpcoes, Texto, useAviso } from '@/components/ui';
import { useCompras } from '@/dados/compras';
import { useDados } from '@/dados/dados';
import { useIdas } from '@/dados/idas';
import { chaveProduto } from '@/dados/regras/anotar';
import { lerValor, lojasDasCompras, marcasDe, type Compra, type ItemCompra } from '@/dados/regras/compras';
import { brl, curto, diaFalado, hojeStr, somarDias } from '@/lib/datas';
import { CampoDinheiro, Rotulo, valorEscrito } from './pecas';

const n = (q: number, um: string, varios: string) => `${q} ${q === 1 ? um : varios}`;
type Pag = { p: 'inicio' } | { p: 'item'; it: ItemCompra | null } | { p: 'meta' } | { p: 'desconto' };

/* a página da compra (/compras/compra/[id]): a capa com o total, os itens, Mais opções, Repetir na lista e Excluir compra.
   Corrigir um item, Data e mercado e Desconto abrem na janela curta, como mudar uma coisa */
export function PaginaCompra({ ida, aoSair }: { ida: Compra; aoSair: () => void }) {
  const [pg, setPg] = useState<Pag>({ p: 'inicio' });
  const voltar = () => setPg({ p: 'inicio' });
  const titulo = pg.p === 'item' ? (pg.it ? 'Corrigir item' : 'Item esquecido') : pg.p === 'meta' ? 'Data e mercado' : 'Desconto';
  return (
    <>
      <Inicio ida={ida} abrir={setPg} aoFechar={aoSair} />
      <Janela aberta={pg.p !== 'inicio'} titulo={titulo} aoFechar={voltar}>
        {pg.p === 'item' ? (
          <ItemDaCompra key={pg.it?.id ?? 'novo'} ida={ida} it={pg.it} pronto={voltar} />
        ) : pg.p === 'meta' ? (
          <DataEMercado ida={ida} pronto={voltar} />
        ) : pg.p === 'desconto' ? (
          <Desconto ida={ida} pronto={voltar} />
        ) : null}
      </Janela>
    </>
  );
}

function Inicio({ ida, abrir, aoFechar }: { ida: Compra; abrir: (p: Pag) => void; aoFechar: () => void }) {
  const { dados } = useDados();
  const { repetir } = useCompras();
  const { excluirCompra } = useIdas();
  const aviso = useAviso();
  const itens = dados.itensIdas.filter(i => i.purchase_id === ida.id).sort((a, b) => a.title.localeCompare(b.title, 'pt-BR'));
  const desc = Number(ida.discount || 0);
  return (
    <>
      <Capa className="mb-4">
        <Texto estilo="rotulo" className="text-capa-texto opacity-75">
          {diaFalado(ida.purchased_on)}
        </Texto>
        <Texto estilo="titulo" className="mt-2 font-regular text-capa-texto">
          {brl(Number(ida.total))}
        </Texto>
        <Texto estilo="detalhe" className="mt-1 text-capa-texto opacity-80">
          {[n(ida.item_count, 'item', 'itens'), desc > 0 ? `${brl(desc)} de desconto` : ''].filter(Boolean).join(' · ')}
        </Texto>
      </Capa>
      <Grupo nota="Toque num item para corrigir o nome, a quantidade, o preço ou a marca: o total se ajusta.">
        {itens.map(i => (
          <Linha
            key={i.id}
            titulo={i.title}
            detalhe={[i.quantity, i.brand].filter(Boolean).join(' · ') || undefined}
            valor={i.price != null ? brl(Number(i.price)) : 'sem valor'}
            rotuloAcessivel={`Corrigir ${i.title}`}
            aoTocar={() => abrir({ p: 'item', it: i })}
          />
        ))}
        <Linha icone={Plus} titulo="Incluir item esquecido" aoTocar={() => abrir({ p: 'item', it: null })} />
      </Grupo>
      <Rotulo>Mais detalhes</Rotulo>
      <Grupo>
        <Linha icone={Calendar} titulo="Data e mercado" valor={`${curto(ida.purchased_on)}${ida.store ? ` · ${ida.store}` : ''}`} aoTocar={() => abrir({ p: 'meta' })} />
        <Linha icone={Receipt} titulo="Desconto" valor={desc > 0 ? brl(desc) : 'Nenhum'} aoTocar={() => abrir({ p: 'desconto' })} />
      </Grupo>
      <Botao
        titulo="Repetir na lista"
        icone={Plus}
        onPress={() => {
          const q = repetir(ida);
          aoFechar();
          aviso(q ? `${n(q, 'item voltou', 'itens voltaram')} para a lista` : 'Tudo dessa compra já está na lista');
        }}
      />
      <Botao
        titulo="Excluir compra"
        tipo="perigo"
        className="mt-2"
        onPress={() => {
          const desfazer = excluirCompra(ida);
          aoFechar();
          aviso(`Compra de ${curto(ida.purchased_on)} excluída`, { desfazer });
        }}
      />
    </>
  );
}

function ItemDaCompra({ ida, it, pronto }: { ida: Compra; it: ItemCompra | null; pronto: () => void }) {
  const { dados } = useDados();
  const { salvarItem, tirarItem } = useIdas();
  const aviso = useAviso();
  const [titulo, setTitulo] = useState(it?.title ?? '');
  const [qtd, setQtd] = useState(it?.quantity ?? '');
  const [preco, setPreco] = useState(valorEscrito(it?.price));
  const [marca, setMarca] = useState(it?.brand ?? '');
  const [erro, setErro] = useState<{ titulo?: string; preco?: string }>({});
  const marcas = marcasDe(titulo, dados.itensIdas, dados.idas);
  /* item que veio da nota: nomes que a casa já usa e começam igual ("Leite po batavo…" → "Leite em pó") */
  const iguais = it?.code || it?.ean ? nomesParecidos(it.title, dados.itensIdas) : [];
  const salvar = () => {
    const t = titulo.replace(/\s+/g, ' ').trim();
    if (!t) return setErro({ titulo: 'Escreva o nome do item, como Leite.' });
    const v = preco.trim() ? lerValor(preco) : null;
    if (Number.isNaN(v)) return setErro({ preco: 'Escreva o preço em reais, como 5,49.' });
    salvarItem(ida, { id: it?.id, title: t, quantity: qtd.trim() || null, price: v, brand: marca.trim() || null });
    pronto();
    aviso(it ? 'Item corrigido: o total se ajustou' : `${t} incluído na compra`);
  };
  return (
    <>
      <Campo rotulo="Nome" value={titulo} onChangeText={x => (setTitulo(x), setErro({}))} maxLength={80} placeholder="sabão em pó" erro={erro.titulo} />
      {iguais.length ? (
        <>
          <Fichas rotulo="Nomes da casa" opcoes={iguais.map(x => [x, x] as [string, string])} valor={iguais.includes(titulo) ? titulo : null} aoTocar={setTitulo} className="-mt-1 mb-2" />
          <Texto estilo="detalhe" tom="suave" className="mb-4 px-2">
            É um desses? Com o nome da casa, o preço entra no mesmo produto, e as próximas notas já vêm com ele.
          </Texto>
        </>
      ) : null}
      <CampoDinheiro rotulo="Valor pago (opcional)" valor={preco} aoMudar={x => (setPreco(x), setErro({}))} erro={erro.preco} />
      {/* formulários simples (DEC-M-116): nome e valor à vista; quantidade e marca em Mais detalhes, com o que já tem à direita */}
      <MaisOpcoes resumo="Quantidade e marca" valor={[qtd.trim(), marca.trim()].filter(Boolean).join(' · ') || undefined}>
        <Campo rotulo="Quantidade (opcional)" value={qtd} onChangeText={setQtd} maxLength={20} placeholder="2 un, 1 kg, 500 g" />
        <Campo rotulo="Marca (opcional)" value={marca} onChangeText={setMarca} maxLength={40} placeholder="Tio João" autoCapitalize="words" />
        {marcas.length ? <Fichas rotulo="Marcas" opcoes={marcas.map(b => [b, b] as [string, string])} valor={marcas.find(b => b.toLowerCase() === marca.trim().toLowerCase()) ?? null} aoTocar={b => setMarca(marca === b ? '' : b)} className="-mt-1 mb-4" /> : null}
      </MaisOpcoes>
      <Texto estilo="detalhe" tom="suave" className="mb-5 px-2">
        O total da compra se ajusta sozinho.
      </Texto>
      <Botao titulo={it ? 'Salvar' : 'Incluir na compra'} onPress={salvar} />
      {it ? (
        <Botao
          titulo="Tirar da compra"
          tipo="perigo"
          className="mt-2"
          onPress={() => {
            if (dados.itensIdas.filter(i => i.purchase_id === ida.id).length <= 1) return aviso('É o único item: para apagar tudo, use Excluir compra');
            const desfazer = tirarItem(it);
            pronto();
            aviso(`${it.title} saiu da compra`, { desfazer });
          }}
        />
      ) : null}
    </>
  );
}
const nomesParecidos = (titulo: string, itens: ItemCompra[]) => {
  const k = chaveProduto(titulo), w = k.split(' ')[0];
  if (!w || w.length < 3) return [];
  const c = new Map<string, number>();
  itens.forEach(i => {
    const ik = chaveProduto(i.title);
    if (ik !== k && ik.split(' ')[0] === w) c.set(i.title, (c.get(i.title) ?? 0) + 1);
  });
  return [...c].sort((a, b) => b[1] - a[1]).map(x => x[0]).filter((t, j, a) => a.findIndex(x => chaveProduto(x) === chaveProduto(t)) === j).slice(0, 4);
};

function DataEMercado({ ida, pronto }: { ida: Compra; pronto: () => void }) {
  const { dados } = useDados();
  const { mudarCompra } = useIdas();
  const aviso = useAviso();
  const hoje = hojeStr();
  const [dia, setDia] = useState(ida.purchased_on);
  const [loja, setLoja] = useState(ida.store ?? '');
  const lojas = lojasDasCompras(dados.idas).map(l => l.nome).slice(0, 5);
  const dias = Array.from({ length: 7 }, (_, i) => somarDias(hoje, -i));
  if (!dias.includes(dia)) dias.push(dia);
  return (
    <>
      <Rotulo>Data da compra</Rotulo>
      <Fichas rotulo="Data da compra" opcoes={dias.map(d => [d, d === hoje ? 'Hoje' : d === somarDias(hoje, -1) ? 'Ontem' : curto(d)] as [string, string])} valor={dia} aoTocar={setDia} className="mb-5" />
      <Campo rotulo="Mercado (opcional)" value={loja} onChangeText={setLoja} maxLength={40} placeholder="Mercado do bairro" />
      {lojas.length ? <Fichas rotulo="Mercados" opcoes={lojas.map(x => [x, x] as [string, string])} valor={lojas.includes(loja) ? loja : null} aoTocar={x => setLoja(loja === x ? '' : x)} className="-mt-1 mb-4" /> : null}
      <Texto estilo="detalhe" tom="suave" className="mb-5 px-2">
        A comparação de preços e o que saiu no mês passam a usar a data nova.
      </Texto>
      <Botao
        titulo="Salvar"
        onPress={() => {
          mudarCompra(ida, { purchased_on: dia, store: loja.trim() || null });
          pronto();
          aviso('Data e mercado salvos');
        }}
      />
    </>
  );
}

function Desconto({ ida, pronto }: { ida: Compra; pronto: () => void }) {
  const { dados } = useDados();
  const { mudarDesconto } = useIdas();
  const aviso = useAviso();
  const [valor, setValor] = useState(Number(ida.discount) > 0 ? valorEscrito(Number(ida.discount)) : '');
  const [erro, setErro] = useState<string | null>(null);
  const soma = dados.itensIdas.filter(i => i.purchase_id === ida.id && i.price != null).reduce((s, i) => s + Number(i.price), 0);
  const salvar = (v: number | null) => {
    if (v == null) v = 0;
    if (Number.isNaN(v) || v < 0) return setErro('Escreva o desconto em reais, como 5,00.');
    if (v > soma + 0.005) return setErro(`O desconto passa do valor dos itens (${brl(soma)}). Confira o valor.`);
    const desfazer = mudarDesconto(ida, v);
    pronto();
    aviso(v ? `Desconto de ${brl(v)} na compra` : 'Desconto removido', { desfazer });
  };
  return (
    <>
      <CampoDinheiro rotulo="Quanto foi o desconto" valor={valor} aoMudar={x => (setValor(x), setErro(null))} erro={erro} aoEnviar={() => salvar(lerValor(valor))} />
      <Texto estilo="detalhe" tom="suave" className="mb-5 px-2">
        {`Itens: ${brl(soma)}. Teve cupom ou desconto no caixa? A compra fica com o que você pagou de verdade. O preço de cada item não muda.`}
      </Texto>
      <Botao titulo="Salvar" onPress={() => salvar(lerValor(valor))} />
      {Number(ida.discount) > 0 ? <Botao titulo="Tirar desconto" tipo="perigo" className="mt-2" onPress={() => salvar(0)} /> : null}
    </>
  );
}
