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
import { GuiaDaAba, useGuiaDaAba } from '@/components/previas/GuiasSeda';
import { MontarMes } from '@/components/dinheiro/MontarMes';
import { useEffect, useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import * as Clipboard from 'expo-clipboard';
import { ChartPie, ChevronLeft, ChevronRight, ClipboardPaste, Coins, CreditCard, FileSpreadsheet, Landmark, Lock, Plus as Mais, ReceiptText, Repeat, ShoppingCart, Wallet, X } from 'lucide-react-native';

import { useAbrirCriar } from '@/components/CriarJanela';
import { JanelaObjetivo, useGuardar } from '@/components/dinheiro/Guardar';
import { JanelaCarroFeito, JanelaConta, JanelaEntrada, JanelaGastos, JanelaPagar, JanelaPix, JanelaRenda } from '@/components/dinheiro/Janelas';
import { AbasSeda, BarraSeda, BotaoSeda, ChaveSeda, CartaoVidro, DivisorSeda, FichasSeda, LinhaAgenda, LinhaSeda, ListaOrdenar, Pilula, SecaoSeda, Troca, useAviso } from '@/components/ui';
import { CartaoSugestaoIA } from '@/components/seda/CartaoSugestaoIA';
import { TelaSeda } from '@/components/ui/TelaSeda';
import { TelaFinancasNoPlus } from '@/components/dinheiro/FinancasNoPlus';
import { JanelaBanco } from '@/components/dinheiro/Banco';
import { JanelaColarExtrato, useLevarParaPlanilha } from '@/components/dinheiro/Planilha';
import { JanelaSobra } from '@/components/dinheiro/Sobra';
import { JanelaNovoBolso, JanelaRendaDoBolso, useFiltroDeBolso } from '@/components/dinheiro/Bolso';
import { assinaturasNosGastos } from '@/dados/regras/assinaturas';
import { nomeNoPlano } from '@/components/dinheiro/Plano';
import { gravar, ler } from '@/lib/guardado';
import { useJanelaPlanos, useTravas } from '@/components/eu/Plus';
import { usePerfil } from '@/dados/perfil';
import { useBolsos } from '@/dados/bolsos';
import { fraseDoLimite } from '@/dados/regras/planos';
import { useDadosDinheiro, useDinheiro } from '@/dados/dinheiro';
import { useDados } from '@/dados/dados';
import { dividaDoTopo } from '@/dados/regras/guardar';
import { useIALiberada } from '@/dados/homya2';
import { useOrdem } from '@/dados/ordem';
import { carroDe, valorDoItem, type ItemCarro } from '@/dados/regras/carro';
import { BOLSO_PESSOAL, aPagarDoMes, atrasadas, ehDividida, emReal, faltaPagar, fixoEm, linhaDaConta, MOEDAS, paga, pagaNumToque, pagasDoMes, quemDeve, totalDoMes, marcaDoBolso, type Extra, type Valor } from '@/dados/regras/dinheiro';
import { planoDoMes } from '@/dados/regras/plano';
import { textoVenceu, vencimento, type Conta, type Pagamento } from '@/dados/regras/hoje';
import { corDoTipo, mesNumaTela, mesQueFechou, cartaoDoMes, colunaDaConta, fraseDoAcerto, quandoFoi, sugestoesDoDinheiro } from '@/dados/regras/dinheiroSeda';
import { segmentos } from '@/dados/regras/hojeSeda';
import { secaoDaAba } from '@/dados/regras/busca';
import { brl, diasNoMes, hojeStr, mesChave, nomeMes, somarDias, somarMeses } from '@/lib/datas';
import { useSeda } from '@/tema/TemaProvider';
import { ESPACO_SEDA } from '@/tema/seda';
import { FONTE } from '@/tema/tokens';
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
  const { pagarMes, despagar, acertar, dividirMercado } = useDinheiro();
  const aviso = useAviso();
  const router = useRouter();
  const hoje = hojeStr(),
    agora = mesChave();
  const [k0, setK] = useState(agora);
  /* no Grátis, os meses de antes de histDesde ficam no Homya Plus (o dado continua guardado) */
  const { histDesde, gratis } = useTravas();
  const k = histDesde && k0 < histDesde ? histDesde : k0;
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
  const [sobra, setSobra] = useState(false);
  const [verPagas, setVerPagas] = useState(false);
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
  const { d, vista, bolso, bolsos, filtros, filtro, mudar: mudarBolsoAberto } = useFiltroDeBolso(d0, euU, varios, k, hoje, 'eu');
  const mudarFiltro = (v: string) => (mudarBolsoAberto(v), setAcerto(null));
  // num bolso criado (Empresa…), a renda é a do bolso (pockets.income, v174), não a sua
  const doBolso = bolso != null && bolso !== BOLSO_PESSOAL;
  const [rendaBolso, setRendaBolso] = useState(false);
  const abrirRenda = () => (doBolso ? setRendaBolso(true) : setRenda(true));
  // no Grátis, só Pessoal e Casa: o + abre o Plus (Gus 02/11)
  const { cheio } = usePerfil();
  const planos = useJanelaPlanos();
  const eus = dados.membros.find(m => m.user_id === eu),
    dep = eus?.role === 'dependent';

  const T = useMemo(() => totalDoMes(d, k, euU, hoje, vista), [d, k, euU, hoje, vista]);
  // o que já saiu de verdade (o mesmo das Análises, Gus 22/11: o alto de Finanças não dizia quanto saiu, só o previsto)
  const saiuReal = useMemo(() => totalDoMes(d, k, euU, hoje, vista, true).saiu, [d, k, euU, hoje, vista]);
  const M = T.M;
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
  const lims = useMemo(() => (k === agora ? planoDoMes(d, planoAt, k, euU, hoje, 'tudo').lims : []), [d, planoAt, k, agora, euU, hoje]);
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
    if (fechouVisto !== false || histDesde) return null;
    const A = totalDoMes(d, antes, euU, hoje, vista, true);
    const passaram = planoDoMes(d, planoAt, antes, euU, hoje, 'tudo').lims.filter(x => x.v > x.L).map(x => nomeNoPlano(x.c));
    return mesQueFechou({ hoje, saiu: A.saiu, renda: A.M.renda, saiuAntes: totalDoMes(d, somarMeses(antes, -1), euU, hoje, vista, true).saiu, passaram, nomeMes: nomeMes(antes) });
  }, [fechouVisto, histDesde, d, antes, euU, hoje, vista, planoAt]);
  const mesTela = useMemo(() => mesNumaTela(totalDoMes(d, k, euU, hoje, vista, true).tipos, T.tipos, lims, M.renda), [d, k, euU, hoje, vista, T, lims, M.renda]);
  const assin = useMemo(() => (k === agora && vista !== 'casa' && !dep ? assinaturasNosGastos(d.gastos, d.contas, euU, k, fora) : []), [d.gastos, d.contas, euU, k, agora, vista, dep, fora]);
  /* casa nova (nenhuma conta e sem renda): a capa leva a Montar o seu mês, em etapas, no lugar de Informar a renda */
  const comecar = !dep && k === agora && !dados.contas.length && !M.renda;
  const passou = k < agora,
    mes = nomeMes(k);
  const dividas = useMemo(() => (varios && vista !== 'eu' && k <= agora ? quemDeve(d, k, hoje) : []), [d, k, hoje, varios, vista, agora]);
  const carro0 = carroDe(dados.carros),
    carro = carro0 && (vista === 'tudo' || (vista === 'eu') === !!carro0.private) ? carro0 : null;

  const aPagar: Linha[] = [...velhas.map(x => ({ c: x.c, k: x.k, a: x.a, falta: x.falta })), ...abertas];
  const pagas: Linha[] = ordem.ordenar(pagasDoMes(d, M, euU, hoje).map(x => ({ ...x, id: x.c.id })));
  const paraOrdenar = ordem.ordenar(M.lista).map(c => ({ id: c.id, titulo: c.title }));
  const minhaRenda = dados.rendas.find(r => r.user_id === eu);
  // o que você disse que põe na casa (com a renda "só eu"): na Casa, a sua linha da renda diz isso, não a renda inteira
  const meuAporte = Number(d0.aportes.find(a => a.user_id === eu)?.amount) || 0;
  // só você tem renda: a linha já é a sua, sem repetir "a sua" no detalhe
  const soMinhaRenda = !!minhaRenda && Math.abs(M.renda - M.extra - (emReal(minhaRenda.amount, minhaRenda.currency, d.cotacao) ?? -1)) < 0.01;
  const mesesVelhas = [...new Set(velhas.map(x => nomeMes(x.k)))];
  const rotVelhas = mesesVelhas.length === 1 ? `De ${mesesVelhas[0]}` : 'De meses anteriores';
  const nome = (u: string, cap = false) => (u === eu ? (cap ? 'Você' : 'você') : (dados.membros.find(m => m.user_id === u)?.display_name ?? 'Alguém'));
  const { cores } = useSeda();
  const abrirCriar = useAbrirCriar();
  /* a IA em testes: com a flag, o campo abre o pedido por frase; sem ela, o Criar com os blocos de Finanças */
  const comIA = useIALiberada();
  const guardar = useGuardar(vista);
  /* a dívida mais perto de acabar, numa linha fina no cartão do topo (Gus 10/12/2026, EST-27) */
  const divida = dividaDoTopo(guardar.lista, guardar.prog);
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
    return (
      <View key={id}>
        {i ? <DivisorSeda /> : null}
        <View style={s.divida}>
          {m ? (
            <View style={[s.morador, { backgroundColor: cores[m.n === 1 ? 'morador-1' : 'morador-2'] }]}>
              <Text style={[s.moradorTexto, { color: cores[m.n === 1 ? 'morador-1-texto' : 'morador-2-texto'] }]}>{m.iniciais}</Text>
            </View>
          ) : null}
          <Text style={[s.dividaTexto, { color: cores.texto }]}>{fraseDoAcerto(x.de, x.para, eu, u => nome(u, true))}</Text>
          <Text style={[s.dividaValor, { color: cores.texto }]}>{brl(x.v)}</Text>
        </View>
        {perguntando ? (
          <View style={s.pergunta}>
            <Text style={[s.detalhe, { color: cores.texto }]}>{acerto.copiou ? `Chave Pix de ${nome(x.para)} copiada. Pagou ${brl(x.v)}?` : `Pagou ${brl(x.v)} para ${nome(x.para)}?`}</Text>
            {!acerto.copiou ? <Text style={[s.detalhe, { color: cores['texto-suave'] }]}>{chave ? `Chave: ${chave}` : `${nome(x.para, true)} não pôs a chave Pix no Homya.`}</Text> : null}
            <View style={s.botoes}>
              <BotaoSeda titulo="Paguei" onPress={() => anotarAcerto(x.para, x.v, false)} />
              <BotaoSeda titulo="Ainda não" contorno onPress={() => setAcerto(null)} />
            </View>
          </View>
        ) : dep ? null : x.de === eu ? (
          <View style={s.botoes}>
            <BotaoSeda titulo={chave ? 'Acertar com Pix' : 'Acertar'} onPress={() => tocarAcertar(id, x.para)} />
          </View>
        ) : x.para === eu ? (
          <View style={s.botoes}>
            <BotaoSeda titulo="Recebi" contorno onPress={() => anotarAcerto(x.de, x.v, true)} rotulo={`Recebi ${brl(x.v)} de ${nome(x.de)}`} />
          </View>
        ) : null}
      </View>
    );
  };

  /* o cartão do mês: o número que decide (quanto falta pagar), a pílula, as pagas e, embaixo, o que saiu e a sobra */
  const atrasou = velhas.length + abertas.filter(x => linhaDaConta(x.c, x.k, x.a, undefined, hoje, euU, dados.membros).estado === 'atrasado').length;
  const cm = cartaoDoMes({ mes, ultimoDia: diasNoMes(k), passou, abertas: abertas.length + velhas.length, atrasadas: atrasou, pagas: pagas.length, semValor: falta.semValor });
  const abrindoContas = carregando && !dados.contas.length;
  const primeira = aPagar[0]?.c.title ?? null;
  const sugestoes = useMemo(() => sugestoesDoDinheiro({ conta: primeira, acerto: varios }), [primeira, varios]);
  const titulo = k.slice(0, 4) === agora.slice(0, 4) ? Maiuscula(mes) : `${Maiuscula(mes)} ${k.slice(0, 4)}`;
  const trancado = !!histDesde && k <= histDesde;
  const abrirAnalises = () => router.navigate({ pathname: '/analises', params: { k, vista, ...(bolso != null ? { bolso } : {}) } });
  const abrirPlano = () => router.navigate({ pathname: '/plano', params: { k, vista, ...(doBolso ? { bolso: bolso! } : {}) } });
  /* o tipo tocado em "Para onde foi": a página dele; o mercado e o carro têm a deles; a sua parte da casa troca para a Casa */
  const abrirTipo = (t: string) => {
    if (t === 'Mercado') router.navigate('/historico');
    else if (t === 'Carro') router.navigate('/carro');
    else if (t === 'Sua parte da casa') mudarBolsoAberto('casa');
    else if (t === 'Outros') abrirAnalises();
    else router.push({ pathname: '/financas/categoria/[k]', params: { k: t, mes: k, vista } });
  };
  const ultimos = useMemo(() => [...M.gs].sort((a, b) => (b.day + (b.created_at ?? '')).localeCompare(a.day + (a.created_at ?? ''))).slice(0, 3), [M.gs]);
  const saiu = passou ? T.saiu : saiuReal;

  /* no Grátis, Finanças inteira fica no Plus (Gus, 06/12/2026): a aba mostra a prévia do módulo todo e o teste de 7 dias */
  if (gratis)
    return (
      <TelaFinancasNoPlus contexto={dados.casa.nome ? `Finanças · ${dados.casa.nome}` : 'Finanças'} />
    );

  return (
    <TelaSeda
      ajuda={guia.abrir}
      contexto={dados.casa.nome ? `Finanças · ${dados.casa.nome}` : 'Finanças'}
      titulo={titulo}
      aoTocarTitulo={k === agora ? undefined : { rotulo: 'Voltar ao mês de hoje', aoTocar: () => setK(agora) }}
      ia={{ sugestoes, aoTocar: () => (comIA ? router.push('/pedir') : abrirCriar(secaoDaAba('dinheiro'))) }}
      /* Pessoal · Casa · os bolsos criados (Empresa…) · Tudo, em abas sublinhadas (o padrão de filtro da Seda, Gus 04/12/2026) */
      abas={
        filtros.length > 2 ? (
          <AbasSeda
            rotulo="O que mostrar"
            opcoes={filtros}
            valor={filtro}
            aoMudar={mudarFiltro}
            mais={dep ? undefined : { rotulo: 'Novo bolso', aoTocar: () => (cheio('bolsos') ? planos.abrir(fraseDoLimite('bolsos')) : setNovoBolso(true)) }}
            acao={bolsos.length ? { titulo: 'Bolsos', aoTocar: () => router.navigate('/financas/bolsos'), rotulo: 'Cuidar dos bolsos' } : undefined}
          />
        ) : undefined
      }
      aoLadoDoTitulo={
        <View style={s.setas}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={trancado ? 'Meses anteriores no Homya Plus' : 'Mês anterior'}
            onPress={() => (trancado ? planos.abrir('Os meses anteriores ficam no Homya Plus.') : setK(somarMeses(k, -1)))}
            style={[s.seta, { borderColor: cores.borda }]}>
            {/* a seta de sempre, com um cadeado pequeno no Grátis (varredura de UX, 06/12/2026: o cadeado sozinho não dizia "mês anterior") */}
            <ChevronLeft color={trancado ? cores['texto-suave'] : cores.texto} size={tam(20)} strokeWidth={2} />
            {trancado ? (
              <View style={[s.cadeado, { backgroundColor: cores.superficie, borderColor: cores.borda }]}>
                <Lock color={cores['texto-suave']} size={tam(10)} strokeWidth={2.4} />
              </View>
            ) : null}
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
      }>
      <GuiaDaAba aba="dinheiro" controle={guia} />

      {/* trocar a vista ou o mês: o que vem abaixo entra num fade curto */}
      <Troca chave={`${k}-${filtro}`}>
        <View style={s.blocos}>
          {/* 0. O mês fechou: do dia 1 ao 3, o resumo do mês que passou (Gus 06/12/2026); "Ver o mês" abre ele, o X esconde */}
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
                <BotaoSeda titulo={`Ver ${nomeMes(somarMeses(agora, -1))}`} contorno onPress={() => setK(somarMeses(agora, -1))} />
              </View>
            </CartaoVidro>
          ) : null}

          {/* 1. O cartão do mês */}
          <CartaoVidro>
            <View style={s.linhaTopo}>
              <Text style={[s.rotulo, { color: cores['texto-suave'] }]} numberOfLines={1}>
                {abrindoContas ? 'ABRINDO AS CONTAS…' : cm.rotulo}
              </Text>
            </View>
            <View style={s.valorLinha}>
              <Text style={[s.numero, { color: cores.texto }]} accessibilityLiveRegion="polite">
                {falta.est ? '~' : ''}
                {brl(falta.v)}
              </Text>
              {cm.pilula ? <Pilula tom={cm.pilula.tom}>{cm.pilula.texto}</Pilula> : null}
            </View>
            {cm.total ? (
              <>
                <View style={s.barra} accessibilityRole="progressbar" accessibilityLabel={cm.contagem} accessibilityValue={{ min: 0, max: cm.total, now: cm.pagas }}>
                  {segmentos(cm.pagas, cm.total, 12).map((cheio, i) => (
                    <View key={i} style={[s.segmento, { backgroundColor: cheio ? cores.ok : cores.barra }]} />
                  ))}
                </View>
                <Text style={[s.contagem, { color: cores['texto-suave'] }]}>{cm.contagem}</Text>
              </>
            ) : null}
            {M.renda || M.lista.length || T.saiu ? (
              <>
                <View style={[s.divisor, { backgroundColor: cores.linha }]} />
                <View style={s.colunas}>
                  <Pressable
                    style={s.coluna}
                    accessibilityRole="button"
                    accessibilityLabel={`${passou ? `Saiu em ${mes}` : 'Saiu até hoje'}: ${brl(saiu)}. Ver para onde foi`}
                    onPress={() => router.navigate({ pathname: '/analises', params: { k, vista, ...(bolso != null ? { bolso } : {}) } })}>
                    <Text style={[s.pequeno, { color: cores['texto-suave'] }]}>{passou ? `Saiu em ${mes}` : 'Saiu até hoje'}</Text>
                    <Text style={[s.valor, { color: cores.texto }]}>{brl(saiu)}</Text>
                    {!passou && T.saiu - saiuReal > 0.004 ? <Text style={[s.mini, { color: cores['texto-suave'] }]}>previsto {brl(T.saiu)}</Text> : null}
                  </Pressable>
                  <Pressable style={s.coluna} accessibilityRole="button" onPress={() => setSobra(true)}>
                    {M.renda ? (
                      <>
                        <Text style={[s.pequeno, { color: cores['texto-suave'] }]}>{passou ? (T.sobra >= 0 ? 'Sobrou' : 'Faltou') : T.sobra >= 0 ? 'Sobra prevista' : 'Falta prevista'}</Text>
                        <Text style={[s.valor, { color: T.sobra < 0 ? cores.erro : cores.texto }]}>{brl(Math.abs(T.sobra))}</Text>
                        <Text style={[s.mini, { color: cores['texto-suave'] }]}>{passou ? `entrou ${brl(M.renda)}` : `de ${brl(M.renda)}`}</Text>
                      </>
                    ) : (
                      <>
                        <Text style={[s.pequeno, { color: cores['texto-suave'] }]}>Contas do mês</Text>
                        <Text style={[s.valor, { color: cores.texto }]}>{brl(M.contas)}</Text>
                        <Text style={[s.mini, { color: cores['texto-suave'] }]}>{brl(M.pago)} pago</Text>
                      </>
                    )}
                  </Pressable>
                </View>
              </>
            ) : null}
            {divida ? (
              <>
                <View style={[s.divisor, { backgroundColor: cores.linha }]} />
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={`Dívida ${divida.titulo}: ${divida.contagem}, ${divida.detalhe}. Abrir`}
                  onPress={() => router.push({ pathname: '/financas/objetivo/[id]', params: { id: divida.id } })}
                  style={({ pressed }) => [s.quitar, pressed && { opacity: 0.7 }]}>
                  <View style={[s.quitarIcone, { backgroundColor: cores.superficie }]}>
                    <CreditCard color={cores.texto} size={tam(20)} strokeWidth={2} />
                  </View>
                  <View style={s.flex}>
                    <View style={s.valorLinha}>
                      <Text style={[s.limiteNome, s.flex, { color: cores.texto }]} numberOfLines={1}>
                        {divida.titulo}
                      </Text>
                      <Text style={[s.mini, { color: cores['texto-suave'] }]}>{divida.contagem}</Text>
                    </View>
                    <View style={s.limiteBarra}>
                      <BarraSeda parte={divida.parte} />
                    </View>
                    <Text style={[s.mini, s.miniBaixo, { color: cores['texto-suave'] }]}>{divida.detalhe}</Text>
                  </View>
                  <ChevronRight color={cores['texto-suave']} size={tam(18)} strokeWidth={2} />
                </Pressable>
              </>
            ) : null}
            {!M.renda && !dep ? (
              <View style={s.renda}>
                <Text style={[s.detalhe, { color: cores['texto-suave'] }]}>
                  {comecar
                    ? 'Em 5 passos: renda, contas do mês e quanto gastar no mercado. No fim, o Homya mostra quanto deve sobrar.'
                    : passou
                      ? `Preencha ${mes}: o que entrou, os gastos e as contas ficam nesse mês, para comparar nas Análises.`
                      : 'Com a renda, o Homya mostra quanto você pode gastar por dia até o fim do mês.'}
                </Text>
                <View style={s.botoes}>
                  <BotaoSeda
                    titulo={comecar ? 'Montar o seu mês' : passou ? `Quanto entrou em ${mes}` : doBolso ? 'Informar a renda do bolso' : 'Informar a renda'}
                    onPress={() => (comecar ? setMontar(true) : abrirRenda())}
                  />
                </View>
              </View>
            ) : null}
          </CartaoVidro>

          {/* 1a. A sugestão da IA logo abaixo do cartão principal (Gus 10/12/2026, EST-31) */}
          {comIA ? <CartaoSugestaoIA tela="financas" /> : null}

          {/* 2. O acerto do mês: quem deve a quem (contas e gastos divididos, e o mercado se a casa ligou) */}
          {/* no Grátis, o acerto, para onde foi, os últimos gastos e os limites ficam no cartão do resultado (estratégia do Plus, Gus 05/12/2026) */}
          {varios && vista !== 'eu' && k <= agora && !gratis ? (
            <CartaoVidro>
              <Text style={[s.rotulo, { color: cores['texto-suave'] }]}>ACERTO DO MÊS</Text>
              <View style={s.acerto}>
                {dividas.length ? (
                  dividas.map(linhaDivida)
                ) : (
                  <View style={s.valorLinha}>
                    <Text style={[s.valor, { color: cores.texto }]}>Ninguém deve nada</Text>
                    <Pilula tom="ok">em dia</Pilula>
                  </View>
                )}
              </View>
              <Text style={[s.mini, s.notaAcerto, { color: cores['texto-suave'] }]}>
                {`Contas e gastos divididos dos últimos 12 meses${d.dividirMercado ? ' e o mercado' : ''}, menos o que vocês já acertaram.`}
              </Text>
              {dep ? null : (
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
            </CartaoVidro>
          ) : null}

          {/* 4. A pagar: o que venceu primeiro, depois pelo vencimento (ou na ordem que a pessoa escolheu em "Ordenar") */}
          {ordenando && paraOrdenar.length > 1 ? (
            <SecaoSeda titulo="Ordem das contas" acao={{ titulo: 'Pronto', aoTocar: () => setOrdenando(false) }} nota="Arraste pela alça para pôr as contas na sua ordem. Vale para todos os meses e só para você.">
              <CartaoVidro solido>
                <ListaOrdenar itens={paraOrdenar} aoMudar={ids => ordem.gravar(ids, id => dados.contas.some(c => c.id === id))} />
              </CartaoVidro>
            </SecaoSeda>
          ) : aPagar.length || M.carroVenc.length ? (
            <SecaoSeda
              titulo={`A pagar · ${aPagar.length + M.carroVenc.length}`}
              acao={M.lista.length > 1 ? { titulo: 'Ordenar', aoTocar: () => setOrdenando(true), rotulo: 'Ordenar as contas' } : dep ? undefined : { titulo: 'Nova conta', aoTocar: () => setConta({ c: null }) }}>
              {velhas.length ? (
                <>
                  <Text style={[s.grupo, { color: cores['texto-suave'] }]}>{`${rotVelhas.toUpperCase()} · ${velhas.length}`}</Text>
                  {aPagar.slice(0, velhas.length).map(linha)}
                  <Text style={[s.grupo, { color: cores['texto-suave'] }]}>{`DE ${mes.toUpperCase()} · ${aPagar.length - velhas.length + M.carroVenc.length}`}</Text>
                </>
              ) : null}
              {M.carroVenc.filter(x => x.vence < hoje).map(linhaCarro)}
              {aPagar.slice(velhas.length).map(linha)}
              {M.carroVenc.filter(x => x.vence >= hoje).map(linhaCarro)}
            </SecaoSeda>
          ) : !carregando ? (
            <SecaoSeda titulo="A pagar" acao={dep ? undefined : { titulo: 'Nova conta', aoTocar: () => setConta({ c: null }) }}>
              <Text style={[s.vazio, { color: cores['texto-suave'] }]}>
                {M.lista.length || pagas.length ? `Tudo pago em ${mes}. As pagas estão no fim da tela.` : 'Nenhuma conta no mês. Toque numa para cadastrar: ela se repete todo mês e o Homya avisa antes de vencer.'}
              </Text>
              {!M.lista.length && !dep ? (
                <FichasSeda rotulo="Contas mais comuns" opcoes={CONTAS_COMECO.map(t => [t, t] as [string, string])} icones={Object.fromEntries(CONTAS_COMECO.map(t => [t, Mais]))} valor={null} aoMudar={t => setConta({ c: null, inicial: { titulo: t, valor: null } })} />
              ) : null}
            </SecaoSeda>
          ) : null}

          {/* 5. O mês numa tela (Finanças à altura do nome, Gus 06/12/2026; no lugar de Para onde foi, Últimos gastos e Limites): cada
              tipo com o que saiu e o previsto, como a planilha do orçamento, e embaixo a sobra prevista. O tipo abre a página dele */}
          {mesTela.linhas.length || !dep ? (
            <SecaoSeda titulo="O mês" acao={{ titulo: 'Plano', aoTocar: abrirPlano, rotulo: 'Abrir o Plano do mês' }}>
              {!mesTela.linhas.length ? (
                <Text style={[s.vazio, { color: cores['texto-suave'] }]}>Anote as contas e os gastos: aqui aparece o mês inteiro, o que saiu e o que ainda vem.</Text>
              ) : (
                <CartaoVidro>
                  <View style={s.valorLinha}>
                    <Text style={[s.mini, { color: cores['texto-suave'] }]}>Tipo</Text>
                    <Text style={[s.mini, { color: cores['texto-suave'] }]}>Saiu de previsto</Text>
                  </View>
                  {mesTela.linhas.map(x => (
                    <Pressable
                      key={x.tipo}
                      style={s.limiteMais}
                      accessibilityRole="button"
                      accessibilityLabel={`${nomeNoPlano(x.tipo)}: saiu ${brl(x.saiu)} de ${brl(x.previsto)} previstos${x.limite ? ', com limite' : ''}`}
                      onPress={() => abrirTipo(x.tipo)}>
                      <View style={s.valorLinha}>
                        <Text style={[s.limiteNome, { color: cores.texto }]}>{nomeNoPlano(x.tipo)}</Text>
                        <Text style={[s.mini, { color: x.tom === 'ok' ? cores.texto : cores[x.tom] }]}>{`${brl(x.saiu)} de ${brl(x.previsto)}${x.limite ? ' · limite' : ''}`}</Text>
                      </View>
                      <View style={s.limiteBarra}>
                        <BarraSeda parte={x.parte} tom={x.tom} />
                      </View>
                    </Pressable>
                  ))}
                  <View style={s.limiteMais}>
                    <DivisorSeda />
                  </View>
                  <View style={[s.valorLinha, s.limiteMais]}>
                    <Text style={[s.limiteNome, { color: cores.texto }]}>Previsto para sair</Text>
                    <Text style={[s.valor, { color: cores.texto }]}>{brl(mesTela.previsto)}</Text>
                  </View>
                  {M.renda ? (
                    <View style={[s.valorLinha, s.limiteMais]}>
                      <Text style={[s.limiteNome, { color: cores.texto }]}>{mesTela.sobra >= 0 ? 'Sobra prevista' : 'Falta no mês'}</Text>
                      <Text style={[s.valor, { color: mesTela.sobra >= 0 ? cores.ok : cores.erro }]}>{brl(Math.abs(mesTela.sobra))}</Text>
                    </View>
                  ) : null}
                </CartaoVidro>
              )}
            </SecaoSeda>
          ) : null}

          {/* 6. O que se repete todo mês nos seus gastos e ainda não é conta: virar conta põe no Hoje e no que falta pagar */}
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

          {/* 7. As contas pagas, recolhidas (Gus 10/11: os gastos moram em Gastos) */}
          {pagas.length ? (
            <SecaoSeda
              titulo={`${aPagar.length ? 'Pagas' : 'Todas pagas'} · ${pagas.length}`}
              acao={aPagar.length ? { titulo: verPagas ? 'Esconder' : 'Ver', aoTocar: () => setVerPagas(!verPagas), rotulo: verPagas ? 'Esconder as contas pagas' : 'Ver as contas pagas' } : undefined}>
              {verPagas || !aPagar.length ? pagas.map(linha) : null}
            </SecaoSeda>
          ) : null}

          {/* 8. O que entrou: a renda e as entradas extras (freela, venda, presente…) */}
          <SecaoSeda titulo="Entrou" acao={dep ? undefined : { titulo: 'Nova entrada', aoTocar: () => setEntrada({ x: null }), rotulo: 'Adicionar entrada' }}>
            <CartaoVidro>
              <LinhaSeda
                icone={Wallet}
                /* no Pessoal, a renda é a sua; "Entra na casa" só na Casa e no Tudo, morando junto (Gus 10/11) */
                titulo={doBolso ? `Renda de ${bolso}` : varios && vista !== 'eu' ? 'Entra na casa' : 'Sua renda'}
                detalhe={
                  doBolso
                    ? M.renda - M.extra
                      ? 'todo mês'
                      : 'toque para informar'
                    : minhaRenda && soMinhaRenda
                      ? minhaRenda.shared
                        ? undefined
                        : 'só você vê'
                      : minhaRenda && !minhaRenda.shared && vista === 'casa' && meuAporte
                        ? `você põe ${brl(meuAporte)}`
                        : minhaRenda
                          ? `a sua: ${minhaRenda.currency && MOEDAS[minhaRenda.currency] ? `${MOEDAS[minhaRenda.currency]} ${Number(minhaRenda.amount).toFixed(2).replace('.', ',')}` : brl(Number(minhaRenda.amount))}${minhaRenda.shared ? '' : ' · só você vê'}`
                          : 'toque para informar'
                }
                valor={M.renda - M.extra ? brl(Math.round((M.renda - M.extra) * 100) / 100) : undefined}
                aoTocar={abrirRenda}
              />
              {M.xs.map(x => {
                const v = emReal(x.amount, x.currency, d.cotacao);
                return (
                  <View key={x.id}>
                    <DivisorSeda />
                    <LinhaSeda
                      icone={Coins}
                      titulo={x.title}
                      detalhe={[x.recurring ? 'todo mês' : 'só este mês', x.private ? marcaDoBolso(x, !varios) : x.user_id !== eu ? nome(x.user_id) : ''].filter(Boolean).join(' · ')}
                      valor={v == null ? `${MOEDAS[x.currency ?? ''] ?? ''} ${Number(x.amount).toFixed(2).replace('.', ',')}` : `+ ${brl(v)}`}
                      tomValor="ok"
                      aoTocar={x.user_id === eu && !dep ? () => setEntrada({ x }) : undefined}
                    />
                  </View>
                );
              })}
            </CartaoVidro>
          </SecaoSeda>

          {/* 9. Guardar e quitar: juntar dinheiro e quitar dívida, com quanto já tem e quanto falta */}
          {guardar.lista.length || !dep ? (
            <SecaoSeda titulo="Guardar e quitar" acao={dep ? undefined : { titulo: 'Novo objetivo', aoTocar: () => setObjetivo({ novo: true }), rotulo: 'Juntar dinheiro' }}>
              {guardar.lista.length ? (
                <CartaoVidro>
                  {guardar.lista.map((g, i) => {
                    const P = guardar.prog(g);
                    return (
                      <View key={g.id} style={i ? s.limiteMais : undefined}>
                        <Pressable
                          accessibilityRole="button"
                          accessibilityLabel={`${g.title}: ${brl(P.tem)} de ${brl(P.alvo)}, ${P.falta}`}
                          onPress={() => router.push({ pathname: '/financas/objetivo/[id]', params: { id: g.id } })}>
                          <View style={s.valorLinha}>
                            <Text style={[s.limiteNome, { color: cores.texto }]}>{g.title}</Text>
                            <Text style={[s.valor, { color: cores.texto }]}>{brl(P.tem)}</Text>
                          </View>
                          <View style={s.limiteBarra}>
                            <BarraSeda parte={P.alvo ? P.tem / P.alvo : 0} />
                          </View>
                          <Text style={[s.mini, s.miniBaixo, { color: cores['texto-suave'] }]}>{`${P.falta}${varios && g.private ? ' · só eu' : ''}`}</Text>
                        </Pressable>
                      </View>
                    );
                  })}
                </CartaoVidro>
              ) : (
                <Text style={[s.vazio, { color: cores['texto-suave'] }]}>Viagem, reserva, quitar o cartão: toque em Novo objetivo para começar.</Text>
              )}
            </SecaoSeda>
          ) : null}

          {/* 10. Mais de Finanças: o que abre com um toque (aba mais curta, Gus 06/12/2026) e o que a planilha fazia */}
          <SecaoSeda titulo="Mais de Finanças">
            <CartaoVidro>
              <LinhaSeda icone={ReceiptText} titulo="Extrato do mês" detalhe={ultimos[0] ? `último: ${ultimos[0].title}, ${quandoFoi(ultimos[0].day, hoje)}` : 'tudo o que entrou e saiu'} aoTocar={() => abrirGastos()} />
              <DivisorSeda />
              <LinhaSeda icone={ChartPie} titulo="Análises" detalhe="os meses e o ano, comparados" aoTocar={abrirAnalises} />
              {k === agora ? (
                <>
                  <DivisorSeda />
                  <LinhaSeda icone={Landmark} titulo="Conferir com o banco" detalhe="o que o Homya espera contra o saldo do banco" aoTocar={() => setBanco(true)} />
                </>
              ) : null}
              {!dep ? (
                <>
                  <DivisorSeda />
                  <LinhaSeda icone={ClipboardPaste} titulo="Colar o extrato do banco" detalhe="as linhas copiadas viram gastos de uma vez" aoTocar={() => setColar(true)} />
                </>
              ) : null}
              <DivisorSeda />
              <LinhaSeda icone={FileSpreadsheet} titulo="Levar para a planilha" detalhe={`${Maiuscula(mes)} num arquivo do Excel ou do Google Planilhas`} aoTocar={levarParaPlanilha} />
            </CartaoVidro>
          </SecaoSeda>

        </View>
      </Troca>
      <JanelaBanco aberta={banco} mes={k} vista={vista} aoFechar={() => setBanco(false)} />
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
      <JanelaSobra aberta={sobra} mes={k} vista={vista} aoFechar={() => setSobra(false)} aoExtrato={() => (setSobra(false), abrirGastos())} />
      <JanelaEntrada alvo={entrada} mes={k} vista={vista} bolso={bolso} aoFechar={() => setEntrada(null)} />
      <JanelaPix aberta={pix} aoFechar={() => setPix(false)} />
      <JanelaCarroFeito item={carroItem} aoFechar={() => setCarroItem(null)} />
      <JanelaObjetivo alvo={objetivo} vista={vista} aoFechar={() => setObjetivo(null)} />
    </TelaSeda>
  );
}

const s = StyleSheet.create({
  blocos: { gap: ESPACO_SEDA[6] },
  setas: { flexDirection: 'row', gap: ESPACO_SEDA[2] },
  seta: { width: 44, height: 44, borderRadius: tam(22), borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  cadeado: { position: 'absolute', right: -tam(2), top: -tam(2), width: tam(18), height: tam(18), borderRadius: tam(9), borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  linhaTopo: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  rotulo: { fontSize: tam(12), letterSpacing: tam(1.8), fontFamily: FONTE.regular },
  valorLinha: { flexDirection: 'row', alignItems: 'center', gap: ESPACO_SEDA[2], flexWrap: 'wrap' },
  numero: { fontSize: tam(38), lineHeight: tam(46), letterSpacing: -tam(1), fontFamily: FONTE.leve, fontVariant: ['tabular-nums'], marginTop: ESPACO_SEDA[2] },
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
  dividaValor: { fontSize: tam(22), fontFamily: FONTE.leve, fontVariant: ['tabular-nums'] },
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
  naoE: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center', marginRight: -tam(10) },
});
