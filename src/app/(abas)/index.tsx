/* Hoje: o que eu faço hoje? O bom-dia com o nome e a semana; a capa Seu dia (o anel e o que ainda espera você); o pedido que vence
   hoje, inteiro; "Para hoje" numa lista só (o que venceu, o que tem hora, o resto), até 8 linhas e "Ver mais", com as tarefas de
   dentro e os passos de cada tarefa abaixo dela, cada um com o círculo; o que você já fez hoje, recolhido; o Resumo (um cartão por
   seção, no fim ou, no Editar, no alto) e as pílulas (a surpresa e os resumos de uma vez); depois das 20h, o Amanhã; o Próximo
   passo; e o Editar. Só o que é seu. */
import { useCallback, useEffect, useMemo, useRef, useState, type ComponentRef } from 'react';
import { Pressable, ScrollView, View } from 'react-native';
import { cn } from '@/lib/cn';
import { COR_DO_ASSUNTO } from '@/tema/tokens';
import { useFocusEffect, useRouter } from 'expo-router';
import { CalendarDays, CalendarRange, Film, ListChecks, Repeat, Wallet } from 'lucide-react-native';

import { useCriarDireto } from '@/components/CriarJanela';
import { LinhaPedido } from '@/components/casa/Pedido';
import { JanelaCarroFeito, JanelaPagar } from '@/components/dinheiro/Janelas';
import { ResultadoDaLiga } from '@/components/casa/ResultadoDaLiga';
import { useResultadoDaLiga } from '@/dados/liga';
import {
  BlocoAmanha,
  EditarHoje,
  PassarParaAlguem,
  PrimeirosPassos,
  ProximoPasso,
  ProximosDias,
  PilulasDoHoje,
  useBlocosDoHoje,
  usePrimeirosPassos,
} from '@/components/hoje/Blocos';
import { LinhaHabito } from '@/components/eu/LinhaHabito';
import { useDia, useHojeDoDia } from '@/components/hoje/useHojeDoDia';
import { useSino } from '@/components/Sino';
import { JanelaCompromisso, type AlvoCompromisso } from '@/components/tarefas/JanelaCompromisso';
import { JanelaTarefa, type AlvoTarefa } from '@/components/tarefas/JanelaTarefa';
import { LinhaRemedio } from '@/components/tarefas/LinhaRemedio';
import { ehRemedio } from '@/dados/regras/remedios';
import { LinhaAtrasadas } from '@/components/tarefas/LinhaAtrasadas';
import { useAcoesDaTarefa } from '@/components/tarefas/acoes';
import { useTarefas } from '@/dados/tarefas';
import { LinhaBloco, LinhaComPassos, concluirBloco } from '@/components/tarefas/LinhaBloco';
import { ResumoDoHoje } from '@/components/hoje/Resumo';
import { Abre, Atalhos, Fichas, Grupo, LinhaItem, SetaQueGira, Texto, useAviso, useComemorar } from '@/components/ui';
import { OQueMudou } from '@/components/hoje/OQueMudou';
import { AvisoInstalar } from '@/components/hoje/Instalar';
import { Tela } from '@/components/ui/Tela';
import { pedidosDoHoje } from '@/dados/regras/pedidos';
import { MOEDAS } from '@/dados/regras/dinheiro';
import { useDados } from '@/dados/dados';
import { useHabitos } from '@/dados/habitos';
import { feitas } from '@/dados/regras/habitos/dieta';
import { cortar, ehMinha, passosNoHoje, type Conta, type ItemHoje } from '@/dados/regras/hoje';
import { atrasadasDe, fmtMin, previsaoDoDia } from '@/dados/regras/tarefas';
import { segundosNaTarefa, useCronometro } from '@/dados/cronometro';
import { linhaDoMercado } from '@/dados/regras/hoje-mais';
import type { ItemCarro } from '@/dados/regras/carro';
import { useSessao } from '@/dados/sessao';
import { useFocoEu, useTela } from '@/dados/telas';
import { sobraDaVerba, totalCarrinho, ultimosPrecos } from '@/dados/regras/compras';
import { brl, DIAS_SEMANA, diaPorExtenso, hojeStr, saudacao } from '@/lib/datas';
import { DiaEscolhido } from '@/components/hoje/DiaEscolhido';
import { CapaDaRotina, useAgora } from '@/components/rotina/NoHoje';
import { CapaProxima, LinhaDoTempoDoHoje, AcaoPlanoNaLinha } from '@/components/hoje/LinhaDoTempo';
import { feitosDoHoje, linhaDoHoje, progressoPlanoHoje, proximoPlanoHoje, proximaDoDia, temHora, filtrarVisaoHoje, type FiltroLinhaHoje } from '@/dados/regras/linhaDoTempo';
import { useAvisos } from '@/dados/avisos';
import { JanelaMudarDia } from '@/components/rotina/JanelaMudarDia';
import { useRotina } from '@/dados/rotina';
import { lerPainelPlanos, useRevisaoPlanos, type PainelPlanosHoje } from '@/dados/planosPessoais';
import { destinoAtividadePlano, type DestinoPlano } from '@/dados/regras/planosPessoais';
import { JanelaPlanoPessoal } from '@/components/rotina/JanelaPlanoPessoal';
import { linhaDoDia, LIVRE, minDe, noiteDe, tipoDoDia } from '@/dados/regras/rotina';

/* o valor da conta na linha e no Agora: em real, ou em dólar e euro quando a conta é nessa moeda */
const valorDaConta = (i: Extract<ItemHoje, { tipo: 'conta' }>) => (i.est ? '~' : '') + (i.moeda && MOEDAS[i.moeda] ? brl(i.valor!).replace('R$', MOEDAS[i.moeda]) : brl(i.valor!));

export default function Hoje() {
  const { casa, sessao } = useSessao();
  const { dados, casaId, eu, carregando, concluir, desconcluir, pagar, feita } = useDados();
  const aviso = useAviso();
  const comemorar = useComemorar();
  const acoes = useAcoesDaTarefa();
  const { moverAtrasadas } = useTarefas();
  const criar = useCriarDireto();
  const router = useRouter();
  /* a página da conta (Dinheiro), no mês da linha; o voltar diz Hoje */
  const abrirConta = (c: Conta, mes?: string) =>
    router.push({
      pathname: '/conta/[id]',
      params: { id: c.id, de: 'hoje', ...(mes ? { mes } : {}) },
    });
  const sino = useSino();
  /* o pedido que vence hoje vai inteiro no alto; os outros viram a linha "Para você responder", que abre o sino */
  const P = pedidosDoHoje(sino.pedidos);
  const [verMais, setVerMais] = useState(false);
  const [filtroLinha,setFiltroLinha]=useState<FiltroLinhaHoje>('tudo');
  const [verFeitosLocal,setVerFeitos]=useState<boolean|null>(null);
  const posAgora=useRef(0);
  const rolagem = useRef<ComponentRef<typeof ScrollView>>(null);
  /* a conta que varia, dividida ou em outra moeda abre a mesma janela de pagar de Dinheiro */
  const [pagarConta, setPagarConta] = useState<{ c: Conta; k: string } | null>(null);
  const bloco = useBlocosDoHoje();
  const ownerPlano=sessao?.user.id;
  const diaPlano=useDia();
  const mostrarPlanos=bloco('planosprivados');
  const verFeitos=verFeitosLocal??bloco('hojefeitas');
  const [diaSel, setDiaSel] = useState<string | null>(null);
  const outroDia = diaSel && diaSel !== hojeStr() ? diaSel : null;
  const diaConsulta=outroDia??diaPlano;
  const revisaoPlanos=useRevisaoPlanos(ownerPlano);
  const [linhasPlano,setLinhasPlano]=useState<{owner:string;dia:string;casaId:string|null;painel:PainelPlanosHoje}|null>(null);
  const [alvoPlano,setAlvoPlano]=useState<{owner:string;id?:string;destino?:DestinoPlano}|null>(null);
  const [relerPlano,setRelerPlano]=useState(0);
  const [estadoPlano,setEstadoPlano]=useState<{chave:string;estado:'carregando'|'ok'|'erro'}|null>(null);
  const chavePlano=JSON.stringify([ownerPlano,diaConsulta,casaId]);
  // A identidade da consulta inclui os sinais de invalidação: repetir a leitura mesmo
  // quando dono, data e casa não mudaram (registro, edição ou tentativa manual).
  const consultaPlano=useMemo(()=>({
    owner:ownerPlano,dia:diaConsulta,mostrar:mostrarPlanos,casaId,chave:chavePlano,
    tentativa:relerPlano,revisao:revisaoPlanos,entradas:dados.entradas,habitos:dados.habitos,
  }),[ownerPlano,diaConsulta,mostrarPlanos,casaId,chavePlano,relerPlano,revisaoPlanos,dados.entradas,dados.habitos]);
  useFocusEffect(useCallback(()=>{
    let vivo=true;
    const {owner,dia,mostrar,casaId: casaConsulta,chave}=consultaPlano;
    if(owner&&mostrar){
      const fuso=Intl.DateTimeFormat().resolvedOptions().timeZone;
      setEstadoPlano({chave,estado:'carregando'});
      lerPainelPlanos(owner,dia,fuso).then(painel=>{if(vivo){setLinhasPlano({owner,dia,casaId:casaConsulta,painel});setEstadoPlano({chave,estado:'ok'});}}).catch(()=>{if(vivo){setEstadoPlano({chave,estado:'erro'});}});
    }
    return()=>{vivo=false;};
  },[consultaPlano]));
  const passos = usePrimeirosPassos();
  const focoEu = useFocoEu();
  /* o fechamento do mês da liga, uma vez (Gus, 01/11) */
  const [resultado, fecharResultado] = useResultadoDaLiga();
  const [alvo, setAlvo] = useState<AlvoTarefa>(null);
  const [comp, setComp] = useState<AlvoCompromisso>(null);
  const nome = casa?.display_name ?? 'você';
  const diasComFeito = useMemo(() => {
    const eu = sessao?.user.id;
    const ds = new Set<string>();
    for (const c of dados.conclusoes ?? []) if (c.user_id === eu && c.completed_at) ds.add(diaLocal(new Date(c.completed_at)));
    return ds;
  }, [dados.conclusoes, sessao?.user.id]);
  const dia = diaPorExtenso();
  const { definirDia, registrar } = useHabitos();
  const [carroItem, setCarroItem] = useState<ItemCarro | null>(null);
  /* o seu dia (o mesmo do widget Hoje): a lista, o resumo e o texto da capa */
  const { h, R, TR, ctxH, habitosFeitos } = useHojeDoDia();
  /* a Rotina (Gus, 12/11): com ela, a capa mostra o dia do acordar ao dormir e "Para hoje" se divide nos momentos do dia */
  const { cfg: rotina } = useRotina();
  const tipoHoje = rotina ? tipoDoDia(rotina, hojeStr()) : null;
  const [mudarDia, setMudarDia] = useState(false);

  /* o círculo: conclui a tarefa ou paga a conta, com Desfazer no aviso */
  const resolver = (i: ItemHoje) => {
    if (i.tipo === 'tarefa') {
      const desfazer = concluir(i.t);
      const faltam = (h?.itens.filter(x => x.tipo !== 'compromisso' && x.tipo !== 'filme' && !(x.tipo === 'bloco' && !x.dentro.length)).length ?? 1) - 1;
      /* a última do dia: a comemoração inteira (confetes e o cartão "Dia fechado"); o aviso fica com o Desfazer */
      aviso(feita(i.t), { desfazer });
      if (!faltam) comemorar();
    } else if (i.tipo === 'bloco' && i.dentro.length) {
      concluirBloco(i, concluir, aviso);
    } else if (i.tipo === 'conta') {
      if (!i.simples || i.valor == null) return setPagarConta({ c: i.c, k: i.mes });
      aviso(`${i.titulo}: paga, ${brl(i.valor)}`, { desfazer: pagar(i) });
    } else if (i.tipo === 'etapa') {
      aviso(`Etapa feita: ${i.titulo}`, {
        desfazer: registrar(i.g, 1, { note: i.x.id }).desfazer,
      });
    } else if (i.tipo === 'refeicao' && ctxH) {
      const L = [...feitas(i.g, ctxH), i.m];
      aviso(`Refeição marcada: ${i.titulo}`, {
        desfazer: definirDia(i.g, L.length, ctxH.hoje, null, { m: L }),
      });
    }
  };
  const linha = (i: ItemHoje) =>
    i.tipo === 'feito' ? (
      /* o que você já fez hoje, riscado (Gus 16/11): a tarefa desmarca no círculo; o hábito abre a página dele */
      <LinhaItem
        key={i.id}
        titulo={i.titulo}
        detalhe={i.detalhe}
        feito
        riscado
        cor={i.g ? COR_DO_ASSUNTO.habito : COR_DO_ASSUNTO.tarefa}
        rotuloConcluir={i.c ? `Desmarcar ${i.titulo}` : `${i.titulo}: feito hoje`}
        aoDesmarcar={i.c ? () => (desconcluir(i.c!), aviso(`${i.titulo}: volta para a lista`)) : undefined}
        aoTocar={i.g ? () => router.navigate({ pathname: '/habito/[id]', params: { id: i.g!.id, de: 'hoje' } }) : undefined}
        rotuloTocar={i.g ? `Abrir o hábito ${i.titulo}` : undefined}
      />
    ) : i.tipo === 'bloco' ? (
      <LinhaBloco key={i.id} i={i} aoAbrir={t => setAlvo({ t })} />
    ) : i.tipo === 'tarefa' && ehRemedio(i.t) ? (
      <LinhaRemedio key={i.id} i={i} aoConcluir={() => resolver(i)} aoAbrir={() => setAlvo({ t: i.t })} acoes={acoes(i.t)} />
    ) : i.tipo === 'tarefa' && passosNoHoje(i.t, eu).length ? (
      <LinhaComPassos key={i.id} i={i} aoAbrir={t => setAlvo({ t })} aoConcluir={() => resolver(i)} />
    ) : i.tipo === 'habito' && ctxH ? (
      <LinhaHabito
        key={i.id}
        g={i.g}
        c={ctxH}
        rapido
        aoAbrir={() =>
          router.navigate({
            pathname: '/habito/[id]',
            params: { id: i.g.id, de: 'hoje' },
          })
        }
      />
    ) : i.tipo === 'carro' ? (
      <LinhaItem
        key={i.id}
        titulo={i.titulo}
        detalhe={i.detalhe}
        estado={i.estado}
        direita={i.valor != null ? brl(i.valor) : undefined}
        cor={COR_DO_ASSUNTO.conta}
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
        cor={COR_DO_ASSUNTO.habito}
        rotuloConcluir={`Marcar ${i.titulo}`}
        aoConcluir={() => resolver(i)}
        aoTocar={() =>
          router.navigate({
            pathname: '/habito/[id]',
            params: { id: i.g.id, de: 'hoje' },
          })
        }
        rotuloTocar={`Abrir a dieta: ${i.titulo}`}
      />
    ) : i.tipo === 'etapa' ? (
      <LinhaItem
        key={i.id}
        titulo={i.titulo}
        detalhe={i.detalhe}
        estado={i.estado}
        cor={COR_DO_ASSUNTO.tarefa}
        rotuloConcluir={`Marcar a etapa ${i.titulo} como feita`}
        aoConcluir={() => resolver(i)}
        aoTocar={() => router.navigate({ pathname: '/projeto/[id]', params: { id: i.g.id } })}
        rotuloTocar={`Abrir o projeto ${i.g.title}`}
      />
    ) : i.tipo === 'filme' ? (
      <LinhaItem
        key={i.id}
        titulo={i.titulo}
        detalhe={i.detalhe}
        estado={i.estado}
        icone={Film}
        cor={COR_DO_ASSUNTO.casa}
        aoTocar={() =>
          router.navigate({
            pathname: '/casa/filme/[id]',
            params: { id: i.ref },
          })
        }
        rotuloTocar={`Sessão de ${i.titulo}`}
      />
    ) : i.tipo === 'atrasadas' ? (
      /* a carteira e o › no lugar do círculo: a linha abre Dinheiro, não paga as contas de uma vez */
      <LinhaItem
        key={i.id}
        titulo={i.titulo}
        icone={Wallet}
        cor={COR_DO_ASSUNTO.conta}
        seta
        detalhe={i.detalhe}
        estado={i.estado}
        direita={(i.est ? '~' : '') + brl(i.valor)}
        aoTocar={() => router.navigate('/dinheiro')}
        rotuloTocar={`${i.titulo}, ${brl(i.valor)}: abrir em Dinheiro`}
      />
    ) : i.tipo === 'compromisso' ? (
      <LinhaItem key={i.id} titulo={i.titulo} detalhe={i.detalhe} icone={CalendarDays} cor={COR_DO_ASSUNTO.compromisso} aoTocar={() => setComp({ e: i.e })} />
    ) : (
      <LinhaItem
        key={i.id}
        titulo={i.titulo}
        detalhe={i.detalhe}
        estado={i.estado}
        direita={i.tipo === 'conta' && i.valor != null ? valorDaConta(i) : undefined}
        cor={i.tipo === 'conta' ? COR_DO_ASSUNTO.conta : COR_DO_ASSUNTO.tarefa}
        rotuloConcluir={i.tipo === 'conta' ? `Pagar ${i.titulo}` : `Concluir ${i.titulo}`}
        aoConcluir={() => resolver(i)}
        abreAntes={i.tipo === 'conta' && (!i.simples || i.valor == null)}
        aoTocar={i.tipo === 'tarefa' ? () => setAlvo({ t: i.t }) : i.tipo === 'conta' ? () => abrirConta(i.c, i.mes) : undefined}
        rotuloTocar={i.tipo === 'conta' ? `Abrir ${i.titulo}` : undefined}
        acoes={i.tipo === 'tarefa' ? acoes(i.t) : undefined}
      />
    );

  const resto = useMemo(() => h?.itens ?? [], [h?.itens]);
  /* o que tem hora hoje vira bolinha na faixa do Seu dia */
  const marcasDoDia = useMemo(
    () =>
      resto.flatMap(i => {
        const m = minDe(i.hora);
        return m == null ? [] : [{ s: m, t: i.titulo }];
      }),
    [resto],
  );
  /* a previsão do que falta hoje, pela média de cada tarefa, menos o cronômetro que já rodou; só quando todas têm média */
  useCronometro(); // redesenha quando o cronômetro liga, pausa ou para
  const prev = previsaoDoDia(
    resto.flatMap(i => (i.tipo === 'tarefa' ? [i.t] : i.tipo === 'bloco' ? i.dentro : [])),
    dados.conclusoes,
    id => segundosNaTarefa(id) ?? 0,
  );
  const atrasadasTodas = eu
    ? atrasadasDe(
        dados.tarefas.filter(t => ehMinha(t, eu, dados.membros)),
        hojeStr(),
        eu,
        dados.membros,
      )
    : [];
  /* a linha do tempo (Gus 16/11): o que tem hora vai para ela; o resto fica em "A qualquer hora" */
  const agora = useAgora();
  const comRotina = !!rotina && !!tipoHoje && tipoHoje.id !== LIVRE && bloco('rotina');
  const blocos = useMemo(() => (comRotina && rotina && tipoHoje ? linhaDoDia(tipoHoje, rotina.atrasos?.[hojeStr()]) : []), [comRotina, rotina, tipoHoje]);
  const noite = comRotina && !!rotina && !!noiteDe(rotina, hojeStr(), agora)?.noite;
  /* o que você já fez hoje fica riscado no Hoje (Gus 16/11): com hora, na linha do tempo; sem hora, no fim de "A qualquer hora" */
  const feitos = useMemo(() => feitosDoHoje(h?.feitas ?? [], dados.tarefas, habitosFeitos), [h?.feitas, dados.tarefas, habitosFeitos]);
  const painelPrivado=mostrarPlanos&&linhasPlano?.owner===ownerPlano&&linhasPlano?.dia===diaConsulta&&linhasPlano.casaId===casaId?linhasPlano.painel:null;
  const privadas=painelPrivado?.linhas??[];
  const filtro=filtroLinha==='planos'&&!mostrarPlanos?'tudo':filtroLinha;
  const visao=filtrarVisaoHoje([...resto,...feitos],privadas,blocos,agora,filtro);
  const atrasadas=filtro==='planos'?[]:atrasadasTodas;
  const semHora=visao.itens.filter(i=>i.tipo!=='feito'&&!temHora(i));
  const feitosSemHora=visao.itens.filter(i=>i.tipo==='feito'&&!temHora(i));
  const privadasSemHora=visao.planos.filter(p=>!p.hora&&!p.feito);
  const privadasFeitasSemHora=visao.planos.filter(p=>!p.hora&&p.feito);
  const nFeitos=visao.itens.filter(i=>i.tipo==='feito').length+visao.planos.filter(p=>p.feito).length;
  const L=linhaDoHoje(visao.itens.filter(i=>verFeitos||i.tipo!=='feito'),visao.blocos,agora,visao.planos.filter(p=>verFeitos||!p.feito));
  const proxima = proximaDoDia(resto, blocos, agora);
  const progressoPlano=progressoPlanoHoje(privadas);
  const proximoPlano=proximoPlanoHoje(privadas,proxima,agora);
  const estadoPrivado=mostrarPlanos&&ownerPlano?(estadoPlano?.chave===chavePlano?estadoPlano.estado:'carregando'):null;
  const avisos = useAvisos();
  const abrirItem = (i: ItemHoje) =>
    i.tipo === 'tarefa' || i.tipo === 'bloco' ? setAlvo({ t: i.t }) : i.tipo === 'conta' ? abrirConta(i.c, i.mes) : i.tipo === 'compromisso' ? setComp({ e: i.e }) : undefined;
  const vencidas=semHora.filter(i=>i.estado==='atrasado');
  const flexiveis=semHora.filter(i=>i.estado!=='atrasado');
  const { vis, resto: nMaisNormal } = cortar(flexiveis);
  const visPlanos=privadasSemHora.slice(0,Math.max(2,8-vis.length));
  const nMais=nMaisNormal+privadasSemHora.length-visPlanos.length;
  const passoNoAlto = resto.length <= 3;
  /* a verba e o dia do mercado seguem o Editar de Compras (as mesmas chaves do PWA) */
  const telaCompras = useTela('compras');
  const precos = useMemo(() => ultimosPrecos(dados.itensIdas, dados.idas), [dados.itensIdas, dados.idas]);
  const verba = telaCompras.ligado('verba', true) ? sobraDaVerba(dados.mercado, totalCarrinho(dados.compras), dados.idas, hojeStr()) : null;
  const mercado = linhaDoMercado(dados.mercado, dados.compras, precos, verba?.sobra ?? null, hojeStr());

  /* Pendências vencidas não se confundem com as atividades flexíveis; as feitas podem ser recolhidas. */
  const abrirPlano=(p:(typeof privadas)[number],registrar:boolean|'adiar'=false)=>{if(ownerPlano)setAlvoPlano({owner:ownerPlano,id:p.planId,destino:destinoAtividadePlano(p,registrar)});};
  const linhaPlanoLivre=(p:(typeof privadas)[number])=><AcaoPlanoNaLinha key={`plano-livre-${ownerPlano}:${p.id}:${p.day}`} owner={ownerPlano} p={p} detalhe={['Plano pessoal',p.opcional?'Opcional':p.marcavel?'A qualquer hora':'Abrir detalhes']} aoAbrir={()=>abrirPlano(p)} aoRegistrar={()=>abrirPlano(p,true)} aoAdiar={()=>abrirPlano(p,'adiar')}/>;
  const qualquerHora=()=>{
    if(!vencidas.length&&!atrasadas.length&&!flexiveis.length&&!privadasSemHora.length&&!(verFeitos&&(feitosSemHora.length||privadasFeitasSemHora.length)))return null;
    return <>
      {vencidas.length||atrasadas.length?<Grupo rotulo="Precisam de atenção">
        {vencidas.map(linha)}
        {atrasadas.length?<LinhaAtrasadas ts={atrasadas} mover={moverAtrasadas}/>:null}
      </Grupo>:null}
      {flexiveis.length||privadasSemHora.length?<Grupo rotulo={`A qualquer hora · ${flexiveis.length+privadasSemHora.length}`} nota={filtro==='tudo'&&prev&&prev.known===prev.n?`Previsão de tarefas: ~${fmtMin(prev.min)}`:undefined}>
        {(verMais?flexiveis:vis).map(i=>vis.includes(i)?linha(i):<Abre key={i.id}>{linha(i)}</Abre>)}
        {(verMais?privadasSemHora:visPlanos).map(linhaPlanoLivre)}
        {nMais?<Pressable accessibilityRole="button" accessibilityState={{expanded:verMais}} onPress={()=>setVerMais(v=>!v)} className="min-h-toque flex-row items-center px-4 py-3">
          <Texto className="flex-1 font-media">{verMais?'Ver menos':`Ver mais ${nMais}`}</Texto><SetaQueGira aberta={verMais}/>
        </Pressable>:null}
      </Grupo>:null}
      {verFeitos&&(feitosSemHora.length||privadasFeitasSemHora.length)?<Grupo rotulo="Feito hoje">{feitosSemHora.map(linha)}{privadasFeitasSemHora.map(linhaPlanoLivre)}</Grupo>:null}
    </>;
  };

  return (
    <Tela
      rolagem={rolagem}
      titulo="Hoje"
      tituloBarra={`Hoje · ${dia.split(',')[0].slice(0, 3)} ${new Date().getDate()}`}
      contexto={dia[0].toUpperCase() + dia.slice(1)}
      cabecalho={
        <View>
          {/* Suave (Gus, 01/11): a saudação com o seu nome em lilás e a semana logo abaixo, como no Lóvi */}
          {/* o mesmo tamanho do título de todas as abas (Gus 16/11: "algumas páginas estão com a fonte maior que outras") */}
          <Texto estilo="tituloGrande" accessibilityRole="header">
            {saudacao()},{' '}
            <Texto estilo="tituloGrande" className="text-nome">
              {nome}
            </Texto>
          </Texto>
          <SemanaDoTopo
            feitos={diasComFeito}
            escolhido={outroDia ?? hojeStr()}
            aoEscolher={d => (setDiaSel(d === hojeStr() ? null : d), rolagem.current?.scrollTo?.({ y: 0, animated: true }))}
          />
        </View>
      }>
      {outroDia ? (
        <DiaEscolhido dia={outroDia} planos={privadas} estadoPlanos={estadoPrivado} aoPlano={abrirPlano} aoRecarregarPlanos={()=>setRelerPlano(n=>n+1)} aoHoje={() => setDiaSel(null)} aoTarefa={(t, d) => setAlvo({ t, dia: d })} aoCompromisso={(e, d) => setComp({ e, dia: d })} />
      ) : (
        <>
          {/* na web do celular: instalar na tela inicial, ou trocar o ícone do Homya antigo (some no X, por um tempo) */}
          <AvisoInstalar />
          {/* 1. A capa (Gus 16/11): a próxima coisa do dia, quanto falta para ela, o Feito ali mesmo e o que vem depois; com a rotina,
              à noite ela vira a Hora de dormir */}
          {noite && rotina && tipoHoje ? (
            <CapaDaRotina c={rotina} tipo={tipoHoje} aoMudar={() => setMudarDia(true)} marcas={marcasDoDia} />
          ) : (
            <CapaProxima
              p={proxima}
              plano={proximoPlano}
              progressoPlano={progressoPlano}
              aoPlano={abrirPlano}
              agora={agora}
              feitas={R?.feitas ?? 0}
              total={R?.total ?? 0}
              aoFeito={resolver}
              aoAbrir={abrirItem}
              avisoNaHora={avisos.estado === 'ligado'}
              vazio={
                <>
                  <Texto estilo="titulo" className="mt-2 font-regular">
                    {carregando && !R?.total ? 'Abrindo o seu dia…' : TR.titulo}
                  </Texto>
                  {TR.linha ? (
                    <Texto estilo="detalhe" tom="suave" className="mt-1">
                      {TR.linha}
                    </Texto>
                  ) : null}
                  {TR.botao && !carregando ? (
                    <View className="mt-4 flex-row">
                      <Pressable
                        accessibilityRole="button"
                        onPress={() => (TR.botao === 'tarefas' ? router.navigate('/tarefas') : criar('tarefa'))}
                        className="min-h-toque flex-row items-center gap-2 rounded-full bg-primary px-5 active:opacity-80">
                        <Texto estilo="botao" className="text-primary-foreground">
                          {TR.botao === 'tarefas' ? 'Abrir Tarefas' : 'Nova tarefa'}
                        </Texto>
                      </Pressable>
                    </View>
                  ) : null}
                </>
              }
            />
          )}

          {/* 2. Os atalhos do dia (Gus 16/11, proposta de menus): Tarefas, Rotina e Agenda moram no Hoje, a um toque, logo abaixo da capa */}
          <Atalhos
            rotulo="Atalhos do Hoje"
            itens={[
              { icone: ListChecks, titulo: 'Tarefas', aoTocar: () => router.navigate({ pathname: '/tarefas', params: { ver: String(Date.now()) } }) },
              { icone: Repeat, titulo: 'Rotina', aoTocar: () => router.navigate('/rotina') },
              { icone: CalendarRange, titulo: 'Agenda', aoTocar: () => router.navigate({ pathname: '/tarefas', params: { como: 'mes', t: String(Date.now()) } }) },
            ]}
          />

          {/* casa nova ou dia com pouca coisa (até 3 linhas): o Próximo passo logo abaixo do Seu dia, sem ficar atrás do + e abaixo
          da dobra (curadoria 01/11, aprovado pelo Gus); com o dia cheio, ele volta para o fim */}
          {bloco('passo') && !passos && passoNoAlto ? <ProximoPasso /> : null}

          {/* o Resumo no alto, quando a pessoa escolhe no Editar do Resumo; o padrão é o fim (Gus, 02/11) */}
          {bloco('resumoalto') ? <ResumoDoHoje pedidos={P.resto.length ? P.n : 0} abrirSino={sino.abrir} mercado={mercado} painelPlanos={painelPrivado} /> : null}

          {/* quem já usava o site: o que mudou de lugar, até o "Entendi" */}
          <OQueMudou />

          {/* casa nova: os primeiros passos, que ensinam o Anotar */}
          {passos ? <PrimeirosPassos p={passos} /> : null}

          {/* 2. O pedido que vence hoje (votação que fecha, surpresa, sequência), com a resposta na linha */}
          {P.alto ? (
            <Grupo rotulo={P.alto.k === 'parado' ? 'Para você' : 'Vence hoje'}>
              <LinhaPedido p={P.alto} />
            </Grupo>
          ) : null}

          {/* 3. A linha do tempo do dia (Gus 16/11): o que tem hora, em ordem, com o agora no meio e, com a rotina ligada, os blocos
              dela. O que não tem hora e o que venceu ficam logo abaixo do agora ("A qualquer hora": dá para fazer já), até 8 linhas e
              "Ver mais"; sem nada com hora, ficam sozinhos. A Rotina (montar, mudar um dia, os tipos de dia) abre pela divisória */}
          {estadoPrivado==='erro'?<Pressable accessibilityRole="button" accessibilityLabel="Tentar carregar os planos novamente" onPress={()=>setRelerPlano(n=>n+1)} className="min-h-toque justify-center mb-2"><Texto estilo="detalhe" tom="atencao">Não foi possível atualizar os planos. {painelPrivado?'Mostrando a última leitura. ':''}Toque para tentar novamente.</Texto></Pressable>:estadoPrivado==='carregando'&&!painelPrivado?<Texto estilo="detalhe" tom="suave" accessibilityLiveRegion="polite">Carregando programas…</Texto>:null}
          <Fichas<FiltroLinhaHoje> rotulo="Filtrar linha do tempo" valor={filtro} opcoes={mostrarPlanos?[['tudo','Tudo'],['foco','Foco'],['planos','Programas'],['agenda','Tarefas e agenda']]:[['tudo','Tudo'],['foco','Foco']]} aoTocar={v=>{setFiltroLinha(v);setVerMais(false);}} className="mb-2"/>
          {filtro==='foco'?<Texto estilo="detalhe" tom="suave" className="mb-2">Pendências, atividades flexíveis e a próxima hora. Opcionais e outros itens ficam em Tudo.</Texto>:filtro!=='tudo'?<Texto estilo="detalhe" tom="suave" className="mb-2">Mostrando apenas o filtro selecionado. Tudo restaura a visão completa.</Texto>:null}
          {filtro!=='tudo'&&!L.length&&!semHora.length&&!privadasSemHora.length&&!atrasadas.length&&!(verFeitos&&(feitosSemHora.length||privadasFeitasSemHora.length))?<Texto estilo="detalhe" tom="suave" className="mb-2">Nenhum item nesta visão. Selecione Tudo para consultar o dia completo.</Texto>:null}
          {nFeitos>0?<Pressable accessibilityRole="button" accessibilityState={{expanded:verFeitos}} onPress={()=>setVerFeitos(!verFeitos)} className="min-h-toque flex-row items-center gap-2"><Texto className="flex-1" estilo="detalhe">{verFeitos?'Recolher':'Mostrar'} concluídas · {nFeitos}</Texto><SetaQueGira aberta={verFeitos}/></Pressable>:null}
          {L.length ? (
            <>
              {/* a Rotina abre pela ficha do alto (Gus 16/11: nada repetido na tela) e pelos blocos dela na linha */}
              <View className="flex-row items-center justify-between"><Texto estilo="rotulo" tom="suave">Linha do tempo</Texto><Pressable accessibilityRole="button" onPress={()=>rolagem.current?.scrollTo?.({y:Math.max(0,posAgora.current-64),animated:true})} className="min-h-toque justify-center"><Texto estilo="detalhe" className="text-primary">Ir para agora</Texto></Pressable></View>
              <LinhaDoTempoDoHoje
                L={L}
                linha={linha}
                aoBloco={() => router.navigate('/rotina')}
                ownerPlano={ownerPlano}
                aoPlano={abrirPlano}
                agora={agora}
                aoPosicionarAgora={y=>{posAgora.current=y;}}
                noAgora={qualquerHora()}
                doAgora={flexiveis.length+privadasSemHora.length ? `${flexiveis.length+privadasSemHora.length} sem hora` : undefined}
              />
            </>
          ) : (
            qualquerHora()
          )}

          <PassarParaAlguem />

          {/* 5. O Resumo (Gus, 02/11): um cartão por seção com o que espera você ali hoje e o que pede resposta; logo abaixo, em
              pílulas, a surpresa do dia e os resumos de uma vez */}
          {!bloco('resumoalto') ? <ResumoDoHoje pedidos={P.resto.length ? P.n : 0} abrirSino={sino.abrir} mercado={mercado} painelPlanos={painelPrivado} /> : null}
          <PilulasDoHoje casaToda={!dados.casa.sozinho && !focoEu} />

          {/* 6. Planejar amanhã à noite e o Próximo passo; a Casa já está no Resumo */}
          {bloco('proximos') ? <ProximosDias /> : null}
          {bloco('amanha') ? <BlocoAmanha /> : null}
          {bloco('passo') && !passos && !passoNoAlto ? <ProximoPasso /> : null}
          <EditarHoje />
        </>
      )}

      <JanelaPagar alvo={pagarConta} aoFechar={() => setPagarConta(null)} aoAbrirConta={c => (setPagarConta(null), abrirConta(c, pagarConta?.k))} />
      <JanelaCarroFeito item={carroItem} aoFechar={() => setCarroItem(null)} />
      <JanelaTarefa alvo={alvo} aoFechar={() => setAlvo(null)} />
      <JanelaCompromisso alvo={comp} aoFechar={() => setComp(null)} />
      <ResultadoDaLiga r={resultado} aoFechar={fecharResultado} />
      <JanelaMudarDia aberta={mudarDia} aoFechar={() => setMudarDia(false)} />
      {alvoPlano&&alvoPlano.owner===ownerPlano?<JanelaPlanoPessoal key={alvoPlano.owner+':'+alvoPlano.id} aberta planoInicial={alvoPlano.id} destinoInicial={alvoPlano.destino??{secao:'dia'}} aoFechar={()=>{setAlvoPlano(null);setRelerPlano(n=>n+1);}}/>:null}
    </Tela>
  );
}

const diaLocal = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const SIGLAS = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'];

/* a semana no alto do Hoje (Suave): hoje na cor de destaque, o dia escolhido num quadradinho com sombra e um ponto embaixo dos dias
   em que você fez algo. Cada dia se toca (Gus, 01/11): o que passou mostra como foi, o que vem mostra o que espera você; deslizar
   para os lados anda 7 dias (4 vezes para trás e 4 para a frente). Hoje fica sempre no meio, com 3 dias antes e 3 depois (Gus, 01/11) */
const SEMANAS = 4;
function SemanaDoTopo({ feitos, escolhido, aoEscolher }: { feitos: Set<string>; escolhido: string; aoEscolher: (d: string) => void }) {
  const h = new Date();
  /* o primeiro dia da faixa: 3 antes de hoje, para hoje cair no centro */
  const ini = new Date(h.getFullYear(), h.getMonth(), h.getDate() - 3);
  const hoje = diaLocal(h);
  const [larg, setLarg] = useState(0);
  const rolar = useRef<ComponentRef<typeof ScrollView>>(null);
  /* abre na faixa de hoje (a do meio) */
  useEffect(() => {
    if (larg) rolar.current?.scrollTo({ x: larg * SEMANAS, animated: false });
  }, [larg]);
  return (
    /* a faixa vai de borda a borda (a sombra do dia escolhido não corta), com a margem de 16 px dentro de cada semana */
    <View className="-mx-4 mt-1" onLayout={e => setLarg(Math.round(e.nativeEvent.layout.width))}>
      {larg ? (
        <ScrollView
          ref={rolar}
          horizontal
          pagingEnabled
          showsHorizontalScrollIndicator={false}
          contentOffset={{ x: larg * SEMANAS, y: 0 }}
          accessibilityLabel="Dias da semana: toque num dia para ver como foi ou o que vem">
          {Array.from({ length: SEMANAS * 2 + 1 }, (_, w) => (
            <View key={w} style={{ width: larg }} className="flex-row justify-between px-4 py-3">
              {Array.from({ length: 7 }, (_, i) => {
                const d = new Date(ini.getFullYear(), ini.getMonth(), ini.getDate() + (w - SEMANAS) * 7 + i);
                const sigla = SIGLAS[d.getDay()];
                const k = diaLocal(d);
                const eHoje = k === hoje,
                  sel = k === escolhido,
                  futuro = k > hoje;
                return (
                  <Pressable
                    key={k}
                    accessibilityRole="button"
                    accessibilityState={{ selected: sel }}
                    accessibilityLabel={`${eHoje ? 'Hoje, ' : ''}${DIAS_SEMANA[d.getDay()]}, ${d.getDate()}${feitos.has(k) ? ', com algo feito' : ''}`}
                    onPress={() => aoEscolher(k)}
                    className={cn('h-[58px] w-[44px] items-center justify-center rounded-[16px] active:opacity-70', sel && 'bg-background')}
                    style={
                      sel
                        ? {
                            shadowColor: '#3C3C6E',
                            shadowOpacity: 0.14,
                            shadowRadius: 12,
                            shadowOffset: { width: 0, height: 4 },
                            elevation: 3,
                          }
                        : undefined
                    }>
                    <Texto estilo="detalhe" className={cn('text-micro', eHoje ? 'text-destaque' : 'text-muted-foreground')}>
                      {sigla}
                    </Texto>
                    <Texto className={cn('font-media', eHoje ? 'text-destaque' : futuro ? 'text-muted-foreground opacity-60' : 'text-foreground')}>{d.getDate()}</Texto>
                    <View className={cn('mt-0.5 h-1 w-1 rounded-full', feitos.has(k) && !sel ? 'bg-primary' : 'bg-transparent')} />
                  </Pressable>
                );
              })}
            </View>
          ))}
        </ScrollView>
      ) : (
        <View className="h-[82px]" />
      )}
    </View>
  );
}
