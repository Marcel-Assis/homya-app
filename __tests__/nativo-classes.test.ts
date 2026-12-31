/* Classes que valem na web e se perdem no app instalado (iPhone e Android). O NativeWind (react-native-css-interop) não sabe
   quem é o primeiro ou o último filho, nem lê cor com transparência quando a cor é variável; e só converte className nos
   componentes que ele embrulha (View, Text, Pressable…), não no Animated.View. Varredura do Android (08/12/2026, PRB-007):
   - "last:border-b-0" virava "border-b-0" em todas as linhas (os passos da tarefa perdiam todas as linhas finas);
   - "bg-primary/15" não gera nada (o emoji escolhido da casa ficava sem marca);
   - className num Animated.View sumia (a linha arrastada do Ordenar ficava transparente).
   Este teste lê o código de src/ e barra a volta de cada um. */
import ts from 'typescript';

/* o Node (sem os tipos dele no projeto) */
declare const __dirname: string;
const { readFileSync, readdirSync, statSync } = jest.requireActual('fs') as {
  readFileSync: (p: string, e: 'utf8') => string;
  readdirSync: (p: string) => string[];
  statSync: (p: string) => { isDirectory: () => boolean };
};
const join = (...p: string[]) => p.join('/');

const RAIZ = join(__dirname, '..', 'src');
function arquivos(dir: string): string[] {
  return readdirSync(dir).flatMap(n => {
    const p = join(dir, n);
    return statSync(p).isDirectory() ? arquivos(p) : /\.tsx?$/.test(n) ? [p] : [];
  });
}

/* os textos que vão para className (a própria classe e os textos de dentro de cn(...) ou de um ternário) */
function classes(arq: string) {
  const sf = ts.createSourceFile(arq, readFileSync(arq, 'utf8'), ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
  const achados: { linha: number; texto: string; tag: string }[] = [];
  const textos = (n: ts.Node, tag: string) => {
    if (ts.isStringLiteralLike(n)) achados.push({ linha: sf.getLineAndCharacterOfPosition(n.getStart()).line + 1, texto: n.text, tag });
    ts.forEachChild(n, f => textos(f, tag));
  };
  const andar = (n: ts.Node) => {
    if (ts.isJsxAttribute(n) && /ClassName$|^className$/.test(n.name.getText()) && n.initializer) textos(n.initializer, (n.parent.parent as ts.JsxOpeningLikeElement).tagName.getText());
    ts.forEachChild(n, andar);
  };
  andar(sf);
  return achados;
}

const TODAS = arquivos(RAIZ).flatMap(arq => classes(arq).map(c => ({ ...c, onde: `${arq.slice(RAIZ.length + 1)}:${c.linha}` })));

test('a varredura acha as classes do app (o teste não está lendo nada)', () => {
  expect(TODAS.length).toBeGreaterThan(1000);
});

test('sem variante de posição (first:, last:, odd:, even:): no aparelho ela vale para todos os filhos', () => {
  const ruins = TODAS.filter(c => /(^|\s)(first|last|odd|even|only|first-of-type|last-of-type|group-[a-z-]+|peer-[a-z-]+|hover|focus-within|focus-visible|placeholder|before|after):/.test(c.texto));
  expect(ruins.map(c => `${c.onde} ${c.texto}`)).toEqual([]);
});

test('sem cor com transparência na classe (bg-primary/15): as cores são variáveis e a classe sai vazia', () => {
  const ruins = TODAS.filter(c => /(^|\s)(bg|text|border|ring|fill|stroke)-[a-z-]+\/\d+(\s|$)/.test(c.texto));
  expect(ruins.map(c => `${c.onde} ${c.texto}`)).toEqual([]);
});

test('sem className em Animated.*: o NativeWind não embrulha o Animated e a classe se perde no aparelho', () => {
  const ruins = TODAS.filter(c => /^Animated\./.test(c.tag));
  expect(ruins.map(c => `${c.onde} <${c.tag}> ${c.texto}`)).toEqual([]);
});

test('campo de texto com letra grande só pela peça Campo (grande): no iPhone a letra que não cabe na altura aparece cortada (DEC-M-256)', () => {
  const ruins = TODAS.filter(c => /^(Campo|TextInput|EntradaDeTexto)$/.test(c.tag) && !c.onde.startsWith('components/ui/Campo.tsx') && /text-(\[(1[89]|[2-9]\d)px\]|numero|chamada|titulo-grande|relogio)/.test(c.texto));
  expect(ruins.map(c => `${c.onde} ${c.texto}`)).toEqual([]);
});
