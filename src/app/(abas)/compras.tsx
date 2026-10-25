/* Compras: o que comprar? Mora dentro da Casa (volta para ela). No alto, as fichas das listas (Mercado, Farmácia, Livros… e
   + para uma nova); o Mercado abre primeiro. No Mercado: a capa com quanto tem na lista, a previsão pelo último preço pago,
   a verba e o botão que leva ao mercado; logo abaixo, o campo "Anotar item" (com o código de barras); depois a lista em grade,
   na ordem do corredor; o que costuma acabar, num toque; e as últimas compras, com o Histórico e os Preços. */
import { useMemo, useState } from 'react';
import { Pressable, ScrollView, Share, View } from 'react-native';
import { useRouter } from 'expo-router';
import { CalendarDays, ChartLine, House, ListOrdered, Lock, Plus, Receipt, ScanBarcode, Share2, ShoppingCart, Store, Wallet } from 'lucide-react-native';

import { CampoAnotar } from '@/components/compras/CampoAnotar';
import { JanelaCodigo } from '@/components/compras/CodigoDeBarras';
import { JanelaEmCasa } from '@/components/compras/EmCasa';
import { JanelaItem } from '@/components/compras/Item';
import { JanelaMercado, type PagMercado } from '@/components/compras/Mercado';
import { JanelaNota } from '@/components/compras/NotaFiscal';
import { JanelaNovaLista, ListaOutra } from '@/components/compras/Outras';
import { useJanelaPlanos } from '@/components/eu/Plus';
import { usePerfil } from '@/dados/perfil';
import { JanelaCompra } from '@/components/compras/UmaCompra';
import { Botao, Capa, Grupo, Icone, Janela, Linha, LinhaChave, LinhaItem, Texto, Vazio, useAviso } from '@/components/ui';
import { Tela } from '@/components/ui/Tela';
import { IconeProduto } from '@/components/IconeProduto';
import { useCompras } from '@/dados/compras';
import { useDados } from '@/dados/dados';
import { useLimiteIda } from '@/dados/mercado';
import { BLOCOS_COMPRAS } from '@/dados/regras/telas';
import { useTela } from '@/dados/telas';
import {
  SECOES, chaveDoMercado, costumaAcabar, emCasa, fraseVerba, listasOutras, nomeDaOrdem, nomeRepeteMercado, nomeVerba, posicaoDaSecao, previsao, proximaIda, quandoMercado, secaoDe,
  sequenciaDasSecoes, sobraDaIda, sobraDaVerba, textoDaLista, totalCarrinho, ultimosPrecos, type Compra, type ItemLista,
} from '@/dados/regras/compras';
import { brl, diaFalado, hojeStr } from '@/lib/datas';
import { cn } from '@/lib/cn';

const n = (q: number, um: string, varios: string) => `${q} ${q === 1 ? um : varios}`;

export default function Compras() {
  const { dados } = useDados();
  const [atual, setAtual] = useState<string | null>(null); // null: o Mercado
  const [nova, setNova] = useState(false);
  /* outra lista além da do mercado é do Homya Plus: no limite, o + abre os planos */
  const { cheio } = usePerfil();
  const planos = useJanelaPlanos();
  const listas = listasOutras(dados.outros);
  const aberta = atual && listas.includes(atual) ? atual : null;
  const ficha = (sel: boolean, rotulo: string, aoTocar: () => void, conteudo: React.ReactNode, n = 0) => (
    <Pressable
      key={rotulo}
      accessibilityRole="tab"
      accessibilityState={{ selected: sel }}
      accessibilityLabel={n ? `${rotulo}: ${n} para comprar` : rotulo}
      onPress={aoTocar}
      className={cn('min-h-[40px] flex-row items-center gap-1.5 rounded-full border px-4', sel ? 'border-primary bg-secondary' : 'border-border bg-card active:bg-accent')}>
      {conteudo}
    </Pressable>
  );
  const nome = (sel: boolean, t: string) => (
    <Texto estilo="detalhe" className={cn(sel ? 'font-semi text-secondary-foreground' : 'font-media')}>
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
              {priv ? <Icone icone={Lock} tamanho={13} cor={sel ? 'secondary-foreground' : 'foreground'} /> : null}
              {nome(sel, l)}
            </>
          ), dados.outros.filter(o => o.list === l && !o.done).length);
        })}
        {ficha(false, 'Nova lista', () => (cheio('others') ? planos.abrir('Outras listas além da do mercado são do Homya Plus. As que você já tem continuam aqui.') : setNova(true)), <Icone icone={Plus} tamanho={18} />)}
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
      {planos.janela}
    </Tela>
  );
}

function ListaMercado() {
  const { dados, carregando } = useDados();
  const { anotarItem, alternar } = useCompras();
  const aviso = useAviso();
  const router = useRouter();
  const [aberto, setAberto] = useState<ItemLista | null>(null);
  const [aberta, setAberta] = useState<Compra | null>(null);
  const [codigo, setCodigo] = useState(false);
  const [mercado, setMercado] = useState<PagMercado | null>(null);
  const [estoque, setEstoque] = useState(false);
  const [nota, setNota] = useState(false);
  const [editar, setEditar] = useState(false);
  const tela = useTela('compras');
  const mostra = (k: string) => tela.ligado(k, true);

  /* a lista na ordem das seções do mercado de vocês (a do Dia do mercado, a da casa ou a do app) */
  const k = chaveDoMercado(dados.mercado.loja, dados.idas);
  const seq = useMemo(() => sequenciaDasSecoes(dados.mercado.ordens, k), [dados.mercado.ordens, k]);
  const lista = useMemo(() => {
    const r = posicaoDaSecao(seq);
    return dados.compras.filter(i => !i.checked).sort((a, b) => r(secaoDe(a.title, dados.secoes)) - r(secaoDe(b.title, dados.secoes)));
  }, [dados.compras, dados.secoes, seq]);
  const noCarrinho = dados.compras.filter(i => i.checked).length;
  const precos = useMemo(() => ultimosPrecos(dados.itensIdas, dados.idas), [dados.itensIdas, dados.idas]);
  const prev = previsao(lista, precos);
  const limite = useLimiteIda();
  const carrinho = totalCarrinho(dados.compras);
  const verba = mostra('verba') ? (limite ? sobraDaIda(limite, carrinho) : sobraDaVerba(dados.mercado, carrinho, dados.idas, hojeStr())) : null;
  const ida = mostra('mercado') ? proximaIda(dados.mercado, hojeStr()) : null;
  const acabando = useMemo(() => emCasa(dados.frequentes, dados.compras, dados.itensIdas, dados.idas).filter(x => x.nivel < 2 && !x.naLista).length, [dados.frequentes, dados.compras, dados.itensIdas, dados.idas]);
  const enviar = () => {
    const t = textoDaLista(dados.compras, dados.secoes, seq, dados.casa.nome || null);
    if (!t) return aviso('A lista está vazia');
    void Share.share({ message: t });
  };
  const acabar = mostra('sugestao') ? costumaAcabar(dados.frequentes, dados.compras) : [];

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
          {lista.length && !mostra('previsao')
            ? 'Toque em Ir ao mercado quando for comprar.'
            : lista.length && prev.conhecidos
            ? `Deve dar uns ${brl(Math.round(prev.total)).replace(/,00$/, '')}${prev.conhecidos < prev.de ? ` (pelo preço de ${prev.conhecidos})` : ''}`
            : lista.length
              ? 'O total aparece quando você puser os preços no mercado.'
              : 'Anote abaixo o que acabou.'}
        </Texto>
        {/* o dia do mercado e a verba numa linha que abre o mercado da casa (marketLine do PWA) */}
        {verba || ida ? (
          <Pressable accessibilityRole="button" accessibilityHint="Abre o Dia do mercado e a verba" onPress={() => setMercado(ida ? 'dia' : 'verba')} className="mt-1 min-h-toque justify-center">
            <Texto estilo="detalhe" className="text-capa-texto opacity-80" numberOfLines={2}>
              {[ida ? `Mercado ${quandoMercado(ida, dados.mercado.hora, hojeStr()).toLowerCase()}` : '', fraseVerba(verba) ?? ''].filter(Boolean).join(' · ')}
            </Texto>
          </Pressable>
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

      {/* 3. A lista em linhas com o círculo (como no resto do app), na ordem do corredor; o círculo põe no carrinho */}
      {lista.length ? (
        <Grupo rotulo={`Na lista · ${lista.length}`}>
          {lista.map(i => (
            <LinhaItem
              key={i.id}
              titulo={i.title}
              figura={<IconeProduto titulo={i.title} escolhas={dados.secoes} tamanho={20} />}
              detalhe={i.quantity ? [i.quantity] : []}
              rotuloConcluir={`Pôr ${i.title} no carrinho`}
              aoConcluir={() => aviso(`No carrinho: ${i.title}`, { desfazer: alternar(i) })}
              aoTocar={() => setAberto(i)}
              rotuloTocar={`Abrir ${i.title}`}
            />
          ))}
        </Grupo>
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
              aoTocar={() => setAberta(c)}
            />
          ))}
          <Linha icone={ChartLine} titulo="Histórico e preços" aoTocar={() => router.navigate('/historico')} />
        </Grupo>
      ) : null}

      {/* 6. O mercado da casa e o que é raro (zona 7): dia, verba, ordem, Em casa, a nota e enviar a lista */}
      <Grupo rotulo="Mercado da casa">
        <Linha icone={CalendarDays} titulo="Dia do mercado" valor={dados.mercado.repete ? nomeRepeteMercado(dados.mercado.repete, dados.mercado.val) : (p => (p ? quandoMercado(p, dados.mercado.hora, hojeStr()) : 'Escolher'))(proximaIda(dados.mercado, hojeStr()))} aoTocar={() => setMercado('dia')} />
        <Linha icone={Wallet} titulo="Verba do mercado" valor={limite ? `${brl(limite).replace(/,00$/, '')} nesta ida` : nomeVerba(dados.mercado)} aoTocar={() => setMercado('verba')} />
        <Linha icone={ListOrdered} titulo="Ordem das seções" valor={nomeDaOrdem(dados.mercado.ordens, k)} aoTocar={() => setMercado('ordem')} />
        <Linha icone={House} titulo="Em casa" valor={acabando ? `${acabando} acabando` : undefined} aoTocar={() => setEstoque(true)} />
        <Linha icone={Receipt} titulo="Registrar pela nota fiscal" aoTocar={() => setNota(true)} />
        {lista.length ? <Linha icone={Share2} titulo="Enviar a lista" aoTocar={enviar} /> : null}
      </Grupo>

      {/* Editar Compras: "Editar" discreto no fim, como o Editar Hoje */}
      <View className="mb-6 items-center">
        <Botao titulo="Editar" tipo="texto" pequeno onPress={() => setEditar(true)} accessibilityLabel="Editar Compras" />
      </View>
      <Janela aberta={editar} titulo="Editar Compras" aoFechar={() => setEditar(false)}>
        <Texto tom="suave" className="mb-4 px-1">
          Escolha o que aparece no seu Mercado.
        </Texto>
        <Grupo rotulo="No Mercado" nota="Só muda para você, em todos os seus aparelhos. A verba continua valendo no carrinho.">
          {BLOCOS_COMPRAS.filter(([k]) => k !== 'verba' || mostra('mercado')).map(([k, nome, padrao]) => (
            <LinhaChave key={k} titulo={nome} ligado={tela.ligado(k, padrao)} aoMudar={v => tela.trocar(k, v, padrao)} />
          ))}
        </Grupo>
        <Botao titulo="Pronto" onPress={() => setEditar(false)} />
      </Janela>

      <JanelaItem item={aberto} aoFechar={() => setAberto(null)} />
      <JanelaMercado inicio={mercado} aoFechar={() => setMercado(null)} />
      <JanelaEmCasa aberta={estoque} aoFechar={() => setEstoque(false)} aoNota={() => (setEstoque(false), setNota(true))} />
      <JanelaNota aberta={nota} aoFechar={() => setNota(false)} />
      <JanelaCompra ida={aberta} aoFechar={() => setAberta(null)} />
      <JanelaCodigo aberta={codigo} aoFechar={() => setCodigo(false)} />
    </>
  );
}
