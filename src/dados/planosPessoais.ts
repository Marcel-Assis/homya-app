/* Dados da conta, nunca da casa. Apenas memória; não compartilhar cache,
   não guardar informações de saúde em AsyncStorage. Toda mutação usa faixa privada da fila. */
import { supabase } from './supabase';
import { chamarFuncaoPrivada, novoId } from './fila';
import type { Database, Json } from './banco.tipos';
import { diaDoPlano, deslocarDiaPlano, lerPlanoPessoal, periodoDoIndicador, type PlanoPessoalV1 } from './regras/planosPessoais';
type Row<T extends keyof Database['public']['Tables']> = Database['public']['Tables'][T]['Row'];
export type PlanoSalvo = Row<'personal_plans'> & { nome: string };
export type SeriePlano = Row<'personal_plan_series'>;
export type RevisaoPlano = { revision: number; effective_on: string; plano: PlanoPessoalV1 };
export type DiaSalvo = { revisao: RevisaoPlano | null; dia: string; series: SeriePlano[]; registros: Row<'personal_plan_entries'>[]; atividades: Row<'personal_plan_activity_entries'>[] };
type Args = Database['public']['Functions']['personal_plan_mutate']['Args'];
export type OperacaoPlano = Args;
const mensagem = () => new Error('Não foi possível carregar os planos. Confira a conexão.');
async function verificarConta(owner: string) {
  const s = await supabase.auth.getSession();
  if (s.data.session?.user.id !== owner) throw mensagem();
}
function modelo(doc: Json) {
  return lerPlanoPessoal(JSON.stringify(doc)).plan;
}
export async function listarPlanosPessoais(owner: string): Promise<PlanoSalvo[]> {
  await verificarConta(owner);
  const r = await supabase.from('personal_plans').select('*,personal_plan_revisions!personal_plans_revision_fk(nome:document->plan->>name)').eq('owner_id',owner).order('updated_at',{ascending:false}).limit(200);
  if (r.error) throw mensagem();
  await verificarConta(owner);
  return (r.data ?? []).map(x => {
    const { personal_plan_revisions: rel, ...row } = x;
    const ligado = Array.isArray(rel) ? rel[0] : rel;
    const nome = ligado && typeof ligado === 'object' && 'nome' in ligado && typeof ligado.nome === 'string' ? ligado.nome : 'Plano pessoal';
    return { ...row, nome };
  });
}
export async function lerUltimaRevisao(owner: string, plano: PlanoSalvo): Promise<RevisaoPlano> {
  await verificarConta(owner);
  const r = await supabase.from('personal_plan_revisions').select('revision,effective_on,document').eq('owner_id',owner).eq('plan_id',plano.id).eq('revision',plano.current_revision).single();
  if (r.error || !r.data) throw mensagem();
  await verificarConta(owner);
  return { revision:r.data.revision, effective_on:r.data.effective_on, plano:modelo(r.data.document) };
}
export async function lerDiaPlano(owner: string, plano: PlanoSalvo, ultima: RevisaoPlano, dia = diaDoPlano(ultima.plano.timezone)): Promise<DiaSalvo> {
  await verificarConta(owner);
  const r = await supabase.from('personal_plan_revisions').select('revision,effective_on,document').eq('owner_id',owner).eq('plan_id',plano.id).lte('effective_on',dia).order('effective_on',{ascending:false}).order('revision',{ascending:false}).limit(1).maybeSingle();
  if (r.error) throw mensagem();
  if (!r.data) return { revisao:null,dia,series:[],registros:[],atividades:[] };
  const revisao = {revision:r.data.revision,effective_on:r.data.effective_on,plano:modelo(r.data.document)};
  const [s,e,a] = await Promise.all([
    supabase.from('personal_plan_series').select('*').eq('owner_id',owner).eq('plan_id',plano.id).lte('introduced_revision',revisao.revision).or('retired_revision.is.null,retired_revision.gt.'+revisao.revision).limit(128),
    supabase.from('personal_plan_entries').select('*').eq('owner_id',owner).eq('plan_id',plano.id).in('period_start',[dia,periodoDoIndicador(dia,'weekly')]).limit(256),
    supabase.from('personal_plan_activity_entries').select('*').eq('owner_id',owner).eq('plan_id',plano.id).eq('on_day',dia).limit(256)
  ]);
  if(s.error||e.error||a.error) throw mensagem();
  await verificarConta(owner);
  return {revisao,dia,series:s.data??[],registros:e.data??[],atividades:a.data??[]};
}
export async function lerSeriesPlano(owner:string, plano:string): Promise<SeriePlano[]> {
  await verificarConta(owner);
  const r=await supabase.from('personal_plan_series').select('*').eq('owner_id',owner).eq('plan_id',plano).order('introduced_revision',{ascending:false}).limit(1000);
  if(r.error)throw mensagem(); await verificarConta(owner);return r.data??[];
}
export async function historicoPlano(owner:string, plano:string, serie:string, dia:string, dias:number) {
  await verificarConta(owner);
  const r=await supabase.from('personal_plan_entries').select('period_start,value').eq('owner_id',owner).eq('plan_id',plano).eq('series_id',serie).gte('period_start',deslocarDiaPlano(dia,1-dias)).lte('period_start',dia).order('period_start').limit(100);
  if(r.error)throw mensagem();await verificarConta(owner);return r.data??[];
}
export function operacaoPlano(owner:string, plano:string, acao:string, revisao:number, payload:Json): OperacaoPlano {
  return {p_owner:owner,p_plan:plano,p_request:novoId(),p_action:acao,p_expected:revisao,p_payload:payload};
}
export const enviarOperacaoPlano = (op:OperacaoPlano) => chamarFuncaoPrivada(op);
