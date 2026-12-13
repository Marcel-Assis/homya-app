/* A foto da carteirinha de vacina do pet (Plus, Gus 13/12/2026, prints aprovados em project-files/pets, DEC-M-137): a pessoa tira a
   foto (ou escolhe da galeria), o app diminui para 1.280 px e manda para a rota /chat do homya-mcp com { carteirinha }. A Mya lê as
   vacinas (o nome e a data da última dose, e a próxima quando a carteirinha diz) e volta a lista; o app mostra para conferir e só
   depois cria os lembretes (as tarefas do pet). Gasta 1 pedido da cota da Mya. A foto não fica guardada em lugar nenhum. */
import * as ImagePicker from 'expo-image-picker';
import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';

import { supabase } from './supabase';
import { lerVacinas, type TipoPet, type VacinaLida } from './regras/pets';

export { lerVacinas, type VacinaLida };

export type ResultadoDaCarteirinha = { ok: true; vacinas: VacinaLida[] } | { ok: false; erro: string; acabou?: boolean } | null;

/* tirar a foto (ou escolher) e mandar para a Mya ler; null = a pessoa desistiu */
export async function lerCarteirinha(camera: boolean, especie: TipoPet): Promise<ResultadoDaCarteirinha> {
  const perm = camera ? await ImagePicker.requestCameraPermissionsAsync() : await ImagePicker.requestMediaLibraryPermissionsAsync();
  if (!perm.granted) return { ok: false, erro: camera ? 'Libere a câmera nos ajustes do celular para tirar a foto.' : 'Libere as fotos nos ajustes do celular para escolher uma.' };
  const opcoes: ImagePicker.ImagePickerOptions = { mediaTypes: ['images'], quality: 0.9 };
  const r = camera ? await ImagePicker.launchCameraAsync(opcoes) : await ImagePicker.launchImageLibraryAsync(opcoes);
  if (r.canceled || !r.assets?.[0]) return null;
  let base64: string | undefined;
  try {
    const pronta = await ImageManipulator.manipulate(r.assets[0].uri).resize({ width: 1280 }).renderAsync();
    base64 = (await pronta.saveAsync({ compress: 0.75, format: SaveFormat.JPEG, base64: true })).base64;
  } catch {
    base64 = undefined;
  }
  if (!base64) return { ok: false, erro: 'Não deu para ler a foto. Tente outra.' };
  try {
    const res = await supabase.functions.invoke('homya-mcp/chat', { body: { carteirinha: { foto: base64, especie } } });
    if (res.error) return { ok: false, erro: res.error.name === 'FunctionsHttpError' ? 'A Mya não conseguiu ler esta foto. Tente com mais luz, com a carteirinha inteira na foto.' : 'Não consegui falar com o Homya agora. Confira a internet e tente de novo.' };
    const data = (res.data ?? {}) as Record<string, unknown>;
    if (data.limite) return { ok: false, erro: 'Os pedidos à Mya deste mês acabaram. Voltam no dia 1.', acabou: true };
    const vacinas = lerVacinas(data);
    return vacinas.length ? { ok: true, vacinas } : { ok: false, erro: 'A Mya não achou vacinas nesta foto. Tente com mais luz, com a página das vacinas inteira.' };
  } catch {
    return { ok: false, erro: 'Não consegui falar com o Homya agora. Confira a internet e tente de novo.' };
  }
}
