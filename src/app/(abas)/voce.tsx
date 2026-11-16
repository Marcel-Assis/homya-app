/* O endereço antigo do Seu perfil: desde 16/11 o perfil mora na aba Você (app/(abas)/eu.tsx), a última do menu (Gus) */
import { Redirect } from 'expo-router';

export default function SeuPerfil() {
  return <Redirect href="/eu" />;
}
