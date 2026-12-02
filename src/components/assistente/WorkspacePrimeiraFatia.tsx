import { useRef, useState } from 'react';
import { View } from 'react-native';
import { Botao, Campo, Texto } from '@/components/ui';
import type { criarWorkspacePrimeiraFatia } from '@/dados/homya2/workspacePrimeiraFatia';
import type { ItemPrimeiraFatia } from '@/dados/regras/assistente/primeiraFatia';

type Workspace = ReturnType<typeof criarWorkspacePrimeiraFatia>;
type Estado = ReturnType<Workspace['snapshot']>;
type Props = {workspace:Workspace;inicio:string;fim:string;fuso:string};
type Tarefa = Readonly<Extract<ItemPrimeiraFatia,{tipo:'tarefa'}>>;
const MENSAGENS:Record<Estado['operacao'],string> = {
  nenhuma:'',
  confirmado:'Alteração confirmada pelo servidor.',
  conflito:'Os dados mudaram. Atualize antes de tentar outra alteração.',
  recusado:'A alteração foi recusada. Confira os dados atuais.',
  indeterminado:'Não foi possível confirmar a alteração. Recupere a operação antes de continuar.',
  pendente:'A alteração ainda não foi confirmada.',
  invalido:'Confira o título, a data e a hora.',
  diario_indisponivel:'O armazenamento seguro está indisponível. Nenhuma nova gravação será enviada.',
};

/**
 * Componente candidato da primeira fatia, sem rota, Auth ou cliente próprio.
 * Hospedeiro confiável deve remontar por sessão/workspace e período;
 * não reutilizar instância entre contas. Sem navegação ou identidade visual final.
 */
export function WorkspacePrimeiraFatia({workspace,inicio,fim,fuso}:Props) {
  const [estado,setEstado]=useState(()=>workspace.snapshot());
  const [titulo,setTitulo]=useState('');
  const [dia,setDia]=useState(inicio);
  const [hora,setHora]=useState('');
  const [reagendar,setReagendar]=useState<Tarefa|null>(null);
  const [novoDia,setNovoDia]=useState('');
  const [novaHora,setNovaHora]=useState('');
  const [falha,setFalha]=useState(false);
  const executando=useRef(false);

  const bloquear=estado.ocupado||estado.precisaRepetir||estado.operacao==='diario_indisponivel';
  const disponivel=estado.leitura==='completo'||estado.leitura==='limite';
  const executar=async(acao:()=>Promise<Estado>)=>{
    if(executando.current)return;
    executando.current=true;
    setFalha(false);
    setEstado({...workspace.snapshot(),ocupado:true});
    try {setEstado(await acao());}
    catch {setFalha(true);setEstado(workspace.snapshot());}
    finally {executando.current=false;}
  };
  const atualizar=()=>{
    setReagendar(null);
    void executar(()=>workspace.consultar({versao:1,tipo:'consultar',inicio,fim,fuso}));
  };
  // Ref/revisão não têm significado fora do recorte exibido. Se a projeção
  // já mudou entre render e toque, não aplicar um comando a um item homônimo.
  const editar=(item:Tarefa,tipo:'concluir'|'reabrir')=>{
    if(workspace.snapshot().itens!==estado.itens){atualizar();return;}
    setReagendar(null);
    void executar(()=>workspace.alterar({tipo,ref:item.ref,revisao:item.revisao,geracao:estado.geracao},true));
  };
  const criar=()=>void executar(async()=>{
    const resultado=await workspace.alterar({tipo:'criar',titulo,dia,hora:hora.trim()||null},true);
    if(resultado.operacao==='confirmado') {setTitulo('');setHora('');}
    return resultado;
  });
  const confirmarReagendamento=()=>{
    const item=reagendar;
    if(!item)return;
    if(!workspace.snapshot().itens.includes(item)){atualizar();return;}
    void executar(async()=>{
      const resultado=await workspace.alterar({tipo:'reagendar',ref:item.ref,revisao:item.revisao,geracao:estado.geracao,dia:novoDia,hora:novaHora.trim()||null},true);
      if(resultado.operacao==='confirmado'||resultado.operacao==='conflito'||resultado.operacao==='recusado')setReagendar(null);
      return resultado;
    });
  };
  return (
    <View className="gap-4">
      <View className="gap-2">
        <Texto estilo="titulo">Agenda pessoal</Texto>
        <Texto tom="suave" estilo="detalhe">{inicio} a {fim}</Texto>
        <Botao titulo={estado.leitura==='inicial'?'Carregar agenda':'Atualizar agenda'} tipo="contorno" disabled={estado.ocupado} onPress={atualizar}/>
      </View>
      {estado.ocupado?<Texto accessibilityLiveRegion="polite">Atualizando…</Texto>:null}
      {falha?<Texto tom="atrasado" accessibilityLiveRegion="polite">Não foi possível concluir a solicitação. Atualize a agenda.</Texto>:null}
      {MENSAGENS[estado.operacao]?<Texto tom={estado.operacao==='confirmado'?'feito':'atencao'} accessibilityLiveRegion="polite">{MENSAGENS[estado.operacao]}</Texto>:null}
      {estado.precisaRepetir?<Botao titulo="Recuperar operação pendente" disabled={estado.ocupado} onPress={()=>void executar(()=>workspace.repetir(true))}/>:null}
      {estado.leitura==='indisponivel'?<Texto tom="atencao">Não foi possível consultar a agenda. Isso não significa que ela esteja vazia.</Texto>:null}
      {estado.leitura==='limite'?<Texto tom="atencao">A agenda atingiu o limite de itens. Nem todos os registros estão visíveis.</Texto>:null}
      {disponivel&&estado.itens.length===0?<Texto tom="suave">Nenhum item neste período.</Texto>:null}
      {disponivel?estado.itens.map(item=>(
        <View key={item.ref} className="rounded-2xl border border-input p-4 gap-2">
          <Texto estilo="detalhe" tom="suave">{item.dia} · {item.hora??'Sem horário'}</Texto>
          <Texto estilo="titulo">{item.titulo}</Texto>
          {item.tipo==='compromisso'?<Texto tom="suave" estilo="detalhe">Compromisso{item.fim?' · termina '+item.fim:''}</Texto>:(
            <>
              <Texto estilo="detalhe" tom={item.estado==='concluida'?'feito':'suave'}>{item.estado==='concluida'?'Concluída':'Pendente'}</Texto>
              <Botao titulo={item.estado==='concluida'?'Reabrir':'Concluir'} tipo="contorno" pequeno disabled={bloquear} onPress={()=>editar(item,item.estado==='concluida'?'reabrir':'concluir')}/>
              {item.estado==='aberta'?<Botao titulo="Reagendar" tipo="texto" pequeno disabled={bloquear} onPress={()=>{setReagendar(item);setNovoDia(item.dia);setNovaHora(item.hora??'');}}/>:null}
            </>
          )}
        </View>
      )):null}
      {reagendar&&!bloquear?(
        <View className="gap-2 rounded-2xl border border-input p-4">
          <Texto estilo="titulo">Reagendar: {reagendar.titulo}</Texto>
          <Campo rotulo="Nova data (AAAA-MM-DD)" value={novoDia} onChangeText={setNovoDia} maxLength={10}/>
          <Campo rotulo="Novo horário (HH:mm, opcional)" value={novaHora} onChangeText={setNovaHora} maxLength={5}/>
          <Botao titulo="Confirmar reagendamento" onPress={confirmarReagendamento}/>
          <Botao titulo="Cancelar" tipo="texto" onPress={()=>setReagendar(null)}/>
        </View>
      ):null}
      {disponivel?(
        <View className="gap-2 rounded-2xl border border-input p-4">
          <Texto estilo="titulo">Nova tarefa</Texto>
          <Campo rotulo="Título" value={titulo} onChangeText={setTitulo} maxLength={120} editable={!bloquear}/>
          <Campo rotulo="Data (AAAA-MM-DD)" value={dia} onChangeText={setDia} maxLength={10} editable={!bloquear}/>
          <Campo rotulo="Horário (HH:mm, opcional)" value={hora} onChangeText={setHora} maxLength={5} editable={!bloquear}/>
          <Botao titulo="Criar tarefa" disabled={bloquear||!titulo.trim()} onPress={criar}/>
        </View>
      ):null}
    </View>
  );
}
