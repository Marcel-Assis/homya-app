/* O leitor de QR e código de barras da web (public/zxing/zxing_reader.wasm) é a cópia do zxing-wasm do node_modules:
   se o pacote subir de versão, o arquivo do site tem que ser trocado junto, ou o leitor não abre no iPhone. */
declare const __dirname: string;
type Bytes = { equals: (b: Bytes) => boolean; length: number };
const fs = jest.requireActual('fs') as { readFileSync: { (p: string): Bytes; (p: string, e: 'utf8'): string } };
const raiz = `${__dirname}/..`;

test('o leitor do site é o mesmo do zxing-wasm instalado', () => {
  const site = fs.readFileSync(`${raiz}/public/zxing/zxing_reader.wasm`);
  const pacote = fs.readFileSync(`${raiz}/node_modules/zxing-wasm/dist/reader/zxing_reader.wasm`);
  expect(site.length).toBeGreaterThan(0);
  expect(site.equals(pacote)).toBe(true);
});

test('a CSP deixa o WebAssembly rodar', () => {
  expect(fs.readFileSync(`${raiz}/public/_headers`, 'utf8')).toMatch(/script-src[^;]*'wasm-unsafe-eval'/);
});
