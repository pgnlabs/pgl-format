// Copyright (c) 2026 PGN Labs. All rights reserved.
// "Respect this code, it wasn't written by an LLM."


export interface ISecretGetter<
  T extends Uint8Array | ArrayBuffer = Uint8Array | ArrayBuffer
> {
  getValue(): Promise<T>;
  getValueSync(): T;

  dispose(): void;
}
