/* As contas do cronômetro da tarefa (DEC-M-259), sem tela nem aparelho. Um conta por vez: começar outra tarefa pausa a que estava contando,
   sem perder o tempo dela. Menos de meio minuto não vira tempo, e o que passou de 4 horas direto foi esquecido ligado: zera, não entra no relatório. */
export type Contagem = { inicio: number | null; contado: number }; // inicio null = pausado; contado em ms
export type Contagens = Record<string, Contagem>;
export const ESQUECIDO_MS = 4 * 3600000;

const esquecido = (c: Contagem, agora: number) => c.inicio != null && agora - c.inicio >= ESQUECIDO_MS;
export const msContados = (c: Contagem, agora: number) => c.contado + (c.inicio != null ? Math.max(0, agora - c.inicio) : 0);
export const semEsquecidos = (cs: Contagens, agora: number): Contagens =>
  Object.values(cs).some(c => esquecido(c, agora)) ? Object.fromEntries(Object.entries(cs).filter(([, c]) => !esquecido(c, agora))) : cs;

export function tocar(cs: Contagens, tarefa: string, agora: number): Contagens {
  const vivos = semEsquecidos(cs, agora);
  const pausados = Object.fromEntries(Object.entries(vivos).map(([k, c]) => [k, { inicio: null, contado: msContados(c, agora) }]));
  /* estava contando: só pausa */
  if (vivos[tarefa]?.inicio != null) return pausados;
  return { ...pausados, [tarefa]: { inicio: agora, contado: pausados[tarefa]?.contado ?? 0 } };
}

/* os minutos que vão para a conclusão, ou null quando não há tempo que valha */
export function minutosDaTarefa(cs: Contagens, tarefa: string, agora: number): number | null {
  const c = semEsquecidos(cs, agora)[tarefa];
  return c ? Math.round(msContados(c, agora) / 60000) || null : null;
}

/* "4:05" ou "1:04:05" */
export function relogio(ms: number) {
  const s = Math.floor(ms / 1000), h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), ss = String(s % 60).padStart(2, '0');
  return h ? `${h}:${String(m).padStart(2, '0')}:${ss}` : `${m}:${ss}`;
}
