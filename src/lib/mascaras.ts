/* Máscaras dos campos de número (Gus 02/11): a pessoa só digita os algarismos, no teclado de números, e o campo põe a vírgula,
   os dois-pontos ou as barras sozinho, como nos apps de banco.
   - 'decimal': valor com duas casas, que enche da direita para a esquerda (5, 2, 0 → 5,20; 1 2 3 4 5 6 → 1.234,56).
     Quem prefere escrever do seu jeito toca a vírgula: o que já digitou vira a parte inteira ("5" → "5,") e o campo fica livre
     até ser apagado (5 , 2 → 5,2). Valor que já vem escrito de outro jeito ("12,5", "1500") também abre livre, para editar no lugar.
   - 'tempo': duração da corrida, do treino; até 2 algarismos são minutos (32), depois m:ss e h:mm:ss (3 2 3 0 → 32:30).
   - 'hora': hora do dia; até 2 algarismos são a hora (7), depois h:mm (1 9 3 0 → 19:30).
   - 'data': dia/mês e o ano, da esquerda para a direita (1 5 0 3 → 15/03; 1 5 0 3 2 0 2 7 → 15/03/2027). */
export type Mascara = 'decimal' | 'tempo' | 'hora' | 'data';

const so = (s: string) => String(s ?? '').replace(/\D/g, '');

/* algarismos → "1.234,56" (sempre duas casas) */
export function decimalDosDigitos(d: string) {
  const t = so(d).replace(/^0+/, '').slice(0, 10);
  if (!t) return '';
  const p = t.padStart(3, '0'),
    i = p.slice(0, -2),
    c = p.slice(-2);
  return `${i.replace(/\B(?=(\d{3})+(?!\d))/g, '.')},${c}`;
}

/* o valor de fora está no formato da máscara? ("5,20" e "3200,00", sem o ponto do milhar, sim; "5,2", "1500", "R$ 3" não).
   Com o "3200,00" de fora, o campo que já abria preenchido virava livre e o mesmo gesto valia outro número (DEC-M-258) */
export const noFormatoDecimal = (v: string) => {
  const t = decimalDosDigitos(v);
  return !v || t === v || t.replace(/\./g, '') === v;
};

/* com dois-pontos a cada dois algarismos, da direita para a esquerda, a partir de 3 algarismos */
function comDoisPontos(d: string, max: number) {
  const t = so(d).slice(0, max);
  if (t.length <= 2) return t;
  const partes: string[] = [];
  let r = t;
  while (r.length > 2) {
    partes.unshift(r.slice(-2));
    r = r.slice(0, -2);
  }
  return [r, ...partes].join(':');
}
export const tempoDosDigitos = (d: string) => comDoisPontos(d, 6);
export const horaDosDigitos = (d: string) => comDoisPontos(d, 4);

/* da esquerda para a direita: dd/mm/aaaa, a barra só entra quando vem algarismo depois dela */
export function dataDosDigitos(d: string) {
  const t = so(d).slice(0, 8);
  if (t.length <= 2) return t;
  if (t.length <= 4) return `${t.slice(0, 2)}/${t.slice(2)}`;
  return `${t.slice(0, 2)}/${t.slice(2, 4)}/${t.slice(4)}`;
}

/* o que o campo mostra depois do toque. `livre` diz se o campo decimal está no modo de escrever do seu jeito;
   devolve o texto e o modo novo */
export function aplicarMascara(m: Mascara, anterior: string, novo: string, livre: boolean): { texto: string; livre: boolean } {
  if (!novo) return { texto: '', livre: false };
  if (m === 'tempo') return { texto: tempoDosDigitos(novo), livre: false };
  if (m === 'hora') return { texto: horaDosDigitos(novo), livre: false };
  if (m === 'data') return { texto: dataDosDigitos(novo), livre: false };
  /* decimal, livre (ou o valor de antes já estava escrito de outro jeito): só tira o que não é número nem separador */
  if (livre || !noFormatoDecimal(anterior)) return { texto: novo.replace(/[^\d.,]/g, ''), livre: true };
  /* tocou a vírgula (ou o ponto): o que já digitou vira a parte inteira e o campo fica livre */
  if (novo.length > anterior.length && /[.,]$/.test(novo)) {
    const inteiro = so(anterior).replace(/^0+/, '') || '0';
    return { texto: `${inteiro},`, livre: true };
  }
  return { texto: decimalDosDigitos(novo), livre: false };
}

/* o teclado de cada máscara: só números (a máscara põe o resto); o decimal mostra a vírgula, para quem quer escrever livre */
export const tecladoDaMascara = (m: Mascara) => (m === 'decimal' ? ('decimal-pad' as const) : ('number-pad' as const));
export const tamanhoDaMascara = (m: Mascara) => (m === 'tempo' ? 8 : m === 'hora' ? 5 : m === 'data' ? 10 : 16);
