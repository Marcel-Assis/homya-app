/* Anotar (o + do menu, em qualquer tela): um campo só para "leite, luz dia 10, lixo terça". Enquanto a pessoa escreve,
   aparece o que o Homya entendeu de cada parte (Nielsen 1, status à vista); tocar no tipo abre a lista dos tipos (compra, conta, tarefa,
   compromisso, gasto, abastecer) antes de gravar (Nielsen 3 e 5). Grava pela fila, fecha na hora e o aviso tem Desfazer.
   O mesmo campo busca no Homya ("carro", "pix": "Abrir no Homya") e, vazio, mostra a grade de criar (Gus, 30/10; Criar.tsx).
   Também registra nos seus hábitos (Gus, 25/10): "comi uma coxinha" entra como fora do plano, "corri 5 km" na corrida; vazio,
   as fichas de Registrar abrem a página de cada hábito que pede algo hoje. Se o Homya entendeu errado, tocar na linha do hábito abre
   ali mesmo as opções (o hábito, quando há dois do mesmo tipo, o livro, a matéria) e os números (quanto e kcal, km e tempo…). */
import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from 'react';
import { Pressable, View } from 'react-native';
import { CalendarClock, CalendarDays, Check, CircleCheck, ClipboardList, Dumbbell, FileText, Fuel, GraduationCap, Pill, NotebookPen, PiggyBank, Plus, Receipt, Repeat, Salad, ShoppingCart, Sparkles, StickyNote, Wallet, type LucideIcon } from 'lucide-react-native';

import { JanelasDoCriar, useIrPara, useMostrar } from '@/components/Criar';
import { Abre, Apertavel, Botao, CaixaDoIcone, Campo, Divisoria, Escolha, Fichas, Grupo, Icone, Janela, Linha, SetaQueGira, Texto, useAberta, useAviso } from '@/components/ui';
import { buscar, gruposDaSecao, type Destino, type OpcaoCriar, type SecaoCriar } from '@/dados/regras/busca';
import { useDados } from '@/dados/dados';
import { useAnotarHabitos } from '@/dados/anotarHabitos';
import { textoDasTarefas } from '@/dados/regras/habitos/tarefas';
import { useCtxHabitos } from '@/dados/habitos';
import { lerHabito, type Ajuste, type LeituraHabito } from '@/dados/regras/habitos/anotar';
import { fmt, lerNumero } from '@/dados/regras/habitos/base';
import { meusAtivos, pedeHoje } from '@/dados/regras/habitos';
import { MAX_PARTES, LIMITE_DA_PARTE, TIPOS as TIPOS_TODOS, deUmaVez, faltaNaParte, foraDoLimite, semRepetir, parte, separar, adivinhar, tiposDe, type Parte, type TipoParte } from '@/dados/regras/anotar';
import { usePerfil } from '@/dados/perfil';
import { fraseDoLimite, limite, usado } from '@/dados/regras/planos';
import { cn } from '@/lib/cn';
import { hojeStr } from '@/lib/datas';
import { useJanelaPlanos } from '@/components/eu/Plus';
import { carroDe, combustivel, preco } from '@/dados/regras/carro';

const ICONE: Record<TipoParte, LucideIcon> = { tarefa: CircleCheck, compra: ShoppingCart, conta: Wallet, compromisso: CalendarDays, gasto: Receipt, abastecer: Fuel, habito: Sparkles, nota: NotebookPen };
const NOME: Record<TipoParte, [string, string]> = { tarefa: ['tarefa', 'tarefas'], compra: ['compra', 'compras'], conta: ['conta', 'contas'], compromisso: ['compromisso', 'compromissos'],
  gasto: ['gasto', 'gastos'],
  abastecer: ['abastecimento', 'abastecimentos'],
  habito: ['registro', 'registros'],
  nota: ['anotação', 'anotações'],
};

/* abrir já com um texto (o exemplo dos Primeiros passos do Hoje); sem texto, o campo vazio */
/* abrir(texto?, secao?): a seção põe os blocos dela primeiro na grade (Gus, 01/11) */
const Ctx = createContext<(texto?: string, secao?: SecaoCriar) => void>(() => {});
export const useAbrirAnotar = () => useContext(Ctx);

/* "1 tarefa e 2 compras" */
export function resumo(ps: Parte[]) {
  const n = new Map<TipoParte, number>();
  ps.forEach(p => n.set(p.tipo, (n.get(p.tipo) ?? 0) + 1));
  const xs = [...n].map(([t, q]) => `${q} ${NOME[t][q === 1 ? 0 : 1]}`);
  return xs.length > 1 ? `${xs.slice(0, -1).join(', ')} e ${xs.at(-1)}` : (xs[0] ?? '');
}

function JanelaAnotar({ aoFechar, aoIr, aoPlanos, inicial = '', secao }: { aoFechar: () => void; aoIr: (d: Destino) => void; aoPlanos: (frase: string) => void; inicial?: string; secao?: SecaoCriar }) {
  const { dados, anotar, eu } = useDados();
  const { ligados, plano } = usePerfil();
  const hc = useCtxHabitos();
  const anotarHabitos = useAnotarHabitos();
  const aviso = useAviso();
  const [texto, setTexto] = useState(inicial);
  const [trocas, setTrocas] = useState<Record<number, TipoParte>>({});
  const [ajustes, setAjustes] = useState<Record<number, Ajuste>>({});
  const [aberta, setAberta] = useState<number | null>(null);
  const [erro, setErro] = useState<string | undefined>();
  const ctx = useMemo(() => {
    const c = carroDe(dados.carros), ls = dados.abastecimentos;
    return {
      lista: dados.compras.filter(x => !x.checked).map(x => x.title),
      frequentes: dados.frequentes.map(f => f.title),
      contas: dados.contas.filter(x => x.active).map(x => x.title),
      carro: c ? { combustivel: combustivel(c, ls), preco: (f: string) => preco(c, ls, f) } : null,
      habito: hc ? (b: string, aj?: Ajuste) => lerHabito(b, hc, aj) : undefined,
    };
  }, [dados, hc]);
  const habitos = useMemo(() => (hc ? meusAtivos(hc).filter(g => g.kind !== 'tasks' && pedeHoje(g, hc)) : []), [hc]);
  const brutos = useMemo(() => separar(texto), [texto]);
  const partes = useMemo(() => brutos.map((b, i) => parte(b, trocas[i] ?? adivinhar(b, ctx), ctx, undefined, ajustes[i])), [brutos, trocas, ajustes, ctx]);
  /* no Grátis, o que passa do limite de tarefas ou de gastos fica de fora, e a linha já diz isso antes de gravar (Nielsen 5) */
  const fora = useMemo(
    () => foraDoLimite(partes, k => (eu ? limite(k, ligados, plano) - usado(k, eu, dados, hojeStr()) : Infinity)),
    [partes, eu, ligados, plano, dados],
  );
  /* a conta e a tarefa que se repetem, passado o limite do Grátis, entram de uma vez, e a linha já diz isso */
  const umaVez = useMemo(
    () => deUmaVez(partes, k => (eu ? limite(k, ligados, plano) - usado(k, eu, dados, hojeStr()) : Infinity)),
    [partes, eu, ligados, plano, dados],
  );
  const dentro = partes.map((p, i) => (umaVez.has(i) ? semRepetir(p) : p)).filter((_, i) => !fora.has(i));
  const novas = dentro.filter(p => !('ja' in p && p.ja));
  const frase = fora.size ? fraseDoLimite(LIMITE_DA_PARTE[partes[[...fora][0]].tipo]!) : '';
  const mostrar = useMostrar();
  const achadas = useMemo(() => buscar(texto, mostrar), [texto, mostrar]);

  /* o tipo abre a lista dos tipos ali mesmo, com o ✓ no atual (Gus 01/11: pular para o próximo a cada toque confundia) */
  const [tipoAberto, setTipoAberto] = useState<number | null>(null);
  const trocar = (i: number, tipo: TipoParte) => {
    setTrocas(t => ({ ...t, [i]: tipo }));
    setTipoAberto(null);
  };
  const gravar = () => {
    if (!partes.length) return setErro('Escreva o que quer anotar, como "leite, luz dia 10, lixo terça".');
    if (!novas.length && fora.size) {
      aoFechar();
      return aoPlanos(frase);
    }
    if (!novas.length) return setErro('Tudo isso já estava anotado. Confira na lista ou em Dinheiro.');
    const falta = novas.map(faltaNaParte).find(Boolean);
    if (falta) return setErro(falta);
    const hs = novas.flatMap(p => (p.tipo === 'habito' ? [p] : []));
    const r = anotar(dentro.filter(p => p.tipo !== 'habito')),
      rh = hs.length ? anotarHabitos(hs.map(p => p.h)) : null;
    aoFechar();
    /* um registro só diz onde entrou: "Coxinha: 290 kcal fora do plano · Dieta" */
    const msg = (novas.length === 1 && hs.length === 1 ? `${hs[0].titulo}: ${hs[0].detalhe}` : `Anotado: ${resumo(novas)}`) + textoDasTarefas(rh?.n ?? 0);
    const deFora = partes.filter((_, i) => fora.has(i)).map(p => p.titulo);
    /* a anotação diz onde ficou e leva até lá (Ver), como o "Ver" do aviso do PWA */
    const so = novas.every(p => p.tipo === 'nota');
    aviso(deFora.length ? `${msg}. ${deFora.join(', ')} ficou de fora: chegou ao limite do Grátis (Seu perfil › Homya Plus)` : so ? `${msg}, só sua, em Anotações` : msg, {
      desfazer: () => (r.desfazer(), rh?.desfazer()),
      ...(so ? { alt: ['Ver', () => aoIr({ rota: '/notas?v=mine' })] as [string, () => void] } : {}),
    });
  };

  return (
    <>
      <Campo
        rotulo="O que você quer anotar?"
        placeholder="leite, luz dia 10, lixo terça…"
        value={texto}
        onChangeText={v => {
          setTexto(v);
          setErro(undefined);
          setTrocas({});
          setAjustes({});
          setAberta(null);
          setTipoAberto(null);
        }}
        multiline
        textAlignVertical="top"
        className="min-h-[96px] rounded-lg"
        erro={erro}
        aviso={brutos.length >= MAX_PARTES ? `Até ${MAX_PARTES} de cada vez; o resto fica para a próxima.` : undefined}
      />
      {achadas.length ? (
        <Grupo rotulo="Abrir no Homya">
          {achadas.map(f => (
            <Linha key={f.id} titulo={f.titulo} valor={f.onde} aoTocar={() => aoIr(f.ir)} />
          ))}
        </Grupo>
      ) : null}
      {partes.length ? (
        <Grupo rotulo="O que eu entendi" nota={partes.some(p => p.tipo === 'habito') ? 'Toque no tipo para escolher outro e na linha do hábito para mudar o que entendi. O que já existe não é anotado de novo.' : 'Toque no tipo para escolher outro. O que já existe não é anotado de novo.'}>
          {partes.map((p, i) => {
            const muda = p.tipo === 'habito' && !p.ja && (p.h.campos.length > 0 || p.h.escolhas.length > 0),
              abre = muda && aberta === i;
            const textos = (
              <View className="flex-1">
                <Texto numberOfLines={1}>{p.titulo}</Texto>
                <Texto estilo="detalhe" tom={fora.has(i) || umaVez.has(i) || ('ja' in p && p.ja) ? 'atencao' : 'suave'} numberOfLines={1}>
                  {fora.has(i) ? 'Fica de fora: limite do Grátis' : umaVez.has(i) ? (p.tipo === 'conta' ? 'Só este mês (Grátis)' : 'Uma vez (Grátis)') : p.detalhe}
                </Texto>
              </View>
            );
            return (
              <View key={i}>
                <View className="min-h-toque flex-row items-center gap-3 px-4 py-2">
                  <Icone icone={ICONE[p.tipo]} tamanho={20} />
                  {muda ? (
                    <Pressable
                      accessibilityRole="button"
                      accessibilityState={{ expanded: abre }}
                      accessibilityLabel={`${p.titulo}, ${p.detalhe}. Tocar para mudar`}
                      onPress={() => (setAberta(abre ? null : i), setTipoAberto(null))}
                      className="min-h-toque flex-1 flex-row items-center gap-2">
                      {textos}
                      <SetaQueGira aberta={abre} />
                    </Pressable>
                  ) : (
                    textos
                  )}
                  <Pressable
                    accessibilityRole="button"
                    accessibilityState={{ expanded: tipoAberto === i }}
                    accessibilityLabel={`${p.titulo}: ${NOME[p.tipo][0]}. Tocar para escolher o tipo`}
                    onPress={() => (setTipoAberto(tipoAberto === i ? null : i), setAberta(null))}
                    className="min-h-toque justify-center">
                    {/* o ▾ diz que o tipo é um botão que abre a lista (avaliação de iniciantes, 30/10) */}
                    <View className={cn('flex-row items-center gap-1 rounded-full border py-1 pl-3 pr-2', tipoAberto === i ? 'border-primary bg-secondary' : 'border-input')}>
                      <Texto estilo="detalhe" className="font-media">
                        {TIPOS_TODOS.find(t => t[0] === p.tipo)![1]}
                      </Texto>
                      <SetaQueGira aberta={tipoAberto === i} baixo tamanho={14} />
                    </View>
                  </Pressable>
                </View>
                {tipoAberto === i ? (
                  <Abre>
                    <View accessibilityRole="radiogroup" accessibilityLabel={`Tipo de ${p.titulo}`}>
                      {tiposDe(ctx, brutos[i]).map(([v, nome]) => (
                        <View key={v}>
                          <View className="ml-16 h-px bg-border" />
                          <Pressable
                            accessibilityRole="radio"
                            accessibilityState={{ selected: v === p.tipo }}
                            accessibilityLabel={nome}
                            onPress={() => trocar(i, v)}
                            className="min-h-toque flex-row items-center gap-3 px-4 active:bg-accent">
                            <CaixaDoIcone>
                              <Icone icone={ICONE[v]} tamanho={20} cor={v === p.tipo ? 'destaque' : undefined} />
                            </CaixaDoIcone>
                            <Texto className="flex-1" numberOfLines={1}>
                              {nome}
                            </Texto>
                            <View className="w-[22px]">{v === p.tipo ? <Icone icone={Check} cor="destaque" tamanho={22} /> : null}</View>
                          </Pressable>
                        </View>
                      ))}
                    </View>
                  </Abre>
                ) : null}
                {abre && p.tipo === 'habito' ? (
                  <Abre>
                    <AjusteDaLinha
                      h={p.h}
                      aj={ajustes[i] ?? {}}
                      aoMudar={a => {
                        setAjustes(x => ({ ...x, [i]: a }));
                        setErro(undefined);
                      }}
                    />
                  </Abre>
                ) : null}
              </View>
            );
          })}
        </Grupo>
      ) : (
        <>
          <Texto estilo="detalhe" tom="suave" className="mb-4 px-2">
            Escreva separando com vírgula, ou toque no que quer criar.
          </Texto>
          <GradeCriar aoIr={aoIr} secao={secao} />
          {habitos.length ? (
            <View className="mb-6">
              <Divisoria titulo="Registrar" />
              <Fichas
                rotulo="Registrar"
                opcoes={habitos.slice(0, 6).map(g => [g.id, g.title] as [string, string])}
                valor={null}
                aoTocar={id => aoIr({ rota: `/habito/${id}` })}
              />
            </View>
          ) : null}
        </>
      )}
      <Botao titulo={new Set(novas.map(p => p.tipo)).size === 1 ? `Anotar ${resumo(novas)}` : novas.length ? `Anotar ${novas.length} coisas` : 'Anotar'} onPress={gravar} />
    </>
  );
}

/* o que dá para mudar na linha do hábito: as escolhas (uma aberta por vez) e os números, dois por linha. O campo mostra o que a
   pessoa escreveu ou, sem nada escrito, o número de agora (as kcal acompanham a quantidade até a pessoa escrever as dela) */
function AjusteDaLinha({ h, aj, aoMudar }: { h: LeituraHabito; aj: Ajuste; aoMudar: (a: Ajuste) => void }) {
  const { aberta, abrir, fechar } = useAberta();
  const [txt, setTxt] = useState<Partial<Record<keyof Ajuste, string>>>({});
  const mostrar = (v: number) => (v ? fmt(v).replace(/\./g, '') : '');
  return (
    <View className="pb-2">
      {h.escolhas.map(e => (
        <Escolha
          key={e.k}
          titulo={e.rotulo}
          opcoes={e.opcoes}
          valor={e.valor}
          aberta={aberta === e.k}
          aoAbrir={() => abrir(e.k)}
          aoEscolher={v => {
            fechar();
            aoMudar({ ...aj, [e.k]: v });
          }}
        />
      ))}
      {h.campos.length ? (
        <View className="flex-row flex-wrap gap-x-3 px-4 pt-2">
          {h.campos.map(c => (
            <View key={c.k} className="min-w-[45%] flex-1">
              <Campo
                rotulo={c.rotulo}
                value={txt[c.k] ?? mostrar(c.valor)}
                onChangeText={t => {
                  setTxt(x => ({ ...x, [c.k]: t }));
                  const n = lerNumero(t),
                    a = { ...aj };
                  if (n != null && Number.isFinite(n)) a[c.k] = n;
                  else delete a[c.k];
                  aoMudar(a);
                }}
                keyboardType={c.decimal ? 'decimal-pad' : 'number-pad'}
                maxLength={6}
              />
            </View>
          ))}
        </View>
      ) : null}
    </View>
  );
}

/* o Criar em linhas (Gus 16/11: os círculos 4 por fileira gastavam espaço e deixavam fileiras com um só): cada opção numa pílula
   com o ícone e o nome ao lado, duas por fileira, nos blocos com a Divisoria. O campo continua no alto para quem prefere escrever */
const ICONES_CRIAR: Record<string, LucideIcon> = {
  tarefa: CircleCheck,
  compromisso: CalendarDays,
  projeto: ClipboardList,
  compra: ShoppingCart,
  habito: Repeat,
  treino: Dumbbell,
  estudo: GraduationCap,
  dieta: Salad,
  remedio: Pill,
  notas: StickyNote,
  gasto: Receipt,
  conta: FileText,
  juntar: PiggyBank,
  abastecer: Fuel,
  rotina: CalendarClock,
};
/* dois blocos só: o da seção no alto e "Mais" com o resto na ordem dos grupos (Organizar, Você, Dinheiro, Planejar), para nenhuma
   fileira ficar com uma pílula sozinha só porque o grupo é pequeno */
function blocosDoCriar(gs: { titulo: string; opcoes: OpcaoCriar[] }[]) {
  const [primeiro, ...resto] = gs;
  return [primeiro, { titulo: 'Mais', opcoes: resto.flatMap(g => g.opcoes) }];
}
function GradeCriar({ aoIr, secao }: { aoIr: (d: Destino) => void; secao?: SecaoCriar }) {
  const mostrar = useMostrar();
  return (
    <>
      {blocosDoCriar(gruposDaSecao(secao).map(g => ({ ...g, opcoes: g.opcoes.filter(mostrar) }))).map(g => {
        const os = g.opcoes;
        if (!os.length) return null;
        return (
          <View key={g.titulo} className="mb-4">
            <Divisoria titulo={g.titulo} />
            <View className="flex-row flex-wrap justify-between gap-y-2">
              {os.map(o => (
                <Apertavel key={o.id} quanto={0.97} accessibilityRole="button" accessibilityLabel={`Criar: ${o.titulo}`} onPress={() => aoIr(o.ir)} className="min-h-[48px] w-[48.8%] flex-row items-center gap-3 rounded-[20px] bg-card pl-2 pr-3">
                  <View className="h-8 w-8 items-center justify-center rounded-full bg-secondary">
                    <Icone icone={ICONES_CRIAR[o.id] ?? Plus} tamanho={17} cor="destaque" />
                  </View>
                  <Texto className="flex-1" numberOfLines={1}>
                    {o.titulo}
                  </Texto>
                </Apertavel>
              ))}
            </View>
          </View>
        );
      })}
    </>
  );
}

export function AnotarProvider({ children }: { children: ReactNode }) {
  const [aberta, setAberta] = useState(false);
  const [inicial, setInicial] = useState('');
  /* um botão que passa o próprio aoTocar manda o evento do toque: só um texto vira o começo do campo */
  const [secao, setSecao] = useState<SecaoCriar | undefined>();
  const abrir = useCallback((t?: string, s?: SecaoCriar) => {
    setInicial(typeof t === 'string' ? t : '');
    setSecao(typeof s === 'string' ? s : undefined);
    setAberta(true);
  }, []);
  const fechar = useCallback(() => setAberta(false), []);
  const { ir, janela, fechar: fecharJanela } = useIrPara(fechar);
  /* os planos abrem depois que o Anotar fecha (o limite do Grátis); ficam aqui porque o aviso pode abrir depois */
  const planos = useJanelaPlanos();
  return (
    <Ctx.Provider value={abrir}>
      {children}
      <Janela aberta={aberta} titulo="Criar" aoFechar={() => setAberta(false)}>
        {aberta ? <JanelaAnotar aoFechar={fechar} aoIr={ir} inicial={inicial} secao={secao} aoPlanos={f => setTimeout(() => planos.abrir(f), 400)} /> : null}
      </Janela>
      <JanelasDoCriar janela={janela} aoFechar={fecharJanela} />
      {planos.janela}
    </Ctx.Provider>
  );
}
