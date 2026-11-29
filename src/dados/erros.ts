/* Os erros do app no Sentry (Gus 02/11): o erro chega com a pilha, o aparelho, a versão e o caminho até ele, sem esperar o
   print de alguém. Liga só no app de verdade (regras/erros.ts) e sem dados da pessoa (semDadosPessoais). O DSN é público
   (só deixa mandar erros, não ler), por isso fica aqui, como o endereço do Supabase. O client_errors do painel continua. */
import * as Sentry from '@sentry/react-native';
import Constants from 'expo-constants';
import { Platform } from 'react-native';

import { migalhaSemDados, semDadosPessoais, sentryLigado } from './regras/erros';
import { telemetriaLabBloqueada } from '@/homya2/lab/privacidade';

const DSN = 'https://43ebe06178317536d52c7403cde41d05@o4512364138070016.ingest.us.sentry.io/4512364145737728';
const host = typeof location === 'undefined' ? undefined : location.hostname;
export const errosLigados = sentryLigado(Platform.OS, __DEV__, host, process.env.NODE_ENV === 'test');

export function ligarErros() {
  if (!errosLigados) return;
  Sentry.init({
    dsn: DSN,
    release: `homya-app@${Constants.expoConfig?.version ?? '?'}`,
    environment: Platform.OS === 'web' ? 'web' : 'app',
    sendDefaultPii: false,
    tracesSampleRate: 0, // só erros: medir velocidade gasta a cota do plano grátis
    beforeSend: e => telemetriaLabBloqueada() ? null : semDadosPessoais(e),
    beforeBreadcrumb: m => telemetriaLabBloqueada() ? null : migalhaSemDados(m),
  });
}

/* quem é a pessoa, só pelo id da conta (conta quantas pessoas o erro pegou) */
export function erroDeQuem(id: string | null) {
  if (errosLigados) Sentry.setUser(id ? { id } : null);
}

/* o erro que a tela pegou (o ErrorBoundary das abas): ele não chega ao Sentry sozinho */
export function mandarErro(e: unknown) {
  if (errosLigados && !telemetriaLabBloqueada()) Sentry.captureException(e);
}
