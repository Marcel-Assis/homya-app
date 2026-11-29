/** Navegação do produto v2; não depende do modo de acesso Lab. */
export const secoesHomya2 = [
  { id: 'hoje', nome: 'Hoje' },
  { id: 'ferramentas', nome: 'Ferramentas' },
  { id: 'inteligencia', nome: 'Inteligência' },
  { id: 'ajustes', nome: 'Ajustes' },
] as const;
export type SecaoHomya2 = typeof secoesHomya2[number]['id'];
export function secaoHomya2(valor: unknown): SecaoHomya2 | null {
  return secoesHomya2.find(s => s.id === valor)?.id ?? null;
}
export type NavegacaoHomya2 = Readonly<{ atual: SecaoHomya2 }>;
export const iniciarNavegacaoHomya2 = (): NavegacaoHomya2 => ({ atual: 'hoje' });
export function navegarHomya2(estado: NavegacaoHomya2, destino: unknown): NavegacaoHomya2 {
  const secao = secaoHomya2(destino);
  return secao && secao !== estado.atual ? { atual: secao } : estado;
}
