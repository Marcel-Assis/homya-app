/* As janelas de Finanças: a conta (nova ou aberta para mudar), pagar o mês (ou a sua parte da dividida), os gastos do dia a dia,
   a renda, a chave Pix e o gasto do carro feito.
   Campos na ordem o quê → quando → quem → como; o botão principal no fim dos campos; Excluir embaixo, com Desfazer.
   A conta e o gasto abertos para mudar salvam ao fechar ("Salvar" no lugar do X); com erro, a janela fica aberta. */
import { useEffect, useMemo, useRef, useState } from 'react';
import { Pressable, View } from 'react-native';
import { useTema } from '@/tema/TemaProvider';
import { Bell, CalendarDays, Coins, CreditCard, Eye, FileText, Fuel, PieChart, Plus, QrCode, Receipt, Repeat, ShoppingCart, Trash2, Users, Wallet } from 'lucide-react-native';

import { PilulasEscolha } from '@/components/ui/PilulasEscolha';
import { VezesSeda } from '@/components/ui/PortasSeda';
import { useParcelas } from '@/dados/financas';
import { efeitoDaCompra, lerParcela, MAX_VEZES, mesDaFatura, valoresDasParcelas } from '@/dados/regras/parcelas';
import { AbasSeda } from '@/components/ui/SedaLista';
import { diasDeVencer } from '@/dados/regras/pilulasRapidas';
import { BarraDividida, Botao, Campo, CirculoDoItem, Escolha, Grupo, Icone, Janela, LinhaChave, LinhaItem, MaisOpcoes, PilulasProntas, Texto, Vazio, useAberta, useAviso, EntradaDeTexto } from '@/components/ui';
import { CONTA_MAX, GASTO_MAX, repeteDe, useDadosDinheiro, useDinheiro, type FormConta, type Repete } from '@/dados/dinheiro';
import { useDados } from '@/dados/dados';
import { oferecerConvite } from '@/dados/convite';
import { usePerfil } from '@/dados/perfil';
import { fraseDoLimite, limite } from '@/dados/regras/planos';
import { contaDoGasto } from '@/dados/regras/adicionar';
import { chaveProduto } from '@/dados/regras/anotar';
import { router } from 'expo-router';
import { useJanelaPlanos, useTravas } from '@/components/eu/Plus';
import { JanelaPlanos } from '@/components/eu/Planos';
import { lerValor } from '@/dados/regras/compras';
import { avisoDoKm, kmAgora, carroDe, valorDoItem, type Carro, type ItemCarro } from '@/dados/regras/carro';
import { Abastecer } from './Carro';
import { useNoAdicionar, type DentroDoAdicionar } from '@/components/noAdicionar';
import { JanelaNota } from '@/components/compras/NotaFiscal';
import { ChaveBolso, notaDoBolso, useMeusBolsos } from './Bolso';
import { iconeDaLinha, iconeDoTipo } from './iconesDosTipos';
import {
  bolsoDe,
  marcaDoBolso,
  bolsoParaGravar,
  BOLSO_CASA,
  cartoesDaFatura,
  contaRepetida,
  contasDoMes,
  ehDividida,
  extratoDoMes,
  faturaDe,
  mesDinheiro,
  avisoPouco,
  GASTO_TIPOS,
  diaDoGastoNovo,
  lerDia,
  MOEDAS,
  mesAntes,
  pagamentoDe,
  paga,
  tipoDoGasto,
  valorDoMes,
  type Extra,
  type Gasto,
  type LinhaExtrato,
  type Vista,
} from '@/dados/regras/dinheiro';
import { centavos } from '@/dados/regras/partes';
import { LinhaRevisao } from './Revisao';
import { calcDivGasto, divGastoDoForm, divGastoParaGravar, divGastoValor, type FormDivGasto } from '@/dados/regras/dividirGasto';
import {
  CodigoParaPagar,
  divisaoDoForm,
  divisaoParaGravar,
  PagarDividida,
  PaginaDividir,
  PaginaDividirGasto,
  type FormDivisao,
} from './Dividir';
import { contaNoMes, deixada, inicioDaConta, type Conta } from '@/dados/regras/hoje';
import { limiteDoTipo, limiteTxt, PARTES, parteDoTipo, semPlano, TIPOS_CONTA, tipoDaConta, type Parte } from '@/dados/regras/plano';
import { brl, curto, deYmd, diasNoMes, hojeStr, mesChave, nomeMes, somarDias, semEmoji, somarMeses } from '@/lib/datas';

const escrito = (v: number | null | undefined) => (v == null ? '' : v.toFixed(2).replace('.', ','));
/* o valor escrito, ou nada quando não é número */
const valorDe = (t: string) => {
  const v = lerValor(t);
  return v != null && !Number.isNaN(v) ? v : null;
};
const Maiuscula = (s: string) => s[0].toUpperCase() + s.slice(1);

function Nota({ children }: { children: string }) {
  return (
    <Texto estilo="detalhe" tom="suave" className="mb-5 mt-2 px-2">
      {children}
    </Texto>
  );
}

/* ---------- a conta ---------- */
const REPETE: [Repete, string][] = [
  ['1', 'Todo mês'],
  ['0', 'Uma vez'],
  ['p', 'Parcelado'],
  ['y', 'Todo ano'],
];

/* inicial: a nova já preenchida (a assinatura achada nos gastos vira conta com o nome, o valor e o dia) */
/* bolso: aberta com um bolso à vista em Finanças, a conta nova já vem nele */
type Inicial = { titulo: string; valor: number | null; dia?: number; soEu?: boolean; bolso?: string };
/* a conta aberta para mudar segue o item de compra (Gus, 15/10): "Salvar" no alto no lugar do X, salva ao fechar (com erro, fica
   aberta) e, quando ela está a pagar, o círculo de pagar ao lado do nome (aoPagar). A nova tem o botão no fim. */
export function JanelaConta({ aberta, conta, mes, aoFechar, aoPagar, inicial }: { aberta: boolean; conta: Conta | null; mes: string; aoFechar: () => void; aoPagar?: () => void; inicial?: Inicial }) {
  const { dados, eu } = useDados();
  const salvar = useRef<() => boolean>(() => true);
  const fechar = () => salvar.current() && aoFechar();
  /* a nova pode virar gasto (Gasto | Conta mensal), levando o que já foi escrito */
  const [gasto, setGasto] = useState<Rascunho | null>(null);
  useEffect(() => {
    if (!aberta) (setGasto(null), setDeGasto(null));
  }, [aberta]);
  const [deGasto, setDeGasto] = useState<Rascunho | null>(null);
  const dep = dados.membros.find(m => m.user_id === eu)?.role === 'dependent';
  const troca = !conta && !dep;
  return (
    <Janela aberta={aberta} titulo={conta ? 'Conta' : gasto ? 'Novo gasto' : 'Nova conta'} aoFechar={conta ? fechar : aoFechar} aoSalvar={conta ? fechar : undefined}>
      {aberta && gasto && troca ? (
        <FormGasto g={null} inicial={gasto} aoFim={aoFechar} aoTrocar={r => (setDeGasto(r), setGasto(null))} />
      ) : aberta ? (
        <FormDaConta
          key={conta?.id ?? `nova${inicial?.titulo ?? ''}${deGasto ? JSON.stringify(deGasto) : ''}`}
          conta={conta}
          mes={mes}
          aoFechar={aoFechar}
          aoPagar={aoPagar}
          inicial={deGasto ? { titulo: deGasto.titulo, valor: valorDe(deGasto.valor), soEu: deGasto.soEu, bolso: deGasto.bolso } : inicial}
          salvarAoFechar={salvar}
          aoTrocar={troca ? setGasto : undefined}
        />
      ) : null}
    </Janela>
  );
}

/* a Conta e o Gasto dentro da janela do + (DEC-M-257): os mesmos formulários, sem outra janela por cima nem as abas Conta do mês | Gasto */
export function FormContaNova({ titulo, valor, aoFechar, ...dentro }: { titulo: string; valor: string; aoFechar: () => void } & DentroDoAdicionar) {
  const salvar = useRef<() => boolean>(() => true);
  return <FormDaConta conta={null} mes={mesChave()} aoFechar={aoFechar} salvarAoFechar={salvar} inicial={{ titulo, valor: valorDe(valor) }} dentro={dentro} />;
}
export function FormGastoNovo({ titulo, valor, aoFechar, ...dentro }: { titulo: string; valor: string; aoFechar: () => void } & DentroDoAdicionar) {
  const { dados } = useDados();
  const carro = carroDe(dados.carros);
  const [abastecer, setAbastecer] = useState<{ valor: number | null; dia: string; titulo: string } | null>(null);
  if (abastecer && carro) return <Abastecer l={null} c={carro} aoFechar={aoFechar} inicial={abastecer} />;
  return <FormGasto g={null} inicial={{ titulo, valor, soEu: false, bolso: BOLSO_CASA }} aoFim={aoFechar} mes={mesChave()} carro={carro} aoAbastecer={setAbastecer} dentro={dentro} />;
}

function FormDaConta({
  conta,
  mes,
  aoFechar,
  aoPagar,
  salvarAoFechar,
  inicial,
  aoTrocar,
  dentro,
}: {
  dentro?: DentroDoAdicionar;
  conta: Conta | null;
  mes: string;
  aoFechar: () => void;
  aoPagar?: () => void;
  salvarAoFechar: React.RefObject<() => boolean>;
  inicial?: Inicial;
  aoTrocar?: (r: Rascunho) => void;
}) {
  const { dados, eu } = useDados();
  const { salvarConta, tirarConta, mudarRepeticao, pagarMes } = useDinheiro();
  const { cores } = useTema();
  /* conta nova num mês que já passou (preencher os meses de antes, Gus 01/11): começa como "Uma vez" e já paga, no dia do vencimento */
  const mesPassado = !conta && mes < mesChave();
  const [jaPaga, setJaPaga] = useState(mesPassado);
  /* no Grátis, até 3 contas se repetem (Gus, 02/11): passada a conta, a nova entra só no mês dela, e tocar em "Todo mês" abre o
     Plus. A conta que já se repete continua igual */
  const { cheio } = usePerfil();
  const { gratis } = useTravas();
  const planos = useJanelaPlanos();
  const travada = cheio('bills') && !(conta && repeteDe(conta) !== '0');
  const aviso = useAviso();
  const [titulo, setTitulo] = useState(conta?.title ?? inicial?.titulo ?? '');
  const [valor, setValor] = useState(escrito(conta?.amount ?? inicial?.valor));
  const [varia, setVaria] = useState(!!conta?.variable);
  const campoNome = useNoAdicionar(dentro, { titulo, valor });
  const [dia, setDia] = useState(conta ? String(conta.due_day) : inicial?.dia ? String(inicial.dia) : '10'); // a nova já vem com o dia 10 numa pílula (DEC-M-116), e um toque muda
  const [repete, setRepete] = useState<Repete>(conta ? repeteDe(conta) : mes < mesChave() || travada ? '0' : '1');
  const [parcelas, setParcelas] = useState(conta?.installments ? String(conta.installments) : '');
  // o bolso (Casa, Pessoal, Empresa…): a conta nova vem da Casa, e só você vê as dos outros bolsos
  const [bolso, setBolso] = useState<string>(conta ? bolsoDe(conta) : BOLSO_CASA /* tudo da casa (DEC-M-228) */);
  const soEu = bolso !== BOLSO_CASA;
  const ddc = useDadosDinheiro();
  const meusBolsos = useMeusBolsos(ddc, eu ?? '');
  const [quem, setQuem] = useState(conta?.assigned_to ?? '');
  const [tipo, setTipo] = useState<string | null>(conta ? (conta.category ?? null) : null); // na nova, sem escolha, vem do nome
  const [tocouTipo, setTocouTipo] = useState(!!conta);
  const [novoTipo, setNovoTipo] = useState(false);
  const [nomeTipo, setNomeTipo] = useState('');
  const [emojiTipo, setEmojiTipo] = useState('');
  const [parte, setParte] = useState<Parte | ''>((conta?.plan_group as Parte | null) ?? '');
  /* Mais opções (optRowsHtml do PWA): o que quase ninguém muda fica numa linha com o valor, e abre ali mesmo */
  const [moeda, setMoeda] = useState(conta?.currency ?? '');
  const [codigo, setCodigo] = useState(conta?.pay_code ?? '');
  const [div, setDiv] = useState<FormDivisao>(() => divisaoDoForm(conta, dados.membros));
  const [erroDiv, setErroDiv] = useState<string | null>(null);
  const [avisar, setAvisar] = useState<string[]>(conta?.remind_also ?? []);
  const [sec, setSec] = useState<'repete' | 've' | 'inicio' | 'quem' | 'tipo' | 'parte' | 'moeda' | 'pix' | 'dividir' | 'avisar' | null>(null);
  const abrir = (k: NonNullable<typeof sec>) => setSec(x => (x === k ? null : k));
  /* o dia fora das pílulas (5, 10, 15, 20, 25): o campo de escrever */
  const [outroDia, setOutroDia] = useState(false);
  /* o dia em que a fatura do cartão fecha (IA-021): cada banco fecha num dia; vazio = 7 dias antes do vencimento */
  const [fecha, setFecha] = useState(conta?.close_day ? String(conta.close_day) : '');
  const [comeco, setComeco] = useState<string | null>(null); // o mês escolhido; sem escolha, o do mês aberto (ou o seguinte, se o dia já passou)
  const [erros, setErros] = useState<Partial<Record<'titulo' | 'valor' | 'dia' | 'parcelas' | 'fecha', string>>>({});
  const usada = !!conta && dados.pagamentos.some(p => p.bill_id === conta.id);
  const outros = dados.membros.length > 1;
  const tipoVale = tocouTipo ? tipo : tipoDaConta(titulo);
  // os tipos prontos e os que a casa criou (guardados como "emoji nome")
  const tipos = [
    ...new Set([...TIPOS_CONTA.filter(t => t !== 'Outros'), ...[...dados.contas.map(c => c.category), tipo].filter((c): c is string => !!c && !TIPOS_CONTA.includes(c)), 'Outros']),
  ];
  const quemPaga = outros && !soEu && dados.membros.length <= 3;
  const parteDoTipoVale = PARTES.find(x => x[0] === parteDoTipo(dados.planoDinheiro, tipoVale || 'Outros'))![1];

  /* conta nova que vence todo mês, aberta no mês de hoje, com um dia que já passou: a primeira vence no mês seguinte (billStart0) */
  const d = parseInt(dia, 10);
  const passou = !conta && !comeco && repete === '1' && mes === mesChave() && d >= 1 && d <= 31 && Math.min(d, diasNoMes(mes)) < deYmd(hojeStr()).getDate();
  const inicio0 = conta ? inicioDaConta(conta) : null; // o mesmo mês que a lista lê (sem start_month, o mês em que foi criada)
  const inicio = comeco ?? inicio0 ?? (passou ? somarMeses(mes, 1) : mes);
  /* a nova: o mês anterior, o aberto e o seguinte; a já criada ("Desde quando?"): os 12 meses antes do aberto até o seguinte */
  const meses = conta
    ? [...new Set([...Array.from({ length: 14 }, (_, i) => somarMeses(mes, 1 - i)), inicio])].sort().reverse()
    : [somarMeses(mes, -1), mes, somarMeses(mes, 1)];
  const moedaVale = repete === 'p' || !varia; // a conta que varia é sempre em reais
  // a conta nova com o nome de outra que já vale no mês em que ela começa: avisa antes de duplicar (Gus 10/11)
  const repetida = useMemo(() => (conta ? null : contaRepetida(dados.contas, titulo, inicio, dados.pagamentos, bolso)), [conta, dados.contas, titulo, inicio, dados.pagamentos, bolso]);
  const comQuem = outros && !soEu;

  const salvar = () => {
    const e: typeof erros = {};
    const t = titulo.replace(/\s+/g, ' ').trim().slice(0, 80);
    if (!t) e.titulo = 'Dê um nome à conta, como Luz ou Aluguel.';
    if (!(d >= 1 && d <= 31)) e.dia = 'Escreva o dia em que vence, de 1 a 31.';
    const v = lerValor(valor);
    if (Number.isNaN(v)) e.valor = 'Escreva só o número, como 150,00.';
    else if (v != null && v >= CONTA_MAX) e.valor = 'O valor passa do limite. Confira os centavos.';
    else if (!varia && v == null && repete !== 'p') e.valor = 'Escreva o valor, ou ligue "O valor muda todo mês".';
    const np = parseInt(parcelas, 10);
    if (repete === 'p' && !(np >= 2 && np <= 120)) e.parcelas = 'Escreva quantas parcelas são, de 2 a 120.';
    if (repete === 'p' && v == null && !e.valor) e.valor = 'Escreva o valor de cada parcela, como 150,00.';
    const nf = parseInt(fecha, 10), comFecha = tipoVale === 'Cartão' && repete !== '0' && repete !== 'p';
    if (comFecha && fecha && !(nf >= 1 && nf <= 31)) e.fecha = 'Escreva o dia em que a fatura fecha, de 1 a 31, ou deixe vazio.';
    if (mesPassado && jaPaga && v == null && !e.valor) e.valor = `Escreva quanto foi em ${nomeMes(mes)}, como 150,00.`;
    setErros(e);
    if (Object.keys(e).length) return false;
    const dv = comQuem ? divisaoParaGravar(div, moedaVale && !moeda ? (v as number | null) : null, dados.membros) : null;
    if (typeof dv === 'string') {
      setErroDiv(dv);
      setSec('dividir');
      return false;
    }
    const f: FormConta = {
      titulo: t,
      valor: v as number | null,
      varia: repete !== 'p' && varia,
      dia: d,
      repete,
      parcelas: repete === 'p' ? np : null,
      mes: inicio,
      soEu,
      bolso,
      quemPaga: quem || null,
      tipo: tipoVale || null,
      parte: parte || null,
      moeda: moedaVale ? moeda || null : null,
      codigo: codigo.trim() || null,
      dividir: dv,
      avisar: quem && comQuem ? avisar : null,
      // só vai quando há dia (ou já havia): a conta que não é cartão não grava nada novo
      ...(comFecha && (fecha || conta?.close_day) ? { fecha: fecha ? nf : null } : {}),
    };
    if (conta && usada && f.repete !== repeteDe(conta)) {
      // mudou a repetição de uma conta já paga: os meses pagos ficam como estavam; a regra nova vale deste mês em diante
      const r = mudarRepeticao(f, conta, mes);
      const quando = `${nomeMes(r.m)}${r.m.slice(0, 4) !== mes.slice(0, 4) ? ` de ${r.m.slice(0, 4)}` : ''}`;
      aviso(r.criou ? `Repetição mudada: vale a partir de ${quando}. Os meses pagos ficam como estavam` : `${conta.title} já está paga em ${quando}: os próximos meses saem`, {
        desfazer: r.desfazer,
      });
      return true;
    }
    if (conta) {
      const igual =
        f.titulo === conta.title &&
        (f.valor ?? null) === (conta.amount ?? null) &&
        f.varia === !!conta.variable &&
        f.dia === conta.due_day &&
        f.repete === repeteDe(conta) &&
        (f.parcelas ?? null) === (conta.installments ?? null) &&
        bolso === bolsoDe(conta) &&
        (f.soEu ? null : f.quemPaga) === (conta.assigned_to ?? null) &&
        (f.tipo ?? null) === (conta.category ?? null) &&
        (f.parte ?? null) === (conta.plan_group ?? null) &&
        f.mes === inicio0 &&
        (f.moeda ?? null) === (conta.currency ?? null) &&
        (f.codigo ?? null) === (conta.pay_code ?? null) &&
        JSON.stringify(f.dividir ?? null) === JSON.stringify(ehDividida(conta) ? conta.split : null) &&
        JSON.stringify(f.avisar?.length ? f.avisar : null) === JSON.stringify(conta.remind_also?.length ? conta.remind_also : null);
      if (igual) return true;
      const r = salvarConta(f, conta);
      /* se a mudança tira a conta do mês aberto (outro "Desde quando", outra repetição), o aviso diz para onde ela foi */
      const fora = r.conta && !contaNoMes(r.conta, mes, dados.pagamentos);
      aviso(fora ? `Conta salva: agora ela começa em ${nomeMes(f.mes)}${f.mes.slice(0, 4) !== mes.slice(0, 4) ? ` de ${f.mes.slice(0, 4)}` : ''}` : 'Conta salva', { desfazer: r.desfazer });
      return true;
    }
    const r = salvarConta(f);
    // no mês que já passou, a conta "já paga" entra com o pagamento daquele mês (a dividida e a em outra moeda seguem pela janela de pagar)
    if (mesPassado && jaPaga && v != null && !dv && !f.moeda && f.mes === mes && r.id) {
      const volta = pagarMes({ id: r.id } as Conta, mes, v, true, { dia: `${mes.slice(0, 8)}${String(Math.min(d, diasNoMes(mes))).padStart(2, '0')}` });
      aviso(`Conta de ${nomeMes(mes)} anotada como paga`, { desfazer: () => (volta(), r.desfazer()) });
      return true;
    }
    /* a mesma conta cadastrada de novo à mão, no Grátis: o convite fica no aviso, sem janela pulando (Gus, 02/11) */
    const deNovo = gratis && f.repete === '0' && dados.contas.some(c => c.recurring === false && c.month !== f.mes && chaveProduto(c.title) === chaveProduto(t));
    if (deNovo) {
      aviso(`${t} criada. No Homya Plus, ela se repete sozinha todo mês`, { desfazer: r.desfazer, alt: ['Ver o Plus', () => router.push('/eu/plus')] });
      return true;
    }
    aviso(f.mes !== mes ? `Conta criada: a primeira vence em ${curto(`${f.mes.slice(0, 8)}${String(Math.min(d, diasNoMes(f.mes))).padStart(2, '0')}`)}` : 'Conta criada', {
      desfazer: r.desfazer,
    });
    if (!f.soEu) oferecerConvite({ tipo: 'conta', titulo: t });
    return true;
  };

  /* fechar, arrastar ou "Salvar" no alto gravam o que mudou */
  const atual = useRef(salvar);
  atual.current = salvar;
  useEffect(() => {
    salvarAoFechar.current = () => atual.current();
    return () => {
      salvarAoFechar.current = () => true;
    };
  }, [salvarAoFechar]);

  const nome = (
    <Campo
      ref={campoNome}
      rotulo="Nome"
      value={titulo}
      onChangeText={v => (setTitulo(v), setErros(x => ({ ...x, titulo: undefined })))}
      placeholder="Luz, aluguel, internet"
      maxLength={80}
      erro={erros.titulo}
      aviso={!erros.titulo && repetida ? `${repetida.title} já está em ${nomeMes(inicio)}${repetida.recurring ? ', porque se repete todo mês' : ''}. Para mudar o valor deste mês, toque nela em A pagar.` : undefined}
    />
  );
  return (
    <View>
      {!conta && aoTrocar ? <GastoOuConta valor="c" aoMudar={x => x === 'g' && aoTrocar({ titulo, valor, soEu, bolso })} /> : null}
      {/* Quem vê no alto, antes do nome (Gus 12/12/2026, DEC-M-124): era uma pílula no fim da fileira */}
      {!conta || conta.created_by === eu || !conta.created_by ? <ChaveBolso valor={bolso} bolsos={meusBolsos} aoMudar={setBolso} nota={notaDoBolso(bolso, !outros, 'conta')} /> : null}
      {conta && aoPagar ? (
        <View className="flex-row items-center gap-3">
          <CirculoDoItem
            rotulo={`Pagar ${conta.title}`}
            aoTocar={() => {
              if (!atual.current()) return;
              salvarAoFechar.current = () => true;
              aoFechar();
              aoPagar();
            }}
          />
          <View className="flex-1">{nome}</View>
        </View>
      ) : (
        nome
      )}
      <Campo
        rotulo={`${repete === 'p' ? 'Valor de cada parcela' : varia ? 'Valor de costume' : 'Valor'} (${moedaVale && moeda ? MOEDAS[moeda] : 'R$'})${varia && repete !== 'p' ? ', se souber' : ''}`}
        value={valor}
        onChangeText={v => (setValor(v), setErros(x => ({ ...x, valor: undefined })))}
        mascara="decimal"
        placeholder="0,00"
        grande
        erro={erros.valor}
        aviso={erros.valor ? undefined : avisoPouco(valor)}
      />
      {/* Formulários simples (Gus 12/12/2026, DEC-M-116): só nome e valor à vista; o dia, o repete, quem paga e o bolso já vêm
          escolhidos em pílulas, e tocar numa abre só aquela escolha */}
      <PilulasProntas
        itens={[
          {
            id: 'dia',
            rotulo: repete === '1' ? 'Vence todo dia' : 'Vence no dia',
            icone: CalendarDays,
            valor: d >= 1 && d <= 31 ? `Vence dia ${d}` : 'Vence quando?',
            conteudo: fechar => (
              <PilulasEscolha
                rotulo={repete === '1' ? 'Vence todo dia' : 'Vence no dia'}
                opcoes={[...diasDeVencer(d >= 1 && d <= 31 ? d : null).map(n => ({ v: String(n), titulo: String(n) })), { v: 'outro', titulo: 'Outro' }]}
                valor={outroDia ? 'outro' : dia || null}
                aoEscolher={v => (fechar(), v === 'outro' ? setOutroDia(true) : (setOutroDia(false), setDia(v), setErros(x => ({ ...x, dia: undefined }))))}
              />
            ),
          },
          {
            id: 'repete',
            rotulo: 'Repete',
            icone: Repeat,
            valor: REPETE.find(r => r[0] === repete)?.[1] ?? 'Todo mês',
            conteudo: fechar => (
              <PilulasEscolha<Repete>
                rotulo="Repete"
                opcoes={REPETE.map(([v, titulo]) => ({ v, titulo }))}
                valor={repete}
                aoEscolher={v => (fechar(), travada && v !== '0' ? planos.abrir(fraseDoLimite('bills')) : setRepete(v))}
              />
            ),
          },
          quemPaga
            ? {
                id: 'quem',
                rotulo: 'Quem paga',
                icone: Users,
                valor:
                  div.modo === 'eq' && div.quem.length === dados.membros.length
                    ? 'Metade cada'
                    : quem
                      ? quem === eu
                        ? 'Você paga'
                        : `${dados.membros.find(m => m.user_id === quem)?.display_name.split(' ')[0] ?? 'Alguém'} paga`
                      : 'Qualquer um paga',
                conteudo: fechar => (
                  <PilulasEscolha
                    rotulo="Quem paga"
                    opcoes={[
                      ...[...dados.membros]
                        .sort((a, b) => (a.user_id === eu ? -1 : b.user_id === eu ? 1 : 0))
                        .map(m => ({ v: m.user_id, titulo: m.user_id === eu ? 'Você' : m.display_name.split(' ')[0], rosto: { nome: m.display_name, uid: m.user_id, emoji: m.avatar } })),
                      ...(comQuem ? [{ v: 'metade', titulo: 'Metade cada' }] : []),
                      { v: '', titulo: 'Qualquer um' },
                    ]}
                    valor={div.modo === 'eq' && div.quem.length === dados.membros.length ? 'metade' : quem}
                    aoEscolher={v => {
                      fechar();
                      if (v === 'metade') {
                        setQuem('');
                        setDiv({ modo: 'eq', quem: dados.membros.map(m => m.user_id), valores: {}, mexeu: [] });
                        return;
                      }
                      setQuem(v);
                      if (div.modo === 'eq' && div.quem.length === dados.membros.length) setDiv({ modo: '', quem: dados.membros.map(m => m.user_id), valores: {}, mexeu: [] });
                    }}
                  />
                ),
              }
            : null,
        ]}
      />
      {outroDia || erros.dia ? (
        <Campo
          rotulo="Vence no dia"
          value={dia}
          onChangeText={v => (setDia(v.replace(/\D/g, '').slice(0, 2)), setErros(x => ({ ...x, dia: undefined })))}
          keyboardType="number-pad"
          placeholder="10"
          erro={erros.dia}
        />
      ) : null}
      {tipoVale === 'Cartão' && repete !== '0' && repete !== 'p' ? (
        <Campo
          rotulo="A fatura fecha no dia (se souber)"
          value={fecha}
          onChangeText={v => (setFecha(v.replace(/\D/g, '').slice(0, 2)), setErros(x => ({ ...x, fecha: undefined })))}
          keyboardType="number-pad"
          placeholder={d >= 1 && d <= 31 ? String(d > 7 ? d - 7 : d + 23) : '3'}
          erro={erros.fecha}
          dica="Está na fatura do banco. O gasto até esse dia entra na fatura deste mês. Sem o dia, o Homya conta 7 dias antes do vencimento."
        />
      ) : null}
      {mesPassado ? (
        <Grupo>
          <LinhaChave titulo={`Já paga em ${nomeMes(mes)}`} ligado={jaPaga} aoMudar={v => (setJaPaga(v), setErros(x => ({ ...x, valor: undefined })))} />
        </Grupo>
      ) : null}
      {travada && !conta && !mesPassado && repete === '0' ? (
        <Nota>{`No Grátis, até ${limite('bills', true, 'free')} contas se repetem sozinhas. Esta entra só em ${nomeMes(inicio)}.`}</Nota>
      ) : null}
      {planos.janela}
      {usada && repete !== repeteDe(conta!) ? <Nota>{`Os meses já pagos ficam como estavam. A regra nova vale a partir de ${nomeMes(mes)}.`}</Nota> : null}
      {repete === 'p' ? (
        <Campo
          rotulo="Quantas parcelas"
          value={parcelas}
          onChangeText={v => (setParcelas(v.replace(/\D/g, '').slice(0, 3)), setErros(x => ({ ...x, parcelas: undefined })))}
          keyboardType="number-pad"
          placeholder="10"
          erro={erros.parcelas}
        />
      ) : null}

      {/* fechado também na conta aberta (DEC-M-116): o que foi mudado aparece à direita */}
      <MaisOpcoes
        resumo={repete === 'p' ? 'Começo, dividir, Pix e tipo' : 'Valor que muda, começo, dividir, Pix e tipo'}
        valor={[varia && repete !== 'p' ? 'Muda todo mês' : '', tipoVale && tipoVale !== 'Outros' ? semEmoji(tipoVale) : ''].filter(Boolean).join(' · ') || undefined}>
      <Grupo>
        {repete !== 'p' ? <LinhaChave titulo="O valor muda todo mês" ligado={varia} aoMudar={setVaria} /> : null}
        <Escolha
          titulo={repete === '0' ? 'Mês da conta' : repete === 'p' ? 'Primeira parcela' : conta ? 'Desde quando' : 'Começa em'}
          icone={CalendarDays}
          opcoes={meses.map(m => [m, `${Maiuscula(nomeMes(m))}${m.slice(0, 4) !== mesChave().slice(0, 4) ? ` de ${m.slice(0, 4)}` : ''}`] as [string, string])}
          valor={meses.includes(inicio) ? inicio : mes}
          aoEscolher={m => (setComeco(m), setSec(null))}
          aberta={sec === 'inicio'}
          aoAbrir={() => abrir('inicio')}
        />
        {quemPaga && quem ? (
          <Escolha
            titulo="Avisar também"
            icone={Bell}
            opcoes={[['', 'Ninguém mais'], ['all', 'A casa toda'], ...dados.membros.filter(m => m.user_id !== quem).map(m => [m.user_id, m.user_id === eu ? 'Você' : m.display_name.split(' ')[0]] as [string, string])]}
            valor={avisar.includes('all') ? 'all' : avisar.length === 1 ? avisar[0] : avisar.length ? null : ''}
            mostra={avisar.includes('all') ? 'A casa toda' : avisar.length ? avisar.map(u => (u === eu ? 'Você' : (dados.membros.find(m => m.user_id === u)?.display_name.split(' ')[0] ?? ''))).join(', ') : 'Ninguém mais'}
            aoEscolher={v => (setAvisar(v ? [v] : []), setSec(null))}
            aberta={sec === 'avisar'}
            aoAbrir={() => abrir('avisar')}
          />
        ) : null}
        {comQuem ? (
          <Escolha
            titulo="Dividir a conta"
            icone={Users}
            opcoes={[]}
            valor={null}
            mostra={div.modo ? `${{ eq: 'Igual', val: 'Por valor', pct: 'Por %' }[div.modo]} · ${div.quem.length}` : 'Não'}
            aoEscolher={() => {}}
            aberta={sec === 'dividir'}
            aoAbrir={() => abrir('dividir')}
          />
        ) : null}
        {moedaVale ? (
          <Escolha
            titulo="Moeda"
            icone={Coins}
            opcoes={[
              ['', 'Real'],
              ['USD', 'Dólar'],
              ['EUR', 'Euro'],
            ]}
            valor={moeda}
            aoEscolher={v => (setMoeda(v), setSec(null))}
            aberta={sec === 'moeda'}
            aoAbrir={() => abrir('moeda')}
          />
        ) : null}
        <Escolha
          titulo="Pix ou boleto"
          icone={QrCode}
          opcoes={[]}
          valor={null}
          mostra={codigo.trim() ? 'Salvo' : 'Nenhum'}
          aoEscolher={() => {}}
          aberta={sec === 'pix'}
          aoAbrir={() => abrir('pix')}
          extra={
            <EntradaDeTexto
              accessibilityLabel="Pix ou linha do boleto"
              value={codigo}
              onChangeText={setCodigo}
              placeholder="Chave Pix ou linha do boleto"
              placeholderTextColor={cores.exemplo}
              maxLength={300}
              autoCapitalize="none"
              className="mt-2 min-h-[48px] rounded-full border border-input bg-card px-4 font-regular text-campo text-foreground outline-none focus:border-ring"
            />
          }
        />
        <Escolha
          titulo="Tipo"
          icone={iconeDaLinha(tipoVale)}
          icones={iconeDoTipo}
          /* os prontos sem emoji; os que a casa criou com o emoji dela; "Novo tipo" abre o nome e o ícone ali mesmo */
          opcoes={[...tipos.map(t => [t, t] as [string, string]), ['+novo', 'Novo tipo…']]}
          valor={novoTipo ? '+novo' : tipoVale}
          mostra={tipoVale || 'Outros'}
          aoEscolher={t => (t === '+novo' ? setNovoTipo(true) : (setNovoTipo(false), setTipo(t), setTocouTipo(true), setSec(null)))}
          aberta={sec === 'tipo'}
          aoAbrir={() => abrir('tipo')}
          extra={
            novoTipo ? (
              <View className="pb-1">
                <View className="flex-row gap-3">
                  <View className="w-20">
                    <Campo rotulo="Ícone" value={emojiTipo} onChangeText={v => setEmojiTipo(Array.from(v.trim()).slice(-2).join(''))} placeholder="🐶" maxLength={4} />
                  </View>
                  <View className="flex-1">
                    <Campo rotulo="Nome do tipo" value={nomeTipo} onChangeText={setNomeTipo} placeholder="Pet, Filhos, Igreja" maxLength={24} autoFocus />
                  </View>
                </View>
                <Botao
                  titulo="Criar tipo"
                  tipo="contorno"
                  pequeno
                  onPress={() => {
                    const n = nomeTipo.replace(/\s+/g, ' ').trim();
                    if (!n) return;
                    const t = `${emojiTipo ? `${emojiTipo} ` : ''}${n[0].toUpperCase()}${n.slice(1)}`;
                    setTipo(t);
                    setTocouTipo(true);
                    setNovoTipo(false);
                    setNomeTipo('');
                    setEmojiTipo('');
                    setSec(null);
                  }}
                />
              </View>
            ) : null
          }
        />
        {semPlano(dados.planoDinheiro) ? null : (
        <Escolha<Parte | ''>
          titulo="Parte no plano"
          icone={PieChart}
          opcoes={[['', `Do tipo (${parteDoTipoVale})`], ...PARTES.map(([g, nome]) => [g, nome] as [Parte, string])]}
          valor={parte}
          mostra={parte ? PARTES.find(x => x[0] === parte)![1] : parteDoTipoVale}
          aoEscolher={v => (setParte(v), setSec(null))}
          aberta={sec === 'parte'}
          aoAbrir={() => abrir('parte')}
        />
        )}
      </Grupo>
      </MaisOpcoes>
      {sec === 'dividir' && comQuem ? (
        <PaginaDividir f={div} aoMudar={x => (setDiv(x), setErroDiv(null))} valor={moedaVale && !moeda ? lerValor(valor) : null} erro={erroDiv} />
      ) : null}
      {sec === 'pix' ? <Nota>Na hora de pagar, um toque copia.</Nota> : null}
      {sec === 'moeda' ? <Nota>{moeda ? 'Entra no total em reais pela cotação do dia. Ao pagar, você anota quanto saiu em reais.' : 'Conta em dólar ou euro? O total em reais usa a cotação do dia.'}</Nota> : null}
      {sec === 'avisar' ? <Nota>Se ninguém marcar como paga, o lembrete chega para quem paga e para quem você escolheu.</Nota> : null}
      {!conta && passou ? (
        <Nota>{`Dia ${d} já passou: a primeira vence em ${nomeMes(inicio)}. Já está atrasada? Em Mais detalhes, toque em ${Maiuscula(nomeMes(mes))}.`}</Nota>
      ) : null}
      {sec === 'tipo' ? (
        <Nota>
          {tocouTipo
            ? 'O tipo separa as contas nas Análises e no Plano.'
            : 'O tipo separa as contas nas Análises e no Plano. Sem escolher, o Homya sugere pelo nome (luz → Energia).'}
        </Nota>
      ) : null}
      {sec === 'parte' ? (
        <Nota>
          {parte
            ? `Só esta conta entra em ${PARTES.find(x => x[0] === parte)![1]}. As outras de ${semEmoji(tipoVale || 'Outros')} seguem o tipo.`
            : `Segue o tipo: ${semEmoji(tipoVale || 'Outros')} está em ${parteDoTipoVale}.`}
        </Nota>
      ) : null}

      {conta ? <LinhaRevisao t="b" item={conta} m={mes} /> : null}
      {conta ? (
        <>
          <Botao
            titulo={usada ? 'Encerrar a conta' : 'Excluir'}
            tipo="perigo"
            className="mt-2"
            onPress={() => {
              salvarAoFechar.current = () => true;
              aoFechar();
              const r = tirarConta(conta);
              aviso(r.encerrou ? `${conta.title} encerrada: some dos próximos meses` : `${conta.title} excluída`, { desfazer: r.desfazer });
            }}
          />
        </>
      ) : (
        <Botao titulo="Criar" onPress={() => salvar() && aoFechar()} />
      )}
    </View>
  );
}

/* ---------- pagar o mês ---------- */
/* quem recebe o aviso de conta paga (o gatilho do banco avisa a casa, menos quem marcou; supabase/functions/push onBillPaid): "Marcel", "Ana e Léo", "A casa" */
function quemSabe(membros: { user_id: string; display_name: string }[], por: string) {
  const outros = membros.filter(m => m.user_id !== por).map(m => m.display_name.split(' ')[0]);
  return outros.length === 1 ? `${outros[0]} recebe` : outros.length === 2 ? `${outros[0]} e ${outros[1]} recebem` : 'Quem mora com você recebe';
}
export function JanelaPagar({ alvo, aoFechar, aoAbrirConta }: { alvo: { c: Conta; k: string } | null; aoFechar: () => void; aoAbrirConta: (c: Conta) => void }) {
  return (
    <Janela aberta={!!alvo} titulo={alvo ? `Pagar ${alvo.c.title}` : ''} aoFechar={aoFechar}>
      {alvo ? <Pagar key={`${alvo.c.id}${alvo.k}`} c={alvo.c} k={alvo.k} aoFechar={aoFechar} aoAbrirConta={aoAbrirConta} /> : null}
    </Janela>
  );
}

function Pagar({ c, k, aoFechar, aoAbrirConta }: { c: Conta; k: string; aoFechar: () => void; aoAbrirConta: (c: Conta) => void }) {
  const d = useDadosDinheiro();
  const { pagarMes, despagar, deixarMes } = useDinheiro();
  const aviso = useAviso();
  const p = pagamentoDe(c, k, d.pagamentos),
    ant = pagamentoDe(c, mesAntes(c, k), d.pagamentos);
  const a = valorDoMes(c, k, d.pagamentos, d.gastos, hojeStr(), d.cotacao);
  // o pago; o fixo (em dólar ou euro, já em reais pela cotação do dia); na que varia, o valor de costume, se houver (o do mês anterior fica embaixo, com "Usar")
  const inicial = p ? Number(p.amount) : !a.nada && c.amount != null ? a.v : null;
  const [valor, setValor] = useState(escrito(inicial));
  const [erro, setErro] = useState<string | null>(null);
  const { eu } = useDados();
  const hoje = hojeStr();
  const [por, setPor] = useState(p?.paid_by ?? eu ?? '');
  const [dia, setDia] = useState(p?.paid_on ?? hoje);
  /* o dia: hoje, ontem, anteontem, o do vencimento (quando já passou) e o que estava gravado */
  const venc = `${k.slice(0, 8)}${String(Math.min(c.due_day, diasNoMes(k))).padStart(2, '0')}`;
  const dias = [...new Set([hoje, somarDias(hoje, -1), somarDias(hoje, -2), ...(venc < hoje ? [venc] : []), ...(p?.paid_on ? [p.paid_on] : [])])].sort().reverse();
  const nomeDia = (x: string) => (x === hoje ? 'Hoje' : x === somarDias(hoje, -1) ? 'Ontem' : x === somarDias(hoje, -2) ? 'Anteontem' : `${curto(x)}${x === venc ? ' (vencimento)' : ''}`);
  const varios = d.membros.length > 1 && !c.private;
  const nomeDoMes = `${nomeMes(k)}${k.slice(0, 4) !== hoje.slice(0, 4) ? ` de ${k.slice(0, 4)}` : ''}`;
  const nomeAnt = `${nomeMes(mesAntes(c, k))}${c.yearly ? ` de ${mesAntes(c, k).slice(0, 4)}` : ''}`;

  if (ehDividida(c) && d.membros.length > 1) return <PagarDividida c={c} k={k} total={a.v} aoFechar={aoFechar} aoAbrirConta={aoAbrirConta} />;

  const gravar = (pago: boolean) => {
    const v = lerValor(valor);
    if (v == null || Number.isNaN(v)) return setErro('Escreva o valor pago, como 150,00.');
    if (v >= CONTA_MAX) return setErro('O valor passa do limite. Confira os centavos.');
    const desfazer = pagarMes(c, k, v, pago, pago ? { por: varios ? por : eu ?? undefined, dia } : undefined);
    aoFechar();
    const dif = ant && Number(ant.amount) ? ((v - Number(ant.amount)) / Number(ant.amount)) * 100 : null;
    aviso(
      `${c.title}: ${pago ? 'paga' : 'valor anotado'}${dif && Math.abs(dif) >= 0.05 ? ` (${dif > 0 ? '+' : '−'}${Math.abs(dif).toFixed(1).replace('.', ',')}% em relação a ${nomeAnt})` : ''}`,
      { desfazer },
    );
  };

  return (
    <View>
      {/* Redesenho etapa 2 (Gus, 10/12/2026, print 20): de quando é a conta, o valor grande, quem pagou e quando em pílulas e,
          embaixo, quem fica sabendo (o aviso de conta paga do banco, push_bill_paid; a regra não muda) */}
      <Texto estilo="detalhe" tom="suave" className="-mt-2 mb-4 px-2">
        {`${venc < hoje ? 'Venceu' : 'Vence'} ${venc === hoje ? 'hoje' : curto(venc)} · ${c.private ? 'só sua' : 'conta da casa'}${k.slice(0, 7) !== hoje.slice(0, 7) ? ` · ${nomeDoMes}` : ''}`}
      </Texto>
      <Campo
        rotulo="Valor pago (R$)"
        value={valor}
        onChangeText={v => (setValor(v), setErro(null))}
        mascara="decimal"
        placeholder={ant ? escrito(Number(ant.amount)) : '0,00'}
        selectTextOnFocus
        grande
        erro={erro}
        aviso={erro ? undefined : avisoPouco(valor)}
        dica={!erro && !p && c.amount != null && valor === escrito(inicial) ? 'Igual ao de costume. Toque para mudar.' : undefined}
      />
      {c.currency && !p ? (
        <Nota>
          {a.nada
            ? `Conta em ${MOEDAS[c.currency] ?? c.currency}: sem a cotação de hoje (sem internet). Escreva quanto saiu em reais.`
            : `${MOEDAS[c.currency] ?? c.currency} ${escrito(Number(c.amount))} pela cotação de hoje. Escreva quanto saiu em reais, se foi outro valor.`}
        </Nota>
      ) : null}
      {ant ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`Usar o valor de ${nomeAnt}: ${brl(Number(ant.amount))}`}
          onPress={() => setValor(escrito(Number(ant.amount)))}
          className="-mt-2 mb-4 min-h-toque justify-center px-2">
          <Texto estilo="detalhe" tom="suave">
            {`Em ${nomeAnt}: ${brl(Number(ant.amount))}. `}
            <Texto estilo="detalhe" className="font-semi">
              Usar
            </Texto>
          </Texto>
        </Pressable>
      ) : null}
      {varios ? (
        <PilulasEscolha
          rotulo="Quem pagou"
          opcoes={[...d.membros]
            .sort((x, y) => (x.user_id === eu ? -1 : y.user_id === eu ? 1 : 0))
            .map(m => ({ v: m.user_id, titulo: m.user_id === eu ? 'Você' : m.display_name.split(' ')[0], rosto: { nome: m.display_name, uid: m.user_id, emoji: m.avatar } }))}
          valor={por}
          aoEscolher={setPor}
        />
      ) : null}
      <PilulasEscolha rotulo="Quando" opcoes={dias.map(x => ({ v: x, titulo: nomeDia(x) }))} valor={dia} aoEscolher={setDia} />
      {/* conta só sua não avisa ninguém (onBillPaid em supabase/functions/push pula a privada) */}
      {varios && !paga(p) && !c.private ? (
        <View className="mb-4 flex-row items-center gap-3 rounded-[20px] bg-card px-4 py-3">
          <Icone icone={Bell} tamanho={18} cor="muted-foreground" />
          <Texto estilo="detalhe" tom="suave" className="flex-1">
            {`${quemSabe(d.membros, eu ?? '')} o aviso: “${d.membros.find(m => m.user_id === por)?.display_name.split(' ')[0] ?? 'Alguém'} pagou ${c.title}${(lerValor(valor) ?? 0) > 0 ? ` (${brl(lerValor(valor) ?? 0)})` : ''}.”`}
          </Texto>
        </View>
      ) : null}
      {c.pay_code ? (
        <View className="mb-4">
          <CodigoParaPagar codigo={c.pay_code} />
        </View>
      ) : null}
      <Botao titulo={paga(p) ? 'Salvar' : 'Marcar como paga'} onPress={() => gravar(true)} />
      {!paga(p) ? (
        <Texto estilo="detalhe" tom="suave" className="mt-2 text-center">
          Errou? Dá para desfazer logo depois.
        </Texto>
      ) : null}
      {!paga(p) && c.variable ? <Botao titulo="Só anotar o valor (ainda não paguei)" tipo="texto" className="mt-2" onPress={() => gravar(false)} /> : null}
      {/* a atrasada acompanha nos meses seguintes até ser paga; "Deixar em outubro" a deixa no mês dela, sem pagar (Gus 04/11) */}
      {!paga(p) && venc < hoje && !deixada(p) ? (
        <Botao
          titulo={`Deixar em ${nomeDoMes} sem pagar`}
          tipo="texto"
          className="mt-2"
          onPress={() => {
            const desfazer = deixarMes(c, k, a.nada ? 0 : a.v);
            aoFechar();
            aviso(`${c.title} fica em ${nomeDoMes}, sem pagar, e não aparece mais como atrasada`, { desfazer });
          }}
        />
      ) : null}
      {deixada(p) ? (
        <Botao
          titulo="Voltar a lembrar desta conta"
          tipo="texto"
          className="mt-2"
          onPress={() => {
            const desfazer = deixarMes(c, k, 0, false);
            aoFechar();
            aviso(`${c.title} de ${nomeDoMes} volta a aparecer como atrasada`, { desfazer });
          }}
        />
      ) : null}
      {p ? (
        <Botao
          titulo={paga(p) ? 'Desfazer o pagamento' : 'Apagar o valor anotado'}
          tipo="perigo"
          className="mt-2"
          onPress={() => {
            const desfazer = despagar(p);
            aoFechar();
            aviso(paga(p) ? 'Pagamento desfeito' : 'Valor anotado apagado', { desfazer });
          }}
        />
      ) : null}
      <Botao titulo="Mudar a conta" tipo="texto" className="mt-2" onPress={() => (aoFechar(), aoAbrirConta(c))} />
    </View>
  );
}

/* ---------- gastos do dia a dia ---------- */
/* o que já foi escrito passa de uma janela para a outra ao trocar Gasto | Conta mensal */
/* dia e tipo: o que foi escolhido na janela rápida do + (DEC-M-217) e vale no Novo gasto aberto pelo "Mais detalhes" */
export type Rascunho = { titulo: string; valor: string; soEu: boolean; bolso?: string; dia?: string; tipo?: string | null };
type Pagina =
  | { tipo: 'lista' }
  | { tipo: 'novo'; r?: Rascunho }
  | { tipo: 'um'; g: Gasto }
  | { tipo: 'conta'; r: Rascunho }
  | { tipo: 'abastecer'; valor: number | null; dia: string; titulo: string };

/* Gasto ou conta mensal: a escolha vem antes dos campos, no alto das duas janelas novas (gtipoHtml do PWA, como Despesa e
   Receita no Mobills); trocar leva o nome, o valor e quem vê */
function GastoOuConta({ valor, aoMudar }: { valor: 'g' | 'c'; aoMudar: (v: 'g' | 'c') => void }) {
  /* abas sublinhadas, com a conta do mês primeiro (redesenho etapa 2, print 20) */
  return (
    <View className="mb-5">
      <AbasSeda
        rotulo="Conta do mês ou gasto"
        opcoes={[
          ['c', 'Conta do mês'],
          ['g', 'Gasto'],
        ]}
        valor={valor}
        aoMudar={aoMudar}
      />
    </View>
  );
}

/* so: os gastos que a linha de Finanças somou (a visão aberta: Seu, Da casa ou Tudo), para a lista bater com o número da linha;
   nota: uma frase sobre o que ficou de fora (em Seu, os da casa já estão na sua parte) */
/* bolso: o Novo gasto aberto com um bolso à vista em Finanças (Empresa…) já vem nele */
type Recorte = { vista?: Vista; inicio?: VistaExtrato; nota?: string; aoEntrada?: (x: Extra | null) => void; bolso?: string | null };
export function JanelaGastos({ aberta, mes, novo, aoFechar, ...r }: { aberta: boolean; mes: string; novo?: boolean; aoFechar: () => void } & Recorte) {
  return aberta ? <Gastos mes={mes} novo={!!novo} aoFechar={aoFechar} {...r} /> : null;
}

/* a janela monta aberta: começa na lista do mês ou direto no Novo gasto */
function Gastos({ mes, novo, aoFechar, vista = 'tudo', inicio = 'saiu', nota, aoEntrada, bolso }: { mes: string; novo: boolean; aoFechar: () => void } & Recorte) {
  const { dados, eu } = useDados();
  const { cheio } = usePerfil();
  /* no limite de gastos do Grátis (60 por mês), o Novo gasto abre o Homya Plus no lugar; vale para toda porta (Finanças, o + e a Busca).
     Conta ao abrir, para o gasto que acabou de entrar não trocar a janela por baixo da pessoa */
  const [limite, setLimite] = useState(() => novo && cheio('gastos'));
  const [pg, setPg] = useState<Pagina>(novo ? { tipo: 'novo' } : { tipo: 'lista' });
  const salvarConta = useRef<() => boolean>(() => true);
  const dep = dados.membros.find(m => m.user_id === eu)?.role === 'dependent';
  const carro = dep ? null : carroDe(dados.carros);
  const titulo =
    pg.tipo === 'lista'
      ? `Extrato de ${nomeMes(mes)}`
      : pg.tipo === 'novo'
        ? 'Novo gasto'
        : pg.tipo === 'conta'
          ? 'Nova conta'
          : pg.tipo === 'abastecer'
            ? 'Abastecer'
            : pg.g.title;
  const lista = () => (novo ? aoFechar() : setPg({ tipo: 'lista' }));
  if (limite) return <JanelaPlanos aberta motivo={fraseDoLimite('gastos')} aoFechar={novo ? aoFechar : () => setLimite(false)} />;
  return (
    <Janela aberta titulo={titulo} aoFechar={aoFechar} aoVoltar={pg.tipo !== 'lista' && !novo ? lista : undefined}>
      {pg.tipo === 'lista' ? (
        <Extrato
          mes={mes}
          vista={vista}
          inicio={inicio}
          nota={nota}
          aoAbrir={g => setPg({ tipo: 'um', g })}
          aoNovo={() => (cheio('gastos') ? setLimite(true) : setPg({ tipo: 'novo' }))}
          aoEntrada={aoEntrada ? x => (aoFechar(), aoEntrada(x)) : undefined}
        />
      ) : pg.tipo === 'conta' ? (
        <FormDaConta
          conta={null}
          mes={mes}
          aoFechar={aoFechar}
          salvarAoFechar={salvarConta}
          inicial={{ titulo: pg.r.titulo, valor: valorDe(pg.r.valor), soEu: pg.r.soEu, bolso: pg.r.bolso }}
          aoTrocar={r => setPg({ tipo: 'novo', r })}
        />
      ) : pg.tipo === 'abastecer' && carro ? (
        <Abastecer l={null} c={carro} aoFechar={aoFechar} inicial={{ valor: pg.valor, dia: pg.dia, titulo: pg.titulo }} />
      ) : pg.tipo === 'novo' || pg.tipo === 'um' ? (
        <FormGasto
          key={pg.tipo === 'um' ? pg.g.id : 'novo'}
          g={pg.tipo === 'um' ? pg.g : null}
          inicial={pg.tipo === 'novo' ? (pg.r ?? (bolso != null ? { titulo: '', valor: '', soEu: bolso !== BOLSO_CASA, bolso } : undefined)) : undefined}
          aoFim={lista}
          aoTrocar={pg.tipo === 'novo' && !dep ? r => setPg({ tipo: 'conta', r }) : undefined}
          mes={mes}
          carro={carro}
          aoAbastecer={x => setPg({ tipo: 'abastecer', ...x })}
        />
      ) : null}
    </Janela>
  );
}

/* Extrato do mês (SHEETS.gastos do PWA): Saiu · Entrou · Tudo, o resumo (entrou, saiu, sobrou até agora), para onde foi e a
   lista por dia, o mais novo em cima. A linha Gastos abre em Saiu; as entradas abrem em Entrou. */
export type VistaExtrato = 'saiu' | 'entrou' | 'tudo';
const VISTA_DO_EXTRATO: Record<VistaExtrato, string> = { saiu: 'o que saiu', entrou: 'o que entrou', tudo: 'o que entrou e saiu' };
/* o texto do toque diz o que vem, não o que já está na tela (DEC-M-258) */
const VER_NO_EXTRATO: Record<VistaExtrato, string> = { saiu: 'Ver só o que saiu', entrou: 'Ver o que entrou', tudo: 'Ver tudo' };
const PROXIMA_VISTA: Record<VistaExtrato, VistaExtrato> = { saiu: 'entrou', entrou: 'tudo', tudo: 'saiu' };
/* busca: na página dos gastos, só as linhas com essas letras no nome (sem acento, sem maiúscula) */
export function Extrato({
  mes,
  vista,
  inicio,
  aoAbrir,
  aoNovo,
  aoEntrada,
  nota,
  busca = '',
  naPagina = false,
}: {
  mes: string;
  vista: Vista;
  inicio: VistaExtrato;
  aoAbrir: (g: Gasto) => void;
  aoNovo: () => void;
  aoEntrada?: (x: Extra | null) => void;
  nota?: string;
  busca?: string;
  /* na página dos gastos, a capa já diz o que saiu e Categorias já divide: sem o resumo nem a barra */
  naPagina?: boolean;
}) {
  const { dados, eu } = useDados();
  const d = useDadosDinheiro();
  const { excluirGasto } = useDinheiro();
  const aviso = useAviso();
  const hoje = hojeStr();
  const [v, setV] = useState<VistaExtrato>(inicio);
  const E = useMemo(() => extratoDoMes(d, mesDinheiro(d, mes, eu ?? '', hoje, false, vista), eu ?? ''), [d, mes, eu, hoje, vista]);
  const dep = dados.membros.find(m => m.user_id === eu)?.role === 'dependent';
  const q = semAcento(busca.trim());
  const lista = (v === 'entrou' ? E.entrou : v === 'saiu' ? E.saiu : [...E.entrou, ...E.saiu]).filter(x => !q || semAcento(x.t).includes(q)).sort(
    (a, b) => (b.d || '9').localeCompare(a.d || '9') || String(b.at ?? '').localeCompare(String(a.at ?? '')),
  );
  const dias = [...new Set(lista.map(x => x.d))];
  const somaDia = (dia: string) => centavos(lista.filter(x => x.d === dia).reduce((s, x) => s + (x.entrou ? x.v : -x.v), 0));
  const nomeDia = (dia: string) => (!dia ? 'No mês' : dia === hoje ? 'Hoje' : dia === somarDias(hoje, -1) ? 'Ontem' : curto(dia));
  const nome = (id: string) => dados.membros.find(m => m.user_id === id)?.display_name ?? '';
  const sobra = centavos(E.totalEntrou - E.totalSaiu);
  const linha = (x: LinhaExtrato, i: number) => {
    const g = x.g,
      dono = g?.user_id ?? x.x?.user_id,
      meu = !!dono && dono === eu;
    const cartao = g?.bill_id ? dados.contas.find(c => c.id === g.bill_id) : null;
    const icone = x.entrou ? Wallet : g ? Receipt : x.c === 'Mercado' ? ShoppingCart : x.c === 'Transporte' && !g ? Fuel : FileText;
    return (
      <LinhaItem
        key={`${x.d}${x.t}${i}`}
        icone={icone}
        titulo={x.t}
        detalhe={[
          (dono && !meu && dados.membros.length > 1 ? nome(dono) : g ? semEmoji(x.c ?? 'Outros') : (x.sub ?? '')) + ((g ?? x.x)?.private ? ` · ${marcaDoBolso((g ?? x.x)!, dados.membros.length < 2)}` : ''),
          cartao ? cartao.title : '',
        ].filter(Boolean)}
        direita={`${x.entrou ? '+' : '−'} ${brl(x.v)}`}
        aoTocar={g ? () => aoAbrir(g) : x.x && meu && aoEntrada ? () => aoEntrada(x.x!) : undefined}
        rotuloTocar={`Abrir ${x.t}`}
        acoes={
          g && meu && !dep
            ? [{ titulo: 'Excluir', icone: Trash2, perigo: true, aoTocar: () => aviso(`${g.title} excluído`, { desfazer: excluirGasto(g) }) }]
            : undefined
        }
      />
    );
  };
  return (
    <>
      {/* é um filtro, não uma seção (Homya Seda, sem fileira de pílulas): um texto à direita que troca o que saiu › o que entrou › tudo */}
      <View className="mb-2 flex-row justify-end">
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`Mostrando ${VISTA_DO_EXTRATO[v]}. ${VER_NO_EXTRATO[PROXIMA_VISTA[v]]}`}
          onPress={() => setV(PROXIMA_VISTA[v])}
          className="min-h-toque justify-center px-1">
          <Texto estilo="detalhe" tom="suave">
            {VER_NO_EXTRATO[PROXIMA_VISTA[v]]}
          </Texto>
        </Pressable>
      </View>
      {naPagina ? null : (
      <Grupo brilho>
        <View className="min-h-toque flex-row items-center px-4 py-2">
          <Texto className="flex-1">Entrou</Texto>
          <Texto className="font-semi" tom="feito">{`+ ${brl(E.totalEntrou)}`}</Texto>
        </View>
        <View className="min-h-toque flex-row items-center px-4 py-2">
          <Texto className="flex-1">Saiu</Texto>
          <Texto className="font-semi">{`− ${brl(E.totalSaiu)}`}</Texto>
        </View>
        <View className="min-h-toque flex-row items-center px-4 py-2">
          <Texto className="flex-1 font-semi">Sobrou até agora</Texto>
          <Texto className="font-semi" tom={sobra < 0 ? 'atrasado' : 'normal'}>
            {brl(sobra)}
          </Texto>
        </View>
      </Grupo>
      )}
      {v === 'saiu' && E.totalSaiu > 0 && !naPagina ? (
        <Grupo brilho rotulo="Para onde foi">
          <View className="px-4 py-4">
            <BarraDividida rotulo="Saídas por tipo" partes={E.tipos.map(([c, n]) => ({ nome: c, v: n, valor: brl(n) }))} />
          </View>
        </Grupo>
      ) : null}
      {lista.length ? (
        dias.map((dia, j) => {
          const s = somaDia(dia);
          return (
            <Grupo key={dia || 'mes'} rotulo={`${nomeDia(dia)} · ${s < 0 ? '−' : '+'} ${brl(Math.abs(s))}`} nota={j === dias.length - 1 && v !== 'entrou' ? nota : undefined}>
              {lista.filter(x => x.d === dia).map(linha)}
            </Grupo>
          );
        })
      ) : (
        <Grupo>
          {q ? (
            <Vazio icone={Receipt} titulo={`Nada com “${busca.trim()}”`} texto={`Confira o nome ou procure em outro mês: a busca olha só ${nomeMes(mes)}.`} />
          ) : (
            <Vazio
              icone={v === 'entrou' ? Wallet : Receipt}
              titulo={v === 'entrou' ? `Nada entrou em ${nomeMes(mes)}` : `Nenhum gasto em ${nomeMes(mes)}`}
              texto={v === 'entrou' ? 'Anote um freela ou um dinheiro que entrou.' : 'Anote o que sai no dia a dia: padaria, Uber, farmácia.'}
            />
          )}
        </Grupo>
      )}
      {dep ? null : v === 'entrou' ? (
        aoEntrada ? <Botao titulo="Nova entrada" icone={Plus} onPress={() => aoEntrada(null)} /> : null
      ) : (
        <>
          <Botao titulo="Novo gasto" icone={Plus} onPress={aoNovo} />
          {v === 'tudo' && aoEntrada ? <Botao titulo="Anotar entrada" tipo="texto" className="mt-2" onPress={() => aoEntrada(null)} /> : null}
        </>
      )}
    </>
  );
}

const semAcento = (t: string) => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();

/* o gasto aberto para mudar, nas páginas (Gastos e a categoria): a mesma janela do Novo gasto, com o gasto já preenchido */
export function JanelaGasto({ g, aoFechar }: { g: Gasto | null; aoFechar: () => void }) {
  const { dados, eu } = useDados();
  const dep = dados.membros.find(m => m.user_id === eu)?.role === 'dependent';
  const carro = dep ? null : carroDe(dados.carros);
  return (
    <Janela aberta={!!g} titulo={g?.title ?? ''} aoFechar={aoFechar}>
      {g ? <FormGasto key={g.id} g={g} aoFim={aoFechar} carro={carro} /> : null}
    </Janela>
  );
}

/* "gasolina 200" anotado como gasto: com carro, a janela oferece anotar como abastecimento, que entra no Carro (GASTO_CARRO) */
const GASTO_CARRO = /\b(gasolina|etanol|[áa]lcool|diesel|posto|combust[íi]vel|abasteci)/i;
function FormGasto({
  g,
  aoFim,
  inicial,
  aoTrocar,
  carro,
  aoAbastecer,
  mes,
  dentro,
}: {
  dentro?: DentroDoAdicionar;
  g: Gasto | null;
  aoFim: () => void;
  inicial?: Rascunho;
  aoTrocar?: (r: Rascunho) => void;
  /* o mês aberto em Finanças: num mês que já passou, o gasto novo começa no último dia dele (para preencher meses de antes) */
  mes?: string;
  carro?: Carro | null;
  aoAbastecer?: (x: { valor: number | null; dia: string; titulo: string }) => void;
}) {
  const lin = useAberta();
  const { dados, eu } = useDados();
  const { anotarGasto, mudarGasto, excluirGasto, pagarMes } = useDinheiro();
  const { anotarParcelado } = useParcelas();
  const aviso = useAviso();
  const hoje = hojeStr();
  const responsaveis = dados.membros.filter(m => m.role !== 'dependent').map(m => m.user_id);
  const cartoes = cartoesDaFatura(dados.contas, eu ?? '');
  /* o último jeito de pagar fica escolhido (quem usa o cartão para tudo não escolhe toda vez) */
  const ultimoCartao = () => {
    const l = dados.gastos.filter(x => x.user_id === eu).sort((a, b) => String(b.created_at).localeCompare(String(a.created_at)))[0];
    return l?.bill_id && cartoes.some(c => c.id === l.bill_id) ? l.bill_id : '';
  };
  const [lerNota, setLerNota] = useState(false);
  const [valor, setValor] = useState(g ? escrito(g.amount) : (inicial?.valor ?? ''));
  const [titulo, setTitulo] = useState(g?.title ?? inicial?.titulo ?? '');
  const campoValor = useNoAdicionar(dentro, { titulo, valor });
  /* no Grátis, passado o limite do mês, a janela do + deixa escrever e o Plus abre ao criar */
  const { cheio } = usePerfil();
  const planos = useJanelaPlanos();
  const [dia, setDia] = useState(g?.day ?? inicial?.dia ?? diaDoGastoNovo(mes, hoje));
  const [tipo, setTipo] = useState<string | null>(g ? (g.category ?? null) : (inicial?.tipo ?? null)); // no novo, sem escolha, vem do nome
  const [cartao, setCartao] = useState<string>(() => (g ? (g.bill_id ?? '') : ultimoCartao()));
  /* como pagou (lote 1b, Gus 12/12 10:15Z): Pix e Débito são na hora; Cartão leva o cartão e as vezes (número livre) */
  const [jeito, setJeito] = useState<'pix' | 'debito' | 'cartao'>(() => (cartao ? 'cartao' : 'pix'));
  const [vezes, setVezes] = useState(1);
  const [parcelaTxt, setParcelaTxt] = useState('');
  const [div, setDiv] = useState<FormDivGasto>(() => divGastoDoForm(g, eu ?? '', responsaveis));
  const [erroDiv, setErroDiv] = useState<string | null>(null);
  const [verDiv, setVerDiv] = useState(false);
  const dias = [hoje, somarDias(hoje, -1), somarDias(hoje, -2)];
  const [outro, setOutro] = useState(!dias.includes(dia));
  const [outroTxt, setOutroTxt] = useState(dias.includes(dia) ? '' : `${dia.slice(8, 10)}/${dia.slice(5, 7)}${dia.slice(0, 4) !== hoje.slice(0, 4) ? `/${dia.slice(0, 4)}` : ''}`);
  const [erros, setErros] = useState<Partial<Record<'valor' | 'titulo' | 'dia', string>>>({});
  const meu = !g || g.user_id === eu;
  // o bolso (Casa, Pessoal, Empresa…): sem escolha, morando sozinho(a) vem do tipo (Mercado e Casa na Casa, o resto Pessoal)
  const sozinho = dados.membros.length < 2;
  const [bolsoSel, setBolso] = useState<string | null>(g ? bolsoDe(g) : null /* tudo da casa (DEC-M-228) */);
  // o limite do tipo (Finanças › Plano), à vista ao anotar: quanto ainda dá no mês (gastoLimTxt)
  const dd = useDadosDinheiro();
  const tipoVale = tipo ?? tipoDoGasto(titulo),
    kDia = `${dia.slice(0, 8)}01`;
  const tipos = [...new Set([...GASTO_TIPOS.map(t => t[0]), tipoVale, 'Outros'])];
  /* sem escolha, sempre a Casa: no Homya tudo é da casa (DEC-M-228; antes, morando sozinho, vinha do tipo) */
  const bolso = bolsoSel ?? BOLSO_CASA,
    soEu = bolso !== BOLSO_CASA;
  const meusBolsos = useMeusBolsos(dd, eu ?? '');
  const lim = !g ? limiteDoTipo(dd, dados.planoDinheiro, tipoVale, kDia, eu ?? '', hoje, 'tudo') : null;
  const doCartao = cartoes.find(c => c.id === cartao);
  const v0 = valorDe(valor);
  const jeitoV = cartao ? 'cartao' : jeito === 'cartao' && cartoes.length ? 'pix' : jeito;
  const nVezes = !g && jeitoV === 'cartao' ? vezes : 1;
  const pDigitada = valorDe(parcelaTxt);
  const valoresDe = (total: number | null | undefined) =>
    nVezes < 2 || !(total && total > 0) ? [] : pDigitada && pDigitada > 0 ? Array.from({ length: nVezes }, () => centavos(pDigitada)) : valoresDasParcelas(total, nVezes);
  const parcelas = valoresDe(v0);
  const ehCarro = !g && !!carro && !!aoAbastecer && GASTO_CARRO.test(titulo);
  const rasc = (): Rascunho => ({ titulo, valor, soEu, bolso });

  const salvar = () => {
    const t = titulo.replace(/\s+/g, ' ').trim().slice(0, 80);
    const dv = divGastoParaGravar(div, v0 ?? null, eu ?? '', responsaveis, soEu, dados.membros.length);
    if (typeof dv === 'string') {
      setErroDiv(dv);
      setVerDiv(true);
      return;
    }
    const v = dv.valor;
    const e: typeof erros = {};
    if (!(v && v > 0)) e.valor = 'Escreva quanto foi, como 12,50.';
    else if (v >= GASTO_MAX) e.valor = 'O valor passa do limite. Confira os centavos.';
    if (!t) e.titulo = 'Escreva em quê, como Padaria.';
    if (outro && !lerDia(outroTxt, hoje)) e.dia = 'Escreva o dia, como 15/10.';
    /* a parcela de uma compra parcelada pode estar num mês que ainda vem: muda o valor ou o nome sem trazer o dia para hoje */
    else if (dia > hoje && !(g && lerParcela(g.parcela))) e.dia = 'Escolha um dia até hoje.';
    setErros(e);
    if (!g && nVezes >= 2 && div.modo) {
      setErroDiv('Compra parcelada não se divide aqui. Para dividir, anote à vista.');
      setVerDiv(true);
      return;
    }
    if (Object.keys(e).length) return;
    const bill_id = doCartao ? doCartao.id : null;
    const dividiu = !!div.modo || !!g?.split || !!g?.split_parts; // só quando há divisão: o gasto comum grava igual a antes
    if (g) {
      const patch: Parameters<typeof mudarGasto>[1] = {};
      if (t !== g.title) patch.title = t;
      if (tipoVale !== (g.category ?? null)) patch.category = tipoVale;
      if (v !== Number(g.amount)) patch.amount = v as number;
      if (dia !== g.day) patch.day = dia;
      if (bolso !== bolsoDe(g)) Object.assign(patch, bolsoParaGravar(bolso));
      if (bill_id !== (g.bill_id ?? null)) patch.bill_id = bill_id;
      if (dividiu && JSON.stringify(dv.split_parts) !== JSON.stringify(g.split_parts ?? null)) Object.assign(patch, { split: dv.split, split_parts: dv.split_parts });
      if (Object.keys(patch).length) aviso('Gasto salvo', { desfazer: mudarGasto(g, patch) });
      return aoFim();
    }
    const vs = valoresDe(v);
    /* "paguei a luz" com a Luz do mês ainda por pagar: marca a conta como paga, sem um gasto que somaria com ela (DEC-M-225). Vale para
       o pago na hora e sem dividir; só a conta do mesmo Quem vê */
    if (vs.length < 2 && !bill_id && !div.modo) {
      const abertas = contasDoMes(dados.contas, kDia, dados.pagamentos).filter(c => !ehDividida(c) && !!c.private === soEu && !paga(pagamentoDe(c, kDia, dados.pagamentos)));
      const conta = contaDoGasto(t, abertas, eu ?? '');
      if (conta) {
        const volta = pagarMes(conta, kDia, v as number, true, { dia });
        aoFim();
        return aviso(`${conta.title} paga: ${brl(v as number)}`, { desfazer: volta });
      }
    }
    if (cheio('gastos')) return planos.abrir(fraseDoLimite('gastos'));
    if (vs.length >= 2) {
      const desf = anotarParcelado({ title: t.slice(0, 40), category: tipoVale, day: dia, ...bolsoParaGravar(bolso), bill_id }, vs);
      aoFim();
      return aviso(`Compra anotada: ${vs.length}x de ${brl(vs[vs.length - 1])}`, { desfazer: desf });
    }
    const desfazer = anotarGasto({
      title: t,
      amount: v as number,
      category: tipoVale,
      day: dia,
      ...bolsoParaGravar(bolso),
      bill_id,
      ...(div.modo ? { split: dv.split, split_parts: dv.split_parts } : {}),
    });
    aoFim();
    /* o aviso já diz quanto ainda dá no limite do tipo (como o YNAB): a pessoa vê na hora o efeito do gasto */
    const L = limiteDoTipo(dd, dados.planoDinheiro, tipoVale, dia.slice(0, 8) + '01', eu ?? '', hoje, 'tudo');
    aviso(`Gasto anotado: ${brl(v as number)}${L ? ` · ${semEmoji(tipoVale)}: ${limiteTxt({ sobra: centavos(L.sobra - (v as number)) }, brl)}` : ''}`, { desfazer });
  };

  if (!meu)
    return (
      <Texto className="px-2">{`${brl(Number(g!.amount))} em ${curto(g!.day)}, pago por ${dados.membros.find(m => m.user_id === g!.user_id)?.display_name ?? 'outra pessoa'}. Só quem anotou muda.`}</Texto>
    );
  const nomeDia = (x: string) => ['Hoje', 'Ontem', 'Anteontem'][dias.indexOf(x)];
  return (
    <View>
      {aoTrocar ? <GastoOuConta valor="g" aoMudar={x => x === 'c' && aoTrocar(rasc())} /> : null}
      {/* Quem vê no alto (DEC-M-124): antes ficava dentro de Mais detalhes */}
      <ChaveBolso valor={bolso} bolsos={meusBolsos} aoMudar={setBolso} nota={notaDoBolso(bolso, sozinho)} />
      {/* nota fiscal pelo gasto (DEC-M-213): venha de Finanças ou do +, o QR da nota anota a compra com os itens e cai nos pagos do mês */}
      {/* só na Casa: a compra da nota é da casa (finish_purchase grava sem bolso nem "Só eu"); no Pessoal o botão não aparece */}
      {!g && !soEu ? <Botao titulo="Ler a nota fiscal" icone={QrCode} tipo="texto" className="-mt-1 mb-2" onPress={() => setLerNota(true)} /> : null}
      {lerNota ? <JanelaNota aberta aoFechar={() => setLerNota(false)} aoSalvo={() => (setLerNota(false), aoFim())} /> : null}
      {planos.janela}
      <Campo
        ref={campoValor}
        rotulo="Quanto (R$)"
        value={valor}
        onChangeText={x => (setValor(x), setErros(e => ({ ...e, valor: undefined })))}
        mascara="decimal"
        grande
        placeholder="0,00"
        erro={erros.valor}
        aviso={erros.valor ? undefined : avisoPouco(valor)}
      />
      <Campo
        rotulo="Em quê"
        value={titulo}
        onChangeText={x => (setTitulo(x), setErros(e => ({ ...e, titulo: undefined })))}
        placeholder="Padaria, Uber, farmácia"
        maxLength={80}
        returnKeyType="done"
        onSubmitEditing={salvar}
        erro={erros.titulo}
      />
      {lim ? <Nota>{`${semEmoji(tipoVale)}: ${limiteTxt(lim, brl)} em ${nomeMes(kDia)}.`}</Nota> : <View className="mb-4" />}
      {!g ? (
        <View className="mb-2">
          <PilulasEscolha
            rotulo="Como pagou"
            opcoes={[
              { v: 'pix', titulo: 'Pix' },
              { v: 'debito', titulo: 'Débito' },
              { v: 'cartao', titulo: 'Cartão' },
            ]}
            valor={jeitoV}
            aoEscolher={x => {
              setJeito(x);
              setCartao(x === 'cartao' ? cartao || cartoes[0]?.id || '' : '');
            }}
          />
          {jeitoV === 'cartao' ? (
            <View className="gap-3">
              <VezesSeda valor={vezes} aoMudar={setVezes} max={MAX_VEZES} />
              {nVezes >= 2 ? (
                <>
                  <Campo
                    rotulo="Cada parcela (R$)"
                    value={parcelaTxt}
                    onChangeText={setParcelaTxt}
                    mascara="decimal"
                    placeholder={parcelas.length ? escrito(parcelas[parcelas.length - 1]) : '0,00'}
                  />
                  <Nota>
                    {pDigitada && pDigitada > 0 && v0
                      ? `Total com juros: ${brl(centavos(pDigitada * nVezes))}${pDigitada * nVezes > v0 ? `, ${brl(centavos(pDigitada * nVezes - v0))} a mais que à vista` : ''}.`
                      : `Com juros? Escreva o valor da parcela e eu calculo o total.${v0 ? ` ${brl(v0)} sem juros.` : ''}`}
                  </Nota>
                  {parcelas.length ? <Nota>{efeitoDaCompra(dados.gastos, eu ?? '', doCartao ? faturaDe(doCartao, dia) : kDia, parcelas[1], nVezes, brl, mesDaFatura(dados.contas)) ?? ''}</Nota> : null}
                </>
              ) : null}
            </View>
          ) : null}
        </View>
      ) : null}
      {ehCarro ? (
        <Botao
          titulo={`Registrar como abastecimento${carro?.name ? ` do ${carro.name}` : ''}`}
          icone={Fuel}
          tipo="texto"
          className="-mt-2 mb-3"
          onPress={() => aoAbastecer!({ valor: v0 ?? null, dia, titulo })}
        />
      ) : null}
      {/* o dia já vem escolhido numa pílula (formulários simples, DEC-M-116); "Outro dia" abre o campo da data */}
      <PilulasProntas
        itens={[
          {
            id: 'quando',
            rotulo: 'Quando',
            icone: CalendarDays,
            valor: outro ? (lerDia(outroTxt, hoje) ? curto(lerDia(outroTxt, hoje)!) : 'Outro dia') : nomeDia(dia),
            conteudo: fechar => (
              <PilulasEscolha
                rotulo="Quando"
                opcoes={[...dias.map(x => ({ v: x, titulo: nomeDia(x) })), { v: 'outro', titulo: 'Outro dia' }]}
                valor={outro ? 'outro' : dia}
                aoEscolher={x => {
                  fechar();
                  setErros(e => ({ ...e, dia: undefined }));
                  if (x === 'outro') return setOutro(true);
                  setOutro(false);
                  setDia(x);
                }}
              />
            ),
          },
        ]}
      />
      {outro ? (
        <Campo
          rotulo="Dia"
          value={outroTxt}
          onChangeText={x => {
            setOutroTxt(x);
            setErros(e => ({ ...e, dia: undefined }));
            const d = lerDia(x, hoje);
            if (d) setDia(d);
          }}
          placeholder="Como 15/10"
          mascara="data"
          erro={erros.dia}
          autoFocus
        />
      ) : null}
      {/* projeto de UX (Gus 12/11): tipo, cartão, bolso e dividir em Mais detalhes, fechado também no gasto aberto (DEC-M-116) */}
      <MaisOpcoes resumo="Tipo, cartão e dividir" valor={tipoVale && tipoVale !== 'Outros' ? semEmoji(tipoVale) : undefined} aberta={verDiv}>
      <Grupo>
        {/* o tipo vem do nome; a lista abre na linha, como nos Ajustes do iPhone (Gus 25/10: mais tipos sem poluir a janela) */}
        <Escolha
          titulo="Tipo"
          icone={iconeDaLinha(tipoVale)}
          icones={iconeDoTipo}
          opcoes={tipos.map(x => [x, semEmoji(x)] as [string, string])}
          valor={tipoVale}
          aoEscolher={x => (setTipo(x), lin.fechar())}
          aberta={lin.aberta === 'tipo'}
          aoAbrir={() => lin.abrir('tipo')}
        />
        {cartoes.length ? (
          <Escolha
            titulo="Pago com"
            icone={CreditCard}
            opcoes={[['', 'Na hora (dinheiro, Pix, débito)'], ...cartoes.map(c => [c.id, `${c.title}: fatura de ${nomeMes(faturaDe(c, dia))}`] as [string, string])]}
            valor={cartao}
            mostra={doCartao ? doCartao.title : 'Na hora'}
            aoEscolher={x => (setCartao(x), lin.fechar())}
            aberta={lin.aberta === 'cartao'}
            aoAbrir={() => lin.abrir('cartao')}
          />
        ) : null}
        <Escolha
          titulo="Dividir a conta"
          icone={Users}
          opcoes={[]}
          valor={null}
          mostra={divGastoValor(div, v0 ?? null, eu ?? '', responsaveis, soEu)}
          aoEscolher={() => {}}
          aberta={verDiv}
          aoAbrir={() => (lin.fechar(), setVerDiv(x => !x))}
        />
      </Grupo>
      </MaisOpcoes>
      {erros.dia && !outro ? (
        <Texto estilo="detalhe" tom="atrasado" className="mt-2 px-4">
          {erros.dia}
        </Texto>
      ) : null}
      {verDiv ? (
        <View className="mt-4">
          <PaginaDividirGasto
            f={div}
            aoMudar={x => {
              setDiv(x);
              setErroDiv(null);
              // por consumo: a soma vira o valor do gasto
              const dc = calcDivGasto(x, v0 ?? null, eu ?? '', responsaveis, soEu);
              if (x.modo === 'val' && dc && dc.total > 0) setValor(escrito(dc.total));
            }}
            valor={v0 ?? null}
            titulo={titulo.trim()}
            soEu={soEu}
            erro={erroDiv}
          />
        </View>
      ) : (
        <Nota>
          {doCartao
            ? `Entra na fatura de ${nomeMes(faturaDe(doCartao, dia))} do ${doCartao.title}, não no dia.`
            : div.modo
              ? soEu || dados.membros.length < 2
                ? 'Em Dividir a conta, Enviar manda a parte de cada amigo com a sua chave Pix.'
                : 'Quem mora na casa entra no acerto, em Análises › Por pessoa.'
              : 'Pagou por todos, no bar ou na pizza? Divida: o Homya calcula a parte de cada um.'}
        </Nota>
      )}
      <Botao titulo={g ? 'Salvar' : parcelas.length ? `Anotar ${nVezes}x de ${brl(parcelas[parcelas.length - 1])}` : 'Criar'} onPress={salvar} />
      {g ? <View className="mt-4"><LinhaRevisao t="g" item={g} /></View> : null}
      {g ? (
        <Botao
          titulo="Excluir gasto"
          tipo="perigo"
          className="mt-2"
          onPress={() => {
            aoFim();
            aviso(`${g.title} excluído`, { desfazer: excluirGasto(g) });
          }}
        />
      ) : null}
    </View>
  );
}

/* ---------- a renda ---------- */
const MOEDA_OPCOES: [string, string][] = [
  ['', 'Real'],
  ['USD', 'Dólar'],
  ['EUR', 'Euro'],
];
const simbolo = (m: string) => (m ? (MOEDAS[m] ?? m) : 'R$');
const NOME_MOEDA: Record<string, string> = { USD: 'dólar', EUR: 'euro' };

export function JanelaRenda({ aberta, mes, aoFechar }: { aberta: boolean; mes: string; aoFechar: () => void }) {
  return (
    <Janela aberta={aberta} titulo="Sua renda" aoFechar={aoFechar}>
      {aberta ? <Renda mes={mes} aoFechar={aoFechar} /> : null}
    </Janela>
  );
}

function Renda({ mes, aoFechar }: { mes: string; aoFechar: () => void }) {
  const { dados, eu } = useDados();
  const { salvarRenda } = useDinheiro();
  const aviso = useAviso();
  const minha = dados.rendas.find(r => r.user_id === eu),
    aporte = dados.aportes.find(a => a.user_id === eu);
  const [valor, setValor] = useState(escrito(minha?.amount));
  const [moeda, setMoeda] = useState(minha?.currency && MOEDAS[minha.currency] ? minha.currency : '');
  const doMes0 = minha?.months?.[mes];
  const [doMes, setDoMes] = useState(doMes0 != null ? escrito(Number(doMes0)) : '');
  /* o valor só deste mês fica atrás de uma chave: vazio, ele parecia preenchido com a renda e pedindo mudança */
  /* aberta em outro mês (preencher meses de antes, Gus 01/11): o valor daquele mês vem primeiro, já ligado */
  const outroMes = mes !== mesChave();
  const [diferente, setDiferente] = useState(doMes0 != null || outroMes);
  const [casaVe, setCasaVe] = useState(minha ? minha.shared : true);
  const [naCasa, setNaCasa] = useState(escrito(aporte?.amount));
  const [erros, setErros] = useState<Partial<Record<'valor' | 'doMes' | 'naCasa', string>>>({});
  const outros = dados.membros.length > 1;
  const nomeDoMes = Maiuscula(nomeMes(mes));

  const salvar = () => {
    const m = diferente ? lerValor(doMes) : null,
      // sem renda de todo mês, o valor só daquele mês basta (quem está preenchendo os meses de antes)
      v = !valor.trim() && !minha && m != null && !Number.isNaN(m) ? m : lerValor(valor),
      c = lerValor(naCasa),
      e: typeof erros = {};
    if (v == null || Number.isNaN(v)) e.valor = 'Escreva quanto entra por mês, como 4.500,00.';
    if (Number.isNaN(m)) e.doMes = 'Escreva só o número, como 5.200,00, ou deixe vazio.';
    if (Number.isNaN(c)) e.naCasa = 'Escreva só o número, como 1.500,00.';
    setErros(e);
    if (Object.keys(e).length) return;
    const desfazer = salvarRenda(v as number, outros ? casaVe : true, c as number | null, moeda || null, { k: mes, v: m as number | null });
    aoFechar();
    aviso('Renda salva', { desfazer });
  };
  const blocoDoMes = (
    <>
      <Grupo className="mb-4">
        <LinhaChave titulo={`${nomeDoMes} foi diferente`} ligado={diferente} aoMudar={v => (setDiferente(v), setErros(x => ({ ...x, doMes: undefined })))} />
      </Grupo>
      {diferente ? (
        <>
          <Campo
            rotulo={`Quanto entrou em ${nomeDoMes} (${simbolo(moeda)})`}
            value={doMes}
            onChangeText={v => (setDoMes(v), setErros(x => ({ ...x, doMes: undefined })))}
            mascara="decimal"
            placeholder="0,00"
            autoFocus={!outroMes}
            erro={erros.doMes}
          />
          <Nota>{`O valor vale só para ${nomeDoMes}; os outros meses ficam com a renda por mês.`}</Nota>
        </>
      ) : null}
    </>
  );
  return (
    <View>
      {outroMes ? blocoDoMes : null}
      <Campo
        rotulo={`Quanto entra por mês (${simbolo(moeda)})`}
        value={valor}
        onChangeText={v => (setValor(v), setErros(x => ({ ...x, valor: undefined })))}
        mascara="decimal"
        placeholder="0,00"
        erro={erros.valor}
        aviso={erros.valor ? undefined : avisoPouco(valor, simbolo(moeda))}
      />
      {/* formulários simples (DEC-M-116): a moeda e quem vê já vêm escolhidos em pílulas; o mês diferente fica em Mais detalhes */}
      <PilulasProntas
        itens={[
          {
            id: 'moeda',
            rotulo: 'Moeda',
            icone: Coins,
            valor: MOEDA_OPCOES.find(o => o[0] === moeda)?.[1] ?? 'Real',
            conteudo: fechar => (
              <PilulasEscolha
                rotulo="Moeda"
                opcoes={MOEDA_OPCOES.map(([v, titulo]) => ({ v, titulo }))}
                valor={moeda}
                aoEscolher={v => (fechar(), setMoeda(v))}
                nota={moeda ? `Recebe em ${NOME_MOEDA[moeda]}? O Homya converte para reais pela cotação do dia.` : 'Recebe em dólar ou euro? O Homya converte para reais pela cotação do dia.'}
              />
            ),
          },
          outros
            ? {
                id: 've',
                rotulo: 'Quem vê',
                icone: Eye,
                valor: casaVe ? 'A casa vê' : 'Só eu vejo',
                conteudo: fechar => (
                  <PilulasEscolha
                    rotulo="Quem vê"
                    opcoes={[
                      { v: 'casa', titulo: 'A casa' },
                      { v: 'eu', titulo: 'Só eu' },
                    ]}
                    valor={casaVe ? 'casa' : 'eu'}
                    aoEscolher={v => (fechar(), setCasaVe(v === 'casa'))}
                    nota={casaVe ? 'A casa soma a sua renda para saber quanto sobra no mês.' : 'Só você vê. Diga quanto põe na casa, e a casa conta só com esse valor.'}
                  />
                ),
              }
            : null,
        ]}
      />
      {outros && !casaVe ? (
        <Campo
          rotulo="Quanto você põe na casa (R$)"
          value={naCasa}
          onChangeText={v => (setNaCasa(v), setErros(x => ({ ...x, naCasa: undefined })))}
          mascara="decimal"
          placeholder="0,00"
          erro={erros.naCasa}
        />
      ) : null}
      {outroMes ? null : (
        <MaisOpcoes resumo={`Se ${nomeDoMes} foi diferente`} valor={diferente ? 'Diferente' : undefined} aberta={diferente}>
          {blocoDoMes}
        </MaisOpcoes>
      )}
      <Botao titulo="Salvar" className="mt-2" onPress={salvar} />
      {minha ? (
        <Botao
          titulo="Excluir a renda"
          tipo="perigo"
          className="mt-2"
          onPress={() => {
            const desfazer = salvarRenda(null, true, null);
            aoFechar();
            aviso('Renda excluída', { desfazer });
          }}
        />
      ) : null}
    </View>
  );
}

/* ---------- a entrada extra (freela, venda, presente…): só neste mês ou todo mês, além da renda ---------- */
export function JanelaEntrada({ alvo, mes, vista, bolso, aoFechar }: { alvo: { x: Extra | null } | null; mes: string; vista: Vista; bolso?: string | null; aoFechar: () => void }) {
  return (
    <Janela aberta={!!alvo} titulo={alvo?.x ? alvo.x.title : 'Nova entrada'} aoFechar={aoFechar}>
      {alvo ? <Entrada key={alvo.x?.id ?? 'nova'} x={alvo.x} mes={mes} soEu0={vista === 'eu'} bolso0={bolso} aoFechar={aoFechar} /> : null}
    </Janela>
  );
}
function Entrada({ x, mes, aoFechar }: { x: Extra | null; mes: string; soEu0: boolean; bolso0?: string | null; aoFechar: () => void }) {
  const { dados, eu } = useDados();
  const { salvarExtra, excluirExtra } = useDinheiro();
  const aviso = useAviso();
  const [titulo, setTitulo] = useState(x?.title ?? '');
  const [valor, setValor] = useState(escrito(x?.amount));
  const [moeda, setMoeda] = useState(x?.currency && MOEDAS[x.currency] ? x.currency : '');
  const [todoMes, setTodoMes] = useState(!!x?.recurring);
  // o bolso da entrada: a ajuda da família ou o pró-labore da empresa entram no bolso deles; aberto num bolso, vem nele
  const [bolso, setBolso] = useState<string>(x ? bolsoDe(x) : BOLSO_CASA /* tudo da casa (DEC-M-228) */);
  const dde = useDadosDinheiro();
  const meusBolsos = useMeusBolsos(dde, eu ?? '');
  const [erros, setErros] = useState<Partial<Record<'titulo' | 'valor', string>>>({});

  const salvar = () => {
    const t = titulo.replace(/\s+/g, ' ').trim().slice(0, 40),
      v = lerValor(valor),
      e: typeof erros = {};
    if (!t) e.titulo = 'Escreva o que entrou, como Freela.';
    if (!(v && v > 0)) e.valor = 'Escreva quanto entrou, como 300,00.';
    else if (v >= CONTA_MAX) e.valor = 'O valor passa do limite. Confira os centavos.';
    setErros(e);
    if (Object.keys(e).length) return;
    const row = { title: t, amount: v as number, currency: moeda || null, recurring: todoMes, ...bolsoParaGravar(bolso) };
    if (x && row.title === x.title && row.amount === Number(x.amount) && row.currency === (x.currency ?? null) && row.recurring === !!x.recurring && bolso === bolsoDe(x))
      return aoFechar();
    const desfazer = salvarExtra(row, mes, x);
    aoFechar();
    aviso(x ? 'Entrada salva' : `Entrada anotada: ${simbolo(moeda)} ${escrito(v as number)}`, { desfazer });
  };
  return (
    <View>
      {/* Quem vê no alto (DEC-M-124) */}
      <ChaveBolso valor={bolso} bolsos={meusBolsos} aoMudar={setBolso} nota={notaDoBolso(bolso, dados.membros.length < 2, 'entrada')} />
      <Campo
        rotulo="O que entrou"
        value={titulo}
        onChangeText={v => (setTitulo(v), setErros(y => ({ ...y, titulo: undefined })))}
        placeholder="Freela, venda, presente"
        maxLength={40}
        erro={erros.titulo}
      />
      <Campo
        rotulo={`Quanto (${simbolo(moeda)})`}
        value={valor}
        onChangeText={v => (setValor(v), setErros(y => ({ ...y, valor: undefined })))}
        mascara="decimal"
        placeholder="0,00"
        erro={erros.valor}
        aviso={erros.valor ? undefined : avisoPouco(valor, '')}
      />
      {/* formulários simples (DEC-M-116): repete, bolso e moeda já vêm escolhidos em pílulas */}
      <PilulasProntas
        itens={[
          {
            id: 'repete',
            rotulo: 'Repete',
            icone: Repeat,
            valor: todoMes ? 'Todo mês' : x ? 'Só uma vez' : `Só em ${nomeMes(mes)}`,
            conteudo: fechar => (
              <PilulasEscolha
                rotulo="Repete"
                opcoes={[
                  { v: '0', titulo: x ? 'Só uma vez' : `Só em ${nomeMes(mes)}` },
                  { v: '1', titulo: 'Todo mês' },
                ]}
                valor={todoMes ? '1' : '0'}
                aoEscolher={v => (fechar(), setTodoMes(v === '1'))}
              />
            ),
          },
          {
            id: 'moeda',
            rotulo: 'Moeda',
            icone: Coins,
            valor: MOEDA_OPCOES.find(o => o[0] === moeda)?.[1] ?? 'Real',
            conteudo: fechar => (
              <PilulasEscolha rotulo="Moeda" opcoes={MOEDA_OPCOES.map(([v, titulo]) => ({ v, titulo }))} valor={moeda} aoEscolher={v => (fechar(), setMoeda(v))} />
            ),
          },
        ]}
      />
      <Botao titulo={x ? 'Salvar' : 'Criar'} onPress={salvar} />
      {x ? (
        <Botao
          titulo="Excluir entrada"
          tipo="perigo"
          className="mt-2"
          onPress={() => {
            aoFechar();
            aviso(`${x.title} excluída`, { desfazer: excluirExtra(x) });
          }}
        />
      ) : null}
    </View>
  );
}

/* ---------- a chave Pix ---------- */
export function JanelaPix({ aberta, aoFechar }: { aberta: boolean; aoFechar: () => void }) {
  return (
    <Janela aberta={aberta} titulo="Sua chave Pix" aoFechar={aoFechar}>
      {aberta ? <Pix aoFechar={aoFechar} /> : null}
    </Janela>
  );
}
function Pix({ aoFechar }: { aoFechar: () => void }) {
  const { dados, eu } = useDados();
  const { salvarPix } = useDinheiro();
  const aviso = useAviso();
  const atual = dados.membros.find(m => m.user_id === eu)?.pix ?? '';
  const [pix, setPix] = useState(atual);
  const [erro, setErro] = useState<string | null>(null);
  const salvar = () => {
    const v = pix.trim().slice(0, 140);
    if (!v) return setErro('Escreva a chave: CPF, celular, e-mail ou a chave aleatória.');
    const desfazer = salvarPix(v);
    aoFechar();
    aviso('Chave Pix salva', { desfazer });
  };
  return (
    <View>
      <Campo
        rotulo="Chave Pix"
        value={pix}
        onChangeText={v => (setPix(v), setErro(null))}
        placeholder="CPF, celular, e-mail ou chave aleatória"
        autoCapitalize="none"
        autoCorrect={false}
        erro={erro}
      />
      <Nota>A casa vê a sua chave: quem te deve toca em “Acertar”, a chave é copiada e é só colar no app do banco.</Nota>
      <Botao titulo="Salvar" onPress={salvar} />
      {atual ? (
        <Botao
          titulo="Tirar a chave"
          tipo="perigo"
          className="mt-2"
          onPress={() => {
            const desfazer = salvarPix(null);
            aoFechar();
            aviso('Chave Pix tirada', { desfazer });
          }}
        />
      ) : null}
    </View>
  );
}

/* ---------- o gasto do carro feito (troca de óleo, revisão) ---------- */
export function JanelaCarroFeito({ item, aoFechar }: { item: ItemCarro | null; aoFechar: () => void }) {
  return (
    <Janela aberta={!!item} titulo={item?.title ?? ''} aoFechar={aoFechar}>
      {item ? <CarroFeito key={item.id} it={item} aoFechar={aoFechar} /> : null}
    </Janela>
  );
}
function CarroFeito({ it, aoFechar }: { it: ItemCarro; aoFechar: () => void }) {
  const lin = useAberta();
  const { dados } = useDados();
  const { carroFeito } = useDinheiro();
  const aviso = useAviso();
  const hoje = hojeStr(),
    ult = valorDoItem(it),
    c = carroDe(dados.carros),
    K = c ? kmAgora(c, dados.abastecimentos, dados.itensCarro, hoje) : null;
  const [valor, setValor] = useState('');
  const [dia, setDia] = useState(hoje);
  const [km, setKm] = useState('');
  const ultima = (Array.isArray(it.hist) ? it.hist : []).slice(-1)[0];
  const [onde, setOnde] = useState(ultima?.w ?? '');
  const [erro, setErro] = useState<{ campo: 'valor' | 'km'; frase: string } | null>(null);
  // km menor que o último (ou longe demais): o aviso amarelo embaixo do campo, como no abastecer
  const kmN = km.trim() ? Number(km.replace(/\D/g, '')) : null;
  const avisoKm = c && kmN != null && Number.isFinite(kmN) ? avisoDoKm(c, dados.abastecimentos, dados.itensCarro, kmN, dia, it.id) : null;
  const salvar = () => {
    const v = valor.trim() ? lerValor(valor) : 0,
      k = km.trim() ? Number(km.replace(/\D/g, '')) : null;
    if (v == null || Number.isNaN(v) || v >= CONTA_MAX) return setErro({ campo: 'valor', frase: 'Escreva o valor, como 280,00.' });
    if (k != null && (!Number.isFinite(k) || k >= 10000000)) return setErro({ campo: 'km', frase: 'Escreva o km do painel, como 52340.' });
    const desfazer = carroFeito(it, v, dia, k, onde);
    aoFechar();
    aviso(`${it.title} feita`, { desfazer });
  };
  return (
    <View>
      <Campo
        rotulo="Quanto custou (R$)"
        value={valor}
        onChangeText={v => (setValor(v), setErro(null))}
        mascara="decimal"
        placeholder={ult ? escrito(ult) : '0,00'}
        erro={erro?.campo === 'valor' ? erro.frase : null}
      />
      {ult ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`Usar o valor da última vez: ${brl(ult)}`}
          onPress={() => setValor(escrito(ult))}
          className="-mt-2 mb-4 min-h-toque justify-center px-2">
          <Texto estilo="detalhe" tom="suave">
            {`Da última vez: ${brl(ult)}. `}
            <Texto estilo="detalhe" className="font-semi">
              Usar
            </Texto>
          </Texto>
        </Pressable>
      ) : null}
      <Grupo>
        <Escolha
          titulo="Quando foi feita"
          icone={CalendarDays}
          opcoes={[
            [hoje, 'Hoje'],
            [somarDias(hoje, -1), 'Ontem'],
            [somarDias(hoje, -2), 'Anteontem'],
          ]}
          valor={dia}
          aoEscolher={v => (setDia(v), lin.fechar())}
          aberta={lin.aberta === 'quando'}
          aoAbrir={() => lin.abrir('quando')}
        />
      </Grupo>
      <Campo
        rotulo="Km do painel (opcional)"
        value={km}
        onChangeText={v => (setKm(v), setErro(null))}
        keyboardType="number-pad"
        placeholder={K ? `cerca de ${K.km}` : '52340'}
        erro={erro?.campo === 'km' ? erro.frase : null}
        aviso={erro?.campo === 'km' ? undefined : (avisoKm ?? undefined)}
      />
      <Campo rotulo="Onde (opcional)" value={onde} onChangeText={setOnde} placeholder="Oficina do Zé" maxLength={40} />
      <Botao titulo="Marcar como feita" onPress={salvar} />
    </View>
  );
}
