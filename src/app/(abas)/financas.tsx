/* Finanças, na Homya Seda (Gus, 04/12/2026, DEC-M-020: "o mês e o acerto ficam em Finanças"). De cima para baixo:
   - o mês no título (as setas ao lado; o toque no nome volta ao mês de hoje) e o campo da IA com as sugestões do dinheiro;
   - os bolsos (Pessoal · Casa · os que a pessoa cria · Tudo) numa linha só, que rola para o lado;
   - o cartão do mês: quanto falta pagar, a pílula (em dia, atrasadas, tudo pago), quantas contas já foram pagas e, embaixo,
     o que saiu até hoje e a sobra prevista (sem renda, as contas do mês e o botão de informar a renda ou montar o mês);
   - morando junto, o acerto do mês: quem deve a quem, com Acertar (copia o Pix) ou Recebi, o mercado no acerto e a sua chave Pix;
   - os atalhos editáveis (Análises · Extrato · Plano · Mercado · Gastos · Carro…), em fichas;
   - A pagar na lista da agenda (o dia do vencimento à esquerda, o check à direita paga; a que varia abre a janela de pagar);
     o que ficou de meses anteriores num grupo próprio; Ordenar no alto da lista;
   - a sua parte da casa, os limites do Plano, o que se repete nos seus gastos, as pagas recolhidas, o que entrou e Guardar e quitar.
   Excluir e "Deixar no mês" saíram do deslizar: moram dentro da conta e na janela de pagar. As regras sem tela em regras/dinheiroSeda.ts;
   as contas são as mesmas do homya.app (js/bills.js). */
import { historico } from '@/dados/regras/guardar';
import { GuiaDaAba, useGuiaDaAba } from '@/components/previas/GuiasSeda';
import { MontarMes } from '@/components/dinheiro/MontarMes';
import { useEffect, useMemo, useState, type ReactNode } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import * as Clipboard from 'expo-clipboard';
import { ArrowUpDown, ChartPie, CreditCard, LifeBuoy, PiggyBank, ChevronLeft, ChevronRight, ClipboardPaste, CalendarDays, Coins, FileSpreadsheet, Landmark, Plus as Mais, ReceiptText, Repeat, ShoppingCart, Stethoscope, Target, Users, Wallet, X, Zap } from 'lucide-react-native';

import { useAbrirCriar } from '@/components/CriarJanela';
import { JanelaObjetivo, useGuardar } from '@/components/dinheiro/Guardar';
import { JanelaCarroFeito, JanelaConta, JanelaEntrada, JanelaGastos, JanelaPagar, JanelaPix, JanelaRenda } from '@/components/dinheiro/Janelas';
import { AbasSeda, AlvoPasseio, LinhaRecolhida, BarraSeda, BotaoPilula, BotaoSeda, ChaveSeda, CartaoVidro, DivisorSeda, FichasSeda, JanelaSeda, LinhaAgenda, LinhaPorta, LinhaSeda, ListaOrdenar, Pilula, SecaoSeda, Troca, useAviso } from '@/components/ui';
import { useCalendario, useCoach, useDividas } from '@/dados/financas';
import { mesLivreCurto, porMesDaRota, simular } from '@/dados/regras/dividas';
import { caminho as caminhoDe, ehReserva, proximoPasso } from '@/dados/regras/caminho';
import { lerCheckup } from '@/dados/regras/checkup';
import { CartaoSugestaoIA } from '@/components/seda/CartaoSugestaoIA';
import { TelaSeda } from '@/components/ui/TelaSeda';
import { JanelaBanco } from '@/components/dinheiro/Banco';
import { JanelaColarExtrato, useLevarParaPlanilha } from '@/components/dinheiro/Planilha';
import { JanelaPrevisao } from '@/components/dinheiro/PrevisaoPessoal';
import { JanelaSobra } from '@/components/dinheiro/Sobra';
import { JanelaNovoBolso, JanelaRendaDoBolso, useFiltroDeBolso } from '@/components/dinheiro/Bolso';
import { pedirFalaNoChat, pedirFocoNoChat } from '@/dados/focoDoChat';
import { assinaturasNosGastos } from '@/dados/regras/assinaturas';
import { gastosRepetidos, quandoFoiACompra } from '@/dados/regras/gastoRepetido';
import { nomeNoPlano } from '@/components/dinheiro/Plano';
import { gravar, ler } from '@/lib/guardado';
import { useJanelaPlanos, useTravas } from '@/components/eu/Plus';
import { usePerfil } from '@/dados/perfil';
import { useBolsos } from '@/dados/bolsos';
import { fraseDoLimite } from '@/dados/regras/planos';
import { useDadosDinheiro, useDinheiro } from '@/dados/dinheiro';
import { useDados } from '@/dados/dados';
import { useIALiberada } from '@/dados/homya2';
import { useOrdem } from '@/dados/ordem';
import { carroDe, valorDoItem, type ItemCarro } from '@/dados/regras/carro';
import { BOLSO_PESSOAL, notasDoMes, aPagarDoMes, atrasadas, ehDividida, emReal, faltaPagar, fixoEm, linhaDaConta, MOEDAS, paga, pagaNumToque, pagasDoMes, quemDeve, totalDoMes, type Extra, type Valor } from '@/dados/regras/dinheiro';
import { limiteTxt, planoDoMes, semPlano } from '@/dados/regras/plano';
import { deixada, textoVenceu, vencimento, type Conta, type Pagamento } from '@/dados/regras/hoje';
import { segmentos } from '@/dados/regras/hojeSeda';
import { corDoTipo, mesQueFechou, cartaoDoMes, colunaDaConta, destaqueDoMes, fraseDasPagas, linhaDoAcerto, pilulaDoMes, quandoFoi, sugestoesDoDinheiro } from '@/dados/regras/dinheiroSeda';
import { secaoDaAba } from '@/dados/regras/busca';
import { brl, diasNoMes, hojeStr, mesChave, nomeMes, somarDias, somarMeses } from '@/lib/datas';
import { useSeda } from '@/tema/TemaProvider';
import { ESPACO_SEDA } from '@/tema/seda';
import { FONTE, NUMERO_DO_CARTAO, ROTULO_DO_CARTAO } from '@/tema/tokens';
import { tam } from '@/tema/escala';

const iniciais = (nome: string) =>
  nome
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map(p => p[0]!.toUpperCase())
    .join('') || '?';
const CONTAS_COMECO = ['Aluguel', 'Luz', 'Internet', 'Celular'];
const Maiuscula = (s: string) => s[0].toUpperCase() + s.slice(1);
type Linha = { c: Conta; k: string; a: Valor; p?: Pagamento; falta?: number };



export default function Financas() {
  const { dados, eu, carregando, casaId } = useDados();
  const d0 = useDadosDinheiro();
  const { pagarMes, despagar, acertar, dividirMercado, lancar, excluirGasto } = useDinheiro();
  const aviso = useAviso();
  const router = useRouter();
  const hoje = hojeStr(),
    agora = mesChave();
  const [k0, setK] = useState(agora);
  /* a Finanças básica é do Grátis (Gus 21/12/2026, DEC-M-216): contas, gastos, pagar, o total e o histórico dos meses; o plano, os
     limites, as dívidas, os objetivos, as análises e as ferramentas do banco seguem no Plus (noPlus, abaixo) */
  const { gratis } = useTravas();
  const k = k0;
  // vindo do Ano das Análises: abre naquele mês
  const q = useLocalSearchParams<{ k?: string }>();
  useEffect(() => {
    if (q.k && /^\d{4}-\d{2}-01$/.test(q.k)) setK(q.k);
  }, [q.k]);
  const [conta, setConta] = useState<{ c: Conta | null; inicial?: { titulo: string; valor: number | null; dia?: number } } | null>(null);
  /* as assinaturas que a pessoa disse que não são (deslizar › Não é), guardadas no aparelho */
  const [fora, setFora] = useState<string[]>([]);
  const chaveFora = `homya-assinaturas-fora-${casaId}`;
  useEffect(() => {
    ler<string[]>(chaveFora, []).then(setFora);
  }, [chaveFora]);
  /* os gastos que a pessoa disse que são outra compra, não a do mercado (DEC-M-224), guardados no aparelho */
  const [outraCompra, setOutraCompra] = useState<string[]>([]);
  const chaveOutra = `homya-gasto-outra-compra-${casaId}`;
  useEffect(() => {
    ler<string[]>(chaveOutra, []).then(setOutraCompra);
  }, [chaveOutra]);
  const [pagar, setPagar] = useState<{ c: Conta; k: string } | null>(null);
  const [novoGasto, setNovoGasto] = useState(false);
  // o + das fichas dos bolsos: cria um bolso (só o nome), que abre na hora
  const [novoBolso, setNovoBolso] = useState(false);
  /* os gastos do mês (e o extrato) são uma página: abre no mês e na visão de agora */
  const abrirGastos = (v?: 'entrou') => router.push({ pathname: '/financas/gastos', params: { mes: k, vista, ...(v ? { v } : {}) } });
  const [banco, setBanco] = useState(false);
  const [colar, setColar] = useState(false);
  const [renda, setRenda] = useState(false);
  const guia = useGuiaDaAba('dinheiro'); // o ? do alto abre o guia da aba de novo
  const [montar, setMontar] = useState(false);
  const [previsaoAberta, abrirPrevisao] = useState(false);
  const [sobra, setSobra] = useState(false);
  const [verPagas, setVerPagas] = useState(false);
  const [verTodosAcertos, setVerTodosAcertos] = useState(false);
  const [pix, setPix] = useState(false);
  const [carroItem, setCarroItem] = useState<ItemCarro | null>(null);
  const [objetivo, setObjetivo] = useState<{ id: string } | { novo: true } | null>(null);
  const [acerto, setAcerto] = useState<{ id: string; copiou: boolean } | null>(null);
  const [entrada, setEntrada] = useState<{ x: Extra | null } | null>(null);
  const [ordenando, setOrdenando] = useState(false);
  const ordem = useOrdem('bills');
  const varios = dados.membros.length > 1;
  const euU = eu ?? '';
  // o filtro dos bolsos (Pessoal · Casa · os criados · Tudo), o mesmo das Análises
  const { d, vista, bolso, bolsos, filtros, filtro, mudar: mudarBolsoAberto } = useFiltroDeBolso(d0, euU, varios, k, hoje, varios ? 'casa' : 'eu'); // morando junto, a Casa abre primeiro (10/12/2026)
  const mudarFiltro = (v: string) => (mudarBolsoAberto(v), setAcerto(null));
  // num bolso criado (Empresa…), a renda é a do bolso (pockets.income, v174), não a sua
  const doBolso = bolso != null && bolso !== BOLSO_PESSOAL;
  const [rendaBolso, setRendaBolso] = useState(false);
  /* a sua renda: a página Sua renda, com as fontes e as partes (Finanças completa, 12/12/2026); a do bolso criado, a janela dele */
  const abrirRenda = () => (doBolso ? setRendaBolso(true) : dep ? setRenda(true) : router.push('/financas/renda'));
  // no Grátis, só Pessoal e Casa: o + abre o Plus (Gus 02/11)
  const { cheio } = usePerfil();
  const planos = useJanelaPlanos();
  /* no Grátis, o que é do Plus abre a janela do Plus com o motivo (a perda à vista); no Plus, faz */
  const noPlus = (motivo: string, f: () => void) => () => (gratis ? planos.abrir(motivo) : f());
  const selo = gratis ? { valor: 'Plus', tomValor: 'texto-suave' as const } : {};
  const eus = dados.membros.find(m => m.user_id === eu),
    dep = eus?.role === 'dependent';

  const T = useMemo(() => totalDoMes(d, k, euU, hoje, vista), [d, k, euU, hoje, vista]);
  // o que já saiu de verdade (o mesmo das Análises, Gus 22/11: o alto de Finanças não dizia quanto saiu, só o previsto)
  const saiuReal = useMemo(() => totalDoMes(d, k, euU, hoje, vista, true).saiu, [d, k, euU, hoje, vista]);
  const M = T.M;
  /* a ideia da IA com o mesmo cálculo do cartão do alto (mês e bolso abertos); a reserva olha também o mês que vem, onde já
     entra a conta que começa nele (teste de 10/12/2026: "vai sobrar o salário inteiro" com o aluguel anotado para janeiro) */
  const mesDaIA = useMemo(
    () => ({
      renda: T.M.renda,
      sobra: T.sobra,
      tipos: T.tipos,
      /* outro mês: o nome com o ano, que vai também no pedido ao chat ("janeiro de 2027") */
      ...(k === agora ? { sobraMensal: Math.min(T.sobra, totalDoMes(d, somarMeses(k, 1), euU, hoje, vista).sobra) } : { nome: `${nomeMes(k)} de ${k.slice(0, 4)}` }),
    }),
    [T, d, k, agora, euU, hoje, vista],
  );
  // as atrasadas de meses antes do aberto seguem em todo mês do atual em diante, até serem pagas ou deixadas (Gus 04/11)
  const velhas = useMemo(() => (k >= agora ? atrasadas(d, hoje, euU, vista, k) : []), [d, k, agora, hoje, euU, vista]);
  // a ordem que a pessoa escolheu (arrastando em "Ordenar"); sem ordem, a do vencimento
  const abertas0 = useMemo(() => aPagarDoMes(d, M, euU, hoje), [d, M, euU, hoje]);
  const { ordenar } = ordem;
  const abertas = useMemo(() => ordenar(abertas0.map(x => ({ ...x, id: x.c.id }))), [abertas0, ordenar]);
  const falta = faltaPagar(abertas, velhas, M.carroPrev);
  // o limite é da casa (households.money_plan): conta tudo o que saiu no tipo, como o aviso do Novo gasto
  // num bolso criado, os limites são os do plano do bolso (pockets.plan, v174)
  const { cfg: cfgBolso } = useBolsos();
  const planoAt = doBolso ? (cfgBolso(bolso)?.plan ?? null) : dados.planoDinheiro;
  const planoMes = useMemo(() => (k === agora ? planoDoMes(d, planoAt, k, euU, hoje, 'tudo') : null), [d, planoAt, k, agora, euU, hoje]);
  const lims = useMemo(() => planoMes?.lims ?? [], [planoMes]);
  const levarParaPlanilha = useLevarParaPlanilha(d, k, vista);
  /* o mês que fechou (dia 1 a 3): o que saiu, a renda, o mês antes dele e os limites que passaram */
  const antes = somarMeses(agora, -1);
  const [fechouVisto, setFechouVisto] = useState<boolean | null>(null);
  useEffect(() => {
    ler<boolean>(`homya-mes-fechou-${antes}`, false).then(setFechouVisto);
  }, [antes]);
  const esconderFechou = () => {
    setFechouVisto(true);
    gravar(`homya-mes-fechou-${antes}`, true);
  };
  const fechou = useMemo(() => {
    if (fechouVisto !== false || gratis) return null;
    const A = totalDoMes(d, antes, euU, hoje, vista, true);
    const passaram = planoDoMes(d, planoAt, antes, euU, hoje, 'tudo').lims.filter(x => x.v > x.L).map(x => nomeNoPlano(x.c));
    return mesQueFechou({ hoje, saiu: A.saiu, renda: A.M.renda, sobra: A.sobra, saiuAntes: totalDoMes(d, somarMeses(antes, -1), euU, hoje, vista, true).saiu, passaram, nomeMes: nomeMes(antes) });
  }, [fechouVisto, gratis, d, antes, euU, hoje, vista, planoAt]);
  /* "Parece repetido" (DEC-M-224): o gasto anotado à mão que é a mesma compra do mercado somava duas vezes; um de cada vez */
  const repetido = useMemo(() => (k === agora && !dep ? (gastosRepetidos(d.gastos, d.idas, euU, hoje, outraCompra)[0] ?? null) : null), [d.gastos, d.idas, euU, hoje, outraCompra, k, agora, dep]);
  const eAMesma = () => {
    if (!repetido) return;
    aviso('Gasto tirado: a compra do mercado já conta', { desfazer: excluirGasto(repetido.gasto) });
  };
  const eOutra = () => {
    if (!repetido) return;
    const xs = [...outraCompra, repetido.gasto.id].slice(-50);
    setOutraCompra(xs);
    gravar(chaveOutra, xs);
  };
  const assin = useMemo(() => (k === agora && vista !== 'casa' && !dep ? assinaturasNosGastos(d.gastos, d.contas, euU, k, fora) : []), [d.gastos, d.contas, euU, k, agora, vista, dep, fora]);
  /* casa nova (nenhuma conta e sem renda): a capa leva a Montar o seu mês, em etapas, no lugar de Informar a renda */
  const comecar = !dep && k === agora && !dados.contas.length && !M.renda;
  const passou = k < agora,
    mes = nomeMes(k);
  const dividas = useMemo(() => (varios && vista !== 'eu' && k <= agora ? quemDeve(d, k, hoje) : []), [d, k, hoje, varios, vista, agora]);
  const minhasDividas = dividas.filter(x => x.de === eu || x.para === eu);
  const carro0 = carroDe(dados.carros),
    carro = carro0 && (vista === 'tudo' || (vista === 'eu') === !!carro0.private) ? carro0 : null;

  const aPagar: Linha[] = [...velhas.map(x => ({ c: x.c, k: x.k, a: x.a, falta: x.falta })), ...abertas];
  const pagas: Linha[] = ordem.ordenar(pagasDoMes(d, M, euU, hoje).map(x => ({ ...x, id: x.c.id })));
  /* as compras do mês lidas pela nota fiscal, junto das pagas (Gus 21/12/2026, print 4-problema-nota) */
  const notas = useMemo(() => notasDoMes(d, k, vista, euU), [d, k, vista, euU]);
  // sem nada a pagar, a lista abre nas pagas
  const mostrarPagas = pagas.length > 0 && (verPagas || (!aPagar.length && !M.carroVenc.length));
  const paraOrdenar = ordem.ordenar(M.lista).map(c => ({ id: c.id, titulo: c.title }));
  const minhaRenda = dados.rendas.find(r => r.user_id === eu);
  // o que você disse que põe na casa (com a renda "só eu"): na Casa, a sua linha da renda diz isso, não a renda inteira
  const meuAporte = Number(d0.aportes.find(a => a.user_id === eu)?.amount) || 0;
  // só você tem renda: a linha já é a sua, sem repetir "a sua" no detalhe
  const soMinhaRenda = !!minhaRenda && Math.abs(M.renda - M.extra - (emReal(minhaRenda.amount, minhaRenda.currency, d.cotacao) ?? -1)) < 0.01;
  const tituloDaRenda = doBolso ? `Renda de ${bolso}` : varios && vista !== 'eu' ? 'Renda da casa' : 'Sua renda';
  const detalheDaRenda = [
                  doBolso
                    ? M.renda - M.extra
                      ? 'todo mês'
                      : 'toque para informar'
                    : minhaRenda && soMinhaRenda
                      ? minhaRenda.shared
                        ? null
                        : 'só você vê'
                      : minhaRenda && !minhaRenda.shared && vista === 'casa' && meuAporte
                        ? `você põe ${brl(meuAporte)}`
                        : minhaRenda
                          ? `a sua: ${minhaRenda.currency && MOEDAS[minhaRenda.currency] ? `${MOEDAS[minhaRenda.currency]} ${Number(minhaRenda.amount).toFixed(2).replace('.', ',')}` : brl(Number(minhaRenda.amount))}${minhaRenda.shared ? '' : ' · só você vê'}`
                          : 'toque para informar',
                  M.xs.length ? `+ ${M.xs.length} ${M.xs.length === 1 ? 'entrada extra' : 'entradas extras'}` : null,
                ]
                  .filter(Boolean)
                  .join(' · ');
  const mesesVelhas = [...new Set(velhas.map(x => nomeMes(x.k)))];
  const rotVelhas = mesesVelhas.length === 1 ? `De ${mesesVelhas[0]}` : 'De meses anteriores';
  const nome = (u: string, cap = false) => (u === eu ? (cap ? 'Você' : 'você') : (dados.membros.find(m => m.user_id === u)?.display_name ?? 'Alguém'));
  const { cores } = useSeda();
  const abrirCriar = useAbrirCriar();
  /* a IA em testes: com a flag, o campo abre o pedido por frase; sem ela, o Criar com os blocos de Finanças */
  const comIA = useIALiberada();
  const guardar = useGuardar(vista);
  const comCasa = varios;
  const moradorDe = (u: string | null | undefined) =>
    comCasa && u && dados.membros.some(m => m.user_id === u)
      ? { iniciais: iniciais(u === eu ? (eus?.display_name ?? 'Você') : nome(u, true)), n: (u === eu ? 1 : 2) as 1 | 2 }
      : undefined;

  /* a conta aberta, quando está a pagar no mês: a janela mostra o círculo de pagar ao lado do nome */
  const contaAPagar = conta?.c ? aPagar.find(x => x.c.id === conta.c!.id) : undefined;
  /* o check: paga num toque quando o valor é certo; senão abre a janela de pagar (ali também "Deixar no mês") */
  const tocarCirculo = (x: Linha) => {
    if (paga(x.p))
      return aviso(`${x.c.title}: pagamento desfeito`, {
        desfazer: despagar(x.p!),
      });
    // a atrasada de outro mês abre a janela de pagar, que tem o "Deixar no mês" (a conta fixa que não vai ser paga)
    if (!pagaNumToque(x.c, x.a) || x.p || x.k !== k) return setPagar({ c: x.c, k: x.k });
    aviso(`${x.c.title}: paga`, { desfazer: pagarMes(x.c, x.k, x.a.v) });
  };
  const linha = (x: Linha) => {
    const l = linhaDaConta(x.c, x.k, x.a, x.p, hoje, euU, dados.membros);
    // na dividida (e na sua parte da casa, em "Seu"), o que falta pagar dela
    const parte = !x.p && x.falta != null && (ehDividida(x.c) || ('daCasa' in x && x.daCasa));
    // sem a cotação do dia, a conta em dólar ou euro mostra o valor na moeda dela (e fica fora do total até a cotação chegar)
    const semCotacao = x.a.nada && x.a.moeda && x.c.currency && MOEDAS[x.c.currency];
    const valor = x.p ? brl(Number(x.p.amount)) : semCotacao ? brl(fixoEm(x.c, x.k)).replace('R$', MOEDAS[x.c.currency!]) : x.a.nada ? 'sem valor' : `${x.a.est ? '~' : ''}${brl(parte ? x.falta! : x.a.v)}`;
    const col = colunaDaConta(vencimento(x.c, x.k));
    const quem = x.p ? x.p.paid_by : x.c.assigned_to && !x.c.private ? x.c.assigned_to : null;
    return (
      <LinhaAgenda
        key={`${x.c.id}${x.k}`}
        semana={col.semana}
        dia={col.dia}
        categoria={corDoTipo(x.c.category)}
        nome={x.c.title}
        detalhe={[valor, ...(semCotacao ? [l.detalhe[0], 'fora do total: sem internet'] : l.detalhe)].join(' · ')}
        morador={moradorDe(quem)}
        feito={paga(x.p)}
        /* a pagar: "Paguei" na própria linha (redesenho de 10/12/2026); a paga mantém o check, que desfaz */
        acao={dep || paga(x.p) ? undefined : { titulo: 'Paguei', aoTocar: () => tocarCirculo(x), rotulo: `Paguei ${x.c.title}` }}
        aoMarcar={dep ? undefined : () => tocarCirculo(x)}
        aoTocar={() => router.push({ pathname: '/conta/[id]', params: { id: x.c.id, mes: x.k } })}
        rotuloTocar={`Abrir ${x.c.title}`}
      />
    );
  };

  /* o gasto do carro que vence no mês (troca de óleo, revisão): o check e a linha abrem "Marcar como feita" */
  const linhaCarro = ({ it, vence }: { it: ItemCarro; vence: string }) => {
    const v = valorDoItem(it);
    const quando = vence < hoje ? textoVenceu(vence, hoje) : vence === hoje ? 'vence hoje' : vence === somarDias(hoje, 1) ? 'vence amanhã' : `vence dia ${+vence.slice(8)}`;
    const col = colunaDaConta(vence);
    return (
      <LinhaAgenda
        key={it.id}
        semana={col.semana}
        dia={col.dia}
        categoria="cat-transporte"
        nome={it.title}
        detalhe={[v ? `~${brl(v)}` : '', quando, carro?.name ?? 'Carro'].filter(Boolean).join(' · ')}
        feito={false}
        aoMarcar={() => setCarroItem(it)}
        aoTocar={() => setCarroItem(it)}
        rotuloTocar={`Abrir ${it.title}`}
      />
    );
  };

  /* Acertar: copia a chave Pix de quem recebe e pergunta se pagou (acertar e acertook do homya.app) */
  const tocarAcertar = async (id: string, para: string) => {
    const chave = dados.membros.find(m => m.user_id === para)?.pix;
    let copiou = false;
    if (chave)
      try {
        await Clipboard.setStringAsync(chave);
        copiou = true;
      } catch {
        copiou = false;
      }
    setAcerto({ id, copiou });
  };
  const anotarAcerto = (u: string, v: number, recebi: boolean) => {
    setAcerto(null);
    aviso(recebi ? `Acerto anotado: ${nome(u)} te pagou ${brl(v)}` : `Acerto anotado: você pagou ${brl(v)} a ${nome(u)}`, { desfazer: acertar(u, v, recebi) });
  };
  const linhaDivida = (x: { de: string; para: string; v: number }, i: number) => {
    const id = `${x.de === eu ? x.para : x.de}|${x.v}`;
    const outro = x.de === eu ? x.para : x.de;
    const m = moradorDe(outro);
    const chave = dados.membros.find(mm => mm.user_id === x.para)?.pix;
    const perguntando = acerto?.id === id;
    const la = linhaDoAcerto(x.de, x.para, eu, u => nome(u, true), brl(x.v), mes);
    return (
      <View key={id}>
        {i ? <DivisorSeda /> : null}
        {/* a linha do acerto (DEC-M-187): quem deve e quanto, a quem e o mês; a ação numa pílula na linha, sem botão preto */}
        <View style={s.divida}>
          {m ? (
            <View style={[s.morador, { backgroundColor: cores[m.n === 1 ? 'morador-1' : 'morador-2'] }]}>
              <Text style={[s.moradorTexto, { color: cores[m.n === 1 ? 'morador-1-texto' : 'morador-2-texto'] }]}>{m.iniciais}</Text>
            </View>
          ) : null}
          <View style={s.flex}>
            <Text style={[s.dividaTexto, { color: cores.texto }]}>{la.titulo}</Text>
            <Text style={[s.dividaDetalhe, { color: cores['texto-suave'] }]}>{la.detalhe}</Text>
          </View>
          {perguntando || dep ? null : x.de === eu ? (
            <BotaoPilula titulo="Acertar" rotulo={chave ? `Acertar ${brl(x.v)} com Pix: copia a chave de ${nome(x.para)}` : `Acertar ${brl(x.v)} com ${nome(x.para)}`} aoTocar={() => tocarAcertar(id, x.para)} />
          ) : x.para === eu ? (
            <BotaoPilula titulo="Recebi" rotulo={`Recebi ${brl(x.v)} de ${nome(x.de)}`} aoTocar={() => anotarAcerto(x.de, x.v, true)} />
          ) : null}
        </View>
        {perguntando ? (
          <View style={s.pergunta}>
            <Text style={[s.detalhe, { color: cores.texto }]}>{acerto.copiou ? `Chave Pix de ${nome(x.para)} copiada. Pagou ${brl(x.v)}?` : `Pagou ${brl(x.v)} para ${nome(x.para)}?`}</Text>
            {!acerto.copiou ? <Text style={[s.detalhe, { color: cores['texto-suave'] }]}>{chave ? `Chave: ${chave}` : `${nome(x.para, true)} não pôs a chave Pix no Homya.`}</Text> : null}
            <View style={s.botoes}>
              <BotaoPilula titulo="Paguei" aoTocar={() => anotarAcerto(x.para, x.v, false)} />
              <BotaoPilula titulo="Ainda não" aoTocar={() => setAcerto(null)} />
            </View>
          </View>
        ) : null}
      </View>
    );
  };

  /* o cartão do mês: o número que decide (quanto falta pagar), a pílula, as pagas e, embaixo, o que saiu e a sobra */
  const atrasou = velhas.length + abertas.filter(x => linhaDaConta(x.c, x.k, x.a, undefined, hoje, euU, dados.membros).estado === 'atrasado').length;
  /* o gasto do carro que vence no mês (troca de óleo, revisão) entra no "Falta pagar" e na lista; entra também na contagem e na pílula,
     senão o cartão dizia "tudo pago" com R$ 280 faltando (varredura de UX, Gus 11/12/2026) */
  const doCarro = M.carroVenc.length;
  /* a deixada sem pagar segue na lista do mês, mas não conta como a pagar (nem na pílula, nem nas barras) */
  const naoDeixadas = abertas.filter(x => !deixada(x.p));
  const cm = cartaoDoMes({ mes, ultimoDia: diasNoMes(k), passou, abertas: naoDeixadas.length + velhas.length + doCarro, atrasadas: atrasou, pagas: pagas.length, semValor: falta.semValor });
  const abrindoContas = carregando && !dados.contas.length;
  const primeira = aPagar[0]?.c.title ?? null;
  /* as frases do campo da IA seguem o que já existe: com a conta de luz, pergunta dela; sem renda, ensina a contar */
  const temLuz = dados.contas.some(c => c.active && /^luz\b|energia/i.test(c.title));
  const sugestoes = useMemo(() => sugestoesDoDinheiro({ conta: primeira, acerto: varios, temLuz, temRenda: M.renda > 0 }), [primeira, varios, temLuz, M.renda]);
  const titulo = k.slice(0, 4) === agora.slice(0, 4) ? Maiuscula(mes) : `${Maiuscula(mes)} ${k.slice(0, 4)}`;
  const abrirAnalises = noPlus('As análises dos gastos ficam no Homya Plus.', () => router.navigate({ pathname: '/analises', params: { k, vista, ...(bolso != null ? { bolso } : {}) } }));
  const abrirPlano = noPlus('O plano do mês e os limites ficam no Homya Plus.', () => router.navigate({ pathname: '/plano', params: { k, vista, ...(doBolso ? { bolso: bolso! } : {}) } }));
  const ultimos = useMemo(() => [...M.gs].sort((a, b) => (b.day + (b.created_at ?? '')).localeCompare(a.day + (a.created_at ?? ''))).slice(0, 3), [M.gs]);
  const saiu = passou ? T.saiu : saiuReal;
  /* o redesenho de 10/12/2026: o número principal, a pílula, as dívidas do cartão e "Para onde foi" */
  const abertasTodas = naoDeixadas.length + velhas.length + doCarro;
  /* as barras do cartão contam contas, não reais: uma por conta do mês (DEC-M-120) */
  const nContas = pagas.length + abertasTodas;
  const contasPagasTexto = nContas ? `${pagas.length} de ${nContas} ${nContas === 1 ? 'conta paga' : 'contas pagas'}` : fraseDasPagas(cm.pagas, cm.total, null);
  const diasQueVencem = [...naoDeixadas.map(x => +vencimento(x.c, x.k).slice(8, 10)), ...M.carroVenc.map(x => +x.vence.slice(8, 10))];
  const ultimoVencimento = diasQueVencem.length ? Math.max(...diasQueVencem) : null;
  const destaque = destaqueDoMes({ mes, passou, falta: falta.v, abertas: abertasTodas, sobra: T.sobra, renda: M.renda });
  const pilula = pilulaDoMes({ abertas: abertasTodas, atrasadas: atrasou, ultimoVencimento, passou, total: cm.total });
  const [verAcerto, setVerAcerto] = useState(false);
  const [grupoMais, setGrupoMais] = useState<null | 'extrato' | 'plano' | 'dividas' | 'ajuda'>(null);
  /* fecha a janela do grupo e abre o que foi tocado */
  const doGrupo = (f: () => void) => () => (setGrupoMais(null), f());
  /* Finanças completa (Gus 12/12/2026): as dívidas com juros e a rota, a reserva e os objetivos viram portas; "Seu caminho" diz a etapa */
  const { dividas: dividasRota } = useDividas();
  const { coach } = useCoach();
  const calendario = useCalendario();
  const rota = useMemo(() => {
    if (!dividasRota.length) return null;
    return simular(dividasRota, porMesDaRota(dividasRota, coach.porMes), coach.ordem === 'menor' ? 'menor' : 'juros');
  }, [dividasRota, coach.porMes, coach.ordem]);
  const totalDividas = dividasRota.reduce((t, x) => t + x.saldo, 0);
  const livre = rota?.meses ? mesLivreCurto(agora, rota.meses + (coach.pausa === agora ? 1 : 0)) : null;
  const juntar = guardar.lista.filter(g => g.kind === 'save');
  const reserva = juntar.find(g => ehReserva(g.title));
  const outroObjetivo = juntar.map(g => ({ g, P: guardar.prog(g) })).filter(x => x !== null && !ehReserva(x.g.title) && x.P.resta > 0).sort((a, b) => b.P.pct - a.P.pct)[0];
  const foco = rota ? dividasRota.find(x => x.id === rota.ordem[0]) : null;
  const caminho = caminhoDe({
    divida: foco && rota ? { nome: foco.nome, parcela: rota.primeiro[foco.id] ?? foco.minimo, dia: foco.dia, livre } : null,
    reserva: reserva ? { tem: guardar.prog(reserva).tem } : null,
    contasDoMes: M.contas,
    temPlano: !!dados.planoDinheiro?.l && Object.keys(dados.planoDinheiro.l).length > 0,
    objetivo: outroObjetivo ? { nome: outroObjetivo.g.title, falta: outroObjetivo.P.resta } : null,
  });
  /* a porta Objetivos: a reserva em % (ou o objetivo com alvo mais adiantado) */
  const portaObjetivo = (() => {
    const g = (reserva && guardar.prog(reserva).alvo ? reserva : null) ?? juntar.filter(x => guardar.prog(x).alvo).sort((a, b) => guardar.prog(b).pct - guardar.prog(a).pct)[0];
    if (!g) return null;
    return { pct: Math.floor(Math.min(1, guardar.prog(g).pct) * 100), nome: ehReserva(g.title) ? 'reserva' : g.title.split(' ')[0].toLowerCase() };
  })();
  const abrirCaminho = () => (caminho.etapa === 1 ? router.push('/financas/dividas') : caminho.etapa === 3 ? abrirPlano() : router.push('/financas/objetivos'));
  /* Seu próximo passo (DEC-M-188): um cartão só, com o próximo passo (a parcela, os limites, o check-up, depois o caminho) */
  const parcelaFoco = foco && rota ? (rota.primeiro[foco.id] ?? foco.minimo) : 0;
  /* o que já foi pago da parcela neste mês: o "Paguei" da dívida e os pagamentos da conta ligada (o Feito abre o Pagar), um só quando é o mesmo */
  const gFoco = foco ? dados.objetivos.find(o => o.id === foco.id) : null;
  const pagoNoMes = gFoco
    ? historico(gFoco, dados.lancamentos, guardar.pagamentos)
        .filter(v => !v.repetida && v.dia.slice(0, 7) === agora.slice(0, 7))
        .reduce((t, v) => t + v.v, 0)
    : 0;
  const passo = proximoPasso({
    divida: foco && rota ? { nome: foco.nome, parcela: parcelaFoco, dia: foco.dia, livre } : null,
    reserva: reserva ? { tem: guardar.prog(reserva).tem } : null,
    contasDoMes: M.contas,
    temPlano: !!dados.planoDinheiro?.l && Object.keys(dados.planoDinheiro.l).length > 0,
    objetivo: outroObjetivo ? { nome: outroObjetivo.g.title, falta: outroObjetivo.P.resta } : null,
    temRenda: M.renda > 0,
    temLimites: lims.length > 0,
    fezCheckup: !!lerCheckup(coach.checkup),
    parcelaPaga: parcelaFoco > 0 && pagoNoMes >= parcelaFoco - 0.005,
  });
  /* o Feito da parcela: anota o pagamento na dívida (com Desfazer); a dívida ligada a uma conta paga pela conta, para não contar duas vezes */
  const fazerPasso = () => {
    if (passo.acao === 'limites') return router.push('/financas/limites');
    if (passo.acao === 'checkup') return router.push('/financas/checkup');
    if (passo.acao === 'caminho') return abrirCaminho();
    if (!foco) return;
    const conta = foco.g.bill_id ? dados.contas.find(c => c.id === foco.g.bill_id) : undefined;
    if (conta) return setPagar({ c: conta, k: agora });
    aviso(`${foco.nome}: ${brl(parcelaFoco)} anotado`, { desfazer: lancar(foco.g, parcelaFoco, hoje) });
  };


  /* o acerto do mês (quem deve a quem). Quando há um acerto seu, ele pede ação e sobe para logo abaixo do cartão, no lugar de
     "Precisa de atenção" (Marcel 21/12/2026, DEC-M-222); sem acerto seu, fica embaixo, onde sempre esteve */
  const temAcerto = varios && vista !== 'eu' && k <= agora && !gratis && (dividas.length || verAcerto);
  const acertoSobe = temAcerto && minhasDividas.length > 0;
  const blocoAcerto = () => (
    <CartaoVidro>
      <Text style={[s.rotulo, { color: cores['texto-suave'] }]}>Acerto do mês</Text>
      <View style={s.acerto}>
        {/* à vista só o acerto que é seu; os dos outros, a nota, o mercado e o Pix em "Ver todos os acertos" (DEC-M-120) */}
        {(verTodosAcertos ? dividas : minhasDividas).length ? (
          (verTodosAcertos ? dividas : minhasDividas).map(linhaDivida)
        ) : (
          <View style={s.valorLinha}>
            {/* sem acerto seu, mas com acerto entre outros moradores: não dizer que ninguém deve */}
            <Text style={[s.valor, { color: cores.texto }]}>{dividas.length ? 'Nada seu para acertar' : 'Ninguém deve nada'}</Text>
            <Pilula tom="ok">em dia</Pilula>
          </View>
        )}
      </View>
      {!verTodosAcertos ? (
        <LinhaRecolhida
          titulo={dividas.length > minhasDividas.length ? `Ver todos os acertos · ${dividas.length}` : 'Ver todos os acertos'}
          aberta={false}
          aoTocar={() => setVerTodosAcertos(true)}
        />
      ) : null}
      {verTodosAcertos ? (
      <Text style={[s.mini, s.notaAcerto, { color: cores['texto-suave'] }]}>
        {`Contas e gastos divididos dos últimos 12 meses${d.dividirMercado ? ' e o mercado' : ''}, menos o que vocês já acertaram.`}
      </Text>
      ) : null}
      {dep || !verTodosAcertos ? null : (
        <>
          <DivisorSeda />
          <LinhaSeda
            icone={ShoppingCart}
            titulo="Dividir o mercado"
            detalhe="em partes iguais, pago por quem anotou"
            fim={
              <ChaveSeda
                ligado={d.dividirMercado}
                rotulo="Dividir o mercado"
                aoMudar={on => aviso(on ? 'O mercado entra no acerto, em partes iguais entre os responsáveis' : 'O mercado saiu do acerto', { desfazer: dividirMercado(on) })}
              />
            }
          />
          <LinhaSeda icone={Wallet} titulo="Sua chave Pix" valor={eus?.pix ? 'Salva' : 'Nenhuma'} tomValor="texto-suave" aoTocar={() => setPix(true)} />
        </>
      )}
      {verTodosAcertos ? <LinhaRecolhida titulo="Esconder" aberta aoTocar={() => setVerTodosAcertos(false)} /> : null}
    </CartaoVidro>
  );

  return (
    <TelaSeda
      contexto={titulo}
      titulo="Finanças"
      aoTocarTitulo={k === agora ? undefined : { rotulo: 'Voltar ao mês de hoje', aoTocar: () => setK(agora) }}
      ia={{ sugestoes, aba: 'financas', dica: 'Peça ou anote um gasto…', aoTocar: () => (comIA ? (pedirFocoNoChat(), router.push('/pedir')) : abrirCriar(secaoDaAba('dinheiro'))), aoFalar: comIA ? () => (pedirFalaNoChat(), router.push('/pedir')) : undefined }}
      /* Pessoal · Casa · os bolsos criados (Empresa…) · Tudo, em abas sublinhadas (o padrão de filtro da Seda, Gus 04/12/2026) */
      abas={
        filtros.length > 2 ? (
          <AlvoPasseio nome="financas.abas">
          <AbasSeda
            rotulo="O que mostrar"
            opcoes={filtros}
            valor={filtro}
            aoMudar={mudarFiltro}
            mais={dep ? undefined : { rotulo: 'Novo bolso', aoTocar: () => (cheio('bolsos') ? planos.abrir(fraseDoLimite('bolsos')) : setNovoBolso(true)) }}
            acao={bolsos.length ? { titulo: 'Bolsos', aoTocar: () => router.navigate('/financas/bolsos'), rotulo: 'Cuidar dos bolsos' } : undefined}
          />
          </AlvoPasseio>
        ) : undefined
      }
      aoLadoDoTitulo={
        <AlvoPasseio nome="financas.setas">
        <View style={s.setas}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Mês anterior"
            onPress={() => setK(somarMeses(k, -1))}
            style={[s.seta, { borderColor: cores.borda }]}>
            {/* os meses de antes são da Finanças básica, também no Grátis (DEC-M-216) */}
            <ChevronLeft color={cores.texto} size={tam(20)} strokeWidth={2} />
          </Pressable>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Próximo mês"
            disabled={k >= somarMeses(agora, 12)}
            onPress={() => setK(somarMeses(k, 1))}
            style={[s.seta, { borderColor: cores.borda }]}>
            <ChevronRight color={cores.texto} size={tam(20)} strokeWidth={2} />
          </Pressable>
        </View>
        </AlvoPasseio>
      }>
      <GuiaDaAba aba="dinheiro" controle={guia} />

      {/* trocar a vista ou o mês: o que vem abaixo entra num fade curto */}
      <Troca chave={`${k}-${filtro}`}>
        <View style={s.blocos}>
          {/* 1. O cartão do mês (redesenho aprovado pelo Gus em 10/12/2026, print 4-financas-v3): "Falta pagar" é o número principal
              (vira "Vai sobrar" quando tudo está pago), a barra do que já foi pago, Já pago e Vai sobrar logo abaixo e, dentro do
              cartão, até 3 dívidas com a parcela, quanto falta e a barrinha */}
          <AlvoPasseio nome="financas.principal">
          <CartaoVidro>
            <View style={s.linhaTopo}>
              <Text style={[s.rotulo, s.flex, { color: cores['texto-suave'] }]}>{abrindoContas ? 'Abrindo as contas…' : destaque.rotulo}</Text>
              {/* o selo só quando algo atrasou (DEC-M-120): o quanto falta e até quando já estão no cartão e na lista logo abaixo */}
              {pilula && pilula.tom === 'erro' ? <Pilula tom={pilula.tom}>{pilula.texto}</Pilula> : null}
            </View>
            <Text style={[s.numero, { color: destaque.negativo ? cores.erro : cores.texto }]} accessibilityLiveRegion="polite">
              {!destaque.sobra && falta.est ? '~' : ''}
              {brl(destaque.v)}
            </Text>
            {cm.total && nContas ? (
              <>
                {/* barras alternadas, uma por conta (DEC-M-120, Gus 12/12/2026); o nome do que falta está na lista logo abaixo */}
                <View style={s.barraSeg} accessibilityRole="progressbar" accessibilityLabel={contasPagasTexto} accessibilityValue={{ min: 0, max: nContas, now: pagas.length }}>
                  {segmentos(pagas.length, nContas, 14).map((cheio, i) => (
                    <View key={i} style={[s.segmento, { backgroundColor: cheio ? cores.ok : cores.barra }]} />
                  ))}
                </View>
                <Text style={[s.contagem, { color: cores['texto-suave'] }]}>{contasPagasTexto}</Text>
              </>
            ) : null}
            {M.renda || M.lista.length || T.saiu ? (
              <View style={s.resumo}>
                {/* "Já pago" saiu do cartão (DEC-M-120): está em "Pra onde foi"; sem renda ele continua, porque é o único número */}
                {!M.renda ? (
                  <Pressable style={s.resumoLinha} accessibilityRole="button" accessibilityLabel={`Já pago: ${brl(saiu)}. Ver para onde foi`} onPress={abrirAnalises}>
                    <Text style={[s.resumoNome, { color: cores['texto-suave'] }]}>{passou ? `Saiu em ${mes}` : 'Já pago'}</Text>
                    <Text style={[s.resumoValor, { color: cores.texto }]}>{brl(saiu)}</Text>
                  </Pressable>
                ) : null}
                {M.renda ? (
                  destaque.sobra ? (
                    <View style={s.resumoLinha}>
                      <Text style={[s.resumoNome, { color: cores['texto-suave'] }]}>{passou ? 'Ficou sem pagar' : 'Falta pagar'}</Text>
                      <Text style={[s.resumoValor, { color: cores.texto }]}>{brl(falta.v)}</Text>
                    </View>
                  ) : (
                    /* o toque mostra como foi calculado (a linha "Ver como foi calculado" saiu, DEC-M-120) */
                    <Pressable style={s.resumoLinha} accessibilityRole="button" accessibilityLabel={`${T.sobra >= 0 ? 'Vai sobrar' : 'Vai faltar'} ${brl(Math.abs(T.sobra))}. Ver como foi calculado`} onPress={() => setSobra(true)}>
                      <Text style={[s.resumoNome, { color: cores['texto-suave'] }]}>{passou ? (T.sobra >= 0 ? 'Sobrou' : 'Faltou') : T.sobra >= 0 ? 'Vai sobrar no fim do mês' : 'Vai faltar no fim do mês'}</Text>
                      <Text style={[s.resumoValor, { color: T.sobra < 0 ? cores.erro : cores.ok }]}>{brl(Math.abs(T.sobra))}</Text>
                    </Pressable>
                  )
                ) : (
                  <View style={s.resumoLinha}>
                    <Text style={[s.resumoNome, { color: cores['texto-suave'] }]}>Contas do mês</Text>
                    <Text style={[s.resumoValor, { color: cores.texto }]}>{brl(M.contas)}</Text>
                  </View>
                )}
              </View>
            ) : null}
            {!M.renda && !dep ? (
              <View style={s.renda}>
                <Text style={[s.detalhe, { color: cores['texto-suave'] }]}>
                  {comecar
                    ? 'Em 5 passos: renda, contas do mês e quanto gastar no mercado. No fim, o Homya mostra quanto deve sobrar.'
                    : passou
                      ? `Preencha ${mes}: o que entrou, os gastos e as contas ficam nesse mês, para comparar nas Análises.`
                      : 'Com a renda, o Homya mostra quanto vai sobrar no fim do mês.'}
                </Text>
                <AlvoPasseio nome={comecar ? 'financas.montar' : undefined}>
                <View style={s.botoes}>
                  <BotaoSeda
                    titulo={comecar ? 'Montar o seu mês' : passou ? `Quanto entrou em ${mes}` : doBolso ? 'Informar a renda do bolso' : 'Informar a renda'}
                    onPress={() => (comecar ? setMontar(true) : abrirRenda())}
                  />
                </View>
                </AlvoPasseio>
              </View>
            ) : null}
            {!dep && !abrindoContas && !doBolso && !passou ? (
              <LinhaSeda icone={CalendarDays} titulo="Quanto vai sobrar?" detalhe="Previsão pessoal por data" {...selo} aoTocar={noPlus('A previsão do que vai sobrar fica no Homya Plus.', () => abrirPrevisao(true))} />
            ) : null}
          </CartaoVidro>
          </AlvoPasseio>

          {/* 2. A pagar: o que venceu primeiro, depois pelo vencimento (ou na ordem escolhida em "Ordem das contas"), com o
              "Paguei" na própria linha; as pagas a um toque, nas fichas do alto */}
          {/* o acerto que é seu pede ação: logo abaixo do cartão (DEC-M-222) */}
          {acertoSobe ? blocoAcerto() : null}
          {/* a Mya numa linha logo abaixo do cartão principal, com a melhor ideia da tela inteira: uma só por aba (DEC-M-222) */}
          {comIA ? <CartaoSugestaoIA tela="financas" mes={mesDaIA} jeito="pergunta" todos /> : null}
          {/* precisa de atenção: o gasto que parece a compra do mercado (DEC-M-224, prévia p3 da revisão, ok do Gus 22/12/2026) */}
          {repetido ? (
            <CartaoVidro>
              <Text style={[s.rotulo, { color: cores.alerta }]}>Parece repetido</Text>
              <Text style={[s.caminhoTitulo, { color: cores.texto }]}>
                {`O gasto "${repetido.gasto.title}" é a compra ${repetido.compra.store ? `do ${repetido.compra.store} ` : ''}${quandoFoiACompra(String(repetido.compra.purchased_on), hoje)} (${brl(Number(repetido.compra.total))})?`}
              </Text>
              <Text style={[s.detalhe, { color: cores['texto-suave'] }]}>Se for a mesma, o gasto sai e a compra fica, com os itens. Se for outra, as duas contam no mês.</Text>
              <View style={s.botoes}>
                <BotaoPilula titulo="É a mesma" rotulo={`É a mesma compra: tirar o gasto ${repetido.gasto.title}`} aoTocar={eAMesma} />
                <BotaoPilula titulo="É outra compra" rotulo="É outra compra: as duas contam" aoTocar={eOutra} />
              </View>
            </CartaoVidro>
          ) : null}
          {ordenando && paraOrdenar.length > 1 ? (
            <SecaoSeda titulo="Ordem das contas" acao={{ titulo: 'Pronto', aoTocar: () => setOrdenando(false) }} nota="Arraste pela alça para pôr as contas na sua ordem. Vale para todos os meses e só para você.">
              <CartaoVidro solido>
                <ListaOrdenar itens={paraOrdenar} aoMudar={ids => ordem.gravar(ids, id => dados.contas.some(c => c.id === id))} />
              </CartaoVidro>
            </SecaoSeda>
          ) : aPagar.length || M.carroVenc.length || pagas.length || notas.length ? (
            <SecaoSeda
              titulo="Contas a pagar"
              acao={dep ? undefined : { titulo: 'Nova conta ›', aoTocar: () => setConta({ c: null }), rotulo: 'Nova conta' }}>
              {/* logo abaixo do cartão principal (Gus 12/12/2026 18:43Z: "muito longe pro usuário achar as contas que faltam pagar");
                  as pagas recolhidas numa linha no fim, a um toque (DEC-M-120); sem nada a pagar, elas já aparecem */}
              <>
                  {velhas.length ? (
                    <>
                      <Text style={[s.grupo, { color: cores['texto-suave'] }]}>{`${rotVelhas} · ${velhas.length}`}</Text>
                      {aPagar.slice(0, velhas.length).map(linha)}
                      <Text style={[s.grupo, { color: cores['texto-suave'] }]}>{`De ${mes} · ${aPagar.length - velhas.length + M.carroVenc.length}`}</Text>
                    </>
                  ) : null}
                  {/* o gasto do carro entra no meio das contas, pelo dia em que vence (antes ficava sempre no fim: dia 27 depois do 28) */}
                  {(() => {
                    const carros = [...M.carroVenc].sort((a, b) => a.vence.localeCompare(b.vence));
                    const out: ReactNode[] = [];
                    for (const x of aPagar.slice(velhas.length)) {
                      const v = vencimento(x.c, x.k);
                      while (carros.length && carros[0].vence < v) out.push(linhaCarro(carros.shift()!));
                      out.push(linha(x));
                    }
                    return [...out, ...carros.map(linhaCarro)];
                  })()}
                  {!aPagar.length && !M.carroVenc.length ? <Text style={[s.vazio, { color: cores['texto-suave'] }]}>{`Tudo pago em ${mes}.`}</Text> : null}
                  {pagas.length + notas.length && (aPagar.length || M.carroVenc.length) ? (
                    <LinhaRecolhida titulo={pagas.length + notas.length === 1 ? '1 paga' : `${pagas.length + notas.length} pagas`} aberta={verPagas} aoTocar={() => setVerPagas(v => !v)} rotulo={`${pagas.length + notas.length} pagas em ${mes}. ${verPagas ? 'Esconder' : 'Mostrar'}`} />
                  ) : null}
                  {mostrarPagas || (notas.length && (verPagas || (!aPagar.length && !M.carroVenc.length))) ? (
                    <>
                      {pagas.map(linha)}
                      {notas.map(n => {
                        const col = colunaDaConta(String(n.purchased_on).slice(0, 10));
                        return (
                          <LinhaAgenda
                            key={`nota:${n.id}`}
                            semana={col.semana}
                            dia={col.dia}
                            categoria={corDoTipo('Mercado')}
                            nome={n.store || 'Compra'}
                            detalhe={[brl(Number(n.total)), `nota fiscal · ${n.item_count === 1 ? '1 item' : `${n.item_count} itens`}`].join(' · ')}
                            morador={moradorDe(n.created_by)}
                            feito
                            aoTocar={() => router.push({ pathname: '/compras/compra/[id]', params: { id: n.id } })}
                            rotuloTocar={`Abrir a compra ${n.store || ''} com os itens`}
                          />
                        );
                      })}
                    </>
                  ) : null}
              </>
            </SecaoSeda>
          ) : !carregando ? (
            <SecaoSeda titulo="Contas a pagar" acao={dep ? undefined : { titulo: 'Nova conta ›', aoTocar: () => setConta({ c: null }), rotulo: 'Nova conta' }}>
              <Text style={[s.vazio, { color: cores['texto-suave'] }]}>Nenhuma conta no mês. Toque numa para cadastrar: ela se repete todo mês e o Homya avisa antes de vencer.</Text>
              {!dep ? (
                <FichasSeda rotulo="Contas mais comuns" opcoes={CONTAS_COMECO.map(t => [t, t] as [string, string])} icones={Object.fromEntries(CONTAS_COMECO.map(t => [t, Mais]))} valor={null} aoMudar={t => setConta({ c: null, inicial: { titulo: t, valor: null } })} />
              ) : null}
            </SecaoSeda>
          ) : null}


          {/* 1b. O mês fechou: do dia 1 ao 3, o resumo do mês que passou (Gus 06/12/2026); "Ver o resumo do mês" abre o Resumo só, o X esconde */}
          {fechou && k === agora ? (
            <CartaoVidro>
              <View style={s.valorLinha}>
                <Text style={[s.limiteNome, s.flex, { color: cores.texto }]} accessibilityRole="header">
                  {fechou.titulo}
                </Text>
                <Pressable accessibilityRole="button" accessibilityLabel="Esconder o resumo" onPress={esconderFechou} style={s.fechar}>
                  <X color={cores['texto-suave']} size={tam(18)} strokeWidth={2} />
                </Pressable>
              </View>
              {fechou.linhas.map(l => (
                <Text key={l} style={[s.detalhe, { color: cores['texto-suave'] }]}>
                  {l}
                </Text>
              ))}
              <View style={s.botoes}>
                {/* a virada do mês (lote 3, tela c4): como os limites fecharam e os sugeridos para o mês novo */}
                {/* em pílulas: o botão preto da aba é o do cartão do mês (um por tela, DEC-M-187) */}
                {lims.length ? <BotaoPilula titulo={`Preparar ${nomeMes(agora)}`} aoTocar={() => router.push('/financas/virada')} /> : null}
                {/* a porta de Finanças para o Resumo só (DEC-M-190): o mês que fechou, já na parte de Finanças */}
                <BotaoPilula titulo="Ver o resumo do mês" aoTocar={() => router.push({ pathname: '/resumo', params: { tipo: 'mes', de: somarMeses(agora, -1), parte: 'financas' } })} />
              </View>
            </CartaoVidro>
          ) : null}

          {/* 1c. Seu próximo passo (peças iguais, Gus 14/12/2026, DEC-M-188, print 5 aprovado): no lugar de "Seu caminho", do "Montar os
              limites" e do check-up soltos, um cartão só com o próximo passo; os outros esperam a vez. As ações em pílulas, sem botão preto */}
          {k === agora && !dep && !gratis && (M.lista.length || M.renda || dividasRota.length) ? (
            <CartaoVidro>
              <Text style={[s.rotulo, { color: cores['texto-suave'] }]}>{`Seu próximo passo · ${passo.etapa} de 4`}</Text>
              <Text style={[s.caminhoTitulo, { color: cores.texto }]}>{passo.titulo}</Text>
              <Text style={[s.detalhe, { color: cores['texto-suave'] }]}>{passo.detalhe}</Text>
              <View style={s.botoes}>
                <BotaoPilula titulo={passo.botao} rotulo={`${passo.botao}: ${passo.titulo}`} aoTocar={fazerPasso} />
                <BotaoPilula titulo="Ver o caminho" rotulo={`Ver o caminho: etapa ${caminho.etapa} de 4, ${caminho.titulo}`} aoTocar={abrirCaminho} />
              </View>
            </CartaoVidro>
          ) : null}
          {/* 1c'. Seu plano (Gus 12/12/2026 13:19Z: "uma estrutura de finanças pra eu seguir e ver pra onde está indo cada área com o
              salário atual"; 13:20Z: reformular o início "pra deixar mais segmentado com o plano"): as 3 partes da renda com o que já
              vai em cada uma e as áreas com quanto ainda dá; sem limites, o convite para montar */}
          {/* num bolso criado (Empresa…), o plano dele segue em Plano do mês: aqui só o da casa, que é o que a tela de limites grava */}
          {/* sem limites, "Montar os limites" é um passo do cartão Seu próximo passo (DEC-M-188) */}
          {!dep && !gratis && !doBolso && k === agora && planoMes && M.renda > 0 && lims.length ? (
            (
              <CartaoVidro>
                <Pressable accessibilityRole="button" accessibilityLabel="Seu plano do mês. Ajustar os limites" onPress={() => router.push('/financas/limites')}>
                  <View style={s.linhaTopo}>
                    <Text style={[s.rotulo, s.flex, { color: cores['texto-suave'] }]}>{semPlano(planoAt) ? 'Seus limites' : `Seu plano · ${planoMes.cfg.p.join('/')}`}</Text>
                    <Text style={[s.verTodasTexto, { color: cores.texto }]}>ajustar ›</Text>
                  </View>
                </Pressable>
                {!semPlano(planoAt) ? (
                  <View style={s.partes}>
                    {planoMes.gs.map(g => (
                      <View key={g.g} style={s.parte}>
                        <Text style={[s.detalhe, { color: cores['texto-suave'] }]} numberOfLines={1}>
                          {g.nome}
                        </Text>
                        <BarraSeda parte={g.alvo > 0 ? g.v / g.alvo : 0} tom={g.g === 's' ? 'ok' : g.v > g.alvo ? 'erro' : g.v > g.alvo * 0.85 ? 'alerta' : 'ok'} rotulo={`${g.nome}: ${brl(g.v)} de ${brl(g.alvo)}`} />
                        <Text style={[s.parteValor, { color: cores.texto }]} numberOfLines={1}>
                          {brl(g.v).replace(/,\d\d$/, '')}
                        </Text>
                        <Text style={[s.parteDe, { color: cores['texto-suave'] }]} numberOfLines={1}>{`de ${brl(g.alvo).replace(/,\d\d$/, '')}`}</Text>
                      </View>
                    ))}
                  </View>
                ) : null}
                {[...lims]
                  .sort((a, b) => a.sobra / a.L - b.sobra / b.L)
                  .slice(0, 4)
                  .map(x => (
                    <View key={x.c}>
                      <DivisorSeda />
                      <LinhaSeda
                        titulo={Maiuscula(nomeNoPlano(x.c))}
                        detalhe={`limite de ${brl(x.L)}`}
                        valor={limiteTxt(x, brl)}
                        tomValor={x.sobra < 0 ? 'erro' : x.sobra < x.L * 0.2 ? 'alerta' : undefined}
                        aoTocar={() => router.push('/financas/limites')}
                      />
                    </View>
                  ))}
              </CartaoVidro>
            )
          ) : null}
          {!dep ? (
            <CartaoVidro>
              {/* "O mês" saiu (repetia o cartão e a lista de contas) e as frases de baixo também: nome e número (DEC-M-120) */}
              <LinhaPorta
                faixa="cat-limpeza"
                titulo="Para onde foi"
                detalhe={saiu ? undefined : 'os gastos por tipo'}
                valor={saiu ? brl(saiu) : undefined}
                aoTocar={abrirAnalises}
              />
              {/* Dívidas e Objetivos viraram uma linha de Mais de Finanças (DEC-M-188): a parcela do mês está em Seu próximo passo */}
            </CartaoVidro>
          ) : null}
          {/* 4. O que se repete todo mês nos seus gastos e ainda não é conta: virar conta põe no Hoje e no que falta pagar */}
          {assin.length ? (
            <SecaoSeda titulo="Todo mês nos seus gastos" nota="Toque para virar conta: o Homya avisa antes de vencer e conta no que falta pagar.">
              <CartaoVidro>
                {assin.map((a, i) => (
                  <View key={a.chave}>
                    {i ? <DivisorSeda /> : null}
                    <LinhaSeda
                      icone={Repeat}
                      titulo={a.titulo}
                      detalhe={`${a.meses.length} meses seguidos · dia ${a.dia}`}
                      valor={brl(a.valor)}
                      aoTocar={() => setConta({ c: null, inicial: { titulo: a.titulo, valor: a.valor, dia: a.dia } })}
                      rotulo={`Virar conta: ${a.titulo}, ${brl(a.valor)} por mês`}
                      fim={
                        <Pressable
                          accessibilityRole="button"
                          accessibilityLabel={`${a.titulo} não é conta`}
                          onPress={() => (setFora([...fora, a.chave]), gravar(chaveFora, [...fora, a.chave]))}
                          style={s.naoE}>
                          <X color={cores['texto-suave']} size={tam(18)} strokeWidth={2} />
                        </Pressable>
                      }
                    />
                  </View>
                ))}
              </CartaoVidro>
            </SecaoSeda>
          ) : null}

          {/* 3. O acerto do mês: quem deve a quem (contas e gastos divididos, e o mercado se a casa ligou). Fora do foco (Gus
              10/12/2026): aparece aqui só quando alguém deve; senão abre por "Acerto da casa", em Mais de Finanças */}
          {/* no Grátis, o acerto, para onde foi, os últimos gastos e os limites ficam no cartão do resultado (estratégia do Plus, Gus 05/12/2026) */}
          {temAcerto && !acertoSobe ? blocoAcerto() : null}

          {/* 7. Mais de Finanças em 5 linhas (peças iguais, Gus 14/12/2026, DEC-M-188, print 5 aprovado; eram 7): a renda entra no Plano
              do mês; o check-up, o imprevisto, o banco e a planilha (e a ordem das contas e o acerto) em "Ajuda com as contas". Nada saiu
              do app: as que juntam mais de uma coisa abrem uma janela curta com as opções (grupoMais). Os bolsos seguem no alto, nas abas */}
          <SecaoSeda titulo="Mais de Finanças">
            <CartaoVidro>
              <LinhaSeda icone={ReceiptText} titulo="Gastos e análises" aoTocar={() => setGrupoMais('extrato')} />
              <DivisorSeda />
              <LinhaSeda
                icone={Target}
                titulo="Plano do mês"
                detalhe={dep ? undefined : 'renda e limites'}
                valor={M.renda ? brl(Math.round(M.renda * 100) / 100) : undefined}
                aoTocar={() => (dep ? abrirRenda() : setGrupoMais('plano'))}
              />
              {!dep ? (
                <>
                  <DivisorSeda />
                  <LinhaSeda
                    icone={CreditCard}
                    titulo="Dívidas e objetivos"
                    valor={totalDividas ? brl(totalDividas) : portaObjetivo ? `${portaObjetivo.pct}%` : undefined}
                    tomValor="texto-suave"
                    aoTocar={() => setGrupoMais('dividas')}
                  />
                </>
              ) : null}
              {!dep && k === agora && (M.lista.length || M.renda) ? (
                <>
                  <DivisorSeda />
                  <LinhaSeda
                    icone={CalendarDays}
                    titulo="Calendário do dinheiro"
                    detalhe={calendario.aperta ? `dia ${+calendario.aperta.dia.slice(8)} aperta` : undefined}
                    tomValor={calendario.aperta ? 'alerta' : undefined}
                    valor={calendario.aperta ? 'atenção' : undefined}
                    aoTocar={() => router.push('/financas/calendario')}
                  />
                </>
              ) : null}
              <DivisorSeda />
              <LinhaSeda icone={LifeBuoy} titulo="Ajuda com as contas" detalhe={dep ? 'banco e planilha' : 'check-up, imprevisto, banco e planilha'} aoTocar={() => setGrupoMais('ajuda')} />
            </CartaoVidro>
          </SecaoSeda>

        </View>
      </Troca>
      <JanelaBanco aberta={banco} mes={k} vista={vista} aoFechar={() => setBanco(false)} />
      {/* as janelas curtas de "Mais de Finanças" (cada uma junta o que era 2 ou 3 linhas) */}
      <JanelaSeda
        aberta={!!grupoMais}
        titulo={grupoMais === 'extrato' ? 'Gastos e análises' : grupoMais === 'plano' ? 'Plano do mês' : grupoMais === 'dividas' ? 'Dívidas e objetivos' : 'Ajuda com as contas'}
        aoFechar={() => setGrupoMais(null)}>
        <CartaoVidro solido>
          {grupoMais === 'extrato' ? (
            <>
              <LinhaSeda icone={ReceiptText} titulo="Gastos" detalhe={ultimos[0] ? `último: ${ultimos[0].title}, ${quandoFoi(ultimos[0].day, hoje)}` : 'tudo o que entrou e saiu'} aoTocar={doGrupo(() => abrirGastos())} />
              <DivisorSeda />
              <LinhaSeda icone={ChartPie} titulo="Análises" detalhe="os meses e o ano, comparados" aoTocar={doGrupo(abrirAnalises)} />
            </>
          ) : grupoMais === 'plano' ? (
            <>
              <LinhaSeda icone={Target} titulo="Plano do mês" detalhe="as partes da renda e os limites" {...selo} aoTocar={doGrupo(abrirPlano)} />
              <DivisorSeda />
              <LinhaSeda icone={Wallet} titulo={tituloDaRenda} detalhe={doBolso ? detalheDaRenda : 'as fontes, os dias e as partes'} valor={M.renda ? brl(Math.round(M.renda * 100) / 100) : undefined} aoTocar={doGrupo(abrirRenda)} />
              <DivisorSeda />
              <LinhaSeda icone={Coins} titulo="Nova entrada" detalhe="freela, venda, presente" aoTocar={doGrupo(() => setEntrada({ x: null }))} />
            </>
          ) : grupoMais === 'dividas' ? (
            <>
              <LinhaSeda icone={CreditCard} titulo="Dívidas" detalhe={dividasRota.length ? (livre ? `livre em ${livre}` : undefined) : 'anotar e ver quando acaba'} valor={totalDividas ? brl(totalDividas) : undefined} {...selo} aoTocar={doGrupo(noPlus('As dívidas e quando acabam ficam no Homya Plus.', () => router.push('/financas/dividas')))} />
              <DivisorSeda />
              <LinhaSeda icone={PiggyBank} titulo="Objetivos" detalhe={juntar.length ? undefined : 'reserva, viagem'} valor={portaObjetivo ? `${portaObjetivo.pct}%` : undefined} {...selo} aoTocar={doGrupo(noPlus('Os objetivos ficam no Homya Plus.', () => router.push('/financas/objetivos')))} />
            </>
          ) : (
            <>
              {!dep && k === agora && (M.lista.length || M.renda || dividasRota.length) ? (
                <>
                  {/* o check-up do dinheiro (lote 2): só no Plus (Gus 10:43Z) */}
                  <LinhaSeda
                    icone={Stethoscope}
                    titulo={lerCheckup(coach.checkup) ? 'Seu check-up' : 'Check-up do dinheiro'}
                    detalhe={lerCheckup(coach.checkup) ? undefined : '5 perguntas, 2 minutos'}
                    {...selo}
                    aoTocar={doGrupo(noPlus('O check-up do dinheiro fica no Homya Plus.', () => router.push('/financas/checkup')))}
                  />
                  <DivisorSeda />
                </>
              ) : null}
              {!dep && k === agora && (M.lista.length || M.renda) ? (
                <>
                  <LinhaSeda icone={Zap} titulo="Aconteceu um imprevisto" detalhe="o que mudar no mês para caber" {...selo} aoTocar={doGrupo(noPlus('O que mudar num imprevisto fica no Homya Plus.', () => router.push('/financas/imprevisto')))} />
                  <DivisorSeda />
                </>
              ) : null}
              {varios && vista !== 'eu' && k <= agora && !dividas.length ? (
                <>
                  <LinhaSeda icone={Users} titulo="Acerto da casa" detalhe={verAcerto ? 'aberto na aba' : 'ninguém deve nada'} aoTocar={doGrupo(() => setVerAcerto(v => !v))} />
                  <DivisorSeda />
                </>
              ) : null}
              {k === agora ? (
                <>
                  <LinhaSeda icone={Landmark} titulo="Conferir com o banco" detalhe="o que o Homya espera contra o saldo do banco" {...selo} aoTocar={doGrupo(noPlus('Conferir com o banco fica no Homya Plus.', () => setBanco(true)))} />
                  <DivisorSeda />
                </>
              ) : null}
              {!dep ? (
                <>
                  <LinhaSeda icone={ClipboardPaste} titulo="Colar o extrato" detalhe="as linhas copiadas do banco viram gastos de uma vez" {...selo} aoTocar={doGrupo(noPlus('Colar o extrato fica no Homya Plus.', () => setColar(true)))} />
                  <DivisorSeda />
                </>
              ) : null}
              <LinhaSeda icone={FileSpreadsheet} titulo="Levar para a planilha" detalhe={`${Maiuscula(mes)} num arquivo do Excel ou do Google Planilhas`} {...selo} aoTocar={doGrupo(noPlus('Levar para a planilha fica no Homya Plus.', levarParaPlanilha))} />
              {M.lista.length > 1 ? (
                <>
                  <DivisorSeda />
                  <LinhaSeda icone={ArrowUpDown} titulo="Ordem das contas" detalhe="arrastar para a sua ordem" aoTocar={doGrupo(() => setOrdenando(true))} />
                </>
              ) : null}
            </>
          )}
        </CartaoVidro>
      </JanelaSeda>
      <JanelaColarExtrato aberta={colar} bolso={bolso} vista={vista} aoFechar={() => setColar(false)} />

      <JanelaConta
        aberta={!!conta}
        conta={conta?.c ?? null}
        inicial={conta && !conta.c && bolso != null ? { titulo: '', valor: null, ...conta.inicial, bolso } : conta?.inicial}
        mes={k}
        aoFechar={() => setConta(null)}
        aoPagar={contaAPagar && !paga(contaAPagar.p) ? () => tocarCirculo(contaAPagar) : undefined}
      />
      <JanelaPagar alvo={pagar} aoFechar={() => setPagar(null)} aoAbrirConta={c => router.push({ pathname: '/conta/[id]', params: { id: c.id } })} />
      <JanelaGastos aberta={novoGasto} mes={k} novo bolso={bolso} aoFechar={() => setNovoGasto(false)} />
      <JanelaNovoBolso aberta={novoBolso} bolsos={bolsos} aoFechar={() => setNovoBolso(false)} aoCriar={b => (setNovoBolso(false), mudarFiltro(`b:${b}`), aviso(`Bolso ${b} criado`))} />
      <JanelaRenda aberta={renda} mes={k} aoFechar={() => setRenda(false)} />
      <JanelaRendaDoBolso bolso={doBolso ? bolso : null} aberta={rendaBolso} aoFechar={() => setRendaBolso(false)} />
      {planos.janela}
      <MontarMes aberta={montar} mes={agora} aoFechar={() => setMontar(false)} aoSalvo={setK} />
      <JanelaPrevisao key={`${casaId}-${eu}-${hoje}`} aberta={previsaoAberta} aoFechar={() => abrirPrevisao(false)} />
      <JanelaSobra aberta={sobra} mes={k} vista={vista} aoFechar={() => setSobra(false)} aoExtrato={() => (setSobra(false), abrirGastos())} />
      <JanelaEntrada alvo={entrada} mes={k} vista={vista} bolso={bolso} aoFechar={() => setEntrada(null)} />
      <JanelaPix aberta={pix} aoFechar={() => setPix(false)} />
      <JanelaCarroFeito item={carroItem} aoFechar={() => setCarroItem(null)} />
      <JanelaObjetivo alvo={objetivo} vista={vista} aoFechar={() => setObjetivo(null)} />
    </TelaSeda>
  );
}

const s = StyleSheet.create({
  blocos: { gap: ESPACO_SEDA[4] },
  setas: { flexDirection: 'row', gap: ESPACO_SEDA[2] },
  seta: { width: 44, height: 44, borderRadius: tam(22), borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  linhaTopo: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  partes: { flexDirection: 'row', gap: ESPACO_SEDA[3], marginTop: ESPACO_SEDA[3], marginBottom: ESPACO_SEDA[2] },
  parte: { flex: 1, gap: ESPACO_SEDA[1] },
  parteValor: { fontSize: tam(15), fontFamily: FONTE.media },
  parteDe: { fontSize: tam(13), fontFamily: FONTE.regular },
  rotulo: ROTULO_DO_CARTAO,
  barraSeg: { flexDirection: 'row', gap: tam(3), marginTop: ESPACO_SEDA[4] },
  barraInteira: { marginTop: ESPACO_SEDA[4] },
  resumo: { marginTop: ESPACO_SEDA[3] },
  resumoLinha: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', minHeight: tam(34) },
  resumoNome: { fontSize: tam(16), fontFamily: FONTE.regular },
  resumoValor: { fontSize: tam(16), fontFamily: FONTE.media, fontVariant: ['tabular-nums'] },
  dividasTopo: { marginTop: ESPACO_SEDA[3] },
  semMargem: { marginTop: 0 },
  verTodas: { minHeight: ESPACO_SEDA.toque, justifyContent: 'center' },
  verTodasTexto: { fontSize: tam(15), fontFamily: FONTE.regular },
  ondeLinha: { flexDirection: 'row', alignItems: 'center', gap: ESPACO_SEDA[3], minHeight: ESPACO_SEDA.toque },
  ondeNome: { width: tam(96), fontSize: tam(15), fontFamily: FONTE.regular },
  ondeBarra: { flex: 1, height: tam(8), borderRadius: tam(4), overflow: 'hidden' },
  ondeCheia: { height: tam(8), borderRadius: tam(4) },
  ondeValor: { minWidth: tam(64), textAlign: 'right', fontSize: tam(15), fontFamily: FONTE.regular, fontVariant: ['tabular-nums'] },
  valorLinha: { flexDirection: 'row', alignItems: 'center', gap: ESPACO_SEDA[2], flexWrap: 'wrap' },
  numero: { ...NUMERO_DO_CARTAO, marginTop: ESPACO_SEDA[2] },
  barra: { flexDirection: 'row', gap: tam(3), marginTop: ESPACO_SEDA[4] },
  segmento: { flex: 1, height: tam(6), borderRadius: tam(3) },
  contagem: { fontSize: tam(14), fontFamily: FONTE.regular, marginTop: ESPACO_SEDA[2], fontVariant: ['tabular-nums'] },
  divisor: { height: StyleSheet.hairlineWidth, marginTop: ESPACO_SEDA[4] },
  colunas: { flexDirection: 'row', gap: ESPACO_SEDA[4], marginTop: ESPACO_SEDA[4] },
  coluna: { flex: 1, minHeight: ESPACO_SEDA.toque },
  pequeno: { fontSize: tam(14), fontFamily: FONTE.regular },
  valor: { fontSize: tam(18), fontFamily: FONTE.regular, fontVariant: ['tabular-nums'], marginTop: tam(4) },
  mini: { fontSize: tam(13), fontFamily: FONTE.regular, marginTop: tam(2) },
  miniBaixo: { marginTop: ESPACO_SEDA[2] },
  detalhe: { fontSize: tam(15), lineHeight: tam(21), fontFamily: FONTE.regular },
  renda: { marginTop: ESPACO_SEDA[4], gap: ESPACO_SEDA[3] },
  quitar: { flexDirection: 'row', alignItems: 'center', gap: ESPACO_SEDA[3], marginTop: ESPACO_SEDA[4], minHeight: ESPACO_SEDA.toque },
  quitarIcone: { width: tam(40), height: tam(40), borderRadius: tam(12), alignItems: 'center', justifyContent: 'center' },
  botoes: { flexDirection: 'row', gap: ESPACO_SEDA[2], marginTop: ESPACO_SEDA[3] },
  flex: { flex: 1 },
  fechar: { minWidth: ESPACO_SEDA.toque, minHeight: ESPACO_SEDA.toque, alignItems: 'flex-end', justifyContent: 'center' },
  acerto: { marginTop: ESPACO_SEDA[3] },
  divida: { flexDirection: 'row', alignItems: 'center', gap: ESPACO_SEDA[3], minHeight: ESPACO_SEDA.toque },
  dividaTexto: { flex: 1, fontSize: tam(17), fontFamily: FONTE.regular },
  dividaDetalhe: { fontSize: tam(14), fontFamily: FONTE.regular, marginTop: tam(2) },
  morador: { width: tam(32), height: tam(32), borderRadius: tam(16), alignItems: 'center', justifyContent: 'center' },
  moradorTexto: { fontSize: tam(12), fontFamily: FONTE.forte },
  pergunta: { gap: tam(4), marginTop: ESPACO_SEDA[2] },
  notaAcerto: { marginTop: ESPACO_SEDA[3], lineHeight: tam(18) },
  grupo: { fontSize: tam(12), letterSpacing: tam(1.6), fontFamily: FONTE.regular, marginTop: ESPACO_SEDA[2], marginBottom: tam(2) },
  vazio: { fontSize: tam(15), lineHeight: tam(21), fontFamily: FONTE.regular, paddingVertical: ESPACO_SEDA[2] },
  limiteMais: { marginTop: ESPACO_SEDA[4] },
  limiteNome: { flex: 1, fontSize: tam(16), fontFamily: FONTE.media },
  limiteBarra: { marginTop: ESPACO_SEDA[2] },
  valorLista: { fontSize: tam(16), fontFamily: FONTE.regular, fontVariant: ['tabular-nums'] },
  barraFundo: { height: tam(6), borderRadius: tam(3), overflow: 'hidden' },
  barraCheia: { height: tam(6), borderRadius: tam(3) },
  caminhoTitulo: { fontSize: tam(17), fontFamily: FONTE.media, marginTop: ESPACO_SEDA[3] },
  naoE: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center', marginRight: -tam(10) },
});
