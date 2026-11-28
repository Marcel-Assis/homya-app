/* Editor v1. Importação validada, gravação privada confirmada. Não agenda
   notificações sem ativação explícita do plano, nem libera atividades condicionadas automaticamente. */
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Platform, Pressable, View } from 'react-native';
import * as Clipboard from 'expo-clipboard';
import { Botao, Campo, Fichas, Grupo, Janela, LinhaChave, Texto } from '@/components/ui';
import { ErroPlano, LIMITE_PLANO_BYTES, lerPlanoPessoal, validarRascunhoPlano, preverDiaPlano, focoAtividadePlano, type DestinoPlano, type PlanoPessoalV1 } from '@/dados/regras/planosPessoais';
import { criarRascunhoPrograma, copiarEscalaPrograma, atualizarEscalaPrograma, MODELOS_PROGRAMAS } from '@/dados/regras/modelosProgramas';
import { useRotina } from '@/dados/rotina';
import { diaDoPlano, deslocarDiaPlano } from '@/dados/regras/planosPessoais';
import { novoIdLocal } from '@/dados/regras/rotina';
import { novoId } from '@/dados/fila';
import { useSessao } from '@/dados/sessao';
import { useTela } from '@/dados/telas';
import { listarPlanosPessoais, operacaoPlano, enviarOperacaoPlano, type PlanoSalvo, type RevisaoPlano, type OperacaoPlano } from '@/dados/planosPessoais';
import type { Json } from '@/dados/banco.tipos';
import { AcompanharPlanoPessoal } from './AcompanharPlanoPessoal';

type Plano = PlanoPessoalV1;
type Atividade = Plano['activities'][number];
type Metrica = Plano['metrics'][number];
type Fase = Plano['phases'][number];
type TipoDia = Plano['dayTypes'][number];
type Nomeado = { id: string; name: string };

function idNovo(prefixo: string, itens: Nomeado[]) {
  let id = prefixo + '-' + novoIdLocal();
  while (itens.some(x => x.id === id)) id = prefixo + '-' + novoIdLocal();
  return id;
}
function novoPlano(): Plano {
  const dia = { id: 'dia-' + novoIdLocal(), name: 'Meu dia' };
  const timezone=Intl.DateTimeFormat().resolvedOptions().timeZone||'America/Sao_Paulo';
  const hoje=diaDoPlano(timezone);
  return { id: 'plano-' + novoIdLocal(), name: 'Meu plano', description: '', durationDays: null, startDate: hoje,
    timezone, recoveryMode: true, dayTypes: [dia], cycle: [dia.id], cycleAnchorDate: hoje,
    phases: [], activities: [], metrics: [], checkInFrequency: 'weekly' };
}
function Numero({ rotulo, valor, aoMudar, opcional = false }: {
  rotulo: string; valor: number | null; aoMudar: (v: number | null) => void; opcional?: boolean;
}) {
  const [texto, setTexto] = useState(valor === null || !Number.isFinite(valor) ? '' : String(valor));
  return <Campo rotulo={rotulo} value={texto} keyboardType="decimal-pad" dica={opcional ? 'Em branco = sem valor' : undefined}
    onChangeText={v => { setTexto(v); aoMudar(v.trim() === '' ? opcional ? null : NaN : Number(v.replace(',', '.'))); }} />;
}
function Opcoes<T extends string>({ rotulo, valor, opcoes, aoMudar }: {
  rotulo: string; valor: T; opcoes: [T, string][]; aoMudar: (v: T) => void;
}) {
  return <View className="mb-4"><Texto estilo="rotulo" tom="suave" className="mb-2 ml-2 normal-case">{rotulo}</Texto>
    <Fichas rotulo={rotulo} opcoes={opcoes} valor={valor} aoTocar={aoMudar} /></View>;
}
function mover<T>(xs: T[], i: number, delta: number): T[] {
  const j = i + delta;
  if (j < 0 || j >= xs.length) return xs;
  const ys = [...xs]; [ys[i], ys[j]] = [ys[j], ys[i]]; return ys;
}
function Colecao<T extends Nomeado>({ titulo, itens, aoMudar, novo, campos, foco }: {
  titulo: string; itens: T[]; aoMudar: (xs: T[]) => void; novo: () => T; campos: (x: T, editar: (p: Partial<T>) => void) => ReactNode; foco?:string;
}) {
  const [aberto, setAberto] = useState<string | null>(foco??null);
  const [somente,setSomente]=useState(!!foco);
  const selecao=focoAtividadePlano(itens,somente?foco:undefined);
  return <View className="gap-3">
    <Texto estilo="titulo">{titulo} · {itens.length}</Texto>
    {somente?<Botao titulo="Ver todas as atividades" tipo="texto" onPress={()=>setSomente(false)}/>:null}
    {!selecao.encontrada?<Texto tom="suave">A atividade não existe na revisão mais recente.</Texto>:null}
    {selecao.itens.map(x => {const i=itens.findIndex(y=>y.id===x.id);return <View key={x.id} className="gap-2 rounded-2xl border border-border bg-card p-3">
      <Botao titulo={x.name || 'Sem nome'} tipo="texto" onPress={() => setAberto(aberto === x.id ? null : x.id)} accessibilityState={{ expanded: aberto === x.id }} />
      {aberto === x.id ? <>
        <Campo rotulo="Nome" value={x.name} onChangeText={name => aoMudar(itens.map(y => y.id === x.id ? { ...y, name } : y))} />
        {campos(x, p => aoMudar(itens.map(y => y.id === x.id ? { ...y, ...p, id: y.id } : y)))}
        <View className="flex-row flex-wrap gap-2">
          <Botao titulo="Subir" tipo="contorno" pequeno disabled={i === 0} onPress={() => aoMudar(mover(itens, i, -1))} />
          <Botao titulo="Descer" tipo="contorno" pequeno disabled={i === itens.length - 1} onPress={() => aoMudar(mover(itens, i, 1))} />
          <Botao titulo="Remover do rascunho" tipo="perigo" pequeno onPress={() => { aoMudar(itens.filter(y => y.id !== x.id)); setAberto(null); }} />
        </View>
      </> : null}
    </View>;})}
    <Botao titulo="Adicionar" tipo="contorno" onPress={() => { const x = novo(); setSomente(false);aoMudar([...itens, x]); setAberto(x.id); }} />
  </View>;
}
function Referencias({ a, editar }: { a: Atividade; editar: (p: Partial<Atividade>) => void }) {
  return <View className="gap-2">
    <Texto estilo="rotulo">Referências</Texto>
    {a.references.map((r, i) => <View key={i}>
      <Campo rotulo={'Título da referência ' + (i + 1)} value={r.title} onChangeText={title => editar({ references: a.references.map((x, j) => j === i ? { ...x, title } : x) })} />
      <Campo rotulo="Endereço HTTPS" value={r.url} autoCapitalize="none" onChangeText={url => editar({ references: a.references.map((x, j) => j === i ? { ...x, url } : x) })} />
      <Botao titulo="Remover referência" tipo="texto" onPress={() => editar({ references: a.references.filter((_, j) => j !== i) })} />
    </View>)}
    <Botao titulo="Adicionar referência" tipo="contorno" onPress={() => editar({ references: [...a.references, { title: '', url: '' }] })} />
  </View>;
}
function CamposAtividade({ a, plano, editar }: { a: Atividade; plano: Plano; editar: (p: Partial<Atividade>) => void }) {
  return <>
    <Opcoes rotulo="Horário" valor={a.time===null?'livre':'fixo'} opcoes={[[ 'fixo','Hora fixa'],['livre','A qualquer hora']]} aoMudar={v=>editar({time:v==='livre'?null:a.time??'08:00'})}/>
    {a.time!==null?<Campo rotulo="Horário (HH:mm)" value={a.time} onChangeText={time=>editar({time})}/>:<Texto estilo="detalhe" tom="suave">A atividade fica no plano, sem horário nem atraso.</Texto>}
    <Botao titulo="Somente no primeiro dia do intervalo" tipo="contorno" pequeno onPress={()=>editar({toDay:a.fromDay})}/>
    <Numero rotulo="Duração (minutos)" valor={a.durationMinutes} opcional aoMudar={durationMinutes => editar({ durationMinutes })} />
    <Texto estilo="detalhe" tom="suave">Tipos de dia (nenhum selecionado = todos)</Texto>
    <Fichas rotulo="Tipos de dia" opcoes={plano.dayTypes.map(t => [t.id, t.name])} valores={a.dayTypeIds} aoTocar={id => editar({ dayTypeIds: a.dayTypeIds.includes(id) ? a.dayTypeIds.filter(x => x !== id) : [...a.dayTypeIds, id] })} />
    <Numero rotulo="A partir do dia" valor={a.fromDay} aoMudar={v => editar({ fromDay: v ?? NaN })} />
    <Numero rotulo="Até o dia" valor={a.toDay} opcional aoMudar={toDay => editar({ toDay })} />
    <Campo rotulo="Instruções" value={a.instructions} multiline className="rounded-2xl min-h-[100px]" onChangeText={instructions => editar({ instructions })} />
    <Opcoes rotulo="Registro" valor={a.recordMode} opcoes={[['none','Nenhum'],['done','Feito'],['quantity','Quantidade'],['minutes','Minutos'],['link','Vínculo']]} aoMudar={recordMode => editar({ recordMode })} />
    <Opcoes rotulo="Indicador vinculado" valor={a.metricId ?? ''} opcoes={[['','Nenhum'], ...plano.metrics.map(m => [m.id, m.name] as [string,string])]} aoMudar={v => editar({ metricId: v || null })} />
    <Numero rotulo="Meta" valor={a.target} opcional aoMudar={target => editar({ target })} />
    <Campo rotulo="Unidade" value={a.unit ?? ''} onChangeText={v => editar({ unit: v || null })} />
    <Grupo><LinhaChave titulo="Opcional" ligado={a.optional} aoMudar={optional => editar({ optional })} />
      <LinhaChave titulo="Requer liberação prévia" ligado={a.requiresClearance} aoMudar={requiresClearance => editar({ requiresClearance })} />
      <LinhaChave titulo="Lembrete no horário da atividade" ligado={a.reminder} aoMudar={reminder => editar({ reminder })} /></Grupo>
    <Referencias a={a} editar={editar} />
  </>;
}
function CamposMetrica({ m, editar }: { m: Metrica; editar: (p: Partial<Metrica>) => void }) {
  return <>
    <Opcoes rotulo="Tipo" valor={m.kind} opcoes={[['rating','Escala'],['quantity','Quantidade'],['duration','Duração'],['count','Contagem']]} aoMudar={kind => editar({ kind })} />
    <Campo rotulo="Unidade" value={m.unit} onChangeText={unit => editar({ unit })} />
    <Numero rotulo="Mínimo" valor={m.min} aoMudar={v => editar({ min: v ?? NaN })} />
    <Numero rotulo="Máximo" valor={m.max} opcional aoMudar={max => editar({ max })} />
    <Numero rotulo="Meta" valor={m.target} opcional aoMudar={target => editar({ target })} />
    <Campo rotulo="Significado do mínimo" value={m.lowLabel} onChangeText={lowLabel => editar({ lowLabel })} />
    <Campo rotulo="Significado do máximo" value={m.highLabel} onChangeText={highLabel => editar({ highLabel })} />
    <Opcoes rotulo="Direção" valor={m.direction} opcoes={[['higher','Maior'],['lower','Menor'],['neutral','Neutra']]} aoMudar={direction => editar({ direction })} />
    <Opcoes rotulo="Frequência" valor={m.frequency} opcoes={[['daily','Diária'],['weekly','Semanal']]} aoMudar={frequency => editar({ frequency })} />
  </>;
}
/* Seletor civil, sem conversão pelo fuso do aparelho. */
function DataPrograma({valor,hoje,aoMudar,ocupado}:{valor:string|null;hoje:string;aoMudar:(d:string)=>void;ocupado:boolean}){
  const [mes,setMes]=useState((valor??hoje).slice(0,7)+'-01');
  const mover=(n:number)=>{const d=new Date(mes+'T00:00:00Z');d.setUTCMonth(d.getUTCMonth()+n);setMes(d.toISOString().slice(0,10));};
  const proximo=new Date(mes+'T00:00:00Z');proximo.setUTCMonth(proximo.getUTCMonth()+1);
  const total=Math.round((proximo.getTime()-Date.parse(mes+'T00:00:00Z'))/86400000);
  const inicio=(new Date(mes+'T00:00:00Z').getUTCDay()+6)%7;
  return <View className="gap-2 rounded-2xl border border-border p-2">
    <View className="flex-row items-center justify-between gap-2"><Botao titulo="Anterior" pequeno tipo="texto" disabled={ocupado||mes<=hoje.slice(0,7)+'-01'} onPress={()=>mover(-1)}/><Texto estilo="botao">{new Intl.DateTimeFormat('pt-BR',{month:'long',year:'numeric',timeZone:'UTC'}).format(new Date(mes+'T00:00:00Z'))}</Texto><Botao titulo="Próximo" pequeno tipo="texto" disabled={ocupado} onPress={()=>mover(1)}/></View>
    <View className="flex-row">{['Seg','Ter','Qua','Qui','Sex','Sáb','Dom'].map(x=><View key={x} className="flex-1 items-center"><Texto estilo="detalhe" tom="suave">{x}</Texto></View>)}</View>
    <View className="flex-row flex-wrap">{Array.from({length:inicio},(_,i)=><View key={'v'+i} className="w-[14.2857%]"/>)}{Array.from({length:total},(_,i)=>{const d=deslocarDiaPlano(mes,i);return <Pressable key={d} accessibilityRole="button" accessibilityLabel={d.split('-').reverse().join('/')} accessibilityState={{selected:d===valor,disabled:ocupado||d<hoje}} disabled={ocupado||d<hoje} onPress={()=>aoMudar(d)} className={'w-[14.2857%] min-h-toque items-center justify-center rounded-lg '+(d===valor?'border-2 border-primary':d<hoje?'opacity-40':'')}><Texto>{i+1}</Texto></Pressable>;})}</View>
  </View>;
}
/* Configuração inicial sem exigir conhecimento do contrato técnico. */
function GuiaPrograma({p,editar,aoAvancado,aoSalvar,ocupado}:{p:Plano;editar:(v:Partial<Plano>)=>void;aoAvancado:()=>void;aoSalvar:()=>void;ocupado:boolean}){
  const [etapa,setEtapa]=useState(0);
  const {cfg}=useRotina();
  const [dataManual,setDataManual]=useState(false);
  const [escalaCopiada,setEscalaCopiada]=useState(false);
  const [avisoEscala,setAvisoEscala]=useState('');
  const hoje=diaDoPlano(p.timezone);
  const mudarInicio=(v:string)=>{editar({startDate:v||null,cycleAnchorDate:v||null,dayTypes:[{id:'dia',name:'Meu dia'}],cycle:['dia'],activities:p.activities.map(a=>({...a,dayTypeIds:[]}))});setRemovidas(xs=>xs.map(a=>({...a,dayTypeIds:[]})));setEscalaCopiada(false);setAvisoEscala('');};
  const [removidas,setRemovidas]=useState<Atividade[]>([]);
  const [metricasRemovidas,setMetricasRemovidas]=useState<Metrica[]>([]);
  const alternarAtividade=(a:Atividade)=>{if(p.activities.some(x=>x.id===a.id)){setRemovidas(xs=>[...xs,a]);editar({activities:p.activities.filter(x=>x.id!==a.id)});}else{setRemovidas(xs=>xs.filter(x=>x.id!==a.id));editar({activities:[...p.activities,a]});}};
  const alternarMetrica=(m:Metrica)=>{if(p.activities.some(a=>a.metricId===m.id)){return;}if(p.metrics.some(x=>x.id===m.id)){setMetricasRemovidas(xs=>[...xs,m]);editar({metrics:p.metrics.filter(x=>x.id!==m.id)});}else{setMetricasRemovidas(xs=>xs.filter(x=>x.id!==m.id));editar({metrics:[...p.metrics,m]});}};
  return <View className="gap-4">
    <Texto estilo="detalhe" tom="suave">Passo {etapa+1} de 3</Texto>
    {etapa===0?<><Texto estilo="titulo">Escolha suas atividades</Texto><Texto estilo="detalhe" tom="suave">Mantenha apenas o que cabe no seu dia. Você pode editar depois.</Texto>
      <Campo rotulo="Nome do programa" value={p.name} onChangeText={name=>editar({name})} editable={!ocupado}/>
      <Grupo>{[...p.activities,...removidas].map(a=><LinhaChave key={a.id} titulo={a.name} ligado={p.activities.some(x=>x.id===a.id)} aoMudar={()=>{if(!ocupado)alternarAtividade(a);}}/>)}</Grupo>
    </>:etapa===1?<><Texto estilo="titulo">Adapte os horários</Texto><Texto estilo="detalhe" tom="suave">Sem horário fixo? Deixe em branco.</Texto>
      {p.activities.map(a=><Campo key={a.id} rotulo={a.name+' (HH:mm)'} value={a.time??''} onChangeText={time=>editar({activities:p.activities.map(x=>x.id===a.id?{...x,time:time||null}:x)})} editable={!ocupado}/>)}
      <Texto estilo="botao">Quando começar?</Texto><View className="flex-row flex-wrap gap-2"><Botao titulo="Hoje" pequeno tipo="contorno" disabled={ocupado} onPress={()=>mudarInicio(hoje)}/><Botao titulo="Amanhã" pequeno tipo="contorno" disabled={ocupado} onPress={()=>mudarInicio(deslocarDiaPlano(hoje,1))}/><Botao titulo="Outra data" pequeno tipo="texto" disabled={ocupado} onPress={()=>setDataManual(v=>!v)}/></View><Texto estilo="detalhe" tom="suave">{p.startDate?p.startDate.split('-').reverse().join('/'):'Selecione a data'}</Texto>{dataManual?<DataPrograma valor={p.startDate} hoje={hoje} ocupado={ocupado} aoMudar={v=>{mudarInicio(v);setDataManual(false);}}/>:null}
      {cfg?<View className="gap-2"><LinhaChave titulo="Copiar minha escala atual" ligado={escalaCopiada} aoMudar={v=>{if(ocupado){return;}if(!v){mudarInicio(p.startDate??hoje);return;}try{const copia=copiarEscalaPrograma(p,cfg);if(!copia){setAvisoEscala('Não há escala regular disponível para esta data.');return;}editar(copia);setEscalaCopiada(true);setAvisoEscala('');}catch{setAvisoEscala('Confira a data de início e a escala.');}}}/><Texto estilo="detalhe" tom="suave">Copia apenas os tipos de dia. Mudanças futuras e imprevistos não são sincronizados.</Texto>{avisoEscala?<Texto tom="atencao">{avisoEscala}</Texto>:null}</View>:null}
    </>:<><Texto estilo="titulo">Revise seu programa</Texto><Texto estilo="detalhe" tom="suave">Início: {p.startDate?.split("-").reverse().join("/")??"Não definido"} · {p.dayTypes.map(t=>t.name).join(", ")}</Texto>
      {p.activities.map(a=><View key={a.id} className="gap-1"><Texto>{a.time??'A qualquer hora'} · {a.name}</Texto>{p.dayTypes.length>1?<><Texto estilo="detalhe" tom="suave">Dias da atividade · nenhum selecionado = todos</Texto><Fichas rotulo={'Dias de '+a.name} opcoes={p.dayTypes.map(t=>[t.id,t.name])} valores={a.dayTypeIds} aoTocar={id=>{if(!ocupado){editar({activities:p.activities.map(x=>x.id===a.id?{...x,dayTypeIds:x.dayTypeIds.includes(id)?x.dayTypeIds.filter(t=>t!==id):[...x.dayTypeIds,id]}:x)});}}}/></>:null}</View>)}
      {[...p.metrics,...metricasRemovidas].length?<><Texto estilo="titulo">O que deseja acompanhar?</Texto><Grupo>{[...p.metrics,...metricasRemovidas].map(m=><LinhaChave key={m.id} titulo={m.name} ligado={p.metrics.some(x=>x.id===m.id)} aoMudar={()=>{if(!ocupado)alternarMetrica(m);}}/>)}</Grupo></>:null}
      <Texto estilo="detalhe" tom="suave">Seus registros são privados. Os lembretes permanecem desligados até você ativá-los.</Texto>
    </>}
    {etapa<2?<Botao titulo="Continuar" disabled={ocupado||!p.activities.length||!p.name.trim()} onPress={()=>setEtapa(n=>n+1)}/>:<Botao titulo="Salvar programa" disabled={ocupado||!p.activities.length} onPress={aoSalvar}/>}
    {etapa>0?<Botao titulo="Voltar" tipo="texto" disabled={ocupado} onPress={()=>setEtapa(n=>n-1)}/>:null}
    <Botao titulo="Personalização completa" tipo="texto" disabled={ocupado} onPress={aoAvancado}/>
  </View>;
}
function EditorRascunho({ inicial, owner, alvo, aoSalvar, atividade, aoCancelar, aoRisco, guiado=false }: { guiado?:boolean; inicial: Plano; owner: string; alvo?: PlanoSalvo; aoSalvar: (id:string) => void; atividade?:string; aoCancelar:()=>void; aoRisco:(v:boolean)=>void }) {
  const {cfg}=useRotina();
  const [idBanco] = useState(() => alvo?.id ?? novoId());
  const [ocupado, setOcupado] = useState(false);
  const [pendente, setPendente] = useState<OperacaoPlano|null>(null);
  const trava = useRef(false);
  const vivo = useRef(true);
  useEffect(() => { vivo.current=true; return () => { vivo.current=false; }; }, []);
  const [p, setP] = useState(inicial);
  const [secao, setSecao] = useState(atividade?'atividades':'geral');
  const [cancelar,setCancelar]=useState(false);
  const [avancado,setAvancado]=useState(false);
  const [guia,setGuia]=useState(guiado&&!alvo);
  useEffect(()=>{aoRisco(p!==inicial||ocupado||!!pendente);return()=>aoRisco(false);},[p,inicial,ocupado,pendente,aoRisco]);
  const [erro, setErro] = useState<string | null>(null);
  const [mensagem, setMensagem] = useState('');
  const [dia, setDia] = useState('');
  const [previa, setPrevia] = useState<ReturnType<typeof preverDiaPlano> | null>(null);
  const editar = (mudanca: Partial<Plano>) => { setP(v => ({ ...v, ...mudanca })); setErro(null); setMensagem(''); setPrevia(null); };
  const tratar = (e: unknown) => { setErro(e instanceof ErroPlano ? e.message : 'Não foi possível concluir. Confira o rascunho.'); setMensagem(''); };
  const persistir = async () => {
    if (trava.current) return;
    trava.current = true;
    setOcupado(true);
    try {
      let op = pendente;
      if (!op) {
        const documento = validarRascunhoPlano(p);
        if (!p.startDate || !p.cycleAnchorDate) throw new ErroPlano('datas','Confirme o início e a âncora do ciclo.');
        op = operacaoPlano(owner,idBanco,alvo?'edit':'create',alvo?.current_revision??0,documento as unknown as Json);
      }
      const r = await enviarOperacaoPlano(op);
      if (!vivo.current) return;
      if (r.estado==='incerta') {setPendente(op);setErro(r.mensagem);return;}
      setPendente(null);
      if (r.estado==='recusada') {setErro(r.mensagem);return;}
      aoSalvar(idBanco);
    } catch(e) { if(vivo.current)tratar(e); }
    finally { trava.current=false; if(vivo.current)setOcupado(false); }
  };
  const exportar = async () => {
    try {
      const arquivo = validarRascunhoPlano(p);
      const ok = await Clipboard.setStringAsync(JSON.stringify(arquivo, null, 2));
      setMensagem(ok ? 'Rascunho copiado. Nenhum dado foi salvo no Homya. Proteja o conteúdo da área de transferência.' : 'Não foi possível copiar.');
      setErro(null);
    } catch (e) { tratar(e); }
  };
  const conferir = () => {
    try { validarRascunhoPlano(p); setMensagem('Rascunho válido. Ainda não foi salvo.'); setErro(null); }
    catch (e) { tratar(e); }
  };
  if(guia)return <View className="gap-4"><Botao titulo="Voltar aos programas" tipo="texto" disabled={ocupado||!!pendente} onPress={()=>setCancelar(true)}/>{cancelar?<View className="gap-2"><Texto>Descartar alterações?</Texto><Botao titulo="Continuar edição" tipo="contorno" onPress={()=>setCancelar(false)}/><Botao titulo="Descartar" tipo="perigo" onPress={aoCancelar}/></View>:null}<GuiaPrograma p={p} editar={editar} aoAvancado={()=>setGuia(false)} aoSalvar={()=>void persistir()} ocupado={ocupado||!!pendente}/>{erro?<Texto tom="atrasado" accessibilityLiveRegion="polite">{erro}</Texto>:null}{pendente?<Botao titulo="Repetir mesma gravação" enviando={ocupado} onPress={()=>void persistir()}/>:null}</View>;
  return <View className="gap-4">
    <Botao titulo={alvo?'Voltar ao plano':'Voltar aos planos'} tipo="texto" disabled={ocupado||!!pendente} onPress={()=>{if(p!==inicial){setCancelar(true);}else{aoCancelar();}}}/>
    {cancelar?<View className="gap-2"><Texto>Descartar alterações não salvas?</Texto><Botao titulo="Continuar edição" tipo="contorno" onPress={()=>setCancelar(false)}/><Botao titulo="Descartar" tipo="perigo" onPress={aoCancelar}/></View>:null}
    <Texto estilo="titulo">{p.name || 'Plano sem nome'}</Texto>
    <Texto estilo="detalhe" tom="suave">Dados privados da sua conta. Salve com internet. Edições de plano salvo valem a partir do próximo dia; não alteram o histórico.</Texto>
    <Fichas rotulo="Seções do plano" opcoes={[['geral','Geral'],['dias','Escala'],['fases','Fases'],['atividades','Atividades'],['metricas','Indicadores'],['previa','Prévia']]} valor={secao} aoTocar={setSecao} />
    {secao === 'geral' ? <>
      <Campo rotulo="Nome do plano" value={p.name} onChangeText={name => editar({ name })} />
      <Campo rotulo="Descrição" multiline className="rounded-2xl" value={p.description} onChangeText={description => editar({ description })} />
      <Numero rotulo="Duração (dias)" valor={p.durationDays} opcional aoMudar={durationDays => editar({ durationDays })} />
      <Campo rotulo="Início (AAAA-MM-DD)" value={p.startDate ?? ''} onChangeText={v => editar({ startDate: v || null })} />
      <Botao titulo={avancado?"Recolher opções avançadas":"Opções avançadas"} tipo="texto" onPress={()=>setAvancado(v=>!v)}/>
      {avancado?<Campo rotulo="Fuso horário" value={p.timezone} onChangeText={timezone => editar({ timezone })} autoCapitalize="none" />:null}
      <Grupo><LinhaChave titulo="Modo recuperação (preferência)" ligado={p.recoveryMode} aoMudar={recoveryMode => editar({ recoveryMode })} /></Grupo>
      <Opcoes rotulo="Check-in" valor={p.checkInFrequency} opcoes={[['daily','Diário'],['weekly','Semanal'],['off','Desligado']]} aoMudar={checkInFrequency => editar({ checkInFrequency })} />
    </> : null}
    {secao === 'dias' ? <>
      {cfg&&alvo?<View className="gap-2 rounded-2xl border border-border p-3"><Texto estilo="botao">Reaproveitar a escala da Rotina</Texto><Texto estilo="detalhe" tom="suave">Prepara a escala vigente amanhã para revisão. Não altera registros anteriores nem ativa sincronização automática.</Texto><Botao titulo="Atualizar rascunho da escala" tipo="contorno" disabled={ocupado||!!pendente} onPress={()=>{try{const nova=atualizarEscalaPrograma(p,cfg,deslocarDiaPlano(diaDoPlano(p.timezone),1));if(!nova){setErro('A escala mudou de tipos ou tem nomes ambíguos. Ajuste os dias manualmente.');return;}editar(nova);setMensagem('Escala preparada. Revise os tipos e horários antes de salvar.');}catch(e){tratar(e);}}}/></View>:null}
      <Colecao<TipoDia> titulo="Tipos de dia" itens={p.dayTypes} aoMudar={dayTypes => editar({ dayTypes })} novo={() => ({ id: idNovo('dia', p.dayTypes), name: 'Novo dia' })} campos={() => null} />
      <Campo rotulo="Data da primeira posição do ciclo (AAAA-MM-DD)" value={p.cycleAnchorDate ?? ''} onChangeText={v => editar({ cycleAnchorDate: v || null })} />
      <Texto estilo="titulo">Ciclo de dias</Texto>
      {p.cycle.map((id, i) => <View key={i} className="gap-2 rounded-2xl border border-border p-3">
        <Texto>{i + 1}. {p.dayTypes.find(t => t.id === id)?.name ?? 'Tipo removido'}</Texto>
        <Fichas rotulo={'Tipo da posição ' + (i + 1)} opcoes={p.dayTypes.map(t => [t.id, t.name])} valor={id} aoTocar={v => editar({ cycle: p.cycle.map((x, j) => j === i ? v : x) })} />
        <View className="flex-row flex-wrap gap-2">
          <Botao titulo="Subir" tipo="contorno" pequeno disabled={i === 0} onPress={() => editar({ cycle: mover(p.cycle, i, -1) })} />
          <Botao titulo="Descer" tipo="contorno" pequeno disabled={i === p.cycle.length - 1} onPress={() => editar({ cycle: mover(p.cycle, i, 1) })} />
          <Botao titulo="Remover" tipo="texto" pequeno onPress={() => editar({ cycle: p.cycle.filter((_, j) => i !== j) })} />
        </View>
      </View>)}
      <Botao titulo="Adicionar posição" tipo="contorno" disabled={!p.dayTypes.length} onPress={() => editar({ cycle: [...p.cycle, p.dayTypes[0].id] })} />
    </> : null}
    {secao === 'fases' ? <Colecao<Fase> titulo="Fases" itens={p.phases} aoMudar={phases => editar({ phases })} novo={() => ({ id: idNovo('fase',p.phases), name:'Nova fase',fromDay:1,toDay:1 })} campos={(f,mudar) => <>
      <Numero rotulo="Primeiro dia" valor={f.fromDay} aoMudar={v => mudar({ fromDay: v ?? NaN })} />
      <Numero rotulo="Último dia" valor={f.toDay} aoMudar={v => mudar({ toDay: v ?? NaN })} />
    </>} /> : null}
    {secao === 'atividades' ? <Colecao<Atividade> foco={atividade} titulo="Atividades" itens={p.activities} aoMudar={activities => editar({ activities })} novo={() => ({ id:idNovo('atividade',p.activities), name:'Nova atividade',dayTypeIds:[],time:null,durationMinutes:null,fromDay:1,toDay:null,instructions:'',recordMode:'done',metricId:null,target:null,unit:null,optional:true,requiresClearance:false,reminder:false,references:[] })} campos={(a,mudar) => <CamposAtividade a={a} plano={p} editar={mudar} />} /> : null}
    {secao === 'metricas' ? <Colecao<Metrica> titulo="Indicadores" itens={p.metrics} aoMudar={metrics => editar({ metrics })} novo={() => ({ id:idNovo('indicador',p.metrics),name:'Novo indicador',kind:'rating',unit:'pontos',min:0,max:10,direction:'neutral',frequency:'weekly',lowLabel:'Baixo',highLabel:'Alto',target:null })} campos={(m,mudar) => <CamposMetrica m={m} editar={mudar} />} /> : null}
    {secao === 'previa' ? <>
      <Campo rotulo="Dia da prévia (AAAA-MM-DD)" value={dia} onChangeText={v => {setDia(v);setPrevia(null);}} />
      <Botao titulo="Ver dia" onPress={() => { try {setPrevia(preverDiaPlano(p,dia));setErro(null);} catch(e){tratar(e);} }} />
      {previa?.estado === 'confirmar-datas' ? <Texto>Confirme o início do plano e a data da escala.</Texto> : null}
      {previa?.estado === 'fora-do-plano' ? <Texto>Data fora do período do plano.</Texto> : null}
      {previa?.estado === 'previa' ? <View className="gap-2">
        <Texto estilo="titulo">Dia {previa.numeroDia} · {previa.tipo.name}</Texto>
        {previa.fases.map(f => <Texto key={f.id} tom="suave">{f.name}</Texto>)}
        {previa.atividades.map(a => <Texto key={a.id}>{a.time ?? 'Sem horário'} · {a.name}</Texto>)}
        {previa.condicionadas.map(a => <Texto key={a.id} tom="suave">Condicionada · {a.name}</Texto>)}
      </View> : null}
    </> : null}
    {erro ? <Texto tom="atrasado" accessibilityLiveRegion="polite">{erro}</Texto> : null}
    {mensagem ? <Texto tom="suave" accessibilityLiveRegion="polite">{mensagem}</Texto> : null}
    <Botao titulo="Conferir rascunho" tipo="contorno" onPress={conferir} disabled={ocupado||!!pendente} />
    <Botao titulo={pendente?'Repetir gravação anterior':alvo?'Salvar alterações':'Salvar programa'} enviando={ocupado} onPress={()=>void persistir()} />
    {pendente?<Texto tom="atencao" estilo="detalhe">A gravação anterior está sem confirmação. Repetir envia exatamente o conteúdo anterior, não as edições feitas depois.</Texto>:null}
    {avancado?<Botao titulo="Exportar modelo JSON" tipo="texto" onPress={exportar} />:null}
  </View>;
}
function Entrada({owner,planoInicial,destinoInicial,aoRisco}: {owner:string;planoInicial?:string;destinoInicial?:DestinoPlano;aoRisco:(v:boolean)=>void}) {
  const [json,setJson]=useState('');
  const [importacao,setImportacao]=useState(false);
  const [biblioteca,setBiblioteca]=useState(false);
  const [arquivados,setArquivados]=useState(false);
  const [guiado,setGuiado]=useState(false);
  const tela=useTela('hoje');
  const [novoSalvo,setNovoSalvo]=useState<string|null>(null);
  const [planos,setPlanos]=useState<PlanoSalvo[]>([]);
  const [plano,setPlano]=useState<Plano|null>(null);
  const [alvo,setAlvo]=useState<PlanoSalvo|null>(null);
  const [aberto,setAberto]=useState<PlanoSalvo|null>(null);
  const [destino,setDestino]=useState<DestinoPlano>(destinoInicial??{secao:'dia'});
  const [atividadeEditar,setAtividadeEditar]=useState<string|undefined>();
  const [reabrir,setReabrir]=useState<string|null>(null);
  const [confirmacao,setConfirmacao]=useState('');
  const [erro,setErro]=useState<string|null>(null);
  const [carregando,setCarregando]=useState(true);
  const [versao,setVersao]=useState(0);
  const vivo=useRef(true);
  const seletor=useRef<HTMLInputElement|null>(null);
  useEffect(()=>{vivo.current=true;return()=>{vivo.current=false;seletor.current?.remove();seletor.current=null;};},[]);
  const revisar=(texto:string)=>{try{setGuiado(false);setPlano(lerPlanoPessoal(texto).plan);setJson('');setErro(null);}catch(e){setErro(e instanceof ErroPlano?e.message:'Arquivo inválido');}};
  const colar=async()=>{try{const t=await Clipboard.getStringAsync();if(vivo.current){revisar(t);}}catch{if(vivo.current){setErro('Não foi possível ler a área de transferência. Cole o JSON no campo abaixo.');}}};
  const escolherArquivo=()=>{
    if(Platform.OS!=='web'){return;}
    seletor.current?.remove();
    const input=document.createElement('input');input.type='file';input.accept='.json,application/json';input.hidden=true;document.body.appendChild(input);seletor.current=input;
    input.onchange=async()=>{const arq=input.files?.[0];input.remove();if(seletor.current===input){seletor.current=null;}if(!arq||!vivo.current){return;}
      if(arq.size>LIMITE_PLANO_BYTES){setErro('O arquivo excede 256 KiB.');return;}
      try{const t=await arq.text();if(vivo.current){revisar(t);}}catch{if(vivo.current){setErro('Não foi possível ler o arquivo.');}}
    };
    input.click();
  };
  useEffect(()=>{let vivo=true;listarPlanosPessoais(owner).then(xs=>{if(vivo){setPlanos(xs);const id=reabrir??(versao===0?planoInicial:undefined);if(id){setAberto(xs.find(p=>p.id===id)??null);}setErro(null);setCarregando(false);}}).catch(()=>{if(vivo){setErro('Não foi possível carregar os planos. Confira a conexão.');setCarregando(false);}});return()=>{vivo=false;};},[owner,versao,planoInicial,reabrir]);
  const voltar=()=>{setPlano(null);setAlvo(null);setAberto(null);setReabrir(null);setAtividadeEditar(undefined);setDestino({secao:'dia'});setConfirmacao('');setCarregando(true);setVersao(n=>n+1);};
  if(plano)return <EditorRascunho guiado={guiado} inicial={plano} owner={owner} alvo={alvo??undefined} atividade={atividadeEditar} aoRisco={aoRisco} aoCancelar={()=>{if(alvo){setPlano(null);setAlvo(null);setAtividadeEditar(undefined);}else{voltar();}}} aoSalvar={id=>{if(!alvo){setNovoSalvo(id);setBiblioteca(false);setImportacao(false);voltar();}else{setPlano(null);setAlvo(null);setAberto(null);setAtividadeEditar(undefined);setReabrir(id);setConfirmacao('Alterações salvas. A nova revisão vale a partir da data informada no plano.');setCarregando(true);setVersao(n=>n+1);}}}/>;
  if(aberto)return <View className="gap-2">{confirmacao?<Texto tom="suave" accessibilityLiveRegion="polite">{confirmacao}</Texto>:null}<AcompanharPlanoPessoal key={aberto.id+':'+aberto.current_revision} owner={owner} plano={aberto} destinoInicial={destino} aoRisco={aoRisco} aoEditar={(r:RevisaoPlano,id?:string,origem?:DestinoPlano)=>{setDestino(origem??{secao:'dia'});setAtividadeEditar(id);setGuiado(false);setAlvo(aberto);setPlano(r.plano);}} aoVoltar={voltar} aoAtualizar={voltar}/></View>;
  return <View className="gap-4">
    <Texto estilo="titulo">{biblioteca?'Explorar programas':'Meus programas'}</Texto>
    {erro?<><Texto tom="atrasado" accessibilityLiveRegion="polite">{erro}</Texto><Botao titulo="Tentar novamente" tipo="texto" onPress={()=>{setCarregando(true);setVersao(n=>n+1);}}/></>:null}
    {biblioteca?<><Botao titulo="Voltar aos meus programas" tipo="texto" onPress={()=>{setBiblioteca(false);setImportacao(false);}}/>
    <Texto estilo="detalhe" tom="suave">Escolha um modelo e adapte ao seu dia. O programa só é criado ao confirmar e salvar.</Texto>
    {MODELOS_PROGRAMAS.map(m=><View key={m.id} className="gap-2 rounded-2xl border border-border bg-card p-3"><Texto estilo="botao">{m.nome}</Texto><Texto estilo="detalhe" tom="suave">{m.descricao}</Texto><Texto estilo="detalhe" tom="suave">{m.atividades.length} atividades{m.metricas.length?' · '+m.metricas.length+' indicadores':''}</Texto><Botao titulo="Personalizar" accessibilityLabel={"Personalizar "+m.nome} tipo="contorno" pequeno onPress={()=>{try{setGuiado(true);setPlano(criarRascunhoPrograma(m.id,"plano-"+novoIdLocal(),Intl.DateTimeFormat().resolvedOptions().timeZone||"America/Sao_Paulo"));setErro(null);}catch{setErro("Não foi possível preparar o modelo.");}}}/></View>)}
    <Botao titulo="Criar do zero" tipo="contorno" onPress={()=>{setGuiado(false);setPlano(novoPlano());setJson("");}}/>
    <Botao titulo={importacao?"Fechar importação avançada":"Importar modelo (avançado)"} tipo="texto" accessibilityState={{expanded:importacao}} onPress={()=>setImportacao(v=>!v)}/>
    </>:<>
    {novoSalvo?<View className="gap-2 rounded-2xl border border-border bg-card p-3"><Texto estilo="titulo">Programa salvo</Texto><Texto estilo="detalhe">Seu programa está ativo. As atividades começam na data escolhida. Você pode acompanhar, editar ou pausar quando quiser.</Texto><Botao titulo="Abrir programa" onPress={()=>{const p=planos.find(x=>x.id===novoSalvo);if(p){setNovoSalvo(null);setDestino({secao:'dia'});setAberto(p);}}} disabled={carregando||!planos.some(x=>x.id===novoSalvo)}/></View>:null}
    {carregando?<Texto tom="suave">Carregando…</Texto>:<>
    {planos.filter(p=>p.status!=='archived').length?planos.filter(p=>p.status!=='archived').map(p=><Botao key={p.id} titulo={p.nome+' · '+(p.status==='active'?'Ativo':p.status==='paused'?'Pausado':'Rascunho')} tipo="contorno" onPress={()=>{setDestino({secao:'dia'});setAberto(p);}}/>):<Texto tom="suave">Escolha um modelo para começar, ou crie o seu programa.</Texto>}
    {planos.some(p=>p.status==='archived')?<><Botao titulo={arquivados?'Recolher arquivados':'Arquivados ('+planos.filter(p=>p.status==='archived').length+')'} tipo="texto" accessibilityState={{expanded:arquivados}} onPress={()=>setArquivados(v=>!v)}/>{arquivados?planos.filter(p=>p.status==='archived').map(p=><Botao key={p.id} titulo={p.nome} tipo="contorno" onPress={()=>{setDestino({secao:'hist'});setAberto(p);}}/>):null}</>:null}
    </>}
    <Botao titulo="Explorar programas" onPress={()=>setBiblioteca(true)}/>
    {planos.some(p=>p.status==='active')?<Grupo><LinhaChave titulo="Mostrar atividades no Hoje" ligado={tela.ligado('planosprivados',false)} aoMudar={v=>tela.trocar('planosprivados',v,false)}/></Grupo>:null}
    <Texto estilo="detalhe" tom="suave">Seus programas são privados. A leitura e a gravação precisam de internet.</Texto>
    </>}
    {biblioteca&&importacao?<>
    {Platform.OS==='web'?<Botao titulo="Selecionar arquivo JSON" tipo="contorno" onPress={escolherArquivo}/>:null}
    <Botao titulo="Colar modelo da área de transferência" tipo="contorno" onPress={()=>void colar()}/>
    <Texto estilo="detalhe" tom="suave">O arquivo é lido neste aparelho. Revise o conteúdo e confirme as datas antes de salvar. No aplicativo, use a opção de colar.</Texto>
    <Campo rotulo="Conteúdo JSON" multiline className="rounded-2xl min-h-[180px]" value={json} onChangeText={v=>{setJson(v);setErro(null);}} autoCapitalize="none" autoCorrect={false}/>
    <Botao titulo="Revisar modelo" disabled={!json.trim()} onPress={()=>revisar(json)}/>
    </>:null}
  </View>;
}
export function JanelaPlanoPessoal({ aberta, aoFechar, planoInicial, destinoInicial }: { aberta:boolean; aoFechar:()=>void; planoInicial?:string; destinoInicial?:DestinoPlano }) {
  const {sessao}=useSessao();
  const owner=sessao?.user.id;
  const [confirmar,setConfirmar]=useState(false);
  const [risco,setRisco]=useState(false);
  useEffect(()=>{if(!aberta)setConfirmar(false);},[aberta,owner]);
  return <Janela aberta={aberta&&!!owner} titulo="Programas" aoFechar={()=>{if(risco){setConfirmar(true);}else{aoFechar();}}}>
    {confirmar?<View className="gap-3"><Texto>Fechar os planos? Alterações ainda não confirmadas não ficam guardadas neste aparelho. Se houve perda da conexão, confira o servidor antes de repetir.</Texto><Botao titulo="Continuar" tipo="contorno" onPress={()=>setConfirmar(false)}/><Botao titulo="Fechar" tipo="perigo" onPress={()=>{setConfirmar(false);aoFechar();}}/></View>:null}
    <View style={{display:confirmar?'none':'flex'}}>{aberta&&owner?<Entrada key={owner} owner={owner} planoInicial={planoInicial} destinoInicial={destinoInicial} aoRisco={setRisco}/>:null}</View>
  </Janela>;
}
