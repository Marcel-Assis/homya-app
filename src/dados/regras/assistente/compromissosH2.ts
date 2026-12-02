import { validarConsultaPrimeiraFatia, validarPedidoPrimeiraFatia, type ItemPrimeiraFatia } from './primeiraFatia';

type Compromisso = Extract<ItemPrimeiraFatia,{tipo:'compromisso'}>;
type Dados = {titulo:string;dia:string;hora:string;fim:string};
type Resultado =
  | {estado:'invalido'|'recorte_incompleto'|'alvo_obsoleto'}
  | {estado:'revisar';dados:Dados;conflitos:Compromisso[];semDuracao:Compromisso[];
      tarefasSemDuracao:Extract<ItemPrimeiraFatia,{tipo:'tarefa'}>[]};

/** Prova de revisão manual, somente leitura. O período é civil no fuso da
 * projeção; horários são locais. Não fornece autorização, comando, UUID,
 * garantia de disponibilidade nem permissão para mover compromisso pela IA.
 * A comparação futura no servidor precisa ser transacional e revalidada.
 */
export function revisarCompromissoH2(entrada:unknown, periodo:unknown, resposta:unknown):Resultado {
  const q=validarPedidoPrimeiraFatia(periodo);
  if (!q.ok || q.pedido.tipo!=='consultar' || typeof entrada!=='object' || entrada===null ||
      Array.isArray(entrada) || !('tipo' in entrada)) return {estado:'invalido'};
  const tipo=entrada.tipo;
  if (tipo!=='criar' && tipo!=='editar') return {estado:'invalido'};
  const esperadas=tipo==='criar'?['tipo','titulo','dia','hora','fim']:['tipo','titulo','dia','hora','fim','ref','revisao'];
  const chaves=Object.keys(entrada);
  if (chaves.length!==esperadas.length || !esperadas.every(k=>Object.prototype.hasOwnProperty.call(entrada,k))) return {estado:'invalido'};
  if (!('titulo' in entrada) || !('dia' in entrada) || !('hora' in entrada) || !('fim' in entrada) ||
      typeof entrada.hora!=='string' || typeof entrada.fim!=='string') return {estado:'invalido'};
  const {inicio,fim,fuso}=q.pedido;
  // Usar o validador canônico de projeção também para os campos do rascunho.
  const candidato=validarConsultaPrimeiraFatia(q.pedido,{
    versao:1,inicio,fim,fuso,estado:'completo',itens:[
      {tipo:'compromisso',ref:'c1',revisao:0,titulo:entrada.titulo,dia:entrada.dia,hora:entrada.hora,fim:entrada.fim},
    ],
  });
  if (candidato.estado!=='completo') return {estado:'invalido'};
  const item=candidato.itens[0];
  if (item.tipo!=='compromisso' || item.hora===null || item.fim===null) return {estado:'invalido'};
  const projecao=validarConsultaPrimeiraFatia(q.pedido,resposta);
  if (projecao.estado!=='completo') return {estado:'recorte_incompleto'};
  let alvo:string|null=null;
  if (tipo==='editar') {
    if (!('ref' in entrada) || !('revisao' in entrada)) return {estado:'invalido'};
    const ref=entrada.ref,revisao=entrada.revisao;
    const atual=projecao.itens.find(i=>i.tipo==='compromisso' && i.ref===ref && i.revisao===revisao);
    if (!atual) return {estado:'alvo_obsoleto'};
    alvo=atual.ref;
  }
  const dados={titulo:item.titulo,dia:item.dia,hora:item.hora,fim:item.fim};
  const conflitos:Compromisso[]=[],semDuracao:Compromisso[]=[];
  const tarefasSemDuracao:Extract<ItemPrimeiraFatia,{tipo:'tarefa'}>[]=[];
  for (const i of projecao.itens) {
    if (i.dia!==dados.dia || i.ref===alvo) continue;
    if (i.tipo==='tarefa') {
      if (i.estado==='aberta' && (i.hora===null || i.hora<dados.fim)) tarefasSemDuracao.push(i);
    } else if (i.hora===null || i.fim===null) {
      if (i.hora===null || i.hora<dados.fim) semDuracao.push(i);
    } else if (i.hora<dados.fim && dados.hora<i.fim) {
      conflitos.push(i);
    }
  }
  return {estado:'revisar',dados,conflitos,semDuracao,tarefasSemDuracao};
}
