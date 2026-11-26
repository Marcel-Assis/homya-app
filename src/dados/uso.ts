/* Medição de uso e erros do app: vai para as mesmas tabelas do PWA (usage_events e client_errors), que só o painel do
   administrador lê. Não passa pela fila de gravação: não é dado da pessoa, e o que não for enviado pode se perder
   sem prejuízo (volta para a lista até 200 eventos, como no PWA). */
import { useEffect } from 'react';
import { AppState, Platform } from 'react-native';
import Constants from 'expo-constants';
import * as Linking from 'expo-linking';
import { usePathname } from 'expo-router';

import { erroDeQuem } from './erros';
import { solto, supabase } from './supabase';
import { useSessao } from './sessao';
import { abaDoPainel, agenteDoApp, deveEnviarErro, origemDoLink, plataformaDoApp, versaoDoApp, trocarEscopoUso, tokenDoEscopo, reporUso, type EscopoUso } from './uso-regras';

const V = Constants.expoConfig?.version ?? null;
let escopo = trocarEscopoUso(null, null);
let casa: string | null = null;
let espera: ReturnType<typeof setTimeout> | null = null;

async function tokenDaOrigem(origem: EscopoUso) {
  const { data, error } = await supabase.auth.getSession();
  return error ? null : tokenDoEscopo(escopo, origem, data.session);
}

/* uma abertura por volta para a frente (o iPhone passa por "inactive" e "active" só de puxar a central) */
function abriu() {
  if (!escopo.uid || Date.now() - escopo.ultimaAbertura < 30000) return;
  escopo.ultimaAbertura = Date.now();
  medir('open', { v: versaoDoApp(V), platform: plataformaDoApp(Platform.OS) });
  enviarOrigem();
}

/* de onde a conta nova veio (aba Marketing do painel): uma vez por abertura; o banco só aceita da conta com até 3 dias e
   fica com o primeiro registro (se a pessoa veio antes pelo site, vale o do site) */
function enviarOrigem() {
  const origem = escopo;
  if (!origem.uid || origem.origemFeita) return;
  origem.origemFeita = true;
  Linking.getInitialURL().then(async url => {
    const token = await tokenDaOrigem(origem);
    if (!token || escopo !== origem) return;
    await solto.rpc('set_origin', origemDoLink(url, Platform.OS)).setHeader('Authorization', 'Bearer ' + token);
  }).catch(() => {});
}

export function medir(name: string, props?: Record<string, unknown>) {
  if (!escopo.uid) return;
  escopo.fila.push({ name, props: { ...props, app: 'app' }, household_id: casa, user_id: escopo.uid });
  escopo.fila = escopo.fila.slice(-200);
  if (espera) clearTimeout(espera);
  espera = setTimeout(enviarUso, 8000);
  if (escopo.fila.length >= 20) void enviarUso();
}

export async function enviarUso() {
  if (espera) clearTimeout(espera);
  espera = null;
  const origem = escopo;
  if (!origem.uid || origem.enviando || !origem.fila.length) return;
  origem.enviando = true;
  const q = origem.fila.splice(0).filter(e => e.user_id === origem.uid);
  let falhou = false;
  try {
    const token = await tokenDaOrigem(origem);
    if (!token || escopo !== origem || !q.length) return;
    const r = await solto.from('usage_events').insert(q).setHeader('Authorization', 'Bearer ' + token);
    if (r.error && !r.status) {
      falhou = true;
      reporUso(escopo, origem, q);
    }
  } catch {
    falhou = true;
    reporUso(escopo, origem, q);
  } finally {
    origem.enviando = false;
    if (!falhou && escopo === origem && origem.fila.length && !espera) espera = setTimeout(enviarUso, 8000);
  }
}

export function registrarErro(message: unknown, source?: string) {
  try {
    const origem = escopo;
    if (!origem.uid) return;
    const m = String(message || 'erro').slice(0, 500);
    if (!deveEnviarErro(origem.errosVistos, m)) return;
    tokenDaOrigem(origem).then(async token => {
      if (!token || escopo !== origem) return;
      await supabase.from('client_errors')
        .insert({ message: m, source: String(source || '').slice(0, 300), app_version: versaoDoApp(V), user_agent: agenteDoApp(Platform.OS, Platform.Version, V) })
        .setHeader('Authorization', 'Bearer ' + token);
    }).catch(() => {});
  } catch {}
}

/* erros que ninguém pegou: guarda e deixa o tratamento de antes seguir (a tela vermelha no desenvolvimento) */
type ManejoErro = (e: unknown, fatal?: boolean) => void;
const EU = (globalThis as { ErrorUtils?: { getGlobalHandler: () => ManejoErro; setGlobalHandler: (f: ManejoErro) => void } }).ErrorUtils;
if (EU) {
  const antes = EU.getGlobalHandler();
  EU.setGlobalHandler((e, fatal) => {
    const err = e as { message?: string; stack?: string };
    registrarErro(err?.message ?? e, `${fatal ? 'fatal ' : ''}${String(err?.stack || '').split('\n').slice(0, 2).join(' < ')}`);
    enviarUso();
    antes(e, fatal);
  });
}

/* na raiz: "open" a cada vez que o app abre ou volta para a frente, e "tab" a cada aba que a pessoa abre */
export function useMedirUso() {
  const { sessao, casa: c } = useSessao();
  const rota = usePathname();
  const uid = sessao?.user.id ?? null;
  if (escopo.uid !== uid) {
    if (espera) clearTimeout(espera);
    espera = null;
    escopo = trocarEscopoUso(escopo, uid);
  }
  casa = uid ? c?.id ?? null : null;
  useEffect(abriu, [sessao?.user.id]);
  useEffect(() => erroDeQuem(sessao?.user.id ?? null), [sessao?.user.id]);
  const casaId = c?.id;
  useEffect(() => {
    if (uid && casaId && escopo.uid === uid) medir('tab', { tab: abaDoPainel(rota) });
  }, [rota, casaId, uid]);
  useEffect(() => {
    const s = AppState.addEventListener('change', st => {
      if (st === 'active') abriu();
      else if (st === 'background') enviarUso();
    });
    return () => s.remove();
  }, []);
}
