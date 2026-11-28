/* Dinheiro: quanto falta pagar? No alto, o mês (‹ outubro ›). A capa com o número que decide: quanto falta pagar até o fim do mês
   (Gus, 25/10; como o "a pagar" do Mobills e do Organizze), com quantas contas e atrasadas. Logo abaixo, dois
   blocos: a sobra prevista (o saldo previsto do mês; sem renda, as contas do mês) e o que saiu, e os atalhos editáveis (Análises · Extrato ·
   Plano · Mercado · Gastos · Carro, com Editar no fim; Gus 02/11). Depois, o que precisa de ação: A pagar (o círculo paga, com Desfazer; o nome abre a conta),
   as Pagas recolhidas no fim, o que entrou (a renda), Guardar e quitar e, morando junto, os Acertos (quem deve a quem, com o Pix).
   Os bolsos: Pessoal · Casa · os que a pessoa cria · Tudo (morando junto, abre no Pessoal; sozinho(a), no Tudo). As contas são as mesmas do homya.app (js/bills.js). */
import { PreviaDaSecao, useComoFunciona } from '@/components/previas/Previas';
import { MontarMes } from '@/components/dinheiro/MontarMes';
import { useEffect, useMemo, useState } from 'react';
import { Pressable, View } from 'react-native';
import { COR_DO_ASSUNTO } from '@/tema/tokens';
import { useLocalSearchParams, useRouter } from 'expo-router';
import * as Clipboard from 'expo-clipboard';
import { ArrowUpRight, ListChecks, Check, ChevronRight, Coins, House, PiggyBank, Plus, Receipt, Repeat, ShoppingCart, Trash2, Wallet, CalendarX, X } from 'lucide-react-native';

import { GrupoGuardar, JanelaObjetivo } from '@/components/dinheiro/Guardar';
import { JanelaCarroFeito, JanelaConta, JanelaEntrada, JanelaGastos, JanelaPagar, JanelaPix, JanelaRenda } from '@/components/dinheiro/Janelas';
import { abrindo, Barra, Botao, Cartao, Cartoes, BotaoOrdenar, CaixaDoIcone, Capa, Fichas, FiltroFichas, Grupo, Icone, IconeTile, Linha, LinhaChave, LinhaItem, ListaOrdenar, SetaQueGira, Texto, TituloComAcao, Troca, useAviso, Vazio } from '@/components/ui';
import { Tela } from '@/components/ui/Tela';
import { AtalhosEditaveis } from '@/components/comum/AtalhosEditaveis';
import { ICONES_DO_DINHEIRO } from '@/components/comum/iconesDosAtalhos';
import { PersonalizarTela } from '@/components/comum/Personalizar';
import { ATALHOS_DO_DINHEIRO, atalhosDoDinheiro } from '@/dados/regras/atalhos';
import { JanelaSobra } from '@/components/dinheiro/Sobra';
import { JanelaNovoBolso, JanelaRendaDoBolso, useFiltroDeBolso } from '@/components/dinheiro/Bolso';
import { assinaturasNosGastos } from '@/dados/regras/assinaturas';
import { nomeNoPlano } from '@/components/dinheiro/Plano';
import { iconeDoTipo } from '@/components/dinheiro/tipos';
import { gravar, ler } from '@/lib/guardado';
import { SetaMesAnterior, useJanelaPlanos, useTravas } from '@/components/eu/Plus';
import { usePerfil } from '@/dados/perfil';
import { useBolsos } from '@/dados/bolsos';
import { fraseDoLimite } from '@/dados/regras/planos';
import { useDadosDinheiro, useDinheiro } from '@/dados/dinheiro';
import { useDados } from '@/dados/dados';
import { useOrdem } from '@/dados/ordem';
import { carroDe, valorDoItem, type ItemCarro } from '@/dados/regras/carro';
import { BOLSO_PESSOAL, aPagarDoMes, atrasadas, ehDividida, emReal, faltaPagar, fixoEm, linhaDaConta, MOEDAS, paga, pagaNumToque, pagasDoMes, quemDeve, totalDoMes, marcaDoBolso, type Extra, type Valor } from '@/dados/regras/dinheiro';
import { limiteEstado, limiteTxt, planoDoMes } from '@/dados/regras/plano';
import { textoVenceu, type Conta, type Pagamento } from '@/dados/regras/hoje';
import { brl, diasNoMes, hojeStr, mesChave, nomeMes, somarDias, somarMeses } from '@/lib/datas';

const n = (q: number, um: string, varios: string) => `${q} ${q === 1 ? um : varios}`;
const CONTAS_COMECO = ['Aluguel', 'Luz', 'Internet', 'Celular'];
const Maiuscula = (s: string) => s[0].toUpperCase() + s.slice(1);
type Linha = { c: Conta; k: string; a: Valor; p?: Pagamento; falta?: number };

/* "contas, gastos e mercado": as partes que entraram, com o "e" antes da última */
const juntar = (xs: string[]) => {
  const l = xs.filter(Boolean);
  return l.length < 2 ? (l[0] ?? '') : `${l.slice(0, -1).join(', ')} e ${l[l.length - 1]}`;
};


export default function Dinheiro() {
  const { dados, eu, carregando, casaId } = useDados();
  const d0 = useDadosDinheiro();
  const { pagarMes, despagar, acertar, dividirMercado, tirarConta, deixarMes } = useDinheiro();
  const aviso = useAviso();
  const router = useRouter();
  const hoje = hojeStr(),
    agora = mesChave();
  const [k0, setK] = useState(agora);
  /* no Grátis, os meses de antes de histDesde ficam no Homya Plus (o dado continua guardado) */
  const { histDesde } = useTravas();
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
  const abrirGastos = (v?: 'entrou') => router.push({ pathname: '/dinheiro/gastos', params: { mes: k, vista, ...(v ? { v } : {}) } });
  const [renda, setRenda] = useState(false);
  const comoFunciona = useComoFunciona('dinheiro'); // o ? do alto reabre o Como funciona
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
  // o que já saiu de verdade (o mesmo das Análises, Gus 22/11: o alto de Dinheiro não dizia quanto saiu, só o previsto)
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
  const assin = useMemo(() => (k === agora && vista !== 'casa' && !dep ? assinaturasNosGastos(d.gastos, d.contas, euU, k, fora) : []), [d.gastos, d.contas, euU, k, agora, vista, dep, fora]);
  /* casa nova (nenhuma conta e sem renda): a capa leva a Montar o seu mês, em etapas, no lugar de Informar a renda */
  const comecar = !dep && k === agora && !dados.contas.length && !M.renda;
  const passou = k < agora,
    mes = nomeMes(k);
  const dividas = useMemo(() => (varios && vista !== 'eu' && k <= agora ? quemDeve(d, k, hoje) : []), [d, k, hoje, varios, vista, agora]);
  const carro0 = carroDe(dados.carros),
    carro = carro0 && (vista === 'tudo' || (vista === 'eu') === !!carro0.private) ? carro0 : null,
    carroGasto = Math.round((M.carro - M.carroPrev) * 100) / 100;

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

  /* a conta aberta, quando está a pagar no mês: a janela mostra o círculo de pagar ao lado do nome */
  const contaAPagar = conta?.c ? aPagar.find(x => x.c.id === conta.c!.id) : undefined;
  /* o círculo: paga num toque quando o valor é certo; senão abre a janela de pagar */
  const tocarCirculo = (x: Linha) => {
    if (paga(x.p))
      return aviso(`${x.c.title}: pagamento desfeito`, {
        desfazer: despagar(x.p!),
      });
    if (!pagaNumToque(x.c, x.a) || x.p) return setPagar({ c: x.c, k: x.k });
    aviso(`${x.c.title}: paga`, { desfazer: pagarMes(x.c, x.k, x.a.v) });
  };
  const linha = (x: Linha) => {
    const l = linhaDaConta(x.c, x.k, x.a, x.p, hoje, eu ?? '', dados.membros);
    // na dividida (e na sua parte da casa, em "Seu"), o que falta pagar dela
    const parte = !x.p && x.falta != null && (ehDividida(x.c) || ('daCasa' in x && x.daCasa));
    // sem a cotação do dia, a conta em dólar ou euro mostra o valor na moeda dela (e fica fora do total até a cotação chegar)
    const semCotacao = x.a.nada && x.a.moeda && x.c.currency && MOEDAS[x.c.currency];
    const valor = x.p ? brl(Number(x.p.amount)) : semCotacao ? brl(fixoEm(x.c, x.k)).replace('R$', MOEDAS[x.c.currency!]) : x.a.nada ? '—' : `${x.a.est ? '~' : ''}${brl(parte ? x.falta! : x.a.v)}`;
    return (
      <LinhaItem
        cor={COR_DO_ASSUNTO.conta}
        key={`${x.c.id}${x.k}`}
        titulo={x.c.title}
        detalhe={semCotacao ? [l.detalhe[0], 'fora do total: sem internet'] : l.detalhe}
        estado={l.estado}
        direita={valor}
        feito={paga(x.p)}
        abreAntes={!pagaNumToque(x.c, x.a) || !!x.p}
        rotuloConcluir={paga(x.p) ? `Desfazer o pagamento de ${x.c.title}` : `Pagar ${x.c.title}`}
        aoConcluir={() => tocarCirculo(x)}
        aoDesmarcar={() => tocarCirculo(x)}
        aoTocar={() => router.push({ pathname: '/conta/[id]', params: { id: x.c.id, mes: x.k } })}
        rotuloTocar={`Abrir ${x.c.title}`}
        /* deslizar para a esquerda exclui (ou encerra a já paga), com Desfazer, como dentro da conta */
        acoes={
          dep || x.c.category === 'Guardar'
            ? undefined
            : [
                /* a atrasada de outro mês: deixar no mês dela, sem pagar, para de seguir (Gus 04/11) */
                ...(x.k !== k && !x.p
                  ? [
                      {
                        titulo: `Deixar em ${nomeMes(x.k).slice(0, 3)}`,
                        icone: CalendarX,
                        aoTocar: () => {
                          const desfazer = deixarMes(x.c, x.k, x.a.nada ? 0 : x.a.v);
                          aviso(`${x.c.title} fica em ${nomeMes(x.k)}, sem pagar, e não aparece mais como atrasada`, { desfazer });
                        },
                      },
                    ]
                  : []),
                {
                  titulo: 'Excluir',
                  icone: Trash2,
                  perigo: true,
                  aoTocar: () => {
                    const r = tirarConta(x.c);
                    aviso(r.encerrou ? `${x.c.title} encerrada: some dos próximos meses` : `${x.c.title} excluída`, { desfazer: r.desfazer });
                  },
                },
              ]
        }
      />
    );
  };

  /* o gasto do carro que vence no mês (troca de óleo, revisão): o círculo e a linha abrem "Marcar como feita" */
  const linhaCarro = ({ it, vence }: { it: ItemCarro; vence: string }) => {
    const v = valorDoItem(it),
      atrasado = vence < hoje;
    const quando = atrasado
      ? textoVenceu(vence, hoje)
      : vence === hoje
        ? 'vence hoje'
        : vence === somarDias(hoje, 1)
          ? 'vence amanhã'
          : `vence dia ${+vence.slice(8)}`;
    return (
      <LinhaItem
        cor={COR_DO_ASSUNTO.conta}
        key={it.id}
        titulo={it.title}
        detalhe={[quando, carro?.name ?? 'Carro']}
        estado={atrasado ? 'atrasado' : vence <= somarDias(hoje, 1) ? 'hoje' : 'normal'}
        direita={v ? `~${brl(v)}` : undefined}
        abreAntes
        rotuloConcluir={`Marcar ${it.title} como feita`}
        aoConcluir={() => setCarroItem(it)}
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
  const linhaDivida = (x: { de: string; para: string; v: number }) => {
    const id = `${x.de === eu ? x.para : x.de}|${x.v}`;
    if (acerto?.id === id) {
      const chave = dados.membros.find(m => m.user_id === x.para)?.pix;
      return (
        <View key={id} className="px-4 py-3">
          <Texto>{acerto.copiou ? `Chave Pix de ${nome(x.para)} copiada. Pagou ${brl(x.v)}?` : `Pagou ${brl(x.v)} para ${nome(x.para)}?`}</Texto>
          {!acerto.copiou ? (
            <Texto estilo="detalhe" tom="suave" className="mt-1">
              {chave ? `Chave: ${chave}` : `${nome(x.para, true)} não pôs a chave Pix no Homya.`}
            </Texto>
          ) : null}
          <View className="mt-3 flex-row gap-2">
            <Botao titulo="Paguei" pequeno onPress={() => anotarAcerto(x.para, x.v, false)} />
            <Botao titulo="Ainda não" tipo="contorno" pequeno onPress={() => setAcerto(null)} />
          </View>
        </View>
      );
    }
    const txt =
      x.de === eu
        ? `Você deve ${brl(x.v)} a ${nome(x.para)}`
        : x.para === eu
          ? `${nome(x.de, true)} te deve ${brl(x.v)}`
          : `${nome(x.de, true)} deve ${brl(x.v)} a ${nome(x.para)}`;
    return (
      <View key={id} className="min-h-toque flex-row items-center gap-3 px-4 py-2">
        <Texto className="flex-1">{txt}</Texto>
        {dep ? null : x.de === eu ? (
          <Botao titulo="Acertar" pequeno onPress={() => tocarAcertar(id, x.para)} />
        ) : x.para === eu ? (
          <Botao titulo="Recebi" tipo="contorno" pequeno onPress={() => anotarAcerto(x.de, x.v, true)} />
        ) : null}
      </View>
    );
  };

  /* a capa: o número que decide, quanto falta pagar até o fim do mês, e quantas contas (e atrasadas); a sobra fica no bloco abaixo */
  const capa = (() => {
    if (carregando && !dados.contas.length) return { rotulo: 'Dinheiro', numero: '', frase: 'Abrindo as contas…' };
    const contas = falta.n ? `${n(falta.n, 'conta', 'contas')}${falta.semValor ? `, ${falta.semValor} sem valor` : ''}` : M.lista.length ? 'Tudo pago' : 'Nenhuma conta no mês';
    const atrasou = velhas.length + abertas.filter(x => linhaDaConta(x.c, x.k, x.a, undefined, hoje, euU, dados.membros).estado === 'atrasado').length;
    return {
      rotulo: passou ? `Ficou sem pagar em ${mes}` : `Falta pagar até ${diasNoMes(k)} de ${mes}`,
      numero: brl(falta.v),
      frase: [contas, atrasou && !passou ? n(atrasou, 'atrasada', 'atrasadas') : ''].filter(Boolean).join(' · '),
    };
  })();

  return (
    <Tela titulo="Dinheiro" contexto={dados.casa.nome || undefined} ajuda={comoFunciona.abrir}>
      <PreviaDaSecao secao="dinheiro" controle={comoFunciona} acao={() => setMontar(true)} />
      {/* o mês: as setas junto do nome, no centro (Gus 02/11: as setas nas pontas não alinhavam com as fichas); depois os bolsos
         numa linha só, que rola para o lado, e a capa: 8 entre o mês e as fichas, 16 até a capa (a régua de espaço) */}
      <View className="mb-1 flex-row items-center justify-center">
        <SetaMesAnterior trancado={!!histDesde && k === histDesde} pode={k !== histDesde} aoTocar={() => setK(somarMeses(k, -1))} />
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Voltar ao mês de hoje"
          disabled={k === agora}
          onPress={() => setK(agora)}
          className="min-h-toque min-w-[150px] items-center justify-center px-2">
          <Texto className="font-semi">{`${Maiuscula(mes)} ${k.slice(0, 4)}`}</Texto>
        </Pressable>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Próximo mês"
          disabled={k >= somarMeses(agora, 12)}
          onPress={() => setK(somarMeses(k, 1))}
          className="min-h-toque min-w-toque items-center justify-center">
          <Icone icone={ChevronRight} tamanho={22} />
        </Pressable>
      </View>

      {/* Pessoal · Casa · os bolsos criados (Empresa…) · Tudo */}
      {filtros.length > 2 ? (
        <View className="mb-2.5">
          <FiltroFichas
            rotulo="O que mostrar"
            opcoes={filtros}
            valor={filtro}
            aoMudar={mudarFiltro}
            mais={dep ? undefined : { rotulo: 'Novo bolso', aoTocar: () => (cheio('bolsos') ? planos.abrir(fraseDoLimite('bolsos')) : setNovoBolso(true)) }}
          />
        </View>
      ) : null}

      {/* trocar a vista ou o mês: o que vem abaixo entra num fade curto */}
      <Troca chave={`${k}-${filtro}`}>
        {/* 1. O número que decide */}
        <Capa className="mb-2.5" rotulo={capa.rotulo}>
          {capa.numero ? (
            <Texto estilo="numero" className="-mt-1 text-capa-texto" accessibilityLiveRegion="polite">
              {capa.numero}
            </Texto>
          ) : null}
          <Texto estilo="detalhe" className="mt-1 text-capa-texto opacity-80">
            {capa.frase}
          </Texto>
          {!M.renda ? (
            <View className="mt-4 flex-row">
              <Pressable
                accessibilityRole="button"
                onPress={() => (comecar ? setMontar(true) : abrirRenda())}
                className="min-h-toque flex-row items-center gap-2 rounded-full bg-primary px-5 active:opacity-80">
                <Icone icone={comecar ? ListChecks : Wallet} tamanho={18} cor="primary-foreground" />
                <Texto estilo="botao" className="text-primary-foreground">
                  {comecar ? 'Montar o seu mês' : passou ? `Quanto entrou em ${mes}` : doBolso ? 'Informar a renda do bolso' : 'Informar a renda'}
                </Texto>
              </Pressable>
            </View>
          ) : null}
        </Capa>
        {!M.renda ? (
          <Texto estilo="detalhe" tom="suave" className="mb-4 px-4">
            {comecar
              ? 'Em 5 passos: renda, contas do mês e verba do mercado. No fim, o Homya mostra quanto deve sobrar.'
              : passou
                ? `Preencha ${mes}: o que entrou, os gastos e as contas ficam nesse mês, para comparar nas Análises.`
                : 'Com a renda, o Homya mostra quanto você pode gastar por dia até o fim do mês.'}
          </Texto>
        ) : (
          <View className="h-2.5" />
        )}

        {/* 2. A sobra prevista (o saldo previsto do mês, como no Mobills; sem renda, as contas do mês) e o que saiu */}
        {/* sem renda, sem conta e sem nada que saiu, os dois números seriam R$ 0,00 repetidos: aparecem com o primeiro dado
            (avaliação de iniciantes, 30/10) */}
        {M.renda || M.lista.length || T.saiu ? (
          <Cartoes>
            {M.renda ? (
              <Cartao
                icone={PiggyBank}
                cor={T.sobra < 0 ? 'grafico-2' : 'grafico-1'}
                nome={passou ? (T.sobra >= 0 ? 'Sobrou' : 'Faltou') : T.sobra >= 0 ? 'Sobra prevista' : 'Falta prevista'}
                numero={brl(Math.abs(T.sobra))}
                detalhe={passou ? `entrou ${brl(M.renda)}` : `de ${brl(M.renda)} de renda`}
                tomDetalhe={T.sobra < 0 ? 'atrasado' : 'suave'}
                pct={Math.max(0, T.sobra) / M.renda}
                aoTocar={() => setSobra(true)}
              />
            ) : (
              <Cartao icone={Receipt} nome="Contas do mês" numero={brl(M.contas)} detalhe={`${brl(M.pago)} pago`} pct={M.contas ? M.pago / M.contas : 0} aoTocar={() => setSobra(true)} />
            )}
            <Cartao
              icone={ArrowUpRight}
              cor="grafico-2"
              /* no mês aberto, o que já saiu de verdade, com o previsto do mês no detalhe (Gus 22/11); o toque abre as Análises,
                 para onde foi; a Sobra abre pelo cartão ao lado */
              nome={passou ? `Saiu em ${mes}` : 'Saiu até hoje'}
              numero={brl(passou ? T.saiu : saiuReal)}
              aoTocar={() => router.navigate({ pathname: '/analises', params: { k, vista, ...(bolso != null ? { bolso } : {}) } })}
              pct={M.renda ? (passou ? T.saiu : saiuReal) / M.renda : undefined}
              detalhe={
                !passou && T.saiu - saiuReal > 0.004
                  ? `previsto ${brl(T.saiu)} no mês`
                  : vista === 'eu'
                    ? M.parteCasa
                      ? 'sua parte da casa e seus gastos'
                      : 'contas e gastos'
                    : juntar(['contas', M.gastos ? 'gastos' : '', M.mercado || T.mercadoPrevisto ? 'mercado' : '', M.carro ? 'carro' : ''])
              }
            />
          </Cartoes>
        ) : null}

        {/* o que se abre de vez em quando, numa fileira de atalhos logo abaixo do resumo (Gus 01/11: Análises ficava no fim). Desde 02/11
            a fileira é editável, como a da Casa, e o Dia a dia (Mercado, Gastos, Carro) virou ficha com o valor do mês ao lado */}
        <AtalhosEditaveis
          titulo="Atalhos do Dinheiro"
          secao={ATALHOS_DO_DINHEIRO}
          existem={atalhosDoDinheiro({ vista, carro: !!carro, dep: !!dep, bolsos: bolsos.length > 0 })}
          icones={ICONES_DO_DINHEIRO}
          personalizar="/eu/personalizar/dinheiro"
          valores={{
            mercado: M.mercado ? brl(M.mercado) : undefined,
            gastos: M.gs.length ? brl(M.gastos) : undefined,
            carro: carroGasto > 0 ? brl(carroGasto) : undefined,
            renda: M.renda - M.extra ? brl(Math.round((M.renda - M.extra) * 100) / 100) : undefined,
          }}
          aoTocar={x => {
            if (x === 'analises') router.navigate({ pathname: '/analises', params: { k, vista, ...(bolso != null ? { bolso } : {}) } });
            else if (x === 'extrato') abrirGastos(M.renda > 0 ? 'entrou' : undefined);
            else if (x === 'plano') router.navigate({ pathname: '/plano', params: { k, vista, ...(doBolso ? { bolso: bolso! } : {}) } });
            else if (x === 'bolsos') router.navigate('/dinheiro/bolsos');
            else if (x === 'mercado') router.navigate('/historico');
            else if (x === 'gastos') abrirGastos();
            else if (x === 'carro') router.navigate('/carro');
            else if (x === 'renda') abrirRenda();
            else if (x === 'novogasto') setNovoGasto(true);
            else if (x === 'novaconta') setConta({ c: null });
            else if (x === 'compras') router.navigate('/compras');
          }}
        />

        {/* 3. A pagar: o que venceu primeiro, depois pelo vencimento (ou na ordem que a pessoa escolheu em "Ordenar") */}
        {ordenando && paraOrdenar.length > 1 ? (
          <View className="mb-6">
            <TituloComAcao rotulo="Contas">
              <BotaoOrdenar ligado aoTocar={() => setOrdenando(false)} />
            </TituloComAcao>
            <ListaOrdenar itens={paraOrdenar} aoMudar={ids => ordem.gravar(ids, id => dados.contas.some(c => c.id === id))} />
            <Texto estilo="detalhe" tom="suave" className="mt-2 px-4">
              Arraste pela alça para pôr as contas na sua ordem. Vale para todos os meses e só para você.
            </Texto>
          </View>
        ) : aPagar.length || M.carroVenc.length ? (
          <View>
            {M.lista.length > 1 ? (
              <TituloComAcao rotulo={`A pagar · ${aPagar.length + M.carroVenc.length}`}>
                <BotaoOrdenar ligado={false} aoTocar={() => setOrdenando(true)} />
              </TituloComAcao>
            ) : null}
            {/* as que ficaram de meses anteriores num grupo próprio, com o mês no rótulo (antes era uma nota no fim da lista) */}
            {velhas.length ? (
              <Grupo rotulo={`${rotVelhas} · ${velhas.length}`}>{aPagar.slice(0, velhas.length).map(linha)}</Grupo>
            ) : null}
            <Grupo rotulo={velhas.length ? `De ${mes} · ${aPagar.length - velhas.length + M.carroVenc.length}` : M.lista.length > 1 ? undefined : `A pagar · ${aPagar.length + M.carroVenc.length}`}>
              {M.carroVenc.filter(x => x.vence < hoje).map(linhaCarro)}
              {aPagar.slice(velhas.length).map(linha)}
              {M.carroVenc.filter(x => x.vence >= hoje).map(linhaCarro)}
            </Grupo>
          </View>
        ) : !carregando ? (
          <Grupo rotulo="A pagar">
            {M.lista.length ? (
              <Vazio icone={Wallet} titulo={`Tudo pago em ${mes}`} texto="As contas pagas estão no fim da tela." />
            ) : (
              /* casa nova sem contas: as mais comuns num toque (contasVazioHtml), na mesma pílula do vazio, com o mesmo vão em volta
                 (Gus 01/11: numa faixa à parte, as fichas ficavam com o vão torto); a janela abre com o nome e o tipo adivinhado */
              <View className="pb-6">
                <Vazio icone={Wallet} titulo="Nenhuma conta no mês" texto="Toque numa conta para cadastrar. Ela se repete todo mês e o Homya avisa antes de vencer." />
                {!dep ? (
                  <Fichas
                    rotulo="Contas mais comuns"
                    opcoes={CONTAS_COMECO.map(t => [t, t] as [string, string])}
                    valor={null}
                    sobreCartao
                    aoTocar={t => setConta({ c: null, inicial: { titulo: t, valor: null } })}
                    className="-mt-4 justify-center px-4"
                  />
                ) : null}
              </View>
            )}
            <Linha titulo="Nova conta" icone={Plus} aoTocar={() => setConta({ c: null })} />
          </Grupo>
        ) : null}

        {/* em "Seu", a sua parte da casa entra como um gasto seu; o toque mostra as contas da casa (Tudo) */}
        {M.parteCasa && M.parteCasa.v > 0 ? (
          <Grupo rotulo="Da casa">
            <Linha
              titulo="Sua parte da casa"
              icone={House}
              detalhe={M.parteCasa.poe ? 'o que você põe na casa' : 'o que você pagou'}
              valor={brl(M.parteCasa.v)}
              aoTocar={() => mudarBolsoAberto('tudo')}
              rotuloAcessivel={`Sua parte da casa: ${brl(M.parteCasa.v)}, ver as contas da casa`}
            />
          </Grupo>
        ) : null}

        {/* 4a. Os limites por tipo do Plano, à vista (como os orçamentos do YNAB e do Mobills): quanto já foi e quanto ainda dá */}
        {lims.length ? (
          <Grupo rotulo="Limites do mês">
            {lims.map(x => (
              <Pressable
                key={x.c}
                onPress={() => router.navigate({ pathname: '/plano', params: { k, vista, ...(doBolso ? { bolso: bolso! } : {}) } })}
                accessibilityRole="button"
                accessibilityLabel={`${nomeNoPlano(x.c)}: ${brl(x.v)} de ${brl(x.L)}, ${limiteTxt(x, brl)}`}
                className="min-h-toque gap-2 px-4 py-3 active:opacity-70">
                <View className="flex-row items-center gap-3">
                  <IconeTile icone={iconeDoTipo(x.c)} />
                  <Texto className="flex-1">
                    {nomeNoPlano(x.c)}
                  </Texto>
                  <Texto estilo="detalhe" tom={limiteEstado(x) === 'atrasado' ? 'atrasado' : limiteEstado(x) === 'hoje' ? 'atencao' : 'suave'}>
                    {limiteTxt(x, brl)}
                  </Texto>
                </View>
                <View className="pl-9">
                  <Barra limite pct={x.v / x.L} rotulo={`${Math.round((x.v / x.L) * 100)}% do limite`} cor={x.sobra < 0 ? 'destructive' : 'grafico-1'} />
                </View>
              </Pressable>
            ))}
          </Grupo>
        ) : null}

        {/* 4b. O que se repete todo mês nos seus gastos e ainda não é conta (como o Rocket Money): virar conta põe no Hoje e no que falta pagar */}
        {assin.length ? (
          <Grupo rotulo="Todo mês nos seus gastos" nota="Toque para virar conta: o Homya avisa antes de vencer e conta no que falta pagar. Deslize se não for.">
            {assin.map(a => (
              <LinhaItem
                cor={COR_DO_ASSUNTO.conta}
                key={a.chave}
                titulo={a.titulo}
                icone={Repeat}
                detalhe={[`${a.meses.length} meses seguidos`, `dia ${a.dia}`]}
                direita={brl(a.valor)}
                aoTocar={() => setConta({ c: null, inicial: { titulo: a.titulo, valor: a.valor, dia: a.dia } })}
                rotuloTocar={`Virar conta: ${a.titulo}, ${brl(a.valor)} por mês`}
                acoes={[{ titulo: 'Não é', icone: X, aoTocar: () => (setFora([...fora, a.chave]), gravar(chaveFora, [...fora, a.chave])) }]}
              />
            ))}
          </Grupo>
        ) : null}

        {/* 5. As contas pagas, recolhidas no fim (Gus 10/11: "Pagas" parecia ter os gastos também; eles moram em Gastos) */}
        {pagas.length ? (
          /* uma linha com › que abre as pagas ali mesmo, no mesmo grupo (como a Ajuda) */
          <Grupo>
            <Pressable
              accessibilityRole="button"
              accessibilityState={{ expanded: verPagas || !aPagar.length }}
              accessibilityLabel={`${aPagar.length ? 'Contas pagas' : 'Todas as contas pagas'}: ${pagas.length}`}
              disabled={!aPagar.length}
              onPress={() => setVerPagas(!verPagas)}
              className="min-h-toque flex-row items-center gap-3 px-4 py-3 active:bg-accent">
              <CaixaDoIcone>
                <Icone icone={Check} tamanho={20} cor="destaque" />
              </CaixaDoIcone>
              <Texto className="flex-1">{aPagar.length ? 'Contas pagas' : 'Todas as contas pagas'}</Texto>
              <Texto estilo="detalhe" tom="suave">
                {String(pagas.length)}
              </Texto>
              {aPagar.length ? <SetaQueGira aberta={verPagas} /> : null}
            </Pressable>
            {verPagas || !aPagar.length ? abrindo(pagas.map(linha)) : []}
          </Grupo>
        ) : null}

        {/* 6. O que entrou: a renda e as entradas extras (freela, venda, presente…) */}
        <Grupo rotulo="Entrou">
          <Linha
            /* no Pessoal, a renda é a sua; "Entra na casa" só na Casa e no Tudo, morando junto (Gus 10/11: no Pessoal parecia a da casa) */
            titulo={doBolso ? `Renda de ${bolso}` : varios && vista !== 'eu' ? 'Entra na casa' : 'Sua renda'}
            icone={Wallet}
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
              <Linha
                key={x.id}
                titulo={x.title}
                icone={Coins}
                detalhe={[x.recurring ? 'todo mês' : 'só este mês', x.private ? marcaDoBolso(x, !varios) : x.user_id !== eu ? nome(x.user_id) : ''].filter(Boolean).join(' · ')}
                valor={v == null ? `${MOEDAS[x.currency ?? ''] ?? ''} ${Number(x.amount).toFixed(2).replace('.', ',')}` : `+ ${brl(v)}`}
                aoTocar={x.user_id === eu && !dep ? () => setEntrada({ x }) : undefined}
              />
            );
          })}
          {dep || M.xs.length ? null : <Linha titulo="Adicionar entrada" icone={Plus} detalhe={M.xs.length ? undefined : 'freela, venda, presente…'} aoTocar={() => setEntrada({ x: null })} />}
        </Grupo>

        {/* Guardar e quitar: juntar dinheiro e quitar dívida, com quanto já tem e quanto falta */}
        <GrupoGuardar vista={vista} aoAbrir={id => router.push({ pathname: '/dinheiro/objetivo/[id]', params: { id } })} aoNovo={() => setObjetivo({ novo: true })} />

        {/* 7. Acertos: quem deve a quem (contas e gastos divididos, e o mercado se a casa ligou) */}
        {varios && vista !== 'eu' && k <= agora ? (
          <Grupo
            rotulo="Acertos"
            nota={`Contas e gastos divididos dos últimos 12 meses${d.dividirMercado ? ' e o mercado (dividido entre os responsáveis, pago por quem registrou a compra)' : ''}, menos o que já foi acertado.`}>
            {dividas.length ? (
              dividas.map(linhaDivida)
            ) : (
              <View className="min-h-toque flex-row items-center gap-3 px-4 py-2">
                <Icone icone={Check} tamanho={18} cor="muted-foreground" />
                <Texto tom="suave">Ninguém deve nada</Texto>
              </View>
            )}
            {dep ? null : (
              <>
                <LinhaChave
                  titulo="Dividir o mercado"
                  icone={ShoppingCart}
                  ligado={d.dividirMercado}
                  aoMudar={on => aviso(on ? 'O mercado entra no acerto, em partes iguais entre os responsáveis' : 'O mercado saiu do acerto', { desfazer: dividirMercado(on) })}
                />
                <Linha titulo="Sua chave Pix" icone={Wallet} valor={eus?.pix ? 'Salva' : 'Nenhuma'} aoTocar={() => setPix(true)} />
              </>
            )}
          </Grupo>
        ) : null}

      </Troca>
      <PersonalizarTela secao="dinheiro" />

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
      <JanelaSobra
        aberta={sobra}
        mes={k}
        vista={vista}
        aoFechar={() => setSobra(false)}
        aoExtrato={() => (setSobra(false), abrirGastos())}
      />
      <JanelaEntrada alvo={entrada} mes={k} vista={vista} bolso={bolso} aoFechar={() => setEntrada(null)} />
      <JanelaPix aberta={pix} aoFechar={() => setPix(false)} />
      <JanelaCarroFeito item={carroItem} aoFechar={() => setCarroItem(null)} />
      <JanelaObjetivo alvo={objetivo} vista={vista} aoFechar={() => setObjetivo(null)} />
    </Tela>
  );
}
