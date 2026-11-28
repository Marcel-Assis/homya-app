/* Acompanhamento privado de uma revisão efetiva; sem pontos, atrasados,
   diagnóstico ou comparação automática entre escalas diferentes. */
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Platform, Pressable, Share, View } from 'react-native';
import { Check, Ellipsis } from 'lucide-react-native';
import { Botao, Campo, Fichas, Texto, Grupo, LinhaChave, Icone, useAviso } from '@/components/ui';
import { PrecoNoTempo } from '@/components/ui/Graficos';
import { supabase } from '@/dados/supabase';
import { useTempoPrograma, alterarTempoPrograma } from '@/dados/tempoPrograma';
import { tempoProgramaMs, mesmoTempoPrograma, type TempoPrograma } from '@/dados/regras/planosPessoais';
import { useAvisos } from '@/dados/avisos';
import { useRotina } from '@/dados/rotina';
import { VincularEscalaPrograma } from './VincularEscalaPrograma';
import { useDados } from '@/dados/dados';
import { exportarPlanosPessoais, lerUltimaRevisao, lerDiaPlano, lerSeriesPlano, lerCalendarioPlano, lerFavoritosPlano, operacaoFavoritos, lerFontesVinculo, lerVinculosPlano, operacaoVinculo, observacoesDiaPlano, historicoPlano, primeiroRegistroPlano, lerEscalaVinculada, operacaoEscala, type EscalaVinculada, type OperacaoEscala, operacaoPlano, operacaoComparar, inversaComparar, type OperacaoComparar, enviarOperacaoPlano, type PlanoSalvo, type RevisaoPlano, type DiaSalvo, type SeriePlano, type OperacaoPlano, type OperacaoFavoritos, type OperacaoVinculo, type FonteVinculo, type ExcecaoPlano, type OperacaoExcecao, type OperacaoLembretes, type OperacaoPular, operacaoPular, type LembretesPlano, operacaoExcecao, lerLembretesPlano, operacaoLembretes } from '@/dados/planosPessoais';
import { atividadePuladaPlano, diaDoPlano, periodoDoIndicador, projetarExcecoesPlano, resumoDoIndicador, valorDeMetrica, deslocarDiaPlano, opcoesRapidasPlano, incrementosRascunhoPlano, somarRascunhoPlano, minutosNoIndicador, horarioAdiadoPlano, compararPrimeiroRegistro, resumirDiaPlano, compararPeriodosPlano, ordenarCheckInPlano, fonteCompativelPlano, focoAtividadePlano, type DestinoPlano, type PlanoPessoalV1 } from '@/dados/regras/planosPessoais';
import type { Json } from '@/dados/banco.tipos';


function EditarSomenteHoje({atividade,original,excecao,ocupado,aoSalvar,aoRestaurar,aoCancelar,dia,fuso}:{dia:string;fuso:string;atividade:PlanoPessoalV1['activities'][number];original:PlanoPessoalV1['activities'][number];excecao?:ExcecaoPlano;ocupado:boolean;aoSalvar:(hora:string|null,duracao:number|null)=>void;aoRestaurar:()=>void;aoCancelar:()=>void}) {
  const [h,setH]=useState(atividade.time??'');
  const [m,setM]=useState(atividade.durationMinutes===null?'':String(atividade.durationMinutes));
  const [erro,setErro]=useState('');
  const salvar=()=>{const hora=h.trim()||null,duracao=m.trim()?Number(m):null;if((hora!==null&&!/^([01][0-9]|2[0-3]):[0-5][0-9]$/.test(hora))||(duracao!==null&&(!Number.isInteger(duracao)||duracao<1||duracao>1440))){setErro('Informe HH:mm e duração de 1 a 1440 minutos, ou deixe em branco.');return;}setErro('');aoSalvar(hora,duracao);};
  return <View className="gap-2 rounded-2xl border border-border p-3">
    <Texto estilo="botao">Alterar somente hoje</Texto>
    <Texto estilo="detalhe" tom="suave">Original: {original.time??'A qualquer hora'} · {original.durationMinutes??'—'} min. Amanhã volta à programação normal.</Texto>
    <Texto estilo="detalhe" tom="suave">Adiar a partir de agora (confirme em Salvar).</Texto>
    <View className="flex-row flex-wrap gap-2">{[15,30,60].map(n=><Botao key={n} titulo={n===60?'Em 1 hora':`Em ${n} min`} pequeno tipo="contorno" disabled={ocupado} onPress={()=>{const hora=horarioAdiadoPlano(fuso,dia,n);if(!hora){setErro('Esse horário ultrapassa o dia de hoje. Escolha outro.');return;}setH(hora);setErro('');}}/>)}</View>
    <Campo rotulo="Horário (HH:mm)" value={h} onChangeText={setH} editable={!ocupado} dica="Em branco = a qualquer hora"/>
    <Campo rotulo="Duração (minutos)" value={m} onChangeText={setM} editable={!ocupado} keyboardType="number-pad" dica="Em branco = sem duração"/>
    {erro?<Texto tom="atrasado">{erro}</Texto>:null}
    <Botao titulo="Salvar somente hoje" disabled={ocupado} onPress={salvar}/>
    {excecao?.active?<Botao titulo="Restaurar programação original" tipo="contorno" disabled={ocupado} onPress={aoRestaurar}/>:null}
    <Botao titulo="Cancelar" tipo="texto" disabled={ocupado} onPress={aoCancelar}/>
  </View>;
}
function PreferenciasLembrete({valor,ocupado,frequencia,aoSalvar}:{valor:LembretesPlano;ocupado:boolean;frequencia:string;aoSalvar:(atividades:boolean,checkin:string|null)=>void}) {
  const [atividades,setAtividades]=useState(valor.activity_enabled);
  const [checkin,setCheckin]=useState(valor.checkin_time!==null);
  const [hora,setHora]=useState(valor.checkin_time??'20:00');
  const [erro,setErro]=useState('');
  const avisos=useAvisos();
  return <View className="gap-2 rounded-2xl border border-border bg-card p-3">
    <Texto estilo="titulo">Lembretes do plano</Texto>
    <Texto estilo="detalhe" tom="suave">Desligados por padrão. Só atividades com horário e Lembrete ligado. Respeitam o silêncio e limite geral; nenhum nome ou valor do plano aparece no aviso.</Texto>
    <Grupo><LinhaChave titulo="Avisar atividades selecionadas" ligado={atividades} aoMudar={setAtividades}/><LinhaChave titulo="Lembrete de check-in" ligado={checkin} aoMudar={setCheckin}/></Grupo>
    {checkin?<><Campo rotulo="Hora do check-in (HH:mm)" value={hora} onChangeText={setHora} editable={!ocupado}/><Texto estilo="detalhe" tom="suave">{frequencia==='weekly'?'Domingos':frequencia==='daily'?'Todos os dias':'Check-in desligado no modelo: não será enviado.'}</Texto></>:null}
    <Texto estilo="detalhe" tom="suave">{avisos.estado==='ligado'?'Avisos permitidos neste aparelho.':avisos.estado==='instalar'?'No iPhone, instale o Homya pela Tela de Início para receber avisos.':'Ative as notificações em Ajustes para receber neste aparelho.'}</Texto>
    {erro?<Texto tom="atrasado">{erro}</Texto>:null}
    <Botao titulo="Salvar lembretes" disabled={ocupado} onPress={()=>{if(checkin&&!/^([01][0-9]|2[0-3]):[0-5][0-9]$/.test(hora)){setErro('Informe um horário HH:mm válido.');return;}setErro('');aoSalvar(atividades,checkin?hora:null);}}/>
  </View>;
}

/* Cronômetro local; só preenche o rascunho por solicitação. */
type ContextoTempo=Pick<TempoPrograma,'plano'|'serie'|'revisao'|'dia'|'fuso'>;
function TempoDoIndicador({owner,contexto,ocupado,aoUsar}:{owner:string;contexto:ContextoTempo;ocupado:boolean;aoUsar:(min:number)=>void}) {
  const {valor,pronto,erro}=useTempoPrograma(owner);
  const [agora,setAgora]=useState(Date.now);
  const [confirmar,setConfirmar]=useState(false);
  const t=valor&&mesmoTempoPrograma(valor,contexto)?valor:null;
  const outro=!!valor&&!t;
  const hoje=diaDoPlano(contexto.fuso,new Date(agora))===contexto.dia;
  useEffect(()=>{const id=setInterval(()=>setAgora(Date.now()),1000);return()=>clearInterval(id);},[]);
  const segundos=t?Math.floor(tempoProgramaMs(t,agora)/1000):0;
  const bloqueado=ocupado||!pronto;
  const iniciar=()=>void alterarTempoPrograma(owner,atual=>{
    const n=Date.now();
    if(diaDoPlano(contexto.fuso,new Date(n))!==contexto.dia||(atual&&!mesmoTempoPrograma(atual,contexto))||atual?.inicio!=null){return undefined;}
    return {...contexto,inicio:n,contado:atual?.contado??0};
  });
  const pausar=()=>void alterarTempoPrograma(owner,atual=>atual&&mesmoTempoPrograma(atual,contexto)&&atual.inicio!==null?{...atual,inicio:null,contado:tempoProgramaMs(atual)}:undefined);
  const zerar=()=>void alterarTempoPrograma(owner,atual=>atual&&valor&&mesmoTempoPrograma(atual,valor)?null:undefined);
  return <View className="gap-2">
    <Texto estilo="detalhe" tom="suave">Cronômetro neste aparelho · não registra automaticamente.</Texto>
    {erro?<Texto estilo="detalhe" tom="atencao">Não foi possível guardar o cronômetro. Tente novamente.</Texto>:null}
    {!pronto?<Texto tom="suave">Carregando cronômetro…</Texto>:outro?<><Texto estilo="detalhe">Há tempo guardado em outro indicador ou dia. Volte ao registro original ou descarte esse tempo.</Texto><Botao titulo={confirmar?'Confirmar descarte':'Descartar outro cronômetro'} tipo="texto" pequeno disabled={bloqueado} onPress={()=>{if(confirmar){zerar();setConfirmar(false);}else{setConfirmar(true);}}}/></>:<>
    <Texto estilo="botao">{Math.floor(segundos/60)}:{String(segundos%60).padStart(2,'0')}</Texto>
    {!hoje?<Texto estilo="detalhe" tom="suave">Este dia terminou. A contagem foi limitada à virada do dia.</Texto>:null}
    <View className="flex-row flex-wrap gap-2">
      {t?.inicio!=null?<Botao titulo="Pausar" pequeno tipo="contorno" disabled={bloqueado} onPress={pausar}/>:<Botao titulo={t?.contado?'Continuar':'Iniciar'} pequeno tipo="contorno" disabled={bloqueado||!hoje} onPress={iniciar}/>}
      <Botao titulo="Usar minutos" pequeno tipo="contorno" disabled={bloqueado||!t||t.inicio!==null||segundos<60} onPress={()=>aoUsar(Math.floor(segundos/60))}/>
      <Botao titulo="Zerar" pequeno tipo="texto" disabled={bloqueado||!t} onPress={zerar}/>
    </View></>}
  </View>;
}
function Valor({metrica,serie,valor,ocupado,aoSalvar,aoLimpar,opcoes,owner,contexto}:{
  metrica:PlanoPessoalV1['metrics'][number];serie:SeriePlano;valor:number|null;ocupado:boolean;aoSalvar:(n:number)=>void;aoLimpar:()=>void;opcoes?:ReactNode;owner:string;contexto:ContextoTempo;
}) {
  const [v,setV]=useState(valor===null?'':String(valor));
  const [erro,setErro]=useState('');
  const rapidas=opcoesRapidasPlano(metrica);
  const salvar=()=>{try{
    if(!v.trim()){throw Error();}
    const n=valorDeMetrica(metrica,Number(v.replace(',','.')));
    if(n===null){throw Error();}
    setErro('');aoSalvar(n);
  }catch{setErro('Informe um valor dentro da escala.');}};
  return <View className="gap-2 p-3 rounded-2xl border border-border bg-card">
    <View className="flex-row items-center gap-2"><Texto estilo="botao" className="flex-1">{metrica.name}</Texto>{opcoes}</View>
    <Texto estilo="detalhe" tom="suave">{serie.frequency==='weekly'?'Semanal':'Diário'} · {valor===null?'Sem registro':String(valor)+' '+serie.unit}</Texto>
    {rapidas.length?<Fichas rotulo={'Escolher valor de '+metrica.name} valor={v} opcoes={rapidas.map(n=>[String(n),String(n)])} aoTocar={n=>{if(!ocupado){setV(n);setErro('');}}}/>:null}
    {incrementosRascunhoPlano(metrica).length?<View className="flex-row flex-wrap gap-2">{incrementosRascunhoPlano(metrica).map(n=><Botao key={n} titulo={`+${n} ${metrica.unit}`} pequeno tipo="contorno" disabled={ocupado||somarRascunhoPlano(metrica,v,n)===null} onPress={()=>{const valor=somarRascunhoPlano(metrica,v,n);if(valor!==null){setV(String(valor));setErro('');}}}/>)}</View>:null}
    {minutosNoIndicador(metrica)?<TempoDoIndicador owner={owner} contexto={contexto} ocupado={ocupado} aoUsar={n=>{try{if(valorDeMetrica(metrica,n)===null){throw Error();}setV(String(n));setErro('');}catch{setErro('Tempo fora da escala.');}}}/>:null}
    <Campo rotulo={metrica.unit+' · '+metrica.min+(metrica.max===null?' ou mais':' a '+metrica.max)} keyboardType="decimal-pad" value={v} onChangeText={setV} erro={erro} editable={!ocupado} dica={metrica.kind==='rating'?metrica.lowLabel+' — '+metrica.highLabel:undefined}/>
    <View className="flex-row flex-wrap gap-2"><Botao titulo="Registrar" pequeno disabled={ocupado} onPress={salvar}/>{valor!==null?<Botao titulo="Apagar registro" pequeno tipo="texto" disabled={ocupado} onPress={aoLimpar}/>:null}</View>
  </View>;
}
function Calendario({owner,plano,hoje,selecionado,aoDia,ocupado}:{owner:string;plano:string;hoje:string;selecionado:string;aoDia:(d:string)=>void;ocupado:boolean}) {
  const [mes,setMes]=useState(selecionado.slice(0,7)+'-01');
  const [dias,setDias]=useState<Awaited<ReturnType<typeof lerCalendarioPlano>>>([]);
  const [estado,setEstado]=useState('Carregando calendário…');
  const [tentativa,setTentativa]=useState(0);
  const proximo=new Date(mes+'T00:00:00Z');proximo.setUTCMonth(proximo.getUTCMonth()+1);
  const fim=deslocarDiaPlano(proximo.toISOString().slice(0,10),-1);
  useEffect(()=>{let vivo=true;lerCalendarioPlano(owner,plano,mes,fim,hoje).then(xs=>{if(vivo){setDias(xs);setEstado('');}}).catch(()=>{if(vivo){setEstado('Não foi possível carregar o calendário.');}});return()=>{vivo=false;};},[owner,plano,mes,fim,hoje,tentativa]);
  const mover=(n:number)=>{const d=new Date(mes+'T00:00:00Z');d.setUTCMonth(d.getUTCMonth()+n);setDias([]);setEstado('Carregando calendário…');setMes(d.toISOString().slice(0,10));};
  const inicio=(new Date(mes+'T00:00:00Z').getUTCDay()+6)%7;
  const rotulo=new Intl.DateTimeFormat('pt-BR',{month:'long',year:'numeric',timeZone:'UTC'}).format(new Date(mes+'T00:00:00Z'));
  return <View className="gap-3 rounded-2xl border border-border bg-card p-2">
    <Texto estilo="titulo">Calendário</Texto>
    <View className="flex-row flex-wrap items-center justify-between gap-1"><Botao titulo="Anterior" pequeno tipo="contorno" onPress={()=>mover(-1)}/><Texto estilo="botao">{rotulo}</Texto><Botao titulo="Próximo" pequeno tipo="contorno" disabled={mes>=hoje.slice(0,7)+'-01'} onPress={()=>mover(1)}/></View>
    {estado?<><Texto tom="suave">{estado}</Texto>{estado.startsWith('Não')?<Botao titulo="Tentar novamente" tipo="texto" pequeno onPress={()=>{setEstado('Carregando calendário…');setTentativa(n=>n+1);}}/>:null}</>:<><View className="flex-row">{['Seg','Ter','Qua','Qui','Sex','Sáb','Dom'].map(t=><View key={t} className="flex-1 items-center"><Texto estilo="detalhe" tom="suave">{t}</Texto></View>)}</View>
    <View className="flex-row flex-wrap">{Array.from({length:inicio},(_,i)=><View key={'v'+i} className="w-[14.2857%]"/>)}{dias.map(d=><Pressable key={d.dia} accessibilityRole="button" accessibilityLabel={d.dia+(d.futuro?' · futuro':d.marcadas?' · '+d.marcadas+' atividades marcadas':' · sem marcações de atividades')} accessibilityState={{selected:d.dia===selecionado,disabled:d.futuro||ocupado}} disabled={d.futuro||ocupado} onPress={()=>aoDia(d.dia)} className={'w-[14.2857%] min-h-toque items-center justify-center rounded-lg '+(d.dia===selecionado?'border border-primary':d.futuro?'opacity-50':'')}><Texto>{Number(d.dia.slice(-2))}</Texto>{d.marcadas?<View className="h-1.5 w-1.5 rounded-full bg-primary"/>:<View className="h-1.5"/>}</Pressable>)}</View><Texto estilo="detalhe" tom="suave">Ponto: há atividades marcadas. Sem ponto não significa falha. Toque em um dia passado ou hoje para consultar. Datas futuras não aceitam registro.</Texto></>}
  </View>;
}
function Historico({owner,plano,dia,nomes}:{owner:string;plano:string;dia:string;nomes:Record<string,string>}) {
  const [series,setSeries]=useState<SeriePlano[]>([]);
  const [serie,setSerie]=useState('');
  const [dias,setDias]=useState(30);
  const [janela,setJanela]=useState<'semana'|'mes'>('semana');
  const [detalhes,setDetalhes]=useState(false);
  const [verRegistros,setVerRegistros]=useState(false);
  const [entradas,setEntradas]=useState<{period_start:string;value:number}[]>([]);
  const [estado,setEstado]=useState('Carregando indicadores…');
  const [primeiro,setPrimeiro]=useState<{period_start:string;value:number}|null>(null);
  const [temVinculo,setTemVinculo]=useState(false);
  useEffect(()=>{let vivo=true;lerSeriesPlano(owner,plano).then(xs=>{if(vivo){setSeries(xs);setSerie(xs[0]?.id??'');setEstado(xs.length?'Carregando…':'Sem indicadores.');}}).catch(()=>{if(vivo){setEstado('Não foi possível carregar.');}});return()=>{vivo=false;};},[owner,plano]);
  useEffect(()=>{let vivo=true;if(!serie){return;}Promise.all([historicoPlano(owner,plano,serie,dia,90),primeiroRegistroPlano(owner,plano,serie),lerVinculosPlano(owner,plano)]).then(([xs,p,vs])=>{if(vivo){setEntradas(xs);const vinc=vs.some(v=>v.series_id===serie);setTemVinculo(vinc);setPrimeiro(vinc?(xs[0]??null):p);setEstado('');}}).catch(()=>{if(vivo){setEstado('Não foi possível carregar.');}});return()=>{vivo=false;};},[owner,plano,serie,dia]);
  const s=series.find(x=>x.id===serie),visiveis=entradas.filter(e=>e.period_start>=deslocarDiaPlano(dia,1-dias)&&e.period_start<=dia),r=resumoDoIndicador(visiveis);
  const comparacao=s?compararPeriodosPlano(entradas,dia,s.frequency==='weekly'?'weekly':'daily',janela):null;
  const fmtMedia=(n:number|null)=>n===null?'Sem observações':n.toLocaleString('pt-BR',{maximumFractionDigits:2})+' '+(s?.unit??'');
  const variacao=compararPrimeiroRegistro(primeiro,visiveis.at(-1)??null);
  return <View className="gap-3">
    <Texto estilo="titulo">Evolução</Texto>
    <Texto estilo="detalhe" tom="suave">Acompanhe seus registros ao longo do tempo.</Texto>
    <Fichas rotulo="Série" valor={serie} opcoes={series.map(x=>[x.id,(nomes[x.metric_id]??x.metric_id)+' · '+x.unit+(series.filter(y=>y.metric_id===x.metric_id).length>1?' · v'+x.introduced_revision:'')])} aoTocar={x=>{if(x!==serie){setSerie(x);setEntradas([]);setPrimeiro(null);setEstado('Carregando…');}}}/>
    <Fichas rotulo="Período" valor={dias} opcoes={[[7,'7 dias'],[14,'14 dias'],[30,'30 dias'],[90,'90 dias']]} aoTocar={n=>{setDias(n);}}/>
    {estado?<Texto tom="suave">{estado}</Texto>:<><View className="gap-3 rounded-2xl border border-border bg-card p-3"><Texto estilo="detalhe" tom="suave">{r.n} {r.n===1?'observação':'observações'} no período</Texto><View className="flex-row flex-wrap gap-4"><View className="flex-1"><Texto estilo="detalhe" tom="suave">Último registro</Texto><Texto estilo="titulo">{fmtMedia(r.ultimo)}</Texto></View><View className="flex-1"><Texto estilo="detalhe" tom="suave">Média</Texto><Texto estilo="titulo">{fmtMedia(r.media)}</Texto></View></View>{!r.n?<Texto estilo="detalhe" tom="suave">Ainda não há registros neste período.</Texto>:null}</View>
    {visiveis.length?<PrecoNoTempo key={serie+'-'+dias} pontos={visiveis.map(x=>({dia:x.period_start,v:x.value,rotulo:x.period_start+' · '+x.value+' '+(s?.unit??'')}))} fmt={v=>v.toLocaleString('pt-BR',{maximumFractionDigits:2})} rotulo="Evolução das observações registradas" neutro dica="Toque num ponto para ver o registro. A linha liga apenas observações existentes."/>:null}
    <Botao titulo={detalhes?'Recolher análise':'Ver análise detalhada'} tipo="texto" accessibilityState={{expanded:detalhes}} onPress={()=>setDetalhes(v=>!v)}/>
    {detalhes?<><Texto>Mínimo: {r.minimo??'—'} · Máximo: {r.maximo??'—'}</Texto>
    {temVinculo?<Texto estilo="detalhe" tom="suave">Inclui observações do hábito original enquanto houver acesso. Lacunas não são zero. Referência: primeira observação disponível nos últimos 90 dias.</Texto>:null}{primeiro?<Texto>{temVinculo?'Primeira observação na janela':'Primeiro registro da série'}: {primeiro.value} {s?.unit??''} · {primeiro.period_start}</Texto>:null}
    {variacao!==null?<Texto>Variação desde o primeiro registro: {variacao>0?'+':''}{variacao.toLocaleString('pt-BR',{maximumFractionDigits:2})} {s?.unit??''}</Texto>:null}
    <Texto estilo="detalhe" tom="suave">A referência é a primeira observação ainda registrada, não uma medição anterior ao plano. A variação não indica, sozinha, melhora ou piora.</Texto>
    {comparacao?<View className="gap-2 p-3 rounded-2xl border border-border"><Texto estilo="botao">Comparar períodos completos</Texto><Fichas rotulo="Intervalo da comparação" valor={janela} opcoes={[[ 'semana',s?.frequency==='weekly'?'1 semana':'7 dias'],['mes',s?.frequency==='weekly'?'4 semanas':'30 dias']]} aoTocar={setJanela}/>{[comparacao.atual,comparacao.anterior].map((q,i)=><View key={q.inicio}><Texto estilo="detalhe" tom="suave">{i===0?'Atual':'Anterior'} · {q.inicio} a {s?.frequency==='weekly'?deslocarDiaPlano(q.fim,6):q.fim}</Texto><Texto estilo="botao">{fmtMedia(q.media)}</Texto><Texto estilo="detalhe">{q.n} de {q.possiveis} períodos com observação</Texto></View>)}<Texto>Diferença das médias: {fmtMedia(comparacao.diferenca)}</Texto><Texto estilo="detalhe" tom="suave">Exclui a data de referência ou a semana em curso. Não indica melhora ou piora por si só.</Texto></View>:null}
    </>:null}
    {visiveis.length?<Botao titulo={verRegistros?'Recolher registros':'Ver registros ('+r.n+')'} tipo="texto" accessibilityState={{expanded:verRegistros}} onPress={()=>setVerRegistros(v=>!v)}/>:null}
    {verRegistros?visiveis.slice().reverse().map(x=><Texto key={x.period_start} estilo="detalhe">{x.period_start.split('-').reverse().join('/')} · {x.value} {s?.unit??''}</Texto>):null}</>}
  </View>;
}
export function AcompanharPlanoPessoal({owner,plano,aoEditar,aoVoltar,aoAtualizar,destinoInicial,aoRisco}:{
  owner:string;plano:PlanoSalvo;aoEditar:(r:RevisaoPlano,id?:string,origem?:DestinoPlano)=>void;aoVoltar:()=>void;aoAtualizar:()=>void;destinoInicial?:DestinoPlano;aoRisco?:(v:boolean)=>void;
}) {
  const {casaId}=useDados();
  const {g:rotina,cfg}=useRotina();
  const aviso=useAviso();
  const [ultima,setUltima]=useState<RevisaoPlano|null>(null);
  const [dia,setDia]=useState<DiaSalvo|null>(null);
  const [secao,setSecao]=useState<DestinoPlano['secao']>(destinoInicial?.secao??'dia');
  const [foco,setFoco]=useState(destinoInicial?.atividade);
  const [focoIndicador,setFocoIndicador]=useState(destinoInicial?.indicador);
  const [configIndicador,setConfigIndicador]=useState<string|null>(null);
  const [filtrosAvancados,setFiltrosAvancados]=useState(false);
  const [filtro,setFiltro]=useState<'todos'|'pendentes'|'favoritos'|'diarios'|'semanais'>(destinoInicial?.indicador?'todos':'pendentes');
  const [preferencias,setPreferencias]=useState<{version:number;ids:string[]}|null>(null);
  const [erroFavoritos,setErroFavoritos]=useState('');
  const [carregarFavoritos,setCarregarFavoritos]=useState(0);
  const [expandidas,setExpandidas]=useState<string[]>(destinoInicial?.atividade?[destinoInicial.atividade]:[]);
  const [menuAtividade,setMenuAtividade]=useState<string|null>(null);
  const [mostrarCalendario,setMostrarCalendario]=useState(false);
  const [filtroAtividade,setFiltroAtividade]=useState<'todas'|'pendentes'|'marcadas'|'puladas'>('pendentes');
  const [erro,setErro]=useState('');
  const [ocupado,setOcupado]=useState(false);
  const [tentativa,setTentativa]=useState<OperacaoPlano|OperacaoFavoritos|OperacaoVinculo|OperacaoExcecao|OperacaoLembretes|OperacaoPular|OperacaoComparar|OperacaoEscala|null>(null);
  const [desfazer,setDesfazer]=useState<OperacaoComparar|null>(null);
  useEffect(()=>{if(!desfazer){return;}const t=setTimeout(()=>setDesfazer(null),10000);return()=>clearTimeout(t);},[desfazer]);
  const [editandoDia,setEditandoDia]=useState<string|null>(destinoInicial?.editarDia?destinoInicial.atividade??null:null);
  const [lembretes,setLembretes]=useState<LembretesPlano|null>(null);
  const [escala,setEscala]=useState<EscalaVinculada|null>(null);
  const [estadoEscala,setEstadoEscala]=useState<'carregando'|'pronto'|'erro'>('carregando');
  const [erroLembretes,setErroLembretes]=useState(false);
  const [fontes,setFontes]=useState<FonteVinculo[]>([]);
  const [erroFontes,setErroFontes]=useState(false);
  const [escolha,setEscolha]=useState<Record<string,string>>({});
  const [contador,setContador]=useState(0);
  const [diaEscolhido,setDiaEscolhido]=useState<string|null>(destinoInicial?.dia??null);
  const [carregandoDia,setCarregandoDia]=useState(true);
  const [exportando,setExportando]=useState(false);
  const [confirmarExcluir,setConfirmarExcluir]=useState(false);
  const vivo=useRef(true);
  const trava=useRef(false);
  useEffect(()=>{aoRisco?.(ocupado||!!tentativa);return()=>aoRisco?.(false);},[ocupado,tentativa,aoRisco]);
  useEffect(()=>{vivo.current=true;return()=>{vivo.current=false;};},[]);
  useEffect(()=>{let atual=true;setCarregandoDia(true);lerUltimaRevisao(owner,plano).then(async u=>{const d=await lerDiaPlano(owner,plano,u,diaEscolhido??undefined);if(atual){setUltima(u);setDia(d);setErro('');setCarregandoDia(false);}}).catch(()=>{if(atual){setDia(null);setErro('Não foi possível carregar o plano.');setCarregandoDia(false);}});return()=>{atual=false;};},[owner,plano,contador,diaEscolhido,casaId]);
  useEffect(()=>{let atual=true;setPreferencias(null);setErroFavoritos('');lerFavoritosPlano(owner,plano.id).then(r=>{if(atual){setPreferencias(r);}}).catch(()=>{if(atual){setErroFavoritos('Não foi possível carregar os favoritos.');}});return()=>{atual=false;};},[owner,plano.id,carregarFavoritos]);
  useEffect(()=>{let atual=true;if(secao!=='indicadores'){return;}setFontes([]);setErroFontes(false);lerFontesVinculo(owner).then(xs=>{if(atual){setFontes(xs);}}).catch(()=>{if(atual){setErroFontes(true);}});return()=>{atual=false;};},[owner,secao,contador,casaId]);
  useEffect(()=>{let atual=true;setErroLembretes(false);setLembretes(null);lerLembretesPlano(owner,plano.id).then(v=>{if(atual){setLembretes(v);}}).catch(()=>{if(atual){setErroLembretes(true);}});return()=>{atual=false;};},[owner,plano.id,contador]);
  useEffect(()=>{let atual=true;if(secao!=='ajustes'){return;}setEstadoEscala('carregando');lerEscalaVinculada(owner,plano.id).then(v=>{if(atual){setEscala(v);setEstadoEscala('pronto');}}).catch(()=>{if(atual){setEstadoEscala('erro');}});return()=>{atual=false;};},[owner,plano.id,contador,secao]);
  const executar=async(op:OperacaoPlano|OperacaoFavoritos|OperacaoVinculo|OperacaoExcecao|OperacaoLembretes|OperacaoPular|OperacaoComparar|OperacaoEscala)=>{
    if(trava.current){return;}trava.current=true;setOcupado(true);setErro('');setDesfazer(null);
    try{
      const r=await enviarOperacaoPlano(op);if(!vivo.current){return;}
      if(r.estado==='incerta'){setTentativa(op);setErro(r.mensagem);return;}
      setTentativa(null);
      if(r.estado==='recusada'){setErro(r.mensagem);if('p_activity' in op||'p_checkin' in op||'p_before' in op||'p_mapping' in op){setEditandoDia(null);setContador(n=>n+1);}if('p_favorites' in op){setPreferencias(null);setCarregarFavoritos(n=>n+1);}return;}
      if('p_mapping' in op){
        const v=r.resultado;
        const estado=v&&typeof v==='object'&&!Array.isArray(v)?v.estado:null;
        if(estado==='atualizado'){aviso('Escala atualizada para os próximos dias.');aoAtualizar();return;}
        const msg=estado==='desvinculado'?'Escala desvinculada.':estado==='igual'?'Escala confirmada, sem alterações.':estado==='fonte-indisponivel'?'Rotina indisponível. A escala atual foi mantida.':estado==='aguardar-revisao'?'Há uma revisão futura. Tente novamente depois.':'Confira as correspondências da escala.';
        aviso(msg);setContador(n=>n+1);return;
      }
      if('p_favorites' in op){setPreferencias(null);setCarregarFavoritos(n=>n+1);return;}
      if('p_activity' in op){setEditandoDia(null);}
      if('p_action' in op&&(op.p_action==='status'||op.p_action==='delete')){aoAtualizar();return;}
      if('p_before' in op){setDesfazer(inversaComparar(op));}
      setContador(n=>n+1);
    }finally{trava.current=false;if(vivo.current){setOcupado(false);}}
  };
  const agir=(acao:string,revisao:number,payload:Json,antes?:boolean|number|null)=>{if(!tentativa&&!ocupado){if(antes!==undefined&&(acao==='activity'||acao==='record'||acao==='clear-record')){void executar(operacaoComparar(owner,plano.id,revisao,acao,payload,antes));}else{void executar(operacaoPlano(owner,plano.id,acao,revisao,payload));}}};
  const alternarFavorito=(id:string)=>{if(!preferencias||trava.current||tentativa||ocupado){return;}const ids=preferencias.ids.includes(id)?preferencias.ids.filter(x=>x!==id):[...preferencias.ids,id];if(ids.length>128){setErroFavoritos('Limite de 128 favoritos por plano. Remova um favorito antes de adicionar.');return;}setErroFavoritos('');void executar(operacaoFavoritos(owner,plano.id,preferencias.version,ids));};
  const baixar=async()=>{setExportando(true);setErro('');try{
    const arquivo=await exportarPlanosPessoais(owner,plano.id);
    const sessao=await supabase.auth.getSession();if(!vivo.current||sessao.data.session?.user.id!==owner){return;}
    const texto=JSON.stringify(arquivo,null,2),nome='homya-plano-historico.json';
    if(Platform.OS==='web'){const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([texto],{type:'application/json'}));a.download=nome;document.body.appendChild(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove();},1000);}
    else {await Share.share({title:nome,message:texto});}
  }catch{if(vivo.current){setErro('Não foi possível exportar o histórico completo.');}}finally{if(vivo.current){setExportando(false);}}};
  const p=dia?.revisao?.plano,rev=dia?.revisao?.revision;
  const prev=p&&dia&&rev!==undefined?projetarExcecoesPlano(p,dia.dia,rev,dia.excecoes):null;
  const pulada=(id:string)=>!!dia&&rev!==undefined&&atividadePuladaPlano(dia.excecoes,id,dia.dia,rev);
  const resumo=p&&dia?resumirDiaPlano(p,dia.dia,dia.atividades.map(a=>a.activity_id),dia.series,observacoesDiaPlano(dia),dia.excecoes.filter(x=>pulada(x.activity_id)).map(x=>x.activity_id)):null;
  const futuro=!!(dia&&ultima&&dia.dia>diaDoPlano(ultima.plano.timezone));
  const bloqueado=ocupado||carregandoDia||!!tentativa||plano.status!=='active'||futuro;
  const bloqueadoNavegar=ocupado||carregandoDia||!!tentativa;
  const checkIn=p&&dia?ordenarCheckInPlano(p,dia.dia,dia.series,observacoesDiaPlano(dia),preferencias?.ids??[],filtro).filter(x=>!focoIndicador||x.metrica.id===focoIndicador):[];
  const hojePlano=ultima?diaDoPlano(ultima.plano.timezone):null;
  return <View className="gap-4">
    <Botao titulo="Voltar aos planos" tipo="texto" disabled={ocupado||!!tentativa} onPress={aoVoltar}/>
    <Texto estilo="titulo">{plano.nome}</Texto>
    {desfazer&&!tentativa?<View className="flex-row items-center gap-2 rounded-xl bg-secondary p-2"><Texto estilo="detalhe" className="flex-1">Registro confirmado</Texto><Botao titulo="Desfazer" pequeno tipo="texto" disabled={ocupado} onPress={()=>void executar(desfazer)}/></View>:null}
    {plano.status!=='active'?<View className="gap-2"><Texto tom="suave" estilo="detalhe">{plano.status==='paused'?'Pausado':plano.status==='archived'?'Arquivado':'Rascunho'}</Texto>{plano.status==='paused'?<Botao titulo="Retomar programa" disabled={ocupado||!!tentativa} onPress={()=>agir('status',plano.current_revision,{from:'paused',to:'active'})}/>:null}</View>:null}
    {ultima?<>{secao==='ajustes'?<Botao titulo="Editar programa" tipo="contorno" disabled={ocupado||!!tentativa||plano.status==='archived'} onPress={()=>aoEditar(ultima,undefined,{secao,atividade:foco})}/>:null}
    <Fichas rotulo="Acompanhamento" valor={secao} opcoes={[[ 'dia','Hoje'],['indicadores','Check-in'],['hist','Evolução'],['ajustes','Gerenciar']]} aoTocar={setSecao}/>
    {secao==='dia'||secao==='indicadores'?<View className="gap-3">
      {dia?<View className="gap-2"><Texto estilo="detalhe">{futuro?'Prévia:':'Data dos registros:'} {dia.dia}</Texto><View className="flex-row flex-wrap gap-2"><Botao titulo="Dia anterior" pequeno tipo="contorno" disabled={bloqueadoNavegar} onPress={()=>{setCarregandoDia(true);setDiaEscolhido(deslocarDiaPlano(dia.dia,-1));}}/><Botao titulo="Hoje" pequeno tipo="contorno" disabled={bloqueadoNavegar} onPress={()=>{if(diaEscolhido!==null){setCarregandoDia(true);setDiaEscolhido(null);}}}/><Botao titulo="Próximo dia" pequeno tipo="contorno" disabled={bloqueadoNavegar||dia.dia>=diaDoPlano(ultima.plano.timezone)} onPress={()=>{setCarregandoDia(true);setDiaEscolhido(deslocarDiaPlano(dia.dia,1));}}/></View></View>:null}
      {dia?.revisao&&ultima.revision!==dia.revisao.revision?<Texto estilo="detalhe" tom="suave">A edição mais recente entra em vigor em {ultima.effective_on}.</Texto>:null}
      {carregandoDia?<Texto tom="suave">Carregando registros…</Texto>:prev?.estado==='previa'&&dia&&p&&rev!==undefined?<>
        <Texto estilo="titulo">Dia {prev.numeroDia} · {prev.tipo.name}</Texto>
        {prev.numeroDia===1?<Texto estilo="detalhe" tom="suave">Registre os valores de hoje para ter uma referência inicial. Deixe em branco o que não mediu.</Texto>:null}
        {prev.fases.map(f=><Texto key={f.id} tom="suave">{f.name}</Texto>)}
        {p.recoveryMode?<Texto estilo="detalhe" tom="suave">Sem cobrança por sequência, pontos ou atrasos. Registre apenas o que fizer sentido.</Texto>:null}
        {secao==='dia'?<>
        {futuro?<Texto tom="suave" estilo="detalhe">Prévia de um dia futuro. Os registros ficam disponíveis quando o dia chegar.</Texto>:null}
        {resumo&&!futuro?<View className="gap-2 rounded-2xl border border-border bg-card p-3">{resumo.atividades?<Texto estilo="botao">{resumo.feitas} de {resumo.atividades} atividades concluídas</Texto>:<Texto estilo="botao">Sem atividades de marcação previstas</Texto>}{resumo.indicadores?<><Texto estilo="detalhe" tom="suave">{resumo.registrados} de {resumo.indicadores} indicadores diários registrados</Texto><Botao titulo="Abrir check-in" tipo="contorno" pequeno onPress={()=>setSecao('indicadores')}/></>:null}</View>:null}
        <Fichas rotulo="Filtrar atividades" valor={filtroAtividade} opcoes={[[ 'todas','Todas'],['pendentes','Pendentes'],['marcadas','Concluídas'],['puladas','Puladas']]} aoTocar={v=>{setFoco(undefined);setFiltroAtividade(v);}}/>
        {foco?<><Botao titulo="Ver todas as atividades" tipo="texto" onPress={()=>setFoco(undefined)}/>{!focoAtividadePlano(prev.atividades,foco).encontrada?<Texto tom="suave">Esta atividade não está prevista neste dia.</Texto>:null}</>:null}
        {focoAtividadePlano(prev.atividades,foco).itens.filter(a=>filtroAtividade==='todas'||!!foco||(filtroAtividade==='puladas'?pulada(a.id):!pulada(a.id)&&(filtroAtividade==='pendentes'?!dia.atividades.some(x=>x.activity_id===a.id):a.recordMode==='done'&&dia.atividades.some(x=>x.activity_id===a.id)))).sort((a,b)=>(a.time??'99:99').localeCompare(b.time??'99:99')).map(a=><View key={a.id} className="gap-2 p-3 rounded-2xl border border-border bg-card">
          <View className="flex-row items-center gap-2">
            {a.recordMode==='done'?<Pressable accessibilityRole="checkbox" accessibilityLabel={'Concluir '+a.name} accessibilityState={{checked:dia.atividades.some(x=>x.activity_id===a.id),disabled:bloqueado||pulada(a.id)}} disabled={bloqueado||pulada(a.id)} className="h-11 w-11 items-center justify-center" onPress={()=>agir('activity',rev,{activity:a.id,day:dia.dia,done:!dia.atividades.some(x=>x.activity_id===a.id)},dia.atividades.some(x=>x.activity_id===a.id))}><View className={dia.atividades.some(x=>x.activity_id===a.id)?'h-6 w-6 rounded-full border-2 border-primary bg-primary items-center justify-center':'h-6 w-6 rounded-full border-2 border-input'}>{dia.atividades.some(x=>x.activity_id===a.id)?<Icone icone={Check} tamanho={14} cor="primary-foreground"/>:null}</View></Pressable>:null}
            <View className="flex-1"><Texto estilo="detalhe" tom="suave">{a.time??'A qualquer hora'}{a.durationMinutes?' · '+a.durationMinutes+' min':''}{pulada(a.id)?' · Pulada':a.optional?' · Opcional':''}</Texto><Texto estilo="botao">{a.name}</Texto></View>
            <Pressable accessibilityRole="button" accessibilityLabel={'Opções de '+a.name} accessibilityState={{expanded:menuAtividade===a.id}} className="h-11 w-11 items-center justify-center" onPress={()=>setMenuAtividade(v=>v===a.id?null:a.id)}><Icone icone={Ellipsis} tamanho={20} cor="muted-foreground"/></Pressable>
          </View>
          {a.recordMode==='done'&&dia.dia===hojePlano&&!dia.atividades.some(x=>x.activity_id===a.id)&&(pulada(a.id)||menuAtividade===a.id)?<Botao titulo={pulada(a.id)?'Restaurar atividade':'Pular hoje'} pequeno tipo="texto" disabled={bloqueado} onPress={()=>void executar(operacaoPular(owner,plano.id,rev,dia.dia,a.id,dia.excecoes.find(x=>x.activity_id===a.id)?.version??0,!pulada(a.id)))}/>:null}
          {menuAtividade===a.id&&!pulada(a.id)&&dia.dia===hojePlano&&plano.status==='active'?<Botao titulo="Alterar somente hoje" pequeno tipo="contorno" disabled={bloqueado} onPress={()=>setEditandoDia(a.id)}/>:null}
          {dia.excecoes.some(x=>x.activity_id===a.id&&x.active&&x.revision===rev)?<Texto estilo="detalhe" tom="suave">Horário/duração ajustados neste dia.</Texto>:null}
          {editandoDia===a.id&&!pulada(a.id)&&dia.dia===hojePlano&&p.activities.some(x=>x.id===a.id)?<EditarSomenteHoje key={dia.dia+':'+a.id+':'+contador} atividade={a} dia={dia.dia} fuso={p.timezone} original={p.activities.find(x=>x.id===a.id)!} excecao={dia.excecoes.find(x=>x.activity_id===a.id)} ocupado={bloqueado} aoCancelar={()=>setEditandoDia(null)} aoSalvar={(h,m)=>void executar(operacaoExcecao(owner,plano.id,rev,dia.dia,a.id,dia.excecoes.find(x=>x.activity_id===a.id)?.version??0,true,h,m))} aoRestaurar={()=>void executar(operacaoExcecao(owner,plano.id,rev,dia.dia,a.id,dia.excecoes.find(x=>x.activity_id===a.id)?.version??0,false,null,null))}/>:null}
          {menuAtividade===a.id?<Botao titulo="Editar programação" accessibilityLabel={'Editar '+a.name} pequeno tipo="texto" disabled={ocupado||!!tentativa||plano.status==='archived'} onPress={()=>aoEditar(ultima,a.id,{secao:'dia',atividade:foco??a.id})}/>:null}
          {a.instructions?<><Botao titulo={expandidas.includes(a.id)?'Recolher instruções':'Ver instruções'} pequeno tipo="texto" accessibilityState={{expanded:expandidas.includes(a.id)}} onPress={()=>setExpandidas(xs=>xs.includes(a.id)?xs.filter(x=>x!==a.id):[...xs,a.id])}/>{expandidas.includes(a.id)?<Texto>{a.instructions}</Texto>:null}</>:null}
          {a.recordMode==='done'?null:a.recordMode==='link'?<Texto estilo="detalhe" tom="suave">Use o hábito original para registrar. Indicadores compatíveis podem ser vinculados no check-in.</Texto>:a.metricId?<Botao titulo="Abrir check-in" tipo="texto" pequeno disabled={bloqueado} onPress={()=>{setFocoIndicador(a.metricId??undefined);setFiltro('todos');setSecao('indicadores');}}/>:null}
        </View>)}
        {prev.condicionadas.map(a=><View key={a.id} className="p-3 rounded-2xl border border-border"><Texto>{a.name}</Texto><Texto estilo="detalhe" tom="suave">Condicionada à liberação prévia. Não é possível marcar aqui.</Texto></View>)}
        </>:<><Texto estilo="titulo">Check-in</Texto>{focoIndicador?<Botao titulo="Ver todos os indicadores" tipo="texto" pequeno onPress={()=>{setFocoIndicador(undefined);setFiltro('todos');}}/>:null}<Texto estilo="detalhe" tom="suave">Registre apenas o que mediu.</Texto>{erroFontes?<Texto tom="suave">Não foi possível listar hábitos privados. Atualize para tentar novamente.</Texto>:null}<Fichas rotulo="Filtrar indicadores" valor={filtro} opcoes={[[ 'pendentes','Sem registro'],['todos','Todos'],['favoritos','Favoritos']]} aoTocar={v=>{setFocoIndicador(undefined);setFiltro(v);}}/><Botao titulo={filtrosAvancados?'Recolher filtros':'Mais filtros'} tipo="texto" pequeno accessibilityState={{expanded:filtrosAvancados}} onPress={()=>{if(filtrosAvancados&&(filtro==='diarios'||filtro==='semanais')){setFiltro('todos');}setFiltrosAvancados(v=>!v);}}/>{filtrosAvancados?<Fichas rotulo="Frequência dos indicadores" valor={filtro} opcoes={[[ 'diarios','Diários'],['semanais','Semanais']]} aoTocar={v=>{setFocoIndicador(undefined);setFiltro(v);}}/>:null}
        {erroFavoritos?<><Texto tom="suave">{erroFavoritos}</Texto><Botao titulo="Recarregar favoritos" pequeno tipo="texto" disabled={ocupado||!!tentativa} onPress={()=>setCarregarFavoritos(n=>n+1)}/></>:!preferencias?<Texto tom="suave">Carregando favoritos…</Texto>:null}{!checkIn.length?<Texto tom="suave">Nenhum indicador nesta visão. Veja Todos para consultar os registros.</Texto>:null}{checkIn.map(({serie:s,metrica:m,favorito})=>{const e=dia.registros.find(x=>x.series_id===s.id&&x.period_start===periodoDoIndicador(dia.dia,s.frequency));const v=dia.vinculados.find(x=>x.series_id===s.id);const aberto=dia.vinculos.find(x=>x.series_id===s.id&&x.ends_before===null);const elegiveis=fontes.filter(x=>fonteCompativelPlano(s,x.kind));const opcoes=<Pressable accessibilityRole="button" accessibilityLabel={'Opções de '+m.name} accessibilityState={{expanded:configIndicador===s.id}} className="h-11 w-11 items-center justify-center" onPress={()=>setConfigIndicador(v=>v===s.id?null:s.id)}><Icone icone={Ellipsis} tamanho={20} cor="muted-foreground"/></Pressable>;return <View key={s.id} className="gap-1">{configIndicador===s.id?<Botao titulo={favorito?'Remover dos favoritos':'Favoritar indicador'} accessibilityLabel={(favorito?'Remover dos favoritos: ':'Favoritar: ')+m.name} tipo="texto" pequeno disabled={!preferencias||ocupado||!!tentativa} onPress={()=>alternarFavorito(s.id)}/>:null}{v?<View className="gap-2 rounded-2xl border border-border bg-card p-3"><View className="flex-row items-center gap-2"><Texto estilo="botao" className="flex-1">{m.name}</Texto>{opcoes}</View><Texto>{v.estado==='registrado'&&v.valor!==null?v.valor+' '+s.unit:v.estado==='sem-registro'?'Sem registro no hábito':v.estado==='indisponivel'?'Fonte indisponível nesta casa':'Registro incompatível'}</Texto><Texto estilo="detalhe" tom="suave">Vinculado ao hábito original. Registre por lá; o plano não copia valores.</Texto></View>:<Valor key={s.id+'-'+dia.dia+'-'+contador} metrica={m} serie={s} owner={owner} contexto={{plano:plano.id,serie:s.id,revisao:rev,dia:dia.dia,fuso:p.timezone}} opcoes={opcoes} valor={e?.value??null} ocupado={bloqueado} aoSalvar={value=>agir('record',rev,{series:s.id,day:dia.dia,value},e?.value??null)} aoLimpar={()=>agir('clear-record',rev,{series:s.id,day:dia.dia},e?.value??null)}/>}{configIndicador===s.id&&dia.dia===hojePlano&&ultima?<View className="gap-2 rounded-2xl border border-border p-2">{aberto?<><Texto estilo="detalhe">Vínculo a partir de {aberto.starts_on} · {aberto.timezone}</Texto><Botao titulo="Desvincular a partir de amanhã" pequeno tipo="contorno" disabled={ocupado||!!tentativa} onPress={()=>void executar(operacaoVinculo(owner,plano.id,s.id,null,ultima.revision,aberto.id,aberto.timezone))}/></>:elegiveis.length?<><Texto estilo="detalhe" tom="suave">Vincular a partir de amanhã; usa a data civil do plano ({p.timezone}), sem converter datas anteriores. Treino conta dias com registro, não conclusão.</Texto><Fichas rotulo={'Hábito para '+m.name} valor={escolha[s.id]??''} opcoes={elegiveis.map(x=>[x.id,x.title])} aoTocar={id=>setEscolha(xs=>({...xs,[s.id]:id}))}/><Botao titulo="Confirmar vínculo" pequeno tipo="contorno" disabled={bloqueado||!elegiveis.some(x=>x.id===escolha[s.id])} onPress={()=>void executar(operacaoVinculo(owner,plano.id,s.id,escolha[s.id],ultima.revision,null,p.timezone))}/></>:null}</View>:null}</View>;})}{p.checkInFrequency==='off'?<Texto tom="suave">Check-in de escalas desativado. Os demais indicadores continuam disponíveis.</Texto>:null}<Botao titulo="Ver atividades" tipo="texto" onPress={()=>setSecao('dia')}/></>}

      </>:<Texto tom="suave">Não há atividades previstas para hoje.</Texto>}
    </View>:null}
    {secao==='hist'&&hojePlano?<><Historico key={owner+':'+plano.id+':'+casaId+':'+(dia?.dia??hojePlano)} owner={owner} plano={plano.id} dia={dia?.dia??hojePlano} nomes={Object.fromEntries((p?.metrics??ultima?.plano.metrics??[]).map(m=>[m.id,m.name]))}/><Botao titulo={mostrarCalendario?'Recolher calendário':'Ver calendário de atividades'} tipo="texto" accessibilityState={{expanded:mostrarCalendario}} onPress={()=>setMostrarCalendario(v=>!v)}/>{mostrarCalendario?<Calendario owner={owner} plano={plano.id} hoje={hojePlano} selecionado={dia?.dia??hojePlano} ocupado={ocupado||!!tentativa} aoDia={d=>{if(d!==dia?.dia){setCarregandoDia(true);setDiaEscolhido(d);}setFoco(undefined);setFocoIndicador(undefined);setSecao('dia');}}/>:null}</>:null}
    {secao==='ajustes'?<View className="gap-3">
      {estadoEscala==='pronto'?<VincularEscalaPrograma plano={ultima.plano} fonte={rotina&&cfg?{id:rotina.id,cfg}:null} vinculo={escala} ocupado={ocupado||!!tentativa} ativo={plano.status==='active'} aoVincular={(id,mapa)=>void executar(operacaoEscala(owner,plano.id,ultima.revision,escala?.version??0,'link',id,mapa))} aoAtualizar={()=>void executar(operacaoEscala(owner,plano.id,ultima.revision,escala?.version??0,'sync'))} aoDesvincular={()=>void executar(operacaoEscala(owner,plano.id,ultima.revision,escala?.version??0,'unlink'))}/>:<Texto tom="suave">{estadoEscala==='erro'?'Não foi possível carregar o vínculo. Atualize.':'Carregando escala vinculada…'}</Texto>}
      {lembretes?<PreferenciasLembrete key={lembretes.version} valor={lembretes} ocupado={ocupado||!!tentativa||plano.status!=='active'} frequencia={ultima.plano.checkInFrequency} aoSalvar={(atividades,checkin)=>void executar(operacaoLembretes(owner,plano.id,lembretes.version,atividades,checkin))}/>:<Texto tom="suave">{erroLembretes?'Não foi possível carregar lembretes. Atualize.':'Carregando lembretes…'}</Texto>}
      {dia?.vinculos.filter(v=>v.ends_before===null).map(v=><View key={v.id} className="gap-2 rounded-2xl border border-border p-3"><Texto estilo="botao">{p?.metrics.find(m=>m.id===dia.series.find(s=>s.id===v.series_id)?.metric_id)?.name??'Indicador de revisão anterior'}</Texto><Texto estilo="detalhe" tom="suave">Vínculo {v.source_kind} · desde {v.starts_on}. Encerrar não remove registros anteriores.</Texto><Botao titulo="Desvincular a partir de amanhã" tipo="contorno" pequeno disabled={ocupado||carregandoDia||!!tentativa} onPress={()=>void executar(operacaoVinculo(owner,plano.id,v.series_id,null,ultima.revision,v.id,v.timezone))}/></View>)}
      <Botao titulo="Exportar histórico privado" tipo="contorno" enviando={exportando} disabled={ocupado||!!tentativa} onPress={()=>void baixar()}/><Texto estilo="detalhe" tom="suave">O arquivo contém dados pessoais. Guarde-o em local seguro. Valores vinculados permanecem nos hábitos originais.</Texto>
      {plano.status!=='archived'?<Botao titulo={plano.status==='paused'?'Retomar':'Pausar'} tipo="contorno" disabled={ocupado||!!tentativa} onPress={()=>agir('status',plano.current_revision,{from:plano.status,to:plano.status==='paused'?'active':'paused'})}/>:null}
      {plano.status!=='archived'?<Botao titulo="Arquivar" tipo="contorno" disabled={ocupado||!!tentativa} onPress={()=>agir('status',plano.current_revision,{from:plano.status,to:'archived'})}/>:<Botao titulo="Reativar" tipo="contorno" disabled={ocupado||!!tentativa} onPress={()=>agir('status',plano.current_revision,{from:'archived',to:'active'})}/>}
      {confirmarExcluir?<><Texto tom="atencao">A exclusão remove o plano e todo o histórico, sem possibilidade de desfazer.</Texto><Botao titulo="Cancelar" tipo="contorno" onPress={()=>setConfirmarExcluir(false)}/><Botao titulo="Excluir definitivamente" tipo="perigo" disabled={ocupado||!!tentativa} onPress={()=>agir('delete',plano.current_revision,{confirm:true})}/></>:<Botao titulo="Excluir plano" tipo="perigo" disabled={ocupado||!!tentativa} onPress={()=>setConfirmarExcluir(true)}/>}
    </View>:null}</>:<Texto tom="suave">Carregando…</Texto>}
    {erro?<Texto tom="atrasado" accessibilityLiveRegion="polite">{erro}</Texto>:null}
    {tentativa?<Botao titulo="Repetir mesma operação" enviando={ocupado} onPress={()=>void executar(tentativa)}/>:<Botao titulo="Atualizar" tipo="texto" disabled={ocupado} onPress={()=>{setContador(n=>n+1);setCarregarFavoritos(n=>n+1);}}/>}
  </View>;
}
