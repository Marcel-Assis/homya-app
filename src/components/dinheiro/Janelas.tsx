/* As janelas de Dinheiro: a conta (nova ou aberta para mudar), pagar o mês (ou a sua parte da dividida), os gastos do dia a dia,
   a renda, a chave Pix e o gasto do carro feito.
   Campos na ordem o quê → quando → quem → como; o botão principal no fim dos campos; Excluir embaixo, com Desfazer.
   A conta e o gasto abertos para mudar salvam ao fechar ("Salvar" no lugar do X); com erro, a janela fica aberta. */
import { useEffect, useMemo, useRef, useState } from 'react';
import { Pressable, TextInput, View } from 'react-native';
import { useTema } from '@/tema/TemaProvider';
import { Bell, CalendarDays, Coins, Eye, PieChart, Plus, QrCode, Receipt, Repeat, Tag, User, Users } from 'lucide-react-native';

import { Botao, Campo, CirculoDoItem, Escolha, Grupo, Janela, Linha, LinhaChave, LinhaItem, Texto, Vazio, useAberta, useAviso } from '@/components/ui';
import { CONTA_MAX, GASTO_MAX, repeteDe, useDadosDinheiro, useDinheiro, type FormConta, type Repete } from '@/dados/dinheiro';
import { useDados } from '@/dados/dados';
import { lerValor } from '@/dados/regras/compras';
import { kmAgora, carroDe, valorDoItem, type ItemCarro } from '@/dados/regras/carro';
import {
  ehDividida,
  gastoNoCartao,
  MOEDAS,
  mesAntes,
  pagamentoDe,
  paga,
  partesDaConta,
  tipoDoGasto,
  valorDoMes,
  type Extra,
  type Gasto,
  type Vista,
} from '@/dados/regras/dinheiro';
import { centavos } from '@/dados/regras/partes';
import { LinhaRevisao } from './Revisao';
import { CodigoParaPagar, divisaoDoForm, divisaoParaGravar, PagarDividida, PaginaDividir, type FormDivisao } from './Dividir';
import type { Conta } from '@/dados/regras/hoje';
import { limiteDoTipo, limiteTxt, PARTES, parteDoTipo, TIPOS_CONTA, tipoDaConta, type Parte } from '@/dados/regras/plano';
import { brl, curto, deYmd, diasNoMes, hojeStr, mesChave, nomeMes, somarDias, semEmoji, somarMeses } from '@/lib/datas';

const escrito = (v: number | null | undefined) => (v == null ? '' : v.toFixed(2).replace('.', ','));
const Maiuscula = (s: string) => s[0].toUpperCase() + s.slice(1);

/* o rótulo de um grupo de opções, acima do segmentado */
function Rotulo({ children }: { children: string }) {
  return (
    <Texto estilo="rotulo" tom="suave" className="mb-2 ml-2 normal-case tracking-normal">
      {children}
    </Texto>
  );
}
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
type Inicial = { titulo: string; valor: number; dia: number };
/* a conta aberta para mudar segue o item de compra (Gus, 15/10): "Salvar" no alto no lugar do X, salva ao fechar (com erro, fica
   aberta) e, quando ela está a pagar, o círculo de pagar ao lado do nome (aoPagar). A nova tem o botão no fim. */
export function JanelaConta({ aberta, conta, mes, aoFechar, aoPagar, inicial }: { aberta: boolean; conta: Conta | null; mes: string; aoFechar: () => void; aoPagar?: () => void; inicial?: Inicial }) {
  const salvar = useRef<() => boolean>(() => true);
  const fechar = () => salvar.current() && aoFechar();
  return (
    <Janela aberta={aberta} titulo={conta ? 'Conta' : 'Nova conta'} aoFechar={conta ? fechar : aoFechar} aoSalvar={conta ? fechar : undefined}>
      {aberta ? <FormDaConta key={conta?.id ?? `nova${inicial?.titulo ?? ''}`} conta={conta} mes={mes} aoFechar={aoFechar} aoPagar={aoPagar} inicial={inicial} salvarAoFechar={salvar} /> : null}
    </Janela>
  );
}

function FormDaConta({
  conta,
  mes,
  aoFechar,
  aoPagar,
  salvarAoFechar,
  inicial,
}: {
  conta: Conta | null;
  mes: string;
  aoFechar: () => void;
  aoPagar?: () => void;
  salvarAoFechar: React.RefObject<() => boolean>;
  inicial?: Inicial;
}) {
  const { dados, eu } = useDados();
  const { salvarConta, tirarConta, mudarRepeticao } = useDinheiro();
  const { cores } = useTema();
  const aviso = useAviso();
  const [titulo, setTitulo] = useState(conta?.title ?? inicial?.titulo ?? '');
  const [valor, setValor] = useState(escrito(conta?.amount ?? inicial?.valor));
  const [varia, setVaria] = useState(!!conta?.variable);
  const [dia, setDia] = useState(conta ? String(conta.due_day) : inicial ? String(inicial.dia) : '');
  const [repete, setRepete] = useState<Repete>(conta ? repeteDe(conta) : '1');
  const [parcelas, setParcelas] = useState(conta?.installments ? String(conta.installments) : '');
  const [soEu, setSoEu] = useState(!!conta?.private);
  const [quem, setQuem] = useState(conta?.assigned_to ?? '');
  const [tipo, setTipo] = useState<string | null>(conta ? (conta.category ?? null) : null); // na nova, sem escolha, vem do nome
  const [tocouTipo, setTocouTipo] = useState(!!conta);
  const [parte, setParte] = useState<Parte | ''>((conta?.plan_group as Parte | null) ?? '');
  /* Mais opções (optRowsHtml do PWA): o que quase ninguém muda fica numa linha com o valor, e abre ali mesmo */
  const [moeda, setMoeda] = useState(conta?.currency ?? '');
  const [codigo, setCodigo] = useState(conta?.pay_code ?? '');
  const [div, setDiv] = useState<FormDivisao>(() => divisaoDoForm(conta, dados.membros));
  const [erroDiv, setErroDiv] = useState<string | null>(null);
  const [avisar, setAvisar] = useState<string[]>(conta?.remind_also ?? []);
  const [sec, setSec] = useState<'repete' | 've' | 'inicio' | 'quem' | 'tipo' | 'parte' | 'moeda' | 'pix' | 'dividir' | 'avisar' | null>(null);
  const abrir = (k: NonNullable<typeof sec>) => setSec(x => (x === k ? null : k));
  const [comeco, setComeco] = useState<string | null>(null); // o mês escolhido; sem escolha, o do mês aberto (ou o seguinte, se o dia já passou)
  const [erros, setErros] = useState<Partial<Record<'titulo' | 'valor' | 'dia' | 'parcelas', string>>>({});
  const usada = !!conta && dados.pagamentos.some(p => p.bill_id === conta.id);
  const outros = dados.membros.length > 1;
  const tipoVale = tocouTipo ? tipo : tipoDaConta(titulo);
  // os tipos prontos e os que a casa criou (guardados como "emoji nome")
  const tipos = [
    ...new Set([...TIPOS_CONTA.filter(t => t !== 'Outros'), ...dados.contas.map(c => c.category).filter((c): c is string => !!c && !TIPOS_CONTA.includes(c)), 'Outros']),
  ];
  const quemPaga = outros && !soEu && dados.membros.length <= 3;
  const parteDoTipoVale = PARTES.find(x => x[0] === parteDoTipo(dados.planoDinheiro, tipoVale || 'Outros'))![1];

  /* conta nova que vence todo mês, aberta no mês de hoje, com um dia que já passou: a primeira vence no mês seguinte (billStart0) */
  const d = parseInt(dia, 10);
  const passou = !conta && !comeco && repete === '1' && mes === mesChave() && d >= 1 && d <= 31 && Math.min(d, diasNoMes(mes)) < deYmd(hojeStr()).getDate();
  const inicio0 = conta ? String(conta.start_month ?? conta.month ?? mes).slice(0, 10) : null;
  const inicio = comeco ?? inicio0 ?? (passou ? somarMeses(mes, 1) : mes);
  /* a nova: o mês anterior, o aberto e o seguinte; a já criada ("Desde quando?"): os 12 meses antes do aberto até o seguinte */
  const meses = conta
    ? [...new Set([...Array.from({ length: 14 }, (_, i) => somarMeses(mes, 1 - i)), inicio])].sort().reverse()
    : [somarMeses(mes, -1), mes, somarMeses(mes, 1)];
  const moedaVale = repete === 'p' || !varia; // a conta que varia é sempre em reais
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
      quemPaga: quem || null,
      tipo: tipoVale || null,
      parte: parte || null,
      moeda: moedaVale ? moeda || null : null,
      codigo: codigo.trim() || null,
      dividir: dv,
      avisar: quem && comQuem ? avisar : null,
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
        (f.varia ? null : f.valor) === (conta.variable ? null : conta.amount) &&
        f.varia === !!conta.variable &&
        f.dia === conta.due_day &&
        f.repete === repeteDe(conta) &&
        (f.parcelas ?? null) === (conta.installments ?? null) &&
        f.soEu === !!conta.private &&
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
      aviso('Conta salva', { desfazer: r.desfazer });
      return true;
    }
    const r = salvarConta(f);
    aviso(f.mes !== mes ? `Conta criada: a primeira vence em ${curto(`${f.mes.slice(0, 8)}${String(Math.min(d, diasNoMes(f.mes))).padStart(2, '0')}`)}` : 'Conta criada', {
      desfazer: r.desfazer,
    });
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
      rotulo="Nome"
      value={titulo}
      onChangeText={v => (setTitulo(v), setErros(x => ({ ...x, titulo: undefined })))}
      placeholder="Luz, aluguel, internet"
      maxLength={80}
      autoFocus={!conta}
      erro={erros.titulo}
    />
  );
  return (
    <View>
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
      {repete !== 'p' ? (
        <View className="mb-4 overflow-hidden rounded-lg border border-border bg-card">
          <LinhaChave titulo="O valor muda todo mês" ligado={varia} aoMudar={setVaria} />
        </View>
      ) : null}
      <Campo
        rotulo={`${repete === 'p' ? 'Valor de cada parcela' : varia ? 'Valor de costume' : 'Valor'} (${moedaVale && moeda ? MOEDAS[moeda] : 'R$'})${varia && repete !== 'p' ? ', se souber' : ''}`}
        value={valor}
        onChangeText={v => (setValor(v), setErros(x => ({ ...x, valor: undefined })))}
        keyboardType="decimal-pad"
        placeholder="0,00"
        erro={erros.valor}
        aviso={!erros.valor && (lerValor(valor) ?? 99) < 5 && lerValor(valor) !== null ? 'Abaixo de R$ 5: confira a vírgula (180 é R$ 180,00; 1,80 é R$ 1,80).' : undefined}
      />
      <Campo
        rotulo="Vence no dia"
        value={dia}
        onChangeText={v => (setDia(v.replace(/\D/g, '').slice(0, 2)), setErros(x => ({ ...x, dia: undefined })))}
        keyboardType="number-pad"
        placeholder="10"
        erro={erros.dia}
      />

      {/* repete, quem vê e as opções raras em linhas, como nos Ajustes do iPhone (Gus 22/10): o valor à direita, as opções abrem ali mesmo */}
      <Grupo>
        <Escolha<Repete>
          titulo="Repete"
          icone={Repeat}
          opcoes={REPETE}
          valor={repete}
          aoEscolher={v => (setRepete(v), setSec(null))}
          aberta={sec === 'repete'}
          aoAbrir={() => abrir('repete')}
        />
        {outros && (!conta || conta.created_by === eu || !conta.created_by) ? (
          <Escolha
            titulo="Quem vê"
            icone={Eye}
            opcoes={[
              ['casa', 'A casa'],
              ['eu', 'Só eu'],
            ]}
            valor={soEu ? 'eu' : 'casa'}
            aoEscolher={v => (setSoEu(v === 'eu'), setSec(null))}
            aberta={sec === 've'}
            aoAbrir={() => abrir('ve')}
          />
        ) : null}
      </Grupo>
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

      <Rotulo>Mais opções</Rotulo>
      <Grupo>
        <Escolha
          titulo={repete === '0' ? 'Mês da conta' : repete === 'p' ? 'Primeira parcela' : conta ? 'Desde quando' : 'Começa em'}
          icone={CalendarDays}
          opcoes={meses.map(m => [m, `${Maiuscula(nomeMes(m))}${m.slice(0, 4) !== mesChave().slice(0, 4) ? ` de ${m.slice(0, 4)}` : ''}`] as [string, string])}
          valor={meses.includes(inicio) ? inicio : mes}
          aoEscolher={m => (setComeco(m), setSec(null))}
          aberta={sec === 'inicio'}
          aoAbrir={() => abrir('inicio')}
        />
        {quemPaga ? (
          <Escolha
            titulo="Quem paga"
            icone={User}
            opcoes={[['', 'Qualquer pessoa'], ...dados.membros.map(m => [m.user_id, m.user_id === eu ? 'Eu' : m.display_name.split(' ')[0]] as [string, string])]}
            valor={quem}
            aoEscolher={v => (setQuem(v), setSec(null))}
            aberta={sec === 'quem'}
            aoAbrir={() => abrir('quem')}
          />
        ) : null}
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
            titulo="Dividir"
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
            <TextInput
              accessibilityLabel="Pix ou linha do boleto"
              value={codigo}
              onChangeText={setCodigo}
              placeholder="Chave Pix ou linha do boleto"
              placeholderTextColor={cores['muted-foreground']}
              maxLength={300}
              autoCapitalize="none"
              className="mt-2 min-h-[48px] rounded-full border border-input bg-card px-4 font-regular text-corpo text-foreground outline-none focus:border-ring"
            />
          }
        />
        <Escolha
          titulo="Tipo"
          icone={Tag}
          opcoes={tipos.map(t => [t, semEmoji(t)] as [string, string])}
          valor={tipoVale}
          mostra={semEmoji(tipoVale || 'Outros')}
          aoEscolher={t => (setTipo(t), setTocouTipo(true), setSec(null))}
          aberta={sec === 'tipo'}
          aoAbrir={() => abrir('tipo')}
        />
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
      </Grupo>
      {sec === 'dividir' && comQuem ? (
        <PaginaDividir f={div} aoMudar={x => (setDiv(x), setErroDiv(null))} valor={moedaVale && !moeda ? lerValor(valor) : null} erro={erroDiv} />
      ) : null}
      {sec === 'pix' ? <Nota>Na hora de pagar, um toque copia.</Nota> : null}
      {sec === 'moeda' ? <Nota>{moeda ? 'Entra no total em reais pela cotação do dia. Ao pagar, você anota quanto saiu em reais.' : 'Conta em dólar ou euro? O total em reais usa a cotação do dia.'}</Nota> : null}
      {sec === 'avisar' ? <Nota>Se ninguém marcar como paga, o lembrete chega para quem paga e para quem você escolheu.</Nota> : null}
      {!conta && passou ? (
        <Nota>{`Dia ${d} já passou: a primeira vence em ${nomeMes(inicio)}. Já está atrasada? Em Mais opções, toque em ${Maiuscula(nomeMes(mes))}.`}</Nota>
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
        <Botao titulo="Adicionar conta" onPress={() => salvar() && aoFechar()} />
      )}
    </View>
  );
}

/* ---------- pagar o mês ---------- */
export function JanelaPagar({ alvo, aoFechar, aoAbrirConta }: { alvo: { c: Conta; k: string } | null; aoFechar: () => void; aoAbrirConta: (c: Conta) => void }) {
  return (
    <Janela aberta={!!alvo} titulo={alvo ? `${alvo.c.title} · ${nomeMes(alvo.k)}` : ''} aoFechar={aoFechar}>
      {alvo ? <Pagar key={`${alvo.c.id}${alvo.k}`} c={alvo.c} k={alvo.k} aoFechar={aoFechar} aoAbrirConta={aoAbrirConta} /> : null}
    </Janela>
  );
}

function Pagar({ c, k, aoFechar, aoAbrirConta }: { c: Conta; k: string; aoFechar: () => void; aoAbrirConta: (c: Conta) => void }) {
  const d = useDadosDinheiro();
  const { pagarMes, despagar } = useDinheiro();
  const aviso = useAviso();
  const p = pagamentoDe(c, k, d.pagamentos),
    ant = pagamentoDe(c, mesAntes(c, k), d.pagamentos);
  const a = valorDoMes(c, k, d.pagamentos, d.gastos, hojeStr(), d.cotacao);
  // o pago; o fixo (em dólar ou euro, já em reais pela cotação do dia); na que varia, nada (o do mês anterior fica embaixo, com "Usar")
  const inicial = p ? Number(p.amount) : !a.nada && !c.variable && c.amount != null ? a.v : null;
  const [valor, setValor] = useState(escrito(inicial));
  const [erro, setErro] = useState<string | null>(null);
  const { eu } = useDados();
  const lin = useAberta();
  const hoje = hojeStr();
  const [por, setPor] = useState(p?.paid_by ?? eu ?? '');
  const [dia, setDia] = useState(p?.paid_on ?? hoje);
  /* o dia: hoje, ontem, anteontem, o do vencimento (quando já passou) e o que estava gravado */
  const venc = `${k.slice(0, 8)}${String(Math.min(c.due_day, diasNoMes(k))).padStart(2, '0')}`;
  const dias = [...new Set([hoje, somarDias(hoje, -1), somarDias(hoje, -2), ...(venc < hoje ? [venc] : []), ...(p?.paid_on ? [p.paid_on] : [])])].sort().reverse();
  const nomeDia = (x: string) => (x === hoje ? 'Hoje' : x === somarDias(hoje, -1) ? 'Ontem' : x === somarDias(hoje, -2) ? 'Anteontem' : `${curto(x)}${x === venc ? ' (vencimento)' : ''}`);
  const varios = d.membros.length > 1 && !c.private;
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
      <Campo
        rotulo="Valor pago (R$)"
        value={valor}
        onChangeText={v => (setValor(v), setErro(null))}
        keyboardType="decimal-pad"
        placeholder={ant ? escrito(Number(ant.amount)) : '0,00'}
        autoFocus={!inicial}
        selectTextOnFocus
        erro={erro}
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
      {/* quem pagou e quando, em linhas (Gus 22/10): o comum (você, hoje) já vem escolhido */}
      <Grupo className="mb-4">
        {varios ? (
          <Escolha
            titulo="Quem pagou"
            icone={User}
            opcoes={d.membros.map(m => [m.user_id, m.user_id === eu ? 'Você' : m.display_name] as [string, string])}
            valor={por}
            aoEscolher={v => (setPor(v), lin.fechar())}
            aberta={lin.aberta === 'por'}
            aoAbrir={() => lin.abrir('por')}
          />
        ) : null}
        <Escolha
          titulo="Pago em"
          icone={CalendarDays}
          opcoes={dias.map(x => [x, nomeDia(x)] as [string, string])}
          valor={dia}
          aoEscolher={v => (setDia(v), lin.fechar())}
          aberta={lin.aberta === 'dia'}
          aoAbrir={() => lin.abrir('dia')}
        />
      </Grupo>
      {c.pay_code ? (
        <View className="mb-4">
          <CodigoParaPagar codigo={c.pay_code} />
        </View>
      ) : null}
      <Botao titulo={paga(p) ? 'Salvar' : 'Pagar'} onPress={() => gravar(true)} />
      {!paga(p) && c.variable ? <Botao titulo="Só anotar o valor (ainda não paguei)" tipo="texto" className="mt-2" onPress={() => gravar(false)} /> : null}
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
type Pagina = { tipo: 'lista' } | { tipo: 'novo' } | { tipo: 'um'; g: Gasto };

/* so: os gastos que a linha de Dinheiro somou (a visão aberta: Seu, Da casa ou Tudo), para a lista bater com o número da linha;
   nota: uma frase sobre o que ficou de fora (em Seu, os da casa já estão na sua parte) */
type Recorte = { so?: string[]; nota?: string };
export function JanelaGastos({ aberta, mes, novo, aoFechar, so, nota }: { aberta: boolean; mes: string; novo?: boolean; aoFechar: () => void } & Recorte) {
  return aberta ? <Gastos mes={mes} novo={!!novo} aoFechar={aoFechar} so={so} nota={nota} /> : null;
}

/* a janela monta aberta: começa na lista do mês ou direto no Novo gasto */
function Gastos({ mes, novo, aoFechar, so, nota }: { mes: string; novo: boolean; aoFechar: () => void } & Recorte) {
  const [pg, setPg] = useState<Pagina>({ tipo: novo ? 'novo' : 'lista' });
  const titulo = pg.tipo === 'lista' ? `Gastos de ${nomeMes(mes)}` : pg.tipo === 'novo' ? 'Novo gasto' : pg.g.title;
  const lista = () => (novo ? aoFechar() : setPg({ tipo: 'lista' }));
  return (
    <Janela aberta titulo={titulo} aoFechar={aoFechar} aoVoltar={pg.tipo !== 'lista' && !novo ? lista : undefined}>
      {pg.tipo === 'lista' ? (
        <ListaGastos mes={mes} so={so} nota={nota} aoAbrir={g => setPg({ tipo: 'um', g })} aoNovo={() => setPg({ tipo: 'novo' })} />
      ) : (
        <FormGasto key={pg.tipo === 'um' ? pg.g.id : 'novo'} g={pg.tipo === 'um' ? pg.g : null} aoFim={lista} />
      )}
    </Janela>
  );
}

function ListaGastos({ mes, aoAbrir, aoNovo, so, nota }: { mes: string; aoAbrir: (g: Gasto) => void; aoNovo: () => void } & Recorte) {
  const { dados, eu } = useDados();
  const lista = useMemo(
    () =>
      dados.gastos
        .filter(x => x.day.slice(0, 7) === mes.slice(0, 7) && (!x.private || x.user_id === eu) && (!so || so.includes(x.id)))
        .sort((a, b) => b.day.localeCompare(a.day) || String(b.created_at).localeCompare(String(a.created_at))),
    [dados.gastos, mes, eu, so],
  );
  const total = lista.reduce((s, x) => s + Number(x.amount), 0);
  const nome = (id: string) => (id === eu ? 'você' : (dados.membros.find(m => m.user_id === id)?.display_name ?? 'alguém'));
  const dia = (d: string) => (d === hojeStr() ? 'hoje' : d === somarDias(hojeStr(), -1) ? 'ontem' : curto(d));
  return (
    <>
      {lista.length ? (
        <Grupo rotulo={`${lista.length} ${lista.length === 1 ? 'gasto' : 'gastos'} · ${brl(total)}`} nota={nota}>
          {lista.map(g => (
            <LinhaItem
              key={g.id}
              icone={Receipt}
              titulo={g.title}
              detalhe={[dia(g.day), g.private ? 'só eu' : dados.membros.length > 1 ? `pago por ${nome(g.user_id)}` : semEmoji(g.category ?? '')]}
              direita={brl(Number(g.amount))}
              aoTocar={() => aoAbrir(g)}
              rotuloTocar={`Abrir ${g.title}`}
            />
          ))}
          <Linha titulo="Novo gasto" icone={Plus} aoTocar={aoNovo} />
        </Grupo>
      ) : (
        <Grupo>
          <Vazio
            icone={Receipt}
            titulo="Nenhum gasto no mês"
            texto="Padaria, Uber, farmácia: anote o que sai no dia a dia e ele entra no que sobra do mês."
            botao={{ titulo: 'Adicionar gasto', aoTocar: aoNovo }}
          />
        </Grupo>
      )}
    </>
  );
}

function FormGasto({ g, aoFim }: { g: Gasto | null; aoFim: () => void }) {
  const lin = useAberta();
  const { dados, eu } = useDados();
  const { anotarGasto, mudarGasto, excluirGasto } = useDinheiro();
  const aviso = useAviso();
  const hoje = hojeStr();
  const [valor, setValor] = useState(escrito(g?.amount));
  const [titulo, setTitulo] = useState(g?.title ?? '');
  const [dia, setDia] = useState(g?.day ?? hoje);
  const [soEu, setSoEu] = useState(!!g?.private);
  const [erros, setErros] = useState<Partial<Record<'valor' | 'titulo', string>>>({});
  const dias = [hoje, somarDias(hoje, -1), somarDias(hoje, -2)];
  const meu = !g || g.user_id === eu;
  // o limite do tipo (Dinheiro › Plano), à vista ao anotar: quanto ainda dá no mês (gastoLimTxt)
  const dd = useDadosDinheiro();
  const tipoAgora = tipoDoGasto(titulo),
    kDia = `${dia.slice(0, 8)}01`;
  const lim = !g ? limiteDoTipo(dd, dados.planoDinheiro, tipoAgora, kDia, eu ?? '', hoje, 'tudo') : null;
  const cartao = !!g && gastoNoCartao(g, dados.contas);

  const salvar = () => {
    const v = lerValor(valor),
      t = titulo.replace(/\s+/g, ' ').trim().slice(0, 80);
    const e: typeof erros = {};
    if (!(v && v > 0)) e.valor = 'Escreva quanto foi, como 12,50.';
    else if (v >= GASTO_MAX) e.valor = 'O valor passa do limite. Confira os centavos.';
    if (!t) e.titulo = 'Escreva em quê, como Padaria.';
    setErros(e);
    if (Object.keys(e).length) return;
    if (g) {
      const patch: Parameters<typeof mudarGasto>[1] = {};
      if (t !== g.title) Object.assign(patch, { title: t, category: tipoDoGasto(t) === 'Outros' ? g.category : tipoDoGasto(t) });
      if (v !== Number(g.amount)) patch.amount = v as number;
      if (dia !== g.day) patch.day = dia;
      if (soEu !== !!g.private) patch.private = soEu;
      if (Object.keys(patch).length) aviso('Gasto salvo', { desfazer: mudarGasto(g, patch) });
      return aoFim();
    }
    const desfazer = anotarGasto({ title: t, amount: v as number, category: tipoDoGasto(t), day: dia, private: soEu });
    aoFim();
    /* o aviso já diz quanto ainda dá no limite do tipo (como o YNAB): a pessoa vê na hora o efeito do gasto */
    const L = limiteDoTipo(dd, dados.planoDinheiro, tipoDoGasto(t), dia.slice(0, 8) + '01', eu ?? '', hoje, 'tudo');
    aviso(`Gasto anotado: ${brl(v as number)}${L ? ` · ${semEmoji(tipoDoGasto(t))}: ${limiteTxt({ sobra: centavos(L.sobra - (v as number)) }, brl)}` : ''}`, { desfazer });
  };

  if (!meu)
    return (
      <Texto className="px-2">{`${brl(Number(g!.amount))} em ${curto(g!.day)}, pago por ${dados.membros.find(m => m.user_id === g!.user_id)?.display_name ?? 'outra pessoa'}. Só quem anotou muda.`}</Texto>
    );
  return (
    <View>
      <Campo
        rotulo="Quanto (R$)"
        value={valor}
        onChangeText={v => (setValor(v), setErros(x => ({ ...x, valor: undefined })))}
        keyboardType="decimal-pad"
        placeholder="0,00"
        autoFocus={!g}
        erro={erros.valor}
      />
      <Campo
        rotulo="Em quê"
        value={titulo}
        onChangeText={v => (setTitulo(v), setErros(x => ({ ...x, titulo: undefined })))}
        placeholder="Padaria, Uber, farmácia"
        maxLength={80}
        returnKeyType="done"
        onSubmitEditing={salvar}
        erro={erros.titulo}
      />
      {lim ? <Nota>{`${semEmoji(tipoAgora)}: ${limiteTxt(lim, brl)} em ${nomeMes(kDia)}.`}</Nota> : null}
      {/* quando e quem vê em linhas (Gus 22/10) */}
      <Grupo>
        <Escolha
          titulo="Quando"
          icone={CalendarDays}
          opcoes={
            dias.includes(dia)
              ? (dias.map((x, i) => [x, ['Hoje', 'Ontem', 'Anteontem'][i]]) as [string, string][])
              : ([[dia, curto(dia)], ...dias.map((x, i) => [x, ['Hoje', 'Ontem', 'Anteontem'][i]])] as [string, string][])
          }
          valor={dia}
          aoEscolher={v => (setDia(v), lin.fechar())}
          aberta={lin.aberta === 'quando'}
          aoAbrir={() => lin.abrir('quando')}
        />
        {dados.membros.length > 1 ? (
          <Escolha
            titulo="Quem vê"
            icone={Eye}
            opcoes={[
              ['casa', 'A casa'],
              ['eu', 'Só eu'],
            ]}
            valor={soEu ? 'eu' : 'casa'}
            aoEscolher={v => (setSoEu(v === 'eu'), lin.fechar())}
            aberta={lin.aberta === 've'}
            aoAbrir={() => lin.abrir('ve')}
          />
        ) : null}
      </Grupo>
      {cartao ? <Nota>Este gasto entrou na fatura de um cartão: ele soma na conta do cartão, não no dia.</Nota> : null}
      <Botao titulo={g ? 'Salvar' : 'Adicionar gasto'} onPress={salvar} />
      {g ? <View className="mt-4"><LinhaRevisao t="g" item={g} /></View> : null}
      {g ? (
        <Botao
          titulo="Excluir"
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
  const lin = useAberta();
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
  const [diferente, setDiferente] = useState(doMes0 != null);
  const [casaVe, setCasaVe] = useState(minha ? minha.shared : true);
  const [naCasa, setNaCasa] = useState(escrito(aporte?.amount));
  const [erros, setErros] = useState<Partial<Record<'valor' | 'doMes' | 'naCasa', string>>>({});
  const outros = dados.membros.length > 1;
  const nomeDoMes = Maiuscula(nomeMes(mes));

  const salvar = () => {
    const v = lerValor(valor),
      m = diferente ? lerValor(doMes) : null,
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
  return (
    <View>
      <Campo
        rotulo={`Quanto entra por mês (${simbolo(moeda)})`}
        value={valor}
        onChangeText={v => (setValor(v), setErros(x => ({ ...x, valor: undefined })))}
        keyboardType="decimal-pad"
        placeholder="0,00"
        autoFocus={!minha}
        erro={erros.valor}
      />
      <Grupo>
        <Escolha
          titulo="Moeda"
          icone={Coins}
          opcoes={MOEDA_OPCOES}
          valor={moeda}
          aoEscolher={v => (setMoeda(v), lin.fechar())}
          aberta={lin.aberta === 'moeda'}
          aoAbrir={() => lin.abrir('moeda')}
        />
      </Grupo>
      <Nota>
        {moeda
          ? `Recebe em ${NOME_MOEDA[moeda]}? O Homya converte para reais pela cotação do dia.`
          : 'Recebe em dólar ou euro? Escolha a moeda: o Homya converte para reais pela cotação do dia.'}
      </Nota>
      <Grupo className="mb-4">
        <LinhaChave titulo={`${nomeDoMes} foi diferente`} ligado={diferente} aoMudar={v => (setDiferente(v), setErros(x => ({ ...x, doMes: undefined })))} />
      </Grupo>
      {diferente ? (
        <>
          <Campo
            rotulo={`Quanto entrou em ${nomeDoMes} (${simbolo(moeda)})`}
            value={doMes}
            onChangeText={v => (setDoMes(v), setErros(x => ({ ...x, doMes: undefined })))}
            keyboardType="decimal-pad"
            placeholder="0,00"
            autoFocus
            erro={erros.doMes}
          />
          <Nota>{`O valor vale só para ${nomeDoMes}; os outros meses ficam com a renda por mês.`}</Nota>
        </>
      ) : null}
      {outros ? (
        <>
          <Grupo>
            <Escolha
              titulo="Quem vê"
              icone={Eye}
              opcoes={[
                ['casa', 'A casa'],
                ['eu', 'Só eu'],
              ]}
              valor={casaVe ? 'casa' : 'eu'}
              aoEscolher={v => (setCasaVe(v === 'casa'), lin.fechar())}
              aberta={lin.aberta === 've'}
              aoAbrir={() => lin.abrir('ve')}
            />
          </Grupo>
          <Nota>{casaVe ? 'A casa soma a sua renda para saber quanto sobra no mês.' : 'Só você vê. Diga quanto põe na casa, e a casa conta só com esse valor.'}</Nota>
          {!casaVe ? (
            <Campo
              rotulo="Quanto você põe na casa (R$)"
              value={naCasa}
              onChangeText={v => (setNaCasa(v), setErros(x => ({ ...x, naCasa: undefined })))}
              keyboardType="decimal-pad"
              placeholder="0,00"
              erro={erros.naCasa}
            />
          ) : null}
        </>
      ) : null}
      <Botao titulo="Salvar" className="mt-2" onPress={salvar} />
      {minha ? (
        <Botao
          titulo="Remover a renda"
          tipo="perigo"
          className="mt-2"
          onPress={() => {
            const desfazer = salvarRenda(null, true, null);
            aoFechar();
            aviso('Renda removida', { desfazer });
          }}
        />
      ) : null}
    </View>
  );
}

/* ---------- a entrada extra (freela, venda, presente…): só neste mês ou todo mês, além da renda ---------- */
export function JanelaEntrada({ alvo, mes, vista, aoFechar }: { alvo: { x: Extra | null } | null; mes: string; vista: Vista; aoFechar: () => void }) {
  return (
    <Janela aberta={!!alvo} titulo={alvo?.x ? alvo.x.title : 'Nova entrada'} aoFechar={aoFechar}>
      {alvo ? <Entrada key={alvo.x?.id ?? 'nova'} x={alvo.x} mes={mes} soEu0={vista === 'eu'} aoFechar={aoFechar} /> : null}
    </Janela>
  );
}
function Entrada({ x, mes, soEu0, aoFechar }: { x: Extra | null; mes: string; soEu0: boolean; aoFechar: () => void }) {
  const lin = useAberta();
  const { dados } = useDados();
  const { salvarExtra, excluirExtra } = useDinheiro();
  const aviso = useAviso();
  const [titulo, setTitulo] = useState(x?.title ?? '');
  const [valor, setValor] = useState(escrito(x?.amount));
  const [moeda, setMoeda] = useState(x?.currency && MOEDAS[x.currency] ? x.currency : '');
  const [todoMes, setTodoMes] = useState(!!x?.recurring);
  const [soEu, setSoEu] = useState(x ? !!x.private : soEu0);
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
    const row = { title: t, amount: v as number, currency: moeda || null, recurring: todoMes, private: soEu };
    if (x && row.title === x.title && row.amount === Number(x.amount) && row.currency === (x.currency ?? null) && row.recurring === !!x.recurring && row.private === !!x.private)
      return aoFechar();
    const desfazer = salvarExtra(row, mes, x);
    aoFechar();
    aviso(x ? 'Entrada salva' : `Entrada anotada: ${simbolo(moeda)} ${escrito(v as number)}`, { desfazer });
  };
  return (
    <View>
      <Campo
        rotulo="O que entrou"
        value={titulo}
        onChangeText={v => (setTitulo(v), setErros(y => ({ ...y, titulo: undefined })))}
        placeholder="Freela, venda, presente"
        maxLength={40}
        autoFocus={!x}
        erro={erros.titulo}
      />
      <Campo
        rotulo={`Quanto (${simbolo(moeda)})`}
        value={valor}
        onChangeText={v => (setValor(v), setErros(y => ({ ...y, valor: undefined })))}
        keyboardType="decimal-pad"
        placeholder="0,00"
        erro={erros.valor}
        aviso={!erros.valor && (lerValor(valor) ?? 99) < 5 && lerValor(valor) !== null ? 'Abaixo de 5: confira a vírgula (180 é 180,00; 1,80 é 1,80).' : undefined}
      />
      <Grupo>
        <Escolha
          titulo="Moeda"
          icone={Coins}
          opcoes={MOEDA_OPCOES}
          valor={moeda}
          aoEscolher={v => (setMoeda(v), lin.fechar())}
          aberta={lin.aberta === 'moeda'}
          aoAbrir={() => lin.abrir('moeda')}
        />
        <Escolha
          titulo="Repete"
          icone={Repeat}
          opcoes={[
            ['0', x ? 'Só uma vez' : `Só em ${nomeMes(mes)}`],
            ['1', 'Todo mês'],
          ]}
          valor={todoMes ? '1' : '0'}
          aoEscolher={v => (setTodoMes(v === '1'), lin.fechar())}
          aberta={lin.aberta === 'repete'}
          aoAbrir={() => lin.abrir('repete')}
        />
        {dados.membros.length > 1 ? (
          <Escolha
            titulo="Quem vê"
            icone={Eye}
            opcoes={[
              ['casa', 'A casa'],
              ['eu', 'Só eu'],
            ]}
            valor={soEu ? 'eu' : 'casa'}
            aoEscolher={v => (setSoEu(v === 'eu'), lin.fechar())}
            aberta={lin.aberta === 've'}
            aoAbrir={() => lin.abrir('ve')}
          />
        ) : null}
      </Grupo>
      {dados.membros.length > 1 ? (
        <>
          <Nota>{soEu ? 'Só você vê. Entra no que sobra só na sua visão.' : 'A casa vê e a entrada soma na renda da casa do mês.'}</Nota>
        </>
      ) : (
        <View className="h-1" />
      )}
      <Botao titulo={x ? 'Salvar' : 'Adicionar entrada'} onPress={salvar} />
      {x ? (
        <Botao
          titulo="Excluir"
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
        autoFocus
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
  const [erro, setErro] = useState<{ campo: 'valor' | 'km'; frase: string } | null>(null);
  const salvar = () => {
    const v = valor.trim() ? lerValor(valor) : 0,
      k = km.trim() ? Number(km.replace(/\D/g, '')) : null;
    if (v == null || Number.isNaN(v) || v >= CONTA_MAX) return setErro({ campo: 'valor', frase: 'Escreva o valor, como 280,00.' });
    if (k != null && (!Number.isFinite(k) || k >= 10000000)) return setErro({ campo: 'km', frase: 'Escreva o km do painel, como 52340.' });
    const desfazer = carroFeito(it, v, dia, k);
    aoFechar();
    aviso(`${it.title} feita`, { desfazer });
  };
  return (
    <View>
      <Campo
        rotulo="Quanto custou (R$)"
        value={valor}
        onChangeText={v => (setValor(v), setErro(null))}
        keyboardType="decimal-pad"
        placeholder={ult ? escrito(ult) : '0,00'}
        autoFocus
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
      />
      <Botao titulo="Marcar como feita" onPress={salvar} />
    </View>
  );
}
