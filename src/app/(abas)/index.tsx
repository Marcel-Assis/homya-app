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
import { useLinhaDoResumo } from '@/components/hoje/Resumo';
import { useCardapioDeHoje } from '@/components/compras/Cardapio';
import { HORA_DA_REFEICAO, juntarComADieta, lugarNaLista, type Prato } from '@/dados/regras/cardapio';
import { FolhaFecharODia, LinhaDaCasa } from '@/components/hoje/VoltarTodoDia';
import { LinhaOntemDaMya } from '@/components/eu/EnergiaDaMya';
import { PassosSeda } from '@/components/hoje/PassosSeda';
import { BarraDeDias } from '@/components/hoje/BarraDeDias';
import { DiaEscolhido } from '@/components/hoje/DiaEscolhido';
import { DoNivo } from '@/components/hoje/DoNivo';
import { agendaDoDia } from '@/dados/regras/tarefas';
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
import { AlvoPasseio, BotaoPilula, CarregandoSeda, CartaoVidro, DivisorSeda, LinhaAgenda, LinhaRecolhida, NumeroDoCartao, VazioSeda, useAviso, useComemorar } from '@/components/ui';
import { CartaoSugestaoIA } from '@/components/seda/CartaoSugestaoIA';
import { TelaSeda } from '@/components/ui/TelaSeda';
import { AvisoInstalar } from '@/components/hoje/Instalar';
import { GuiaDaAba, OQueMudou, useGuiaDaAba } from '@/components/previas/GuiasSeda';
import { PecaAoHomya } from '@/components/entrada/PecaAoHomya';
import { DeVolta, useDeVolta } from '@/components/comecar/DeVolta';
import { semVelhas } from '@/dados/regras/comecar';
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
import { marcoDeHoje } from '@/dados/regras/habitos/parar';
import { CartaoDoMarco } from '@/components/eu/MarcosParar';
import { passosNoHoje, vencimento, type Conta, type ItemHoje } from '@/dados/regras/hoje';
import { linhaDoMercado } from '@/dados/regras/hoje-mais';
import { montarAmanha } from '@/dados/regras/amanha';
import type { ItemCarro } from '@/dados/regras/carro';
import { feitosDoHoje } from '@/dados/regras/linhaDoTempo';
import { cartaoSeuDia, categoriaDoItem, colunaDaHora, corDoTipo, nomesJuntos, ordemDaAgenda, rotuloDasFeitas, segmentos, separarDoDia, sugestoesDoHoje } from '@/dados/regras/hojeSeda';
import { useTarefas } from '@/dados/tarefas';
import { useSessao } from '@/dados/sessao';
import { useTela } from '@/dados/telas';
import { previsao, sobraDaVerba, totalCarrinho, ultimosPrecos } from '@/dados/regras/compras';
import { petDaTarefa } from '@/dados/regras/pets';
import { numeroDoSeuDia, SETORES, setorDoItem } from '@/dados/regras/resumos';
import { brl, diaLocal, diaPorExtenso, hojeStr, hora, saudacao } from '@/lib/datas';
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
  /* o dia escolhido na barra do alto (Gus 21/12/2026, print 1-hoje): outro dia é só para ver */
  /* null = o dia real (passar da meia-noite com o app aberto não deixa o Hoje parado em ontem) */
  const [escolhido, setEscolhido] = useState<string | null>(null);
  const diaEscolhido = escolhido ?? hojeStr();
  const [comp, setComp] = useState<AlvoCompromisso>(null);
  const [carroItem, setCarroItem] = useState<ItemCarro | null>(null);
  const [verMais, setVerMais] = useState(false);
  /* o pé do cartão Seu dia: as feitas e o amanhã, recolhidos numa linha só */
  const [verPe, setVerPe] = useState(false);
  const cardapio = useCardapioDeHoje();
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

  /* quem volta depois de um tempo: o que ficou velho sai da lista e fica no cartão "Que bom te ver de volta!" (DEC-M-246) */
  const deVolta = useDeVolta();
  const itens = useMemo(() => (deVolta.visivel ? semVelhas(h?.itens ?? [], deVolta.velha, hojeStr()) : h?.itens ?? []), [h?.itens, deVolta.visivel, deVolta.velha]);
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
  /* "1 feita · Amanhã: regar as plantas"; sem nenhum dos dois, o pé leva à agenda */
  const pe =
    [dia_.feitos.length ? rotuloDasFeitas(dia_.feitos.length) : null, amanha?.itens.length ? `Amanhã: ${nomesJuntos(amanha.itens.map(a => a.titulo))}` : null].filter(Boolean).join(' · ') ||
    'A semana e o mês';
  const resumo = useLinhaDoResumo();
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

  /* de qual aba a linha veio (a primeira palavra colorida do detalhe, DEC-M-240); a tarefa de cuidado de um pet é dos Pets */
  const setorDe = (i: ItemHoje) => setorDoItem(i.tipo, (i.tipo === 'tarefa' || i.tipo === 'bloco') && !!petDaTarefa(i.t));
  /* a ida ao mercado: a lista de Compras organiza, a compra começa aqui (DEC-M-240) */
  const naLista = dados.compras.filter(x => !x.checked).length;
  const noCarrinho = dados.compras.filter(x => x.checked).length;
  const prevMercado = previsao(dados.compras.filter(x => !x.checked), precos);
  const linhaDoMercadoHoje =
    naLista || noCarrinho ? (
      <LinhaAgenda
        key="mercado"
        {...colunaDaHora(null)}
        categoria="cat-compras"
        nome={noCarrinho ? 'Compra começada' : 'Ir ao mercado'}
        detalhe={noCarrinho ? `${noCarrinho} no carrinho` : [`${naLista} ${naLista === 1 ? 'item' : 'itens'}`, prevMercado.conhecidos && prevMercado.total ? `uns ${brl(Math.round(prevMercado.total)).replace(/,00$/, '')}` : null].filter(Boolean).join(' · ')}
        setor={SETORES.Compras}
        feito={false}
        acao={{ titulo: noCarrinho ? 'Voltar' : 'Começar', rotulo: noCarrinho ? 'Voltar à compra' : 'Começar compra: abre a lista para usar no mercado', aoTocar: () => router.navigate('/mercado') }}
        aoTocar={() => router.navigate('/compras')}
        rotuloTocar="Abrir Compras"
      />
    ) : null;
  /* a tarefa em foco (a primeira da agenda com passos por fazer) já abre com os passos; as outras abrem no contador (PassosSeda) */
  const emFoco = agenda.find(i => i.tipo === 'tarefa' && passosNoHoje(i.t, eu).some(x => !x.done))?.id;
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
      /* "1 de 3 passos" sai do detalhe: o contador mora embaixo, nos passos (PassosSeda) */
      ...i.detalhe.filter(d => (!i.hora || (d !== i.hora && d !== hora(i.hora.slice(0, 5)))) && !(i.tipo === 'compromisso' && d === 'compromisso') && !/^\d+ de \d+ passos?$/.test(d)),
    ].filter(Boolean);
    const comPassos = i.tipo === 'tarefa' && passosNoHoje(i.t, eu).length > 0;
    const l = (
      <LinhaAgenda
        key={i.id}
        semana={col.semana}
        dia={col.dia}
        categoria={categoriaDoItem(i)}
        nome={i.titulo}
        detalhe={partes.slice(0, i.tipo === 'tarefa' && ehRemedio(i.t) ? 3 : 2).join(' · ') || undefined}
        morador={comCasa && (i.tipo === 'feito' || minha) ? eu1 : undefined}
        feito={i.tipo === 'feito'}
        setor={setorDe(i) ?? undefined}
        /* a conta se paga com "Paguei" escrito, como em Finanças (o Hoje executa, DEC-M-240) */
        acao={i.tipo === 'conta' ? { titulo: 'Paguei', rotulo: `Paguei: ${i.titulo}`, aoTocar: () => resolver(i) } : undefined}
        aoMarcar={temCheck(i) ? () => resolver(i) : undefined}
        aoTocar={abrir(i)}
        rotuloTocar={i.tipo === 'conta' ? `Abrir ${i.titulo}` : undefined}
      />
    );
    if (!comPassos || i.tipo !== 'tarefa') return l;
    return (
      <View key={i.id}>
        {l}
        <PassosSeda t={i.t} aberto={i.id === emFoco} />
      </View>
    );
  };

  /* a linha do que precisa da sua atenção, dentro do cartão Seu dia (Gus 14/12/2026, print 2 da coerência aprovado): a mesma linha
     da lista, com o check à direita (conclui a tarefa, paga a conta) e, na tarefa, "Amanhã" numa pílula (adia só aquela vez; a
     repetição fica). Saíram o botão preto "Feito" e o "Já paguei": o check faz o mesmo, como em toda lista */
  const linhaAtencao = (i: ItemHoje) => {
    const venceuEm = i.tipo === 'tarefa' || i.tipo === 'bloco' ? i.t.due_date : i.tipo === 'conta' ? vencimento(i.c, i.mes) : null;
    const col = venceuEm ? colunaDaHora(null, venceuEm) : colunaDaHora(null, hojeStr());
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
    const pilula =
      i.tipo === 'tarefa'
        ? { titulo: 'Amanhã', aoTocar: () => aviso(`${i.titulo}: fica para amanhã`, { desfazer: adiar(i.t) }), rotulo: `Passar ${i.titulo} para amanhã` }
        : /* a conta sem dono numa casa que ainda só tem você: chamar quem mora junto, com o motivo (Gus 12/12/2026, print c1) */
          i.tipo === 'conta' && comCasa && dados.membros.length < 2 && !i.c.assigned_to && !i.c.split
          ? { titulo: 'Chamar alguém', aoTocar: () => abrirConvite(comArtigo(i.titulo)), rotulo: `Chamar quem mora com você para dividir ${i.titulo}` }
          : undefined;
    return (
      <LinhaAgenda
        key={i.id}
        semana={col.semana}
        dia={col.dia}
        categoria={categoriaDoItem(i)}
        nome={nome}
        detalhe={detalhe || undefined}
        morador={minha && comCasa ? eu1 : undefined}
        feito={false}
        atrasado={i.estado === 'atrasado' || i.tipo === 'atrasadas'}
        pilula={pilula}
        setor={setorDe(i) ?? undefined}
        aoMarcar={temCheck(i) ? () => resolver(i) : undefined}
        aoTocar={abrir(i)}
        rotuloTocar={i.tipo === 'conta' ? `Abrir ${i.titulo}` : undefined}
      />
    );
  };

  const dia = diaPorExtenso();
  /* o pontinho da barra: o dia tem tarefa, compromisso ou filme seu (ou, num dia que passou, algo que você fez) */
  const temAlgo = (d: string) => {
    if (!eu) return false;
    if (d < hojeStr() && dados.conclusoes.some(c => c.user_id === eu && c.completed_at && diaLocal(c.completed_at) === d)) return true;
    return agendaDoDia(dados.tarefas, dados.compromissos, d, hojeStr(), eu, dados.filmes).length > 0;
  };
  const abrindo = carregando && !cartao.total && !agenda.length && !dia_.atencao.length && !dia_.feitos.length;
  return (
    <TelaSeda
      rolagem={rolagem}
      contexto={dia.charAt(0).toUpperCase() + dia.slice(1)}
      faixa={
        <BarraDeDias
          hoje={hojeStr()}
          dia={diaEscolhido}
          aoEscolher={d => setEscolhido(d === hojeStr() ? null : d)}
          temAlgo={temAlgo}
          aoAbrirCalendario={() => router.navigate({ pathname: '/tarefas', params: { como: 'mes', t: String(Date.now()) } })}
        />
      }
      titulo={`${saudacao()}, ${nome}.`}
      alvoDaMya="hoje.mya"
      ia={{ sugestoes, aba: 'hoje', dica: 'Peça ou anote algo…', aoTocar: () => (comIA ? (pedirFocoNoChat(), router.push('/pedir')) : abrirCriar(secaoDaAba('index'))), aoFalar: comIA ? () => (pedirFalaNoChat(), router.push('/pedir')) : undefined }}>
      {/* abrindo pela primeira vez, sem nada guardado no aparelho: blocos com a forma da tela (print 21), não um cartão vazio */}
      {abrindo ? <CarregandoSeda frase="Abrindo o seu dia…" /> : (
      <>
      <GuiaDaAba aba="hoje" controle={guia} />
      <OQueMudou />
      {guia.aberta ? null : <DeVolta controle={deVolta} />}
      {/* a janela da IA espera o guia fechar, para não abrir uma por cima da outra */}
      {guia.aberta ? null : <PecaAoHomya comIA={comIA} />}

      {/* Seu dia (Gus 04/12): o progresso em barras alternadas e, dentro do cartão, o dia inteiro (Gus 14/12/2026, print 2 da coerência,
          "tarefas agrupadas"): o que venceu primeiro, com o check e o "Amanhã" na linha, depois as coisas de hoje na ordem do relógio e,
          no pé, uma linha só com as feitas e o amanhã, que abre. Saiu a seção "Hoje" logo abaixo, que repetia o mesmo dia */}
      <AlvoPasseio nome="hoje.lista">
      {diaEscolhido !== hojeStr() ? (
        <DiaEscolhido dia={diaEscolhido} hoje={hojeStr()} aoAbrirTarefa={t => setAlvo({ t })} aoAbrirCompromisso={e => setComp({ e })} />
      ) : (
      <CartaoVidro>
        <View style={s.linhaTopo}>
          <Text style={[s.rotulo, { color: cores['texto-suave'] }]}>{fechado ? 'Dia fechado' : 'Seu dia'}</Text>
        </View>
        {/* o número grande, no molde dos cartões das 5 abas (DEC-M-186): "3 de 6 feitas"; sem nada no dia, a frase no lugar */}
        {fechado ? (
          <NumeroDoCartao valor={String(fechado[1])} unidade={rotuloDoFechado(fechado[1], fechado[2]).replace(/^\d+ /, '')} />
        ) : (
          /* em palavras, quanto falta (DEC-M-240, print 2-telas): "5 coisas" e "ainda faltam hoje na casa · 4 já feitas" */
          <>
            <NumeroDoCartao valor={carregando && !cartao.total ? null : numeroDoSeuDia(cartao.feitas, cartao.total).valor} frase={carregando ? 'Abrindo…' : numeroDoSeuDia(cartao.feitas, cartao.total).frase} />
            {cartao.total ? <Text style={[s.fraseDoDia, { color: cores['texto-suave'] }]}>{numeroDoSeuDia(cartao.feitas, cartao.total).frase}</Text> : null}
          </>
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
        {agenda.length || soltos.length ? (
          <View style={dia_.atencao.length ? undefined : s.lista}>
            {(agenda.length ? comPratos : soltos).map(x => (
              <View key={'meal' in x ? `p:${x.id}` : x.id}>
                <DivisorSeda />
                {'meal' in x ? cardapio.linha(x) : linhaDoDia(x)}
              </View>
            ))}
          </View>
        ) : casaNova ? (
          /* casa nova: o primeiro passo com um botão só (Gus 12/12/2026, prints ambientar-abas); some ao criar a primeira coisa */
          <VazioSeda
            icone={Sun}
            titulo="Seu dia está livre"
            texto="Aqui aparecem as tarefas e as contas de hoje e de amanhã, na ordem do relógio."
            botao={{ titulo: 'Criar a primeira tarefa', aoTocar: () => criarDireto('tarefa') }}
            pedido="tirar o lixo toda terça"
          />
        ) : dia_.atencao.length ? null : (
          <Text style={[s.vazio, { color: cores['texto-suave'] }]}>
            {carregando ? 'Abrindo o seu dia…' : dia_.feitos.length ? 'Nada mais para hoje.' : 'Nada marcado para hoje.'}
          </Text>
        )}
        {/* a ida ao mercado no fim do dia: a última coisa a fazer fora de casa */}
        {linhaDoMercadoHoje ? (
          <>
            <DivisorSeda />
            {linhaDoMercadoHoje}
          </>
        ) : null}
        {agenda.length > ATE ? (
          <Pressable accessibilityRole="button" accessibilityState={{ expanded: verMais }} onPress={() => setVerMais(v => !v)} style={s.link}>
            <Text style={[s.linkTexto, { color: cores['texto-suave'] }]}>{verMais ? 'Ver menos' : `Ver mais ${agenda.length - ATE}`}</Text>
          </Pressable>
        ) : null}
        {/* o pé do cartão: as feitas de hoje e o amanhã numa linha só, que abre (as feitas riscadas, com o check para desfazer; o que é
            de amanhã só abre, Gus 12/12/2026), e a agenda da semana e do mês no fim */}
        <DivisorSeda />
        <LinhaRecolhida
          titulo={pe}
          aberta={verPe}
          aoTocar={() => setVerPe(v => !v)}
          rotulo={`${pe}. ${verPe ? 'Esconder' : 'Mostrar'}`}
        />
        {verPe ? (
          <>
            {dia_.feitos.length ? <Text style={[s.rotuloPe, { color: cores['texto-suave'] }]}>{rotuloDasFeitas(dia_.feitos.length)}</Text> : null}
            {dia_.feitos.map(linha)}
            {amanha?.itens.length ? <Text style={[s.rotuloPe, { color: cores['texto-suave'] }]}>Amanhã</Text> : null}
          {amanha?.itens.length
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
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Abrir a agenda: a semana e o mês"
              onPress={() => router.navigate({ pathname: '/tarefas', params: { como: 'mes', t: String(Date.now()) } })}
              style={s.agendaLink}>
              <Text style={[s.linkTexto, { color: cores.texto }]}>Abrir a agenda</Text>
              <ChevronRight color={cores.texto} size={tam(18)} strokeWidth={2} />
            </Pressable>
          </>
        ) : null}
        {mostrarFechar(agora, sobrou.length, !!fechado) ? (
          <View style={s.fechar}>
            <BotaoPilula titulo="Fechar o dia" principal aoTocar={() => setFecharAberta(true)} rotulo={`Fechar o dia: faltam ${sobrou.length}`} />
          </View>
        ) : null}
      </CartaoVidro>
      )}
      </AlvoPasseio>
      {/* o Hoje junto com o Nivo (DEC-M-241, print hoje-junto/1-hoje-do-homya): depois das coisas da casa, o que é do Nivo hoje (só você
          vê), ou uma linha para abrir o Nivo quando o principal é lá. daCasa: as suas tarefas da casa e as contas que você paga hoje */}
      {diaEscolhido === hojeStr() ? (
        <DoNivo daCasa={agenda.filter(i => (i.tipo === 'tarefa' && !i.t.private && (!i.t.assigned_to || i.t.assigned_to === eu)) || (i.tipo === 'conta' && i.c.assigned_to === eu)).length} />
      ) : null}
      {/* Parar de: no dia de um marco (1, 3, 7, 15, 30… dias), o cartão com Compartilhar também no Hoje (DEC-M-212) */}
      {ctxH && diaEscolhido === hojeStr()
        ? ctxH.habitos
            .filter(g => g.kind === 'quit' && g.created_by === eu && g.status === 'active' && marcoDeHoje(g, ctxH))
            .map(g => <CartaoDoMarco key={g.id} g={g} c={ctxH} m={marcoDeHoje(g, ctxH)!} />)
        : null}

      {/* a Mya logo abaixo do cartão, uma linha por vez (Gus 14/12/2026, print 2 da coerência): o resumo pronto da semana ou do mês
          quando é dia dele (a mesma peça das outras sugestões, no lugar do cartão grande com botão preto) e, fora isso, a ideia da Mya
          sobre o dia (DEC-M-140) */}
      {resumo.linha ?? (comIA ? <CartaoSugestaoIA tela="hoje" jeito="pergunta" todos /> : null)}

      {/* os primeiros passos vêm depois do cartão principal, como em toda aba (ordem da DEC-M-066; pente fino de UX, Gus 13/12/2026) */}
      {passos ? <PrimeirosPassos p={passos} /> : null}

      {/* o que a casa fez desde a última vez que você viu, numa linha só (DEC-M-127) */}
      {comCasa ? <LinhaDaCasa /> : null}
      {/* de manhã, como a Mya foi dormir ontem (a energia da Mya, DEC-M-172); some ao tocar ou ao meio-dia */}
      <LinhaOntemDaMya />

      {/* depois do Seu dia (Gus 05/12/2026: nada antes do cartão principal), na web do celular, instalar */}
      <AvisoInstalar />

      {/* os 2 últimos dias do presente do Plus: a data, nada é cobrado e o que para (DEC-M-082) */}
      <AvisoDoPresente />

      {/* o pedido que vence hoje (votação que fecha, surpresa), com a resposta na linha */}
      {P.alto ? (
        <CartaoVidro solido>
          <LinhaPedido p={P.alto} />
        </CartaoVidro>
      ) : null}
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
  atencao: { marginTop: ESPACO_SEDA[3] },
  lista: { marginTop: ESPACO_SEDA[3] },
  rotuloPe: { ...ROTULO_DO_CARTAO, marginTop: ESPACO_SEDA[3], marginBottom: ESPACO_SEDA[1] },
  vazio: { fontSize: tam(15), fontFamily: FONTE.regular, paddingVertical: ESPACO_SEDA[3] },
  frase: { fontSize: tam(15), fontFamily: FONTE.regular, marginTop: ESPACO_SEDA[3] },
  fraseDoDia: { fontSize: tam(13), lineHeight: tam(18), fontFamily: FONTE.regular, marginTop: tam(2) },
  fechar: { marginTop: ESPACO_SEDA[3], alignItems: 'flex-start' },
});
