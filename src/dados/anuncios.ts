/* Os anúncios do Grátis (Gus, 01/11): se aparecem para esta pessoa, agora. As regras moram em regras/anuncios.ts.
   O SDK do AdMob (react-native-google-mobile-ads) ainda não está no app: até ele entrar (com a conta AdMob do Homya), nada
   aparece para ninguém, mesmo com a chave do admin ligada. O exemplo (homya-anuncio-exemplo no aparelho) existe só para os prints. */
import { useEffect, useState, useSyncExternalStore } from 'react';
import { Platform } from 'react-native';

import { useDados } from './dados';
import { usePerfil } from './perfil';
import { ehDependente } from './regras/casa';
import { ehAdminDeTeste, mostraAnuncio } from './regras/anuncios';
import { useSessao } from './sessao';
import { gravar, ler } from '@/lib/guardado';

/* o SDK (react-native-google-mobile-ads) está no app.json com o ID do app iOS do Homya; no Android vai o ID de exemplo do Google
   até a Play aprovar a conta, porque sem ID o app fecha ao abrir. O anúncio só sai num build novo do TestFlight ou das lojas
   (o Expo Go não tem o SDK), e no Android não sai nada (sem bloco, BLOCO_DO_TOPO). */
export const SDK_DE_ANUNCIOS = true;

/* a chave do teste do admin, guardada no aparelho e lida por todas as telas ao mesmo tempo */
let teste = false;
/* com o teste do admin ligado, os blocos são os de teste do Google (admob.ts): a conta nova do AdMob e o app fora da loja
   ainda não recebem anúncio de verdade, e o admin não pode tocar no próprio anúncio */
export const testeDoAdminLigado = () => teste;
let testeLido = false;
const ouvintes = new Set<() => void>();
const avisar = () => ouvintes.forEach(f => f());
function lerTeste() {
  if (testeLido) return;
  testeLido = true;
  ler<boolean>('homya-anuncio-teste', false).then(v => ((teste = v), avisar()));
}
export function useTesteDeAnuncios(): { admin: boolean; ligado: boolean; mudar: (v: boolean) => void } {
  const { sessao } = useSessao();
  const admin = ehAdminDeTeste(sessao?.user?.email);
  useEffect(lerTeste, []);
  const ligado = useSyncExternalStore(
    f => (ouvintes.add(f), () => ouvintes.delete(f)),
    () => teste,
  );
  return { admin, ligado: admin && ligado, mudar: v => (gravar('homya-anuncio-teste', (teste = v)), avisar()) };
}

let primeiro: string | null | undefined;
let exemplo: boolean | undefined;

export function useAnuncios(): { mostra: boolean; exemplo: boolean } {
  const { dados, eu } = useDados();
  const { plano } = usePerfil();
  const T = useTesteDeAnuncios();
  const [, setN] = useState(0);
  useEffect(() => {
    if (primeiro !== undefined && exemplo !== undefined) return;
    (async () => {
      exemplo = await ler<boolean>('homya-anuncio-exemplo', false);
      primeiro = await ler<string | null>('homya-primeiro-uso', null);
      if (!primeiro) gravar('homya-primeiro-uso', (primeiro = new Date().toISOString()));
      setN(n => n + 1);
    })();
  }, []);
  if (exemplo) return { mostra: true, exemplo: true };
  if (T.ligado) return { mostra: SDK_DE_ANUNCIOS && Platform.OS !== 'web', exemplo: false };
  const dias = primeiro ? (Date.now() - new Date(primeiro).getTime()) / 864e5 : 0;
  const flag = (dados.perfil.flags as Record<string, unknown> | null | undefined)?.anuncios === true;
  const mostra =
    SDK_DE_ANUNCIOS &&
    mostraAnuncio({ plano: plano === 'plus' ? 'plus' : 'free', flag, web: Platform.OS === 'web', dependente: ehDependente(dados.membros.find(m => m.user_id === eu)), diasDeUso: dias });
  return { mostra, exemplo: false };
}
