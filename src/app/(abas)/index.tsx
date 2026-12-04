/* Hoje, na Homya Seda (Gus, 04/12/2026, DEC-M-020; prints v13 aprovados: "perfeito, ficou do jeito que eu queria"). Só o dia:
   - o campo da IA no alto (as sugestões do dia trocam a cada 1,5 s); por enquanto o toque abre o Criar com os blocos do Hoje;
   - o cartão "Hoje na casa": quantas de hoje já foram feitas, a conta de hoje com a pílula e a sua vez;
   - o resumo do dia numa frase (o que venceu, o que vem a seguir, o mercado);
   - a agenda de hoje (a hora à esquerda, a faixa da categoria, o check à direita; o que você fez fica riscado) e a de amanhã.
   O mês e o acerto ficam no Dinheiro, a semana na agenda da Casa (Gus, 04/12: "cada aba mostra o que é dela").
   As regras sem tela moram em src/dados/regras/hojeSeda.ts. O check conclui a tarefa ou paga a conta, sempre com Desfazer no aviso;
   a conta que varia, dividida ou em outra moeda abre a janela de pagar de Dinheiro. Só o que é seu. */
import { useMemo, useRef, useState, type ComponentRef } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';

import { useAbrirCriar } from '@/components/CriarJanela';
import { LinhaPedido } from '@/components/casa/Pedido';
import { JanelaCarroFeito, JanelaPagar } from '@/components/dinheiro/Janelas';
import { ResultadoDaLiga } from '@/components/casa/ResultadoDaLiga';
import { useResultadoDaLiga } from '@/dados/liga';
import { PrimeirosPassos, usePrimeirosPassos } from '@/components/hoje/Blocos';
import { useHojeDoDia } from '@/components/hoje/useHojeDoDia';
import { useAgora } from '@/components/rotina/NoHoje';
import { detalheDoRemedio, ehRemedio } from '@/dados/regras/remedios';
import { useSino } from '@/components/Sino';
import { JanelaCompromisso, type AlvoCompromisso } from '@/components/tarefas/JanelaCompromisso';
import { JanelaTarefa, type AlvoTarefa } from '@/components/tarefas/JanelaTarefa';
import { concluirBloco } from '@/components/tarefas/LinhaBloco';
import { CampoIA, CartaoVidro, LinhaAgenda, Pilula, useAviso, useComemorar } from '@/components/ui';
import { TelaSeda } from '@/components/ui/TelaSeda';
import { AvisoInstalar } from '@/components/hoje/Instalar';
import { pedidosDoHoje } from '@/dados/regras/pedidos';
import { MOEDAS } from '@/dados/regras/dinheiro';
import { secaoDaAba } from '@/dados/regras/busca';
import { useDados } from '@/dados/dados';
import { useHomya2Liberado } from '@/dados/homya2';
import { useHabitos } from '@/dados/habitos';
import { feitas as refeicoesFeitas } from '@/dados/regras/habitos/dieta';
import { type Conta, type ItemHoje } from '@/dados/regras/hoje';
import { linhaDoMercado } from '@/dados/regras/hoje-mais';
import { montarAmanha } from '@/dados/regras/amanha';
import type { ItemCarro } from '@/dados/regras/carro';
import { feitosDoHoje } from '@/dados/regras/linhaDoTempo';
import { cartaoSeuDia, categoriaDoItem, colunaDaHora, donoDoItem, ordemDaAgenda, resumoDaFrase, segmentos, sugestoesDoHoje, valorDaContaSeda } from '@/dados/regras/hojeSeda';
import { useSessao } from '@/dados/sessao';
import { useTela } from '@/dados/telas';
import { sobraDaVerba, totalCarrinho, ultimosPrecos } from '@/dados/regras/compras';
import { brl, diaPorExtenso, hojeStr, hora, saudacao } from '@/lib/datas';
import { useSeda } from '@/tema/TemaProvider';
import { ESPACO_SEDA } from '@/tema/seda';
import { FONTE } from '@/tema/tokens';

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
  const comemorar = useComemorar();
  const abrirCriar = useAbrirCriar();
  const router = useRouter();
  /* a IA em testes: com a flag, o campo abre o pedido por frase; sem ela, o Criar */
  const comIA = useHomya2Liberado();
  const sino = useSino();
  const P = pedidosDoHoje(sino.pedidos);
  const passos = usePrimeirosPassos();
  const [resultado, fecharResultado] = useResultadoDaLiga();
  const rolagem = useRef<ComponentRef<typeof ScrollView>>(null);
  const [pagarConta, setPagarConta] = useState<{ c: Conta; k: string } | null>(null);
  const [alvo, setAlvo] = useState<AlvoTarefa>(null);
  const [comp, setComp] = useState<AlvoCompromisso>(null);
  const [carroItem, setCarroItem] = useState<ItemCarro | null>(null);
  const [verMais, setVerMais] = useState(false);
  const { definirDia, registrar } = useHabitos();
  const { h, R, ctxH, habitosFeitos } = useHojeDoDia();
  const nome = casa?.display_name ?? 'você';
  const eu1 = { iniciais: iniciais(nome), n: 1 as const };
  const comCasa = !dados.casa.sozinho;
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
        return () => router.navigate('/dinheiro');
      case 'feito':
        return i.g ? habito(i.g.id) : undefined;
    }
  };

  /* o mercado da casa (a mesma linha do Resumo de antes): entra na frase do dia */
  const telaCompras = useTela('compras');
  const precos = useMemo(() => ultimosPrecos(dados.itensIdas, dados.idas), [dados.itensIdas, dados.idas]);
  const verba = telaCompras.ligado('verba', true) ? sobraDaVerba(dados.mercado, totalCarrinho(dados.compras), dados.idas, hojeStr()) : null;
  const mercado = linhaDoMercado(dados.mercado, dados.compras, precos, verba?.sobra ?? null, hojeStr());

  const itens = useMemo(() => h?.itens ?? [], [h?.itens]);
  const feitos = useMemo(() => feitosDoHoje(h?.feitas ?? [], dados.tarefas, habitosFeitos), [h?.feitas, dados.tarefas, habitosFeitos]);
  const agenda = ordemDaAgenda([...itens, ...feitos], agora);
  const visiveis = verMais ? agenda : agenda.slice(0, ATE);
  const amanha = useMemo(() => (eu ? montarAmanha(dados, eu, hojeStr()) : null), [dados, eu]);
  const cartao = cartaoSeuDia(itens, R?.feitas ?? 0, R?.total ?? 0, agora);
  /* o mercado já tem a linha dele no cartão: sai da frase */
  const frase = resumoDaFrase({ itens, feitas: cartao.feitas, total: cartao.total, agoraMin: agora, mercado: null, amanha: amanha?.itens.length ?? 0 });
  const sugestoes = useMemo(() => sugestoesDoHoje({ conta: cartao.conta, mercado: !!mercado }), [cartao.conta, mercado]);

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
      ...i.detalhe.filter(d => !i.hora || (d !== i.hora && d !== hora(i.hora.slice(0, 5)))),
    ].filter(Boolean);
    return (
      <LinhaAgenda
        key={i.id}
        semana={col.semana}
        dia={col.dia}
        categoria={categoriaDoItem(i)}
        nome={i.titulo}
        detalhe={partes.slice(0, i.tipo === 'tarefa' && ehRemedio(i.t) ? 3 : 2).join(' · ') || undefined}
        morador={comCasa && (i.tipo === 'feito' || minha) ? eu1 : undefined}
        feito={i.tipo === 'feito'}
        aoMarcar={temCheck(i) ? () => resolver(i) : undefined}
        aoTocar={abrir(i)}
        rotuloTocar={i.tipo === 'conta' ? `Abrir ${i.titulo}` : undefined}
      />
    );
  };

  const dia = diaPorExtenso();
  return (
    <TelaSeda rolagem={rolagem} contexto={dia} titulo={`${saudacao()}, ${nome}.`}>
      <CampoIA sugestoes={sugestoes} aoTocar={() => (comIA ? router.push('/pedir') : abrirCriar(secaoDaAba('index')))} />

      {/* na web do celular: instalar na tela inicial (some no X, por um tempo) */}
      <AvisoInstalar />
      {passos ? <PrimeirosPassos p={passos} /> : null}

      {/* Seu dia (Gus 04/12, opção A): o progresso, o resumo numa frase e até 3 coisas para fazer primeiro, cada uma dizendo se é
          da casa ou pessoal; o mercado entra no fim. Linha vazia não aparece */}
      <CartaoVidro>
        <View style={s.linhaTopo}>
          <Text style={[s.rotulo, { color: cores['texto-suave'] }]}>SEU DIA</Text>
          <Text style={[s.contagem, { color: cores['texto-suave'] }]}>{carregando && !cartao.total ? 'Abrindo…' : cartao.rotulo}</Text>
        </View>
        {cartao.total ? (
          <View style={s.barra} accessibilityRole="progressbar" accessibilityValue={{ min: 0, max: cartao.total, now: cartao.feitas }}>
            {segmentos(cartao.feitas, cartao.total).map((cheio, k) => (
              <View key={k} style={[s.segmento, { backgroundColor: cheio ? cores.ok : cores.barra }]} />
            ))}
          </View>
        ) : null}
        <Text style={[s.fraseTexto, { color: cores.texto }]}>{frase}</Text>
        {cartao.linhas.map(i => {
          const minha = (i.tipo === 'tarefa' || i.tipo === 'bloco') && i.t.assigned_to === eu;
          const conta = i.tipo === 'conta' ? valorDaContaSeda(i) : null;
          const detalhe = [
            donoDoItem(i, comCasa),
            i.estado === 'atrasado' ? i.detalhe.find(d => d.startsWith('venceu')) : null,
            minha && comCasa ? 'sua vez' : null,
            i.hora ? hora(i.hora.slice(0, 5)) : null,
          ]
            .filter(Boolean)
            .join(' · ');
          return (
            <View key={i.id} style={[s.linhaCartao, { borderTopColor: cores.linha }]}>
              <LinhaAgenda
                semana=""
                dia=""
                categoria={categoriaDoItem(i)}
                nome={i.titulo}
                detalhe={detalhe || undefined}
                feito={false}
                aoMarcar={!conta && temCheck(i) ? () => resolver(i) : undefined}
                aoTocar={abrir(i)}
                rotuloTocar={conta ? [`Abrir ${i.titulo}`, conta.valor, conta.pilula].filter(Boolean).join(', ') : undefined}
                fim={
                  conta ? (
                    <>
                      {conta.valor ? <Text style={[s.valorConta, { color: cores.texto }]}>{conta.valor}</Text> : null}
                      <Pilula tom={conta.tom}>{conta.pilula}</Pilula>
                    </>
                  ) : undefined
                }
              />
            </View>
          );
        })}
        {mercado ? (
          <View style={[s.linhaCartao, { borderTopColor: cores.linha }]}>
            <LinhaAgenda
              semana=""
              dia=""
              categoria="cat-compras"
              nome="Mercado"
              detalhe={mercado.detalhe.join(' · ') || undefined}
              feito={false}
              aoTocar={() => router.navigate('/compras')}
              rotuloTocar="Abrir a lista do mercado"
            />
          </View>
        ) : null}
      </CartaoVidro>

      {/* o pedido que vence hoje (votação que fecha, surpresa), com a resposta na linha */}
      {P.alto ? (
        <CartaoVidro solido>
          <LinhaPedido p={P.alto} />
        </CartaoVidro>
      ) : null}

      {/* a agenda de hoje */}
      <View>
        <View style={s.cabecalho}>
          <Text style={[s.secao, { color: cores.texto }]} accessibilityRole="header">
            Hoje
          </Text>
          <Pressable
            accessibilityRole="button"
            onPress={() => router.navigate({ pathname: '/tarefas', params: { como: 'mes', t: String(Date.now()) } })}
            style={s.link}>
            <Text style={[s.linkTexto, { color: cores['texto-suave'] }]}>Ver agenda</Text>
          </Pressable>
        </View>
        {agenda.length ? (
          visiveis.map(linha)
        ) : (
          <Text style={[s.vazio, { color: cores['texto-suave'] }]}>{carregando ? 'Abrindo o seu dia…' : 'Nada marcado para hoje.'}</Text>
        )}
        {agenda.length > ATE ? (
          <Pressable accessibilityRole="button" accessibilityState={{ expanded: verMais }} onPress={() => setVerMais(v => !v)} style={s.link}>
            <Text style={[s.linkTexto, { color: cores['texto-suave'] }]}>{verMais ? 'Ver menos' : `Ver mais ${agenda.length - ATE}`}</Text>
          </Pressable>
        ) : null}
      </View>

      {/* amanhã */}
      {amanha?.itens.length ? (
        <View>
          <View style={s.cabecalho}>
            <Text style={[s.secao, { color: cores.texto }]} accessibilityRole="header">
              Amanhã
            </Text>
          </View>
          {amanha.itens.map(a => {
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
                categoria={a.tipo === 'conta' ? 'cat-casa' : a.tipo === 'tarefa' ? 'cat-limpeza' : 'cat-servicos'}
                nome={a.titulo}
                detalhe={[minha && comCasa ? 'sua vez' : null, a.tipo === 'conta' ? a.detalhe : a.repete ? 'repete' : null].filter(Boolean).join(' · ') || undefined}
                morador={minha && comCasa ? eu1 : undefined}
                feito={false}
                aoMarcar={t ? () => aviso(feita(t), { desfazer: concluir(t) }) : undefined}
                aoTocar={t ? () => setAlvo({ t }) : c ? () => abrirConta(c) : e ? () => setComp({ e }) : () => router.navigate('/tarefas')}
              />
            );
          })}
        </View>
      ) : null}

      <JanelaPagar alvo={pagarConta} aoFechar={() => setPagarConta(null)} aoAbrirConta={c => (setPagarConta(null), abrirConta(c, pagarConta?.k))} />
      <JanelaCarroFeito item={carroItem} aoFechar={() => setCarroItem(null)} />
      <JanelaTarefa alvo={alvo} aoFechar={() => setAlvo(null)} />
      <JanelaCompromisso alvo={comp} aoFechar={() => setComp(null)} />
      <ResultadoDaLiga r={resultado} aoFechar={fecharResultado} />
    </TelaSeda>
  );
}

const s = StyleSheet.create({
  linhaTopo: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  rotulo: { fontSize: 12, letterSpacing: 1.8, fontFamily: FONTE.regular },
  contagem: { fontSize: 14, fontFamily: FONTE.regular, fontVariant: ['tabular-nums'] },
  barra: { flexDirection: 'row', gap: 3, marginTop: ESPACO_SEDA[4] },
  segmento: { flex: 1, height: 6, borderRadius: 3 },
  fraseTexto: { fontSize: 17, lineHeight: 24, fontFamily: FONTE.regular, marginTop: ESPACO_SEDA[4] },
  linhaCartao: { borderTopWidth: StyleSheet.hairlineWidth, marginTop: ESPACO_SEDA[3] },
  valorConta: { fontSize: 16, fontFamily: FONTE.media, fontVariant: ['tabular-nums'] },
  cabecalho: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', minHeight: ESPACO_SEDA.toque },
  secao: { fontSize: 18, fontFamily: FONTE.media },
  link: { minHeight: ESPACO_SEDA.toque, justifyContent: 'center' },
  linkTexto: { fontSize: 14, fontFamily: FONTE.regular },
  vazio: { fontSize: 15, fontFamily: FONTE.regular, paddingVertical: ESPACO_SEDA[3] },
});
