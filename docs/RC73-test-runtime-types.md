# RC73 — Test-only Node built-in typing

RC72 completed all 1,851 Vitest tests (64 files) and all 78 Node native tests. TypeScript then failed only because `src/features/rc32/native-home.test.ts` imports the Node 22 built-in `node:stream` without the repository depending on `@types/node`. The test runtime provides the module. RC73 adds a narrowly scoped `@ts-expect-error` documenting this test-only runtime import. This does not affect production code or add a runtime dependency. Verify the complete build again.
