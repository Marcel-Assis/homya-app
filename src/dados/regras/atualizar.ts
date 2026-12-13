/* Atualize o Homya (Gus 13/12/2026, thread "Bloquear Android desatualizado"): quem está num build abaixo do mínimo vê só a tela de
   atualizar. O mínimo fica no banco (app_config.versao_minima, v233), mudado pelo admin no painel (Ajustes), sem build novo.
   Compara o NÚMERO DO BUILD (versionCode no Android, CFBundleVersion no iPhone), que o EAS sobe sozinho a cada build; o nome
   (1.0.0, 1.0.1) se repete entre builds e não serve. Na dúvida, nunca bloqueia: web, build desconhecido ou mínimo vazio passam. */

export type VersaoMinima = { android?: number | null; ios?: number | null };

/* o que veio do banco (ou do aparelho) vira um VersaoMinima limpo; lixo vira vazio */
export function lerVersaoMinima(v: unknown): VersaoMinima {
  if (!v || typeof v !== 'object' || Array.isArray(v)) return {};
  const o = v as Record<string, unknown>;
  const num = (x: unknown) => (typeof x === 'number' && Number.isInteger(x) && x > 0 ? x : null);
  return { android: num(o.android), ios: num(o.ios) };
}

/* o build do aparelho ("23") em número; vazio ou estranho = null (não bloqueia) */
export function numeroDoBuild(b: string | null | undefined): number | null {
  if (b == null || !/^\d+$/.test(String(b).trim())) return null;
  const n = Number(String(b).trim());
  return n > 0 ? n : null;
}

export function precisaAtualizar(plataforma: string, build: number | null, minima: VersaoMinima): boolean {
  if (plataforma !== 'android' && plataforma !== 'ios') return false; // a web sempre está na versão nova
  const min = plataforma === 'android' ? minima.android : minima.ios;
  if (!min || build == null) return false;
  return build < min;
}

/* para onde o botão leva: a loja; no Android, quem ainda não entrou no teste fechado entra pelo link do teste */
export const LOJA = {
  android: 'https://play.google.com/store/apps/details?id=app.homya',
  androidTeste: 'https://play.google.com/apps/testing/app.homya',
  ios: 'https://apps.apple.com/app/id6828663701',
} as const;
