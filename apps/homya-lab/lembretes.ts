import { lembretesLocaisH2 } from '../../src/dados/regras/assistente/lembretesLocaisH2';
import type { criarWorkspaceOrganizacaoH2 } from '../../src/dados/homya2/workspaceOrganizacaoH2';
type Workspace=ReturnType<typeof criarWorkspaceOrganizacaoH2>;
function el<K extends keyof HTMLElementTagNameMap>(tag:K,txt?:string):HTMLElementTagNameMap[K]{const n=document.createElement(tag);if(txt!==undefined)n.textContent=txt;return n;}
export function painelLembretesH2(w:Workspace,s:ReturnType<Workspace['snapshot']>,ativo:()=>boolean){
  const l=s.leitura,p=s.periodo;if(l.estado!=='completo'||l.vista!=='agenda'||!p)return null;
  const {itens}=l,{fuso}=p;
  const box=el('section'),corpo=el('div');box.className='lembretes-organizacao';box.append(el('h3','Lembretes'),el('p','Avisos locais do período carregado. Atualize a agenda se houver mudanças. Funcionam enquanto este painel está aberto; não são notificações push.'),corpo);
  function render(){
    if(!ativo()||w.snapshot().geracao!==s.geracao)return;
    corpo.replaceChildren();
    try{
      const partes=new Intl.DateTimeFormat('en-CA',{timeZone:fuso,year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).formatToParts(new Date());
      const valor=(k:string)=>partes.find(x=>x.type===k)?.value??'';
      const r=lembretesLocaisH2(itens,{dia:valor('year')+'-'+valor('month')+'-'+valor('day'),hora:valor('hour')+':'+valor('minute')});
      if(r.estado!=='completo'){corpo.append(el('p','Lembretes indisponíveis.'));return;}
      if(!r.lembretes.length)corpo.append(el('p','Nenhum aviso ativo no período carregado.'));
      for(const i of r.lembretes){
        const item=el('div');item.className='subitem-organizacao';item.append(el('strong',i.titulo),el('p',i.dia+' · '+i.hora+' · '+(i.estado==='atrasado'?'Horário passou':i.estado==='horario'?'Agora':'Em '+i.minutosAte+' min')));corpo.append(item);
      }
    }catch{corpo.append(el('p','Lembretes indisponíveis.'));}
  }
  render();
  function atualizar(){if(!box.isConnected||!ativo()||w.snapshot().geracao!==s.geracao)return;render();setTimeout(atualizar,30000);}
  setTimeout(atualizar,30000);
  return box;
}
