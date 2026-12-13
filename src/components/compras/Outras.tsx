/* Outras listas, fora do mercado (como no PWA, shop-outras.js): Farmácia, Livros, Pet… Sem carrinho nem verba: cada item tem
   o "comprei" no círculo, preço e link opcionais e o repetir (remédio de uso contínuo, ração: volta sozinho para a lista).
   Cada lista é uma página (/compras/lista/[k], Gus 25/10), com Lista · Comprados: o que foi comprado é o acompanhamento
   (livre no mês; o gasto por mês em barras é do Plus). */
import { useEffect, useMemo, useRef, useState } from 'react';
import { View } from 'react-native';
import { Lock, Repeat, ShoppingBag, Check, House } from 'lucide-react-native';
import { LinhaPlus, PreviaPlus, useTravas } from '@/components/eu/Plus';
import { FRASE_HISTORICO } from '@/dados/regras/planos';

import { CampoAnotar } from '@/components/compras/CampoAnotar';
import { Barras, Botao, Campo, Capa, Escolha, Grupo, Icone, Janela, LinhaItem, ChaveQuemVe, paraQuem, QuemVe, SecaoDoGrupo, Segmentado, Texto, Troca, Vazio, useAberta, useAviso } from '@/components/ui';
import { useCompras } from '@/dados/compras';
import { useDados } from '@/dados/dados';
import { comodosDe } from '@/dados/regras/casa';
import { gastoDaLista, lerValor, nomeDaLista, nomeRepetir, porComodo, previsaoOutra, ultimosPrecos, voltaEm, type OutroItem } from '@/dados/regras/compras';
import { abrirLink, linkSeguro } from '@/lib/abrirLink';
import { brl, curto, hojeStr } from '@/lib/datas';

const n = (q: number, um: string, varios: string) => `${q} ${q === 1 ? um : varios}`;
const valorEscrito = (v: number | null | undefined) => (v == null ? '' : v.toFixed(2).replace('.', ','));

export function ListaOutra({ lista }: { lista: string }) {
  const { dados } = useDados();
  const { anotarOutro, comprarOutro } = useCompras();
  const aviso = useAviso();
  const [aberto, setAberto] = useState<OutroItem | null>(null);
  const [secao, setSecao] = useState<'lista' | 'comprados'>('lista');
  const { histDesde: desde } = useTravas();
  const todos = dados.outros.filter(o => o.list === lista);
  const falta = todos.filter(o => !o.done);
  const comprados = todos.filter(o => o.done).sort((a, b) => String(b.done_at ?? '').localeCompare(String(a.done_at ?? '')));
  const diaDe = (o: OutroItem) => (o.done_at ? hojeStr(new Date(o.done_at)) : '');
  const vistos = comprados.filter(o => !desde || diaDe(o) >= desde), antigos = comprados.length - vistos.length;
  const gasto = useMemo(() => gastoDaLista(dados.outros, lista, hojeStr()), [dados.outros, lista]);
  const precos = useMemo(() => ultimosPrecos(dados.itensIdas, dados.idas), [dados.itensIdas, dados.idas]);
  const prev = previsaoOutra(dados.outros, lista, precos);
  const soEu = todos.some(o => o.private) || dados.listasProntas.some(p => p.private && p.name === lista);
  /* com algum item num cômodo, a lista se separa por cômodo, na ordem dos cômodos da casa */
  const comodos = comodosDe(dados.casa);
  const grupos = porComodo(falta, comodos);

  const comprar = (o: OutroItem) => {
    const { desfazer, gasto, saiu } = comprarOutro(o);
    if (o.done) return aviso(`${o.title} voltou para a lista${saiu ? ` · ${brl(saiu)} saiu de Finanças` : ''}`, { desfazer });
    const volta = voltaEm({ ...o, done: true, done_at: new Date().toISOString() });
    aviso(`${o.title}: comprado${gasto ? ` · ${brl(gasto)} em Finanças` : ''}${volta ? ` · volta ${curto(volta)}` : ''}`, { desfazer });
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
        <Texto estilo="detalhe" className="mt-1 text-capa-texto opacity-80">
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
        /* os cômodos como faixas dentro de um cartão só, como as seções do mercado */
        <Grupo rotulo={`Para comprar · ${falta.length}`}>
          {grupos.flatMap(g => [
            grupos.length > 1 ? <SecaoDoGrupo key={'s' + (g.comodo?.id ?? 'outros')} titulo={g.comodo ? g.comodo.n : 'Outros'} /> : null,
            ...g.itens.map(o => (
              <LinhaItem
                key={o.id}
                titulo={o.title}
                detalhe={[o.price != null ? brl(Number(o.price)) : '', o.repeat_days ? nomeRepetir(o.repeat_days) : '']}
                rotuloConcluir={`Marcar ${o.title} como comprado`}
                aoConcluir={() => comprar(o)}
                aoTocar={() => setAberto(o)}
                rotuloTocar={`Abrir ${o.title}`}
              />
            )),
          ])}
        </Grupo>
      ) : (
        <Grupo>
          <Vazio icone={comprados.length ? Check : ShoppingBag} titulo={comprados.length ? `Tudo comprado em ${lista}` : 'Lista vazia'} texto="Anote no campo acima o que precisa comprar." />
        </Grupo>
      )}

      </>
      ) : (
        <>
          {/* o que saiu na lista, mês a mês, com a média (no Grátis, borrado, com o convite do Plus por cima) */}
          {gasto.barras.some(b => b.v > 0) ? (
            <PreviaPlus titulo={`Veja quanto sai em ${lista} por mês com o Homya Plus`} motivo="O gasto por mês de cada lista é do Homya Plus.">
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
            </PreviaPlus>
          ) : null}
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
          {antigos ? <LinhaPlus titulo={`${antigos} ${antigos === 1 ? 'compra dos meses anteriores' : 'compras dos meses anteriores'}`} motivo={FRASE_HISTORICO} /> : null}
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
        mascara="decimal"
        placeholder="0,00"
        erro={erro}
      />
      <Campo rotulo="Link da loja, se tiver" value={link} onChangeText={setLink} keyboardType="url" autoCapitalize="none" placeholder="Cole o link" />
      {linkSeguro(item.link) ? <Botao titulo="Abrir o link" tipo="texto" className="-mt-2 mb-3" onPress={() => void abrirLink(item.link)} /> : null}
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
/* nome: a lista já vem com esse nome (o exemplo tocado na tela vazia de Minhas listas) */
export function JanelaNovaLista({ aberta, aoFechar, aoCriar, soEu, nome }: { aberta: boolean; aoFechar: () => void; aoCriar: (lista: string) => void; soEu?: boolean; nome?: string }) {
  return (
    <Janela aberta={aberta} titulo="Nova lista" aoFechar={aoFechar}>
      {aberta ? <NovaLista aoCriar={aoCriar} soEu={soEu} nome={nome} /> : null}
    </Janela>
  );
}

/* aberta pelo Eu (Minhas listas), já vem em Só eu */
function NovaLista({ aoCriar, soEu: inicial = false, nome = '' }: { aoCriar: (lista: string) => void; soEu?: boolean; nome?: string }) {
  const { dados } = useDados();
  const { anotarOutro } = useCompras();
  const aviso = useAviso();
  const [lista, setLista] = useState(nome);
  const [item, setItem] = useState('');
  const [soEu, setSoEu] = useState(inicial);
  const [erros, setErros] = useState<{ lista?: string; item?: string }>({});
  const criar = () => {
    const e = { lista: lista.trim() ? undefined : 'Escreva o nome da lista, como Farmácia.', item: item.trim() ? undefined : 'Escreva o primeiro item, como Protetor solar.' };
    if (e.lista || e.item) return setErros(e);
    /* o nome de uma lista que já existe com outro "Quem vê": a lista nova pede outro nome, para não misturar o seu com o da casa */
    const ja = dados.outros.find(o => o.list === nomeDaLista(lista, dados.outros));
    if (ja && ja.private !== soEu)
      return setErros({ lista: soEu ? `A casa já tem a lista ${ja.list}. Dê outro nome à sua.` : `Você já tem a lista ${ja.list} só sua. Dê outro nome.` });
    const r = anotarOutro(item, lista, soEu);
    if (r.ja) return setErros({ item: `${r.ja.title} já está em ${r.ja.list}.` });
    if (!r.lista) return;
    aoCriar(r.lista);
    aviso(`Em ${r.lista}: ${r.titulo}`, { desfazer: r.desfazer });
  };
  return (
    <>
      {/* Quem vê no alto (DEC-M-124) */}
      {dados.membros.length > 1 ? <ChaveQuemVe rotulo="Quem vê a lista" soEu={soEu} aoMudar={setSoEu} /> : null}
      <Campo
        rotulo="Nome da lista"
        value={lista}
        onChangeText={v => (setLista(v), setErros(x => ({ ...x, lista: undefined })))}
        placeholder={inicial ? 'Meu mercado, Presentes, Roupas' : 'Farmácia, Livros, Pet'}
        maxLength={24}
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
      <Botao titulo={dados.membros.length > 1 ? `Criar ${paraQuem(soEu)}` : 'Criar lista'} onPress={criar} />
    </>
  );
}
