import { deslocarDiaPlano, periodoDoIndicador, preverDiaPlano, validarRascunhoPlano, valorDeMetrica } from '../../dados/regras/planosPessoais';
import type { PlanoLab } from '../plugins/planoPessoal';
import type { EstadoPlugin } from '../plugins/ciclo';
import type { CodecLocal } from './armazenamento';
import { chaveSinteticaLab } from './indexeddb';

const estados: readonly EstadoPlugin[] = ['rascunho','ativo','pausado','arquivado','removido'];
const objeto = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v);
const exato = (v: unknown, chaves: string[]): v is Record<string, unknown> => objeto(v) &&
  Object.keys(v).length === chaves.length && chaves.every(k => Object.prototype.hasOwnProperty.call(v,k));
const dataValida = (v: unknown): v is string => typeof v === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v) &&
  !v.startsWith('0000') && Number.isFinite(Date.parse(v+'T00:00:00Z')) && new Date(v+'T00:00:00Z').toISOString().slice(0,10) === v;
/** Limite inicial do piloto, não política de retenção futura. Nunca truncar histórico. */
const MAX_REGISTROS = 512;
export const LIMITE_BACKUP_LAB = 256*1024;

/** Codec vinculado à identidade da instalação; não aceita conta real, histórico
 * órfão, duplicatas, condição bloqueada ou valor inválido. Não autentica origem.
 */
export function codecPlanoLab(dono: string, id: string): CodecLocal<PlanoLab> {
  return { versao:1, validar(v) {
    try {
      if (!chaveSinteticaLab({dono,colecao:'planos',id}) || id.length > 80 ||
          !exato(v,['instalacao','modelo','marcacoes','registros'])) return null;
      const i = v.instalacao;
      if (!exato(i,['id','dono','manifestoId','manifestoVersao','estado','revisao']) ||
          i.dono !== dono || i.id !== id || i.manifestoId !== 'plano-pessoal' || i.manifestoVersao !== 1 ||
          typeof i.estado !== 'string' || !estados.includes(i.estado as EstadoPlugin) ||
          typeof i.revisao !== 'number' || !Number.isSafeInteger(i.revisao) || i.revisao < 0) return null;
      const estado = i.estado as EstadoPlugin;
      if (estado !== 'rascunho' && i.revisao === 0) return null;
      if (!Array.isArray(v.marcacoes) || !Array.isArray(v.registros) ||
          v.marcacoes.length+v.registros.length > MAX_REGISTROS) return null;
      if (estado === 'rascunho' && (v.marcacoes.length || v.registros.length)) return null;
      const modelo = validarRascunhoPlano(v.modelo).plan;
      if ((estado === 'ativo' || estado === 'pausado' || estado === 'arquivado' || v.marcacoes.length || v.registros.length) &&
          (!modelo.startDate || !modelo.cycleAnchorDate)) return null;
      const marcacoes: PlanoLab['marcacoes'][number][] = [], registros: PlanoLab['registros'][number][] = [];
      const vistos = new Set<string>();
      const cache = new Map<string, ReturnType<typeof preverDiaPlano>>();
      const previa = (dia: string) => {
        let p=cache.get(dia);
        if (!p) { p=preverDiaPlano(modelo,dia); cache.set(dia,p); }
        return p;
      };
      for (const m of v.marcacoes) {
        if (!exato(m,['atividade','dia','feita']) || typeof m.atividade !== 'string' || !dataValida(m.dia) || typeof m.feita !== 'boolean') return null;
        const p=previa(m.dia), k=JSON.stringify([m.atividade,m.dia]);
        if (vistos.has(k) || p.estado !== 'previa' || !p.atividades.some(a=>a.id===m.atividade && a.recordMode==='done')) return null;
        vistos.add(k); marcacoes.push({atividade:m.atividade,dia:m.dia,feita:m.feita});
      }
      vistos.clear();
      for (const r of v.registros) {
        if (!exato(r,['indicador','periodo','valor']) || typeof r.indicador !== 'string' || !dataValida(r.periodo) || typeof r.valor !== 'number') return null;
        const periodo = r.periodo;
        const m=modelo.metrics.find(x=>x.id===r.indicador), k=JSON.stringify([r.indicador,periodo]);
        if (!m || vistos.has(k) || (modelo.checkInFrequency==='off' && m.kind==='rating') ||
            periodoDoIndicador(r.periodo,m.frequency)!==r.periodo) return null;
        // Uma semana pode começar antes do plano; exige ao menos um dia válido dentro do período.
        if (!Array.from({length:m.frequency==='weekly'?7:1},(_,j)=>deslocarDiaPlano(periodo,j)).some(d=>previa(d).estado==='previa')) return null;
        const valor=valorDeMetrica(m,r.valor);
        if (valor===null) return null;
        vistos.add(k); registros.push({indicador:r.indicador,periodo:r.periodo,valor});
      }
      return {instalacao:{id,dono,manifestoId:'plano-pessoal',manifestoVersao:1,estado,revisao:i.revisao},modelo,marcacoes,registros};
    } catch { return null; }
  }};
}
