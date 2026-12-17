/**
 * ESLint configuration.
 *
 * Besides the React Native defaults, these rules enforce the project conventions
 * described in docs/CONVENTIONS.md:
 *  - project code is imported through the "@/" alias only
 *  - imports follow one direction: app -> features -> native -> shared
 *  - a feature is used by others only through its index.ts
 *  - size limits for files and functions
 *  - strict TypeScript usage
 */
const fs = require('fs');
const path = require('path');

const FEATURES_DIR = path.join(__dirname, 'src', 'features');

/** Feature folders are read from disk, so a new feature needs no change here. */
const featureNames = fs.existsSync(FEATURES_DIR)
  ? fs
      .readdirSync(FEATURES_DIR, { withFileTypes: true })
      .filter(entry => entry.isDirectory())
      .map(entry => entry.name)
  : [];

const RELATIVE_IMPORTS = {
  group: ['.*'],
  message: 'Use the "@/" alias. Relative imports are not allowed.',
};

const FEATURE_INTERNALS = {
  group: ['@/features/*/*'],
  message: "Import a feature through its index.ts, for example '@/features/call'.",
};

const forbid = (layers, reason) => ({
  group: layers.flatMap(layer => [`@/${layer}`, `@/${layer}/**`]),
  message: reason,
});

const restrictImports = (...patterns) => ['error', { patterns: [RELATIVE_IMPORTS, ...patterns] }];

/** A feature may reach into its own folders, but not into another feature's. */
const featureOverrides = featureNames.map(name => ({
  files: [`src/features/${name}/**/*.{ts,tsx}`],
  rules: {
    'no-restricted-imports': restrictImports(
      forbid(['app'], 'A feature must not import from the app layer.'),
      {
        group: featureNames.filter(other => other !== name).map(other => `@/features/${other}/*`),
        message: "Import another feature through its index.ts, for example '@/features/call'.",
      },
    ),
  },
}));

module.exports = {
  root: true,
  extends: '@react-native',
  rules: {
    // Imports
    'no-restricted-imports': restrictImports(FEATURE_INTERNALS),
    'no-restricted-exports': ['error', { restrictDefaultExports: { direct: true } }],

    // Size limits. Crossing one means the unit has more than one job.
    'max-lines': ['error', { max: 200, skipBlankLines: true, skipComments: true }],
    'max-lines-per-function': ['error', { max: 60, skipBlankLines: true, skipComments: true }],
    'max-params': ['error', 3],
    'max-depth': ['error', 3],
    complexity: ['error', 10],

    // General
    'no-console': 'error',
    'no-nested-ternary': 'error',
    'no-empty': 'error',
    eqeqeq: ['error', 'always'],
    curly: ['error', 'all'],
    'no-restricted-syntax': [
      'error',
      {
        selector: 'TSEnumDeclaration',
        message: 'Use an "as const" object and derive the type from it.',
      },
    ],

    // React and React Native
    'react-hooks/rules-of-hooks': 'error',
    'react-hooks/exhaustive-deps': 'error',
    'react-native/no-inline-styles': 'error',
    'react-native/no-color-literals': 'error',
    'react-native/no-unused-styles': 'error',
    'react/jsx-no-literals': ['error', { noStrings: true, ignoreProps: true }],
  },
  overrides: [
    {
      files: ['*.ts', '*.tsx'],
      parserOptions: { projectService: true, tsconfigRootDir: __dirname },
      rules: {
        '@typescript-eslint/no-explicit-any': 'error',
        '@typescript-eslint/no-non-null-assertion': 'error',
        '@typescript-eslint/consistent-type-imports': ['error', { prefer: 'type-imports' }],
        '@typescript-eslint/consistent-type-definitions': ['error', 'interface'],
        '@typescript-eslint/consistent-type-assertions': ['error', { assertionStyle: 'never' }],
        '@typescript-eslint/explicit-module-boundary-types': 'error',
        '@typescript-eslint/switch-exhaustiveness-check': 'error',
        '@typescript-eslint/no-floating-promises': 'error',
        '@typescript-eslint/no-misused-promises': [
          'error',
          { checksVoidReturn: { attributes: false } },
        ],
      },
    },
    {
      // Type casts are allowed only where a runtime check stands beside them.
      files: ['*.mapper.ts', '*.parser.ts'],
      rules: { '@typescript-eslint/consistent-type-assertions': 'off' },
    },
    {
      files: ['src/shared/**/*.{ts,tsx}'],
      rules: {
        'no-restricted-imports': restrictImports(
          forbid(['features', 'native', 'app'], 'shared/ must not import from other layers.'),
        ),
      },
    },
    {
      files: ['src/native/**/*.{ts,tsx}'],
      rules: {
        'no-restricted-imports': restrictImports(
          forbid(['features', 'app'], 'native/ may import from shared/ only.'),
        ),
      },
    },
    ...featureOverrides,
    {
      // Codegen dictates the shape of spec files: a default export, and for a
      // component the cast `codegenNativeComponent(...) as HostComponent<Props>`.
      files: ['src/native/specs/**/*.ts'],
      rules: {
        'no-restricted-exports': 'off',
        '@typescript-eslint/consistent-type-assertions': 'off',
      },
    },
    {
      // The entry file sits outside src/ and reads app.json beside it.
      files: ['index.js'],
      rules: { 'no-restricted-imports': 'off' },
    },
  ],
};
