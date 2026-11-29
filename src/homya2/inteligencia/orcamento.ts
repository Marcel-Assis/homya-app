/** Simulador puro, sem chamadas ou cobrança. Valores são unidades inteiras
 * internas, não preços, créditos comunitários nem franquias aprovadas.
 * Servidor futuro deve serializar reserva e reconciliação em transação atômica.
 */
export type FinalidadeIA='assistencia'|'proatividade';
type Reserva=Readonly<{id:string;conta:string;finalidade:FinalidadeIA;provedor:string;dia:string;mes:string;maximo:number;real:number|null}>;
export type LivroIA=Readonly<{reservas:readonly Reserva[];bloqueado:boolean}>;
export type LimitesIA=Readonly<{contaDia:number;contaMes:number;globalDia:number;globalMes:number;proativoDia:number;simultaneasConta:number}>;
export type PedidoIA=Readonly<{id:string;conta:string;finalidade:FinalidadeIA;provedor:string;maximo:number;agora:Date;consentimento:boolean;provedoresPermitidos:readonly string[]}>;
const inteiro=(n:number)=>Number.isSafeInteger(n)&&n>=0;
const idValido=(s:string)=>typeof s==='string'&&/^[a-zA-Z0-9_-]{1,128}$/.test(s);
export const iniciarLivroIA=():LivroIA=>({reservas:[],bloqueado:false});
type Resultado={estado:'reservado';livro:LivroIA}|{estado:'duplicado'|'negado'|'limite'|'bloqueado';livro:LivroIA};

export function reservarIA(livro:LivroIA,limites:LimitesIA,p:PedidoIA):Resultado {
  const negar=(estado:'duplicado'|'negado'|'limite'|'bloqueado'):Resultado=>({estado,livro});
  if(!idValido(p.id)||!idValido(p.conta)||!idValido(p.provedor)||p.consentimento!==true||
    !p.provedoresPermitidos.includes(p.provedor)||!inteiro(p.maximo)||p.maximo===0||
    !Number.isFinite(p.agora.getTime())||!['assistencia','proatividade'].includes(p.finalidade)||
    !Object.values(limites).every(inteiro))return negar('negado');
  if(livro.reservas.some(r=>r.id===p.id))return negar('duplicado');
  if(livro.bloqueado)return negar('bloqueado');
  // UTC é decisão provisória do simulador; servidor define janela confiável.
  const dia=p.agora.toISOString().slice(0,10),mes=dia.slice(0,7);
  const rs=livro.reservas;
  const total=(f:(r:Reserva)=>boolean)=>rs.filter(f).reduce((s,r)=>s+(r.real??r.maximo),0);
  const conta=(r:Reserva)=>r.conta===p.conta;
  const cabe=(usado:number,limite:number)=>Number.isSafeInteger(usado)&&p.maximo<=limite-usado;
  if(rs.filter(r=>conta(r)&&r.real===null).length>=limites.simultaneasConta ||
      !cabe(total(r=>conta(r)&&r.dia===dia),limites.contaDia)||
      !cabe(total(r=>conta(r)&&r.mes===mes),limites.contaMes)||
      !cabe(total(r=>r.dia===dia),limites.globalDia)||
      !cabe(total(r=>r.mes===mes),limites.globalMes)||
      (p.finalidade==='proatividade'&&!cabe(total(r=>conta(r)&&r.dia===dia&&r.finalidade==='proatividade'),limites.proativoDia)))return negar('limite');
  return {estado:'reservado',livro:{...livro,reservas:[...rs,{id:p.id,conta:p.conta,finalidade:p.finalidade,provedor:p.provedor,dia,mes,maximo:p.maximo,real:null}]}};
}
/** Só um recibo confiável do servidor pode informar custo. Ausência de recibo
 * mantém reserva; não presumir custo zero após timeout. Excesso bloqueia novas
 * chamadas, mas registra gasto observado; nenhum débito ao usuário.
 */
export function reconciliarIA(livro:LivroIA,id:string,conta:string,real:number|null) {
  const r=livro.reservas.find(x=>x.id===id&&x.conta===conta);
  if(!r||real===null||!inteiro(real))return {estado:'pendente' as const,livro};
  if(r.real!==null)return {estado:r.real===real?'duplicado' as const:'divergente' as const,livro};
  const excesso=real>r.maximo;
  return {estado:excesso?'excesso' as const:'reconciliado' as const,
    livro:{bloqueado:livro.bloqueado||excesso,reservas:livro.reservas.map(x=>x.id===id?{...x,real}:x)}};
}
