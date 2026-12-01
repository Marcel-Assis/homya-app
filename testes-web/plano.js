/* Plano puro: sem browser, rede, app ou dependência externa. Full é o padrão e a única prova de release. */
const TEMAS = [['light',375],['dark',344]];
function plano(lista, args = [], ambiente = {}) {
  if (!Array.isArray(lista) || !lista.length || new Set(lista).size !== lista.length) throw Error('Inventário de rotas vazio ou duplicado');
  let modo = 'full', prints, workers = Number(ambiente.HOMYA_WEB_WORKERS || 4);
  const rotas = [], grupos = [];
  const prefixes = {
    organizacao: ['/', '/tarefas', '/hoje', '/rotina', '/habito', '/projeto', '/eu'],
    compras: ['/', '/compras', '/mercado', '/historico', '/dinheiro', '/conta'],
    casa: ['/', '/casa', '/comodo', '/pedidos', '/notas'],
  };
  for (let i=0;i<args.length;i++) {
    const a=args[i];
    if (a==='--modo') modo=args[++i];
    else if (a==='--rota') rotas.push(args[++i]);
    else if (a==='--grupo') grupos.push(args[++i]);
    else if (a==='--workers') workers=Number(args[++i]);
    else if (a==='--prints') prints=args[++i];
    else if (!a.startsWith('-') && !prints) prints=a; // compatibilidade dos scripts de prints existentes
    else throw Error('Argumento desconhecido: '+a);
  }
  if (!['quick','integration','full'].includes(modo) || !Number.isInteger(workers) || workers<1 || workers>4) throw Error('Modo ou quantidade de workers inválidos');
  if (rotas.some(x=>!lista.includes(x)) || grupos.some(x=>!Object.hasOwn(prefixes,x))) throw Error('Rota ou grupo desconhecido');
  if (modo==='full' && (rotas.length||grupos.length)) throw Error('Full não aceita redução de cobertura');
  if (modo==='quick' && (!rotas.length||grupos.length)) throw Error('Quick exige rotas explícitas');
  if (modo==='integration' && !grupos.length) throw Error('Integration exige grupo');
  const selecionadas=modo==='full'?lista:lista.filter(x=>rotas.includes(x)||grupos.some(g=>prefixes[g].some(p=>x===p||(p!=='/'&&x.startsWith(p+'/')))));
  if (!selecionadas.length) throw Error('Nenhuma rota selecionada');
  const casos=TEMAS.flatMap(([tema,largura])=>selecionadas.map(rota=>({tema,largura,rota})));
  // Contextos não misturam temas. Número de workers é máximo; alterna lotes por tema.
  const tarefas=TEMAS.flatMap(([tema,largura])=>{
    const n=Math.min(selecionadas.length,Math.max(1,Math.floor(workers/2)));
    return Array.from({length:n},(_,i)=>({tema,largura,rotas:selecionadas.filter((_,k)=>k%n===i)}));
  });
  return {modo,prints,workers,selecionadas,casos,tarefas};
}
module.exports={plano};
