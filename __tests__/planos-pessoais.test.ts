import { criarRascunhoPrograma, copiarEscalaPrograma, atualizarEscalaPrograma, projetarEscalaVinculada, MODELOS_PROGRAMAS } from '../src/dados/regras/modelosProgramas';
import { linhaDoHoje } from '../src/dados/regras/linhaDoTempo';
import { ErroPlano, lerPlanoPessoal, LIMITE_PLANO_BYTES, valorDeMetrica, validarRascunhoPlano, preverEdicaoPlano, preverDiaPlano, diaDoPlano, deslocarDiaPlano, periodoDoIndicador, resumoDoIndicador, opcoesRapidasPlano, compararPrimeiroRegistro, resumirDiaPlano, calendarioPlano, periodosComparacaoPlano, compararPeriodosPlano, ordenarCheckInPlano, normalizarFavoritosPlano, lerAguaVinculadaPlano, fonteCompativelPlano, focoAtividadePlano, destinoAtividadePlano, projetarExcecoesPlano, incrementosRascunhoPlano, somarRascunhoPlano, minutosNoIndicador, horarioAdiadoPlano, tempoProgramaValido, tempoProgramaMs, mesmoTempoPrograma, atividadePuladaPlano } from '../src/dados/regras/planosPessoais';

function exemplo() {
  return {
    format: 'homya.personal-plan', version: 1,
    plan: {
      id: 'modelo-exemplo', name: 'Organização pessoal', description: '', durationDays: 20 as number | null,
      startDate: null as string | null, timezone: 'America/Sao_Paulo', recoveryMode: true,
      dayTypes: [{ id: 'dia-a', name: 'Dia A' }, { id: 'dia-b', name: 'Dia B' }],
      cycle: ['dia-a', 'dia-a', 'dia-b'], cycleAnchorDate: null as string | null,
      phases: [{ id: 'fase-a', name: 'Primeira fase', fromDay: 1, toDay: 10 }],
      activities: [{
        id: 'atividade-a', name: 'Anotar', dayTypeIds: ['dia-a'], time: '10:00' as string | null,
        durationMinutes: 5, fromDay: 1, toDay: null as number | null, instructions: 'Anotar uma ideia.',
        recordMode: 'done', metricId: 'metrica-a' as string | null, target: null,
        unit: null, optional: true, requiresClearance: false, reminder: false,
        references: [{ title: 'Exemplo', url: 'https://example.org/' }],
      }],
      metrics: [{
        id: 'metrica-a', name: 'Disposição', kind: 'rating', unit: 'pontos', min: 0, max: 10,
        direction: 'higher', frequency: 'weekly', lowLabel: 'Baixa', highLabel: 'Alta', target: 0,
      }],
      checkInFrequency: 'weekly',
    },
  };
}
const ler = (x: unknown) => lerPlanoPessoal(JSON.stringify(x));

describe('contrato v1 de planos pessoais', () => {
  it('preserva todos os campos e permite ida e volta sem perda', () => {
    const x = exemplo();
    expect(ler(x)).toEqual(x);
    expect(ler(ler(x))).toEqual(x);
  });
  it('aceita mudança de nomes, horários, instruções e duração sem trocar IDs', () => {
    const x = exemplo();
    const antes = ler(x);
    x.plan.name = 'Outro nome';
    x.plan.dayTypes[0].name = 'Outro dia';
    x.plan.activities[0].name = 'Outra atividade';
    x.plan.activities[0].time = null;
    x.plan.activities[0].instructions = 'Nova instrução';
    x.plan.durationDays = null;
    x.plan.metrics[0].name = 'Outro indicador';
    const depois = ler(x);
    expect(depois.plan.activities[0].id).toBe(antes.plan.activities[0].id);
    expect(depois.plan.metrics[0].id).toBe(antes.plan.metrics[0].id);
    expect(depois.plan.id).toBe(antes.plan.id);
    expect(depois).toEqual(x);
  });
  it('distingue zero de falta de registro', () => {
    const m = ler(exemplo()).plan.metrics[0];
    expect(valorDeMetrica(m, 0)).toBe(0);
    expect(valorDeMetrica(m, null)).toBeNull();
    expect(valorDeMetrica(m, 10)).toBe(10);
    for (const v of [undefined, -1, 11, NaN, Infinity, '0']) expect(() => valorDeMetrica(m, v)).toThrow(ErroPlano);
  });
  it('rejeita versão, formato, JSON e tamanho inválidos', () => {
    expect(() => ler({ ...exemplo(), version: 2 })).toThrow(ErroPlano);
    expect(() => ler({ ...exemplo(), format: 'outro' })).toThrow(ErroPlano);
    expect(() => lerPlanoPessoal('{')).toThrow(ErroPlano);
    expect(() => lerPlanoPessoal('á'.repeat(LIMITE_PLANO_BYTES / 2 + 1))).toThrow(/limite/);
  });
  it('rejeita campos extras, inclusive dados de conta ou chaves perigosas', () => {
    const x = exemplo();
    expect(() => ler({ ...x, household_id: 'exemplo' })).toThrow(/campo desconhecido/);
    expect(() => ler({ ...x, plan: { ...x.plan, user_id: 'exemplo' } })).toThrow(/campo desconhecido/);
    expect(() => lerPlanoPessoal(JSON.stringify(x).replace('"name":"Anotar"', '"name":"Anotar","__proto__":{}'))).toThrow(/campo desconhecido/);
  });
  it('rejeita IDs duplicados e vínculos sem destino', () => {
    const x = exemplo();
    x.plan.activities.push({ ...x.plan.activities[0] });
    expect(() => ler(x)).toThrow(/repetidos/);
    x.plan.activities.pop();
    x.plan.activities[0].metricId = 'inexistente';
    expect(() => ler(x)).toThrow(/indicador inexistente/);
    x.plan.activities[0].metricId = null;
    x.plan.activities[0].dayTypeIds = ['inexistente'];
    expect(() => ler(x)).toThrow(/tipo de dia inexistente/);
    x.plan.activities[0].dayTypeIds = [];
    x.plan.cycle = ['inexistente'];
    expect(() => ler(x)).toThrow(/ciclo sem tipo válido/);
  });
  it('valida datas civis e horários sem presumir início', () => {
    const x = exemplo();
    expect(ler(x).plan.startDate).toBeNull();
    expect(ler(x).plan.cycleAnchorDate).toBeNull();
    x.plan.startDate = '2027-02-29';
    expect(() => ler(x)).toThrow(/data inválida/);
    x.plan.startDate = '2028-02-29';
    expect(ler(x).plan.startDate).toBe('2028-02-29');
    x.plan.activities[0].time = '24:00';
    expect(() => ler(x)).toThrow(/horário inválido/);
  });
  it('rejeita fases e atividades fora do intervalo', () => {
    const x = exemplo();
    x.plan.phases[0].toDay = 21;
    expect(() => ler(x)).toThrow(/fase fora/);
    x.plan.phases[0].toDay = 10;
    x.plan.activities[0].fromDay = 21;
    expect(() => ler(x)).toThrow(/atividade fora/);
  });
  it('aceita somente referências HTTPS sem credenciais', () => {
    const x = exemplo();
    for (const url of ['javascript:alert(1)', 'http://example.org', 'https://user:pass@example.org', 'https://']) {
      x.plan.activities[0].references[0].url = url;
      expect(() => ler(x)).toThrow(/referência HTTPS inválida/);
    }
  });
  it('preserva condições e preferências sem ativar atividades ou lembretes', () => {
    const x = exemplo();
    x.plan.activities[0].requiresClearance = true;
    expect(ler(x).plan.activities[0]).toMatchObject({ requiresClearance: true, reminder: false, optional: true });
  });
});

describe('prévia e edição de planos pessoais', () => {
  it('mantém identidade e histórico previsto ao renomear ou alterar horário e meta', () => {
    const antes = ler(exemplo()).plan;
    const depois = ler(exemplo()).plan;
    depois.name = 'Novo plano';
    depois.activities[0].name = 'Outro nome';
    depois.activities[0].time = '14:20';
    depois.metrics[0].target = 4;
    depois.metrics[0].name = 'Novo indicador';
    const p = preverEdicaoPlano(antes, depois);
    expect(p.atividades.mantidos).toEqual(['atividade-a']);
    expect(p.atividades.alterados).toEqual(['atividade-a']);
    expect(p.indicadores.alterados).toEqual(['metrica-a']);
    expect(p.novasSeries).toEqual([]);
    expect(antes.activities[0].time).toBe('10:00');
  });
  it('separa série quando muda unidade, significado ou faixa da escala', () => {
    const a = ler(exemplo()).plan, b = ler(exemplo()).plan;
    b.metrics[0].max = 20;
    expect(preverEdicaoPlano(a, b).novasSeries).toEqual(['metrica-a']);
    b.metrics[0].max = 10;
    b.metrics[0].direction = 'lower';
    expect(preverEdicaoPlano(a, b).novasSeries).toEqual(['metrica-a']);
  });
  it('mostra adições, remoções para arquivamento e mudança de ordem', () => {
    const a = ler(exemplo()).plan;
    a.activities.push({ ...a.activities[0], id: 'atividade-b' }, { ...a.activities[0], id: 'atividade-c' });
    const b = validarRascunhoPlano(a).plan;
    b.activities = [b.activities[1], b.activities[0], { ...b.activities[0], id: 'atividade-d' }];
    expect(preverEdicaoPlano(a, b).atividades).toEqual({
      novos: ['atividade-d'], mantidos: ['atividade-b', 'atividade-a'], alterados: [],
      arquivar: ['atividade-c'], ordemAlterada: true,
    });
  });
  it('rejeita mudança de identidade e rascunho inconsistente', () => {
    const a = ler(exemplo()).plan, b = ler(exemplo()).plan;
    b.id = 'outro';
    expect(() => preverEdicaoPlano(a, b)).toThrow(/mesma identidade/);
    b.id = a.id;
    b.metrics = [];
    expect(() => preverEdicaoPlano(a, b)).toThrow(/indicador inexistente/);
    b.metrics = a.metrics;
    b.metrics[0].target = NaN;
    expect(() => validarRascunhoPlano(b)).toThrow(/número inválido/);
  });
  it('requer confirmação das datas e respeita começo, fim, fase e tipo de dia', () => {
    const p = ler(exemplo()).plan;
    expect(preverDiaPlano(p, '2028-02-29')).toEqual({ estado: 'confirmar-datas' });
    p.startDate = '2028-02-29';
    p.cycleAnchorDate = '2028-03-01';
    expect(preverDiaPlano(p, '2028-02-28')).toEqual({ estado: 'fora-do-plano' });
    expect(preverDiaPlano(p, '2028-02-29')).toMatchObject({ estado: 'previa', numeroDia: 1, tipo: { id: 'dia-b' }, atividades: [] });
    expect(preverDiaPlano(p, '2028-03-01')).toMatchObject({ estado: 'previa', numeroDia: 2, tipo: { id: 'dia-a' }, fases: [{ id: 'fase-a' }], atividades: [{ id: 'atividade-a' }] });
    expect(preverDiaPlano(p, '2028-03-20')).toEqual({ estado: 'fora-do-plano' });
  });
  it('separa atividades condicionadas e respeita intervalos e dias livres de tipo específico', () => {
    const p = ler(exemplo()).plan;
    p.startDate = p.cycleAnchorDate = '2028-03-01';
    p.activities[0].requiresClearance = true;
    p.activities[0].dayTypeIds = [];
    p.activities[0].fromDay = 2;
    p.activities[0].toDay = 3;
    expect(preverDiaPlano(p, '2028-03-01')).toMatchObject({ atividades: [], condicionadas: [] });
    expect(preverDiaPlano(p, '2028-03-03')).toMatchObject({ atividades: [], condicionadas: [{ id: 'atividade-a' }] });
    expect(preverDiaPlano(p, '2028-03-04')).toMatchObject({ atividades: [], condicionadas: [] });
  });
  it('sinaliza alteração de escala e duração sem recalcular registros passados', () => {
    const a = ler(exemplo()).plan, b = ler(exemplo()).plan;
    b.cycle = ['dia-b', 'dia-a'];
    b.durationDays = null;
    expect(preverEdicaoPlano(a, b)).toMatchObject({ escalaAlterada: true, duracaoAlterada: true });
  });

  it('separa séries ao mudar frequência ou fuso', () => {
    const a = ler(exemplo()).plan, b = ler(exemplo()).plan;
    b.metrics[0].frequency = 'daily';
    expect(preverEdicaoPlano(a,b).novasSeries).toEqual(['metrica-a']);
    b.metrics[0].frequency = a.metrics[0].frequency;
    b.timezone = 'UTC';
    expect(preverEdicaoPlano(a,b).novasSeries).toEqual(['metrica-a']);
  });
  it('rejeita contagens fracionárias e duração negativa', () => {
    const p = ler(exemplo()).plan;
    p.metrics[0].kind = 'count';
    p.metrics[0].min = 0.5;
    expect(() => validarRascunhoPlano(p)).toThrow(/inteiros/);
    p.metrics[0].kind = 'duration'; p.metrics[0].min = -1;
    expect(() => validarRascunhoPlano(p)).toThrow(/negativo/);
  });
});

describe('acompanhamento dos indicadores', () => {
  it('usa a data civil do fuso do plano e segunda-feira para semana',()=>{
    expect(diaDoPlano('America/Sao_Paulo',new Date('2026-11-27T01:00:00Z'))).toBe('2026-11-26');
    expect(periodoDoIndicador('2026-11-29','weekly')).toBe('2026-11-23');
    expect(periodoDoIndicador('2026-11-29','daily')).toBe('2026-11-29');
    expect(deslocarDiaPlano('2028-03-01',-1)).toBe('2028-02-29');
  });
  it('não transforma lacuna em zero, mas considera o zero registrado',()=>{
    expect(resumoDoIndicador([])).toEqual({n:0,media:null,ultimo:null,minimo:null,maximo:null});
    expect(resumoDoIndicador([{period_start:'2026-11-26',value:0},{period_start:'2026-11-24',value:10}])).toEqual({n:2,media:5,ultimo:0,minimo:0,maximo:10});
  });
});

describe('planos na linha do tempo privada',()=>{
  it('intercala atividades por horário sem torná-las tarefas ou alterar a lista',()=>{
    const itens: import('../src/dados/regras/hoje').ItemHoje[]=[];
    const p={id:'p:a',planId:'p',titulo:'Ler',hora:'10:00',feito:false,opcional:true};
    expect(linhaDoHoje(itens,[],540,[p]).map(x=>x.k)).toEqual(['agora','plano']);
    expect(linhaDoHoje(itens,[],660,[p]).map(x=>x.k)).toEqual(['plano','agora']);
    expect(linhaDoHoje(itens,[],540,[{...p,hora:'inválida'}])).toEqual([]);
    expect(itens).toEqual([]);
  });
});

describe('registro rápido e referência inicial',()=>{
  it('oferece somente escalas inteiras curtas e inclui zero',()=>{
    const m=ler(exemplo()).plan.metrics[0];
    expect(opcoesRapidasPlano(m)).toEqual([0,1,2,3,4,5,6,7,8,9,10]);
    expect(opcoesRapidasPlano({...m,max:100})).toEqual([]);
    expect(opcoesRapidasPlano({...m,min:0.5})).toEqual([]);
    expect(opcoesRapidasPlano({...m,kind:'quantity'})).toEqual([]);
  });
  it('compara somente observações com datas distintas e preserva zero',()=>{
    const a={period_start:'2026-11-26',value:10}, b={period_start:'2026-11-27',value:0};
    expect(compararPrimeiroRegistro(a,b)).toBe(-10);
    expect(compararPrimeiroRegistro(null,b)).toBeNull();
    expect(compararPrimeiroRegistro(a,a)).toBeNull();
    expect(compararPrimeiroRegistro(b,a)).toBeNull();
  });
});

describe('progresso privado do dia',()=>{
  it('conta somente atividades marcáveis previstas e indicadores diários registrados',()=>{
    const p=ler(exemplo()).plan;p.startDate='2026-11-27';p.cycleAnchorDate=p.startDate;
    p.metrics[0].frequency='daily';p.activities.push({...p.activities[0],id:'cond',requiresClearance:true},{...p.activities[0],id:'link',recordMode:'link'},{...p.activities[0],id:'outro',dayTypeIds:['dia-b']});
    const series=[{id:'s',metric_id:'metrica-a',frequency:'daily'},{id:'w',metric_id:'metrica-a',frequency:'weekly'}];
    const registros=[{series_id:'s',period_start:'2026-11-27',value:0}];
    expect(resumirDiaPlano(p,p.startDate,['atividade-a','cond','outro'],series,registros)).toEqual({numeroDia:1,duracao:20,fase:'Primeira fase',atividades:1,feitas:1,indicadores:1,registrados:1});
    p.checkInFrequency='off';expect(resumirDiaPlano(p,p.startDate,[],series,registros)?.indicadores).toBe(0);
    expect(resumirDiaPlano(p,'2026-11-26',[],series,registros)).toBeNull();
  });
});

describe('P1 calendário histórico e comparações privadas',()=>{
  const modelo=()=>{const p=ler(exemplo()).plan;p.startDate='2026-11-27';p.cycleAnchorDate=p.startDate;return p;};
  it('escolhe revisão efetiva, preserva passado e distingue futuro de ausência',()=>{
    const p=modelo(),q={...p,dayTypes:p.dayTypes.map(t=>({...t,name:'Novo '+t.name}))};
    const c=calendarioPlano([{revision:2,effective_on:'2026-11-29',plano:q},{revision:1,effective_on:'2026-11-27',plano:p}],'2026-11-26','2026-11-30','2026-11-29',[{on_day:'2026-11-27',activity_id:'atividade-a'},{on_day:'2026-11-27',activity_id:'atividade-a'}]);
    expect(c.map(d=>[d.revision,d.tipo,d.marcadas])).toEqual([[null,null,0],[1,'Dia A',1],[1,'Dia A',0],[2,'Novo Dia B',0],[2,'Novo Dia A',null]]);
  });
  it('separa atividades condicionadas e sem registro marcável da previsão',()=>{
    const p=modelo();p.activities.push({...p.activities[0],id:'cond',requiresClearance:true},{...p.activities[0],id:'info',recordMode:'none'});
    const [d]=calendarioPlano([{revision:1,effective_on:p.startDate!,plano:p}],p.startDate!,p.startDate!,p.startDate!,[]);
    expect(d.previstas).toBe(1);
    expect(d.marcadas).toBe(0);
  });
  it('limita calendário e aceita fevereiro bissexto',()=>{
    expect(calendarioPlano([],'2028-02-01','2028-02-29','2028-02-29',[])).toHaveLength(29);
    expect(()=>calendarioPlano([],'2028-01-01','2028-02-02','2028-02-02',[])).toThrow(ErroPlano);
    expect(()=>calendarioPlano([],'2028-02-02','2028-02-01','2028-02-02',[])).toThrow(ErroPlano);
  });
  it('compara sete dias completos anteriores, sem atribuir zero a lacunas',()=>{
    const entradas=[{period_start:'2026-11-26',value:0},{period_start:'2026-11-25',value:4},{period_start:'2026-11-19',value:6},{period_start:'2026-11-27',value:10}];
    const r=compararPeriodosPlano(entradas,'2026-11-27','daily','semana');
    expect(r.atual).toMatchObject({inicio:'2026-11-20',fim:'2026-11-26',n:2,possiveis:7,media:2});
    expect(r.anterior).toMatchObject({inicio:'2026-11-13',fim:'2026-11-19',n:1,media:6});
    expect(r.diferenca).toBe(-4);
  });
  it('alinha quatro semanas fechadas às segundas, sem incluir a semana em curso',()=>{
    const p=periodosComparacaoPlano('2026-11-27','weekly','mes');
    expect(p).toEqual({n:4,passo:7,atual:{inicio:'2026-10-26',fim:'2026-11-16'},anterior:{inicio:'2026-09-28',fim:'2026-10-19'}});
    const r=compararPeriodosPlano([{period_start:'2026-11-23',value:10},{period_start:'2026-11-16',value:0}],'2026-11-27','weekly','mes');
    expect(r.atual.n).toBe(1);expect(r.atual.media).toBe(0);expect(r.diferenca).toBeNull();
  });
  it('não calcula diferença quando faltam observações de um período',()=>{
    const r=compararPeriodosPlano([],'2026-11-27','daily','mes');
    expect(r.atual.possiveis).toBe(30);expect(r.anterior.media).toBeNull();expect(r.diferenca).toBeNull();
  });
  it('organiza favoritos por série, mantém zero registrado e respeita filtros',()=>{
    const p=modelo();p.metrics.push({...p.metrics[0],id:'outra',frequency:'daily'});
    const s=[{id:'a',metric_id:'metrica-a',frequency:'weekly'},{id:'b',metric_id:'outra',frequency:'daily'},{id:'x',metric_id:'removida',frequency:'daily'}];
    const e=[{series_id:'a',period_start:'2026-11-23',value:0}];
    const lista=ordenarCheckInPlano(p,'2026-11-27',s,e,['a','x'],'todos');
    expect(lista.map(x=>[x.serie.id,x.registrado,x.favorito])).toEqual([['a',true,true],['b',false,false]]);
    expect(ordenarCheckInPlano(p,'2026-11-27',s,e,['a'],'pendentes').map(x=>x.serie.id)).toEqual(['b']);
    expect(ordenarCheckInPlano(p,'2026-11-27',s,e,['a'],'favoritos').map(x=>x.serie.id)).toEqual(['a']);
    p.checkInFrequency='off';expect(ordenarCheckInPlano(p,'2026-11-27',s,e,['a'],'todos')).toEqual([]);
  });
});

describe('preferências e vínculos privados de planos',()=>{
  const fonte={id:'agua',created_by:'dono',household_id:'casa',private:true,kind:'water',status:'active'};
  const vinculo={goalId:'agua',householdId:'casa',timezone:'America/Sao_Paulo'};
  const m={...ler(exemplo()).plan.metrics[0],kind:'quantity' as const,frequency:'daily' as const,unit:'ml',min:0,max:5000};
  const e={goal_id:'agua',user_id:'dono',household_id:'casa',on_day:'2026-11-27',amount:0};
  const lerAgua=(xs:typeof e[],f:typeof fonte|null=fonte,metrica=m,fuso=vinculo.timezone)=>lerAguaVinculadaPlano('dono',f,vinculo,fuso,metrica,e.on_day,xs);
  it('ordena favoritos explicitamente e não reaproveita séries ausentes',()=>{
    expect(normalizarFavoritosPlano(['b','a','b','removida'],[{id:'a'},{id:'b'},{id:'nova'}])).toEqual(['b','a']);
  });
  it('diferencia zero explícito de ausência e ignora registros de outra origem',()=>{
    expect(lerAgua([e])).toEqual({estado:'registrado',valor:0});
    expect(lerAgua([{...e,user_id:'outro'},{...e,household_id:'outra'},{...e,on_day:'2026-11-26'}])).toEqual({estado:'sem-registro',valor:null});
    expect(lerAgua([{...e,amount:1400}])).toEqual({estado:'registrado',valor:1400});
  });
  it('nega fonte compartilhada, de outro dono, removida, pausada ou de outra casa',()=>{
    for(const f of [null,{...fonte,private:false},{...fonte,created_by:'outro'},{...fonte,household_id:'outra'},{...fonte,status:'paused'},{...fonte,id:'outra'}])expect(lerAgua([e],f)).toEqual({estado:'indisponivel',valor:null});
  });
  it('recusa fuso diferente, unidade incompatível e valores conflitantes',()=>{
    expect(lerAgua([e],fonte,m,'UTC').estado).toBe('incompativel');
    expect(lerAgua([e],fonte,{...m,unit:'L'}).estado).toBe('incompativel');
    expect(lerAgua([e,e]).estado).toBe('incompativel');
    expect(lerAgua([{...e,amount:5001}]).estado).toBe('incompativel');
  });
});

it('vínculos aceitam apenas combinações explícitas de unidade e frequência',()=>{
  for(const [tipo,kind,unit] of [['water','quantity','ml'],['water','quantity','L'],['sleep','duration','h'],['sleep','duration','min'],['run','quantity','km'],['study','duration','min'],['calm','count','sessões'],['gym','count','dias']]){
    expect(fonteCompativelPlano({kind,unit,frequency:'daily'},tipo)).toBe(true);
    expect(fonteCompativelPlano({kind,unit,frequency:'weekly'},tipo)).toBe(false);
    expect(fonteCompativelPlano({kind,unit:'incompatível',frequency:'daily'},tipo)).toBe(false);
  }
  expect(fonteCompativelPlano({kind:'quantity',unit:'ml',frequency:'daily'},'sleep')).toBe(false);
});

it('navegação contextual por ID não confunde atividades com o mesmo nome',()=>{
  const xs=[{id:'a',name:'Igual'},{id:'b',name:'Igual'}];
  expect(focoAtividadePlano(xs,'b')).toEqual({itens:[xs[1]],encontrada:true});
  expect(focoAtividadePlano(xs,'removida')).toEqual({itens:[],encontrada:false});
  expect(focoAtividadePlano(xs)).toEqual({itens:xs,encontrada:true});
});


test('destino de atividade preserva a data e seleciona o indicador apenas para registro',()=>{
  const p={activityId:'a',metricId:'m',day:'2026-11-27'};
  expect(destinoAtividadePlano(p)).toEqual({secao:'dia',atividade:'a',dia:'2026-11-27'});
  expect(destinoAtividadePlano(p,'adiar')).toEqual({secao:'dia',atividade:'a',dia:'2026-11-27',editarDia:true});
  expect(destinoAtividadePlano(p,true)).toEqual({secao:'indicadores',indicador:'m',dia:'2026-11-27'});
  expect(destinoAtividadePlano({activityId:'a',day:p.day},true)).toEqual({secao:'dia',atividade:'a',dia:p.day});
});

it('exceção de horário e duração afeta somente a data e revisão efetivas, sem alterar o original',()=>{
  const x=exemplo();x.plan.startDate='2026-11-27';x.plan.cycleAnchorDate='2026-11-27';const p=ler(x).plan;
  const e={activity_id:'atividade-a',on_day:'2026-11-27',revision:1,active:true,time_of_day:'13:30',duration_minutes:20};
  const a=projetarExcecoesPlano(p,'2026-11-27',1,[e]);expect(a.estado==='previa'&&a.atividades[0].time).toBe('13:30');
  const b=projetarExcecoesPlano(p,'2026-11-28',1,[e]);expect(b.estado==='previa'&&b.atividades[0].time).toBe('10:00');
  const c=projetarExcecoesPlano(p,'2026-11-27',2,[e]);expect(c.estado==='previa'&&c.atividades[0].time).toBe('10:00');
  const d=projetarExcecoesPlano(p,'2026-11-27',1,[{...e,active:false}]);expect(d.estado==='previa'&&d.atividades[0].time).toBe('10:00');
  const z=projetarExcecoesPlano(p,'2026-11-27',1,[{...e,time_of_day:null,duration_minutes:null}]);expect(z.estado==='previa'&&z.atividades[0].time).toBeNull();
  expect(p.activities[0].time).toBe('10:00');
});

describe('ações rápidas privadas do plano',()=>{
  const base=ler(exemplo()).plan.metrics[0];
  it('incrementa apenas contagem ou duração em minutos e respeita a escala',()=>{
    const c={...base,kind:'count' as const,min:0,max:3};
    expect(incrementosRascunhoPlano(c)).toEqual([1]);
    expect(somarRascunhoPlano(c,'',1)).toBe(1);
    expect(somarRascunhoPlano(c,'2',1)).toBe(3);
    expect(somarRascunhoPlano(c,'3',1)).toBeNull();
    expect(somarRascunhoPlano(c,'abc',1)).toBeNull();
    expect(somarRascunhoPlano(c,'-1',1)).toBeNull();
    expect(somarRascunhoPlano(base,'1',1)).toBeNull();
    const m={...base,kind:'duration' as const,unit:'minutos',max:60};
    expect(minutosNoIndicador(m)).toBe(true);
    expect(incrementosRascunhoPlano(m)).toEqual([1,5,10]);
    expect(somarRascunhoPlano(m,'20',5)).toBe(25);
    expect(minutosNoIndicador({...m,unit:'horas'})).toBe(false);
  });
  it('adia no fuso do plano sem ultrapassar a data civil',()=>{
    expect(horarioAdiadoPlano('America/Sao_Paulo','2026-11-27',30,new Date('2026-11-27T15:10:00Z'))).toBe('12:40');
    expect(horarioAdiadoPlano('America/Sao_Paulo','2026-11-27',15,new Date('2026-11-28T02:50:00Z'))).toBeNull();
    expect(horarioAdiadoPlano('America/Sao_Paulo','2026-11-26',15,new Date('2026-11-27T15:10:00Z'))).toBeNull();
  });
});

test('modelos públicos criam rascunhos independentes e válidos na data civil do usuário',()=>{
  const agora=new Date('2026-11-28T01:30:00Z');
  for(const modelo of MODELOS_PROGRAMAS){
    const a=criarRascunhoPrograma(modelo.id,'copia-a','America/Sao_Paulo',agora);
    const b=criarRascunhoPrograma(modelo.id,'copia-b','America/Sao_Paulo',agora);
    expect(a.startDate).toBe('2026-11-27');
    expect(a.cycleAnchorDate).toBe(a.startDate);
    expect(a.id).not.toBe(b.id);
    expect(a.activities.length).toBeGreaterThan(0);
    expect(a.activities.every(x=>!x.reminder&&!x.requiresClearance)).toBe(true);
    expect(preverDiaPlano(a,'2026-11-27').estado).toBe('previa');
    expect(validarRascunhoPlano(a).plan).toEqual(a);
    a.activities[0].name='Personalizado';
    expect(b.activities[0].name).not.toBe('Personalizado');
    expect(modelo.atividades[0].name).not.toBe('Personalizado');
  }
  expect(()=>criarRascunhoPrograma('inexistente','copia','UTC',agora)).toThrow();
});

test('cópia opcional da escala preserva âncora, ignora exceções e não copia blocos',()=>{
  const p=criarRascunhoPrograma('estudos-v1','teste','UTC',new Date('2026-11-28T12:00:00Z'));
  const cfg={v:1 as const,tipos:[{id:'trab',nome:'Trabalho',icone:'trabalho',blocos:[{id:'b',t:'Turno'}]},{id:'folga',nome:'Folga',icone:'folga',blocos:[]}],escalas:[{desde:'2026-11-27',nome:'12x36',ciclo:['trab','folga']}],trocas:{'2026-11-28':'trab'}};
  const copia=copiarEscalaPrograma(p,cfg);
  expect(copia?.cycleAnchorDate).toBe('2026-11-27');
  expect(copia?.dayTypes.map(x=>x.name)).toEqual(['Trabalho','Folga']);
  expect(copia?.activities).toEqual(p.activities);
  const dia=preverDiaPlano(copia,'2026-11-28');
  expect(dia.estado==='previa'&&dia.tipo.name).toBe('Folga');
  expect(p.dayTypes).toEqual([{id:'dia',name:'Meu dia'}]);
  const semana=copiarEscalaPrograma(p,{...cfg,escalas:[{desde:'2026-11-27',nome:'Semana',semana:['folga','trab','trab','trab','trab','trab','folga']}]});
  const sabado=preverDiaPlano(semana,'2026-11-28');
  expect(sabado.estado==='previa'&&sabado.tipo.name).toBe('Folga');
  expect(copiarEscalaPrograma(p,{...cfg,escalas:[]})).toBeNull();
});

test('cronômetro local limita tempo à data civil, sem transferir minutos ou aceitar outra série',()=>{
  const inicio=Date.parse('2026-11-28T02:55:00Z');
  const t={plano:'p',serie:'s',revisao:1,dia:'2026-11-27',fuso:'America/Sao_Paulo',inicio,contado:60000};
  expect(tempoProgramaValido(t)).toBe(true);
  expect(tempoProgramaMs(t,inicio-1000)).toBe(60000);
  expect(tempoProgramaMs(t,inicio+120000)).toBe(180000);
  expect(tempoProgramaMs(t,inicio+600000)).toBe(360000);
  expect(tempoProgramaMs({...t,inicio:null},inicio+600000)).toBe(60000);
  expect(tempoProgramaValido({...t,dia:'2026-11-28'})).toBe(false);
  expect(tempoProgramaValido({...t,contado:-1})).toBe(false);
  expect(mesmoTempoPrograma(t,{...t,serie:'outra'})).toBe(false);
  expect(mesmoTempoPrograma(t,{...t,revisao:2})).toBe(false);
  expect(mesmoTempoPrograma(t,t)).toBe(true);
});

test('pular não conta como feito e só afeta a ocorrência da revisão correta',()=>{
  const p=criarRascunhoPrograma('estudos-v1','teste','UTC',new Date('2026-11-28T12:00:00Z'));
  const dia='2026-11-28',id=p.activities[0].id;
  const x={activity_id:id,on_day:dia,revision:1,active:false,time_of_day:null,duration_minutes:null,skipped:true};
  expect(atividadePuladaPlano([x],id,dia,1)).toBe(true);
  expect(atividadePuladaPlano([x],id,dia,2)).toBe(false);
  expect(atividadePuladaPlano([x],id,'2026-11-29',1)).toBe(false);
  expect(resumirDiaPlano(p,dia,[],[],[],[id])).toMatchObject({atividades:1,feitas:0});
  expect(resumirDiaPlano(p,dia,[],[],[])).toMatchObject({atividades:2,feitas:0});
});

test('atualizar escala preserva início e restrições de atividades ou recusa remapeamento',()=>{
  const p=criarRascunhoPrograma('estudos-v1','teste','UTC',new Date('2026-11-28T12:00:00Z'));
  const cfg={v:1 as const,tipos:[{id:'trab',nome:'Trabalho',icone:'trabalho',blocos:[]},{id:'folga',nome:'Folga',icone:'folga',blocos:[]}],escalas:[{desde:'2026-11-27',nome:'12x36',ciclo:['trab','folga']}]};
  const base=copiarEscalaPrograma(p,cfg)!;
  base.activities[0].dayTypeIds=[base.dayTypes[0].id];
  const alterada={...cfg,escalas:[...cfg.escalas,{desde:'2026-11-29',nome:'Outra',ciclo:['folga','trab']}]};
  const nova=atualizarEscalaPrograma(base,alterada,'2026-11-29');
  expect(nova?.startDate).toBe(base.startDate);
  expect(nova?.activities).toEqual(base.activities);
  expect(nova?.cycleAnchorDate).toBe('2026-11-29');
  expect(nova?.cycle[0]).toBe(base.dayTypes[1].id);
  expect(atualizarEscalaPrograma(base,{...cfg,escalas:[{desde:'2026-11-29',nome:'Folga',ciclo:['folga']}]},'2026-11-29')).toBeNull();
});

test('vínculo da escala usa IDs mesmo quando os nomes mudam e não altera o histórico',()=>{
  const p=criarRascunhoPrograma('estudos-v1','teste','UTC',new Date('2026-11-28T12:00:00Z'));
  const cfg={v:1 as const,tipos:[{id:'t',nome:'Trabalho',icone:'trabalho',blocos:[]},{id:'f',nome:'Folga',icone:'folga',blocos:[]}],escalas:[{desde:'2026-11-27',nome:'12x36',ciclo:['t','f']},{desde:'2026-12-01',nome:'Invertida',ciclo:['f','t']}],trocas:{'2026-12-01':'t'}};
  const base=copiarEscalaPrograma(p,cfg)!;
  const v={fuso:'UTC',tipos:{t:base.dayTypes[0].id,f:base.dayTypes[1].id}};
  base.activities[0].dayTypeIds=[v.tipos.t];
  expect(projetarEscalaVinculada(base,cfg,v,'2026-11-29').estado).toBe('igual');
  const renomeada={...cfg,tipos:cfg.tipos.map(t=>({...t,nome:'Outro '+t.nome}))};
  const nova=projetarEscalaVinculada(base,renomeada,v,'2026-12-01');
  expect(nova.estado).toBe('atualizar');
  if(nova.estado!=='atualizar'){throw Error('Esperava projeção');}
  expect(nova.plano.cycle).toEqual([v.tipos.f,v.tipos.t]);
  expect(nova.plano.activities).toEqual(base.activities);
  expect(nova.plano.startDate).toBe(base.startDate);
  expect(nova.plano.dayTypes).toEqual(base.dayTypes);
  expect(base.cycle).toEqual([v.tipos.t,v.tipos.f]);
  expect(projetarEscalaVinculada(base,cfg,{...v,fuso:'America/Sao_Paulo'},'2026-12-01').estado).toBe('fuso-diferente');
  expect(projetarEscalaVinculada(base,cfg,{fuso:'UTC',tipos:{t:v.tipos.t}},'2026-12-01')).toEqual({estado:'tipos-sem-vinculo',ids:['f']});
  expect(projetarEscalaVinculada(base,{...cfg,escalas:[]},v,'2026-12-01').estado).toBe('sem-escala');
});
