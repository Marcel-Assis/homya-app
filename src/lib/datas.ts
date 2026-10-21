/* datas em português, do jeito que a pessoa fala: "terça, 21 de outubro" */
const DIAS = ['domingo', 'segunda', 'terça', 'quarta', 'quinta', 'sexta', 'sábado'];
const MESES = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];

export const diaPorExtenso = (d = new Date()) => `${DIAS[d.getDay()]}, ${d.getDate()} de ${MESES[d.getMonth()]}`;

/* a saudação da hora: até 12h bom dia, até 18h boa tarde, depois boa noite */
export const saudacao = (d = new Date()) => (d.getHours() < 12 ? 'Bom dia' : d.getHours() < 18 ? 'Boa tarde' : 'Boa noite');

/* dias como texto "2026-10-21" (o formato do banco), sempre no fuso do aparelho */
const p2 = (n: number) => String(n).padStart(2, '0');
export const ymd = (d: Date) => `${d.getFullYear()}-${p2(d.getMonth() + 1)}-${p2(d.getDate())}`;
export const deYmd = (s: string) => {
  const [a, m, d] = s.slice(0, 10).split('-').map(Number);
  return new Date(a, m - 1, d);
};
export const hojeStr = (d = new Date()) => ymd(d);
export const somarDias = (s: string, n: number) => {
  const d = deYmd(s);
  d.setDate(d.getDate() + n);
  return ymd(d);
};
export const diasEntre = (de: string, ate: string) => Math.round((deYmd(ate).getTime() - deYmd(de).getTime()) / 864e5);
/* o dia do aparelho em que um instante caiu ("completed_at" vem em UTC) */
export const diaLocal = (iso: string) => ymd(new Date(iso));

/* meses: a chave é o dia 1 ("2026-10-01"), como no banco */
export const mesChave = (d = new Date()) => ymd(new Date(d.getFullYear(), d.getMonth(), 1));
export const somarMeses = (k: string, n: number) => {
  const d = deYmd(k);
  return ymd(new Date(d.getFullYear(), d.getMonth() + n, 1));
};
export const diasNoMes = (k: string) => {
  const d = deYmd(k);
  return new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate();
};
export const nomeMes = (k: string) => MESES[deYmd(k).getMonth()];

/* "21/10" e "8h30" */
export const curto = (s: string) => `${p2(deYmd(s).getDate())}/${p2(deYmd(s).getMonth() + 1)}`;
export const hora = (hm: string) => {
  const [h, m] = hm.split(':').map(Number);
  return m ? `${h}h${p2(m)}` : `${h}h`;
};
export const minutosDe = (hm: string) => {
  const [h, m] = hm.split(':').map(Number);
  return h * 60 + (m || 0);
};
/* "hoje", "amanhã", "ontem" ou "sex, 24/10" */
export const diaFalado = (s: string, hoje = hojeStr()) => {
  const n = diasEntre(hoje, s);
  if (n === 0) return 'hoje';
  if (n === 1) return 'amanhã';
  if (n === -1) return 'ontem';
  return `${DIAS[deYmd(s).getDay()].slice(0, 3)}, ${curto(s)}`;
};
export const DIAS_SEMANA = DIAS;

/* dinheiro como no Brasil: "R$ 1.234,50" */
export const brl = (v: number) => `R$ ${v.toFixed(2).replace('.', ',').replace(/\B(?=(\d{3})+(?!\d))/g, '.')}`;
/* o nome sem o emoji do começo ("🍽️ Comer fora" → "Comer fora"): o banco guarda como o PWA, o app novo mostra só o texto */
export const semEmoji = (t: string) => t.replace(/^[^\p{L}\p{N}]+/u, '');
/* sem emoji nenhum, em qualquer lugar ("Semana de 19/10: 😐 3" → "Semana de 19/10: 3"): as regras dão o texto do PWA, a tela mostra sem */
export const semEmojis = (t: string) => t.replace(/[\p{Extended_Pictographic}\u{FE0F}\u{200D}]+\s?/gu, '');
