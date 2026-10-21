/* Pedaços dos formulários de Eu: os dias da semana em fichas, o rótulo de um grupo de campos e a frase de erro embaixo. */
import { DIAS_SONO } from '@/dados/regras/habitos/sono';
import { Texto } from '@/components/ui';

/* os dias da semana em fichas, de segunda a domingo */
export const DIAS_FICHAS: [number, string][] = DIAS_SONO.map(([d, , n]) => [d, n.slice(0, 3)]);
export const alternar = (L: number[] | undefined, d: number) => ((L || []).includes(d) ? (L || []).filter(x => x !== d) : [...(L || []), d]);

export function Rotulo({ children }: { children: string }) {
  return (
    <Texto estilo="rotulo" tom="suave" className="mb-2 ml-2 normal-case tracking-normal">
      {children}
    </Texto>
  );
}
export function Erro({ frase }: { frase?: string | null }) {
  return frase ? (
    <Texto estilo="detalhe" tom="atrasado" className="-mt-1 mb-4 ml-2" accessibilityLiveRegion="polite">
      {frase}
    </Texto>
  ) : null;
}
