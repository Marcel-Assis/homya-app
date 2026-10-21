/* Ideias para uma vida melhor (GIDEAS em js/goals-sleep.js): hábitos que a ciência mostra que fazem diferença, já preenchidos.
   A ideia some quando já virou hábito ativo. As da casa (house) não aparecem para quem mora sozinho(a). */
import { ehHabito, mesmaTarefa, type Habito } from './base';
import { KIT } from './progresso';

export const TEMAS: [string, string][] = [
  ['', 'Todas'],
  ['corpo', 'Corpo'],
  ['mente', 'Mente'],
  ['sono', 'Sono'],
  ['relacoes', 'Relações'],
  ['dinheiro', 'Guardar'],
  ['casa', 'Casa'],
];
export type Ideia = { k: string; th: string; e: string; t: string; why: string; at?: string; house?: boolean; f: Record<string, string> };
export const IDEIAS: Ideia[] = [
  {
    k: 'sleep',
    th: 'sono',
    e: '😴',
    t: 'Dormir melhor',
    why: 'Adultos precisam de 7 a 9 horas. Horário regular melhora humor, memória e foco.',
    f: { kind: 'sleep', title: 'Dormir melhor', emoji: '😴' },
  },
  {
    k: 'screens',
    at: '22:00',
    th: 'sono',
    e: '📵',
    t: 'Menos tela à noite',
    why: 'A luz da tela atrasa o sono. Desligue as telas 30 minutos antes de deitar.',
    f: { kind: 'habit', title: 'Desligar as telas à noite', emoji: '📵', target: '1', period: 'day' },
  },
  {
    k: 'sun',
    at: '08:00',
    th: 'sono',
    e: '🌅',
    t: 'Luz do dia pela manhã',
    why: 'Uns 10 minutos de luz natural cedo ajudam o corpo a ter sono na hora certa à noite.',
    f: { kind: 'habit', title: 'Luz do dia pela manhã', emoji: '🌅', target: '5', period: 'week' },
  },
  {
    k: 'move',
    at: '18:00',
    th: 'corpo',
    e: '🏃',
    t: 'Mexer o corpo 150 min por semana',
    why: 'É o mínimo que a OMS recomenda: 30 minutos por dia, em 5 dias da semana.',
    f: { kind: 'habit', title: 'Mexer o corpo 30 min', emoji: '🏃', target: '5', period: 'week' },
  },
  {
    k: 'water',
    th: 'corpo',
    e: '💧',
    t: 'Beber água',
    why: 'Cerca de 2 litros por dia (uns 8 copos), mais no calor e com exercício. Marque cada copo com um toque.',
    f: { kind: 'water', title: 'Beber água', emoji: '💧' },
  },
  {
    k: 'walk',
    at: '18:00',
    th: 'corpo',
    e: '🚶',
    t: 'Caminhar 20 minutos ao ar livre',
    why: 'Andar ao ar livre melhora o humor e a disposição, além do corpo.',
    f: { kind: 'habit', title: 'Caminhar 20 minutos', emoji: '🚶', target: '4', period: 'week' },
  },
  {
    k: 'run',
    th: 'corpo',
    e: '🏃',
    t: 'Correr',
    why: 'Por distância ou por constância. O app compara cada semana com as anteriores.',
    f: { kind: 'run', title: 'Correr', emoji: '🏃' },
  },
  {
    k: 'gym',
    th: 'corpo',
    e: '🏋️',
    t: 'Treino de força',
    why: 'Anote séries, repetições e peso. Ver a carga subir motiva a continuar.',
    f: { kind: 'gym', title: 'Treino', emoji: '🏋️' },
  },
  {
    k: 'meds',
    at: '08:00',
    th: 'corpo',
    e: '💊',
    t: 'Tomar o remédio na hora',
    why: 'Vira uma tarefa só sua, todo dia. Com horário, o lembrete chega na hora.',
    f: { kind: 'habit', title: 'Tomar o remédio', emoji: '💊', target: '1', period: 'day', priv: '1', taskTitle: '@nova', newTask: 'Tomar o remédio' },
  },
  {
    k: 'cook',
    at: '19:00',
    th: 'corpo',
    e: '🍳',
    t: 'Cozinhar em casa 3 vezes por semana',
    why: 'Comer em casa é mais barato e costuma ser mais saudável.',
    f: { kind: 'habit', title: 'Cozinhar em casa', emoji: '🍳', target: '3', period: 'week', taskTitle: '@nova', newTask: 'Cozinhar o jantar' },
  },
  {
    k: 'mood',
    th: 'mente',
    e: '🙂',
    t: 'Humor',
    why: 'Um toque por dia. Em poucos dias você vê o que muda o seu humor, como o sono e a água.',
    f: { kind: 'mood', title: 'Humor', emoji: '🙂' },
  },
  {
    k: 'breathe',
    at: '08:00',
    th: 'mente',
    e: '🧘',
    t: 'Respirar 5 minutos por dia',
    why: 'Respirar devagar por alguns minutos reduz o estresse. O app guia o ritmo.',
    f: { kind: 'calm', title: 'Respirar 5 minutos', emoji: '🌬️', cmode: 'breathe', cmin: '5', cfreq: '1d' },
  },
  {
    k: 'meditate',
    at: '07:30',
    th: 'mente',
    e: '🧘',
    t: 'Meditar 10 minutos por dia',
    why: 'Ficar em silêncio prestando atenção na respiração ajuda a lidar com a ansiedade. Um sino marca o começo e o fim.',
    f: { kind: 'calm', title: 'Meditar 10 minutos', emoji: '🧘', cmode: 'meditate', cmin: '10', cfreq: '1d' },
  },
  {
    k: 'grat',
    at: '21:00',
    th: 'mente',
    e: '🙏',
    t: 'Anotar 3 coisas boas',
    why: 'Escrever o que deu certo no dia aumenta a sensação de bem-estar.',
    f: { kind: 'habit', title: 'Anotar 3 coisas boas', emoji: '🙏', target: '1', period: 'day' },
  },
  {
    k: 'read',
    at: '21:30',
    th: 'mente',
    e: '📚',
    t: 'Ler 20 páginas por dia',
    why: 'Ler antes de dormir relaxa mais do que a tela. Anote a página em que parou e veja quando termina o livro.',
    f: { kind: 'read', title: 'Ler todo dia', emoji: '📚', rt: '20' },
  },
  {
    k: 'study',
    th: 'mente',
    e: '🎓',
    t: 'Estudar com pomodoro',
    why: 'Blocos de foco com pausas curtas rendem mais que horas seguidas. O app avisa a hora da pausa.',
    f: { kind: 'study', title: 'Estudar', emoji: '🎓' },
  },
  {
    k: 'exam',
    th: 'mente',
    e: '📝',
    t: 'Preparar para uma prova',
    why: 'Estudar um pouco por dia até a prova fixa mais do que estudar tudo na véspera.',
    f: { kind: 'study', title: 'Prova', emoji: '📝', sh: '1.5' },
  },
  {
    k: 'friends',
    at: '19:00',
    th: 'relacoes',
    e: '📞',
    t: 'Falar com alguém querido toda semana',
    why: 'Boas relações são o que mais protege a saúde e a felicidade ao longo da vida.',
    f: { kind: 'habit', title: 'Falar com alguém querido', emoji: '📞', target: '1', period: 'week' },
  },
  {
    k: 'nophone',
    at: '20:00',
    th: 'relacoes',
    e: '🤳',
    t: 'Refeição sem celular',
    why: 'Celular na mesa atrapalha a conversa, mesmo quando ninguém mexe nele.',
    f: { kind: 'habit', title: 'Refeição sem celular', emoji: '🤳', target: '3', period: 'week' },
  },
  {
    k: 'reserve',
    th: 'dinheiro',
    e: '🛟',
    t: 'Reserva de emergência',
    why: 'O ideal é guardar de 3 a 6 meses dos seus gastos.',
    f: { kind: 'save', title: 'Reserva de emergência', emoji: '🛟' },
  },
  {
    k: 'market',
    th: 'dinheiro',
    e: '🛒',
    t: 'Mercado uma vez por semana',
    why: 'Ir com lista e menos vezes evita compra por impulso.',
    f: { kind: 'habit', title: 'Mercado uma vez por semana', emoji: '🛒', target: '1', period: 'week', taskTitle: '@mercado' },
  },
  {
    k: 'dinner',
    th: 'casa',
    house: true,
    e: '🍽️',
    t: 'Jantar juntos 2 vezes por semana',
    why: 'Refeição em família melhora a conversa e a convivência.',
    f: { kind: 'habit', title: 'Jantar juntos', emoji: '🍽️', target: '2', period: 'week', priv: '', contrib: 'all' },
  },
  {
    k: 'house',
    th: 'casa',
    house: true,
    e: '🏡',
    t: 'Casa em dia',
    why: 'Dividir as tarefas diminui as brigas em casa.',
    f: { kind: 'tasks', title: 'Casa em dia', emoji: '🏡', target: '15', period: 'week', priv: '', contrib: 'all' },
  },
];
/* a ideia já virou hábito ativo? (mesmo nome, ou o mesmo pronto) */
export const ideiaEmUso = (x: Ideia, ativos: Habito[]) =>
  ativos.some(g =>
    x.k === 'exam'
      ? g.kind === 'study' && !!g.due
      : x.f.kind === 'calm'
        ? (g.kind === 'calm' && (g.cfg?.mode || 'breathe') === x.f.cmode) || (g.kind === 'habit' && mesmaTarefa(g.title, x.f.title))
        : KIT[x.f.kind] || x.k === 'sleep'
          ? g.kind === x.f.kind
          : mesmaTarefa(g.title, x.f.title),
  );
/* as ideias do tema (ou todas) e a "Comece por aqui" (a primeira, só em Todas) */
export function ideias(tema: string, ativos: Habito[], sozinho: boolean, comDinheiro = true) {
  const xs = IDEIAS.filter(x => (!x.house || !sozinho) && (!tema || x.th === tema) && (comDinheiro || x.f.kind !== 'save') && !ideiaEmUso(x, ativos.filter(ehHabito)));
  return { xs, top: xs[0] && !tema ? xs[0].k : null };
}
/* o formulário já preenchido: hábito com horário sugerido vira uma tarefa só sua (decidir "quando" ajuda a cumprir) */
export function formDaIdeia(x: Ideia, podeTarefas: boolean) {
  const f: Record<string, string> = { ...x.f, idea: x.k };
  if (f.kind === 'habit' && x.at && !f.taskTitle && podeTarefas) Object.assign(f, { taskTitle: '@nova', newTask: f.title, newTime: x.at, priv: f.priv ?? '1' });
  if (f.kind === 'habit' && x.at && f.taskTitle === '@nova' && !f.newTime) f.newTime = x.at;
  if (f.taskTitle === '@nova' && !podeTarefas) {
    delete f.taskTitle;
    delete f.newTask;
    delete f.newTime;
  }
  return f;
}
