/* De quanto em quanto tempo a casa compra cada coisa (Gus 11/12/2026: "se eu compro desodorante a cada x dias, ele mostra de
   forma clara?"). A mesma conta do "Pode estar acabando" e do "Repetir na lista" (o intervalo médio entre os dias de compra do
   produto), agora para todos os produtos, com o que deve acabar logo no alto. Precisa de 2 dias de compra diferentes; com 1,
   o produto fica em "Ainda aprendendo". A linha "Total da compra" (Registrar compra › Só o total) não é produto e fica fora. */
import { chaveProduto } from './anotar';
import { deProduto, type Compra, type Frequente, type ItemCompra, type ItemLista } from './compras';

const dia = (s: string) => Date.UTC(+s.slice(0, 4), +s.slice(5, 7) - 1, +s.slice(8, 10));
const diasEntre = (a: string, b: string) => Math.round((dia(b) - dia(a)) / 864e5);
const maisDias = (s: string, n: number) => new Date(dia(s) + n * 864e5).toISOString().slice(0, 10);

/* passou de 85% do intervalo médio: deve acabar logo (o mesmo corte do "Pode estar acabando") */
export const PARTE_DO_LOGO = 0.85;

export type Ritmo = {
  chave: string;
  titulo: string;
  /* o intervalo médio, em dias */
  dias: number;
  /* há quantos dias foi a última compra e quantos faltam para o costume (negativo: já passou) */
  ha: number;
  falta: number;
  /* o quanto do intervalo já passou (0 a 1, pode passar de 1) */
  parte: number;
  logo: boolean;
  naLista: boolean;
  /* já volta para a lista sozinho (Repetir na lista) */
  volta: boolean;
  datas: string[];
  intervalos: number[];
  menor: number;
  maior: number;
  /* os intervalos variam pouco (até 25% da média): o ritmo é confiável */
  certinho: boolean;
  proxima: string;
  quantidade: string | null;
  preco: number | null;
  /* quem mais registrou a compra do produto e em quantas das compras */
  quem: string | null;
  quemVezes: number;
};
export type Aprendendo = { chave: string; titulo: string; ha: number };

export function ritmoDeCompra(fs: Frequente[], lista: ItemLista[], itens: ItemCompra[], compras: Compra[], hoje: string): { ritmos: Ritmo[]; aprendendo: Aprendendo[] } {
  const ida = new Map(compras.map(c => [c.id, c]));
  const g = new Map<string, { titulo: string; dias: Map<string, string | null>; ultimo: ItemCompra; dia: string; preco: number | null }>();
  itens.filter(deProduto).forEach(i => {
    const c = ida.get(i.purchase_id);
    if (!c) return;
    const k = chaveProduto(i.title);
    if (!k) return;
    const x = g.get(k);
    if (!x) g.set(k, { titulo: i.title, dias: new Map([[c.purchased_on, c.created_by]]), ultimo: i, dia: c.purchased_on, preco: i.price });
    else {
      if (!x.dias.has(c.purchased_on)) x.dias.set(c.purchased_on, c.created_by);
      if (c.purchased_on >= x.dia) Object.assign(x, { ultimo: i, dia: c.purchased_on, preco: i.price ?? x.preco });
    }
  });
  const naLista = new Set(lista.map(i => chaveProduto(i.title)));
  const freq = new Map(fs.map(f => [chaveProduto(f.title), f]));
  const ritmos: Ritmo[] = [];
  const aprendendo: Aprendendo[] = [];
  g.forEach((v, k) => {
    const titulo = freq.get(k)?.title ?? v.titulo;
    const datas = [...v.dias.keys()].filter(d => d <= hoje).sort();
    if (!datas.length) return;
    const ha = diasEntre(datas[datas.length - 1], hoje);
    const intervalos = datas.slice(1).map((d, i) => diasEntre(datas[i], d)).filter(x => x > 0);
    if (!intervalos.length) {
      aprendendo.push({ chave: k, titulo, ha });
      return;
    }
    const media = intervalos.reduce((a, b) => a + b, 0) / intervalos.length;
    const dias = Math.max(1, Math.round(media));
    const dp = Math.sqrt(intervalos.reduce((a, b) => a + (b - media) ** 2, 0) / intervalos.length);
    const quemConta = new Map<string, number>();
    v.dias.forEach(q => q && quemConta.set(q, (quemConta.get(q) ?? 0) + 1));
    const [quem, quemVezes] = [...quemConta.entries()].sort((a, b) => b[1] - a[1])[0] ?? [null, 0];
    const parte = ha / dias;
    ritmos.push({
      chave: k,
      titulo,
      dias,
      ha,
      falta: dias - ha,
      parte,
      logo: parte >= PARTE_DO_LOGO,
      naLista: naLista.has(k),
      volta: freq.get(k)?.repeat_days != null,
      datas,
      intervalos,
      menor: Math.min(...intervalos),
      maior: Math.max(...intervalos),
      certinho: intervalos.length >= 2 && dp / media <= 0.25,
      proxima: maisDias(datas[datas.length - 1], dias),
      quantidade: v.ultimo.quantity,
      preco: v.preco,
      quem,
      quemVezes,
    });
  });
  /* o que deve acabar logo primeiro (o mais atrasado no alto); depois, o que acaba antes */
  ritmos.sort((a, b) => (a.logo !== b.logo ? (a.logo ? -1 : 1) : a.logo ? b.parte - a.parte : a.falta - b.falta) || a.titulo.localeCompare(b.titulo));
  aprendendo.sort((a, b) => a.ha - b.ha || a.titulo.localeCompare(b.titulo));
  return { ritmos, aprendendo };
}

const n = (x: number, um: string, varios: string) => `${x} ${x === 1 ? um : varios}`;
/* a frase de quando deve acabar, em linguagem simples */
export function fraseDoRitmo(r: Pick<Ritmo, 'falta' | 'logo'>) {
  if (r.falta < 0) return `passou ${n(-r.falta, 'dia', 'dias')} do costume`;
  if (r.falta === 0) return 'deve acabar hoje';
  if (r.falta === 1) return 'deve acabar amanhã';
  return r.logo ? `deve acabar em ~${r.falta} dias` : `acaba em ~${r.falta} dias`;
}
export const fraseDoHa = (ha: number) => (ha === 0 ? 'comprou hoje' : ha === 1 ? 'comprou ontem' : `comprou há ${ha} dias`);
/* "Papel higiênico, café e desodorante" */
export function juntarNomes(nomes: string[]) {
  const t = nomes.map((x, i) => (i ? x.charAt(0).toLocaleLowerCase('pt-BR') + x.slice(1) : x));
  return t.length <= 1 ? (t[0] ?? '') : `${t.slice(0, -1).join(', ')} e ${t[t.length - 1]}`;
}
