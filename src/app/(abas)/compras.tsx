/* Compras na Homya Seda (Gus, 04/12/2026, DEC-M-020 e DEC-M-022). No alto, as listas em abas sublinhadas (Mercado, cada outra
   lista e + para uma nova; o Mercado abre primeiro) e o campo da IA. No Mercado: o cartão "Para comprar" (a previsão pelo último
   preço pago, a verba e o botão que leva ao mercado); a lista com o campo "Anotar item" (com o código de barras), na ordem do
   corredor, com o check à direita; o que pode estar acabando, num toque; e "Mais do mercado" (Registrar compra, Histórico, Nota
   fiscal, Enviar a lista, Mercado da casa) no lugar da fileira de atalhos.
   Redesenho aprovado pelo Gus em 10/12/2026 (etapa 1, print 3-compras): Compras separa planejar de comprar. O cartão responde
   "quanto falta e quanto vai custar" e tem o "Começar compra", que abre o modo mercado (o carrinho redondo saiu); "Pode estar
   acabando" fica logo abaixo do "Anotar item"; a lista sem o desenho do produto (a faixa e o preço da última vez); os preços que
   mudaram numa linha que abre o Histórico. */
import { GuiaDaAba, useGuiaDaAba } from '@/components/previas/GuiasSeda';
import { ComecarDaArea, useComecarDaArea } from '@/components/comecar/Comecar';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { Pressable, ScrollView, Share, StyleSheet, Text, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { usePratoDeHoje } from '@/components/compras/Cardapio';
import { ChartLine, Check, ChefHat, ClipboardCheck, Clock, House, Lightbulb, MessageCircle, Plus, Receipt, Settings2, ShoppingBag, ShoppingBasket, Store } from 'lucide-react-native';

import { useAbrirCriar } from '@/components/CriarJanela';
import { CampoAnotar } from '@/components/compras/CampoAnotar';
import { JanelaEmCasa } from '@/components/compras/EmCasa';
import { JanelaItem } from '@/components/compras/Item';
import { JanelaMercado, type PagMercado } from '@/components/compras/Mercado';
import { JanelaNota } from '@/components/compras/NotaFiscal';
import { JanelaPreco } from '@/components/compras/Preco';
import { JanelaNovaLista } from '@/components/compras/Outras';
import { JanelaRegistrar } from '@/components/compras/Registrar';
import { useJanelaPlanos, useTravas } from '@/components/eu/Plus';
import { CartaoDoResultado, PreviaBarras, PreviaNumero, PreviaVariacoes } from '@/components/eu/CartaoDoResultado';
import { pedirFalaNoChat, pedirFocoNoChat } from '@/dados/focoDoChat';
import { mercadoDoMes, precoPorMercado } from '@/dados/regras/resultadoPlus';
import { usePerfil } from '@/dados/perfil';
import { AbasSeda, AlvoPasseio, BlocoResumo, BotaoCriarOutra, BotaoPilula, CartaoVidro, DivisorSeda, LinhaAgenda, LinhaSeda, Pilula, SecaoSeda, useAviso } from '@/components/ui';
import { CartaoSugestaoIA } from '@/components/seda/CartaoSugestaoIA';
import { JanelaSeda } from '@/components/ui/JanelaSeda';
import { TelaSeda } from '@/components/ui/TelaSeda';
import { useCompras } from '@/dados/compras';
import { useDados } from '@/dados/dados';
import { useIALiberada } from '@/dados/homya2';
import { escolherLojaDaCapa, useLimiteIda } from '@/dados/mercado';
import { useTela } from '@/dados/telas';
import {
  candidatoRepetir, chaveDoMercado, chaveLoja, lojasParaComparar, precoDoItemNaLoja, precosPorLoja, previsaoNaLoja, costumaAcabar, podeAcabar, porSecao, somarQuantidade, sugestoesAoDigitar, emCasa, fraseVerba, listasOutras, posicaoDaSecao, previsao, proximaIda, quandoMercado, secaoDe,
  sequenciaDasSecoes, sobraDaIda, sobraDaVerba, textoDaLista, totalCarrinho, ultimosPrecos, produtos, variacoesDePreco, type ItemLista,
} from '@/dados/regras/compras';
import { cartaoDoMercado, fraseDoLimite, sugestoesDasCompras } from '@/dados/regras/comprasSeda';
import { fraseAcabando, outrasComItens } from '@/dados/regras/resumos';
import { secaoDaAba } from '@/dados/regras/busca';
import { brl, hojeStr, mesChave, nomeMes } from '@/lib/datas';
import { chaveProduto, lerQtd } from '@/dados/regras/anotar';
import { useSeda } from '@/tema/TemaProvider';
import { ESPACO_SEDA, RAIO_SEDA } from '@/tema/seda';
import { FONTE, NUMERO_DO_CARTAO, ROTULO_DO_CARTAO } from '@/tema/tokens';
import { tam } from '@/tema/escala';

/* a lista vazia mostra itens comuns para pôr num toque (varredura de UX, Gus 11/12/2026) */
const ITENS_COMUNS = ['Leite', 'Pão', 'Ovos', 'Café', 'Arroz', 'Feijão', 'Banana', 'Papel higiênico'];

export default function Compras() {
  const { dados } = useDados();
  const [nova, setNova] = useState(false);
  const router = useRouter();
  const abrirCriar = useAbrirCriar();
  const comIA = useIALiberada();
  /* outra lista além da do mercado é do Homya Plus: no limite, o + abre os planos */
  const { cheio } = usePerfil();
  const planos = useJanelaPlanos();
  const listas = listasOutras(dados.outros, dados.listasProntas);
  /* cada outra lista é uma página (/compras/lista/[k]); a aba leva até ela */
  const abrir = (l: string) => router.push({ pathname: '/compras/lista/[k]', params: { k: l } });
  /* a chave da aba fixa não colide com o nome de uma lista (uma lista chamada "mercado" continua abrindo a sua página) */
  const abas: [string, string][] = [[':mercado', 'Mercado'], ...listas.map(l => [`l:${l}`, l] as [string, string])];
  const acabandoAgora = dados.frequentes.find(f => f.stock === 1)?.title ?? null;
  const sugestoes = sugestoesDasCompras({ acabando: acabandoAgora, mercado: !!dados.mercado.dia, listaCheia: dados.compras.filter(i => !i.checked).length >= 8 });

  const guia = useGuiaDaAba('compras'); // o ? do alto abre o guia da aba de novo
  const comeco = useComecarDaArea('compras');
  return (
    <TelaSeda
      /* o título é a aba (Gus 06/12/2026: "Mercado" repetia a aba de baixo); o nome da casa fica em cima, sem repetir "Compras" */
      contexto={dados.casa.nome ?? ''}
      titulo="Compras"
      /* em Compras o campo do alto é o "Anotar item" (DEC-M-222: dois campos de escrever, um em cima do outro, confundiam): o da Mya sai daqui,
         e a Mya do alto continua abrindo a conversa */
      ia={{ semCampo: true, sugestoes, aba: 'compras', dica: 'Peça ou anote algo…', aoTocar: () => (comIA ? (pedirFocoNoChat(), router.push('/pedir')) : abrirCriar(secaoDaAba('compras'), 'compra')), aoFalar: comIA ? () => (pedirFalaNoChat(), router.push('/pedir')) : undefined }}
      /* as listas em abas sublinhadas (o filtro da Seda, DEC-M-022): o Mercado aqui, cada outra lista na página dela, + para uma nova */
      abas={
        <AlvoPasseio nome="compras.abas">
        <AbasSeda
          rotulo="Listas"
          opcoes={abas}
          valor=":mercado"
          aoMudar={v => (v.startsWith('l:') ? abrir(v.slice(2)) : undefined)}
          mais={{ rotulo: 'Nova lista', aoTocar: () => (cheio('others') ? planos.abrir('Outras listas além da do mercado são do Homya Plus. As que você já tem continuam aqui.') : setNova(true)) }}
        />
        </AlvoPasseio>
      }>
      <GuiaDaAba aba="compras" controle={{ ...guia, aberta: guia.aberta && !comeco.ocupada }} />
      <ComecarDaArea controle={comeco} />
      <ListaMercado comIA={comIA} aoNovaLista={() => (cheio('others') ? planos.abrir('Outras listas além da do mercado são do Homya Plus. As que você já tem continuam aqui.') : setNova(true))} />

      <JanelaNovaLista
        aberta={nova}
        aoFechar={() => setNova(false)}
        aoCriar={l => {
          setNova(false);
          abrir(l);
        }}
      />
      {planos.janela}
    </TelaSeda>
  );
}

function ListaMercado({ comIA, aoNovaLista }: { comIA: boolean; aoNovaLista?: () => void }) {
  const { dados, carregando } = useDados();
  /* a prévia do Plus: o mercado do mês e o preço de um produto em cada mercado (estratégia do Plus, Gus 05/12/2026) */
  const mercadoPlus = useMemo(() => mercadoDoMes(dados.idas, mesChave()), [dados.idas]);
  const precoPlus = useMemo(() => precoPorMercado(dados.idas, dados.itensIdas), [dados.idas, dados.itensIdas]);
  /* o preço de cada item desde a última vez (Gus 05/12/2026: o histórico de preços é do Plus e fica à vista aqui) */
  const { gratis } = useTravas();
  const variacoes = useMemo(
    () => variacoesDePreco(produtos(dados.itensIdas, dados.idas)).map(v => ({ chave: v.chave, nome: v.titulo, antes: brl(v.antes), agora: `${brl(v.agora)}${v.suf}`, pct: v.pct })),
    [dados.itensIdas, dados.idas],
  );
  const { cores } = useSeda();
  const { anotarItem, anotarColada, mudarItem, repetirNaLista, naoSugerirRepetir } = useCompras();
  const aviso = useAviso();
  const cardapio = usePratoDeHoje();
  /* a lista do mercado aberta na própria aba ("Ver lista" no bloco); fechada, a aba fica só nos resumos (DEC-M-240) */
  const [verLista, setVerLista] = useState(false);
  const router = useRouter();
  const [aberto, setAberto] = useState<ItemLista | null>(null);
  /* o check do item já pergunta o preço, a quantidade e a marca, para ele ir ao carrinho preenchido; "Pular" põe como está */
  const [pondo, setPondo] = useState<ItemLista | null>(null);
  const [mercado, setMercado] = useState<PagMercado | null>(null);
  const [estoque, setEstoque] = useState(false);
  const [nota, setNota] = useState(false);
  const [registrando, setRegistrando] = useState(false);
  /* da busca do Anotar: abre a página do mercado da casa que a pessoa procurou */
  const { abrir } = useLocalSearchParams<{ abrir?: string }>();
  useEffect(() => {
    if (abrir === 'emcasa') setEstoque(true);
    else if (abrir === 'nota') setNota(true);
    else if (abrir === 'registrar') setRegistrando(true);
    else if (abrir === 'verba' || abrir === 'dia' || abrir === 'ordem') setMercado(abrir);
  }, [abrir]);
  const tela = useTela('compras');
  const mostra = useCallback((k: string) => tela.ligado(k, true), [tela]);

  /* a lista na ordem das seções do mercado de vocês (a do Dia do mercado, a da casa ou a do app) */
  const k = chaveDoMercado(dados.mercado.loja, dados.idas);
  const seq = useMemo(() => sequenciaDasSecoes(dados.mercado.ordens, k), [dados.mercado.ordens, k]);
  const lista = useMemo(() => {
    const r = posicaoDaSecao(seq);
    return dados.compras.filter(i => !i.checked).sort((a, b) => r(secaoDe(a.title, dados.secoes)) - r(secaoDe(b.title, dados.secoes)));
  }, [dados.compras, dados.secoes, seq]);
  const noCarrinho = dados.compras.filter(i => i.checked).length;
  const precos = useMemo(() => ultimosPrecos(dados.itensIdas, dados.idas), [dados.itensIdas, dados.idas]);
  /* preço por mercado (Gus 01/11): com dois mercados ou mais com preços, a capa troca entre os dois mais frequentes e a
     previsão usa o preço de cada um; a linha do item diz o preço ali ou onde está mais barato */
  const porLoja = useMemo(() => precosPorLoja(dados.itensIdas, dados.idas, dados.precosVistos), [dados.itensIdas, dados.idas, dados.precosVistos]);
  const lojasCmp = useMemo(() => lojasParaComparar(dados.idas, porLoja, hojeStr(), dados.precosVistos), [dados.idas, porLoja, dados.precosVistos]);
  const [lojaEscolhida, setLojaEscolhida] = useState<string | null>(null);
  const comparar = lojasCmp.length >= 2 && mostra('previsao');
  const lojaSel = comparar ? (lojasCmp.find(l => l.k === (lojaEscolhida ?? chaveLoja(dados.mercado.loja))) ?? lojasCmp[0]) : null;
  /* a previsão em cada mercado (Gus 01/11: no lugar das pílulas, uma linha que abre todos, para caber 2, 3 ou 4 mercados) */
  const prevs = useMemo(() => (comparar ? lojasCmp.map(l => ({ ...l, p: previsaoNaLoja(lista, l.k, porLoja, precos, lojasCmp) })) : []), [comparar, lojasCmp, lista, porLoja, precos]);
  /* o carrinho do botão flutuante abre no mercado da previsão (só com dois mercados ou mais para comparar) */
  const nomeLojaSel = lojaSel?.nome ?? null;
  useEffect(() => {
    escolherLojaDaCapa(nomeLojaSel);
    return () => escolherLojaDaCapa(null);
  }, [nomeLojaSel]);
  const prevLoja = lojaSel ? prevs.find(x => x.k === lojaSel.k)!.p : null;
  const maisBarata = prevs.length ? [...prevs].sort((a, b) => a.p.total - b.p.total)[0] : null;
  const [escolherLoja, setEscolherLoja] = useState(false);
  const prev = prevLoja ?? previsao(lista, precos);
  const limite = useLimiteIda();
  const carrinho = totalCarrinho(dados.compras);
  const verba = mostra('verba') ? (limite ? sobraDaIda(limite, carrinho) : sobraDaVerba(dados.mercado, carrinho, dados.idas, hojeStr())) : null;
  const ida = mostra('mercado') ? proximaIda(dados.mercado, hojeStr()) : null;
  const acabando = useMemo(() => emCasa(dados.frequentes, dados.compras, dados.itensIdas, dados.idas).filter(x => x.nivel < 2 && !x.naLista).length, [dados.frequentes, dados.compras, dados.itensIdas, dados.idas]);
  /* Enviar a lista (revisão do produto, ok do Gus 22/12/2026, DEC-M-226): o texto da lista levava o convite da CASA inteira, e quem
     recebia entrava vendo contas, tarefas e gastos. Agora a pessoa escolhe: só a lista (sem convite) ou chamar para morar na casa */
  const [envio, setEnvio] = useState(false);
  const convite = dados.casa.convite ?? null;
  const mandar = (comConvite: boolean) => {
    setEnvio(false);
    const t = textoDaLista(dados.compras, dados.secoes, seq, dados.casa.nome || null, comConvite ? convite : null);
    if (!t) return aviso('A lista está vazia');
    void Share.share({ message: t });
  };
  const enviar = () => {
    if (!lista.length) return aviso('A lista está vazia');
    return convite ? setEnvio(true) : mandar(false);
  };
  /* o que pode estar acabando (pelo ritmo das compras, e os marcados "Acabando" em Em casa) e, para completar, o que a casa
     mais compra; "há 9 dias" mostra o ritmo */
  const acabar = useMemo(() => {
    if (!mostra('sugestao')) return [];
    const ritmo = podeAcabar(dados.frequentes, dados.compras, dados.itensIdas, dados.idas, hojeStr());
    const ja = new Set(ritmo.map(r => r.chave));
    const mais = costumaAcabar(dados.frequentes, dados.compras)
      .filter(f => !ja.has(chaveProduto(f.title)))
      .map(f => ({ chave: f.id, titulo: f.title, quantidade: f.quantity, ha: null }));
    return [...ritmo, ...mais].slice(0, 6);
  }, [dados.frequentes, dados.compras, dados.itensIdas, dados.idas, mostra]);
  const acabando1 = useMemo(() => new Set(dados.frequentes.filter(f => f.stock === 1).map(f => chaveProduto(f.title))), [dados.frequentes]);
  const sugestao = useMemo(
    () => (mostra('sugestao') ? candidatoRepetir(dados.frequentes, dados.compras, dados.itensIdas, dados.idas) : null),
    [dados.frequentes, dados.compras, dados.itensIdas, dados.idas, mostra],
  );
  /* com 4 itens ou mais, a lista se divide pelas seções do mercado, cada uma com o seu título (como no PWA) */
  const grupos = useMemo(() => (lista.length >= 4 ? porSecao(lista, dados.secoes, seq) : null), [lista, dados.secoes, seq]);
  const voces = dados.membros.length > 1;

  const anotar = (t: string, qtd?: string | null) => {
    /* uma lista colada (a do WhatsApp): um item por linha, sem o que já está na lista nem o que veio riscado */
    const col = anotarColada(t);
    if (col) {
      const n = col.titulos.length,
        fora = col.fora ? ` · ${col.fora} já ${col.fora === 1 ? 'estava' : 'estavam'} na lista ou ${col.fora === 1 ? 'veio riscado' : 'vieram riscados'}` : '';
      if (!n) return aviso('Esses itens já estão na lista');
      return aviso(`${n === 1 ? `Na lista: ${col.titulos[0]}` : `${n} itens na lista`}${fora}`, { desfazer: col.desfazer });
    }
    const r = anotarItem(t, qtd);
    if (r.ja) {
      /* o mesmo item já está na lista: oferece somar a quantidade (L5 do PWA) */
      const ja = r.ja, soma = somarQuantidade(ja.quantity, qtd !== undefined ? qtd : lerQtd(t).qtd);
      return aviso(`${ja.title} já está na lista${ja.quantity ? ` (${ja.quantity})` : ''}`, soma ? { alt: [`Somar: ${soma}`, () => aviso(`${ja.title}: ${soma}`, { desfazer: mudarItem(ja, { quantity: soma }) })] } : undefined);
    }
    if (r.titulo) aviso(`Na lista: ${r.titulo}`, { desfazer: r.desfazer });
  };
  const linha = (i: ItemLista) => {
    /* o preço da última vez (no mercado escolhido, quando há mais de um); "mais barato no X" quando outro sai melhor */
    const u = precos.get(chaveProduto(i.title));
    const valor = lojaSel
      ? (p => (p.aqui ? p.aqui.preco : u ? u.preco : null))(precoDoItemNaLoja(i.title, lojaSel.k, porLoja, lojasCmp))
      : (u?.preco ?? null);
    /* sem quantidade, o preço é o da última compra inteira (a embalagem de 12): diz de quando é, com um mercado ou com dois */
    const preco = valor == null ? '' : i.quantity ? brl(valor) : `${brl(valor)} da última vez`;
    return (
      <LinhaAgenda
        key={i.id}
        semana=""
        dia=""
        semData
        categoria="cat-compras"
        nome={i.title}
        detalhe={[i.quantity ?? '', preco].filter(Boolean).join(' · ') || undefined}
        feito={false}
        aoMarcar={() => setPondo(i)}
        aoTocar={() => setAberto(i)}
        rotuloTocar={`Abrir ${i.title}`}
      />
    );
  };
  /* o bloco Acabando põe tudo na lista com um toque e um Desfazer só */
  const porTodosNaLista = () => {
    const feitos = acabar.map(f => anotarItem(f.titulo, f.quantidade)).filter(r => r.titulo);
    if (!feitos.length) return aviso('Esses itens já estão na lista');
    aviso(feitos.length === 1 ? `Na lista: ${feitos[0]!.titulo}` : `${feitos.length} itens na lista`, { desfazer: () => feitos.forEach(r => r.desfazer?.()) });
  };
  const outras = outrasComItens(dados.outros, listasOutras(dados.outros, dados.listasProntas));
  const ordenar = { titulo: 'Ordenar', rotulo: 'Ordenar as seções na ordem do mercado', aoTocar: () => setMercado('ordem' as PagMercado) };

  const cm = cartaoDoMercado({
    itens: lista.length,
    total: lista.length && prev.conhecidos && mostra('previsao') ? prev.total : null,
    sobra: verba ? verba.sobra : null,
    abrindo: carregando && !dados.compras.length,
  });
  const frase = [
    /* com a previsão, a linha diz de onde vem o "passa"/"cabe" da pílula: o que já foi e o total com a lista (DEC-M-180) */
    verba && lista.length && prev.conhecidos ? fraseDoLimite({ usado: verba.usado, total: prev.total, verba: verba.verba }) : (fraseVerba(verba) ?? ''),
    ida ? `mercado ${quandoMercado(ida, dados.mercado.hora, hojeStr()).toLowerCase()}` : '',
  ]
    .filter(Boolean)
    .join(' · ');

  return (
    <View style={s.blocos}>
      {/* Compras organiza, o Hoje executa (Gus, 24/12/2026, DEC-M-240, print 2-telas de project-files/resumo-nas-abas): a aba é uma
          pilha de blocos (a lista do mercado, o que está acabando, o cardápio, as outras listas, os mercados), cada um com o estado em
          uma frase e os botões de organizar. A ida ao mercado ("Começar compra") aparece no Hoje quando a lista tem itens; uma compra
          já começada continua aqui também, para não se perder. */}
      <AlvoPasseio nome="compras.lista">
      <BlocoResumo
        icone={ShoppingBasket}
        titulo="Lista do mercado"
        link={verLista ? 'Fechar lista' : 'Ver lista'}
        aoAbrir={() => setVerLista(v => !v)}
        frase={carregando && !dados.compras.length ? 'Abrindo…' : !lista.length ? 'Lista vazia' : cm.previsto ? `${lista.length} ${lista.length === 1 ? 'item' : 'itens'}, deve dar uns ${brl(Math.round(prev.total)).replace(/,00$/, '')}` : `${lista.length} ${lista.length === 1 ? 'item' : 'itens'} para comprar`}
        detalhe={frase || (lista.length && !cm.previsto ? 'O total aparece quando vocês puserem os preços' : null)}
        barra={verba && cm.previsto ? { parte: (verba.usado + prev.total) / verba.verba, tom: verba.sobra - prev.total < 0 ? 'erro' : (verba.usado + prev.total) / verba.verba > 0.85 ? 'alerta' : 'ok', rotulo: 'Previsto e já gasto, perto do limite' } : null}
        acoes={[
          ...(noCarrinho ? [{ titulo: `Voltar à compra · ${noCarrinho}`, principal: true, rotulo: `Voltar à compra: ${noCarrinho} no carrinho`, aoTocar: () => router.navigate(lojaSel ? { pathname: '/mercado', params: { loja: lojaSel.nome } } : '/mercado') }] : []),
          { titulo: '+ Item', principal: !noCarrinho, rotulo: 'Anotar item na lista', aoTocar: () => setVerLista(true) },
          { titulo: verba ? 'Mudar o limite' : 'Pôr um limite', aoTocar: () => setMercado('verba') },
          ...(lista.length ? [{ titulo: 'Enviar a lista', aoTocar: enviar }] : []),
        ]}>
        {cm.pilula && cm.pilula.tom !== 'ok' ? (
          <View style={s.pilulaLinha}>
            <Pilula tom={cm.pilula.tom}>{cm.pilula.texto}</Pilula>
          </View>
        ) : null}
      </BlocoResumo>
      </AlvoPasseio>

      {/* a ideia da Mya logo abaixo do primeiro bloco (Gus 10/12/2026, EST-31) */}
      {comIA ? <CartaoSugestaoIA tela="compras" jeito="pergunta" todos /> : null}

      {verLista ? (
        <>
      {/* 2. Anotar item, com "Pode estar acabando" logo abaixo; depois a lista nas seções do corredor, com o check à direita */}
      <View>
        <AlvoPasseio nome="compras.campo">
        <CampoAnotar
          seda
          placeholder="Anotar item: leite, arroz…"
          rotulo="Anotar item"
          colar
          aoAnotar={(t, q) => anotar(t, q)}
          sugerir={t => sugestoesAoDigitar(dados.frequentes, dados.compras, t).map(f => ({ id: f.id, titulo: f.title, qtd: f.quantity }))}
          extra={
            /* a nota fiscal dentro do campo (Gus 14/12/2026: "quero o botão de ler nota fiscal" no lugar do código de barras) */
            <Pressable accessibilityRole="button" accessibilityLabel="Ler a nota fiscal" onPress={() => setNota(true)} style={s.codigo}>
              <Receipt color={cores['texto-suave']} size={tam(22)} strokeWidth={2} />
            </Pressable>
          }
        />
        </AlvoPasseio>
        {/* Pode estar acabando, logo abaixo do campo (onde a pessoa está pensando no que pôr): pelo ritmo das compras e o que a
            casa mais compra, num toque; numa linha só */}
        {acabar.length ? (
          <>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={s.fichas} contentContainerStyle={s.fichasDentro}>
              {acabar.map(f => {
                const det = f.ha != null ? `há ${f.ha} dias` : acabando1.has(f.chave) ? 'acabando' : '';
                return (
                  <Pressable
                    key={f.chave}
                    accessibilityRole="button"
                    accessibilityLabel={`Pôr ${f.titulo} na lista${det ? `, comprado ${det}` : ''}`}
                    onPress={() => anotar(f.titulo, f.quantidade)}
                    style={({ pressed }) => [s.ficha, { borderColor: cores.borda }, pressed && { opacity: 0.6 }]}>
                    <Plus color={cores['texto-suave']} size={tam(16)} strokeWidth={2} />
                    <Text style={[s.fichaTexto, { color: cores.texto }]}>{f.titulo}</Text>
                  </Pressable>
                );
              })}
            </ScrollView>
          </>
        ) : null}
      </View>
      <SecaoSeda titulo={lista.length ? `Na lista · ${lista.length}` : 'Na lista'} acao={grupos ? { ...ordenar, titulo: 'Ordenar ›' } : undefined}>
        <View style={s.lista}>
          {grupos
            ? grupos.flatMap(g => [
                <Text key={'s' + g.secao.id} style={[s.grupo, { color: cores['texto-suave'] }]}>
                  {g.secao.nome.toUpperCase()}
                </Text>,
                ...g.itens.map(linha),
              ])
            : lista.map(linha)}
          {!lista.length && !(carregando && !dados.compras.length) ? (
            <View>
              <Text style={[s.vazia, { color: cores['texto-suave'] }]}>
                {acabar.length ? 'A lista está vazia. Escreva no campo acima ou toque num dos itens logo abaixo dele.' : 'A lista está vazia. Escreva no campo acima ou toque num item comum:'}
              </Text>
              {acabar.length ? null : (
                <ScrollView horizontal showsHorizontalScrollIndicator={false} style={s.fichas} contentContainerStyle={s.fichasDentro}>
                  {ITENS_COMUNS.map(t => (
                    <Pressable
                      key={t}
                      accessibilityRole="button"
                      accessibilityLabel={`Pôr ${t} na lista`}
                      onPress={() => anotar(t)}
                      style={({ pressed }) => [s.ficha, { borderColor: cores.borda }, pressed && { opacity: 0.6 }]}>
                      <Plus color={cores['texto-suave']} size={tam(16)} strokeWidth={2} />
                      <Text style={[s.fichaTexto, { color: cores.texto }]}>{t}</Text>
                    </Pressable>
                  ))}
                </ScrollView>
              )}
            </View>
          ) : null}
        </View>
      </SecaoSeda>

        </>
      ) : null}

      {/* Acabando: pelo jeito que a casa compra; um toque põe tudo na lista */}
      {acabar.length ? (
        <BlocoResumo
          icone={Clock}
          titulo="Acabando"
          frase={fraseAcabando(acabar.map(f => f.titulo))}
          detalhe="pelo jeito que vocês compram"
          acoes={[{ titulo: acabar.length === 1 ? 'Pôr na lista' : `Pôr os ${acabar.length} na lista`, principal: true, aoTocar: porTodosNaLista }]}
        />
      ) : null}

      {/* o cardápio da semana (DEC-M-130): mora em Compras porque o que ele produz é a lista do mercado */}
      <BlocoResumo
        icone={ChefHat}
        titulo="Cardápio da semana"
        aoAbrir={() => router.push('/compras/cardapio')}
        frase={cardapio.prato ? `Hoje: ${cardapio.prato.toLowerCase()}` : cardapio.temReceitas ? 'Nada escolhido para hoje' : 'Nenhuma receita ainda'}
        detalhe={cardapio.falta ? `faltam ${cardapio.falta} ${cardapio.falta === 1 ? 'item' : 'itens'} da semana` : cardapio.temReceitas ? null : 'receitas e o que vão comer na semana'}
        acoes={[{ titulo: 'Montar a semana', principal: !acabar.length, aoTocar: () => router.push('/compras/cardapio') }]}
      />

      {/* as outras listas (farmácia, pet…), cada uma abre a sua página */}
      {outras.length ? (
        <BlocoResumo
          icone={ShoppingBag}
          titulo="Outras listas"
          aoAbrir={() => router.push({ pathname: '/compras/lista/[k]', params: { k: outras[0]!.l } })}
          frase={outras.map(o => `${o.l} ${o.n}`).join(' · ')}
          acoes={outras.length > 1 ? outras.map(o => ({ titulo: o.l, aoTocar: () => router.push({ pathname: '/compras/lista/[k]', params: { k: o.l } }) })) : []}
        />
      ) : null}

      {/* os mercados: onde a lista sai mais barata (só com dois mercados com preço, no Plus) */}
      {!gratis && maisBarata && prevs.length >= 2 && lista.length ? (
        <BlocoResumo
          icone={Store}
          titulo="Mercados"
          aoAbrir={() => setEscolherLoja(true)}
          frase={`A lista sai mais barata no ${maisBarata.nome}`}
          detalhe={(c => (c && c.p.total - maisBarata.p.total >= 1 ? `uns ${brl(Math.round(c.p.total - maisBarata.p.total)).replace(/,00$/, '')} a menos que no ${c.nome}` : null))([...prevs].sort((x, y) => y.p.total - x.p.total)[0])}
        />
      ) : null}

      {aoNovaLista ? <BotaoCriarOutra titulo="Criar outra lista" aoTocar={aoNovaLista} /> : null}

      {/* a sugestão de repetir: um produto comprado num ritmo regular, que ainda não volta sozinho */}
      {sugestao ? (
        <CartaoVidro>
          <View style={s.sugestaoTopo}>
            <Lightbulb color={cores['texto-suave']} size={tam(18)} strokeWidth={2} />
            <Text style={[s.rotulo, { color: cores['texto-suave'] }]}>Sugestão</Text>
          </View>
          <Text style={[s.texto, { color: cores.texto }]}>{`${voces ? 'Vocês compram' : 'Você compra'} ${sugestao.titulo} a cada ${sugestao.dias} dias. Quer que ele volte para a lista sozinho?`}</Text>
          <View style={s.botoes}>
            {/* em pílulas: o botão preto da tela é o Começar compra (um por tela, DEC-M-187) */}
            <BotaoPilula
              titulo={`Repetir a cada ${sugestao.dias} dias`}
              aoTocar={() => {
                repetirNaLista(sugestao.titulo, sugestao.dias);
                aviso(`${sugestao.titulo} volta para a lista a cada ${sugestao.dias} dias`);
              }}
            />
            <BotaoPilula titulo="Agora não" aoTocar={() => aviso('Não vou sugerir de novo', { desfazer: naoSugerirRepetir(sugestao.titulo) })} />
          </View>
        </CartaoVidro>
      ) : null}

      {/* no Grátis, depois da primeira compra registrada, o cartão do resultado do mercado (estratégia do Plus, Gus 05/12/2026) */}
      {mercadoPlus.compras ? (
        <CartaoDoResultado aba="compras" mes={mesChave()} moradores={dados.membros.length}>
          <PreviaNumero rotulo={`O mercado custou em ${nomeMes(mesChave())}`} valor={brl(mercadoPlus.total)} nota={`${mercadoPlus.compras} ${mercadoPlus.compras === 1 ? 'compra registrada' : 'compras registradas'}`} />
          {precoPlus ? (
            <PreviaBarras
              rotulo={`${precoPlus.produto} em cada mercado (economia de ${brl(precoPlus.economia)}${precoPlus.suf})`}
              linhas={precoPlus.lojas.map((l, i) => ({ nome: l.loja, valor: `${brl(l.preco)}${precoPlus.suf}`, parte: l.preco / precoPlus.lojas[precoPlus.lojas.length - 1].preco, cor: i ? 'cat-servicos' : 'cat-casa', destaque: i ? undefined : 'mais barato' }))}
            />
          ) : null}
          {variacoes.length ? <PreviaVariacoes rotulo="Desde a última vez que vocês compraram" linhas={variacoes.slice(0, 3)} /> : null}
        </CartaoDoResultado>
      ) : null}

      {/* 4. Mais do mercado: as páginas que antes eram a fileira de atalhos (DEC-M-022: cada página abre pelo bloco dela) */}
      <SecaoSeda titulo="Mais de Compras">
        <CartaoVidro>
          {/* 6 → 4 linhas (DEC-M-120): a nota fiscal mora no Registrar compra; "De quanto em quanto tempo" e os preços que mudaram,
              em Preços e histórico */}
          {/* o cardápio da semana (Gus 13/12/2026, DEC-M-130): mora em Compras porque o que ele produz é a lista do mercado */}
          <LinhaSeda icone={ClipboardCheck} titulo="Registrar compra" detalhe="pelo total ou pela nota fiscal" aoTocar={() => setRegistrando(true)} />
          <DivisorSeda />
          <LinhaSeda
            icone={ChartLine}
            titulo="Preços e histórico"
            detalhe={!gratis && variacoes.length ? (variacoes.length === 1 ? '1 preço mudou' : `${variacoes.length} preços mudaram`) : undefined}
            aoTocar={() => router.navigate({ pathname: '/historico', params: !gratis && variacoes.length ? { aba: 'precos' } : {} })}
          />
          <DivisorSeda />
          <LinhaSeda
            icone={Settings2}
            titulo="Mercado da casa"
            valor={[ida ? quandoMercado(ida, dados.mercado.hora, hojeStr()) : '', acabando ? `${acabando} acabando` : ''].filter(Boolean).join(' · ') || undefined}
            tomValor="texto-suave"
            aoTocar={() => router.push('/compras/mercado-da-casa')}
          />
        </CartaoVidro>
      </SecaoSeda>

      <JanelaItem item={aberto} aoFechar={() => setAberto(null)} />
      <JanelaPreco rapido item={pondo} aoFechar={() => setPondo(null)} />
      <JanelaMercado inicio={mercado} aoFechar={() => setMercado(null)} />
      <JanelaEmCasa aberta={estoque} aoFechar={() => setEstoque(false)} aoNota={() => (setEstoque(false), setNota(true))} />
      <JanelaNota aberta={nota} aoFechar={() => setNota(false)} />
      <JanelaRegistrar aberta={registrando} aoFechar={() => setRegistrando(false)} aoNota={() => setNota(true)} />
      <JanelaSeda aberta={envio} titulo="Enviar a lista" aoFechar={() => setEnvio(false)}>
        <CartaoVidro solido>
          <LinhaSeda icone={MessageCircle} titulo="Só a lista" detalhe="Vai como mensagem. Quem recebe não entra na casa." aoTocar={() => mandar(false)} />
          <DivisorSeda />
          <LinhaSeda
            icone={House}
            titulo="Chamar para morar na casa"
            detalhe={`Vai com o convite: quem entrar ${dados.casa.nome ? `na ${dados.casa.nome} ` : ''}vê o que é da casa, como contas, tarefas e compras.`}
            aoTocar={() => mandar(true)}
          />
        </CartaoVidro>
      </JanelaSeda>
      <JanelaSeda aberta={escolherLoja} titulo="Mercados" aoFechar={() => setEscolherLoja(false)}>
        <CartaoVidro solido>
          {prevs.map((x, i) => (
            <View key={x.k}>
              {i ? <DivisorSeda /> : null}
              <LinhaSeda
                icone={x.k === lojaSel?.k ? Check : Store}
                titulo={x.nome}
                detalhe={x.p.comparados ? `${x.p.baratos} de ${x.p.comparados} mais baratos aqui` : undefined}
                valor={`~${brl(Math.round(x.p.total)).replace(/,00$/, '')}`}
                aoTocar={() => (setLojaEscolhida(x.k), setEscolherLoja(false))}
                rotulo={`${x.nome}, ~${brl(Math.round(x.p.total))}${x.k === lojaSel?.k ? ', escolhido' : ''}`}
              />
            </View>
          ))}
        </CartaoVidro>
        <Text style={[s.pequeno, { color: cores['texto-suave'] }]}>Conta o último preço de cada item nesse mercado. Se o item nunca foi comprado lá, usa o último preço de qualquer mercado.</Text>
      </JanelaSeda>
    </View>
  );
}

const s = StyleSheet.create({
  blocos: { gap: ESPACO_SEDA[4] },
  linhaTopo: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: ESPACO_SEDA[3] },
  rotulo: { ...ROTULO_DO_CARTAO, flexShrink: 1 },
  previsto: { fontSize: tam(18), fontFamily: FONTE.regular, fontVariant: ['tabular-nums'] },
  pilulaLinha: { flexDirection: 'row', marginTop: ESPACO_SEDA[2] },
  comecar: { flexDirection: 'row', marginTop: ESPACO_SEDA[4] },
  notaFichas: { fontSize: tam(13), fontFamily: FONTE.regular, marginTop: ESPACO_SEDA[2] },
  vazia: { fontSize: tam(15), lineHeight: tam(21), fontFamily: FONTE.regular },
  link: { fontSize: tam(14), fontFamily: FONTE.regular },
  valorLinha: { flexDirection: 'row', alignItems: 'center', gap: ESPACO_SEDA[2], flexWrap: 'wrap', marginTop: ESPACO_SEDA[2] },
  numero: NUMERO_DO_CARTAO,
  numeroMenor: { fontSize: tam(28), lineHeight: tam(36), letterSpacing: -tam(0.6), fontFamily: FONTE.leve },
  loja: { flexDirection: 'row', alignItems: 'center', gap: tam(4), minHeight: ESPACO_SEDA.toque, alignSelf: 'flex-start' },
  pequeno: { fontSize: tam(14), lineHeight: tam(20), fontFamily: FONTE.regular },
  abaixo: { marginTop: ESPACO_SEDA[2] },
  barra: { marginTop: ESPACO_SEDA[3] },
  botoes: { flexDirection: 'row', gap: ESPACO_SEDA[2], marginTop: ESPACO_SEDA[4] },
  numeros: { flexDirection: 'row', gap: ESPACO_SEDA[3], marginTop: ESPACO_SEDA[4], paddingTop: ESPACO_SEDA[4], borderTopWidth: StyleSheet.hairlineWidth },
  numeroCol: { flex: 1, minWidth: 0 },
  numeroRotulo: { fontSize: tam(11), letterSpacing: tam(1.2), fontFamily: FONTE.regular },
  numeroValor: { fontSize: tam(18), lineHeight: tam(24), fontFamily: FONTE.regular, fontVariant: ['tabular-nums'], marginTop: tam(4) },
  numeroNota: { fontSize: tam(13), lineHeight: tam(18), fontFamily: FONTE.regular },
  codigo: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  lista: { marginTop: ESPACO_SEDA[3] },
  grupo: { fontSize: tam(12), letterSpacing: tam(1.6), fontFamily: FONTE.regular, marginTop: ESPACO_SEDA[4], marginBottom: tam(2) },
  fichas: { flexGrow: 0, marginHorizontal: -ESPACO_SEDA[6], marginTop: ESPACO_SEDA[3] },
  fichasDentro: { gap: ESPACO_SEDA[2], paddingHorizontal: ESPACO_SEDA[6] },
  ficha: { flexDirection: 'row', alignItems: 'center', gap: tam(6), minHeight: ESPACO_SEDA.toque, borderWidth: 1, borderRadius: RAIO_SEDA.pilula, paddingLeft: tam(12), paddingRight: tam(16) },
  fichaTexto: { fontSize: tam(15), fontFamily: FONTE.regular },
  sugestaoTopo: { flexDirection: 'row', alignItems: 'center', gap: ESPACO_SEDA[2] },
  texto: { fontSize: tam(16), lineHeight: tam(22), fontFamily: FONTE.regular, marginTop: ESPACO_SEDA[2] },
});
