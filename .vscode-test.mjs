import {defineConfig} from '@vscode/test-cli';

export default defineConfig({
  files: 'out-test/test/e2e/**/*.test.js',
  version: 'stable',
  workspaceFolder: 'test/fixtures/workspace',
  launchArgs: ['--disable-extensions'],
  mocha: {ui: 'bdd', timeout: 30000},
});
