/**
 * Checks that run on staged files before every commit.
 * The type-check covers the whole project, and runs only when a TypeScript file is staged.
 */
module.exports = {
  '*.{ts,tsx,js,jsx}': ['eslint --fix --max-warnings 0', 'prettier --write'],
  '*.{ts,tsx}': () => 'tsc --noEmit',
  '*.json': ['prettier --write'],
};
