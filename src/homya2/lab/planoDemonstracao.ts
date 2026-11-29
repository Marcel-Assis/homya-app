import { criarPlanoLab } from '../plugins/planoPessoal';

/** Modelo inventado para testar o produto; não deriva de usuário ou de plano real. */
export function criarPlanoDemonstracao(dia: string) {
  const base = { dayTypeIds: [], time: '09:00', durationMinutes: null, fromDay: 1, toDay: null,
    instructions: '', recordMode: 'done', metricId: null, target: null, unit: null, optional: false,
    requiresClearance: false, reminder: false, references: [] };
  return criarPlanoLab('lab-demonstracao', 'plano-demo', {
    id: 'modelo-demo', name: 'Plano de demonstração', description: 'Exemplo fictício para experimentar o Homya 2.0.',
    durationDays: 14, startDate: dia, timezone: 'America/Sao_Paulo', recoveryMode: false,
    dayTypes: [{ id: 'dia', name: 'Dia comum' }], cycle: ['dia'], cycleAnchorDate: dia, phases: [],
    activities: [
      { ...base, id: 'organizar', name: 'Organizar a mesa' },
      { ...base, id: 'ler', name: 'Ler uma página', time: '19:00' },
      { ...base, id: 'condicionada', name: 'Atividade condicionada (exemplo)', requiresClearance: true },
    ],
    metrics: [{ id: 'paginas', name: 'Páginas lidas', kind: 'count', unit: 'páginas', min: 0, max: 100,
      direction: 'higher', frequency: 'daily', lowLabel: '', highLabel: '', target: null }],
    checkInFrequency: 'daily',
  });
}
