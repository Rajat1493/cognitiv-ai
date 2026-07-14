import { configs, plugins } from 'eslint-config-airbnb-extended';
import prettierConfig from 'eslint-config-prettier';

export default [
  plugins.importX,
  plugins.stylistic,
  plugins.react,
  plugins.reactA11y,
  plugins.reactHooks,
  plugins.next,
  plugins.typescriptEslint,
  ...configs.next.recommended,
  ...configs.next.typescript,
  prettierConfig,
  {
    rules: {
      'import-x/no-default-export': 'off',
      'react/react-in-jsx-scope': 'off',
      'react/require-default-props': 'off',
      'react/jsx-props-no-spreading': 'off',
      'import-x/prefer-default-export': 'off',
      'no-param-reassign': [
        'error',
        {
          props: true,
          ignorePropertyModificationsFor: ['state'],
        },
      ],
    },
  },
  {
    ignores: [
      '.next/',
      'node_modules/',
      'coverage/',
      'test-results/',
      'playwright-report/',
      // Imported Material Master UI from standalone repo — lint separately when upstream is aligned.
      'src/components/material-master/**',
      'src/app/**/material-master/**',
    ],
  },
];
