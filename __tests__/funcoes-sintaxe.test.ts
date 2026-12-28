/* As funções do Supabase (Deno) não passam pelo tsc do app: um } a menos só aparecia ao publicar (push, PR #545).
   Aqui cada arquivo .ts das funções é lido pelo TypeScript só pela sintaxe. */
import ts from 'typescript';

type Fs = { readdirSync: (p: string) => string[]; readFileSync: (p: string, e: 'utf8') => string; statSync: (p: string) => { isDirectory: () => boolean } };
const { readdirSync, readFileSync, statSync } = jest.requireActual('fs') as Fs;
const { join } = jest.requireActual('path') as { join: (...p: string[]) => string };
declare const process: { cwd: () => string };

const PASTA = join(process.cwd(), 'supabase', 'functions');
const arquivos = (dir: string): string[] =>
  readdirSync(dir).flatMap((n: string) => {
    const p = join(dir, n);
    return statSync(p).isDirectory() ? arquivos(p) : p.endsWith('.ts') ? [p] : [];
  });

describe('funções do Supabase: a sintaxe fecha', () => {
  it.each(arquivos(PASTA).map(p => [p.slice(PASTA.length + 1), p]))('%s', (_nome, p) => {
    const r = ts.transpileModule(readFileSync(p, 'utf8'), { reportDiagnostics: true, compilerOptions: { target: ts.ScriptTarget.ESNext } });
    expect((r.diagnostics ?? []).map(d => ts.flattenDiagnosticMessageText(d.messageText, ' '))).toEqual([]);
  });
});
