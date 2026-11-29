import type { AdaptadorLocal, ChaveLocal, LeituraBruta, RegistroLocal, ResultadoCAS } from './armazenamento';

/** Apenas laboratório sintético, sem ligação com a UI, sessão ou armazenamento v1.
 * O namespace é fixo e a chave aceita somente donos fictícios lab-*.
 * IndexedDB não é cofre: proteção por origem não substitui criptografia ou autorização.
 */
export const BANCO_LAB_WEB = 'homya2-lab-sintetico-v1';
const STORE = 'registros';
const LIMITE_BYTES = 256 * 1024;
const PRAZO_ABERTURA = 5000;
export type ArmazenamentoWebLab = AdaptadorLocal & { fechar: () => void };
export const chaveSinteticaLab = (c: ChaveLocal) => /^lab-[a-zA-Z0-9_-]{1,124}$/.test(c.dono) &&
  /^[a-zA-Z0-9_-]{1,128}$/.test(c.colecao) && /^[a-zA-Z0-9_-]{1,128}$/.test(c.id);
const chave = (c: ChaveLocal): string[] => [c.dono, c.colecao, c.id];
const mesma = (a: ChaveLocal, b: ChaveLocal) => a.dono === b.dono && a.colecao === b.colecao && a.id === b.id;
const inteiro = (n: number) => Number.isSafeInteger(n) && n > 0;

export function abrirIndexedDbLab(fabrica?: IDBFactory): Promise<ArmazenamentoWebLab | null> {
  return new Promise(resolve => {
    let req: IDBOpenDBRequest;
    try {
      const idb = fabrica ?? (typeof indexedDB === 'undefined' ? undefined : indexedDB);
      if (!idb) { resolve(null); return; }
      req = idb.open(BANCO_LAB_WEB, 1);
    } catch { resolve(null); return; }
    let terminou = false;
    const timer = setTimeout(falhar, PRAZO_ABERTURA);
    function falhar() {
      if (terminou) return;
      terminou = true;
      clearTimeout(timer);
      resolve(null);
    }
    req.onerror = falhar;
    req.onblocked = falhar;
    req.onupgradeneeded = e => {
      try {
        if (terminou || e.oldVersion !== 0) { req.transaction?.abort(); return; }
        req.result.createObjectStore(STORE);
      } catch { req.transaction?.abort(); }
    };
    req.onsuccess = () => {
      const db = req.result;
      if (terminou || !db.objectStoreNames.contains(STORE)) { db.close(); falhar(); return; }
      terminou = true;
      clearTimeout(timer);
      let aberto = true;
      const fechar = () => { aberto = false; db.close(); };
      db.onversionchange = fechar;
      db.onclose = () => { aberto = false; };
      function executar<T>(modo: IDBTransactionMode, inicial: T, falha: T, operacao: (store: IDBObjectStore, definir: (r: T) => void, tx: IDBTransaction) => void): Promise<T> {
        return new Promise(ok => {
          if (!aberto) { ok(falha); return; }
          let tx: IDBTransaction;
          try { tx = db.transaction(STORE, modo); } catch { ok(falha); return; }
          let resultado = inicial;
          tx.oncomplete = () => ok(resultado);
          tx.onabort = () => ok(falha);
          tx.onerror = () => { /* erro de request aborta a transação por padrão */ };
          try { operacao(tx.objectStore(STORE), r => { resultado = r; }, tx); }
          catch { try { tx.abort(); } catch { ok(falha); } }
        });
      }
      resolve({
        fechar,
        async ler(c): Promise<LeituraBruta> {
          if (!chaveSinteticaLab(c)) return { estado: 'indisponivel' };
          return executar<LeituraBruta>('readonly', { estado: 'ausente' }, { estado: 'indisponivel' }, (store, definir) => {
            const leitura = store.get(chave(c));
            leitura.onsuccess = () => {
              if (leitura.result !== undefined) definir({ estado: 'encontrado', registro: leitura.result as RegistroLocal });
            };
          });
        },
        async compararEGravar(c, esperada, registro): Promise<ResultadoCAS> {
          if (!chaveSinteticaLab(c) || !mesma(c, registro.chave) ||
              !inteiro(registro.esquema) || (esperada !== null && !inteiro(esperada)) ||
              !inteiro(registro.revisao) || registro.revisao !== (esperada ?? 0) + 1 ||
              typeof registro.removido !== 'boolean' ||
              (registro.removido ? (registro.dados !== null || esperada === null) :
                typeof registro.dados !== 'string' || new TextEncoder().encode(registro.dados).byteLength > LIMITE_BYTES)) return 'indisponivel';
          return executar<ResultadoCAS>('readwrite', 'conflito', 'indisponivel', (store, definir, tx) => {
            // Leitura e escrita na MESMA transação, sem await entre requests.
            const leitura = store.get(chave(c));
            leitura.onsuccess = () => {
              try {
                const anterior = leitura.result as RegistroLocal | undefined;
                if ((anterior?.revisao ?? null) !== esperada || anterior?.removido ||
                    (anterior && (anterior.esquema !== registro.esquema || !mesma(anterior.chave, c)))) return;
                store.put(registro, chave(c));
                definir('gravado');
              } catch { tx.abort(); }
            };
          });
        },
      });
    };
  });
}
