declare namespace Bun {
  function serve(options: {
    port: number;
    fetch: (request: Request) => Promise<Response> | Response;
  }): {
    port: number;
    stop: () => void;
  };
}

declare module 'bun:test' {
  export function describe(name: string, fn: () => void | Promise<void>): void;
  export function it(name: string, fn: () => void | Promise<void>): void;
  export function test(name: string, fn: () => void | Promise<void>): void;
  interface Matchers {
    toBe(expected: unknown): void;
    toEqual(expected: unknown): void;
    toBeDefined(): void;
    toBeNull(): void;
    toBeFalsy(): void;
    toBeTruthy(): void;
    toBeUndefined(): void;
    toHaveLength(expected: number): void;
    toThrow(expected?: unknown): void;
    rejects: {
      toThrow(expected?: unknown): Promise<void>;
    };
    toMatch(expected: RegExp | string): void;
    toContain(expected: unknown): void;
    toBeGreaterThanOrEqual(expected: number): void;
    not: Matchers;
  }

  export function expect(actual: unknown): Matchers;
  export function beforeEach(fn: () => void | Promise<void>): void;
  export function afterEach(fn: () => void | Promise<void>): void;
  export function beforeAll(fn: () => void | Promise<void>): void;
  export function afterAll(fn: () => void | Promise<void>): void;
}
