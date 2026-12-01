// Modelo de demonstração, sem rede, sem persistência e sem dados reais.
export const HOJE = '2026-12-01';
export const HORA = '10:40';
export function diaValido(dia) {
  if (typeof dia !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(dia)) return false;
  const d = new Date(dia + 'T00:00:00Z');
  return Number.isFinite(+d) && d.toISOString().slice(0, 10) === dia;
}
export const horaValida = hora => hora === null || typeof hora === 'string' && /^(?:[01]\d|2[0-3]):[0-5]\d$/.test(hora);
export function somarDia(dia, n) {
  if (!diaValido(dia) || !Number.isInteger(n)) throw Error('Data inválida');
  const d = new Date(dia + 'T00:00:00Z');
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}
export function exemplo() {
  return [
    { id:'t1', tipo:'tarefa', titulo:'Organizar documentos', dia:'2026-11-30', hora:null, estado:'aberta', revisao:0 },
    { id:'t2', tipo:'tarefa', titulo:'Revisar planejamento', dia:HOJE, hora:'09:00', estado:'concluida', revisao:0 },
    { id:'c1', tipo:'compromisso', titulo:'Consulta agendada', dia:HOJE, hora:'11:30', fim:'12:00', revisao:0 },
    { id:'t3', tipo:'tarefa', titulo:'Separar material de estudo', dia:HOJE, hora:'14:00', estado:'aberta', revisao:0 },
    { id:'t4', tipo:'tarefa', titulo:'Preparar lista de compras', dia:HOJE, hora:null, estado:'aberta', revisao:0 },
    { id:'c2', tipo:'compromisso', titulo:'Encontro com amigos', dia:'2026-12-03', hora:'18:00', fim:'19:00', revisao:0 },
    { id:'t5', tipo:'tarefa', titulo:'Revisar orçamento', dia:'2026-12-02', hora:null, estado:'aberta', revisao:0 }
  ];
}
const ordem = (a,b) => a.dia.localeCompare(b.dia) || (a.hora ?? '99:99').localeCompare(b.hora ?? '99:99') || a.id.localeCompare(b.id);
export function visao(registros, dia, hoje = HOJE) {
  if (!diaValido(dia) || !diaValido(hoje)) throw Error('Data inválida');
  const doDia = registros.filter(r => r.dia === dia).sort(ordem);
  const pendentes = dia === hoje ? registros.filter(r => r.tipo === 'tarefa' && r.estado === 'aberta' && r.dia < hoje).sort(ordem) : [];
  const ativos = doDia.filter(r => r.tipo === 'compromisso' || r.estado === 'aberta');
  const tarefas = doDia.filter(r => r.tipo === 'tarefa');
  const concluidas = tarefas.filter(r => r.estado === 'concluida');
  return { pendentes, comHora:ativos.filter(r => r.hora !== null), semHora:ativos.filter(r => r.hora === null), concluidas,
    total:tarefas.length, feitas:concluidas.length };
}
export function proximo(registros, dia, hora) {
  if (!horaValida(hora) || hora === null) return null;
  return visao(registros,dia).comHora.find(r => r.hora >= hora) ?? null;
}
export function semana(registros, inicio) {
  return Array.from({length:7}, (_,i) => {
    const dia = somarDia(inicio,i);
    return { dia, registros:registros.filter(r => r.dia === dia).sort(ordem) };
  });
}
const falha = (registros, motivo) => ({ ok:false, registros, motivo });
export function aplicar(registros, acao) {
  // Todo comando de edição tem revisão esperada. Um compromisso nunca é concluído ou movido por este protótipo.
  if (acao.tipo === 'criar') {
    const titulo = typeof acao.titulo === 'string' ? acao.titulo.trim() : '';
    if (!titulo || titulo.length > 120 || !diaValido(acao.dia) || !horaValida(acao.hora) || typeof acao.id !== 'string' || !acao.id || registros.some(r => r.id === acao.id)) return falha(registros,'Tarefa inválida ou duplicada.');
    return {ok:true,registros:[...registros,{id:acao.id,tipo:'tarefa',titulo,dia:acao.dia,hora:acao.hora,estado:'aberta',revisao:0}]};
  }
  const atual = registros.find(r => r.id === acao.id);
  if (!atual || atual.tipo !== 'tarefa') return falha(registros,'Ação não disponível para este registro.');
  if (atual.revisao !== acao.revisao) return falha(registros,'O registro mudou. Revise antes de tentar novamente.');
  let novo;
  if (acao.tipo === 'concluir' && atual.estado === 'aberta') novo = {...atual,estado:'concluida'};
  else if (acao.tipo === 'reabrir' && atual.estado === 'concluida') novo = {...atual,estado:'aberta'};
  else if (acao.tipo === 'reagendar' && atual.estado === 'aberta' && diaValido(acao.dia) && horaValida(acao.hora)) novo = {...atual,dia:acao.dia,hora:acao.hora};
  else return falha(registros,'Ação inválida neste estado.');
  return {ok:true,registros:registros.map(r => r.id === atual.id ? {...novo,revisao:atual.revisao+1} : r)};
}
