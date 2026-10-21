/* Dinheiro: posso gastar? No alto, o mês (‹ outubro ›). A capa com o número que decide: o livre para gastar hoje (a sobra do mês
   dividida pelos dias que faltam); sem renda informada, quanto falta pagar. Logo abaixo, dois blocos: falta pagar e o que saiu.
   Depois, o que precisa de ação: A pagar (o círculo paga, com Desfazer; o nome abre a conta), o Dia a dia (mercado e gastos),
   as Pagas recolhidas no fim e, por último, o que entrou (a renda). As contas são as mesmas do homya.app (js/bills.js). */
import { useMemo, useState } from 'react';
import { Pressable, View } from 'react-native';
import { useRouter } from 'expo-router';
import { ChevronDown, ChevronLeft, ChevronRight, ChevronUp, Plus, Receipt, ShoppingCart, Wallet } from 'lucide-react-native';

import { JanelaConta, JanelaGastos, JanelaPagar, JanelaRenda } from '@/components/dinheiro/Janelas';
import { Bloco, Blocos, Capa, Grupo, Icone, Linha, LinhaItem, Tela, Texto, Vazio, useAviso } from '@/components/ui';
import { useDinheiro } from '@/dados/dinheiro';
import { useDados } from '@/dados/dados';
import { atrasadas, faltaPagar, linhaDaConta, livreHoje, paga, pagaNumToque, totalDoMes, type Valor } from '@/dados/regras/dinheiro';
import type { Conta, Pagamento } from '@/dados/regras/hoje';
import { brl, hojeStr, mesChave, nomeMes, somarMeses } from '@/lib/datas';

const n = (q: number, um: string, varios: string) => `${q} ${q === 1 ? um : varios}`;
const Maiuscula = (s: string) => s[0].toUpperCase() + s.slice(1);
type Linha = { c: Conta; k: string; a: Valor; p?: Pagamento };

export default function Dinheiro() {
  const { dados, eu, carregando } = useDados();
  const { pagarMes, despagar } = useDinheiro();
  const aviso = useAviso();
  const router = useRouter();
  const hoje = hojeStr(), agora = mesChave();
  const [k, setK] = useState(agora);
  const [conta, setConta] = useState<{ c: Conta | null } | null>(null);
  const [pagar, setPagar] = useState<{ c: Conta; k: string } | null>(null);
  const [gastos, setGastos] = useState<'lista' | 'novo' | null>(null);
  const [renda, setRenda] = useState(false);
  const [verPagas, setVerPagas] = useState(false);

  const T = useMemo(() => totalDoMes(dados, k, eu ?? '', hoje), [dados, k, eu, hoje]);
  const M = T.M;
  const velhas = useMemo(() => (k === agora ? atrasadas(dados, hoje) : []), [dados, k, agora, hoje]);
  const falta = faltaPagar(M, velhas);
  const livre = M.renda > 0 ? livreHoje(T.sobra, k, hoje) : null;
  const passou = k < agora, mes = nomeMes(k);

  const linhas: Linha[] = M.lista.map((c, i) => ({ c, k, a: M.vals[i], p: M.pgs[i] }));
  const aPagar = [...velhas.map(x => ({ c: x.c, k: x.k, a: x.a })), ...linhas.filter(x => !paga(x.p))];
  const pagas = linhas.filter(x => paga(x.p));
  const minhaRenda = dados.rendas.find(r => r.user_id === eu);

  /* o círculo: paga num toque quando o valor é certo; senão abre a janela de pagar */
  const tocarCirculo = (x: Linha) => {
    if (paga(x.p)) return aviso(`${x.c.title}: pagamento desfeito`, { desfazer: despagar(x.p!) });
    if (!pagaNumToque(x.c, x.a) || x.p) return setPagar({ c: x.c, k: x.k });
    aviso(`${x.c.title}: paga`, { desfazer: pagarMes(x.c, x.k, x.a.v) });
  };
  const linha = (x: Linha) => {
    const l = linhaDaConta(x.c, x.k, x.a, x.p, hoje, eu ?? '', dados.membros);
    const valor = x.p ? brl(Number(x.p.amount)) : x.a.nada ? '—' : `${x.a.est ? '~' : ''}${brl(x.a.v)}`;
    return (
      <LinhaItem
        key={`${x.c.id}${x.k}`}
        titulo={x.c.title}
        detalhe={l.detalhe}
        estado={l.estado}
        direita={valor}
        feito={paga(x.p)}
        abreAntes={!pagaNumToque(x.c, x.a) || !!x.p}
        rotuloConcluir={paga(x.p) ? `Desfazer o pagamento de ${x.c.title}` : `Pagar ${x.c.title}`}
        aoConcluir={() => tocarCirculo(x)}
        aoDesmarcar={() => tocarCirculo(x)}
        aoTocar={() => setConta({ c: x.c })}
        rotuloTocar={`Abrir ${x.c.title}`}
      />
    );
  };

  /* a capa: o número que decide */
  const capa = (() => {
    if (carregando && !dados.contas.length) return { rotulo: 'Dinheiro', numero: '', frase: 'Abrindo as contas…' };
    if (livre && T.sobra > 0)
      return {
        rotulo: 'Livre para gastar hoje',
        numero: brl(livre.hoje),
        frase: `${brl(T.sobra)} até o dia ${livre.ate}, já sem as contas${T.mercadoPrevisto ? ' e o mercado previsto' : ''}`,
      };
    if (M.renda > 0)
      return passou
        ? { rotulo: T.sobra >= 0 ? `Sobrou em ${mes}` : `Faltou em ${mes}`, numero: brl(Math.abs(T.sobra)), frase: `Entrou ${brl(M.renda)}, saiu ${brl(T.saiu)}` }
        : { rotulo: T.sobra >= 0 ? `Sobra em ${mes}` : `Falta em ${mes}`, numero: brl(Math.abs(T.sobra)), frase: T.sobra >= 0 ? 'Já sem as contas e o mercado previsto' : `As contas e os gastos passam da renda de ${mes}` };
    return {
      rotulo: passou ? `Ficou sem pagar em ${mes}` : `Falta pagar em ${mes}`,
      numero: brl(falta.v),
      frase: falta.n ? `${n(falta.n, 'conta', 'contas')}${falta.semValor ? `, ${falta.semValor} sem valor` : ''}` : M.lista.length ? 'Tudo pago' : 'Nenhuma conta no mês',
    };
  })();

  return (
    <Tela titulo="Dinheiro" contexto="Da casa e seu">
      {/* o mês: anterior e próximo */}
      <View className="mb-3 flex-row items-center justify-between">
        <Pressable accessibilityRole="button" accessibilityLabel="Mês anterior" onPress={() => setK(somarMeses(k, -1))} className="min-h-toque min-w-toque items-center justify-center">
          <Icone icone={ChevronLeft} tamanho={22} />
        </Pressable>
        <Pressable accessibilityRole="button" accessibilityLabel="Voltar ao mês de hoje" disabled={k === agora} onPress={() => setK(agora)} className="min-h-toque justify-center px-3">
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

      {/* 1. O número que decide */}
      <Capa className="mb-2.5">
        <Texto estilo="rotulo" className="text-capa-texto opacity-75">
          {capa.rotulo}
        </Texto>
        {capa.numero ? (
          <Texto estilo="tituloGrande" className="mt-2 text-capa-texto" accessibilityLiveRegion="polite">
            {capa.numero}
          </Texto>
        ) : null}
        <Texto estilo="detalhe" className="mt-1 text-capa-texto opacity-80" numberOfLines={2}>
          {capa.frase}
        </Texto>
        {!M.renda && !passou ? (
          <View className="mt-4 flex-row">
            <Pressable accessibilityRole="button" onPress={() => setRenda(true)} className="min-h-toque flex-row items-center gap-2 rounded-full bg-capa-texto px-5 active:opacity-80">
              <Icone icone={Wallet} tamanho={18} cor="capa" />
              <Texto estilo="botao" className="text-capa">
                Informar a renda
              </Texto>
            </Pressable>
          </View>
        ) : null}
      </Capa>
      {!M.renda && !passou ? (
        <Texto estilo="detalhe" tom="suave" className="mb-4 px-4">
          Com a renda, o Homya mostra quanto você pode gastar por dia até o fim do mês.
        </Texto>
      ) : (
        <View className="h-2.5" />
      )}

      {/* 2. Falta pagar e o que saiu (com a renda: a capa já é o livre; sem ela, o bloco da esquerda vira a renda) */}
      <Blocos>
        {M.renda ? (
          <Bloco className="w-[48.5%]" quente={velhas.length > 0 || aPagar.some(x => linhaDaConta(x.c, x.k, x.a, undefined, hoje, eu ?? '', dados.membros).estado === 'atrasado')} rotulo={passou ? 'Ficou sem pagar' : 'Falta pagar'} valor={brl(falta.v)} detalhe={falta.n ? n(falta.n, 'conta', 'contas') : 'Tudo pago'} />
        ) : (
          <Bloco className="w-[48.5%]" rotulo="Contas do mês" valor={brl(M.contas)} detalhe={`${brl(M.pago)} pago`} />
        )}
        <Bloco className="w-[48.5%]" rotulo={passou ? `Saiu em ${mes}` : 'Saiu no mês'} valor={brl(T.saiu)} detalhe={M.gastos ? 'contas, gastos e mercado' : 'contas e mercado'} />
      </Blocos>

      {/* 3. A pagar: o que venceu primeiro, depois pelo vencimento */}
      {aPagar.length ? (
        <Grupo rotulo={`A pagar · ${aPagar.length}`} nota={velhas.length ? `Inclui ${n(velhas.length, 'conta', 'contas')} de meses anteriores.` : undefined}>
          {aPagar.map(linha)}
          <Linha titulo="Nova conta" icone={Plus} aoTocar={() => setConta({ c: null })} />
        </Grupo>
      ) : !carregando ? (
        <Grupo rotulo="A pagar">
          {M.lista.length ? (
            <Vazio icone={Wallet} titulo={`Tudo pago em ${mes}`} texto="As contas pagas estão no fim da tela." />
          ) : (
            <Vazio icone={Wallet} titulo="Nenhuma conta no mês" texto="Cadastre aluguel, luz, internet: o Homya avisa antes de vencer e conta quanto falta pagar." />
          )}
          <Linha titulo="Nova conta" icone={Plus} aoTocar={() => setConta({ c: null })} />
        </Grupo>
      ) : null}

      {/* 4. Dia a dia: o mercado (do Histórico de Compras) e os gastos */}
      <Grupo rotulo="Dia a dia">
        <Linha
          titulo="Mercado"
          icone={ShoppingCart}
          detalhe={M.idas.length ? n(M.idas.length, 'compra', 'compras') : T.mercadoPrevisto ? `previsto ${brl(T.mercado)}` : 'nenhuma compra no mês'}
          valor={brl(M.mercado)}
          aoTocar={() => router.navigate('/historico')}
        />
        {M.gs.length ? (
          <Linha titulo="Gastos" icone={Receipt} detalhe={n(M.gs.length, 'gasto', 'gastos')} valor={brl(M.gastos)} aoTocar={() => setGastos('lista')} />
        ) : null}
        <Linha titulo="Novo gasto" icone={Plus} detalhe={M.gs.length ? undefined : 'padaria, Uber, farmácia…'} aoTocar={() => setGastos('novo')} />
      </Grupo>

      {/* 5. As pagas, recolhidas no fim */}
      {pagas.length ? (
        <View className="mb-6">
          <Pressable
            accessibilityRole="button"
            accessibilityState={{ expanded: verPagas || !aPagar.length }}
            onPress={() => setVerPagas(!verPagas)}
            className="mb-2 min-h-toque flex-row items-center justify-between px-4">
            <Texto estilo="rotulo" tom="suave">
              {`${aPagar.length ? 'Pagas' : 'Todas pagas'} · ${pagas.length}`}
            </Texto>
            <Icone icone={verPagas || !aPagar.length ? ChevronUp : ChevronDown} tamanho={18} cor="muted-foreground" />
          </Pressable>
          {verPagas || !aPagar.length ? <Grupo className="mb-0">{pagas.map(linha)}</Grupo> : null}
        </View>
      ) : null}

      {/* 6. O que entrou */}
      <Grupo rotulo="Entrou" nota={M.extra ? `Inclui ${brl(M.extra)} de entradas extras.` : undefined}>
        <Linha
          titulo={dados.membros.length > 1 ? 'Renda da casa' : 'Sua renda'}
          icone={Wallet}
          detalhe={minhaRenda ? `a sua: ${brl(Number(minhaRenda.amount))}${minhaRenda.shared ? '' : ' · só você vê'}` : 'toque para informar'}
          valor={M.renda ? brl(M.renda) : undefined}
          aoTocar={() => setRenda(true)}
        />
      </Grupo>

      <JanelaConta aberta={!!conta} conta={conta?.c ?? null} mes={k} aoFechar={() => setConta(null)} />
      <JanelaPagar alvo={pagar} aoFechar={() => setPagar(null)} aoAbrirConta={c => setConta({ c })} />
      <JanelaGastos aberta={!!gastos} mes={k} novo={gastos === 'novo'} aoFechar={() => setGastos(null)} />
      <JanelaRenda aberta={renda} aoFechar={() => setRenda(false)} />
    </Tela>
  );
}
