/* Seu perfil › Benefícios (só admin, Gus 01/11: "conseguimos cadastrar esses benefícios facilmente?"): o catálogo das moedas
   do Plus visto pelo admin. Cada item tem nome, tipo, preço em moedas, estoque do mês (opcional) e, para cupom e vale, os
   códigos que o parceiro mandou, colados um por linha. O banco (v171: coin_admin_list, coin_admin_save, coin_admin_codes)
   confere tudo de novo e só deixa quem está em app_admins. */
import { milhar, type TipoDoItem } from './moedas';

export type Beneficio = {
  id: string;
  name: string;
  kind: TipoDoItem;
  coins: number;
  stock_month: number | null;
  active: boolean;
  sort: number;
  /* códigos ainda livres e já usados (só cupom e vale) */
  livres: number;
  usados: number;
  /* trocas neste mês */
  noMes: number;
};

export type FormBeneficio = { id: string | null; name: string; kind: TipoDoItem; coins: string; estoque: string; active: boolean };

export const TIPOS_DO_BENEFICIO: [TipoDoItem, string][] = [
  ['cupom', 'Cupom de parceiro'],
  ['vale', 'Vale-presente'],
  ['doacao', 'Doação'],
  ['enfeite', 'Borda ou título'],
];

/* cupom e vale entregam um código na troca: sem código livre, o item esgota */
export const precisaDeCodigo = (k: TipoDoItem) => k === 'cupom' || k === 'vale';

export const MAX_CODIGOS = 500;

/* separa o que foi colado: um código por linha (ou por vírgula/ponto e vírgula), sem espaços nas pontas, sem repetidos */
export function separarCodigos(texto: string): string[] {
  const vistos = new Set<string>();
  for (const c of texto.split(/[\n\r,;]+/)) {
    const t = c.trim();
    if (t && t.length <= 120) vistos.add(t);
  }
  return [...vistos];
}

/* o id nasce do nome (cupom-ifood-15), sem acento, até 30 letras, como o banco pede */
export function idDoNome(nome: string, existentes: string[]): string {
  const base =
    nome
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '')
      .slice(0, 26)
      .replace(/-+$/, '') || 'item';
  let id = base,
    n = 2;
  while (existentes.includes(id)) id = `${base}-${n++}`;
  return id;
}

/* confere o formulário: devolve [campo, frase] para o erro ficar embaixo do campo */
export function conferirBeneficio(f: FormBeneficio): [keyof FormBeneficio, string] | null {
  if (!f.name.trim()) return ['name', 'Escreva o nome que a pessoa vê, como "Cupom de R$ 15 no mercado".'];
  if (f.name.trim().length > 60) return ['name', 'Use até 60 letras.'];
  const c = Number(f.coins.replace(/\D/g, ''));
  if (!c || c < 1 || c > 100000) return ['coins', 'Escreva um preço entre 1 e 100.000 moedas.'];
  if (f.estoque.trim() && !/^\d+$/.test(f.estoque.trim())) return ['estoque', 'Escreva só o número, ou deixe vazio para sem limite.'];
  return null;
}

/* preço que pede mais de 6 meses de uso (o teto é 400 por mês) ganha o aviso: quem está chegando pode achar longe demais */
export function fraseDoPreco(moedas: number): string | null {
  const meses = Math.ceil(moedas / 400);
  return meses > 6 ? `Pede pelo menos ${meses} meses de uso.` : null;
}

/* o detalhe da linha: o preço e os códigos (ou o estoque) */
export function detalheDoBeneficio(b: Beneficio): string {
  const partes = [`${milhar(b.coins)} moedas`];
  if (precisaDeCodigo(b.kind)) partes.push(b.livres === 1 ? '1 código' : `${milhar(b.livres)} códigos`);
  else if (b.stock_month != null) partes.push(`${b.stock_month} por mês`);
  return partes.join(' · ');
}

/* o aviso de quem precisa de atenção: ligado e sem código, a pessoa vê "Esgotou" */
export function avisoDoBeneficio(b: Beneficio): string | null {
  if (b.active && precisaDeCodigo(b.kind) && b.livres === 0) return 'Sem códigos: aparece como esgotado.';
  if (b.active && precisaDeCodigo(b.kind) && b.livres < 5) return `Só ${b.livres} códigos livres.`;
  return null;
}

export const formDe = (b: Beneficio | null): FormBeneficio =>
  b
    ? { id: b.id, name: b.name, kind: b.kind, coins: String(b.coins), estoque: b.stock_month == null ? '' : String(b.stock_month), active: b.active }
    : { id: null, name: '', kind: 'cupom', coins: '', estoque: '', active: false };

/* o exemplo dos prints (homya-beneficios-exemplo no aparelho): não toca no banco */
export function beneficiosDoExemplo(): Beneficio[] {
  return [
    { id: 'cupom-mercado-15', name: 'Cupom de R$ 15 no mercado', kind: 'cupom', coins: 150, stock_month: null, active: true, sort: 10, livres: 38, usados: 12, noMes: 9 },
    { id: 'cupom-farmacia-10', name: '10% na farmácia', kind: 'cupom', coins: 300, stock_month: null, active: true, sort: 20, livres: 3, usados: 47, noMes: 21 },
    { id: 'doacao3', name: 'Doar R$ 3 para uma ONG', kind: 'doacao', coins: 1000, stock_month: null, active: true, sort: 50, livres: 0, usados: 0, noMes: 4 },
    { id: 'vale10', name: 'Vale de R$ 10', kind: 'vale', coins: 3000, stock_month: 20, active: true, sort: 60, livres: 12, usados: 8, noMes: 8 },
    { id: 'vale25', name: 'Vale de R$ 25', kind: 'vale', coins: 7000, stock_month: 4, active: false, sort: 70, livres: 0, usados: 0, noMes: 0 },
  ];
}
