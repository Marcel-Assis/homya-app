/* Hoje: o que eu faço hoje? O bom-dia grande e fino, com o nome em negrito; logo abaixo, a capa Agora (o cartão preto
   com o sol) com a próxima coisa e o botão que resolve; depois, o resto do dia numa lista só (o que venceu, o que tem hora,
   o resto), até 8 linhas e "Ver mais", com o gasto do carro que venceu e os hábitos de hoje (o toque do dia na linha, como
   "+ copo"); o pedido que vence hoje, inteiro, acima da lista; a linha do mercado e a "Para você responder (N)",
   que abre o sino; o que você já fez hoje, recolhido; as anotações (até 3 e a Nova); depois das 20h, o Amanhã; o Próximo passo; e, no fim, a linha da casa
   e o Editar (os blocos que a pessoa liga). Só o que é seu. */
import { useEffect, useMemo, useRef, useState, type ComponentRef } from 'react';
import { Pressable, ScrollView, View } from 'react-native';
import { useRouter } from 'expo-router';
import { Bell, CalendarDays, Check, Film, ListChecks, ShoppingCart, Wallet } from 'lucide-react-native';

import { useAbrirAnotar } from '@/components/Anotar';
import { LinhaPedido } from '@/components/casa/Pedido';
import { JanelaCarroFeito, JanelaPagar } from '@/components/dinheiro/Janelas';
import { AnotacoesDoHoje, BlocoAmanha, EditarHoje, LinhaDaCasa, NaCasa, PassarParaAlguem, PrimeirosPassos, ProximoPasso, ProximosDias, ResumosDeUmaVez, SuaSemana, useBlocosDoHoje, usePrimeirosPassos } from '@/components/hoje/Blocos';
import { LinhaHabito } from '@/components/eu/LinhaHabito';
import { useSino } from '@/components/Sino';
import { JanelaCompromisso, type AlvoCompromisso } from '@/components/tarefas/JanelaCompromisso';
import { JanelaTarefa, type AlvoTarefa } from '@/components/tarefas/JanelaTarefa';
import { LinhaAtrasadas } from '@/components/tarefas/LinhaAtrasadas';
import { useAcoesDaTarefa } from '@/components/tarefas/acoes';
import { useTarefas } from '@/dados/tarefas';
import { LinhaBloco, concluirBloco } from '@/components/tarefas/LinhaBloco';
import { Abre, Anel, CaixaDoIcone, Capa, EtiquetaNovoLugar, Grupo, Icone, Linha, LinhaItem, SetaQueGira, Texto, useAviso, useNovoLugar } from '@/components/ui';
import { OQueMudou } from '@/components/hoje/OQueMudou';
import { useDicas } from '@/dados/dicas';
import { Tela } from '@/components/ui/Tela';
import { pedidosDoHoje } from '@/dados/regras/pedidos';
import { MOEDAS } from '@/dados/regras/dinheiro';
import { useDados } from '@/dados/dados';
import { useCtxHabitos, useHabitos } from '@/dados/habitos';
import { feitas } from '@/dados/regras/habitos/dieta';
import { cortar, ehMinha, montarHoje, resumoDoDia, textoDoResumo, type Conta, type ItemHoje } from '@/dados/regras/hoje';
import { atrasadasDe, filtrar, fmtMin, previsaoDoDia } from '@/dados/regras/tarefas';
import { segundosNaTarefa, useCronometro } from '@/dados/cronometro';
import { carroNoHoje, contasPagasHoje, etapasFeitasHoje, etapasNoHoje, filmesNoHoje, habitosFeitosHoje, habitosNoHoje, linhaDoMercado, refeicoesNoHoje } from '@/dados/regras/hoje-mais';
import type { ItemCarro } from '@/dados/regras/carro';
import { useSessao } from '@/dados/sessao';
import { useFocoEu, useTela } from '@/dados/telas';
import { permDe } from '@/dados/regras/acesso';
import { sobraDaVerba, totalCarrinho, ultimosPrecos } from '@/dados/regras/compras';
import { brl, diaPorExtenso, hojeStr, saudacao } from '@/lib/datas';

const minAgora = () => new Date().getHours() * 60 + new Date().getMinutes();
/* virada do dia com o app aberto (hojeDiaWatch do PWA): um relógio até a meia-noite redesenha o Hoje no dia novo; de hora em hora no
   máximo, porque o relógio do celular pode mudar (voltar ao app já relê tudo, em dados.tsx) */
function useDia() {
  const [x, setX] = useState({ dia: hojeStr(), n: 0 });
  useEffect(() => {
    const n = new Date(),
      meia = new Date(n.getFullYear(), n.getMonth(), n.getDate() + 1, 0, 0, 2);
    const t = setTimeout(() => setX(v => ({ dia: hojeStr(), n: v.n + 1 })), Math.min(meia.getTime() - n.getTime(), 36e5));
    return () => clearTimeout(t);
  }, [x.n]);
  return x.dia;
}
/* o valor da conta na linha e no Agora: em real, ou em dólar e euro quando a conta é nessa moeda */
const valorDaConta = (i: Extract<ItemHoje, { tipo: 'conta' }>) => (i.est ? '~' : '') + (i.moeda && MOEDAS[i.moeda] ? brl(i.valor!).replace('R$', MOEDAS[i.moeda]) : brl(i.valor!));

export default function Hoje() {
  const { casa } = useSessao();
  const { dados, eu, carregando, concluir, desconcluir, pagar, feita } = useDados();
  const aviso = useAviso();
  const acoes = useAcoesDaTarefa();
  const { moverAtrasadas } = useTarefas();
  const anotar = useAbrirAnotar();
  const router = useRouter();
  /* a página da conta (Dinheiro), no mês da linha; o voltar diz Hoje */
  const abrirConta = (c: Conta, mes?: string) => router.push({ pathname: '/conta/[id]', params: { id: c.id, de: 'hoje', ...(mes ? { mes } : {}) } });
  const sino = useSino();
  /* o pedido que vence hoje vai inteiro no alto; os outros viram a linha "Para você responder", que abre o sino */
  const P = pedidosDoHoje(sino.pedidos);
  const [verMais, setVerMais] = useState(false);
  const rolagem = useRef<ComponentRef<typeof ScrollView>>(null);
  const [verFeitas, setVerFeitas] = useState(false);
  /* a conta que varia, dividida ou em outra moeda abre a mesma janela de pagar de Dinheiro */
  const [pagarConta, setPagarConta] = useState<{ c: Conta; k: string } | null>(null);
  const bloco = useBlocosDoHoje();
  const passos = usePrimeirosPassos();
  const focoEu = useFocoEu();
  const [alvo, setAlvo] = useState<AlvoTarefa>(null);
  const [comp, setComp] = useState<AlvoCompromisso>(null);
  const nome = casa?.display_name ?? 'você';
  const dia = diaPorExtenso();
  const ctxH = useCtxHabitos();
  const { definirDia, registrar } = useHabitos();
  const [carroItem, setCarroItem] = useState<ItemCarro | null>(null);
  /* Editar Hoje › Dentro de "Para hoje": sem os hábitos de hoje ou sem as contas que vencem */
  const diaDeHoje = useDia();
  const comHabitos = bloco('habitos'),
    comContas = bloco('contas');
  const h = useMemo(() => {
    if (!eu) return null;
    const hoje = hojeStr();
    const tarefas = dados.tarefas.filter(t => t.status === 'open' && t.due_date <= hoje && ehMinha(t, eu, dados.membros));
    return montarHoje(comContas ? dados : { ...dados, contas: [] }, eu, hoje, minAgora(), {
      carro: carroNoHoje(dados.carros, dados.abastecimentos, dados.itensCarro, dados.membros, eu, hoje),
      habitos: ctxH && comHabitos ? habitosNoHoje(ctxH, tarefas) : [],
      filmes: filmesNoHoje(dados.filmes, dados.pessoasFilmes, eu, hoje),
      refeicoes: ctxH && comHabitos ? refeicoesNoHoje(ctxH) : [],
      etapas: etapasNoHoje(dados.habitos, eu, hoje, dados.entradas, dados.conclusoes),
    });
  }, [dados, eu, ctxH, comHabitos, comContas, diaDeHoje]); // eslint-disable-line react-hooks/exhaustive-deps

  /* o círculo: conclui a tarefa ou paga a conta, com Desfazer no aviso */
  const resolver = (i: ItemHoje) => {
    if (i.tipo === 'tarefa') {
      const desfazer = concluir(i.t);
      const faltam = (h?.itens.filter(x => x.tipo !== 'compromisso' && x.tipo !== 'filme' && !(x.tipo === 'bloco' && !x.dentro.length)).length ?? 1) - 1;
      aviso(faltam ? feita(i.t) : 'Dia fechado! Tudo feito por hoje', { desfazer });
    } else if (i.tipo === 'bloco' && i.dentro.length) {
      concluirBloco(i, concluir, aviso);
    } else if (i.tipo === 'conta') {
      if (!i.simples || i.valor == null) return setPagarConta({ c: i.c, k: i.mes });
      aviso(`${i.titulo}: paga, ${brl(i.valor)}`, { desfazer: pagar(i) });
    } else if (i.tipo === 'etapa') {
      aviso(`Etapa feita: ${i.titulo}`, { desfazer: registrar(i.g, 1, { note: i.x.id }).desfazer });
    } else if (i.tipo === 'refeicao' && ctxH) {
      const L = [...feitas(i.g, ctxH), i.m];
      aviso(`Refeição marcada: ${i.titulo}`, { desfazer: definirDia(i.g, L.length, ctxH.hoje, null, { m: L }) });
    }
  };
  const linha = (i: ItemHoje) =>
    i.tipo === 'bloco' ? (
      <LinhaBloco key={i.id} i={i} aoAbrir={t => setAlvo({ t })} />
    ) : i.tipo === 'habito' && ctxH ? (
      <LinhaHabito key={i.id} g={i.g} c={ctxH} rapido aoAbrir={() => router.navigate({ pathname: '/habito/[id]', params: { id: i.g.id, de: 'hoje' } })} />
    ) : i.tipo === 'carro' ? (
      <LinhaItem
        key={i.id}
        titulo={i.titulo}
        detalhe={i.detalhe}
        estado={i.estado}
        direita={i.valor != null ? brl(i.valor) : undefined}
        rotuloConcluir={`Marcar ${i.titulo} como feita`}
        abreAntes
        aoConcluir={() => setCarroItem(i.it)}
        aoTocar={() => router.navigate('/carro')}
        rotuloTocar={`Abrir o carro: ${i.titulo}`}
      />
    ) : i.tipo === 'refeicao' && ctxH ? (
      <LinhaItem
        key={i.id}
        titulo={i.titulo}
        detalhe={i.detalhe}
        rotuloConcluir={`Marcar ${i.titulo}`}
        aoConcluir={() => resolver(i)}
        aoTocar={() => router.navigate({ pathname: '/habito/[id]', params: { id: i.g.id, de: 'hoje' } })}
        rotuloTocar={`Abrir a dieta: ${i.titulo}`}
      />
    ) : i.tipo === 'etapa' ? (
      <LinhaItem
        key={i.id}
        titulo={i.titulo}
        detalhe={i.detalhe}
        estado={i.estado}
        rotuloConcluir={`Marcar a etapa ${i.titulo} como feita`}
        aoConcluir={() => resolver(i)}
        aoTocar={() => router.navigate({ pathname: '/projeto/[id]', params: { id: i.g.id } })}
        rotuloTocar={`Abrir o projeto ${i.g.title}`}
      />
    ) : i.tipo === 'filme' ? (
      <LinhaItem key={i.id} titulo={i.titulo} detalhe={i.detalhe} estado={i.estado} icone={Film} aoTocar={() => router.navigate({ pathname: '/casa/filme/[id]', params: { id: i.ref } })} rotuloTocar={`Filme ${i.titulo}`} />
    ) : i.tipo === 'atrasadas' ? (
      /* a carteira e o › no lugar do círculo: a linha abre Dinheiro, não paga as contas de uma vez */
      <LinhaItem
        key={i.id}
        titulo={i.titulo}
        icone={Wallet}
        seta
        detalhe={i.detalhe}
        estado={i.estado}
        direita={(i.est ? '~' : '') + brl(i.valor)}
        aoTocar={() => router.navigate('/dinheiro')}
        rotuloTocar={`${i.titulo}, ${brl(i.valor)}: abrir em Dinheiro`}
      />
    ) : i.tipo === 'compromisso' ? (
      <LinhaItem key={i.id} titulo={i.titulo} detalhe={i.detalhe} icone={CalendarDays} aoTocar={() => setComp({ e: i.e })} />
    ) : (
      <LinhaItem
        key={i.id}
        titulo={i.titulo}
        detalhe={i.detalhe}
        estado={i.estado}
        direita={i.tipo === 'conta' && i.valor != null ? valorDaConta(i) : undefined}
        rotuloConcluir={i.tipo === 'conta' ? `Pagar ${i.titulo}` : `Concluir ${i.titulo}`}
        aoConcluir={() => resolver(i)}
        abreAntes={i.tipo === 'conta' && (!i.simples || i.valor == null)}
        aoTocar={i.tipo === 'tarefa' ? () => setAlvo({ t: i.t }) : i.tipo === 'conta' ? () => abrirConta(i.c, i.mes) : undefined}
        rotuloTocar={i.tipo === 'conta' ? `Abrir ${i.titulo}` : undefined}
        acoes={i.tipo === 'tarefa' ? acoes(i.t) : undefined}
      />
    );

  const resto = h?.itens ?? [];
  /* a previsão do que falta hoje, pela média de cada tarefa, menos o cronômetro que já rodou; só quando todas têm média */
  useCronometro(); // redesenha quando o cronômetro liga, pausa ou para
  const prev = previsaoDoDia(
    resto.flatMap(i => (i.tipo === 'tarefa' ? [i.t] : i.tipo === 'bloco' ? i.dentro : [])),
    dados.conclusoes,
    id => segundosNaTarefa(id) ?? 0,
  );
  const minHoje = (h?.feitas ?? []).reduce((s, c) => s + (c.minutes ?? 0), 0);
  const atrasadas = eu ? atrasadasDe(dados.tarefas.filter(t => ehMinha(t, eu, dados.membros)), hojeStr(), eu, dados.membros) : [];
  /* o que saiu da lista hoje sem virar conclusão: as contas que você pagou hoje e os hábitos que você marcou */
  const R = h
    ? resumoDoDia(
        h,
        contasPagasHoje(dados.contas, dados.pagamentos, eu, hojeStr()) + (eu ? etapasFeitasHoje(dados.habitos, eu, hojeStr(), dados.entradas, dados.conclusoes) : 0) + (ctxH ? habitosFeitosHoje(ctxH, h.itens, h.feitas) : 0),
        minAgora(),
      )
    : null;
  /* o dia sem nada a fazer: com tarefas nos próximos dias, o botão leva a Tarefas; quem não cria tarefas não ganha o Anotar */
  const TR = R
    ? textoDoResumo(R, {
        outrosDias: !!eu && dados.tarefas.some(t => t.status === 'open' && t.due_date > hojeStr() && ehMinha(t, eu, dados.membros)),
        podeCriar: permDe(dados.membros.find(m => m.user_id === eu), 'own_tasks'),
      })
    : { titulo: '', linha: '', botao: null };
  const { vis, resto: nMais } = cortar(resto);
  /* a verba e o dia do mercado seguem o Editar de Compras (as mesmas chaves do PWA) */
  const telaCompras = useTela('compras');
  const precos = useMemo(() => ultimosPrecos(dados.itensIdas, dados.idas), [dados.itensIdas, dados.idas]);
  const verba = telaCompras.ligado('verba', true) ? sobraDaVerba(dados.mercado, totalCarrinho(dados.compras), dados.idas, hojeStr()) : null;
  const novoTarefas = useNovoLugar('dicatarefas');
  const { marcar: marcarDica } = useDicas();
  const mercado = linhaDoMercado(dados.mercado, dados.compras, precos, verba?.sobra ?? null, hojeStr());

  return (
    <Tela
      rolagem={rolagem}
      titulo="Hoje"
      contexto={dia[0].toUpperCase() + dia.slice(1)}
      cabecalho={
        <Texto estilo="chamada" accessibilityRole="header">
          {saudacao()},{'\n'}
          <Texto estilo="chamada" className="font-semi">
            {nome}.
          </Texto>
        </Texto>
      }>
      {/* 1. O resumo do dia (Gus, 25/10): quanto do seu dia já foi feito, num anel, e o que ainda espera você */}
      <Capa className="mb-6">
        <Texto estilo="rotulo" className="text-capa-texto opacity-75">
          Seu dia
        </Texto>
        <View className="mt-3 flex-row items-center gap-4">
          {R && R.total ? <Anel pct={R.feitas / R.total} sobreCapa rotulo={`${R.feitas} de ${R.total} feitas hoje`} tamanho={64} /> : null}
          <View className="flex-1">
            <Texto estilo="titulo" className="font-regular text-capa-texto" numberOfLines={2}>
              {carregando && !R?.total ? 'Abrindo o seu dia…' : TR.titulo}
            </Texto>
            {TR.linha ? (
              <Texto estilo="detalhe" className="mt-1 text-capa-texto opacity-80" numberOfLines={2}>
                {TR.linha}
              </Texto>
            ) : null}
          </View>
        </View>
        {TR.botao && !carregando ? (
          <View className="mt-4 flex-row">
            <Pressable
              accessibilityRole="button"
              onPress={() => (TR.botao === 'tarefas' ? router.navigate('/tarefas') : anotar())}
              className="min-h-toque flex-row items-center gap-2 rounded-full bg-capa-texto px-5 active:opacity-80">
              <Texto estilo="botao" className="text-capa">
                {TR.botao === 'tarefas' ? 'Abrir Tarefas' : 'Anotar'}
              </Texto>
            </Pressable>
          </View>
        ) : null}
      </Capa>

      {/* quem já usava o site: o que mudou de lugar, até o "Entendi" */}
      <OQueMudou />

      {/* casa nova: os primeiros passos, que ensinam o Anotar */}
      {passos ? <PrimeirosPassos p={passos} /> : null}

      {/* 2. O pedido que vence hoje (votação que fecha, surpresa, sequência), com a resposta na linha */}
      {P.alto ? (
        <Grupo rotulo={P.alto.k === 'parado' ? 'Para você' : 'Vence hoje'}>
          <LinhaPedido p={P.alto} />
        </Grupo>
      ) : null}

      {/* 3. O resto do dia */}
      {resto.length ? (
        <View>
          <Grupo rotulo={`Para hoje · ${resto.length}`} nota={prev && prev.known === prev.n ? `Previsão: ~${fmtMin(prev.min)} para o que falta hoje` : undefined}>
            {/* as atrasadas de uma vez, no alto da lista (no PWA, no título "Para hoje") */}
            {atrasadas.length > 1 ? <LinhaAtrasadas ts={atrasadas} mover={moverAtrasadas} /> : null}
            {(verMais ? resto : vis).map(i => (vis.includes(i) ? linha(i) : <Abre key={i.id}>{linha(i)}</Abre>))}
            {nMais ? (
              <Pressable
                accessibilityRole="button"
                accessibilityState={{ expanded: verMais }}
                onPress={() => setVerMais(v => !v)}
                className="min-h-toque flex-row items-center px-4 py-3">
                <Texto className="flex-1 font-media">{verMais ? 'Ver menos' : `Ver mais ${nMais}`}</Texto>
                <SetaQueGira aberta={verMais} />
              </Pressable>
            ) : null}
          </Grupo>
        </View>
      ) : null}

      <PassarParaAlguem />

      {/* 4. O mercado, todas as tarefas e o que espera a sua resposta, a um toque */}
      <Grupo>
        {mercado && bloco('mercado') ? (
          <LinhaItem
            titulo={mercado.titulo}
            detalhe={mercado.detalhe}
            estado={mercado.estado}
            icone={ShoppingCart}
            seta
            aoTocar={() => router.navigate('/compras')}
            rotuloTocar={`${mercado.titulo}: ${mercado.detalhe.join(', ')}. Abrir Compras`}
          />
        ) : bloco('mercado') ? (
          /* a lista vazia continua à vista: é o caminho mais curto para Compras, que mora na Casa (avaliação de iniciantes, 30/10) */
          <Linha icone={ShoppingCart} titulo="Lista de compras" valor="vazia" aoTocar={() => router.navigate('/compras')} />
        ) : null}
        <Linha
          icone={ListChecks}
          titulo="Suas tarefas"
          valor={String(filtrar(dados.tarefas, 'seu', eu ?? '', dados.membros).length)}
          direita={novoTarefas ? <EtiquetaNovoLugar /> : null}
          aoTocar={() => (novoTarefas && marcarDica('dicatarefas'), router.navigate('/tarefas'))}
        />
        {P.resto.length ? <Linha icone={Bell} titulo="Para você responder" valor={String(P.n)} aoTocar={sino.abrir} /> : null}
        {/* o que já foi feito, recolhido na última linha dos atalhos */}
        {h?.feitas.length ? (
          <Pressable
            accessibilityRole="button"
            accessibilityState={{ expanded: verFeitas }}
            onPress={() => setVerFeitas(v => !v)}
            className="min-h-toque flex-row items-center gap-3 px-4 py-3">
            <CaixaDoIcone>
              <Icone icone={Check} tamanho={20} cor="success" />
            </CaixaDoIcone>
            <Texto className="flex-1">
              {h.feitas.length} {h.feitas.length === 1 ? 'feita' : 'feitas'} hoje{minHoje ? ` · ${fmtMin(minHoje)}` : ''}
            </Texto>
            <SetaQueGira aberta={verFeitas} />
          </Pressable>
        ) : null}
        {verFeitas && h
          ? h.feitas.map(c => (
              <Abre key={c.id}>
                <LinhaItem titulo={c.title} feito rotuloConcluir={`Desmarcar ${c.title}`} aoDesmarcar={() => (desconcluir(c), aviso(`${c.title}: volta para a lista`))} />
              </Abre>
            ))
          : null}
      </Grupo>

      {/* 5. As anotações, a um toque (Gus, 26/10) */}
      {bloco('notas') ? <AnotacoesDoHoje /> : null}

      {/* 6. Planejar amanhã à noite, o Próximo passo e, no fim, a porta da Casa */}
      {bloco('proximos') ? <ProximosDias /> : null}
      {bloco('amanha') ? <BlocoAmanha /> : null}
      {bloco('passo') && !passos ? <ProximoPasso /> : null}
      {/* a porta da casa: morando sozinho(a), a Sua semana; com "O que é meu", a Sua semana e a casa a par; senão, a linha da casa */}
      {bloco('casa') && !passos && (dados.casa.sozinho || focoEu) ? <SuaSemana /> : null}
      {bloco('casa') && !passos && !dados.casa.sozinho && focoEu ? <NaCasa /> : null}
      {bloco('casa') && !passos && !dados.casa.sozinho && !focoEu ? <LinhaDaCasa /> : null}
      <ResumosDeUmaVez casaToda={!dados.casa.sozinho && !focoEu} />
      <EditarHoje />

      <JanelaPagar alvo={pagarConta} aoFechar={() => setPagarConta(null)} aoAbrirConta={c => (setPagarConta(null), abrirConta(c, pagarConta?.k))} />
      <JanelaCarroFeito item={carroItem} aoFechar={() => setCarroItem(null)} />
      <JanelaTarefa alvo={alvo} aoFechar={() => setAlvo(null)} />
      <JanelaCompromisso alvo={comp} aoFechar={() => setComp(null)} />
    </Tela>
  );
}
