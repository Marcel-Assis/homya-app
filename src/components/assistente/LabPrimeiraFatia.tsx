import { useEffect,useRef,useState } from 'react';
import { Platform,View } from 'react-native';
import { Botao,Campo,Texto } from '@/components/ui';
import { criarAuthH2 } from '@/dados/homya2/authH2';
import type { ConfiguracaoH2 } from '@/dados/homya2/portaPrimeiraFatia';
import { validarPedidoPrimeiraFatia } from '@/dados/regras/assistente/primeiraFatia';
import { WorkspacePrimeiraFatia } from './WorkspacePrimeiraFatia';

type Auth = ReturnType<typeof criarAuthH2>;
type Workspace = NonNullable<Awaited<ReturnType<Auth['criarWorkspace']>>>;
type Props = {habilitado:boolean;config:ConfiguracaoH2;inicio:string;fim:string;fuso:string};

/** Guarda de montagem, não substitui Access nem autorização do Supabase. */
export function podeMontarLabH2(habilitado:boolean,ambiente:ConfiguracaoH2['ambiente'],origemPagina:string):boolean {
  return habilitado===true&&(ambiente==='h2'?
    origemPagina==='https://lab.homya.app':
    ambiente==='local'&&/^http:\/\/127\.0\.0\.1:[0-9]+$/.test(origemPagina));
}

/**
 * Hospedeiro candidato: nenhuma rota é registrada e nenhum cliente nasce até
 * o toque em Entrar. Ativação precisa de Access, DDL e flag autorizados.
 */
export function LabPrimeiraFatia(props:Props) {
  const origem=Platform.OS==='web'&&typeof window!=='undefined'?window.location.origin:'';
  const periodo=validarPedidoPrimeiraFatia({versao:1,tipo:'consultar',inicio:props.inicio,fim:props.fim,fuso:props.fuso});
  if(!podeMontarLabH2(props.habilitado,props.config.ambiente,origem)||!periodo.ok) {
    return <Texto tom="suave">Homya Lab indisponível.</Texto>;
  }
  // Remonta a sessão quando configuração ou período muda; nenhuma instância H1.
  return <LabSessao key={JSON.stringify([props.config.ambiente,props.config.origem,props.config.chavePublicavel,props.inicio,props.fim,props.fuso])} {...props}/>;
}

function LabSessao({config,inicio,fim,fuso}:Props) {
  const [email,setEmail]=useState('');
  const [senha,setSenha]=useState('');
  const [ocupado,setOcupado]=useState(false);
  const [mensagem,setMensagem]=useState('');
  const [workspace,setWorkspace]=useState<Workspace|null>(null);
  const atual=useRef<Auth|null>(null);
  const montado=useRef(false);
  const trava=useRef(false);
  useEffect(()=>{
    montado.current=true;
    return ()=>{
      montado.current=false;
      const cliente=atual.current;
      atual.current=null;
      if(cliente&&!trava.current)void cliente.sair();
      // Login em curso encerra sua própria instância ao detectar desmontagem.
    };
  },[]);
  const entrar=async()=>{
    if(trava.current||atual.current||!email.trim()||!senha)return;
    trava.current=true;
    setOcupado(true);
    setMensagem('');
    const segredo=senha;
    setSenha('');
    let cliente:Auth|null=null;
    let manter=false;
    try{
      cliente=criarAuthH2(config);
      atual.current=cliente;
      const ok=await cliente.entrar(email.trim(),segredo);
      if(!montado.current||atual.current!==cliente)return;
      if(!ok){setMensagem('Não foi possível entrar. Confira suas credenciais.');return;}
      const w=await cliente.criarWorkspace();
      if(!montado.current||atual.current!==cliente)return;
      if(!w){setMensagem('Não foi possível preparar o acesso seguro.');return;}
      manter=true;
      setWorkspace(w);
      setEmail('');
    }catch{
      if(montado.current)setMensagem('Homya Lab indisponível. Tente novamente.');
    }finally{
      if(cliente&&!manter){
        if(atual.current===cliente)atual.current=null;
        await cliente.sair();
      }
      trava.current=false;
      if(montado.current)setOcupado(false);
    }
  };
  const sair=async()=>{
    if(trava.current)return;
    trava.current=true;
    const cliente=atual.current;
    atual.current=null;
    // Retira imediatamente os dados da tela; não confundir com revogação remota confirmada.
    setWorkspace(null);
    setSenha('');
    setOcupado(true);
    setMensagem('');
    try{
      const ok=cliente?await cliente.sair():true;
      if(montado.current&&!ok)setMensagem('A sessão local foi encerrada; não foi possível confirmar a revogação no servidor.');
    }finally{
      trava.current=false;
      if(montado.current)setOcupado(false);
    }
  };
  return <View className="gap-4">
    <Texto estilo="titulo">Homya Lab</Texto>
    {mensagem?<Texto tom="atencao" accessibilityLiveRegion="polite">{mensagem}</Texto>:null}
    {workspace?(
      <>
        <Botao titulo="Sair do Lab" tipo="contorno" onPress={()=>void sair()} disabled={ocupado}/>
        <WorkspacePrimeiraFatia workspace={workspace} inicio={inicio} fim={fim} fuso={fuso}/>
      </>
    ):(
      <>
        <Texto tom="suave">Ambiente privado de desenvolvimento. Use apenas a conta H2.</Texto>
        <Campo rotulo="E-mail" value={email} onChangeText={setEmail} editable={!ocupado} autoCapitalize="none" keyboardType="email-address"/>
        <Campo rotulo="Senha" value={senha} onChangeText={setSenha} editable={!ocupado} secureTextEntry autoCapitalize="none"/>
        <Botao titulo="Entrar no Lab" disabled={ocupado||!email.trim()||!senha} enviando={ocupado} onPress={()=>void entrar()}/>
      </>
    )}
  </View>;
}
