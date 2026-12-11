const { defineConfig, globalIgnores } = require('eslint/config');
const expoConfig = require('eslint-config-expo/flat');

// Golden rule 12 / REQ-UX-01: styles come from tokens. No literal colors, sizes or fonts in UI code.
const SIZE_KEYS =
  '^(fontSize|lineHeight|letterSpacing|padding.*|margin.*|gap|rowGap|columnGap|borderRadius|borderWidth|width|height|minWidth|minHeight|maxWidth|maxHeight|top|bottom|start|end|left|right)$';
const tokenRules = {
  'no-restricted-syntax': [
    'error',
    { selector: 'Literal[value=/^#[0-9a-fA-F]{3,8}$/]', message: 'Use a color token from @sedum/shared/theme.' },
    { selector: 'Literal[value=/^(rgb|rgba|hsl|hsla)[(]/]', message: 'Use a color token from @sedum/shared/theme.' },
    { selector: `Property[key.name=/${SIZE_KEYS}/] > Literal[value>0]`, message: 'Use space/radius/typeScale/layout tokens.' },
    { selector: 'Property[key.name="fontFamily"] > Literal', message: 'Use fontFamily/typeScale tokens.' },
    // Golden rule 5: no visible strings in components.
    { selector: 'JSXText[value=/[A-Za-zÁÉÍÓÚáéíóúñÑãõç]/]', message: 'Visible text must come from i18n (t()).' },
  ],
  'no-console': 'error',
  'no-restricted-imports': ['error', { patterns: ['react-native-purchases'] }],
};

module.exports = defineConfig([
  globalIgnores(['dist/*', '.expo/*', 'src/db/migrations/*', 'coverage/*']),
  expoConfig,
  { files: ['app/**/*.{ts,tsx}', 'src/**/*.{ts,tsx}'], ignores: ['src/theme/**', '**/*.test.{ts,tsx}'], rules: tokenRules },
]);
