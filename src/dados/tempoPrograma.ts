/* Um cronômetro por conta neste aparelho. Sem títulos, valores de indicadores ou gravação no banco. */
import { useEffect, useState } from 'react';
import { ler, gravar } from '@/lib/guardado';
import { tempoProgramaValido, type TempoPrograma } from './regras/planosPessoais';

const chave=(owner:string)=>'homya-tempo-programa-'+owner;
type Estado={valor:TempoPrograma|null;pronto:boolean;erro:boolean};
const vazio:Estado={valor:null,pronto:false,erro:false};
const estados=new Map<string,Estado>();
const ouvintes=new Map<string,Set<(s:Estado)=>void>>();
const filas=new Map<string,Promise<void>>();
const publicar=(owner:string,s:Estado)=>{estados.set(owner,s);ouvintes.get(owner)?.forEach(f=>f(s));};
function enfileirar(owner:string,fn:()=>Promise<void>){
  const p=(filas.get(owner)??Promise.resolve()).then(fn,fn);
  filas.set(owner,p);
  return p;
}
async function carregar(owner:string){
  const v=await ler<unknown>(chave(owner),null);
  publicar(owner,{valor:tempoProgramaValido(v)?v:null,pronto:true,erro:false});
}
export function alterarTempoPrograma(owner:string,fn:(t:TempoPrograma|null)=>TempoPrograma|null|undefined){
  return enfileirar(owner,async()=>{
    if(!estados.get(owner)?.pronto){await carregar(owner);}
    const s=estados.get(owner)??vazio;
    const v=fn(s.valor);
    if(v===undefined){return;}
    const ok=await gravar(chave(owner),v);
    publicar(owner,ok?{valor:v,pronto:true,erro:false}:{...s,erro:true});
  });
}
export function limparTempoPrograma(owner:string){
  return enfileirar(owner,async()=>{
    await gravar(chave(owner),null);
    publicar(owner,vazio);
    estados.delete(owner);
  });
}
export function useTempoPrograma(owner:string){
  const [estado,setEstado]=useState<Estado>(()=>estados.get(owner)??vazio);
  useEffect(()=>{
    const set=ouvintes.get(owner)??new Set<(s:Estado)=>void>();
    ouvintes.set(owner,set);set.add(setEstado);
    setEstado(estados.get(owner)??vazio);
    void enfileirar(owner,async()=>{if(!estados.get(owner)?.pronto){await carregar(owner);}});
    return()=>{set.delete(setEstado);if(!set.size){ouvintes.delete(owner);}};
  },[owner]);
  return estado;
}
