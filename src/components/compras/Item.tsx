/* O item da lista (SHEETS.shopedit do PWA): o círculo que põe no carrinho, o nome, a quantidade com − e + e a unidade; em
   Mais opções, Repetir na lista (o ritmo da casa sugere o prazo), a Seção do mercado (vale para a casa toda) e o último preço.
   Salva ao fechar ("Salvar" no alto, arrastar); Excluir embaixo, com Desfazer. */
import { useEffect, useMemo, useRef, useState } from 'react';
import { Pressable, View } from 'react-native';
import { Check, Receipt, Repeat, Store } from 'lucide-react-native';

import { Botao, Campo, CirculoDoItem, Fichas, Grupo, Janela, Linha, Texto, useAviso } from '@/components/ui';
import { useCompras } from '@/dados/compras';
import { useDados } from '@/dados/dados';
import { chaveProduto } from '@/dados/regras/anotar';
import { diasDeCompra, precoPorLoja, produtos, fraseVolta, jaNaLista, lerMedida, nomeRepetirLista, secaoDe, SECOES, sugestaoRepetir, textoDaMedida, ultimosPrecos, type ItemLista, type Medida } from '@/dados/regras/compras';
import { brl, curto, hojeStr } from '@/lib/datas';
import { cn } from '@/lib/cn';
import { Erro, Quantidade, Rotulo } from './pecas';

type Pag = 'inicio' | 'repetir' | 'secao';
const NOMES: Record<Pag, string> = { inicio: 'Item', repetir: 'Repetir na lista', secao: 'Seção do mercado' };

export function JanelaItem({ item, aoFechar, aoPreco }: { item: ItemLista | null; aoFechar: () => void; aoPreco?: (titulo: string) => void }) {
  const [pg, setPg] = useState<Pag>('inicio');
  const salvar = useRef<() => boolean>(() => true);
  const fechar = () => {
    if (!salvar.current()) return;
    setPg('inicio');
    aoFechar();
  };
  return (
    <Janela aberta={!!item} titulo={NOMES[pg]} aoFechar={fechar} aoSalvar={pg === 'inicio' ? fechar : undefined} aoVoltar={pg === 'inicio' ? undefined : () => setPg('inicio')}>
      {item ? <Item key={item.id} item={item} pg={pg} setPg={setPg} salvar={salvar} aoFechar={() => (setPg('inicio'), aoFechar())} aoPreco={aoPreco} /> : null}
    </Janela>
  );
}

function Item({
  item, pg, setPg, salvar, aoFechar, aoPreco,
}: { item: ItemLista; pg: Pag; setPg: (p: Pag) => void; salvar: React.RefObject<() => boolean>; aoFechar: () => void; aoPreco?: (titulo: string) => void }) {
  const { dados } = useDados();
  const { mudarItem, excluir, alternar, repetirNaLista, escolherSecao } = useCompras();
  const aviso = useAviso();
  const m0 = useMemo(() => lerMedida(item.quantity), [item.quantity]);
  const [titulo, setTitulo] = useState(item.title);
  const [m, setM] = useState<Medida>(m0);
  const f = dados.frequentes.find(x => chaveProduto(x.title) === chaveProduto(item.title));
  const rep0 = f?.repeat_days ?? null;
  const [rep, setRep] = useState<number | null>(rep0);
  const [outro, setOutro] = useState('');
  const [erro, setErro] = useState<{ titulo?: string; un?: string; dias?: string }>({});

  const dias = useMemo(() => diasDeCompra(item.title, dados.itensIdas, dados.idas), [item.title, dados.itensIdas, dados.idas]);
  const sug = sugestaoRepetir(dias, item.title, dados.membros.length);
  const ult = useMemo(() => ultimosPrecos(dados.itensIdas, dados.idas).get(chaveProduto(item.title)), [item.title, dados.itensIdas, dados.idas]);
  /* preço por mercado (Gus 01/11): o último em cada mercado, do mais barato, na mesma medida; com um mercado só, o Último preço */
  const lojas = useMemo(() => {
    const p = produtos(dados.itensIdas, dados.idas).find(x => x.chave === chaveProduto(item.title));
    return p ? precoPorLoja(p.vezes) : [];
  }, [item.title, dados.itensIdas, dados.idas]);
  const s = SECOES[secaoDe(titulo || item.title, dados.secoes)];

  /* grava o que mudou; com erro, devolve false e a frase fica embaixo do campo */
  const gravar = () => {
    const t = titulo.replace(/\s+/g, ' ').trim();
    if (!t) return setErro({ titulo: 'Escreva o nome do item, como Leite.' }), false;
    const livre = !m.unidade && /[^\d.,\s]/.test(m.qtd);
    if (m.qtd.trim() && !m.unidade && !livre) return setErro({ un: 'Escolha a unidade: un, kg, g, L, ml ou pct.' }), false;
    const outroIt = jaNaLista(t, dados.compras);
    if (outroIt && outroIt.id !== item.id) return setErro({ titulo: 'Esse item já está na lista: mude o nome ou some a quantidade nele.' }), false;
    let r = rep;
    if (outro) {
      const n = parseInt(outro, 10);
      if (!(n >= 1 && n <= 365)) return setPg('repetir'), setErro({ dias: 'Escreva de 1 a 365 dias.' }), false;
      r = n;
    }
    const q = livre ? m.qtd.trim() : textoDaMedida(m), patch: { title?: string; quantity?: string | null } = {};
    if (t !== item.title) patch.title = t;
    if ((q || null) !== (item.quantity ?? null)) patch.quantity = q || null;
    if (r !== rep0) repetirNaLista(t, r);
    if (Object.keys(patch).length) {
      const desfazer = mudarItem(item, patch);
      if (r === rep0) aviso('Alterações salvas', { desfazer });
    }
    if (r !== rep0) aviso(r == null ? `${t} não repete mais` : `${t} volta para a lista ${nomeRepetirLista(r).toLowerCase()}`);
    return true;
  };
  const atual = useRef(gravar);
  atual.current = gravar;
  useEffect(() => {
    salvar.current = () => atual.current();
    return () => {
      salvar.current = () => true;
    };
  }, [salvar]);

  if (pg === 'repetir') {
    const ops: [string, string][] = [['nao', 'Não'], ['0', 'Toda compra'], ...(sug ? [[String(sug.dias), nomeRepetirLista(sug.dias)] as [string, string]] : []), ['outro', 'Outro prazo']];
    const naSug = rep != null && (rep === 0 || rep === sug?.dias);
    const sel = outro || (rep != null && !naSug) ? 'outro' : rep == null ? 'nao' : String(rep);
    const ef = outro ? parseInt(outro, 10) || null : rep;
    return (
      <>
        <Texto tom="suave" className="mb-4 px-2">
          O item volta sozinho para a lista no prazo, contado da última compra.
        </Texto>
        <Fichas
          rotulo="Repetir na lista"
          opcoes={ops}
          valor={sel}
          aoTocar={v => {
            setErro({});
            if (v === 'outro') return setOutro(rep && !naSug ? String(rep) : outro || ' ');
            setOutro('');
            setRep(v === 'nao' ? null : Number(v));
          }}
          className="mb-4"
        />
        {sel === 'outro' ? (
          <Campo rotulo="A cada quantos dias" value={outro.trim()} onChangeText={x => (setOutro(x.replace(/\D/g, '') || ' '), setErro({}))} keyboardType="number-pad" maxLength={3} placeholder="15" autoFocus erro={erro.dias} />
        ) : null}
        <Texto estilo="detalhe" tom="suave" className="mb-6 px-2">
          {[
            sug && sel !== 'outro' && rep !== 0
              ? sug.de === 'ritmo'
                ? `Sugerido pelo ritmo da casa: compram a cada ${sug.dias} dias.`
                : `Sugerido: dura uns ${sug.base} dias para 1 pessoa${(sug.n ?? 1) > 1 ? `; com ${sug.n} moradores, ${sug.dias}` : ''}.`
              : '',
            fraseVolta(ef, dias.at(-1), hojeStr()) ?? '',
          ].filter(Boolean).join(' ')}
        </Texto>
        <Botao titulo="Pronto" onPress={() => setPg('inicio')} />
      </>
    );
  }
  if (pg === 'secao')
    return (
      <>
        <Fichas rotulo="Seção do mercado" opcoes={SECOES.map(x => [x.id, x.nome] as [string, string])} valor={s.id} aoTocar={id => escolherSecao(titulo || item.title, id)} className="mb-4" />
        <Texto estilo="detalhe" tom="suave" className="mb-6 px-2">
          A lista e o Modo mercado ficam na ordem das seções. A escolha vale para a casa toda.
        </Texto>
        <Botao titulo="Pronto" onPress={() => setPg('inicio')} />
      </>
    );

  return (
    <View>
      <View className="mb-4 flex-row items-center gap-3">
        <CirculoDoItem
          rotulo={`Pôr ${item.title} no carrinho`}
          aoTocar={() => {
            if (!atual.current()) return;
            salvar.current = () => true;
            aoFechar();
            aviso(`No carrinho: ${item.title}`, { desfazer: alternar(item) });
          }}
        />
        <View className="flex-1">
          <Campo rotulo="Nome do item" value={titulo} onChangeText={t => (setTitulo(t), setErro({}))} maxLength={80} returnKeyType="done" erro={erro.titulo} />
        </View>
      </View>
      <Quantidade m={m} aoMudar={x => (setM(x), setErro({}))} erro={erro.un} />
      {lojas.length ? (
        <Grupo rotulo="Preço por mercado" nota={lojas[0].suf ? `O preço ${({ '/kg': 'do kg', '/L': 'do litro', '/un': 'de cada', '/pct': 'do pacote' } as Record<string, string>)[lojas[0].suf] ?? ''}, para comparar embalagens diferentes.` : undefined}>
          {lojas.map((l, k) => (
            <Linha
              key={l.k}
              icone={Store}
              titulo={l.loja}
              detalhe={k === 0 ? `mais barato · ${curto(l.dia)}` : curto(l.dia)}
              valor={`${brl(l.v)}${l.suf}`}
              aoTocar={aoPreco ? () => aoPreco(item.title) : undefined}
            />
          ))}
        </Grupo>
      ) : null}
      <Rotulo>Mais opções</Rotulo>
      <Grupo>
        <Linha icone={Repeat} titulo="Repetir na lista" valor={outro.trim() ? nomeRepetirLista(parseInt(outro, 10) || null) : nomeRepetirLista(rep)} aoTocar={() => setPg('repetir')} />
        <Linha icone={Store} titulo="Seção do mercado" valor={s.nome} aoTocar={() => setPg('secao')} />
        {ult && !lojas.length ? <Linha icone={Receipt} titulo="Último preço" valor={`${brl(ult.preco)} · ${curto(ult.dia)}`} aoTocar={aoPreco ? () => aoPreco(item.title) : undefined} /> : null}
      </Grupo>
      <Erro frase={erro.dias} />
      <Botao
        titulo="Excluir"
        tipo="perigo"
        onPress={() => {
          salvar.current = () => true;
          aoFechar();
          aviso(`Excluído: ${item.title}`, { desfazer: excluir(item) });
        }}
      />
    </View>
  );
}
