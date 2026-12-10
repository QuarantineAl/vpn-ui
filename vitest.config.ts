import { defineConfig } from 'vitest/config';

// Component tests (.tsx) run in jsdom; they say so with a
// `// @vitest-environment jsdom` line at the top. The toolkit is built for
// React Native, so we point `react-native` at react-native-web like Next does.
export default defineConfig({
  test: {
    environment: 'node',
    include: ['tests/**/*.test.{ts,tsx}'],
    server: { deps: { inline: [/@quarantineal\//, /@tamagui\//, /react-native-web/] } },
  },
  resolve: {
    alias: {
      'react-native': 'react-native-web',
      'react-native-svg': new URL('./tests/helpers/react-native-svg-stub.ts', import.meta.url).pathname,
    },
    extensions: ['.web.tsx', '.web.ts', '.web.jsx', '.web.js', '.tsx', '.ts', '.jsx', '.js', '.mjs', '.json'],
  },
});
