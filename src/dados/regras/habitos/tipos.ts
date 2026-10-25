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
export const PRONTOS = Object.entries(TIPOS)
  .filter(([, t]) => t.pronto)
  .sort((a, b) => a[1].l.localeCompare(b[1].l, 'pt-BR'))
  .map(([k]) => k);
export const DO_SEU_JEITO = ['habit', 'count', 'number', 'tasks'];
export const emojiDe = (g: { emoji?: string | null; kind: string }) => g.emoji || TIPOS[g.kind]?.e || '🎯';
