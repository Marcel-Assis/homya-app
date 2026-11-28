/* Painel de configuração explícita da escala. Não grava nem recalcula por conta própria. */
import { useState } from 'react';
import { View } from 'react-native';
import { Botao, Fichas, Texto } from '@/components/ui';
import { diaDoPlano, deslocarDiaPlano, type PlanoPessoalV1 } from '@/dados/regras/planosPessoais';
import { projetarEscalaVinculada } from '@/dados/regras/modelosProgramas';
import { escalaDoDia, LIVRE, type CfgRotina } from '@/dados/regras/rotina';

import type { EscalaVinculada } from '@/dados/planosPessoais';
type Props={
  plano:PlanoPessoalV1;
  fonte:{id:string;cfg:CfgRotina}|null;
  vinculo:EscalaVinculada|null;
  ocupado:boolean;
  ativo:boolean;
  aoVincular:(id:string,mapa:Record<string,string>)=>void;
  aoAtualizar:()=>void;
  aoDesvincular:()=>void;
};
export function VincularEscalaPrograma(props:Props){
  // Recria rascunho quando a identidade ou versão confirmada muda, sem efeitos de gravação.
  return <Painel key={(props.fonte?.id??'sem-fonte')+':'+(props.vinculo?.version??0)} {...props}/>;
}
function Painel({plano,fonte,vinculo,ocupado,ativo,aoVincular,aoAtualizar,aoDesvincular}:Props){
  const [editar,setEditar]=useState(false);
  const [confirmar,setConfirmar]=useState(false);
  const [mapa,setMapa]=useState<Record<string,string>>(()=>vinculo?.source_id===fonte?.id?{...vinculo?.type_map}:{});
  const [erro,setErro]=useState('');
  const ligado=!!vinculo?.source_id;
  const mesmaFonte=ligado&&vinculo?.source_id===fonte?.id;
  const amanha=deslocarDiaPlano(diaDoPlano(plano.timezone),1);
  const vigente=fonte?escalaDoDia(fonte.cfg,amanha):null;
  const escalas=fonte?.cfg.escalas.filter(e=>e.desde>=amanha||e===vigente)??[];
  const ids=[...new Set(escalas.flatMap(e=>e.semana?.length===7?e.semana:e.ciclo??[]))];
  const tipos=ids.map(id=>({id,nome:id===LIVRE?'Dia livre':fonte?.cfg.tipos.find(t=>t.id===id)?.nome??'Tipo indisponível'}));
  const mapaValido=Object.fromEntries(Object.entries(mapa).filter(([id,destino])=>tipos.some(t=>t.id===id)&&plano.dayTypes.some(t=>t.id===destino)));
  const previa=fonte?projetarEscalaVinculada(plano,fonte.cfg,{fuso:plano.timezone,tipos:mapaValido},amanha):null;
  const podeSalvar=ativo&&!ocupado&&!!fonte&&(previa?.estado==='igual'||previa?.estado==='atualizar');
  return <View className="gap-2 rounded-2xl border border-border bg-card p-3">
    <Texto estilo="botao">Escala da Rotina</Texto>
    <Texto estilo="detalhe" tom="suave">{ligado?'Vínculo salvo. Use Atualizar escala após mudar sua Rotina. A atualização vale a partir de uma revisão futura confirmada.':'Vincule os tipos de dia deste programa à sua Rotina para reaproveitar a programação.'}</Texto>
    {ligado&&!mesmaFonte?<Texto tom="atencao">A rotina vinculada não está disponível nesta tela. Você pode desvincular sem apagar os registros.</Texto>:null}
    {!fonte&&!ligado?<Texto tom="suave">Monte sua escala na Rotina para conectar este programa.</Texto>:null}
    {ligado&&!editar?<>
      <Botao titulo="Atualizar escala" tipo="contorno" pequeno disabled={ocupado||!ativo||!mesmaFonte} onPress={aoAtualizar}/>
      {fonte&&ativo?<Botao titulo="Editar correspondências" tipo="texto" pequeno disabled={ocupado} onPress={()=>setEditar(true)}/>:null}
      {confirmar?<View className="gap-2"><Texto>Desvincular? A programação atual e os registros permanecem.</Texto><Botao titulo="Confirmar desvinculação" tipo="contorno" disabled={ocupado} onPress={()=>{setConfirmar(false);aoDesvincular();}}/><Botao titulo="Cancelar" tipo="texto" disabled={ocupado} onPress={()=>setConfirmar(false)}/></View>:<Botao titulo="Desvincular" tipo="texto" pequeno disabled={ocupado} onPress={()=>setConfirmar(true)}/>}
    </>:null}
    {!ligado&&!editar&&fonte?<Botao titulo="Vincular escala" tipo="contorno" pequeno disabled={ocupado||!ativo} onPress={()=>setEditar(true)}/>:null}
    {editar&&fonte?<View className="gap-3">
      <Texto estilo="detalhe">Escolha o tipo do programa que corresponde a cada tipo da Rotina. Os nomes não precisam ser iguais.</Texto>
      {tipos.map(t=><View key={t.id} className="gap-1"><Texto estilo="botao">{t.nome}</Texto><Fichas rotulo={'Correspondência para '+t.nome} valor={mapaValido[t.id]??''} opcoes={[['','Sem vínculo'],...plano.dayTypes.map(d=>[d.id,d.name] as [string,string])]} aoTocar={id=>{if(!ocupado){setErro('');setMapa(m=>({...m,[t.id]:id}));}}}/></View>)}
      {previa?.estado==='tipos-sem-vinculo'?<Texto estilo="detalhe" tom="atencao">Associe todos os tipos usados na escala de amanhã antes de salvar.</Texto>:previa?.estado==='sem-escala'?<Texto tom="suave">Não há escala prevista para amanhã.</Texto>:previa?.estado==='escala-invalida'?<Texto tom="atencao">Confira a escala na Rotina.</Texto>:previa?.estado==='atualizar'?<Texto estilo="detalhe" tom="suave">Prévia: {previa.plano.cycle.slice(0,7).map(id=>plano.dayTypes.find(t=>t.id===id)?.name??'Dia').join(' · ')}{previa.plano.cycle.length>7?'…':''}. A mudança não altera os registros anteriores.</Texto>:null}
      {erro?<Texto tom="atrasado" accessibilityLiveRegion="polite">{erro}</Texto>:null}
      <Botao titulo="Confirmar vínculo" disabled={!podeSalvar} onPress={()=>{if(!podeSalvar){setErro('Confira as correspondências.');return;}aoVincular(fonte.id,mapaValido);}}/>
      <Botao titulo="Cancelar" tipo="texto" disabled={ocupado} onPress={()=>{setEditar(false);setMapa(mesmaFonte?{...vinculo?.type_map}:{});setErro('');}}/>
    </View>:null}
  </View>;
}
