/* Hoje, na Homya Seda (Gus, 04/12/2026, DEC-M-020; prints v13 aprovados: "perfeito, ficou do jeito que eu queria"). Só o dia:
   - o campo da IA no alto (as sugestões do dia trocam a cada 1,5 s); por enquanto o toque abre o Criar com os blocos do Hoje;
   - o cartão "Hoje na casa": quantas de hoje já foram feitas, a conta de hoje com a pílula e a sua vez;
   - o resumo do dia numa frase (o que venceu, o que vem a seguir, o mercado);
   - a agenda de hoje (a hora à esquerda, a faixa da categoria, o check à direita; o que você fez fica riscado) e a de amanhã.
   O mês e o acerto ficam em Finanças, a semana na agenda da Casa (Gus, 04/12: "cada aba mostra o que é dela").
   As regras sem tela moram em src/dados/regras/hojeSeda.ts. O check conclui a tarefa ou paga a conta, sempre com Desfazer no aviso;
   a conta que varia, dividida ou em outra moeda abre a janela de pagar de Finanças. Só o que é seu.
   Redesenho aprovado pelo Gus em 10/12/2026 (etapa 1, print 1-hoje): a ordem comum das abas (cartão principal, a ideia da IA numa
   linha, "Precisa da sua atenção" só quando há algo, com a ação na própria linha, a lista e o que já foi feito recolhido); o + mora
   no campo da IA; o ? e o calendário saíram do alto (a agenda abre pelo "Agenda" da lista); Amanhã numa linha que abre. */
import { useMemo, useRef, useState, type ComponentRef } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { ChevronRight, Sun } from 'lucide-react-native';

import { useAbrirCriar, useCriarDireto } from '@/components/CriarJanela';
import { LinhaPedido } from '@/components/casa/Pedido';
import { JanelaCarroFeito, JanelaPagar } from '@/components/dinheiro/Janelas';
import { ResultadoDaLiga } from '@/components/casa/ResultadoDaLiga';
import { FimDoPresente } from '@/components/eu/FimDoPresente';
import { AvisoDoPresente } from '@/components/eu/AvisoDoPresente';
import { CartaoDoResumo } from '@/components/hoje/Resumo';
import { useCardapioDeHoje } from '@/components/compras/Cardapio';
import { HORA_DA_REFEICAO, juntarComADieta, lugarNaLista, type Prato } from '@/dados/regras/cardapio';
import { FolhaFecharODia, LinhaDaCasa } from '@/components/hoje/VoltarTodoDia';
import { LinhaOntemDaMya } from '@/components/eu/EnergiaDaMya';
import { diaFechado, evolucao, hojeContraSemanaPassada, mostrarFechar, rotuloDoFechado, sobrouDoDia } from '@/dados/regras/voltar';
import { pedirFalaNoChat, pedirFocoNoChat } from '@/dados/focoDoChat';
import { useResultadoDaLiga } from '@/dados/liga';
import { PrimeirosPassos, usePrimeirosPassos } from '@/components/hoje/Blocos';
import { useHojeDoDia } from '@/components/hoje/useHojeDoDia';
import { useAgora } from '@/components/rotina/NoHoje';
import { detalheDoRemedio, ehRemedio } from '@/dados/regras/remedios';
import { useSino } from '@/components/Sino';
import { JanelaCompromisso, type AlvoCompromisso } from '@/components/tarefas/JanelaCompromisso';
import { JanelaTarefa, type AlvoTarefa } from '@/components/tarefas/JanelaTarefa';
import { concluirBloco } from '@/components/tarefas/LinhaBloco';
import { AlvoPasseio, BotaoPilula, CarregandoSeda, CartaoVidro, DivisorSeda, LinhaAgenda, LinhaAtencao, LinhaRecolhida, NumeroDoCartao, VazioSeda, useAviso, useComemorar } from '@/components/ui';
import { CartaoSugestaoIA } from '@/components/seda/CartaoSugestaoIA';
import { TelaSeda } from '@/components/ui/TelaSeda';
import { AvisoInstalar } from '@/components/hoje/Instalar';
import { GuiaDaAba, OQueMudou, useGuiaDaAba } from '@/components/previas/GuiasSeda';
import { PecaAoHomya } from '@/components/entrada/PecaAoHomya';
import { pedidosDoHoje } from '@/dados/regras/pedidos';
import { MOEDAS } from '@/dados/regras/dinheiro';
import { secaoDaAba } from '@/dados/regras/busca';
import { useDados } from '@/dados/dados';
import { abrirConvite } from '@/dados/convite';
import { useMeioAMeioPendente } from '@/dados/meioAMeio';
import { comArtigo } from '@/dados/regras/boasvindas';
import { useIALiberada } from '@/dados/homya2';
import { useHabitos } from '@/dados/habitos';
import { useFinancas } from '@/dados/perfil';
import { feitas as refeicoesFeitas } from '@/dados/regras/habitos/dieta';
import { vencimento, type Conta, type ItemHoje } from '@/dados/regras/hoje';
import { linhaDoMercado } from '@/dados/regras/hoje-mais';
import { montarAmanha } from '@/dados/regras/amanha';
import type { ItemCarro } from '@/dados/regras/carro';
import { feitosDoHoje } from '@/dados/regras/linhaDoTempo';
import { cartaoSeuDia, categoriaDoItem, colunaDaHora, corDoTipo, nomesJuntos, ordemDaAgenda, rotuloDasFeitas, segmentos, separarDoDia, sugestoesDoHoje } from '@/dados/regras/hojeSeda';
import { useTarefas } from '@/dados/tarefas';
import { useSessao } from '@/dados/sessao';
import { useTela } from '@/dados/telas';
import { sobraDaVerba, totalCarrinho, ultimosPrecos } from '@/dados/regras/compras';
import { brl, diaPorExtenso, hojeStr, hora, saudacao } from '@/lib/datas';
import { useSeda } from '@/tema/TemaProvider';
import { ESPACO_SEDA } from '@/tema/seda';
import { FONTE, ROTULO_DO_CARTAO } from '@/tema/tokens';
import { tam } from '@/tema/escala';

/* o valor da conta: em real, ou em dólar e euro quando a conta é nessa moeda */
const valorDaConta = (i: Extract<ItemHoje, { tipo: 'conta' }>) => (i.est ? '~' : '') + (i.moeda && MOEDAS[i.moeda] ? brl(i.valor!).replace('R$', MOEDAS[i.moeda]) : brl(i.valor!));
/* quantas linhas de hoje aparecem antes do "Ver mais" */
const ATE = 8;
const iniciais = (nome: string) =>
  nome
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map(p => p[0]!.toUpperCase())
    .join('') || '?';

export default function Hoje() {
  const { casa } = useSessao();
  const { dados, eu, carregando, concluir, desconcluir, pagar, feita } = useDados();
  const { cores } = useSeda();
  const aviso = useAviso();
  const guia = useGuiaDaAba('hoje'); // abre sozinho na primeira vez
  const comemorar = useComemorar();
  const abrirCriar = useAbrirCriar();
  const criarDireto = useCriarDireto();
  const router = useRouter();
  /* a IA em testes: com a flag, o campo abre o pedido por frase; sem ela, o Criar */
  const comIA = useIALiberada();
  const sino = useSino();
  const P = pedidosDoHoje(sino.pedidos);
  const passos = usePrimeirosPassos();
  const [resultado, fecharResultado] = useResultadoDaLiga();
  const rolagem = useRef<ComponentRef<typeof ScrollView>>(null);
  const [pagarConta, setPagarConta] = useState<{ c: Conta; k: string } | null>(null);
  const [alvo, setAlvo] = useState<AlvoTarefa>(null);
  const [comp, setComp] = useState<AlvoCompromisso>(null);
  const [carroItem, setCarroItem] = useState<ItemCarro | null>(null);
  const [verMais, setVerMais] = useState(false);
  const [verFeitas, setVerFeitas] = useState(false);
  const cardapio = useCardapioDeHoje();
  const [verAmanha, setVerAmanha] = useState(false);
  /* fechar o dia (DEC-M-128): a folha abre pelo botão do cartão (depois das 20h) ou pelo aviso da noite (?fechar=1) */
  const params = useLocalSearchParams<{ fechar?: string }>();
  const [fecharAberta, setFecharAberta] = useState(false);
  const [fecharVisto, setFecharVisto] = useState<string | null>(null);
  if (params.fechar && params.fechar !== fecharVisto) {
    setFecharVisto(params.fechar);
    setFecharAberta(true);
  }
  const { adiar } = useTarefas();
  const { definirDia, registrar } = useHabitos();
  const { h, R, ctxH, habitosFeitos } = useHojeDoDia();
  const nome = casa?.display_name ?? 'você';
  const eu1 = { iniciais: iniciais(nome), n: 1 as const };
  const comCasa = !dados.casa.sozinho;
  useMeioAMeioPendente(); // o "Meio a meio" das boas-vindas vira divisão quando alguém entra
  /* o relógio do Hoje: redesenha a cada meio minuto, para a frase e a ordem da agenda seguirem a hora com a tela aberta */
  const agora = useAgora();

  const abrirConta = (c: Conta, mes?: string) => router.push({ pathname: '/conta/[id]', params: { id: c.id, de: 'hoje', ...(mes ? { mes } : {}) } });

  /* o check: conclui a tarefa ou paga a conta, com Desfazer no aviso */
  const resolver = (i: ItemHoje) => {
    if (i.tipo === 'tarefa') {
      const desfazer = concluir(i.t);
      const faltam = (h?.itens.filter(x => x.tipo !== 'compromisso' && x.tipo !== 'filme' && !(x.tipo === 'bloco' && !x.dentro.length)).length ?? 1) - 1;
      aviso(feita(i.t), { desfazer });
      if (!faltam) comemorar();
    } else if (i.tipo === 'bloco' && i.dentro.length) {
      concluirBloco(i, concluir, aviso);
    } else if (i.tipo === 'conta') {
      if (!i.simples || i.valor == null) return setPagarConta({ c: i.c, k: i.mes });
      aviso(`${i.titulo}: paga, ${brl(i.valor)}`, { desfazer: pagar(i) });
    } else if (i.tipo === 'etapa') {
      aviso(`Etapa feita: ${i.titulo}`, { desfazer: registrar(i.g, 1, { note: i.x.id }).desfazer });
    } else if (i.tipo === 'refeicao' && ctxH) {
      const L = [...refeicoesFeitas(i.g, ctxH), i.m];
      aviso(`Refeição marcada: ${i.titulo}`, { desfazer: definirDia(i.g, L.length, ctxH.hoje, null, { m: L }) });
    } else if (i.tipo === 'carro') {
      setCarroItem(i.it);
    } else if (i.tipo === 'feito' && i.c) {
      desconcluir(i.c);
      aviso(`${i.titulo}: volta para a lista`);
    }
  };
  /* o que tem check: o que se conclui ou se paga; o compromisso, o filme, o hábito e as atrasadas de outros meses só abrem */
  const temCheck = (i: ItemHoje) =>
    i.tipo === 'tarefa' ||
    (i.tipo === 'bloco' && i.dentro.length > 0) ||
    i.tipo === 'conta' ||
    i.tipo === 'etapa' ||
    i.tipo === 'carro' ||
    (i.tipo === 'refeicao' && !!ctxH) ||
    (i.tipo === 'feito' && !!i.c);
  const abrir = (i: ItemHoje): (() => void) | undefined => {
    const habito = (id: string) => () => router.navigate({ pathname: '/habito/[id]', params: { id, de: 'hoje' } });
    switch (i.tipo) {
      case 'tarefa':
      case 'bloco':
        return () => setAlvo({ t: i.t });
      case 'conta':
        return () => abrirConta(i.c, i.mes);
      case 'compromisso':
        return () => setComp({ e: i.e });
      case 'habito':
      case 'refeicao':
        return habito(i.g.id);
      case 'etapa':
        return () => router.navigate({ pathname: '/projeto/[id]', params: { id: i.g.id } });
      case 'carro':
        return () => router.navigate('/carro');
      case 'filme':
        return () => router.navigate({ pathname: '/casa/filme/[id]', params: { id: i.ref } });
      case 'atrasadas':
        return () => router.navigate('/financas');
      case 'feito':
        return i.g ? habito(i.g.id) : undefined;
    }
  };

  /* o mercado da casa (a mesma linha do Resumo de antes): entra na frase do dia */
  const telaCompras = useTela('compras');
  const precos = useMemo(() => ultimosPrecos(dados.itensIdas, dados.idas), [dados.itensIdas, dados.idas]);
  const verba = telaCompras.ligado('verba', true) ? sobraDaVerba(dados.mercado, totalCarrinho(dados.compras), dados.idas, hojeStr()) : null;
  const mercado = linhaDoMercado(dados.mercado, dados.compras, precos, verba?.sobra ?? null, hojeStr());

  const itens = useMemo(() => h?.itens ?? [], [h?.itens]);
  const feitos = useMemo(() => feitosDoHoje(h?.feitas ?? [], dados.tarefas, habitosFeitos), [h?.feitas, dados.tarefas, habitosFeitos]);
  const dia_ = separarDoDia(ordemDaAgenda([...itens, ...feitos], agora));
  const agenda = dia_.agenda;
  const visiveis = verMais ? agenda : agenda.slice(0, ATE);
  /* a refeição da dieta e o prato do cardápio de mesmo nome viram uma linha só (Gus 13/12/2026, DEC-M-169) */
  const juntos = juntarComADieta(cardapio.pendentes, agenda.filter(i => i.tipo === 'refeicao'));
  const soltos = cardapio.pendentes.filter(p => ![...juntos.values()].includes(p));
  /* o prato sem dieta junto entra na lista pela hora da refeição */
  const comPratos: (ItemHoje | Prato)[] = [...visiveis];
  for (const p of soltos) comPratos.splice(lugarNaLista(comPratos.map(x => ('meal' in x ? { hora: HORA_DA_REFEICAO[x.meal], estado: 'normal' } : x)), HORA_DA_REFEICAO[p.meal]), 0, p);
  const linhaDoDia = (i: ItemHoje) => {
    const p = juntos.get(i.id);
    if (!p || i.tipo !== 'refeicao' || !ctxH) return linha(i);
    return cardapio.linha(p, {
      coluna: colunaDaHora(i.hora),
      aoMarcar: () => {
        const volta = cardapio.comer(p);
        const L = [...refeicoesFeitas(i.g, ctxH), i.m];
        const volta2 = definirDia(i.g, L.length, ctxH.hoje, null, { m: L });
        aviso(`${p.title}: comeram`, { desfazer: () => (volta(), volta2?.()) });
      },
    });
  };
  /* casa nova, sem nada criado: a agenda vira o primeiro passo (com os Primeiros passos à vista, eles já dão o rumo e não há dois botões) */
  const casaNova = !carregando && !passos && !dados.tarefas.length && !dados.conclusoes.length && !dados.contas.length && !dados.compromissos.length && !dia_.feitos.length && !dia_.atencao.length;
  /* amanhã segue o Hoje: sem Finanças liberada (Grátis), as contas ficam de fora, como no dia de hoje (pente fino, 13/12/2026) */
  const comContas = useFinancas();
  const amanha = useMemo(() => (eu ? montarAmanha(comContas ? dados : { ...dados, contas: [] }, eu, hojeStr()) : null), [dados, eu, comContas]);
  const cartao = cartaoSeuDia(itens, R?.feitas ?? 0, R?.total ?? 0);
  const sobrou = sobrouDoDia(itens);
  const fechado = diaFechado(dados.perfil.fechados, hojeStr());
  /* a frase do dia fechado: você contra você mesmo (DEC-M-126); só o que melhorou ou ficou igual */
  const fraseDoFechado = fechado
    ? (eu && (hojeContraSemanaPassada(dados.conclusoes, eu, hojeStr()) ??
        evolucao({ eu, hoje: hojeStr(), conclusoes: dados.conclusoes, habitos: dados.habitos, entradas: dados.entradas, contas: dados.contas, pagamentos: dados.pagamentosHarmonia, fechados: dados.perfil.fechados })[0]?.frase)) || null
    : null;
  /* as frases do campo da IA seguem o que já existe: o lixo já anotado vira "de quem é", a faxina só quando ela é hoje */
  const semAcento = (t: string) => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  const lixo = dados.tarefas.some(t => t.status === 'open' && /lixo/.test(semAcento(t.title)));
  const faxinaHoje = dados.tarefas.some(t => t.status === 'open' && t.due_date === hojeStr() && /faxina|limpeza/.test(semAcento(t.title)));
  const sugestoes = useMemo(() => sugestoesDoHoje({ conta: cartao.conta, mercado: !!mercado, lixo, faxinaHoje }), [cartao.conta, mercado, lixo, faxinaHoje]);

  const linha = (i: ItemHoje) => {
    const venceuEm = i.estado === 'atrasado' && (i.tipo === 'tarefa' || i.tipo === 'bloco') ? i.t.due_date : null;
    const col = colunaDaHora(i.hora, venceuEm);
    const minha = (i.tipo === 'tarefa' || i.tipo === 'bloco') && i.t.assigned_to === eu;
    const partes = [
      i.tipo === 'conta' && i.valor != null ? valorDaConta(i) : null,
      i.tipo === 'feito' ? 'feito por você' : minha && comCasa ? 'sua vez' : null,
      /* a hora já está na coluna da esquerda: sai do detalhe */
      /* o remédio mostra a dose e como tomar, antes de marcar que tomou */
      i.tipo === 'tarefa' && ehRemedio(i.t) ? detalheDoRemedio(i.t) : null,
      ...i.detalhe.filter(d => (!i.hora || (d !== i.hora && d !== hora(i.hora.slice(0, 5)))) && !(i.tipo === 'compromisso' && d === 'compromisso')),
    ].filter(Boolean);
    return (
      <LinhaAgenda
        key={i.id}
        semana={col.semana}
        dia={col.dia}
        categoria={categoriaDoItem(i)}
        nome={i.titulo}
        detalhe={partes.slice(0, i.tipo === 'tarefa' && ehRemedio(i.t) ? 3 : 2).join(' · ') || undefined}
        morador={comCasa && (i.tipo === 'feito' || minha) ? eu1 : undefined}
        feito={i.tipo === 'feito'}
        aoMarcar={temCheck(i) ? () => resolver(i) : undefined}
        aoTocar={abrir(i)}
        rotuloTocar={i.tipo === 'conta' ? `Abrir ${i.titulo}` : undefined}
      />
    );
  };

  /* a linha de "Precisa da sua atenção": a tarefa vencida (Feito, Amanhã), a conta (Já paguei, Ver conta), as atrasadas de outros
     meses (Ver contas), o gasto do carro e a etapa (Feito, Abrir). "Amanhã" adia só aquela vez (a repetição fica) */
  const linhaAtencao = (i: ItemHoje) => {
    const venceuEm = i.tipo === 'tarefa' || i.tipo === 'bloco' ? i.t.due_date : i.tipo === 'conta' ? vencimento(i.c, i.mes) : null;
    const col = venceuEm ? colunaDaHora(null, venceuEm) : colunaDaHora(null, hojeStr());
    const tom = i.estado === 'atrasado' || i.tipo === 'atrasadas' ? 'erro' : 'alerta';
    const minha = (i.tipo === 'tarefa' || i.tipo === 'bloco') && i.t.assigned_to === eu;
    const detalhe = [
      i.tipo === 'conta' ? (i.estado === 'atrasado' ? 'venceu' : 'vence hoje') : null,
      ...i.detalhe.filter(d => !i.hora || (d !== i.hora && d !== hora(i.hora.slice(0, 5)))),
      minha && comCasa ? 'sua vez' : null,
    ]
      .filter(Boolean)
      .slice(0, 3)
      .join(' · ');
    const nome = i.tipo === 'conta' && i.valor != null ? `${i.titulo} · ${valorDaConta(i)}` : i.titulo;
    const acoes =
      i.tipo === 'tarefa' || i.tipo === 'bloco'
        ? [
            { titulo: 'Feito', principal: true, aoTocar: () => resolver(i), rotulo: `Feito: ${i.titulo}` },
            ...(i.tipo === 'tarefa' ? [{ titulo: 'Amanhã', aoTocar: () => aviso(`${i.titulo}: fica para amanhã`, { desfazer: adiar(i.t) }), rotulo: `Passar ${i.titulo} para amanhã` }] : []),
          ]
        : i.tipo === 'conta'
          ? [
              { titulo: 'Já paguei', principal: true, aoTocar: () => resolver(i), rotulo: `Já paguei ${i.titulo}` },
              /* a conta sem dono numa casa que ainda só tem você: chamar quem mora junto, com o motivo (Gus 12/12/2026, print c1) */
              comCasa && dados.membros.length < 2 && !i.c.assigned_to && !i.c.split
                ? { titulo: 'Chamar alguém', aoTocar: () => abrirConvite(comArtigo(i.titulo)), rotulo: `Chamar quem mora com você para dividir ${i.titulo}` }
                : { titulo: 'Ver conta', aoTocar: () => abrirConta(i.c, i.mes), rotulo: `Ver a conta ${i.titulo}` },
            ]
          : i.tipo === 'atrasadas'
            ? [{ titulo: 'Ver contas', principal: true, aoTocar: () => router.navigate('/financas') }]
            : temCheck(i)
              ? [{ titulo: 'Feito', principal: true, aoTocar: () => resolver(i), rotulo: `Feito: ${i.titulo}` }, ...(abrir(i) ? [{ titulo: 'Abrir', aoTocar: abrir(i)! }] : [])]
              : abrir(i)
                ? [{ titulo: 'Abrir', principal: true, aoTocar: abrir(i)! }]
                : [];
    return (
      <LinhaAtencao
        semana={col.semana}
        dia={col.dia}
        faixa={tom === 'erro' ? 'erro' : 'alerta'}
        nome={nome}
        detalhe={detalhe || undefined}
        tom={tom}
        aoTocar={abrir(i)}
        acoes={acoes}
      />
    );
  };

  const dia = diaPorExtenso();
  const abrindo = carregando && !cartao.total && !agenda.length && !dia_.atencao.length && !dia_.feitos.length;
  return (
    <TelaSeda
      rolagem={rolagem}
      contexto={dia.charAt(0).toUpperCase() + dia.slice(1)}
      titulo={`${saudacao()}, ${nome}.`}
      alvoDaMya="hoje.mya"
      ia={{ sugestoes, dica: 'Peça ou anote algo…', aoTocar: () => (comIA ? (pedirFocoNoChat(), router.push('/pedir')) : abrirCriar(secaoDaAba('index'))), aoFalar: comIA ? () => (pedirFalaNoChat(), router.push('/pedir')) : undefined }}>
      {/* abrindo pela primeira vez, sem nada guardado no aparelho: blocos com a forma da tela (print 21), não um cartão vazio */}
      {abrindo ? <CarregandoSeda frase="Abrindo o seu dia…" /> : (
      <>
      <GuiaDaAba aba="hoje" controle={guia} />
      <OQueMudou />
      {/* a janela da IA espera o guia fechar, para não abrir uma por cima da outra */}
      {guia.aberta ? null : <PecaAoHomya comIA={comIA} />}

      {/* Seu dia (Gus 04/12): o progresso em barras alternadas e, dentro do cartão, o que venceu, com a ação na linha (DEC-M-120,
          Gus 12/12/2026: o cartão principal reúne o que importa; saíram a frase do dia e o título "Precisa da sua atenção") */}
      <CartaoVidro>
        <View style={s.linhaTopo}>
          <Text style={[s.rotulo, { color: cores['texto-suave'] }]}>{fechado ? 'Dia fechado' : 'Seu dia'}</Text>
        </View>
        {/* o número grande, no molde dos cartões das 5 abas (DEC-M-186): "3 de 6 feitas"; sem nada no dia, a frase no lugar */}
        {fechado ? (
          <NumeroDoCartao valor={String(fechado[1])} unidade={rotuloDoFechado(fechado[1], fechado[2]).replace(/^\d+ /, '')} />
        ) : (
          <NumeroDoCartao
            valor={cartao.total ? `${cartao.feitas} de ${cartao.total}` : null}
            unidade={cartao.total === 1 ? 'feita' : 'feitas'}
            frase={carregando ? 'Abrindo…' : cartao.rotulo}
          />
        )}
        {fechado ? (
          /* o dia fechado: as barras completas (o que foi para amanhã sai das de hoje) e a frase da evolução */
          <>
            <View style={s.barra} accessibilityRole="progressbar" accessibilityValue={{ min: 0, max: 1, now: 1 }}>
              {segmentos(Math.max(1, Math.min(fechado[1], 12)), Math.max(1, Math.min(fechado[1], 12))).map((_, k) => (
                <View key={k} style={[s.segmento, { backgroundColor: cores.ok }]} />
              ))}
            </View>
            {fraseDoFechado ? <Text style={[s.frase, { color: cores.texto }]}>{`↑ ${fraseDoFechado}`}</Text> : null}
          </>
        ) : cartao.total ? (
          <View style={s.barra} accessibilityRole="progressbar" accessibilityValue={{ min: 0, max: cartao.total, now: cartao.feitas }}>
            {segmentos(cartao.feitas, cartao.total).map((cheio, k) => (
              <View key={k} style={[s.segmento, { backgroundColor: cheio ? cores.ok : cores.barra }]} />
            ))}
          </View>
        ) : null}
        {dia_.atencao.length ? (
          <View style={s.atencao} accessibilityLabel={`Precisa da sua atenção: ${dia_.atencao.length}`}>
            {dia_.atencao.map(i => (
              <View key={i.id}>
                <DivisorSeda />
                {linhaAtencao(i)}
              </View>
            ))}
          </View>
        ) : null}
        {mostrarFechar(agora, sobrou.length, !!fechado) ? (
          <View style={s.fechar}>
            <BotaoPilula titulo="Fechar o dia" principal aoTocar={() => setFecharAberta(true)} rotulo={`Fechar o dia: faltam ${sobrou.length}`} />
          </View>
        ) : null}
      </CartaoVidro>

      {/* os primeiros passos vêm depois do cartão principal, como em toda aba (ordem da DEC-M-066; pente fino de UX, Gus 13/12/2026) */}
      {passos ? <PrimeirosPassos p={passos} /> : null}

      {/* o que a casa fez desde a última vez que você viu, numa linha só (DEC-M-127) */}
      {comCasa ? <LinhaDaCasa /> : null}
      {/* de manhã, como a Mya foi dormir ontem (a energia da Mya, DEC-M-172); some ao tocar ou ao meio-dia */}
      <LinhaOntemDaMya />

      {/* depois do Seu dia (Gus 05/12/2026: nada antes do cartão principal), na web do celular, instalar. O cartão "A IA pode resolver"
          saiu (Gus 10/12/2026): a sugestão da IA fica logo abaixo (CartaoSugestaoIA) */}
      <AvisoInstalar />

      {/* os 2 últimos dias do presente do Plus: a data, nada é cobrado e o que para (DEC-M-082) */}
      <AvisoDoPresente />

      {/* o resumo da semana (domingo e segunda) e do mês (dia 1 ao 3), por regra fixa (C-06; P2 da avaliação, 12/12/2026) */}
      <CartaoDoResumo />

      {/* a sugestão da IA logo abaixo do cartão principal (Gus 10/12/2026, EST-31: escolheu "cartão inteiro abaixo do topo") */}
      {comIA ? <CartaoSugestaoIA tela="hoje" jeito="pergunta" /> : null}

      {/* o pedido que vence hoje (votação que fecha, surpresa), com a resposta na linha */}
      {P.alto ? (
        <CartaoVidro solido>
          <LinhaPedido p={P.alto} />
        </CartaoVidro>
      ) : null}

      {/* a agenda de hoje (o último ponto do passeio do Hoje) */}
      <AlvoPasseio nome="hoje.lista">
      <View>
        <View style={s.cabecalho}>
          <Text style={[s.secao, { color: cores.texto }]} accessibilityRole="header">
            Hoje
          </Text>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Abrir a agenda: a semana e o mês"
            hitSlop={8}
            onPress={() => router.navigate({ pathname: '/tarefas', params: { como: 'mes', t: String(Date.now()) } })}
            style={s.agendaLink}>
            <Text style={[s.linkTexto, { color: cores.texto }]}>Agenda</Text>
            <ChevronRight color={cores.texto} size={tam(18)} strokeWidth={2} />
          </Pressable>
        </View>
        {agenda.length ? (
          comPratos.map(x => ('meal' in x ? cardapio.linha(x) : linhaDoDia(x)))
        ) : casaNova ? (
          /* casa nova: o primeiro passo com um botão só (Gus 12/12/2026, prints ambientar-abas); some ao criar a primeira coisa */
          <CartaoVidro>
            <VazioSeda
              icone={Sun}
              titulo="Seu dia está livre"
              texto="Aqui aparecem as tarefas e as contas de hoje e de amanhã, na ordem do relógio."
              botao={{ titulo: 'Criar a primeira tarefa', aoTocar: () => criarDireto('tarefa') }}
              pedido="tirar o lixo toda terça"
            />
          </CartaoVidro>
        ) : soltos.length ? null : (
          <Text style={[s.vazio, { color: cores['texto-suave'] }]}>
            {carregando ? 'Abrindo o seu dia…' : dia_.atencao.length || dia_.feitos.length ? 'Nada mais para hoje.' : 'Nada marcado para hoje.'}
          </Text>
        )}
        {/* o prato de hoje do cardápio (DEC-M-169): uma linha por refeição escolhida, que abre a receita; o cardápio segue em Compras */}
        {agenda.length ? null : soltos.map(p => cardapio.linha(p))}
        {agenda.length > ATE ? (
          <Pressable accessibilityRole="button" accessibilityState={{ expanded: verMais }} onPress={() => setVerMais(v => !v)} style={s.link}>
            <Text style={[s.linkTexto, { color: cores['texto-suave'] }]}>{verMais ? 'Ver menos' : `Ver mais ${agenda.length - ATE}`}</Text>
          </Pressable>
        ) : null}
        {/* o que já foi feito hoje, recolhido numa linha que abre (riscado, com o check para desfazer) */}
        {dia_.feitos.length ? (
          <>
            <LinhaRecolhida titulo={rotuloDasFeitas(dia_.feitos.length)} aberta={verFeitas} aoTocar={() => setVerFeitas(v => !v)} rotulo={`${rotuloDasFeitas(dia_.feitos.length)} hoje. ${verFeitas ? 'Esconder' : 'Mostrar'}`} />
            {verFeitas ? dia_.feitos.map(linha) : null}
          </>
        ) : null}
      </View>
      </AlvoPasseio>

      {/* amanhã: uma linha só, "Amanhã: os nomes", que abre (DEC-M-120) */}
      {amanha?.itens.length ? (
        <View>
          {/* a linha fica no alto também aberta, como a das feitas: sem ela, o que é de amanhã parecia ser de hoje (pente fino, 13/12/2026) */}
          <LinhaRecolhida
            titulo={verAmanha ? 'Amanhã' : `Amanhã: ${nomesJuntos(amanha.itens.map(a => a.titulo))}`}
            aberta={verAmanha}
            aoTocar={() => setVerAmanha(v => !v)}
            rotulo={`Amanhã: ${nomesJuntos(amanha.itens.map(a => a.titulo))}. ${verAmanha ? 'Esconder' : 'Mostrar'}`}
          />
          {verAmanha
            ? amanha.itens.map(a => {
                const col = colunaDaHora(a.hora);
                const t = a.tipo === 'tarefa' && !a.repete ? dados.tarefas.find(x => `t:${x.id}` === a.id) : undefined;
                const c = a.tipo === 'conta' ? dados.contas.find(x => `c:${x.id}` === a.id) : undefined;
                const e = a.tipo === 'compromisso' ? dados.compromissos.find(x => `e:${x.id}` === a.id) : undefined;
                const minha = !!t && t.assigned_to === eu;
                return (
                  <LinhaAgenda
                    key={a.id}
                    semana={col.semana}
                    dia={col.dia}
                    categoria={a.tipo === 'conta' ? corDoTipo(c?.category) : a.tipo === 'tarefa' ? 'cat-limpeza' : 'cat-servicos'}
                    nome={a.titulo}
                    detalhe={[minha && comCasa ? 'sua vez' : null, a.tipo === 'conta' ? a.detalhe : a.repete ? 'repete' : null].filter(Boolean).join(' · ') || undefined}
                    morador={minha && comCasa ? eu1 : undefined}
                    feito={false}
                    /* o que é de amanhã não se marca no Hoje (Gus 12/12/2026: "estar disponível para marcar mesmo sendo de amanhã
                       me confunde"): só abre */
                    aoTocar={t ? () => setAlvo({ t }) : c ? () => abrirConta(c) : e ? () => setComp({ e }) : () => router.navigate('/tarefas')}
                  />
                );
              })
            : null}
        </View>
      ) : null}
      {/* a Mya logo abaixo da lista do dia, com a ideia sobre ela (DEC-M-140) */}
      {comIA ? <CartaoSugestaoIA tela="hoje" jeito="pergunta" bloco="hoje-lista" /> : null}
      </>
      )}

      <JanelaPagar alvo={pagarConta} aoFechar={() => setPagarConta(null)} aoAbrirConta={c => (setPagarConta(null), abrirConta(c, pagarConta?.k))} />
      <JanelaCarroFeito item={carroItem} aoFechar={() => setCarroItem(null)} />
      <JanelaTarefa alvo={alvo} aoFechar={() => setAlvo(null)} />
      <JanelaCompromisso alvo={comp} aoFechar={() => setComp(null)} />
      <FolhaFecharODia
        aberta={fecharAberta}
        itens={sobrou}
        feitas={R?.feitas ?? 0}
        aoFechar={() => {
          setFecharAberta(false);
          if (params.fechar) router.setParams({ fechar: undefined });
        }}
        /* a conta que abre a janela de pagar: a folha fecha antes (uma janela de cada vez; no iPhone a segunda não abria por cima) */
        aoMarcar={i => {
          if (i.tipo === 'conta' && (!i.simples || i.valor == null)) {
            setFecharAberta(false);
            setTimeout(() => setPagarConta({ c: i.c, k: i.mes }), 350);
          } else resolver(i);
        }}
        aoAdiar={adiar}
      />
      <ResultadoDaLiga r={resultado} aoFechar={fecharResultado} />
      {/* o fim do presente de 14 dias, uma vez (DEC-M-052) */}
      <FimDoPresente />
    </TelaSeda>
  );
}

const s = StyleSheet.create({
  linhaTopo: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  rotulo: ROTULO_DO_CARTAO,
  barra: { flexDirection: 'row', gap: tam(3), marginTop: ESPACO_SEDA[4] },
  segmento: { flex: 1, height: tam(6), borderRadius: tam(3) },
  cabecalho: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', minHeight: ESPACO_SEDA.toque },
  secao: { fontSize: tam(18), fontFamily: FONTE.media },
  link: { minHeight: ESPACO_SEDA.toque, justifyContent: 'center' },
  linkTexto: { fontSize: tam(15), fontFamily: FONTE.regular },
  agendaLink: { flexDirection: 'row', alignItems: 'center', gap: tam(2), minHeight: ESPACO_SEDA.toque },
  atencao: { marginTop: ESPACO_SEDA[3], marginBottom: -ESPACO_SEDA[2] },
  vazio: { fontSize: tam(15), fontFamily: FONTE.regular, paddingVertical: ESPACO_SEDA[3] },
  frase: { fontSize: tam(15), fontFamily: FONTE.regular, marginTop: ESPACO_SEDA[3] },
  fechar: { marginTop: ESPACO_SEDA[3], alignItems: 'flex-start' },
});
