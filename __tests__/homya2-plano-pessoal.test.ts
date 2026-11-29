import { lerPlanoPessoal } from '../src/dados/regras/planosPessoais';
import { criarPlanoDemonstracao } from '../src/homya2/lab/planoDemonstracao';
import { configurarPlanoLab, exportarModeloPlanoLab, marcarAtividadePlanoLab, mudarEstadoPlanoLab, projetarHojePlanoLab, registrarIndicadorPlanoLab, type PlanoLab } from '../src/homya2/plugins/planoPessoal';

const dia = '2026-11-29';
const agora = new Date(dia+'T15:00:00Z');
const dono = 'lab-demonstracao';
const pedido = (p: PlanoLab) => ({ dono, revisao: p.instalacao.revisao });
const novo = () => criarPlanoDemonstracao(dia)!;
const ativo = () => { const p = novo(); return mudarEstadoPlanoLab(p, { ...pedido(p), acao: 'ativar', confirmado: true })!; };

describe('fatia sintética de plano pessoal', () => {
  it('reutiliza validação v1, exige confirmação e não mostra rascunho no Hoje', () => {
    const p = novo();
    expect(p).toBeTruthy();
    expect(projetarHojePlanoLab(p, pedido(p), agora)).toBeNull();
    expect(mudarEstadoPlanoLab(p, { ...pedido(p), acao: 'ativar', confirmado: false })).toBeNull();
    expect(configurarPlanoLab(p, pedido(p), { ...p.modelo, id: 'outro' })).toBeNull();
    const editado = configurarPlanoLab(p, pedido(p), { ...p.modelo, name: 'Meu exemplo' })!;
    expect(editado.modelo.name).toBe('Meu exemplo');
    expect(mudarEstadoPlanoLab(editado, { ...pedido(p), acao: 'ativar', confirmado: true })).toBeNull();
  });
  it('projeção só contém ocorrências disponíveis do dia civil e dono/revisão atuais', () => {
    const p = ativo();
    expect(projetarHojePlanoLab(p, pedido(p), agora)?.atividades.map(a => a.id)).toEqual(['organizar','ler']);
    expect(projetarHojePlanoLab(p, { ...pedido(p), dono: 'outro' }, agora)).toBeNull();
    expect(projetarHojePlanoLab(p, pedido(p), new Date('2026-11-29T01:00:00Z'))).toBeNull();
    expect(marcarAtividadePlanoLab(p, { ...pedido(p), dia, atividade: 'condicionada', feita: true }, agora)).toBeNull();
  });
  it('marcação é idempotente, reversível, limitada à data e não altera o estado anterior', () => {
    const p = ativo();
    const req = { ...pedido(p), dia, atividade: 'ler', feita: true };
    const feito = marcarAtividadePlanoLab(p, req, agora)!;
    expect(p.marcacoes).toHaveLength(0);
    expect(marcarAtividadePlanoLab(feito, req, agora)?.marcacoes).toHaveLength(1);
    expect(marcarAtividadePlanoLab(feito, { ...req, dia: '2026-11-30' }, agora)).toBeNull();
    const desfeito = marcarAtividadePlanoLab(feito, { ...req, feita: false }, agora)!;
    expect(projetarHojePlanoLab(desfeito, pedido(desfeito), agora)?.atividades.find(a => a.id === 'ler')?.feita).toBe(false);
  });
  it('zero é observação, ausência é null, escala inválida é rejeitada', () => {
    const p = ativo();
    const req = { ...pedido(p), indicador: 'paginas', periodo: dia };
    expect(projetarHojePlanoLab(p, pedido(p), agora)?.indicadores[0].valor).toBeNull();
    expect(registrarIndicadorPlanoLab(p, { ...req, valor: 1.5 }, agora)).toBeNull();
    const zero = registrarIndicadorPlanoLab(p, { ...req, valor: 0 }, agora)!;
    expect(projetarHojePlanoLab(zero, pedido(zero), agora)?.indicadores[0].valor).toBe(0);
    const limpo = registrarIndicadorPlanoLab(zero, { ...req, valor: null }, agora)!;
    expect(limpo.registros).toHaveLength(0);
  });
  it('pausar retira Hoje, mantém histórico e impede pedidos da revisão anterior', () => {
    const p = ativo();
    const feito = marcarAtividadePlanoLab(p, { ...pedido(p), dia, atividade: 'ler', feita: true }, agora)!;
    const pausa = mudarEstadoPlanoLab(feito, { ...pedido(feito), acao: 'pausar', confirmado: true })!;
    expect(pausa.marcacoes).toEqual(feito.marcacoes);
    expect(projetarHojePlanoLab(pausa, pedido(pausa), agora)).toBeNull();
    expect(marcarAtividadePlanoLab(pausa, { ...pedido(p), dia, atividade: 'ler', feita: false }, agora)).toBeNull();
    const retomado = mudarEstadoPlanoLab(pausa, { ...pedido(pausa), acao: 'reativar', confirmado: true })!;
    expect(projetarHojePlanoLab(retomado, pedido(retomado), agora)?.atividades.find(a => a.id === 'ler')?.feita).toBe(true);
    expect(projetarHojePlanoLab(ativo(), pedido(p), agora)?.atividades.every(a => !a.feita)).toBe(true);
  });
  it('exportação é só modelo, não conta ou histórico', () => {
    const p = ativo();
    const json = exportarModeloPlanoLab(p, pedido(p))!;
    expect(lerPlanoPessoal(json).plan.id).toBe(p.modelo.id);
    expect(json).not.toContain(dono);
    expect(exportarModeloPlanoLab(p, { ...pedido(p), dono: 'outro' })).toBeNull();
  });
});
