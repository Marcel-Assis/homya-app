/* A foto de perfil (v155): mora no Storage, no balde privado "avatars", em <user_id>/<hora>.jpg; members.photo guarda o caminho.
   Ler pede um link assinado (vale 1 dia, guardado aqui enquanto o app está aberto). Trocar precisa de internet: a foto sobe,
   set_photo grava o caminho em todas as suas casas e a antiga é apagada. Sem foto, o avatar mostra a inicial. */
import { useEffect, useState } from 'react';
import * as ImagePicker from 'expo-image-picker';
import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';

import { useDados } from './dados';
import { supabase } from './supabase';

const DIA = 24 * 3600;
const links = new Map<string, { url: string; ate: number }>();

/* o link da foto (ou null enquanto carrega, sem internet ou sem foto) */
export function useFoto(path: string | null | undefined) {
  const [url, setUrl] = useState<string | null>(() => (path ? (links.get(path)?.url ?? null) : null));
  useEffect(() => {
    if (!path) return setUrl(null);
    const c = links.get(path);
    if (c && c.ate > Date.now()) return setUrl(c.url);
    let vivo = true;
    supabase.storage
      .from('avatars')
      .createSignedUrl(path, DIA)
      .then(({ data }) => {
        if (!data?.signedUrl) return;
        links.set(path, { url: data.signedUrl, ate: Date.now() + (DIA - 600) * 1000 });
        if (vivo) setUrl(data.signedUrl);
      })
      .catch(() => {});
    return () => {
      vivo = false;
    };
  }, [path]);
  return url;
}

const b64 = (s: string) => Uint8Array.from(atob(s), c => c.charCodeAt(0));

export function useTrocarFoto() {
  const { eu, dados, mudar } = useDados();
  const atual = dados.membros.find(m => m.user_id === eu)?.photo ?? null;
  const gravarLocal = (photo: string | null) => mudar(d => ({ ...d, membros: d.membros.map(m => (m.user_id === eu ? { ...m, photo } : m)) }));

  /* escolher da galeria (ou tirar com a câmera), cortar em quadrado, diminuir para 512 px e subir */
  const escolher = async (camera = false): Promise<{ ok: true } | { erro: string } | null> => {
    if (!eu) return null;
    const perm = camera ? await ImagePicker.requestCameraPermissionsAsync() : await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!perm.granted) return { erro: camera ? 'Libere a câmera nos ajustes do celular para tirar a foto.' : 'Libere as fotos nos ajustes do celular para escolher uma.' };
    const opcoes: ImagePicker.ImagePickerOptions = { mediaTypes: ['images'], allowsEditing: true, aspect: [1, 1], quality: 0.9 };
    const r = camera ? await ImagePicker.launchCameraAsync(opcoes) : await ImagePicker.launchImageLibraryAsync(opcoes);
    if (r.canceled || !r.assets?.[0]) return null;
    const pronta = await ImageManipulator.manipulate(r.assets[0].uri).resize({ width: 512 }).renderAsync();
    const img = await pronta.saveAsync({ compress: 0.8, format: SaveFormat.JPEG, base64: true });
    if (!img.base64) return { erro: 'Não deu para ler a foto. Tente outra.' };
    const path = `${eu}/${Date.now()}.jpg`;
    const up = await supabase.storage.from('avatars').upload(path, b64(img.base64), { contentType: 'image/jpeg', upsert: false });
    if (up.error) return { erro: 'Precisa de internet para trocar a foto. Tente de novo daqui a pouco.' };
    const s = await supabase.rpc('set_photo', { p_path: path });
    if (s.error) return { erro: 'A foto subiu, mas não deu para salvar. Tente de novo.' };
    links.set(path, { url: img.uri, ate: Date.now() + 3600 * 1000 }); // mostra na hora, sem esperar o link
    gravarLocal(path);
    if (atual)
      supabase.storage
        .from('avatars')
        .remove([atual])
        .then(
          () => {},
          () => {},
        );
    return { ok: true };
  };
  const tirar = async (): Promise<{ ok: true } | { erro: string }> => {
    const s = await supabase.rpc('set_photo', { p_path: '' });
    if (s.error) return { erro: 'Precisa de internet para tirar a foto.' };
    gravarLocal(null);
    if (atual)
      supabase.storage
        .from('avatars')
        .remove([atual])
        .then(
          () => {},
          () => {},
        );
    return { ok: true };
  };
  return { atual, escolher, tirar };
}
