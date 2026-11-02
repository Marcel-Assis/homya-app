/* Lint do app: só as regras que acham bug (sonarjs e os hooks do React). As de estilo ficam desligadas
   (ternário dentro de ternário, função "complexa demais"…): são o jeito do código, não erro. Rode com `npm run lint`. */
import tseslint from 'typescript-eslint';
import sonarjs from 'eslint-plugin-sonarjs';
import reactHooks from 'eslint-plugin-react-hooks';

const DESLIGADAS = {
  // estilo
  'sonarjs/no-nested-conditional': 'off',
  'sonarjs/prefer-read-only-props': 'off',
  'sonarjs/cognitive-complexity': 'off',
  'sonarjs/no-nested-template-literals': 'off',
  'sonarjs/prefer-regexp-exec': 'off',
  'sonarjs/no-nested-functions': 'off',
  'sonarjs/function-return-type': 'off',
  'sonarjs/no-redundant-optional': 'off',
  'sonarjs/void-use': 'off',
  'sonarjs/no-nested-assignment': 'off',
  'sonarjs/no-inverted-boolean-check': 'off',
  'sonarjs/todo-tag': 'off',
  'sonarjs/concise-regex': 'off',
  'sonarjs/regex-complexity': 'off',
  'sonarjs/prefer-specific-assertions': 'off',
  // alarme falso neste código
  'sonarjs/different-types-comparison': 'off', // compara null com undefined de propósito
  'sonarjs/no-alphabetical-sort': 'off', // ordena datas ISO e dias 0–6, que ordenam certo como texto
  'sonarjs/pseudo-random': 'off', // confete e ids curtos dentro de um hábito; o id das linhas usa crypto.randomUUID
  'sonarjs/super-linear-regex': 'off',
  'sonarjs/anchor-precedence': 'off',
  'sonarjs/duplicates-in-character-class': 'off',
  'sonarjs/no-clear-text-protocols': 'off', // a nota do RJ é http mesmo
  'sonarjs/no-floating-point-equality': 'off',
  'sonarjs/code-eval': 'off',
  // a do typescript-eslint abaixo entende o _ de "não uso"
  'sonarjs/no-unused-vars': 'off',
  'sonarjs/unused-import': 'off',
};

export default [
  { ignores: ['node_modules/**', 'dist/**', '.expo/**', 'public/**', 'testes-web/**', 'android/**', 'ios/**', '*.config.*', 'babel.config.js', 'metro.config.js'] },
  {
    files: ['**/*.{ts,tsx}'],
    languageOptions: { parser: tseslint.parser, parserOptions: { projectService: true, tsconfigRootDir: import.meta.dirname } },
    linterOptions: { reportUnusedDisableDirectives: 'off' },
    plugins: { sonarjs, 'react-hooks': reactHooks, '@typescript-eslint': tseslint.plugin },
    rules: {
      ...sonarjs.configs.recommended.rules,
      ...DESLIGADAS,
      'sonarjs/deprecation': 'warn', // o que vai sumir na próxima versão do Expo: aviso, não erro
      '@typescript-eslint/no-unused-vars': ['error', { argsIgnorePattern: '^_', varsIgnorePattern: '^_', destructuredArrayIgnorePattern: '^_', ignoreRestSiblings: true, caughtErrors: 'none' }],
      'react-hooks/rules-of-hooks': 'error',
      'react-hooks/exhaustive-deps': 'warn',
    },
  },
];
