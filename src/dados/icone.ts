/* Trocar o ícone do app no celular (expo-alternate-app-icons). Só no build das lojas: na web, no Expo Go e nos testes o módulo
   não existe e o grupo Ícone do app não aparece. O celular avisa da troca (no iPhone um aviso do sistema; no Android o app
   fecha e abre de novo), então a escolha vale na hora, sem gravar nada no banco: é deste aparelho, como o tema. */
import { Platform } from 'react-native';

type Modulo = typeof import('expo-alternate-app-icons');
let modulo: Modulo | null | undefined;

function carregar(): Modulo | null {
  if (modulo !== undefined) return modulo;
  modulo = null;
  if (Platform.OS === 'web') return null;
  try {
    const m: Modulo = require('expo-alternate-app-icons');
    if (m.supportsAlternateIcons) modulo = m;
  } catch {
    /* sem o módulo nativo (Expo Go): fica sem a troca */
  }
  return modulo;
}

export const iconeDisponivel = () => carregar() != null;

export function iconeNoCelular(): string | null {
  try {
    return carregar()?.getAppIconName() ?? null;
  } catch {
    return null;
  }
}

/* devolve true quando o celular trocou */
export async function trocarIcone(id: string | null): Promise<boolean> {
  const m = carregar();
  if (!m) return false;
  try {
    await m.setAlternateAppIcon(id);
    return true;
  } catch {
    return false;
  }
}
