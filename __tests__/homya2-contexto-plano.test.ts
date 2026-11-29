import { contextoPlanoHoje } from '../src/homya2/inteligencia/contextoPlano';
import { criarPlanoDemonstracao } from '../src/homya2/lab/planoDemonstracao';
import { marcarAtividadePlanoLab, mudarEstadoPlanoLab, registrarIndicadorPlanoLab } from '../src/homya2/plugins/planoPessoal';
const dia = '2026-11-29', agora = new Date(dia+'T15:00:00Z'), dono = 'lab-demonstracao';
const rascunho = () => criarPlanoDemonstracao(dia)!;
const ativo = () => mudarEstadoPlanoLab(rascunho(), { dono, revisao: 0, acao: 'ativar', confirmado: true })!;
describe('contexto local de plano', () => {
  it('mede cobertura sem confundir ausência com desmarcação ou zero', () => {
    const p = ativo(), req = { dono, revisao: 1 };
    const inicial = contextoPlanoHoje(p, req, agora)!;
    expect(inicial.cobertura.atividades).toEqual({ previstas: 2, observadas: 0, concluidas: 0 });
    const feito = marcarAtividadePlanoLab(p, { ...req, atividade: 'ler', dia, feita: true }, agora)!;
    const desfeito = marcarAtividadePlanoLab(feito, { ...req, atividade: 'ler', dia, feita: false }, agora)!;
    const zero = registrarIndicadorPlanoLab(desfeito, { ...req, indicador: 'paginas', periodo: dia, valor: 0 }, agora)!;
    const c = contextoPlanoHoje(zero, req, agora)!;
    expect(c.cobertura.atividades).toEqual({ previstas: 2, observadas: 1, concluidas: 0 });
    expect(c.indicadores[0]).toMatchObject({ valor: 0, observado: true });
    expect(c.atividades.find(a => a.id === 'ler')?.estado).toBe('desmarcada');
  });
  it('não inclui conteúdo livre ou identidade e respeita escopo e estado', () => {
    const p = ativo(), req = { dono, revisao: 1 };
    const json = JSON.stringify(contextoPlanoHoje(p, req, agora));
    expect(json).not.toContain(dono);
    expect(json).not.toContain(p.modelo.name);
    expect(json).not.toContain('Organizar a mesa');
    expect(contextoPlanoHoje(p, { ...req, dono: 'b' }, agora)).toBeNull();
    const pausa = mudarEstadoPlanoLab(p, { ...req, acao: 'pausar', confirmado: true })!;
    expect(contextoPlanoHoje(pausa, { dono, revisao: 2 }, agora)).toBeNull();
  });
});
