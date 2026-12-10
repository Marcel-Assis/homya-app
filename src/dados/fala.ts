/* Falar com a Mya (Gus 10/12/2026, print 15): o microfone do campo transforma a fala em texto com o reconhecimento do PRÓPRIO aparelho
   (iPhone e Android: expo-speech-recognition; web: a Web Speech API do navegador). Nada passa pela IA e não gasta o uso do mês.
   O texto aparece no campo enquanto a pessoa fala; ao parar, fica lá para ela conferir e tocar na Mya para enviar.
   - No app instalado, o reconhecimento pede um build novo: num build antigo o módulo não existe e o microfone simplesmente não aparece
     (requireOptionalNativeModule, sem quebrar a tela).
   - Na web, só aparece onde o navegador tem a Web Speech API (Chrome, Edge, Safari); no Firefox, não.
   Regras puras em regras/fala.ts. */
import { useCallback, useEffect, useRef, useState } from 'react';
import { Platform } from 'react-native';
import { requireOptionalNativeModule } from 'expo';

import { juntarFala, LINGUA_DA_FALA, mensagemDoErroDaFala } from './regras/fala';

type Assinatura = { remove: () => void };
type Nativo = {
  start: (o: Record<string, unknown>) => void;
  stop: () => void;
  abort: () => void;
  requestPermissionsAsync: () => Promise<{ granted: boolean }>;
  isRecognitionAvailable: () => boolean;
  addListener: (evento: string, f: (e: any) => void) => Assinatura; // eslint-disable-line @typescript-eslint/no-explicit-any -- eventos do módulo nativo
};
type ReconhecedorWeb = {
  lang: string;
  interimResults: boolean;
  continuous: boolean;
  onresult: ((e: { resultIndex: number; results: ArrayLike<ArrayLike<{ transcript: string }> & { isFinal: boolean }> }) => void) | null;
  onerror: ((e: { error: string }) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
  abort: () => void;
};

function moduloNativo(): Nativo | null {
  if (Platform.OS === 'web') return null;
  try {
    return requireOptionalNativeModule<Nativo>('ExpoSpeechRecognition');
  } catch {
    return null;
  }
}
function construtorWeb(): (new () => ReconhecedorWeb) | null {
  if (Platform.OS !== 'web' || typeof window === 'undefined') return null;
  const w = window as unknown as { SpeechRecognition?: new () => ReconhecedorWeb; webkitSpeechRecognition?: new () => ReconhecedorWeb };
  return w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null;
}

/* tem como falar neste aparelho? (decide se o microfone aparece) */
export function falaDisponivel(): boolean {
  const n = moduloNativo();
  if (n) {
    try {
      return n.isRecognitionAvailable();
    } catch {
      return false;
    }
  }
  return !!construtorWeb();
}

/* useFala(texto atual, trocar o texto, aviso de erro): ouvindo, começar, parar. O que a pessoa já tinha escrito fica, e a fala entra depois */
export function useFala(base: string, aoMudar: (t: string) => void, aoErro: (msg: string) => void) {
  const [ouvindo, setOuvindo] = useState(false);
  const [disponivel] = useState(falaDisponivel);
  const inicio = useRef('');
  const final = useRef('');
  const web = useRef<ReconhecedorWeb | null>(null);
  const subs = useRef<Assinatura[]>([]);
  const mudar = useRef(aoMudar);
  const erro = useRef(aoErro);
  mudar.current = aoMudar;
  erro.current = aoErro;

  const limpar = useCallback(() => {
    for (const s of subs.current) s.remove();
    subs.current = [];
    web.current = null;
    setOuvindo(false);
  }, []);
  useEffect(() => () => {
    web.current?.abort();
    moduloNativo()?.abort();
    for (const s of subs.current) s.remove();
  }, []);

  const parar = useCallback(() => {
    if (web.current) web.current.stop();
    else moduloNativo()?.stop();
  }, []);

  const comecar = useCallback(async () => {
    inicio.current = base;
    final.current = '';
    const n = moduloNativo();
    if (n) {
      const p = await n.requestPermissionsAsync().catch(() => ({ granted: false }));
      if (!p.granted) return erro.current(mensagemDoErroDaFala('not-allowed'));
      subs.current = [
        n.addListener('result', (e: { isFinal: boolean; results: { transcript: string }[] }) => {
          const t = e.results?.[0]?.transcript ?? '';
          if (e.isFinal) final.current = juntarFala(final.current, t);
          mudar.current(juntarFala(inicio.current, e.isFinal ? final.current : juntarFala(final.current, t)));
        }),
        n.addListener('error', (e: { error: string }) => {
          const m = mensagemDoErroDaFala(e.error);
          if (m) erro.current(m);
        }),
        n.addListener('end', limpar),
      ];
      setOuvindo(true);
      try {
        n.start({ lang: LINGUA_DA_FALA, interimResults: true, continuous: false, addsPunctuation: true });
      } catch {
        limpar();
        erro.current(mensagemDoErroDaFala('service-not-allowed'));
      }
      return;
    }
    const W = construtorWeb();
    if (!W) return;
    const r = new W();
    r.lang = LINGUA_DA_FALA;
    r.interimResults = true;
    r.continuous = false;
    r.onresult = e => {
      let parcial = '';
      for (let i = e.resultIndex; i < e.results.length; i++) {
        const res = e.results[i];
        if (res.isFinal) final.current = juntarFala(final.current, res[0].transcript);
        else parcial = juntarFala(parcial, res[0].transcript);
      }
      mudar.current(juntarFala(inicio.current, juntarFala(final.current, parcial)));
    };
    r.onerror = e => {
      const m = mensagemDoErroDaFala(e.error);
      if (m) erro.current(m);
    };
    r.onend = limpar;
    web.current = r;
    setOuvindo(true);
    try {
      r.start();
    } catch {
      limpar();
    }
  }, [base, limpar]);

  return { disponivel, ouvindo, comecar, parar };
}
