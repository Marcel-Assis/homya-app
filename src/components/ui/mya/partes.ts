/* A Mya é feita de partes trocáveis (Gus, 10/12/2026: "o usuário poderá personalizar sua Mya; vamos liberando customizações com o tempo").
   Este arquivo é o catálogo: cada grupo (forma, brilho, cor do brilho, olhos, enfeite) com as opções e se já saíram.
   Para liberar uma parte nova: desenhe-a em Mya.tsx (o `switch` do grupo), troque `liberada` para true aqui e acrescente o caso no teste
   (__tests__/mya.test.ts). Uma parte com `liberada: false` aparece em Sua Mya como "Em breve", trancada.
   Passo a passo e decisões: docs/product/padroes/mya.md. */

export type FormaMya = 'seixo' | 'gota' | 'nuvem' | 'estrela';
export type BrilhoMya = 'cima' | 'lado' | 'dois' | 'dentro';
export type CorMya = 'casa' | 'verde' | 'azul' | 'ambar' | 'ametista' | 'aurora';
export type OlhosMya = 'tracos' | 'felizes' | 'redondos' | 'sono';
export type EnfeiteMya = 'nenhum' | 'laco' | 'fone' | 'gorro';

export type AparenciaMya = { forma: FormaMya; brilho: BrilhoMya; cor: CorMya; olhos: OlhosMya; enfeite: EnfeiteMya };
export type GrupoMya = keyof AparenciaMya;

export const MYA_PADRAO: AparenciaMya = { forma: 'seixo', brilho: 'cima', cor: 'casa', olhos: 'tracos', enfeite: 'nenhum' };

export type ParteMya<V extends string> = { id: V; nome: string; liberada: boolean };

export const PARTES_MYA: { [G in GrupoMya]: { titulo: string; partes: ParteMya<AparenciaMya[G]>[] } } = {
  forma: {
    titulo: 'Forma',
    partes: [
      { id: 'seixo', nome: 'Seixo', liberada: true },
      { id: 'gota', nome: 'Gota', liberada: true },
      { id: 'nuvem', nome: 'Nuvem', liberada: false },
      { id: 'estrela', nome: 'Estrela', liberada: false },
    ],
  },
  brilho: {
    titulo: 'Brilho',
    partes: [
      { id: 'cima', nome: 'Em cima', liberada: true },
      { id: 'lado', nome: 'De lado', liberada: true },
      { id: 'dois', nome: 'Dois', liberada: true },
      { id: 'dentro', nome: 'Por dentro', liberada: false },
    ],
  },
  cor: {
    titulo: 'Cor do brilho',
    partes: [
      /* o padrão: três tons da cor da casa (Gus 10/12/2026, 04:21Z); as outras fixam uma cor, mesmo trocando a da casa */
      { id: 'casa', nome: 'Da casa', liberada: true },
      { id: 'verde', nome: 'Verde', liberada: true },
      { id: 'azul', nome: 'Azul', liberada: true },
      { id: 'ambar', nome: 'Âmbar', liberada: true },
      { id: 'ametista', nome: 'Ametista', liberada: true },
      { id: 'aurora', nome: 'Aurora', liberada: false },
    ],
  },
  olhos: {
    titulo: 'Olhos',
    partes: [
      { id: 'tracos', nome: 'Traços', liberada: true },
      { id: 'felizes', nome: 'Felizes', liberada: true },
      { id: 'redondos', nome: 'Redondos', liberada: false },
      { id: 'sono', nome: 'Com sono', liberada: false },
    ],
  },
  enfeite: {
    titulo: 'Enfeite',
    partes: [
      { id: 'nenhum', nome: 'Nenhum', liberada: true },
      { id: 'laco', nome: 'Laço', liberada: false },
      { id: 'fone', nome: 'Fone', liberada: false },
      { id: 'gorro', nome: 'Gorro de Natal', liberada: false },
    ],
  },
};
export const GRUPOS_MYA: GrupoMya[] = ['forma', 'brilho', 'cor', 'olhos', 'enfeite'];

export function parteLiberada<G extends GrupoMya>(g: G, id: string): boolean {
  return (PARTES_MYA[g].partes as ParteMya<string>[]).some(p => p.id === id && p.liberada);
}

/* o que veio guardado (ou de uma versão antiga do app) vira uma aparência válida: parte desconhecida ou ainda trancada volta ao padrão */
export function aparenciaValida(x: unknown): AparenciaMya {
  const o = (x && typeof x === 'object' ? x : {}) as Record<string, unknown>;
  const r = { ...MYA_PADRAO } as Record<GrupoMya, string>;
  for (const g of GRUPOS_MYA) {
    const v = o[g];
    if (typeof v === 'string' && parteLiberada(g, v)) r[g] = v;
  }
  return r as AparenciaMya;
}
