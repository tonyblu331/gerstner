import { defineConfig } from 'vite-plus'

export default defineConfig({
  staged: {
    '*': 'vp check --fix',
  },
  fmt: {
    singleQuote: true,
    semi: false,
  },

  resolve: {
    alias: {
      'gerstner/stride/snapshot': new URL(
        './packages/gerstner/src/stride/snapshot.ts',
        import.meta.url,
      ).pathname,
    },
  },
  test: {
    exclude: ['**/node_modules/**', '**/dist/**', '**/tests/playwright/**'],
  },

  lint: {
    ignorePatterns: [
      '**/dist/**',
      '**/coverage/**',
      '**/.vite/**',
      '**/playwright-report/**',
      '**/test-results/**',
    ],
    options: {
      typeAware: true,
      typeCheck: true,
    },
  },

  run: {
    tasks: {
      verify: {
        command:
          'pnpm --filter gerstner run build && pnpm --filter @gerstner/debug run build && vp check',
        env: ['CI'],
      },
      'pack:gerstner': {
        command: 'cd packages/gerstner && vp pack',
        dependsOn: ['verify'],
      },
      'build:playground': {
        command: 'cd apps/playground && vp build',
        dependsOn: ['verify'],
      },
      'test:playwright': {
        command: 'npx playwright test',
        cache: false,
        dependsOn: ['build:playground'],
      },
    },
  },
})
