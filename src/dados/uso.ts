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
import { abaDoPainel, agenteDoApp, deveEnviarErro, origemDoLink, plataformaDoApp, versaoDoApp } from './uso-regras';

type Evento = { name: string; props: Record<string, unknown> | null; household_id: string | null; user_id: string };

const V = Constants.expoConfig?.version ?? null;
let uid: string | null = null;
let geracao = 0;
let casa: string | null = null;
let fila: Evento[] = [];
let espera: ReturnType<typeof setTimeout> | null = null;
const errosVistos = new Set<string>();
let ultimaAbertura = 0;
let origemFeita = false;

async function credencialDaConta(conta: string, ciclo: number) {
  const { data, error } = await supabase.auth.getSession();
  const sessao = data.session;
  if (error || ciclo !== geracao || sessao?.user.id !== conta || !sessao.access_token) return null;
  return `Bearer ${sessao.access_token}`;
}

/* uma abertura por volta para a frente (o iPhone passa por "inactive" e "active" só de puxar a central) */
function abriu() {
  if (!uid || Date.now() - ultimaAbertura < 30000) return;
  ultimaAbertura = Date.now();
  medir('open', { v: versaoDoApp(V), platform: plataformaDoApp(Platform.OS) });
  enviarOrigem();
}

/* de onde a conta nova veio (aba Marketing do painel): uma vez por abertura; o banco só aceita da conta com até 3 dias e
   fica com o primeiro registro (se a pessoa veio antes pelo site, vale o do site) */
function enviarOrigem() {
  const conta = uid, ciclo = geracao;
  if (!conta || origemFeita) return;
  origemFeita = true;
  Linking.getInitialURL()
    .then(async url => {
      if (ciclo !== geracao) return;
      const credencial = await credencialDaConta(conta, ciclo);
      if (!credencial || ciclo !== geracao) return;
      return solto.rpc('set_origin', origemDoLink(url, Platform.OS)).setHeader('Authorization', credencial);
    })
    .then(() => {}, () => {});
}

export function medir(name: string, props?: Record<string, unknown>) {
  if (!uid) return;
  fila.push({ name, props: { ...props, app: 'app' }, household_id: casa, user_id: uid });
  if (espera) clearTimeout(espera);
  espera = setTimeout(enviarUso, 8000);
  if (fila.length >= 20) enviarUso();
}

export async function enviarUso() {
  if (espera) clearTimeout(espera);
  espera = null;
  const conta = uid, ciclo = geracao;
  const q = fila.splice(0);
  if (!conta || !q.length) return;
  let r: { error: unknown; status: number };
  try {
    const credencial = await credencialDaConta(conta, ciclo);
    if (!credencial || ciclo !== geracao) return;
    r = await solto.from('usage_events').insert(q).setHeader('Authorization', credencial);
  } catch (e) {
    r = { error: e, status: 0 };
  }
  if (ciclo === geracao && r.error && !r.status) fila = [...q, ...fila].slice(-200); // sem internet: vai no próximo envio
}

export function registrarErro(message: unknown, source?: string) {
  try {
    if (!uid) return;
    const m = String(message || 'erro').slice(0, 500);
    if (!deveEnviarErro(errosVistos, m)) return;
    supabase
      .from('client_errors')
      .insert({ message: m, source: String(source || '').slice(0, 300), app_version: versaoDoApp(V), user_agent: agenteDoApp(Platform.OS, Platform.Version, V) })
      .then(() => {}, () => {});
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
  const conta = sessao?.user.id ?? null;
  if (uid !== conta) {
    uid = conta;
    geracao++;
    if (espera) clearTimeout(espera);
    espera = null;
    fila = [];
    errosVistos.clear();
    ultimaAbertura = 0;
    origemFeita = false;
  }
  casa = c?.id ?? null;
  useEffect(abriu, [sessao?.user.id]);
  useEffect(() => erroDeQuem(sessao?.user.id ?? null), [sessao?.user.id]);
  const casaId = c?.id;
  useEffect(() => {
    if (uid && casaId) medir('tab', { tab: abaDoPainel(rota) });
  }, [rota, casaId]);
  useEffect(() => {
    const s = AppState.addEventListener('change', st => {
      if (st === 'active') abriu();
      else if (st === 'background') enviarUso();
    });
    return () => s.remove();
  }, []);
}
