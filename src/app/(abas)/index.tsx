/* Hoje: o que eu faço hoje? O bom-dia grande e fino, com o nome em negrito; logo abaixo, a capa Agora (o cartão preto
   com o sol) com a próxima coisa e o botão que resolve; depois, o resto do dia numa lista só (o que venceu, o que tem hora,
   o resto), até 8 linhas e "Ver mais", com o gasto do carro que venceu e os hábitos de hoje (o toque do dia na linha, como
   "+ copo"); o pedido que vence hoje, inteiro, acima da lista; a linha do mercado e a "Para você responder (N)",
   que abre o sino; o que você já fez hoje, recolhido; depois das 20h, o Amanhã; o Próximo passo; e, no fim, a linha da casa
   e o Editar (os blocos que a pessoa liga). Só o que é seu. */
import { useMemo, useRef, useState, type ComponentRef } from 'react';
import { Pressable, ScrollView, View } from 'react-native';
import { useRouter } from 'expo-router';
import { Bell, CalendarDays, Check, Film, ListChecks, ShoppingCart, Wallet } from 'lucide-react-native';

import { useAbrirAnotar } from '@/components/Anotar';
import { JanelaFilmes } from '@/components/casa/Filmes';
import { LinhaPedido } from '@/components/casa/Pedido';
import { JanelaCarroFeito, JanelaConta, JanelaPagar } from '@/components/dinheiro/Janelas';
import { BlocoAmanha, EditarHoje, LinhaDaCasa, ProximoPasso, useBlocosDoHoje } from '@/components/hoje/Blocos';
import { IconeHomya } from '@/components/IconesHomya';
import { JanelaHabito, type AlvoHabito } from '@/components/eu/JanelaHabito';
import { LinhaHabito } from '@/components/eu/LinhaHabito';
import { useSino } from '@/components/Sino';
import { JanelaCompromisso, type AlvoCompromisso } from '@/components/tarefas/JanelaCompromisso';
import { JanelaTarefa, type AlvoTarefa } from '@/components/tarefas/JanelaTarefa';
import { useAcoesDaTarefa } from '@/components/tarefas/acoes';
import { LinhaBloco, concluirBloco } from '@/components/tarefas/LinhaBloco';
import { Abre, Capa, Grupo, Icone, Linha, LinhaItem, SetaQueGira, Texto, Vazio, useAviso } from '@/components/ui';
import { Tela } from '@/components/ui/Tela';
import { pedidosDoHoje } from '@/dados/regras/pedidos';
import { MOEDAS } from '@/dados/regras/dinheiro';
import { useDados } from '@/dados/dados';
import { useCtxHabitos, useHabitos } from '@/dados/habitos';
import { feitas } from '@/dados/regras/habitos/dieta';
import { cortar, ehMinha, montarHoje, type Conta, type ItemHoje } from '@/dados/regras/hoje';
import { filtrar } from '@/dados/regras/tarefas';
import { carroNoHoje, filmesNoHoje, habitosNoHoje, refeicoesNoHoje } from '@/dados/regras/hoje-mais';
import type { ItemCarro } from '@/dados/regras/carro';
import { useSessao } from '@/dados/sessao';
import { brl, diaPorExtenso, hojeStr, saudacao } from '@/lib/datas';
import { useTema } from '@/tema/TemaProvider';

const minAgora = () => new Date().getHours() * 60 + new Date().getMinutes();
/* o valor da conta na linha e no Agora: em real, ou em dólar e euro quando a conta é nessa moeda */
const valorDaConta = (i: Extract<ItemHoje, { tipo: 'conta' }>) => (i.est ? '~' : '') + (i.moeda && MOEDAS[i.moeda] ? brl(i.valor!).replace('R$', MOEDAS[i.moeda]) : brl(i.valor!));

export default function Hoje() {
  const { casa } = useSessao();
  const { cores } = useTema();
  const { dados, eu, carregando, concluir, desconcluir, pagar } = useDados();
  const aviso = useAviso();
  const acoes = useAcoesDaTarefa();
  const anotar = useAbrirAnotar();
  const router = useRouter();
  const sino = useSino();
  /* o pedido que vence hoje vai inteiro no alto; os outros viram a linha "Para você responder", que abre o sino */
  const P = pedidosDoHoje(sino.pedidos);
  const [verMais, setVerMais] = useState(false);
  const rolagem = useRef<ComponentRef<typeof ScrollView>>(null);
  const [verFeitas, setVerFeitas] = useState(false);
  /* a conta que varia, dividida ou em outra moeda abre a mesma janela de pagar de Dinheiro */
  const [pagarConta, setPagarConta] = useState<{ c: Conta; k: string } | null>(null);
  const [abrirConta, setAbrirConta] = useState<Conta | null>(null);
  const bloco = useBlocosDoHoje();
  const [alvo, setAlvo] = useState<AlvoTarefa>(null);
  const [comp, setComp] = useState<AlvoCompromisso>(null);
  const [filme, setFilme] = useState<string | null>(null);
  const nome = casa?.display_name ?? 'você';
  const dia = diaPorExtenso();
  const ctxH = useCtxHabitos();
  const { definirDia } = useHabitos();
  const [habito, setHabito] = useState<AlvoHabito>(null);
  const [carroItem, setCarroItem] = useState<ItemCarro | null>(null);
  const h = useMemo(() => {
    if (!eu) return null;
    const hoje = hojeStr();
    const tarefas = dados.tarefas.filter(t => t.status === 'open' && t.due_date <= hoje && ehMinha(t, eu, dados.membros));
    return montarHoje(dados, eu, hoje, minAgora(), {
      carro: carroNoHoje(dados.carros, dados.abastecimentos, dados.itensCarro, dados.membros, eu, hoje),
      habitos: ctxH ? habitosNoHoje(ctxH, tarefas) : [],
      filmes: filmesNoHoje(dados.filmes, dados.pessoasFilmes, eu, hoje),
      refeicoes: ctxH ? refeicoesNoHoje(ctxH) : [],
    });
  }, [dados, eu, ctxH]);

  /* o círculo (e o botão da capa): conclui a tarefa ou paga a conta, com Desfazer no aviso */
  const resolver = (i: ItemHoje) => {
    if (i.tipo === 'tarefa') {
      const desfazer = concluir(i.t);
      const faltam = (h?.itens.filter(x => x.tipo !== 'compromisso' && x.tipo !== 'filme' && !(x.tipo === 'bloco' && !x.dentro.length)).length ?? 1) - 1;
      aviso(faltam ? `Feita: ${i.titulo}` : 'Dia fechado! Tudo feito por hoje', { desfazer });
    } else if (i.tipo === 'bloco' && i.dentro.length) {
      concluirBloco(i, concluir, aviso);
    } else if (i.tipo === 'conta') {
      if (!i.simples || i.valor == null) return setPagarConta({ c: i.c, k: i.mes });
      aviso(`${i.titulo}: paga, ${brl(i.valor)}`, { desfazer: pagar(i) });
    } else if (i.tipo === 'refeicao' && ctxH) {
      const L = [...feitas(i.g, ctxH), i.m];
      aviso(`Refeição marcada: ${i.titulo}`, { desfazer: definirDia(i.g, L.length, ctxH.hoje, null, { m: L }) });
    }
  };
  const linha = (i: ItemHoje) =>
    i.tipo === 'bloco' ? (
      <LinhaBloco key={i.id} i={i} aoAbrir={t => setAlvo({ t })} />
    ) : i.tipo === 'habito' && ctxH ? (
      <LinhaHabito key={i.id} g={i.g} c={ctxH} rapido aoAbrir={() => router.navigate({ pathname: '/habito/[id]', params: { id: i.g.id, de: 'hoje' } })} />
    ) : i.tipo === 'carro' ? (
      <LinhaItem
        key={i.id}
        titulo={i.titulo}
        detalhe={i.detalhe}
        estado={i.estado}
        direita={i.valor != null ? brl(i.valor) : undefined}
        rotuloConcluir={`Marcar ${i.titulo} como feita`}
        abreAntes
        aoConcluir={() => setCarroItem(i.it)}
        aoTocar={() => router.navigate('/carro')}
        rotuloTocar={`Abrir o carro: ${i.titulo}`}
      />
    ) : i.tipo === 'refeicao' && ctxH ? (
      <LinhaItem
        key={i.id}
        titulo={i.titulo}
        detalhe={i.detalhe}
        rotuloConcluir={`Marcar ${i.titulo}`}
        aoConcluir={() => resolver(i)}
        aoTocar={() => router.navigate({ pathname: '/habito/[id]', params: { id: i.g.id, de: 'hoje' } })}
        rotuloTocar={`Abrir a dieta: ${i.titulo}`}
      />
    ) : i.tipo === 'filme' ? (
      <LinhaItem key={i.id} titulo={i.titulo} detalhe={i.detalhe} estado={i.estado} icone={Film} aoTocar={() => setFilme(i.ref)} rotuloTocar={`Filme ${i.titulo}`} />
    ) : i.tipo === 'atrasadas' ? (
      /* a carteira e o › no lugar do círculo: a linha abre Dinheiro, não paga as contas de uma vez */
      <LinhaItem
        key={i.id}
        titulo={i.titulo}
        icone={Wallet}
        seta
        detalhe={i.detalhe}
        estado={i.estado}
        direita={(i.est ? '~' : '') + brl(i.valor)}
        aoTocar={() => router.navigate('/dinheiro')}
        rotuloTocar={`${i.titulo}, ${brl(i.valor)}: abrir em Dinheiro`}
      />
    ) : i.tipo === 'compromisso' ? (
      <LinhaItem key={i.id} titulo={i.titulo} detalhe={i.detalhe} icone={CalendarDays} aoTocar={() => setComp({ e: i.e })} />
    ) : (
      <LinhaItem
        key={i.id}
        titulo={i.titulo}
        detalhe={i.detalhe}
        estado={i.estado}
        direita={i.tipo === 'conta' && i.valor != null ? valorDaConta(i) : undefined}
        rotuloConcluir={i.tipo === 'conta' ? `Pagar ${i.titulo}` : `Concluir ${i.titulo}`}
        aoConcluir={() => resolver(i)}
        abreAntes={i.tipo === 'conta' && (!i.simples || i.valor == null)}
        aoTocar={i.tipo === 'tarefa' ? () => setAlvo({ t: i.t }) : i.tipo === 'conta' ? () => setPagarConta({ c: i.c, k: i.mes }) : undefined}
        rotuloTocar={i.tipo === 'conta' ? `Abrir ${i.titulo}` : undefined}
        acoes={i.tipo === 'tarefa' ? acoes(i.t) : undefined}
      />
    );

  const ag = h?.agora ?? null;
  const resto = h ? h.itens.filter(i => i !== ag) : [];
  const { vis, resto: nMais } = cortar(resto);
  const nCompras = dados.compras.filter(c => !c.checked).length;

  return (
    <Tela
      rolagem={rolagem}
      titulo="Hoje"
      contexto={dia[0].toUpperCase() + dia.slice(1)}
      cabecalho={
        <Texto estilo="chamada" accessibilityRole="header">
          {saudacao()},{'\n'}
          <Texto estilo="chamada" className="font-semi">
            {nome}.
          </Texto>
        </Texto>
      }>
      {/* 1. Agora: uma coisa só, com o toque que resolve */}
      <Capa className="mb-6">
        {/* só a mais urgente, sem o número de atrasadas: o número já está no título "Para hoje" logo abaixo */}
        <Texto estilo="rotulo" className="text-capa-texto opacity-75">
          {ag?.estado === 'atrasado' ? 'Venceu' : 'Agora'}
        </Texto>
        {ag ? (
          <>
            <Texto estilo="titulo" className="mt-2 font-regular text-capa-texto" numberOfLines={2}>
              {ag.titulo}
            </Texto>
            <Texto estilo="detalhe" className="mt-1 text-capa-texto opacity-80" numberOfLines={1}>
              {[...ag.detalhe, ag.tipo === 'conta' && ag.valor != null ? valorDaConta(ag) : ''].filter(Boolean).join(' · ')}
            </Texto>
            {ag.tipo === 'tarefa' || ag.tipo === 'conta' || ag.tipo === 'refeicao' || ag.tipo === 'bloco' ? (
              <View className="mt-4 flex-row">
                <Pressable
                  accessibilityRole="button"
                  onPress={() => resolver(ag)}
                  className="min-h-toque flex-row items-center gap-2 rounded-full bg-capa-texto px-5 active:opacity-80">
                  <Icone icone={Check} tamanho={18} cor="capa" />
                  <Texto estilo="botao" className="text-capa">
                    {ag.tipo === 'conta' ? 'Pagar' : 'Feito'}
                  </Texto>
                </Pressable>
              </View>
            ) : null}
          </>
        ) : (
          <>
            <Texto estilo="titulo" className="mt-2 font-regular text-capa-texto">
              {carregando ? 'Abrindo o seu dia…' : h?.feitas.length ? 'Tudo feito por hoje' : 'Nada vence agora'}
            </Texto>
            <Texto estilo="detalhe" className="mt-1 text-capa-texto opacity-80">
              {h?.feitas.length ? `Você fez ${h.feitas.length} hoje. Bom trabalho.` : 'Nada pendente por enquanto.'}
            </Texto>
          </>
        )}
      </Capa>

      {/* 2. O pedido que vence hoje (votação que fecha, surpresa, sequência), com a resposta na linha */}
      {P.alto ? (
        <Grupo rotulo={P.alto.k === 'parado' ? 'Para você' : 'Vence hoje'}>
          <LinhaPedido p={P.alto} />
        </Grupo>
      ) : null}

      {/* 3. O resto do dia */}
      {resto.length ? (
        <View>
          <Grupo rotulo={`Para hoje · ${resto.length}`}>
            {(verMais ? resto : vis).map(i => (vis.includes(i) ? linha(i) : <Abre key={i.id}>{linha(i)}</Abre>))}
            {nMais ? (
              <Pressable
                accessibilityRole="button"
                accessibilityState={{ expanded: verMais }}
                onPress={() => setVerMais(v => !v)}
                className="min-h-toque flex-row items-center px-4 py-3">
                <Texto className="flex-1 font-media">{verMais ? 'Ver menos' : `Ver mais ${nMais}`}</Texto>
                <SetaQueGira aberta={verMais} />
              </Pressable>
            ) : null}
          </Grupo>
        </View>
      ) : !ag && !carregando ? (
        <Grupo rotulo="Para hoje">
          <Vazio
            desenho={<IconeHomya nome="hoje" tamanho={26} cor={cores.foreground} />}
            titulo="Seu dia está livre"
            texto="Anote o que precisa fazer, comprar ou pagar, tudo de uma vez."
            botao={{ titulo: 'Anotar', aoTocar: anotar }}
          />
        </Grupo>
      ) : null}

      {/* 4. O mercado, todas as tarefas e o que espera a sua resposta, a um toque */}
      <Grupo>
        {nCompras && bloco('mercado') ? (
          <Linha icone={ShoppingCart} titulo="Mercado" valor={`${nCompras} ${nCompras === 1 ? 'item' : 'itens'}`} aoTocar={() => router.navigate('/compras')} />
        ) : null}
        <Linha icone={ListChecks} titulo="Suas tarefas" valor={String(filtrar(dados.tarefas, 'seu', eu ?? '', dados.membros).length)} aoTocar={() => router.navigate('/tarefas')} />
        {P.resto.length ? <Linha icone={Bell} titulo="Para você responder" valor={String(P.n)} aoTocar={sino.abrir} /> : null}
        {/* o que já foi feito, recolhido na última linha dos atalhos */}
        {h?.feitas.length ? (
          <Pressable
            accessibilityRole="button"
            accessibilityState={{ expanded: verFeitas }}
            onPress={() => setVerFeitas(v => !v)}
            className="min-h-toque flex-row items-center gap-3 px-4 py-3">
            <View className="w-6 items-center">
              <Icone icone={Check} tamanho={20} cor="success" />
            </View>
            <Texto className="flex-1">
              {h.feitas.length} {h.feitas.length === 1 ? 'feita' : 'feitas'} hoje
            </Texto>
            <SetaQueGira aberta={verFeitas} />
          </Pressable>
        ) : null}
        {verFeitas && h
          ? h.feitas.map(c => (
              <Abre key={c.id}>
                <LinhaItem titulo={c.title} feito rotuloConcluir={`Desmarcar ${c.title}`} aoDesmarcar={() => (desconcluir(c), aviso(`${c.title}: volta para a lista`))} />
              </Abre>
            ))
          : null}
      </Grupo>

      {/* 6. Planejar amanhã à noite, o Próximo passo e, no fim, a porta da Casa */}
      {bloco('amanha') ? <BlocoAmanha /> : null}
      {bloco('passo') ? <ProximoPasso /> : null}
      {bloco('casa') ? <LinhaDaCasa /> : null}
      <EditarHoje />

      <JanelaPagar alvo={pagarConta} aoFechar={() => setPagarConta(null)} aoAbrirConta={c => (setPagarConta(null), setAbrirConta(c))} />
      <JanelaConta aberta={!!abrirConta} conta={abrirConta} mes={pagarConta?.k ?? hojeStr().slice(0, 8) + '01'} aoFechar={() => setAbrirConta(null)} />
      <JanelaHabito alvo={habito} aoFechar={() => setHabito(null)} />
      <JanelaCarroFeito item={carroItem} aoFechar={() => setCarroItem(null)} />
      <JanelaTarefa alvo={alvo} aoFechar={() => setAlvo(null)} />
      <JanelaCompromisso alvo={comp} aoFechar={() => setComp(null)} />
      <JanelaFilmes aberta={!!filme} filme={filme ?? undefined} aoFechar={() => setFilme(null)} />
    </Tela>
  );
}
