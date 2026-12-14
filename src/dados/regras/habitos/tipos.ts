/* Os tipos de hábito (GKINDS do PWA): o emoji, o nome e uma frase para escolher. Os prontos do Homya vêm primeiro, em ordem
   alfabética; "do seu jeito" são o hábito (vezes por dia, semana ou mês), contar vezes e peso e medidas. */
export type Tipo = { e: string; l: string; frase: string; pronto?: boolean };
export const TIPOS: Record<string, Tipo> = {
  habit: { e: '💪', l: 'Hábito', frase: 'Algumas vezes por dia, semana ou mês' },
  count: { e: '🔢', l: 'Contar vezes', frase: 'Some cada vez que fizer' },
  number: { e: '⚖️', l: 'Peso e medidas', frase: 'Anote o número e veja a evolução' },
  tasks: { e: '✅', l: 'Fazer tarefas da casa', frase: 'Conta as tarefas feitas na semana' },
  water: { e: '💧', l: 'Beber água', frase: 'Copo a copo, até o alvo do dia', pronto: true },
  calm: { e: '🧘', l: 'Respirar', frase: 'Respiração guiada ou meditação', pronto: true },
  cycle: { e: '🌸', l: 'Ciclo menstrual', frase: 'Os dias, os sintomas e a previsão', pronto: true },
  run: { e: '🏃', l: 'Corrida', frase: 'Por distância ou por dias', pronto: true },
  diet: { e: '🥗', l: 'Dieta', frase: 'As refeições, a compra e o gasto', pronto: true },
  study: { e: '🎓', l: 'Estudo', frase: 'Matérias e pomodoro', pronto: true },
  quit: { e: '🚭', l: 'Parar de…', frase: 'Os dias sem e o que sobra no bolso', pronto: true },
  mood: { e: '🙂', l: 'Humor', frase: 'Um toque por dia e o que pesou', pronto: true },
  read: { e: '📚', l: 'Leitura', frase: 'Páginas por dia e o livro', pronto: true },
  fight: { e: '🥊', l: 'Luta (rounds)', frase: 'Rounds e descanso com aviso', pronto: true },
  sleep: { e: '😴', l: 'Sono', frase: 'Horário de deitar e acordar', pronto: true },
  gym: { e: '🏋️', l: 'Treino', frase: 'Séries, repetições e carga', pronto: true },
  fast: { e: '⏳', l: 'Jejum intermitente', frase: 'A janela 16:8 com o relógio do jejum', pronto: true },
};
/* o Novo hábito (Gus 14/12/2026, DEC-M-201): os 8 mais comuns em quadrados, com o nome do jeito que se fala e um exemplo; os outros em
   pílulas, e "Outro" é o hábito simples. O humor fica de fora: ele nasce na linha "Como você está hoje?" do Pessoal. */
export const MAIS_COMUNS: [string, string, string][] = [
  ['water', 'Beber água', 'copo a copo'],
  ['gym', 'Treinar', 'academia, séries'],
  ['read', 'Ler', 'páginas por dia'],
  ['run', 'Correr', 'km ou dias'],
  ['sleep', 'Dormir melhor', 'deitar e acordar'],
  ['calm', 'Respirar', 'um minuto de calma'],
  ['study', 'Estudar', 'matérias e foco'],
  ['quit', 'Parar de…', 'fumar, doce'],
];
export const OUTROS_TIPOS: [string, string][] = [
  ['number', 'Peso e medidas'],
  ['diet', 'Dieta'],
  ['fast', 'Jejum'],
  ['cycle', 'Ciclo'],
  ['fight', 'Luta'],
  ['count', 'Contar vezes'],
  ['tasks', 'Tarefas da casa'],
  ['habit', 'Outro'],
];
/* o tipo pelo que a pessoa escreveu ("quero beber água" → água); nada bate → null, e vira um hábito simples com esse nome */
const PALAVRAS: [string, RegExp][] = [
  ['water', /\b(agua|hidrat)/],
  ['gym', /\b(trein|academia|muscula|malhar)/],
  ['read', /\b(ler|leitura|livro)/],
  ['run', /\b(corr(er|ida|o)\b)/],
  ['sleep', /\b(dorm|sono)/],
  ['calm', /\b(respir|medit)/],
  ['study', /\b(estud|prova\b|vestibular|concurso)/],
  ['quit', /\b(parar de|largar|deixar de)\b/],
  ['fast', /\bjejum/],
  ['diet', /\b(dieta|caloria)/],
  ['number', /\b(peso|emagrec|medidas)\b/],
  ['cycle', /\b(ciclo|menstrua)/],
  ['fight', /\b(luta|boxe|muay|jiu)/],
];
export function tipoDoTexto(t: string): string | null {
  const x = t
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim();
  if (!x) return null;
  return PALAVRAS.find(([, r]) => r.test(x))?.[0] ?? null;
}
export const emojiDe = (g: { emoji?: string | null; kind: string }) => g.emoji || TIPOS[g.kind]?.e || '🎯';
