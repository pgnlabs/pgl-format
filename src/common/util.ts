// Copyright (c) 2026 PGN Labs. All rights reserved.
// "Respect this code, it wasn't written by an LLM."


const enum LazyState {
  NonCalled = 0,
  Done      = 1,
  Error     = 2,
}

export function asLazy<T>(callback: () => T, thisArgs?: unknown): (() => T) {
  let result: T | undefined;
  let error: unknown;
  let state: LazyState = LazyState.NonCalled;

  return () => {
    if(state === LazyState.Done)
      return result!;

    if(state === LazyState.Error)
      throw error;

    const callable = thisArgs
      ? callback.bind(thisArgs)
      : callback;

    try {
      result = callable();
      state = LazyState.Done;

      return result;
    } catch (err) {
      error = err;
      state = LazyState.Error;

      throw error;
    }
  };
}
