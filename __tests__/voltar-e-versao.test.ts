/* O voltar do Android (Gus 02/11) e a tela em branco depois de uma versão nova.
   - Voltar: com o getId nas abas, abrir um segundo item da mesma página (o hábito A pelo Hoje, depois o B pelo Pessoal) deixava
     a chave do A no caminho; o voltar chegava nela, o menu não achava a página e o voltar saía de todas de uma vez.
     Sem o getId, o caminho só tem páginas que existem. As páginas de item montam de novo pela chave (porItem).
   - Versão nova: o pedaço de uma página que saiu do site é reconhecido e recarrega, no máximo uma vez por minuto. */
import { TabRouter } from 'expo-router/build/react-navigation/routers/TabRouter';

import { chaveDoItem } from '../src/lib/porItem';
import { faltouPedaco, podeRecarregarSozinho } from '../src/dados/versaoNova';

declare const __dirname: string;
const fs = jest.requireActual('fs') as { readFileSync: (p: string, e: 'utf8') => string; readdirSync: (p: string) => string[]; statSync: (p: string) => { isDirectory: () => boolean } };
const ABAS = `${__dirname}/../src/app/(abas)`;

const NOMES = ['index', 'eu', 'habito'];
function caminhar(getId: boolean) {
  const r = TabRouter({ backBehavior: 'history' });
  const opt = { routeNames: NOMES, routeParamList: {}, routeGetIdList: getId ? { habito: ({ params }: { params?: { id?: string } }) => params?.id } : {} };
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  let s: any = { routeKeySeq: 1, key: 'abas', type: 'tab', stale: false, index: 0, routeNames: NOMES, routes: [{ name: 'index', key: 'index-1' }], history: [{ type: 'route', key: 'index-1' }] };
  const vistas: string[] = [];
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const fazer = (a: any) => {
    const x = r.getStateForAction(s, a, opt as never);
    if (!x || typeof x !== 'object' || !('state' in x)) return vistas.push('saiu'), undefined;
    s = x.state;
    const v = s.routes[s.index];
    vistas.push(v.params?.id ? `${v.name} ${v.params.id}` : v.name);
  };
  const ir = (name: string, params?: object) => fazer({ type: 'NAVIGATE', payload: { name, params } });
  ir('habito', { id: 'A' }); // pelo Hoje
  ir('eu');
  ir('habito', { id: 'B' }); // pelo Pessoal
  fazer({ type: 'GO_BACK' });
  fazer({ type: 'GO_BACK' });
  return vistas;
}

test('o voltar recua uma página por vez depois de abrir dois itens da mesma página', () => {
  expect(caminhar(false)).toEqual(['habito A', 'eu', 'habito B', 'eu', 'index']);
  // o que acontecia com o getId: o segundo voltar saía das abas
  expect(caminhar(true).slice(-1)).toEqual(['saiu']);
});

test('nenhuma página das abas usa getId', () => {
  const abas = fs.readFileSync(`${ABAS}/_layout.tsx`, 'utf8');
  expect(abas).not.toMatch(/getId=/);
});

test('toda página com [parâmetro] monta de novo quando o item muda (porItem)', () => {
  const faltam: string[] = [];
  const andar = (d: string) => {
    for (const f of fs.readdirSync(d)) {
      const p = `${d}/${f}`;
      if (fs.statSync(p).isDirectory()) andar(p);
      else if (f.endsWith('.tsx') && p.includes('[') && !/porItem\(/.test(fs.readFileSync(p, 'utf8'))) faltam.push(p.slice(ABAS.length));
    }
  };
  andar(ABAS);
  expect(faltam).toEqual([]);
});

test('a chave do item junta os parâmetros da página', () => {
  expect(chaveDoItem({ id: 'hg', ex: 'e1', de: 'eu' }, ['id', 'ex'])).toBe('hg/e1');
  expect(chaveDoItem({ id: 'A' }, ['id'])).not.toBe(chaveDoItem({ id: 'B' }, ['id']));
});

test('reconhece o pedaço do app que não veio', () => {
  expect(faltouPedaco(new Error('Loading module http://x/_expo/static/js/web/index-be60.js failed.'))).toBe(true);
  expect(faltouPedaco(new TypeError('Failed to fetch dynamically imported module: https://homya.app/a.js'))).toBe(true);
  expect(faltouPedaco(new TypeError('Importing a module script failed.'))).toBe(true);
  expect(faltouPedaco(new Error("Cannot read properties of undefined (reading 'id')"))).toBe(false);
});

test('recarrega sozinho no máximo uma vez por minuto', () => {
  expect(podeRecarregarSozinho(100000, 0)).toBe(true);
  expect(podeRecarregarSozinho(100000, 70000)).toBe(false);
  expect(podeRecarregarSozinho(140000, 70000)).toBe(true);
});
