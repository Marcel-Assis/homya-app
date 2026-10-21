/* Outras listas, fora do mercado (como no PWA, shop-outras.js): Farmácia, Livros, Pet… Sem carrinho nem verba: cada item tem
   o "comprei" no círculo, preço e link opcionais e o repetir (remédio de uso contínuo, ração: volta sozinho para a lista).
   Uma lista por vez (a ficha escolhida no alto de Compras); o que já foi comprado fica recolhido no fim. */
import { useEffect, useMemo, useRef, useState } from 'react';
import { Linking, Pressable, View } from 'react-native';
import { ChevronDown, ChevronRight, Lock, ShoppingBag, Check } from 'lucide-react-native';

import { CampoAnotar } from '@/components/compras/CampoAnotar';
import { Botao, Campo, Capa, Grupo, Icone, Janela, LinhaItem, Segmentado, Texto, Vazio, useAviso } from '@/components/ui';
import { useCompras } from '@/dados/compras';
import { useDados } from '@/dados/dados';
import { lerValor, nomeRepetir, previsaoOutra, ultimosPrecos, voltaEm, type OutroItem } from '@/dados/regras/compras';
import { brl, curto } from '@/lib/datas';

const n = (q: number, um: string, varios: string) => `${q} ${q === 1 ? um : varios}`;
const valorEscrito = (v: number | null | undefined) => (v == null ? '' : v.toFixed(2).replace('.', ','));

export function ListaOutra({ lista }: { lista: string }) {
  const { dados } = useDados();
  const { anotarOutro, comprarOutro } = useCompras();
  const aviso = useAviso();
  const [aberto, setAberto] = useState<OutroItem | null>(null);
  const [verComprados, setVerComprados] = useState(false);
  const todos = dados.outros.filter(o => o.list === lista);
  const falta = todos.filter(o => !o.done);
  const comprados = todos.filter(o => o.done).sort((a, b) => String(b.done_at ?? '').localeCompare(String(a.done_at ?? '')));
  const precos = useMemo(() => ultimosPrecos(dados.itensIdas, dados.idas), [dados.itensIdas, dados.idas]);
  const prev = previsaoOutra(dados.outros, lista, precos);
  const soEu = todos.some(o => o.private);

  const comprar = (o: OutroItem) => {
    const desfazer = comprarOutro(o);
    if (o.done) return aviso(`${o.title} voltou para a lista`, { desfazer });
    const volta = voltaEm({ ...o, done: true, done_at: new Date().toISOString() });
    aviso(`${o.title}: comprado${volta ? ` · volta ${curto(volta)}` : ''}`, { desfazer });
  };

  return (
    <>
      <Capa className="mb-4">
        <View className="flex-row items-center gap-1.5">
          {soEu ? <Icone icone={Lock} tamanho={13} cor="capa-texto" /> : null}
          <Texto estilo="rotulo" className="text-capa-texto opacity-75">
            {soEu ? `${lista} · só você vê` : lista}
          </Texto>
        </View>
        <Texto estilo="titulo" className="mt-2 font-regular text-capa-texto">
          {falta.length ? `${n(falta.length, 'item', 'itens')} para comprar` : 'Tudo comprado'}
        </Texto>
        <Texto estilo="detalhe" className="mt-1 text-capa-texto opacity-80" numberOfLines={2}>
          {falta.length && prev.conhecidos
            ? `Deve dar uns ${brl(prev.total)}${prev.conhecidos < prev.de ? ` (pelo preço de ${prev.conhecidos})` : ''}`
            : falta.length
              ? 'Ponha o preço no item para ver quanto deve dar.'
              : 'Anote abaixo o que precisa.'}
        </Texto>
      </Capa>

      <CampoAnotar
        placeholder={`Anotar em ${lista}…`}
        rotulo={`Anotar item em ${lista}`}
        aoAnotar={t => {
          const r = anotarOutro(t, lista);
          if (r.ja) return aviso(`${r.ja.title} já está em ${lista}`);
          if (r.titulo) aviso(`Em ${lista}: ${r.titulo}`, { desfazer: r.desfazer });
        }}
      />

      {falta.length ? (
        <Grupo rotulo={`Para comprar · ${falta.length}`}>
          {falta.map(o => (
            <LinhaItem
              key={o.id}
              titulo={o.title}
              detalhe={[o.price != null ? brl(Number(o.price)) : '', o.repeat_days ? nomeRepetir(o.repeat_days) : '']}
              rotuloConcluir={`Marcar ${o.title} como comprado`}
              aoConcluir={() => comprar(o)}
              aoTocar={() => setAberto(o)}
              rotuloTocar={`Abrir ${o.title}`}
            />
          ))}
        </Grupo>
      ) : (
        <Grupo>
          <Vazio icone={comprados.length ? Check : ShoppingBag} titulo={comprados.length ? `Tudo comprado em ${lista}` : 'Lista vazia'} texto="Anote no campo acima o que precisa comprar." />
        </Grupo>
      )}

      {comprados.length ? (
        <Grupo>
          <Pressable accessibilityRole="button" accessibilityState={{ expanded: verComprados }} onPress={() => setVerComprados(v => !v)} className="min-h-toque flex-row items-center gap-3 px-4 py-3">
            <Icone icone={Check} tamanho={20} cor="success" />
            <Texto className="flex-1">{`Comprados (${comprados.length})`}</Texto>
            <Icone icone={verComprados ? ChevronDown : ChevronRight} tamanho={18} cor="muted-foreground" />
          </Pressable>
          {verComprados
            ? comprados.slice(0, 30).map(o => {
                const v = voltaEm(o);
                return (
                  <LinhaItem
                    key={o.id}
                    titulo={o.title}
                    detalhe={[v ? `volta ${curto(v)}` : '', o.price != null ? brl(Number(o.price)) : '']}
                    feito
                    rotuloConcluir={`Voltar ${o.title} para a lista`}
                    aoDesmarcar={() => comprar(o)}
                    aoTocar={() => setAberto(o)}
                    rotuloTocar={`Abrir ${o.title}`}
                  />
                );
              })
            : null}
        </Grupo>
      ) : null}

      <Janela aberta={!!aberto} titulo={aberto?.title ?? ''} aoFechar={() => setAberto(null)} aoSalvar={() => setAberto(null)}>
        {aberto ? <ItemOutro key={aberto.id} item={aberto} aoFechar={() => setAberto(null)} /> : null}
      </Janela>
    </>
  );
}

const REPETIR: ['0' | '7' | '30', string][] = [
  ['0', 'Não'],
  ['7', 'Semanal'],
  ['30', 'Mensal'],
];

/* a janela do item: o quê, preço, link, repetir e quem vê (salva ao fechar), Excluir com Desfazer */
function ItemOutro({ item, aoFechar }: { item: OutroItem; aoFechar: () => void }) {
  const { dados, eu } = useDados();
  const { mudarOutro, excluirOutro } = useCompras();
  const aviso = useAviso();
  const [titulo, setTitulo] = useState(item.title);
  const [preco, setPreco] = useState(valorEscrito(item.price));
  const [link, setLink] = useState(item.link ?? '');
  const [rep, setRep] = useState(item.repeat_days ?? 0);
  const [soEu, setSoEu] = useState(item.private);
  const [erro, setErro] = useState<string | null>(null);
  /* "Quem vê" vale para a lista toda: só aparece para quem tem todos os itens dela */
  const daLista = dados.outros.filter(o => o.list === item.list);
  const minha = daLista.every(o => o.created_by === eu) && dados.membros.length > 1;

  const atual = useRef({ titulo, preco, link, rep, soEu, fora: false });
  atual.current = { ...atual.current, titulo, preco, link, rep, soEu };
  useEffect(
    () => () => {
      const a = atual.current;
      if (a.fora) return;
      const v = lerValor(a.preco), t = a.titulo.replace(/\s+/g, ' ').trim().slice(0, 80);
      let l = a.link.trim();
      if (l && !/^https?:\/\//i.test(l)) l = 'https://' + l;
      const patch: Parameters<typeof mudarOutro>[1] = {};
      if (t && t !== item.title) patch.title = t;
      if (!Number.isNaN(v) && v !== (item.price ?? null)) patch.price = v;
      if ((l || null) !== (item.link ?? null)) patch.link = l ? l.slice(0, 300) : null;
      if ((a.rep || null) !== (item.repeat_days ?? null)) Object.assign(patch, { repeat_days: a.rep || null, ...(a.rep ? {} : { repeat_until: null }) });
      if (a.soEu !== item.private) patch.private = a.soEu;
      if (Object.keys(patch).length) mudarOutro(item, patch);
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [],
  );
  const repOutro = rep && rep !== 7 && rep !== 30; // "a cada 15 dias", escolhido no homya.app: fica como está

  return (
    <View>
      <Campo rotulo="O que comprar" value={titulo} onChangeText={setTitulo} returnKeyType="done" />
      <Campo
        rotulo="Preço (R$), se souber"
        value={preco}
        onChangeText={v => {
          setPreco(v);
          setErro(Number.isNaN(lerValor(v)) ? 'Escreva só o número, como 45,90.' : null);
        }}
        keyboardType="decimal-pad"
        placeholder="0,00"
        erro={erro}
      />
      <Campo rotulo="Link da loja, se tiver" value={link} onChangeText={setLink} keyboardType="url" autoCapitalize="none" placeholder="Cole o link" />
      {item.link ? <Botao titulo="Abrir o link" tipo="texto" className="-mt-2 mb-3" onPress={() => void Linking.openURL(item.link!)} /> : null}
      <Texto estilo="rotulo" tom="suave" className="mb-2 ml-2 normal-case tracking-normal">
        Repetir
      </Texto>
      <View className="mb-2">
        <Segmentado rotulo="Repetir" opcoes={REPETIR} valor={repOutro ? ('' as '0') : (String(rep) as '0')} aoMudar={v => setRep(Number(v))} />
      </View>
      <Texto estilo="detalhe" tom="suave" className="mb-5 px-2">
        {rep ? `Depois de comprado, volta sozinho para a lista ${nomeRepetir(rep)}.` : 'Remédio de uso contínuo, ração? Depois de comprado, o item volta sozinho para a lista.'}
      </Texto>
      {minha ? (
        <>
          <Texto estilo="rotulo" tom="suave" className="mb-2 ml-2 normal-case tracking-normal">
            {`Quem vê a lista ${item.list}`}
          </Texto>
          <View className="mb-6">
            <Segmentado
              rotulo="Quem vê"
              opcoes={[
                ['casa', 'A casa'],
                ['eu', 'Só eu'],
              ]}
              valor={soEu ? 'eu' : 'casa'}
              aoMudar={v => setSoEu(v === 'eu')}
            />
          </View>
        </>
      ) : null}
      <Botao
        titulo="Excluir"
        tipo="perigo"
        onPress={() => {
          atual.current.fora = true;
          aoFechar();
          aviso(`Excluído: ${item.title}`, { desfazer: excluirOutro(item) });
        }}
      />
    </View>
  );
}

/* lista nova: o nome e o primeiro item (a lista existe pelos itens dela) e quem vê */
export function JanelaNovaLista({ aberta, aoFechar, aoCriar }: { aberta: boolean; aoFechar: () => void; aoCriar: (lista: string) => void }) {
  return (
    <Janela aberta={aberta} titulo="Nova lista" aoFechar={aoFechar}>
      {aberta ? <NovaLista aoCriar={aoCriar} /> : null}
    </Janela>
  );
}

function NovaLista({ aoCriar }: { aoCriar: (lista: string) => void }) {
  const { dados } = useDados();
  const { anotarOutro } = useCompras();
  const aviso = useAviso();
  const [lista, setLista] = useState('');
  const [item, setItem] = useState('');
  const [soEu, setSoEu] = useState(false);
  const [erros, setErros] = useState<{ lista?: string; item?: string }>({});
  const criar = () => {
    const e = { lista: lista.trim() ? undefined : 'Escreva o nome da lista, como Farmácia.', item: item.trim() ? undefined : 'Escreva o primeiro item, como Protetor solar.' };
    if (e.lista || e.item) return setErros(e);
    const r = anotarOutro(item, lista, soEu);
    if (r.ja) return setErros({ item: `${r.ja.title} já está em ${r.ja.list}.` });
    if (!r.lista) return;
    aoCriar(r.lista);
    aviso(`Em ${r.lista}: ${r.titulo}`, { desfazer: r.desfazer });
  };
  return (
    <>
      <Campo rotulo="Nome da lista" value={lista} onChangeText={v => (setLista(v), setErros(x => ({ ...x, lista: undefined })))} placeholder="Farmácia, Livros, Pet" maxLength={24} autoFocus erro={erros.lista} />
      <Campo
        rotulo="Primeiro item"
        value={item}
        onChangeText={v => (setItem(v), setErros(x => ({ ...x, item: undefined })))}
        placeholder="Protetor solar"
        maxLength={80}
        returnKeyType="done"
        onSubmitEditing={criar}
        erro={erros.item}
      />
      {dados.membros.length > 1 ? (
        <>
          <Texto estilo="rotulo" tom="suave" className="mb-2 ml-2 normal-case tracking-normal">
            Quem vê a lista
          </Texto>
          <View className="mb-6">
            <Segmentado
              rotulo="Quem vê"
              opcoes={[
                ['casa', 'A casa'],
                ['eu', 'Só eu'],
              ]}
              valor={soEu ? 'eu' : 'casa'}
              aoMudar={v => setSoEu(v === 'eu')}
            />
          </View>
        </>
      ) : null}
      <Botao titulo="Criar lista" onPress={criar} />
    </>
  );
}
