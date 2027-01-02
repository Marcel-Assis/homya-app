/* Compras na Homya Seda. No alto, as listas em abas sublinhadas (Mercado, cada outra lista e + para uma nova). No Mercado, uma coisa
   de cada vez (Marcel, 02/01/2027, DEC-M-269): o Anotar item com o que costuma acabar, a lista pronta para marcar e "Mais de Compras"
   com o cardápio, o Registrar compra, os preços e o dia do mercado. O modo mercado (/mercado) cuida do preço e do carrinho. */
import { ComecarDaArea, useComecarDaArea } from '@/components/comecar/Comecar';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { Pressable, ScrollView, Share, StyleSheet, Text, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { usePratoDeHoje } from '@/components/compras/Cardapio';
import { CalendarDays, ChartLine, ChefHat, ClipboardCheck, House, MessageCircle, Plus, ShoppingBasket } from 'lucide-react-native';

import { useAbrirCriar } from '@/components/CriarJanela';
import { CampoAnotar } from '@/components/compras/CampoAnotar';
import { JanelaItem } from '@/components/compras/Item';
import { JanelaMercado, type PagMercado } from '@/components/compras/Mercado';
import { JanelaNota } from '@/components/compras/NotaFiscal';
import { JanelaNovaLista } from '@/components/compras/Outras';
import { JanelaRegistrar } from '@/components/compras/Registrar';
import { useJanelaPlanos, useTravas } from '@/components/eu/Plus';
import { CartaoDoResultado, PreviaBarras, PreviaNumero, PreviaVariacoes } from '@/components/eu/CartaoDoResultado';
import { pedirFalaNoChat, pedirFocoNoChat } from '@/dados/focoDoChat';
import { mercadoDoMes, precoPorMercado } from '@/dados/regras/resultadoPlus';
import { usePerfil } from '@/dados/perfil';
import { AbasSeda, AlvoPasseio, CartaoVidro, DivisorSeda, LinhaAgenda, LinhaRecolhida, LinhaSeda, Pilula, SecaoSeda, useAviso } from '@/components/ui';
import { CartaoSugestaoIA } from '@/components/seda/CartaoSugestaoIA';
import { JanelaSeda } from '@/components/ui/JanelaSeda';
import { CampoDaTela, TelaSeda } from '@/components/ui/TelaSeda';
import { useCompras } from '@/dados/compras';
import { useDados } from '@/dados/dados';
import { useIALiberada } from '@/dados/homya2';
import { useTela } from '@/dados/telas';
import {
  chaveDoMercado, costumaAcabar, podeAcabar, somarQuantidade, sugestoesAoDigitar, fraseVerba, listasOutras, posicaoDaSecao, previsao, proximaIda, quandoMercado, nomeRepeteMercado, secaoDe, sequenciaDasSecoes, sobraDaVerba, textoDaLista, totalCarrinho, ultimosPrecos, produtos, variacoesDePreco, type ItemLista,
} from '@/dados/regras/compras';
import { cartaoDoMercado, fraseDoLimite, sugestoesDasCompras } from '@/dados/regras/comprasSeda';
import { secaoDaAba } from '@/dados/regras/busca';
import { brl, hojeStr, mesChave, nomeMes } from '@/lib/datas';
import { chaveProduto, lerQtd } from '@/dados/regras/anotar';
import { useSeda } from '@/tema/TemaProvider';
import { ESPACO_SEDA, RAIO_SEDA } from '@/tema/seda';
import { FONTE } from '@/tema/tokens';
import { tam } from '@/tema/escala';

/* quantos itens da lista aparecem na aba antes do "Mais N itens", que nunca esconde um item só (DEC-M-260) */
const NA_ABA = 12;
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

  const comeco = useComecarDaArea('compras');
  return (
    <TelaSeda
      /* o título é a aba (Gus 06/12/2026: "Mercado" repetia a aba de baixo); o nome da casa fica em cima, sem repetir "Compras" */
      contexto={dados.casa.nome ?? ''}
      titulo="Compras"
      semTitulo
      /* o campo da Mya fica abaixo da lista do mercado; com a lista aberta, quem escreve é o "Anotar item" (DEC-M-222) */
      ia={{ sugestoes, aba: 'compras', dica: 'Peça ou anote algo…', aoTocar: () => (comIA ? (pedirFocoNoChat(), router.push('/pedir')) : abrirCriar(secaoDaAba('compras'), 'compra')), aoFalar: comIA ? () => (pedirFalaNoChat(), router.push('/pedir')) : undefined }}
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
      <ComecarDaArea controle={comeco} />
      <ListaMercado comIA={comIA} />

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

function ListaMercado({ comIA }: { comIA: boolean }) {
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
  const { anotarItem, anotarColada, mudarItem, alternar } = useCompras();
  const aviso = useAviso();
  const cardapio = usePratoDeHoje();
  /* lista comprida: a aba mostra os primeiros e a última linha abre o resto ali mesmo */
  const [verLista, setVerLista] = useState(false);
  const router = useRouter();
  const [aberto, setAberto] = useState<ItemLista | null>(null);
  const [mercado, setMercado] = useState<PagMercado | null>(null);
  const [nota, setNota] = useState(false);
  const [registrando, setRegistrando] = useState(false);
  const { abrir } = useLocalSearchParams<{ abrir?: string }>();
  useEffect(() => {
    if (abrir === 'nota') setNota(true);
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
  const prev = previsao(lista, precos);
  const carrinho = totalCarrinho(dados.compras);
  const verba = mostra('verba') ? sobraDaVerba(dados.mercado, carrinho, dados.idas, hojeStr()) : null;
  const ida = mostra('mercado') ? proximaIda(dados.mercado, hojeStr()) : null;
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
    const valor = precos.get(chaveProduto(i.title))?.preco ?? null;
    /* sem quantidade, o preço é o da última compra inteira (a embalagem de 12): diz de quando é */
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
        /* marcar é um toque só, como em toda lista; o preço fica para o modo mercado (DEC-M-269) */
        aoMarcar={() => aviso(`No carrinho: ${i.title}`, { desfazer: alternar(i) })}
        aoTocar={() => setAberto(i)}
        rotuloTocar={`Abrir ${i.title}`}
      />
    );
  };
  const cm = cartaoDoMercado({
    itens: lista.length,
    total: lista.length && prev.conhecidos && mostra('previsao') ? prev.total : null,
    sobra: verba ? verba.sobra : null,
    abrindo: carregando && !dados.compras.length,
  });
  /* passou do limite: a linha diz de onde vem o "passa" da pílula, o que já foi e o total com a lista (DEC-M-180) */
  const naAba = verLista || lista.length === NA_ABA + 1 ? lista : lista.slice(0, NA_ABA);
  const escondidos = lista.length - naAba.length;
  /* um toque põe na lista: o que costuma acabar na casa; sem compras ainda e com a lista vazia, os itens comuns */
  const fichas = acabar.length ? acabar : lista.length || carregando ? [] : ITENS_COMUNS.map(t => ({ chave: t, titulo: t, quantidade: null as string | null, ha: null as number | null }));
  const alerta = cm.pilula && cm.pilula.tom !== 'ok' ? cm.pilula : null;
  const porQue = alerta && verba ? (lista.length && prev.conhecidos ? fraseDoLimite({ usado: verba.usado, total: prev.total, verba: verba.verba }) : fraseVerba(verba)) : null;

  return (
    <View style={s.blocos}>
      {/* quem escreve em Compras é o Anotar item, sempre à vista; o campo da Mya sai daqui (DEC-M-269) e, no Grátis, fica o convite dela */}
      {gratis ? <CampoDaTela /> : null}
      <View>
        <AlvoPasseio nome="compras.campo">
          <CampoAnotar
            seda
            placeholder="Anotar item: leite, arroz…"
            rotulo="Anotar item"
            colar
            aoAnotar={(t, q) => anotar(t, q)}
            sugerir={t => sugestoesAoDigitar(dados.frequentes, dados.compras, t).map(f => ({ id: f.id, titulo: f.title, qtd: f.quantity }))}
          />
        </AlvoPasseio>
        {/* o que costuma acabar, num toque, logo abaixo de onde a pessoa está pensando no que pôr */}
        {fichas.length ? (
          <ScrollView horizontal showsHorizontalScrollIndicator={false} keyboardShouldPersistTaps="handled" accessibilityLabel="Costuma acabar" style={s.fichas} contentContainerStyle={s.fichasDentro}>
            {fichas.map(f => {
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
        ) : null}
      </View>

      {/* a ideia da Mya, numa linha (Gus 10/12/2026, EST-31) */}
      {comIA ? <CartaoSugestaoIA tela="compras" jeito="pergunta" todos /> : null}

      {/* uma lista só, pronta para marcar, na ordem do corredor (DEC-M-260 e DEC-M-269) */}
      <AlvoPasseio nome="compras.lista">
        <SecaoSeda titulo={lista.length ? `Para comprar · ${lista.length}` : 'Para comprar'} acao={lista.length ? { titulo: 'Enviar', rotulo: 'Enviar a lista', aoTocar: enviar } : undefined}>
          <CartaoVidro>
            {alerta ? (
              <View style={s.pilulaLinha}>
                <Pilula tom={alerta.tom}>{alerta.texto}</Pilula>
                {porQue ? <Text style={[s.porQue, { color: cores['texto-suave'] }]}>{porQue}</Text> : null}
              </View>
            ) : null}
            {noCarrinho ? (
              <>
                <LinhaSeda icone={ShoppingBasket} titulo="Voltar à compra" valor={`${noCarrinho} no carrinho`} tomValor="texto-suave" aoTocar={() => router.navigate('/mercado')} />
                {lista.length ? <DivisorSeda /> : null}
              </>
            ) : null}
            {naAba.map((i, k) => (
              <View key={i.id}>
                {k ? <DivisorSeda /> : null}
                {linha(i)}
              </View>
            ))}
            {lista.length || noCarrinho ? null : (
              <Text style={[s.vazia, { color: cores['texto-suave'] }]}>{carregando ? 'Abrindo…' : 'Nada para comprar. Escreva no campo ou toque num item acima.'}</Text>
            )}
            {escondidos || (verLista && lista.length > NA_ABA + 1) ? (
              <>
                <DivisorSeda />
                <LinhaRecolhida titulo={verLista ? 'Mostrar menos' : `Mais ${escondidos} itens`} aberta={verLista} aoTocar={() => setVerLista(v => !v)} />
              </>
            ) : null}
          </CartaoVidro>
        </SecaoSeda>
      </AlvoPasseio>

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
          {/* o cardápio mora em Compras porque o que ele produz é a lista (DEC-M-130); a nota fiscal, no Registrar compra; o limite do
              mercado, em Finanças e na barra do modo mercado (DEC-M-269) */}
          <LinhaSeda
            icone={ChefHat}
            titulo="Cardápio da semana"
            detalhe={cardapio.falta ? `faltam ${cardapio.falta} ${cardapio.falta === 1 ? 'item' : 'itens'} para a semana` : cardapio.prato ? `hoje: ${cardapio.prato.toLowerCase()}` : undefined}
            aoTocar={() => router.push('/compras/cardapio')}
          />
          <DivisorSeda />
          <LinhaSeda icone={ClipboardCheck} titulo="Registrar compra" detalhe="pelo total ou pela nota fiscal" aoTocar={() => setRegistrando(true)} />
          <DivisorSeda />
          <LinhaSeda
            icone={ChartLine}
            titulo="Preços e histórico"
            detalhe={!gratis && variacoes.length ? (variacoes.length === 1 ? '1 preço mudou' : `${variacoes.length} preços mudaram`) : undefined}
            aoTocar={() => router.navigate({ pathname: '/historico', params: !gratis && variacoes.length ? { aba: 'precos' } : {} })}
          />
          <DivisorSeda />
          {/* o Dia do mercado abre direto (Gus 27/12/2026, DEC-M-249): a página Mercado da casa saiu com o Em casa, o Limite (que mora em
              Finanças) e a Ordem das seções */}
          <LinhaSeda
            icone={CalendarDays}
            titulo="Dia do mercado"
            valor={dados.mercado.repete ? nomeRepeteMercado(dados.mercado.repete, dados.mercado.val) : ida ? quandoMercado(ida, dados.mercado.hora, hojeStr()) : 'Escolher'}
            tomValor="texto-suave"
            aoTocar={() => setMercado('dia')}
          />
        </CartaoVidro>
      </SecaoSeda>

      <JanelaItem item={aberto} aoFechar={() => setAberto(null)} aoOrdem={() => (setAberto(null), setTimeout(() => setMercado('ordem'), 350))} />
      <JanelaMercado inicio={mercado} aoFechar={() => setMercado(null)} />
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
    </View>
  );
}

const s = StyleSheet.create({
  blocos: { gap: ESPACO_SEDA[4] },
  pilulaLinha: { alignItems: 'flex-start', gap: ESPACO_SEDA[1], marginVertical: ESPACO_SEDA[2] },
  porQue: { fontSize: tam(14), lineHeight: tam(20), fontFamily: FONTE.regular },
  vazia: { fontSize: tam(15), lineHeight: tam(21), fontFamily: FONTE.regular },
  fichas: { flexGrow: 0, marginHorizontal: -ESPACO_SEDA[6], marginTop: ESPACO_SEDA[3] },
  fichasDentro: { gap: ESPACO_SEDA[2], paddingHorizontal: ESPACO_SEDA[6] },
  ficha: { flexDirection: 'row', alignItems: 'center', gap: tam(6), minHeight: ESPACO_SEDA.toque, borderWidth: 1, borderRadius: RAIO_SEDA.pilula, paddingLeft: tam(12), paddingRight: tam(16) },
  fichaTexto: { fontSize: tam(15), fontFamily: FONTE.regular },
});
