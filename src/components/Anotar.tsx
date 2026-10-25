/* Anotar (o + do menu, em qualquer tela): um campo só para "leite, luz dia 10, lixo terça". Enquanto a pessoa escreve,
   aparece o que o Homya entendeu de cada parte (Nielsen 1, status à vista); tocar no tipo troca (compra, conta, tarefa,
   compromisso, gasto, abastecer) antes de gravar (Nielsen 3 e 5). Grava pela fila, fecha na hora e o aviso tem Desfazer.
   O mesmo campo busca no Homya ("carro", "pix": "Abrir no Homya") e, vazio, mostra as fichas de criar (Gus, 21/10; Criar.tsx). */
import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from 'react';
import { Pressable, View } from 'react-native';
import { CalendarDays, CircleCheck, Fuel, Receipt, ShoppingCart, Wallet, type LucideIcon } from 'lucide-react-native';

import { JanelasDoCriar, useIrPara, useMostrar } from '@/components/Criar';
import { Botao, Campo, Fichas, Grupo, Icone, Janela, Linha, Texto, useAviso } from '@/components/ui';
import { ATALHOS, buscar, type Destino } from '@/dados/regras/busca';
import { useDados } from '@/dados/dados';
import { MAX_PARTES, faltaNaParte, parte, separar, adivinhar, tiposDe, type Parte, type TipoParte } from '@/dados/regras/anotar';
import { carroDe, combustivel, preco } from '@/dados/regras/carro';

const ICONE: Record<TipoParte, LucideIcon> = { tarefa: CircleCheck, compra: ShoppingCart, conta: Wallet, compromisso: CalendarDays, gasto: Receipt, abastecer: Fuel };
const NOME: Record<TipoParte, [string, string]> = { tarefa: ['tarefa', 'tarefas'], compra: ['compra', 'compras'], conta: ['conta', 'contas'], compromisso: ['compromisso', 'compromissos'],
  gasto: ['gasto', 'gastos'],
  abastecer: ['abastecimento', 'abastecimentos'],
};

/* abrir já com um texto (o exemplo dos Primeiros passos do Hoje); sem texto, o campo vazio */
const Ctx = createContext<(texto?: string) => void>(() => {});
export const useAbrirAnotar = () => useContext(Ctx);

/* "1 tarefa e 2 compras" */
export function resumo(ps: Parte[]) {
  const n = new Map<TipoParte, number>();
  ps.forEach(p => n.set(p.tipo, (n.get(p.tipo) ?? 0) + 1));
  const xs = [...n].map(([t, q]) => `${q} ${NOME[t][q === 1 ? 0 : 1]}`);
  return xs.length > 1 ? `${xs.slice(0, -1).join(', ')} e ${xs.at(-1)}` : (xs[0] ?? '');
}

function JanelaAnotar({ aoFechar, aoIr, inicial = '' }: { aoFechar: () => void; aoIr: (d: Destino) => void; inicial?: string }) {
  const { dados, anotar } = useDados();
  const aviso = useAviso();
  const [texto, setTexto] = useState(inicial);
  const [trocas, setTrocas] = useState<Record<number, TipoParte>>({});
  const [erro, setErro] = useState<string | undefined>();
  const ctx = useMemo(() => {
    const c = carroDe(dados.carros), ls = dados.abastecimentos;
    return {
      lista: dados.compras.filter(x => !x.checked).map(x => x.title),
      frequentes: dados.frequentes.map(f => f.title),
      contas: dados.contas.filter(x => x.active).map(x => x.title),
      carro: c ? { combustivel: combustivel(c, ls), preco: (f: string) => preco(c, ls, f) } : null,
    };
  }, [dados]);
  const TIPOS = useMemo(() => tiposDe(ctx), [ctx]);
  const brutos = useMemo(() => separar(texto), [texto]);
  const partes = useMemo(() => brutos.map((b, i) => parte(b, trocas[i] ?? adivinhar(b, ctx), ctx)), [brutos, trocas, ctx]);
  const novas = partes.filter(p => !('ja' in p && p.ja));
  const mostrar = useMostrar();
  const achadas = useMemo(() => buscar(texto, mostrar), [texto, mostrar]);
  const atalhos = ATALHOS.filter(mostrar);

  const trocar = (i: number) => {
    const at = partes[i].tipo, k = TIPOS.findIndex(t => t[0] === at);
    setTrocas(t => ({ ...t, [i]: TIPOS[(k + 1) % TIPOS.length][0] }));
  };
  const gravar = () => {
    if (!partes.length) return setErro('Escreva o que quer anotar, como "leite, luz dia 10, lixo terça".');
    if (!novas.length) return setErro('Tudo isso já estava anotado. Confira na lista ou em Dinheiro.');
    const falta = novas.map(faltaNaParte).find(Boolean);
    if (falta) return setErro(falta);
    const r = anotar(partes);
    aoFechar();
    aviso(`Anotado: ${resumo(novas)}`, { desfazer: r.desfazer });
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
        }}
        multiline
        autoFocus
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
        <Grupo rotulo="O que eu entendi" nota="Toque no tipo para trocar. O que já existe não é anotado de novo.">
          {partes.map((p, i) => (
            <View key={i} className="min-h-toque flex-row items-center gap-3 px-4 py-2">
              <Icone icone={ICONE[p.tipo]} tamanho={20} />
              <View className="flex-1">
                <Texto numberOfLines={1}>{p.titulo}</Texto>
                <Texto estilo="detalhe" tom={'ja' in p && p.ja ? 'atencao' : 'suave'} numberOfLines={1}>
                  {p.detalhe}
                </Texto>
              </View>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={`${p.titulo}: ${NOME[p.tipo][0]}. Tocar para trocar o tipo`}
                onPress={() => trocar(i)}
                className="min-h-toque justify-center">
                <View className="rounded-full border border-input px-3 py-1">
                  <Texto estilo="detalhe" className="font-media">
                    {TIPOS.find(t => t[0] === p.tipo)![1]}
                  </Texto>
                </View>
              </Pressable>
            </View>
          ))}
        </Grupo>
      ) : (
        <>
          <Texto estilo="detalhe" tom="suave" className="mb-6 px-2">
            Separe com vírgula. O Homya entende compra, conta com valor e dia, gasto com valor, compromisso e tarefa com dia e hora.
            Para achar algo, escreva o nome, como “carro” ou “pix”.
          </Texto>
          {atalhos.length ? (
            <View className="mb-6">
              <Texto estilo="rotulo" tom="suave" className="mb-2 px-4" accessibilityRole="header">
                Criar
              </Texto>
              <Fichas rotulo="Criar" opcoes={atalhos.map(a => [a.id, a.titulo] as [string, string])} valor={null} aoTocar={id => aoIr(atalhos.find(a => a.id === id)!.ir)} />
            </View>
          ) : null}
        </>
      )}
      <Botao titulo={new Set(novas.map(p => p.tipo)).size === 1 ? `Anotar ${resumo(novas)}` : novas.length ? `Anotar ${novas.length} coisas` : 'Anotar'} onPress={gravar} />
    </>
  );
}

export function AnotarProvider({ children }: { children: ReactNode }) {
  const [aberta, setAberta] = useState(false);
  const [inicial, setInicial] = useState('');
  /* um botão que passa o próprio aoTocar manda o evento do toque: só um texto vira o começo do campo */
  const abrir = useCallback((t?: string) => {
    setInicial(typeof t === 'string' ? t : '');
    setAberta(true);
  }, []);
  const fechar = useCallback(() => setAberta(false), []);
  const { ir, janela, fechar: fecharJanela } = useIrPara(fechar);
  return (
    <Ctx.Provider value={abrir}>
      {children}
      <Janela aberta={aberta} titulo="Anotar" aoFechar={() => setAberta(false)}>
        {aberta ? <JanelaAnotar aoFechar={fechar} aoIr={ir} inicial={inicial} /> : null}
      </Janela>
      <JanelasDoCriar janela={janela} aoFechar={fecharJanela} />
    </Ctx.Provider>
  );
}
