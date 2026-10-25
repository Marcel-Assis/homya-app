/* Outras listas, fora do mercado (como no PWA, shop-outras.js): Farmácia, Livros, Pet… Sem carrinho nem verba: cada item tem
   o "comprei" no círculo, preço e link opcionais e o repetir (remédio de uso contínuo, ração: volta sozinho para a lista).
   Cada lista é uma página (/compras/lista/[k], Gus 25/10), com Lista · Comprados: o que foi comprado é o acompanhamento
   (livre nos últimos 3 meses; o gasto por mês em barras é do Plus). */
import { useEffect, useMemo, useRef, useState } from 'react';
import { Linking, View } from 'react-native';
import { Lock, Repeat, ShoppingBag, Check, House } from 'lucide-react-native';
import { VerComPlus, useTravaCompras } from './Trava';

import { CampoAnotar } from '@/components/compras/CampoAnotar';
import { Barras, Botao, Campo, Capa, Escolha, Grupo, Icone, Janela, LinhaItem, QuemVe, Segmentado, Texto, Troca, Vazio, useAberta, useAviso } from '@/components/ui';
import { useCompras } from '@/dados/compras';
import { useDados } from '@/dados/dados';
import { comodosDe } from '@/dados/regras/casa';
import { gastoDaLista, lerValor, nomeRepetir, porComodo, previsaoOutra, ultimosPrecos, voltaEm, type OutroItem } from '@/dados/regras/compras';
import { brl, curto, hojeStr } from '@/lib/datas';

const n = (q: number, um: string, varios: string) => `${q} ${q === 1 ? um : varios}`;
const valorEscrito = (v: number | null | undefined) => (v == null ? '' : v.toFixed(2).replace('.', ','));

export function ListaOutra({ lista }: { lista: string }) {
  const { dados } = useDados();
  const { anotarOutro, comprarOutro } = useCompras();
  const aviso = useAviso();
  const [aberto, setAberto] = useState<OutroItem | null>(null);
  const [secao, setSecao] = useState<'lista' | 'comprados'>('lista');
  const { graficos, desde } = useTravaCompras();
  const todos = dados.outros.filter(o => o.list === lista);
  const falta = todos.filter(o => !o.done);
  const comprados = todos.filter(o => o.done).sort((a, b) => String(b.done_at ?? '').localeCompare(String(a.done_at ?? '')));
  const diaDe = (o: OutroItem) => (o.done_at ? hojeStr(new Date(o.done_at)) : '');
  const vistos = comprados.filter(o => !desde || diaDe(o) >= desde), antigos = comprados.length - vistos.length;
  const gasto = useMemo(() => gastoDaLista(dados.outros, lista, hojeStr()), [dados.outros, lista]);
  const saiu3 = vistos.reduce((t, o) => t + (Number(o.price) > 0 ? Number(o.price) : 0), 0);
  const precos = useMemo(() => ultimosPrecos(dados.itensIdas, dados.idas), [dados.itensIdas, dados.idas]);
  const prev = previsaoOutra(dados.outros, lista, precos);
  const soEu = todos.some(o => o.private);
  /* com algum item num cômodo, a lista se separa por cômodo, na ordem dos cômodos da casa */
  const comodos = comodosDe(dados.casa);
  const grupos = porComodo(falta, comodos);

  const comprar = (o: OutroItem) => {
    const { desfazer, gasto, saiu } = comprarOutro(o);
    if (o.done) return aviso(`${o.title} voltou para a lista${saiu ? ` · ${brl(saiu)} saiu de Dinheiro` : ''}`, { desfazer });
    const volta = voltaEm({ ...o, done: true, done_at: new Date().toISOString() });
    aviso(`${o.title}: comprado${gasto ? ` · ${brl(gasto)} em Dinheiro` : ''}${volta ? ` · volta ${curto(volta)}` : ''}`, { desfazer });
  };

  return (
    <>
      <Capa className="mb-4">
        <View className="flex-row items-center gap-1.5">
          {soEu ? <Icone icone={Lock} tamanho={13} cor="capa-texto" /> : null}
          <Texto estilo="rotulo" className="text-capa-texto opacity-75">
            {soEu ? 'Só você vê' : 'Na lista'}
          </Texto>
        </View>
        <Texto estilo="titulo" className="mt-2 font-regular text-capa-texto">
          {falta.length ? `${n(falta.length, 'item', 'itens')} para comprar` : 'Tudo comprado'}
        </Texto>
        <Texto estilo="detalhe" className="mt-1 text-capa-texto opacity-80" numberOfLines={2}>
          {falta.length && prev.conhecidos
            ? `Deve dar uns ${brl(Math.round(prev.total)).replace(/,00$/, '')}${prev.conhecidos < prev.de ? ` (pelo preço de ${prev.conhecidos})` : ''}`
            : falta.length
              ? 'Ponha o preço no item para ver quanto deve dar.'
              : 'Anote abaixo o que precisa.'}
        </Texto>
      </Capa>

      {comprados.length ? (
        <View className="mb-5">
          <Segmentado
            rotulo="Mostrar"
            opcoes={[
              ['lista', 'Lista'],
              ['comprados', `Comprados · ${comprados.length}`],
            ]}
            valor={secao}
            aoMudar={setSecao}
          />
        </View>
      ) : null}

      <Troca chave={comprados.length ? secao : 'lista'}>
      {secao === 'lista' || !comprados.length ? (
      <>
      <CampoAnotar
        placeholder={`Anotar em ${lista}…`}
        rotulo={`Anotar item em ${lista}`}
        aoAnotar={t => {
          const r = anotarOutro(t, lista);
          if (r.ja) return aviso(`${r.ja.title} já está em ${lista}`);
          if (r.titulo) aviso(`Em ${lista}: ${r.titulo}${r.comodo ? ` · ${r.comodo}` : ''}`, { desfazer: r.desfazer });
        }}
      />

      {falta.length ? (
        grupos.map((g, i) => (
          <Grupo key={g.comodo?.id ?? 'outros'} rotulo={grupos.length > 1 ? `${g.comodo ? g.comodo.n : 'Outros'} · ${g.itens.length}` : `Para comprar · ${falta.length}`}>
            {g.itens.map(o => (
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
        ))
      ) : (
        <Grupo>
          <Vazio icone={comprados.length ? Check : ShoppingBag} titulo={comprados.length ? `Tudo comprado em ${lista}` : 'Lista vazia'} texto="Anote no campo acima o que precisa comprar." />
        </Grupo>
      )}

      </>
      ) : (
        <>
          {/* o que saiu na lista: o total dos últimos 3 meses (livre) e as barras por mês (Plus) */}
          {graficos ? (
            saiu3 > 0 ? (
              <Grupo>
                <View className="px-4 py-4">
                  <Texto estilo="rotulo" tom="suave">Saiu nos últimos 3 meses</Texto>
                  <Texto estilo="numero" className="mt-1">
                    {brl(saiu3)}
                  </Texto>
                </View>
              </Grupo>
            ) : null
          ) : gasto.barras.some(b => b.v > 0) ? (
            <Grupo brilho>
              <View className="px-4 py-4">
                <Texto estilo="rotulo" tom="suave">{`${lista} em ${gasto.nome}`}</Texto>
                <Texto estilo="numero" className="mb-3 mt-1">
                  {brl(gasto.total)}
                </Texto>
                <Barras
                  itens={gasto.barras.map((b, i) => ({ rotulo: b.rotulo, v: b.v, dica: `${b.nome[0].toUpperCase() + b.nome.slice(1)}: ${brl(b.v)}${i === gasto.barras.length - 1 ? ' (até agora)' : ''}` }))}
                  media={gasto.media}
                  aviso={gasto.media ? `Média por mês: ${brl(gasto.media)} (a linha tracejada)` : 'Toque numa barra para ver o mês.'}
                  rotulo={`${lista} por mês: ${gasto.barras.map(b => `${b.nome} ${brl(b.v)}`).join(', ')}`}
                />
              </View>
            </Grupo>
          ) : null}
          {graficos && gasto.barras.some(b => b.v > 0) ? <VerComPlus titulo="O gasto por mês em barras" motivo="O gasto por mês de cada lista é do Homya Plus." /> : null}
          <Grupo rotulo={`Comprados · ${vistos.length}`}>
            {vistos.slice(0, 60).map(o => {
              const v = voltaEm(o);
              return (
                <LinhaItem
                  key={o.id}
                  titulo={o.title}
                  detalhe={[o.done_at ? curto(diaDe(o)) : '', o.price != null ? brl(Number(o.price)) : '', v ? `volta ${curto(v)}` : '']}
                  feito
                  rotuloConcluir={`Voltar ${o.title} para a lista`}
                  aoDesmarcar={() => comprar(o)}
                  aoTocar={() => setAberto(o)}
                  rotuloTocar={`Abrir ${o.title}`}
                />
              );
            })}
          </Grupo>
          {antigos ? <VerComPlus titulo={`${antigos} ${antigos === 1 ? 'compra mais antiga' : 'compras mais antigas'}`} motivo="O histórico além de 3 meses é do Homya Plus." /> : null}
        </>
      )}
      </Troca>

      <Janela aberta={!!aberto} titulo={aberto?.title ?? ''} aoFechar={() => setAberto(null)} aoSalvar={() => setAberto(null)}>
        {aberto ? <ItemOutro key={aberto.id} item={aberto} aoFechar={() => setAberto(null)} /> : null}
      </Janela>
    </>
  );
}

const REPETIR: ['0' | '7' | '15' | '30', string][] = [
  ['0', 'Não'],
  ['7', 'Semanal'],
  ['15', 'A cada 15 dias'],
  ['30', 'Mensal'],
];

/* a janela do item: o quê, preço, link, repetir e quem vê (salva ao fechar), Excluir com Desfazer */
function ItemOutro({ item, aoFechar }: { item: OutroItem; aoFechar: () => void }) {
  const lin = useAberta();
  const { dados, eu } = useDados();
  const { mudarOutro, excluirOutro } = useCompras();
  const aviso = useAviso();
  const [titulo, setTitulo] = useState(item.title);
  const [preco, setPreco] = useState(valorEscrito(item.price));
  const [link, setLink] = useState(item.link ?? '');
  const [rep, setRep] = useState(item.repeat_days ?? 0);
  const [soEu, setSoEu] = useState(item.private);
  const comodos = comodosDe(dados.casa);
  const [comodo, setComodo] = useState(item.room && comodos.some(r => r.id === item.room) ? item.room : '');
  const [erro, setErro] = useState<string | null>(null);
  /* "Quem vê" vale para a lista toda: só aparece para quem tem todos os itens dela */
  const daLista = dados.outros.filter(o => o.list === item.list);
  const minha = daLista.every(o => o.created_by === eu) && dados.membros.length > 1;

  const atual = useRef({ titulo, preco, link, rep, soEu, comodo, fora: false });
  atual.current = { ...atual.current, titulo, preco, link, rep, soEu, comodo };
  useEffect(
    () => () => {
      const a = atual.current;
      if (a.fora) return;
      const v = lerValor(a.preco),
        t = a.titulo.replace(/\s+/g, ' ').trim().slice(0, 80);
      let l = a.link.trim();
      if (l && !/^https?:\/\//i.test(l)) l = 'https://' + l;
      const patch: Parameters<typeof mudarOutro>[1] = {};
      if (t && t !== item.title) patch.title = t;
      if (!Number.isNaN(v) && v !== (item.price ?? null)) patch.price = v;
      if ((l || null) !== (item.link ?? null)) patch.link = l ? l.slice(0, 300) : null;
      if ((a.rep || null) !== (item.repeat_days ?? null)) Object.assign(patch, { repeat_days: a.rep || null, ...(a.rep ? {} : { repeat_until: null }) });
      if (a.soEu !== item.private) patch.private = a.soEu;
      if ((a.comodo || null) !== (item.room && comodos.some(r => r.id === item.room) ? item.room : null)) patch.room = a.comodo || null;
      if (Object.keys(patch).length) mudarOutro(item, patch);
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [],
  );
  const repOutro = rep && rep !== 7 && rep !== 15 && rep !== 30; // outro número de dias, escolhido no homya.app: fica como está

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
      <Grupo nota={rep ? `Depois de comprado, volta sozinho para a lista ${nomeRepetir(rep)}.` : 'Remédio de uso contínuo, ração? Depois de comprado, o item volta sozinho para a lista.'}>
        <Escolha
          titulo="Repetir"
          icone={Repeat}
          opcoes={REPETIR}
          valor={repOutro ? null : (String(rep) as '0')}
          mostra={repOutro ? nomeRepetir(rep) : undefined}
          aoEscolher={v => (setRep(Number(v)), lin.fechar())}
          aberta={lin.aberta === 'rep'}
          aoAbrir={() => lin.abrir('rep')}
        />
        <Escolha
          titulo="Cômodo"
          icone={House}
          opcoes={[['', 'Nenhum'], ...comodos.map(r => [r.id, r.n] as [string, string])]}
          valor={comodo}
          aoEscolher={v => (setComodo(v), lin.fechar())}
          aberta={lin.aberta === 'com'}
          aoAbrir={() => lin.abrir('com')}
        />
        {minha ? <QuemVe titulo={`Quem vê a lista ${item.list}`} soEu={soEu} aoMudar={setSoEu} aberta={lin.aberta === 've'} aoAbrir={() => lin.abrir('ve')} /> : null}
      </Grupo>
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
  const lin = useAberta();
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
      <Campo
        rotulo="Nome da lista"
        value={lista}
        onChangeText={v => (setLista(v), setErros(x => ({ ...x, lista: undefined })))}
        placeholder="Farmácia, Livros, Pet"
        maxLength={24}
        autoFocus
        erro={erros.lista}
      />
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
          <Grupo>
            <QuemVe titulo="Quem vê a lista" soEu={soEu} aoMudar={setSoEu} aberta={lin.aberta === 've'} aoAbrir={() => lin.abrir('ve')} />
          </Grupo>
        </>
      ) : null}
      <Botao titulo="Criar lista" onPress={criar} />
    </>
  );
}
