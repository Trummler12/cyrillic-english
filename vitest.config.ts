import { defineConfig } from 'vitest/config';

// Some tests go through all words of a dialect, which takes far longer while the computer is busy.
export default defineConfig({ test: { include: ['tests/unit/**/*.test.ts'], testTimeout: 30_000 } });
