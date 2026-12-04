/* A cor do anel de luz que a pessoa escolhe (Gus 04/12/2026: "mais bordas para escolher já no começo", "cores diferentes do neon";
   prints v42 aprovados às 21:28Z). Sem tela e sem rede (testado em __tests__/anel.test.ts).
   members.border guarda a escolha: 201 a 210 são as dez cores livres desde o começo; 211 a 213, Cobre, Prata e Ouro, que se ganham pelo
   nível (o app confere o nível, como fazia com as bordas antigas). Sem escolha (null) ou com um número antigo (1 a 16, 101 a 147), o anel
   segue o tom do nível (DEC-M-027): Cobre, Prata, Ouro e, do nível 10 em diante, a cor da casa. */
import type { CorSeda } from '@/tema/seda';

export type TomDoAnel = 'cobre' | 'prata' | 'ouro' | 'casa';

export type CorLivre = { codigo: number; nome: string; token: CorSeda | 'aurora' };
export const CORES_LIVRES: CorLivre[] = [
  { codigo: 201, nome: 'Verde', token: 'anel-verde' },
  { codigo: 202, nome: 'Azul', token: 'anel-azul' },
  { codigo: 203, nome: 'Ametista', token: 'anel-ametista' },
  { codigo: 204, nome: 'Âmbar', token: 'anel-ambar' },
  { codigo: 205, nome: 'Rosa', token: 'anel-rosa' },
  { codigo: 206, nome: 'Vermelho', token: 'anel-vermelho' },
  { codigo: 207, nome: 'Ciano', token: 'anel-ciano' },
  { codigo: 208, nome: 'Lima', token: 'anel-lima' },
  /* no claro o "branco" some no fundo: o token vira grafite, e o nome acompanha */
  { codigo: 209, nome: 'Branco', token: 'anel-branco' },
  { codigo: 210, nome: 'Aurora', token: 'aurora' },
];
/* os tons que se ganham subindo de nível: o código e o nível em que chega */
export const TONS_DO_NIVEL: { codigo: number; tom: Exclude<TomDoAnel, 'casa'>; nome: string; nivel: number }[] = [
  { codigo: 211, tom: 'cobre', nome: 'Cobre', nivel: 1 },
  { codigo: 212, tom: 'prata', nome: 'Prata', nivel: 4 },
  { codigo: 213, tom: 'ouro', nome: 'Ouro', nivel: 7 },
];
/* a Aurora desenha um degradê com estas três */
export const TOKENS_DA_AURORA: CorSeda[] = ['anel-verde', 'anel-azul', 'anel-ametista'];

/* o tom de um nível: 1 a 10 são as faixas; o resto (11 em diante, as bordas especiais antigas) é a cor da casa */
export function tomDaBorda(k: number | null | undefined): TomDoAnel | null {
  if (!k) return null;
  if (k <= 3) return 'cobre';
  if (k <= 6) return 'prata';
  if (k <= 9) return 'ouro';
  return 'casa';
}

export type Anel = { tipo: 'cor'; token: CorSeda; nome: string } | { tipo: 'aurora'; nome: string } | { tipo: 'tom'; tom: TomDoAnel; nome: string };
export const NOME_DO_TOM: Record<TomDoAnel, string> = { cobre: 'Cobre', prata: 'Prata', ouro: 'Ouro', casa: 'Cor da casa' };

/* o anel que aparece: a escolha, quando vale; senão, o tom do nível (null sem nível, sem anel) */
export function anelDe(escolha: number | null | undefined, nivel: number | null | undefined): Anel | null {
  const livre = CORES_LIVRES.find(c => c.codigo === escolha);
  if (livre) return livre.token === 'aurora' ? { tipo: 'aurora', nome: livre.nome } : { tipo: 'cor', token: livre.token, nome: livre.nome };
  const ganho = TONS_DO_NIVEL.find(t => t.codigo === escolha);
  if (ganho && (nivel ?? 0) >= ganho.nivel) return { tipo: 'tom', tom: ganho.tom, nome: ganho.nome };
  const tom = tomDaBorda(nivel);
  return tom ? { tipo: 'tom', tom, nome: NOME_DO_TOM[tom] } : null;
}

/* a escolha que está valendo (para marcar na página): a do banco, se ainda vale, ou null (o tom do nível) */
export function escolhaValida(escolha: number | null | undefined, nivel: number | null | undefined): number | null {
  if (CORES_LIVRES.some(c => c.codigo === escolha)) return escolha!;
  const ganho = TONS_DO_NIVEL.find(t => t.codigo === escolha);
  return ganho && (nivel ?? 0) >= ganho.nivel ? ganho.codigo : null;
}
