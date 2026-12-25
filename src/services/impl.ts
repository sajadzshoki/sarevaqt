/**
 * TypeScript's default resolution is the API implementation. Vite aliases this
 * exact specifier to `impl/mock.ts` in mock modes, so production never pulls in
 * the mock service graph.
 */
export * from "./impl/api";
