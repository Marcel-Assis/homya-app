/* O app.json, mais o Google nativo no iPhone: o plugin do Google pede o esquema do ID do iOS (Google Cloud › Credentials)
   e quebra o build sem ele. Por isso só entra quando EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID existe (no .env ou no ambiente do EAS);
   sem ele, o Google entra pelo navegador. */
import type { ConfigContext, ExpoConfig } from 'expo/config';

export default ({ config }: ConfigContext): ExpoConfig => {
  const idIos = process.env.EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID ?? '';
  const google = idIos ? [['@react-native-google-signin/google-signin', { iosUrlScheme: `com.googleusercontent.apps.${idIos.replace('.apps.googleusercontent.com', '')}` }]] : [];
  return { ...config, plugins: [...(config.plugins ?? []), ...google] } as ExpoConfig;
};
