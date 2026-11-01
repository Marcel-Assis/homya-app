/* Guardar e quitar, em Dinheiro (caixinhasHtml em js/bills.js e a janela do objetivo em js/goals.js do PWA): o grupo com os
   objetivos de juntar dinheiro e de quitar dívida, quanto já tem e quanto falta; a janela do objetivo (quanto tem, o ritmo até
   o prazo, Guardei · Tirei ou Paguei, quem pôs quanto e os últimos lançamentos, com Desfazer); e o formulário (novo ou Editar).
   Na janela, as páginas (lançar, editar) abrem dentro dela, com o voltar à esquerda. */
import { useMemo, useState } from 'react';
import { Pressable, View } from 'react-native';
import { CalendarDays, Check, CreditCard, Flag, PiggyBank, Plus, Target, Undo2 } from 'lucide-react-native';

import { Barra, Botao, Campo, FioDoAlto, Grupo, Icone, Janela, Linha, LinhaChave, QuemVe, Segmentado, Texto, Vazio, useAberta, useAviso, Escolha } from '@/components/ui';
import { CONTA_MAX, type FormObjetivo as FormObjetivoT, useDinheiro } from '@/dados/dinheiro';
import { JanelaPlanos } from '@/components/eu/Planos';
import { FRASE_HABITOS } from '@/components/eu/Plus';
import { useDados } from '@/dados/dados';
import { saiuDasMetas } from '@/dados/regras/metas';
import { usePerfil } from '@/dados/perfil';
import { lerValor } from '@/dados/regras/compras';
import type { Vista } from '@/dados/regras/dinheiro';
import { guardarDaVista, guardarPorMes, pagamentosQueContam, podeLancar, prazos, progresso, ritmo, type Objetivo, type Vez } from '@/dados/regras/guardar';
import { brl, curto, hojeStr, somarDias } from '@/lib/datas';

const escrito = (v: number | null | undefined) => (v == null ? '' : v.toFixed(2).replace('.', ','));
const Maiuscula = (s: string) => s[0].toUpperCase() + s.slice(1);

function Nota({ children }: { children: string }) {
  return (
    <Texto estilo="detalhe" tom="suave" className="mb-5 mt-2 px-2">
      {children}
    </Texto>
  );
}

/* os objetivos e os pagamentos que contam, já na visão aberta */
export function useGuardar(vista: Vista) {
  const { dados, eu } = useDados();
  const pagamentos = useMemo(() => pagamentosQueContam(dados.pagamentos, dados.pagamentosGuardar), [dados.pagamentos, dados.pagamentosGuardar]);
  const lista = useMemo(() => guardarDaVista(dados.objetivos, eu ?? '', vista), [dados.objetivos, eu, vista]);
  const prog = (g: Objetivo) => progresso(g, dados.lancamentos, pagamentos, dados.contas);
  return { lista, prog };
}

/* o grupo em Dinheiro: cada objetivo com o que falta e quanto já tem (só o "só eu" ganha marca); "Juntar dinheiro" no fim */
export function GrupoGuardar({ vista, aoAbrir, aoNovo }: { vista: Vista; aoAbrir: (id: string) => void; aoNovo: () => void }) {
  const { dados, eu } = useDados();
  const { lista, prog } = useGuardar(vista);
  const dep = dados.membros.find(m => m.user_id === eu)?.role === 'dependent';
  const casa = dados.membros.length > 1;
  if (!lista.length && dep) return null;
  return (
    <Grupo rotulo={lista.length ? `Guardar e quitar · ${lista.length}` : 'Guardar e quitar'}>
      {lista.map(g => {
        const P = prog(g);
        return (
          <Linha
            key={g.id}
            titulo={g.title}
            icone={g.kind === 'debt' ? CreditCard : PiggyBank}
            detalhe={`${P.falta}${casa && g.private ? ' · só eu' : ''}`}
            valor={brl(P.tem)}
            aoTocar={() => aoAbrir(g.id)}
            rotuloAcessivel={`${g.title}: ${brl(P.tem)} de ${brl(P.alvo)}, ${P.falta}`}
          />
        );
      })}
      {dep ? null : <Linha titulo="Juntar dinheiro" icone={Plus} detalhe={lista.length ? undefined : 'viagem, reserva, quitar o cartão'} aoTocar={aoNovo} />}
    </Grupo>
  );
}

type Pagina = { p: 'ver' } | { p: 'lancar'; m: 'in' | 'out' } | { p: 'editar' };

/* a janela: com id, o objetivo aberto; com "novo", o formulário de um novo (já da casa, na visão Da casa) */
/* alvo novo com titulo e porMes: vem do Plano ("Guardar R$ X por mês"), já com o nome e quanto guardar por mês */
export function JanelaObjetivo({ alvo, vista, aoFechar }: { alvo: { id: string } | { novo: true; titulo?: string; porMes?: number } | null; vista: Vista; aoFechar: () => void }) {
  const { dados } = useDados();
  const [pag, setPag] = useState<Pagina>({ p: 'ver' });
  const [criado, setCriado] = useState<string | null>(null);
  const id = alvo && 'id' in alvo ? alvo.id : criado;
  const g = id ? dados.objetivos.find(x => x.id === id) : null;
  const fechar = () => (setPag({ p: 'ver' }), setCriado(null), aoFechar());
  const novo = !!alvo && !id;
  const { cheio } = usePerfil();
  const titulo = novo
    ? 'Juntar dinheiro'
    : !g
      ? ''
      : pag.p === 'lancar'
        ? g.kind === 'debt'
          ? 'Quanto pagou'
          : pag.m === 'out'
            ? 'Quanto tirou'
            : 'Quanto guardou'
        : pag.p === 'editar'
          ? 'Editar'
          : g.title;
  /* o juntar dinheiro conta no limite de hábitos do Grátis */
  if (novo && cheio('goals')) return <JanelaPlanos aberta motivo={FRASE_HABITOS} aoFechar={fechar} />;
  return (
    <Janela aberta={!!alvo} titulo={titulo} aoFechar={fechar} aoVoltar={!novo && pag.p !== 'ver' ? () => setPag({ p: 'ver' }) : undefined}>
      {novo ? (
        <FormObjetivo
          key="novo"
          g={null}
          inicial={alvo && 'novo' in alvo ? alvo : undefined}
          daCasa={vista === 'casa' || (!!alvo && 'porMes' in alvo && vista !== 'eu' && dados.membros.length > 1)}
          aoFim={idNovo => (idNovo ? setCriado(idNovo) : fechar())}
        />
      ) : g ? (
        pag.p === 'lancar' ? (
          <Lancar key={`l${pag.m}`} g={g} m={pag.m} aoFim={() => setPag({ p: 'ver' })} />
        ) : pag.p === 'editar' ? (
          <FormObjetivo key={`e${g.id}`} g={g} daCasa={false} aoFim={x => (x === null ? fechar() : setPag({ p: 'ver' }))} />
        ) : (
          <VerObjetivo g={g} aoLancar={m => setPag({ p: 'lancar', m })} aoEditar={() => setPag({ p: 'editar' })} />
        )
      ) : alvo ? (
        <Vazio icone={PiggyBank} titulo="Não existe mais" texto="Feche a janela: este objetivo foi excluído." />
      ) : null}
    </Janela>
  );
}

function VerObjetivo({ g, aoLancar, aoEditar }: { g: Objetivo; aoLancar: (m: 'in' | 'out') => void; aoEditar: () => void }) {
  const { dados, eu } = useDados();
  const { prog } = useGuardar('tudo');
  const hoje = hojeStr(),
    P = prog(g),
    r = ritmo(g, P, hoje),
    euU = eu ?? '';
  const nome = (u: string | null, cap = false) => (!u ? '' : u === eu ? (cap ? 'Você' : 'você') : (dados.membros.find(m => m.user_id === u)?.display_name ?? 'Alguém'));
  const pode = podeLancar(g, euU, dados.membros),
    dono = g.created_by === eu,
    divida = g.kind === 'debt';
  const total = P.por.reduce((s, x) => s + Math.max(0, x.v), 0);
  const mostraPor = P.por.length > 1 || (P.por.length === 1 && (g.contrib !== 'me' || P.por[0].uid !== g.created_by));
  const frase = P.pct >= 1 ? (divida ? 'Dívida quitada!' : 'Objetivo batido!') : r ? r.frase : Maiuscula(P.falta) + '.';
  return (
    <View>
      <View className="mb-5 overflow-hidden rounded-lg border border-border bg-card p-4">
        <FioDoAlto />
        <Texto estilo="rotulo" tom="suave">
          {divida ? 'Pago até agora' : 'Juntado até agora'}
        </Texto>
        <Texto estilo="numero" className="mt-1">
          {brl(P.tem)}
          <Texto estilo="detalhe" tom="suave">{` de ${brl(P.alvo)}`}</Texto>
        </Texto>
        <View className="my-3">
          <Barra pct={P.pct} rotulo={`${Math.round(P.pct * 100)}% de ${brl(P.alvo)}`} />
        </View>
        <Texto estilo="detalhe" tom={P.pct >= 1 ? 'feito' : r?.estado === 'atrasado' ? 'atrasado' : r?.estado === 'atencao' ? 'atencao' : 'suave'}>
          {frase}
        </Texto>
        {P.conta ? (
          <Texto estilo="detalhe" tom="suave" className="mt-2">
            {`Sobe quando a conta “${P.conta.title}” é paga em Dinheiro.`}
          </Texto>
        ) : null}
      </View>

      {pode ? (
        <View className="mb-6 flex-row gap-2">
          <Botao titulo={divida ? 'Paguei' : 'Guardei'} icone={Plus} className="flex-1" onPress={() => aoLancar('in')} />
          {divida ? null : <Botao titulo="Tirei" tipo="contorno" className="flex-1" onPress={() => aoLancar('out')} />}
        </View>
      ) : null}

      {mostraPor ? (
        <Grupo rotulo="Quem pôs">
          {P.por.map(x => (
            <Linha key={x.uid} titulo={nome(x.uid, true)} valor={`${brl(x.v)} · ${total ? Math.round((Math.max(0, x.v) / total) * 100) : 0}%`} />
          ))}
        </Grupo>
      ) : null}

      {P.log.length ? (
        <Lancamentos g={g} log={P.log.slice(0, 8)} rotulo="Últimos lançamentos" />
      ) : (
        <SemLancamentos g={g} />
      )}

      {dono ? <Botao titulo="Editar" tipo="contorno" className="mt-2" onPress={aoEditar} /> : null}
    </View>
  );
}

/* os lançamentos (Guardei, Tirei, Paguei e a conta paga), com Desfazer em quem lançou ou no dono; a janela e a página usam */
export function Lancamentos({ g, log, rotulo, nota }: { g: Objetivo; log: Vez[]; rotulo: string; nota?: string }) {
  const { dados, eu } = useDados();
  const { apagarLancamento } = useDinheiro();
  const aviso = useAviso();
  const nome = (u: string | null, cap = false) => (!u ? '' : u === eu ? (cap ? 'Você' : 'você') : (dados.membros.find(m => m.user_id === u)?.display_name ?? 'Alguém'));
  const dono = g.created_by === eu,
    divida = g.kind === 'debt';
  return (
    <Grupo rotulo={rotulo} nota={nota}>
    {log.map(x => {
      const e = !x.conta ? dados.lancamentos.find(l => l.id === x.id) : null;
      const o = x.conta ? (divida ? 'Parcela paga em Dinheiro' : 'Conta paga em Dinheiro') : divida ? 'Pagou' : x.v < 0 ? 'Tirou' : 'Guardou';
      const desfaz = e && (e.user_id === eu || dono);
      return (
        <View key={x.id} className="min-h-toque flex-row items-center gap-3 px-4 py-2">
          <View className="flex-1">
            <Texto>{o}</Texto>
            <Texto estilo="detalhe" tom="suave">
              {[nome(x.uid), curto(x.dia)].filter(Boolean).join(' · ')}
            </Texto>
          </View>
          <Texto estilo="detalhe" tom={x.v < 0 ? 'suave' : 'normal'}>{`${x.v < 0 ? '− ' : '+ '}${brl(Math.abs(x.v))}`}</Texto>
          {desfaz ? (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={`Apagar este lançamento de ${brl(Math.abs(x.v))}`}
              onPress={() => aviso('Lançamento apagado', { desfazer: apagarLancamento(e!) })}
              className="min-h-toque min-w-toque items-center justify-center">
              <Icone icone={Undo2} tamanho={18} cor="muted-foreground" />
            </Pressable>
          ) : null}
        </View>
      );
    })}
        </Grupo>
  );
}

export function SemLancamentos({ g }: { g: Objetivo }) {
  const { dados, eu } = useDados();
  const pode = podeLancar(g, eu ?? '', dados.membros),
    divida = g.kind === 'debt';
  return (
    <Vazio
          icone={divida ? CreditCard : PiggyBank}
          titulo="Nenhum lançamento ainda"
          texto={
            pode
              ? `Toque em ${divida ? 'Paguei' : 'Guardei'} quando ${divida ? 'pagar uma parte' : 'separar um dinheiro'}: o Homya soma e mostra quanto falta.`
              : 'Quando alguém lançar, aparece aqui.'
          }
        />
  );
}

/* na página do objetivo: Guardei · Tirei (ou Paguei) e Editar abrem como janela curta */
export function JanelaLancar({ g, m, aoFechar }: { g: Objetivo; m: 'in' | 'out' | null; aoFechar: () => void }) {
  return (
    <Janela aberta={!!m} titulo={g.kind === 'debt' ? 'Quanto pagou' : m === 'out' ? 'Quanto tirou' : 'Quanto guardou'} aoFechar={aoFechar}>
      {m ? <Lancar key={m} g={g} m={m} aoFim={aoFechar} /> : null}
    </Janela>
  );
}
/* aoExcluir: o objetivo saiu (a página volta) */
export function JanelaEditarObjetivo({ g, aberta, aoFechar, aoExcluir }: { g: Objetivo; aberta: boolean; aoFechar: () => void; aoExcluir: () => void }) {
  return (
    <Janela aberta={aberta} titulo="Editar" aoFechar={aoFechar}>
      {aberta ? <FormObjetivo key={`e${g.id}`} g={g} daCasa={false} aoFim={x => (x === null ? (aoFechar(), aoExcluir()) : aoFechar())} /> : null}
    </Janela>
  );
}

/* Guardei · Tirei (ou Paguei): o valor e o dia */
function Lancar({ g, m: m0, aoFim }: { g: Objetivo; m: 'in' | 'out'; aoFim: () => void }) {
  const lin = useAberta();
  const { lancar } = useDinheiro();
  const aviso = useAviso();
  const hoje = hojeStr();
  const [m, setM] = useState(m0);
  const [valor, setValor] = useState('');
  const [dia, setDia] = useState(hoje);
  const [erro, setErro] = useState<string | null>(null);
  const divida = g.kind === 'debt';
  const salvar = () => {
    const v = lerValor(valor);
    if (v == null || Number.isNaN(v) || v <= 0) return setErro('Escreva um valor maior que zero, como 200,00.');
    if (v >= CONTA_MAX) return setErro('O valor passa do limite. Confira os centavos.');
    const desfazer = lancar(g, m === 'out' ? -v : v, dia);
    aoFim();
    aviso(divida ? `Pagamento de ${brl(v)} anotado` : m === 'out' ? `Tirou ${brl(v)} de ${g.title}` : `Guardou ${brl(v)} em ${g.title}`, { desfazer });
  };
  return (
    <View>
      {divida ? null : (
        <View className="mb-5">
          <Segmentado
            rotulo="Guardei ou tirei"
            opcoes={[
              ['in', 'Guardei'],
              ['out', 'Tirei'],
            ]}
            valor={m}
            aoMudar={setM}
          />
        </View>
      )}
      <Campo
        rotulo={divida ? 'Quanto pagou (R$)' : m === 'out' ? 'Quanto tirou (R$)' : 'Quanto guardou (R$)'}
        value={valor}
        onChangeText={v => (setValor(v), setErro(null))}
        keyboardType="decimal-pad"
        placeholder="0,00"
        autoFocus
        erro={erro}
      />
      <Grupo>
        <Escolha
          titulo="Quando"
          icone={CalendarDays}
          opcoes={[
            [hoje, 'Hoje'],
            [somarDias(hoje, -1), 'Ontem'],
            [somarDias(hoje, -2), 'Anteontem'],
          ]}
          valor={dia}
          aoEscolher={v => (setDia(v), lin.fechar())}
          aberta={lin.aberta === 'dia'}
          aoAbrir={() => lin.abrir('dia')}
        />
      </Grupo>
      <Botao titulo="Salvar" onPress={salvar} />
    </View>
  );
}

/* o formulário: nome, juntar ou quitar, quanto, até quando, onde guardar (a conta "Guardar") ou a conta que abate a dívida, quem vê.
   aoFim recebe o id do novo (abre nele), "" ao salvar a mudança e null ao excluir */
/* rascunho: o objetivo de uma meta (curadoria 31/10); começa com o que já foi escrito e "Pronto" devolve o formulário conferido */
export type RascunhoObjetivo = { f?: Partial<FormObjetivoT>; aoPronto: (f: FormObjetivoT) => void };
export function FormObjetivo({
  g,
  inicial,
  daCasa,
  aoFim,
  rascunho,
}: {
  g: Objetivo | null;
  inicial?: { titulo?: string; porMes?: number };
  daCasa: boolean;
  aoFim: (id: string | null) => void;
  rascunho?: RascunhoObjetivo;
}) {
  const R = rascunho?.f;
  const lin = useAberta();
  const { dados, eu } = useDados();
  const { salvarObjetivo, excluirObjetivo } = useDinheiro();
  const aviso = useAviso();
  const hoje = hojeStr();
  const [titulo, setTitulo] = useState(g?.title ?? R?.titulo ?? inicial?.titulo ?? '');
  const [tipo, setTipo] = useState<'save' | 'debt'>(g?.kind === 'debt' || R?.tipo === 'debt' ? 'debt' : 'save');
  const [alvo, setAlvo] = useState(escrito(g?.target ?? (R?.alvo || null)));
  const [prazo, setPrazo] = useState(g?.due ?? R?.prazo ?? '');
  const [soEu, setSoEu] = useState(g ? !!g.private : R?.soEu ?? !daCasa);
  const [criarConta, setCriarConta] = useState(R?.criarConta ?? true);
  const [porMes, setPorMes] = useState(R?.porMes ? escrito(R.porMes) : inicial?.porMes ? escrito(inicial.porMes) : '');
  const [conta, setConta] = useState(g?.bill_id ?? R?.conta ?? '');
  const [erros, setErros] = useState<Partial<Record<'titulo' | 'alvo' | 'porMes', string>>>({});
  const casa = dados.membros.length > 1;
  const opcoesPrazo = prazos(hoje);
  const temPrazo = opcoesPrazo.some(o => o[0] === prazo) ? opcoesPrazo : [...opcoesPrazo.slice(0, 2), [prazo, curto(prazo)] as [string, string]];
  const contas = dados.contas.filter(c => c.active !== false && c.category !== 'Guardar' && (!c.private || c.created_by === eu)).slice(0, 12);
  const A = lerValor(alvo);
  const sugestao = A && A > 0 && !Number.isNaN(A) ? guardarPorMes(A, null, prazo || null, hoje) : null;
  const pm = lerValor(porMes);

  const salvar = () => {
    const e: typeof erros = {};
    const t = titulo.replace(/\s+/g, ' ').trim().slice(0, 60);
    if (!t) e.titulo = tipo === 'debt' ? 'Escreva o nome, como “Cartão de crédito”.' : 'Escreva o nome, como “Viagem de férias”.';
    if (A == null || Number.isNaN(A)) e.alvo = tipo === 'debt' ? 'Escreva o valor total da dívida, como 3.000,00.' : 'Escreva quanto quer juntar, como 10.000,00.';
    else if (A <= 0) e.alvo = 'Escreva um valor maior que zero.';
    else if (A >= 100000000) e.alvo = 'O valor passa do limite. Confira os centavos.';
    if (!g && tipo === 'save' && criarConta && porMes.trim() && (pm == null || Number.isNaN(pm) || pm <= 0)) e.porMes = 'Escreva quanto guardar por mês, como 500,00.';
    if (!g && tipo === 'save' && criarConta && !porMes.trim() && !sugestao && !e.alvo) e.porMes = 'Escreva quanto guardar por mês, ou escolha até quando.';
    setErros(e);
    if (Object.keys(e).length) return;
    const f: FormObjetivoT = {
      titulo: t,
      tipo,
      alvo: A as number,
      prazo: prazo || null,
      soEu,
      criarConta: tipo === 'save' && criarConta,
      porMes: pm && !Number.isNaN(pm) ? pm : null,
      conta: conta || null,
    };
    if (g) {
      const igual =
        f.titulo === g.title &&
        f.alvo === g.target &&
        (f.prazo ?? null) === (g.due ?? null) &&
        f.soEu === !!g.private &&
        (tipo !== 'debt' || (f.conta ?? null) === (g.bill_id ?? null));
      if (!igual) aviso('Objetivo salvo', { desfazer: salvarObjetivo(f, g).desfazer });
      return aoFim('');
    }
    if (rascunho) return rascunho.aoPronto(f);
    const r = salvarObjetivo(f);
    aviso(r.conta ? 'Criado. A conta para guardar já está em Dinheiro.' : 'Objetivo criado', { desfazer: r.desfazer });
    aoFim(r.id);
  };

  return (
    <View>
      <Campo
        rotulo="Nome"
        value={titulo}
        onChangeText={v => (setTitulo(v), setErros(x => ({ ...x, titulo: undefined })))}
        placeholder={tipo === 'debt' ? 'Cartão, empréstimo' : 'Viagem, reserva, carro novo'}
        maxLength={60}
        autoFocus={!g}
        erro={erros.titulo}
      />
      {g ? null : (
        <Grupo>
          <Escolha
            titulo="O que é"
            icone={Target}
            opcoes={[
              ['save', 'Juntar dinheiro'],
              ['debt', 'Quitar dívida'],
            ]}
            valor={tipo}
            aoEscolher={v => (setTipo(v), lin.fechar())}
            aberta={lin.aberta === 'tipo'}
            aoAbrir={() => lin.abrir('tipo')}
          />
        </Grupo>
      )}
      <Campo
        rotulo={tipo === 'debt' ? 'Valor total da dívida (R$)' : 'Quanto quer juntar (R$)'}
        value={alvo}
        onChangeText={v => (setAlvo(v), setErros(x => ({ ...x, alvo: undefined })))}
        keyboardType="decimal-pad"
        placeholder="0,00"
        erro={erros.alvo}
        aviso={!erros.alvo && A != null && !Number.isNaN(A) && A > 0 && A < 5 ? 'Abaixo de R$ 5: confira a vírgula (180 é R$ 180,00; 1,80 é R$ 1,80).' : undefined}
      />
      <Grupo nota="Com prazo, o Homya mostra se você está no ritmo para chegar lá.">
        <Escolha
          titulo="Até quando"
          icone={Flag}
          opcoes={temPrazo}
          valor={prazo}
          aoEscolher={v => (setPrazo(v), lin.fechar())}
          aberta={lin.aberta === 'prazo'}
          aoAbrir={() => lin.abrir('prazo')}
        />
      </Grupo>

      {!g && tipo === 'save' ? (
        <>
          <View className="mb-2 overflow-hidden rounded-lg border border-border bg-card">
            <LinhaChave titulo="Guardar todo mês" ligado={criarConta} aoMudar={setCriarConta} />
          </View>
          {criarConta ? (
            <>
              <Nota>{`O Homya cria a conta “Guardar: ${titulo.trim() || 'objetivo'}” em Dinheiro. Cada vez que ela é paga, o objetivo sobe.`}</Nota>
              <Campo
                rotulo="Quanto por mês (R$)"
                value={porMes}
                onChangeText={v => (setPorMes(v), setErros(x => ({ ...x, porMes: undefined })))}
                keyboardType="decimal-pad"
                placeholder={sugestao ? escrito(sugestao.v) : '0,00'}
                erro={erros.porMes}
              />
            </>
          ) : (
            <Nota>Sem conta: você lança no objetivo com “Guardei” e “Tirei”.</Nota>
          )}
        </>
      ) : null}

      {tipo === 'debt' && contas.length ? (
        <Grupo rotulo="Ligar a uma conta de Dinheiro" nota={conta ? 'Cada pagamento dessa conta abate a dívida.' : 'Sem conta: você lança no objetivo com “Paguei”.'}>
          {[{ id: '', title: 'Nenhuma', installments: null }, ...contas].map(c => (
            <Pressable
              key={c.id || 'nenhuma'}
              accessibilityRole="radio"
              accessibilityState={{ checked: conta === c.id }}
              onPress={() => setConta(c.id)}
              className="min-h-toque flex-row items-center gap-3 px-4 py-3 active:bg-accent">
              <Texto className="flex-1" numberOfLines={1}>
                {c.installments ? `${c.title} (${c.installments}x)` : c.title}
              </Texto>
              {conta === c.id ? <Icone icone={Check} tamanho={20} cor="destaque" /> : null}
            </Pressable>
          ))}
        </Grupo>
      ) : null}

      {casa && (!g || g.created_by === eu) ? (
        <Grupo nota={soEu ? 'Ninguém mais da casa vê este objetivo.' : 'Todos da casa veem e podem lançar o que puseram.'}>
          <QuemVe soEu={soEu} aoMudar={setSoEu} aberta={lin.aberta === 've'} aoAbrir={() => lin.abrir('ve')} />
        </Grupo>
      ) : null}

      <Botao titulo={g ? 'Salvar' : rascunho ? 'Pronto' : 'Criar objetivo'} onPress={salvar} />
      {g ? (
        <Botao
          titulo="Excluir objetivo"
          tipo="perigo"
          className="mt-2"
          onPress={() => {
            aoFim(null);
            const r = excluirObjetivo(g);
            const metas = saiuDasMetas(g.id, dados.habitos);
            aviso(r.encerrou ? `Objetivo excluído. A conta de guardar foi encerrada em Dinheiro${metas}.` : `Objetivo excluído${metas}`, { desfazer: r.desfazer });
          }}
        />
      ) : null}
    </View>
  );
}
