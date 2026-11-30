/* guardar no aparelho (preferências, fila de gravação, cópia da última tela): AsyncStorage, que funciona no iPhone,
   no Android e na web. Erro de leitura ou escrita nunca derruba a tela: volta o valor padrão. */
import AsyncStorage from '@react-native-async-storage/async-storage';

export async function ler<T>(chave: string, padrao: T, estrito = false): Promise<T> {
  try {
    const v = await AsyncStorage.getItem(chave);
    return v == null ? padrao : (JSON.parse(v) as T);
  } catch (e) {
    if (estrito) throw e;
    return padrao;
  }
}

export async function gravar(chave: string, valor: unknown): Promise<boolean> {
  try {
    if (valor == null) await AsyncStorage.removeItem(chave);
    else await AsyncStorage.setItem(chave, JSON.stringify(valor));
    return true;
  } catch {
    return false;
  }
}

/* as chaves guardadas no aparelho (para apagar as de uma pessoa ao sair); erro = nenhuma */
export async function chaves(): Promise<readonly string[]> {
  try {
    return await AsyncStorage.getAllKeys();
  } catch {
    return [];
  }
}
