// Copyright (c) 2026 OpenAI. Original "Sortable ID" was
// written by the LLM "ChatGPT".

// Copyright (c) 2026 PGN Labs. All rights reserved. Final
// and reviewed version you're seeing bellow.

import { asLazy } from "./util";


const alphabet = "0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ-abcdefghijklmnopqrstuvwxyz_";

const idlen = 23;
const timelen = 8;
const randlen = 15;

const timeBytes = 6;
const randomBytes = 12;
const maxTime = 0xFFFFFFFFFFFF;

const decode = asLazy(() => {
  const darr = new Int8Array(128);
  darr.fill(-1);

  for(let i = 0; i < alphabet.length; ++i) {
    darr[alphabet.charCodeAt(i)] = i;
  }

  return darr;
});

let lastTime: number = -1;


export class WSID {
  public static new(): WSID {
    const timestamp = WSID.#nextTime();
    const timeArray = new Uint8Array(timeBytes);

    let time = timestamp;

    for(let i = timeBytes - 1; i >= 0; --i) {
      timeArray[i] = time % 256;
      time = Math.floor(time / 256);
    }

    const randomArray = _secRandomFill(new Uint8Array(randomBytes));
    lastTime = timestamp;

    return new WSID([
      WSID.#encode(timeArray),
      WSID.#encode(randomArray).slice(0, randlen),
    ]);
  }

  public static isValid(value: unknown): value is string {
    if(typeof value !== "string" || value.length !== idlen)
      return false;

    const decodeTable = decode();

    for(let i = 0; i < value.length; ++i) {
      const code = value.charCodeAt(i);
      
      if(code >= decodeTable.length || decodeTable[code] < 0)
        return false;
    }

    return true;
  }

  static #nextTime(): number {
    const now = Date.now();

    if(now > maxTime) {
      throw new Error("[Weak Sortable ID]: System time is outside the 48-bit timestamp range.");
    }

    return now > lastTime ? now : lastTime;
  }

  static #encode(bytes: Uint8Array): string {
    let result: string = "";
    let buffer: number = 0;
    let bitCount: number = 0;

    for(let i = 0; i < bytes.length; ++i) {
      buffer = (buffer << 8) | bytes[i];
      bitCount += 8;

      while(bitCount >= 6) {
        bitCount -= 6;
        result += alphabet[(buffer >>> bitCount) & 0x3F];
      }

      // Keep only the consumed bits. At most five remain.
      buffer &= (1 << bitCount) - 1;
    }

    if(bitCount > 0) {
      result += alphabet[(buffer << (6 - bitCount)) & 0x3F];
    }

    return result;
  }

  static #extractTimestamp(id: string): number {
    let timestamp: number = 0;
    const decodeTable = decode();

    for(let i = 0; i < timelen; ++i) {
      timestamp = timestamp * 64 + decodeTable[id.charCodeAt(i)];
    }

    return timestamp;
  }

  #timestamp: number | null;
  readonly #raw: readonly [timestamp: string, random: string];

  private constructor(id: string | readonly [timestamp: string, random: string]) {
    if(Array.isArray(id)) {
      this.#raw = id as [string, string];
    } else if(typeof id === "string") {
      if(!WSID.isValid(id)) {
        throw new Error(`[Weak Sortable ID]: Invalid encoded ID "${id}".`);
      }

      this.#raw = [
        id.slice(0, timelen),
        id.slice(timelen),
      ];
    } else {
      throw new TypeError(`[Weak Sortable ID]: Invalid input 'typeof ${typeof id}'.`);
    }
  }

  public getTimestamp(): number {
    if(this.#timestamp != null)
      return this.#timestamp;

    return (this.#timestamp = WSID.#extractTimestamp(this.#raw[0]));
  }

  public toString(): string {
    return this.#raw[0] + this.#raw[1];
  }
}


function _secRandomFill<T extends Exclude<BufferSource, ArrayBuffer>>(
  buffer: T // eslint-disable-line comma-dangle
): T {
  const runtime = globalThis as unknown as {
    crypto?: { getRandomValues<T extends ArrayBufferView>(arr: T): T };
    process?: {
      getBuiltinModule?: (name: string) => {
        randomFillSync?: (buffer: T) => T;
      };
    };
  };

  const webcrypto = runtime.crypto;

  if(webcrypto && typeof webcrypto.getRandomValues === "function") {
    webcrypto.getRandomValues(buffer);
    return buffer;
  }

  const nodecrypto = runtime.process?.getBuiltinModule?.("node:crypto");

  if(nodecrypto && typeof nodecrypto.randomFillSync === "function") {
    nodecrypto.randomFillSync(buffer);
    return buffer;
  }

  throw new Error("[Weak Sortable ID]: A cryptographically secure random source is unavailable.");
}
