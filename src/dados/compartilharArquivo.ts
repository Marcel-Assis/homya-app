/* Compartilhar um texto grande como arquivo no celular (Baixar meus dados). O Share do React Native manda só texto no Android,
   e um JSON de casa grande como texto quebra o Compartilhar (limite da transação do Android). Aqui o texto vira um arquivo no
   cache do app e vai pelo expo-sharing, que funciona igual no iPhone e no Android. Sem o compartilhamento, cai no texto. */
import { Share } from 'react-native';
import { File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';

export async function compartilharArquivo(nome: string, texto: string, tipo = 'application/json', uti = 'public.json'): Promise<void> {
  if (!(await Sharing.isAvailableAsync())) {
    await Share.share({ title: nome, message: texto });
    return;
  }
  const arquivo = new File(Paths.cache, nome);
  await arquivo.write(texto); // reescreve o do mesmo dia; não apaga depois, porque o app que recebe pode ler o arquivo mais tarde
  await Sharing.shareAsync(arquivo.uri, { mimeType: tipo, dialogTitle: nome, UTI: uti });
}
