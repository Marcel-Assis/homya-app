/* A cópia da casa guardada no aparelho (para abrir na hora e funcionar sem internet) é de UMA pessoa: leva as coisas "Só eu" dela,
   o perfil e o saldo. Por isso a chave tem a pessoa e a casa (R1, IA-077): no mesmo aparelho, quem entra depois na mesma casa
   não abre a cópia de quem saiu. Ao sair (ou excluir o cadastro), as cópias de quem saiu são apagadas, e as de antes do R1
   (só com a casa, sem dono) também. */
import { chaves, gravar } from '@/lib/guardado';

export const chavePrevisao = (eu: string, casa: string) => `homya-previsao-${eu}-${casa}`;
export const chaveDados = (eu: string, casa: string) => `homya-dados-${eu}-${casa}`;
export const chaveRevs = (eu: string, casa: string) => `homya-revs-${eu}-${casa}`;
/* as chaves de antes do R1, sem a pessoa: ninguém lê mais, só apaga */
export const chavesAntigas = (casa: string) => [`homya-dados-${casa}`, `homya-revs-${casa}`];

const UUID = '[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}';
const ANTIGA = new RegExp(`^homya-(dados|revs)-${UUID}$`);

/* as chaves que saem quando esta pessoa sai do aparelho: as cópias dela e as antigas, sem dono */
export function chavesParaApagar(eu: string, todas: readonly string[]): string[] {
  const minhas = [chavePrevisao(eu, ""), `homya-dados-${eu}-`, `homya-revs-${eu}-`];
  return todas.filter(k => ANTIGA.test(k) || minhas.some(p => k.startsWith(p)) || k === `homya-tempo-programa-${eu}`);
}

export async function apagarCopias(eu: string): Promise<void> {
  const ks = chavesParaApagar(eu, await chaves());
  await Promise.all(ks.map(k => gravar(k, null)));
}
