/* A Mya é feita de partes trocáveis (Gus, 10/12/2026: "o usuário poderá personalizar sua Mya; vamos liberando customizações com o tempo").
   Este arquivo é o catálogo: cada grupo (forma, olhos, bochechas, enfeite, brilho, cor do brilho, quando termina, jeito de se mexer e de
   falar) com as opções, se já saíram e se são do Plus.
   Lote 2 (Gus 10/12/2026, 11:46Z "perfeito", prints em project-files/mya/lote2): no Grátis ficam as partes que não dependem de luz;
   tudo que tem brilho, as formas Nuvem e Estrela, os enfeites Fone, Coroa, Gorro e Chapéu, o jeito de se mexer e o de falar são do Plus.
   Para liberar uma parte nova: desenhe-a em Mya.tsx (o `switch` do grupo), troque `liberada` para true aqui e acrescente o caso no teste
   (__tests__/mya.test.ts). Uma parte com `liberada: false` aparece em Sua Mya trancada.
   Passo a passo e decisões: docs/product/padroes/mya.md. */

export type FormaMya = 'seixo' | 'gota' | 'mochi' | 'ovo' | 'nuvem' | 'estrela';
export type BrilhoMya = 'cima' | 'lado' | 'dois' | 'dentro' | 'coracao' | 'lua';
export type CorMya = 'casa' | 'verde' | 'azul' | 'ambar' | 'ametista' | 'aurora' | 'sol' | 'prata' | 'ouro' | 'arco';
export type OlhosMya = 'tracos' | 'felizes' | 'redondos' | 'sono' | 'piscadinha' | 'brilhantes' | 'coracoes';
export type BochechaMya = 'nenhuma' | 'rosadas' | 'brilho';
export type EnfeiteMya = 'nenhum' | 'laco' | 'oculos' | 'folha' | 'fone' | 'coroa' | 'gorro' | 'festa';
export type FestaMya = 'estouro' | 'confete' | 'coracoes' | 'estrelinhas';
export type MexerMya = 'calma' | 'animada' | 'quietinha';
export type FalarMya = 'direta' | 'carinhosa' | 'divertida' | 'curta';

export type AparenciaMya = {
  forma: FormaMya;
  olhos: OlhosMya;
  bochecha: BochechaMya;
  enfeite: EnfeiteMya;
  brilho: BrilhoMya;
  cor: CorMya;
  festa: FestaMya;
  mexer: MexerMya;
  falar: FalarMya;
};
export type GrupoMya = keyof AparenciaMya;

/* a Mya oficial da marca: o Seixo com o brilho em cima, na cor da casa (DEC-M-069); é também a "Clássica" das prontas */
export const MYA_PADRAO: AparenciaMya = {
  forma: 'seixo', olhos: 'tracos', bochecha: 'nenhuma', enfeite: 'nenhum', brilho: 'cima', cor: 'casa', festa: 'estouro', mexer: 'calma', falar: 'direta',
};

export type ParteMya<V extends string> = { id: V; nome: string; liberada: boolean; plus: boolean };
const g = <V extends string>(id: V, nome: string, plus = false): ParteMya<V> => ({ id, nome, liberada: true, plus });

export const PARTES_MYA: { [G in GrupoMya]: { titulo: string; partes: ParteMya<AparenciaMya[G]>[] } } = {
  forma: { titulo: 'Forma', partes: [g('seixo', 'Seixo'), g('gota', 'Gota'), g('mochi', 'Mochi'), g('ovo', 'Ovo'), g('nuvem', 'Nuvem', true), g('estrela', 'Estrela', true)] },
  olhos: {
    titulo: 'Olhos',
    partes: [g('tracos', 'Traços'), g('felizes', 'Felizes'), g('redondos', 'Redondos'), g('sono', 'Com sono'), g('piscadinha', 'Piscadinha'), g('brilhantes', 'Brilhantes', true), g('coracoes', 'Corações', true)],
  },
  bochecha: { titulo: 'Bochechas', partes: [g('nenhuma', 'Nenhuma'), g('rosadas', 'Rosadas'), g('brilho', 'Da cor dela', true)] },
  enfeite: {
    titulo: 'Enfeite',
    partes: [
      g('nenhum', 'Nenhum'), g('laco', 'Laço'), g('oculos', 'Óculos'), g('folha', 'Folhinha'),
      g('fone', 'Fone', true), g('coroa', 'Coroa', true), g('gorro', 'Gorro de Natal', true), g('festa', 'Chapéu de festa', true),
    ],
  },
  /* tudo o que tem luz é do Plus (no Grátis a Mya fica apagada, sem o brilho) */
  brilho: { titulo: 'Brilho', partes: [g('cima', 'Em cima', true), g('lado', 'De lado', true), g('dois', 'Dois', true), g('dentro', 'Por dentro', true), g('coracao', 'Coração', true), g('lua', 'Lua', true)] },
  cor: {
    titulo: 'Cor do brilho',
    partes: [
      /* o padrão: três tons da cor da casa (Gus 10/12/2026, 04:21Z); as outras fixam uma cor, mesmo trocando a da casa */
      g('casa', 'Da casa', true), g('verde', 'Verde', true), g('azul', 'Azul', true), g('ambar', 'Âmbar', true), g('ametista', 'Ametista', true),
      g('aurora', 'Aurora', true), g('sol', 'Pôr do sol', true), g('prata', 'Prata', true), g('ouro', 'Ouro', true), g('arco', 'Arco-íris', true),
    ],
  },
  festa: { titulo: 'Quando ela termina', partes: [g('estouro', 'Estouro', true), g('confete', 'Confete', true), g('coracoes', 'Corações', true), g('estrelinhas', 'Estrelinhas', true)] },
  mexer: { titulo: 'Jeito de se mexer', partes: [g('calma', 'Calma', true), g('animada', 'Animada', true), g('quietinha', 'Quietinha', true)] },
  falar: { titulo: 'Jeito de falar', partes: [g('direta', 'Direta', true), g('carinhosa', 'Carinhosa', true), g('divertida', 'Divertida', true), g('curta', 'Bem curta', true)] },
};
/* a ordem da página Sua Mya */
export const GRUPOS_MYA: GrupoMya[] = ['forma', 'olhos', 'bochecha', 'enfeite', 'brilho', 'cor', 'festa', 'mexer', 'falar'];
/* os grupos que só fazem sentido com o brilho: no Grátis aparecem inteiros como do Plus */
export const GRUPOS_SO_DO_PLUS: GrupoMya[] = GRUPOS_MYA.filter(x => (PARTES_MYA[x].partes as ParteMya<string>[]).every(p => p.plus));

/* o que cada jeito de se mexer e de falar faz, numa frase (Sua Mya mostra embaixo das pílulas) */
export const DICA_DO_MEXER: Record<MexerMya, string> = {
  calma: 'Respira devagar e pisca de vez em quando.',
  animada: 'Dá mais pulinhos e mexe o brilho o tempo todo.',
  quietinha: 'Quase parada. Bom para quem se distrai fácil.',
};
export const EXEMPLO_DA_FALA: Record<FalarMya, string> = {
  direta: '“Faltam 2 contas este mês: luz e internet, R$ 312.”',
  carinhosa: '“Oi! Só faltam 2 contas este mês, a luz e a internet. Você está indo bem.”',
  divertida: '“Quase lá! Só a luz e a internet ainda esperam por você.”',
  curta: '“Faltam: luz e internet. R$ 312.”',
};

/* Prontas para usar: combinações de um toque (a Clássica é a Mya da marca). As que levam parte do Plus ficam marcadas no Grátis. */
export type ProntaMya = { id: string; nome: string; partes: Partial<AparenciaMya> };
export const PRONTAS_MYA: ProntaMya[] = [
  { id: 'classica', nome: 'Clássica', partes: {} },
  { id: 'soninho', nome: 'Soninho', partes: { forma: 'mochi', olhos: 'sono', bochecha: 'rosadas' } },
  { id: 'estudiosa', nome: 'Estudiosa', partes: { forma: 'ovo', olhos: 'redondos', enfeite: 'oculos' } },
  { id: 'festa', nome: 'Festa', partes: { olhos: 'felizes', enfeite: 'festa', cor: 'arco', festa: 'confete', mexer: 'animada' } },
  { id: 'natal', nome: 'Natal', partes: { enfeite: 'gorro', bochecha: 'rosadas', cor: 'ouro', festa: 'estrelinhas' } },
  { id: 'charmosa', nome: 'Charmosa', partes: { olhos: 'piscadinha', bochecha: 'rosadas', enfeite: 'laco', cor: 'sol', festa: 'coracoes' } },
];
/* a pronta aplicada: parte da Mya da marca, mas guarda o jeito de falar que a pessoa escolheu (a pronta muda o visual, não a conversa) */
export const aplicarPronta = (p: ProntaMya, atual: AparenciaMya): AparenciaMya => ({ ...MYA_PADRAO, ...p.partes, falar: atual.falar });
export const prontaDaAparencia = (a: AparenciaMya): string | null =>
  PRONTAS_MYA.find(p => GRUPOS_MYA.every(x => x === 'falar' || aplicarPronta(p, a)[x] === a[x]))?.id ?? null;

const parte = (grupo: GrupoMya, id: string) => (PARTES_MYA[grupo].partes as ParteMya<string>[]).find(p => p.id === id);
export function parteLiberada<G extends GrupoMya>(grupo: G, id: string): boolean {
  return !!parte(grupo, id)?.liberada;
}
export const parteDoPlus = (grupo: GrupoMya, id: string) => !!parte(grupo, id)?.plus;
/* as partes do Plus que esta aparência usa (as que saem da padrão; a padrão é de todo mundo, mesmo com o brilho e a cor no Plus) */
export const partesDoPlusEm = (a: AparenciaMya): GrupoMya[] => GRUPOS_MYA.filter(x => a[x] !== MYA_PADRAO[x] && parteDoPlus(x, a[x]));
/* a mesma aparência sem as partes do Plus (cada uma volta à da marca): o que o Grátis mostra e o que "Voltar ao que é do Grátis" faz */
export function semPartesDoPlus(a: AparenciaMya): AparenciaMya {
  const r = { ...a } as Record<GrupoMya, string>;
  for (const x of partesDoPlusEm(a)) r[x] = MYA_PADRAO[x];
  return r as AparenciaMya;
}

/* o que veio guardado (ou de uma versão antiga do app) vira uma aparência válida: parte desconhecida ou ainda trancada volta ao padrão */
export function aparenciaValida(x: unknown): AparenciaMya {
  const o = (x && typeof x === 'object' ? x : {}) as Record<string, unknown>;
  const r = { ...MYA_PADRAO } as Record<GrupoMya, string>;
  for (const grupo of GRUPOS_MYA) {
    const v = o[grupo];
    if (typeof v === 'string' && parteLiberada(grupo, v)) r[grupo] = v;
  }
  return r as AparenciaMya;
}
