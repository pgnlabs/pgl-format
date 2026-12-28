// Copyright (c) 2026 OpenAI. Original "Sortable ID" was
// written by the LLM "ChatGPT".

// Copyright (c) 2026 PGN Labs. All rights reserved. Final
// and reviewed version you're seeing bellow.

import { memref, zeroBuffer } from "./crypto.js";
import { asLazy } from "./util.js";


type V = Uint8Array | ArrayBuffer | string;

const VERSION = 1 as const;
const ENCODER = asLazy(() => new TextEncoder());
const B64URL = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_";

const enum Algorithm {
  HKDFSHA256_A256GCM_HMACSHA256 = 1 << 0,
}

interface EnvelopeV1 {
  v: 1;
  alg: number;
  d: string;
  s: string;
  iv: string;
  ct: string;
  mac: string;
}

function wco(o?: Crypto): Crypto {
  const val = o ?? globalThis.crypto;

  if(!val?.subtle || typeof val.getRandomValues !== "function") {
    throw new Error("Web Crypto is unavailable. Supply a compatible Crypto implementation.");
  }

  return val;
}

function tobytes(val: V): Uint8Array {
  if(val instanceof Uint8Array)
    return val;

  if(val instanceof ArrayBuffer)
    return new Uint8Array(val);

  if(typeof val === "string")
    return ENCODER().encode(val);

  throw new Error("Invalid secret material.");
}

function concatbytes(...parts: readonly Uint8Array[]): Uint8Array {
  const size = parts.reduce((t, p) => t + p.byteLength, 0);
  const res = new Uint8Array(size);
  let offset: number = 0;

  for(const part of parts) {
    res.set(part, offset);
    offset += part.byteLength;
  }

  return res;
}

function b64e(bytes: Uint8Array): string {
  let out: string = "";

  for(let i = 0; i < bytes.length; i += 3) {
    const a = bytes[i];
    const hasB = i + 1 < bytes.length;
    const hasC = i + 2 < bytes.length;

    const b = hasB ? bytes[i + 1] : 0;
    const c = hasC ? bytes[i + 2] : 0;

    out += B64URL[a >> 2];
    out += B64URL[((a & 3) << 4) | (b >> 4)];

    if(hasB) {
      out += B64URL[((b & 15) << 2) | (c >> 6)];
    }

    if(hasC) {
      out += B64URL[c & 63];
    }
  }
  
  return out;
}

function b64d(value: string): Uint8Array {
  if(
    !/^[A-Za-z0-9_-]*$/.test(value) ||
    value.length % 4 === 1
  ) {
    throw new Error("Invalid Base64URL.");
  }

  const out = new Uint8Array( Math.floor((value.length * 6) / 8) );

  let acc: number = 0;
  let bits: number = 0;
  let offset: number = 0;

  for(let i = 0; i < value.length; ++i) {
    const digit = B64URL.indexOf(value[i]);

    if(digit < 0) {
      throw new Error("Invalid Base64URL.");
    }

    acc = (acc << 6) | digit;
    bits += 6;

    if(bits >= 8) {
      bits -=8;
      out[offset++] = (acc >> bits) & 0xFF;
    }
  }

  if(
    bits > 0 &&
    (acc & ((1 << bits) - 1)) !== 0
  ) {
    throw new Error("Invalid Base64URL.");
  }

  if(b64e(out) !== value) {
    throw new Error("Invalid Base64URL.");
  }

  return out;
}

function assertScope(scope: string): void {
  if(
    typeof scope !== "string" ||
    scope.length === 0 ||
    scope.length > 256
  ) {
    throw new Error("Invalid scope.");
  }
}

function aad(scope: string, context?: string): ArrayBuffer {
  return memref(
    ENCODER()
      .encode(JSON.stringify([
        "com.pgl.format.seal",
        VERSION,
        Algorithm.HKDFSHA256_A256GCM_HMACSHA256,
        scope,
        context ?? "",
      ])) // eslint-disable-line comma-dangle
  );
}

function mac(
  envelope: Pick<
    EnvelopeV1,
    "v" | "alg" | "d" | "s" | "iv" | "ct"
  >,
  context?: string // eslint-disable-line comma-dangle
): ArrayBuffer {
  return memref(
    ENCODER()
      .encode(JSON.stringify([
        "com.pgl.format.seal",
        envelope.v,
        envelope.alg,
        envelope.d,
        context ?? "",
        envelope.s,
        envelope.iv,
        envelope.ct,
      ])) // eslint-disable-line comma-dangle
  );
}

async function derivePSK(
  subtle: SubtleCrypto,
  options: ISealOptions,
  salt: Uint8Array,
  mode: "seal" | "open" // eslint-disable-line comma-dangle
): Promise<readonly [enc: CryptoKey, mac: CryptoKey]> {
  const ikm = tobytes(options.secret);
  const adSalt = options.salt ? tobytes(options.salt) : new Uint8Array(0);
  const hkdfSalt = concatbytes(salt, adSalt);

  const cInfo = [
    "com.pgl.format.seal",
    VERSION,
    Algorithm.HKDFSHA256_A256GCM_HMACSHA256,
    options.scope,
    options.context ?? "",
  ];

  try {
    if(ikm.byteLength < 32) {
      throw new Error("Secret must contain at least 32 bytes of high-entropy key material.");
    }

    const basekey = await subtle.importKey(
      "raw",
      memref(ikm),
      "HKDF",
      false,
      ["deriveKey"],
    );

    return await Promise.all([
      subtle.deriveKey(
        {
          name: "HKDF",
          hash: "SHA-256",
          salt: memref(hkdfSalt),
          info: memref(
            ENCODER()
              .encode(JSON.stringify([
                ...cInfo,
                "encryption",
              ])) // eslint-disable-line comma-dangle
          ),
        },
        basekey,
        {
          name: "AES-GCM",
          length: 256,
        },
        false,
        [mode === "seal" ? "encrypt" : "decrypt"] // eslint-disable-line comma-dangle
      ),

      subtle.deriveKey(
        {
          name: "HKDF",
          hash: "SHA-256",
          salt: memref(hkdfSalt),
          info: memref(
            ENCODER()
              .encode(JSON.stringify([
                ...cInfo,
                "authentication",
              ])) // eslint-disable-line comma-dangle
          ),
        },
        basekey,
        {
          name: "HMAC",
          hash: "SHA-256",
          length: 256,
        },
        false,
        [mode === "seal" ? "sign" : "verify"] // eslint-disable-line comma-dangle
      ),
    ]);
  } finally {
    zeroBuffer(ikm);
    zeroBuffer(adSalt);
    zeroBuffer(hkdfSalt);
  }
}

function parseEnvelope(token: string): EnvelopeV1 {
  const parsed: unknown = JSON.parse(token);

  if(typeof parsed !== "object" || !parsed) {
    throw new Error("Invalid envelope.");
  }

  const value = parsed as Record<string, unknown>;

  if(
    value.v !== VERSION ||
    value.alg !== Algorithm.HKDFSHA256_A256GCM_HMACSHA256 ||
    typeof value.d !== "string" ||
    typeof value.s !== "string" ||
    typeof value.iv !== "string" ||
    typeof value.ct !== "string" ||
    typeof value.mac !== "string"
  ) {
    throw new Error("Unsupported or malformed envelope.");
  }

  return value as unknown as EnvelopeV1;
}

export interface ISealOptions {
  readonly scope: string;
  readonly secret: V;
  readonly salt?: V;
  readonly context?: string;
  readonly crypto?: Crypto;
}

export function envelopeToArrayBuffer(token: string): ArrayBuffer {
  return memref(ENCODER().encode(token));
}

export async function seal(plaintext: V, options: ISealOptions): Promise<string> {
  assertScope(options.scope);
  const crypto = wco(options.crypto);

  const salt = crypto.getRandomValues(new Uint8Array(32));
  const iv = crypto.getRandomValues(new Uint8Array(12));

  const keys = await derivePSK(
    crypto.subtle,
    options,
    salt,
    "seal" // eslint-disable-line comma-dangle
  );

  const ct = await crypto.subtle.encrypt(
    {
      name: "AES-GCM",
      iv,
      additionalData: aad(options.scope, options.context),
      tagLength: 128,
    },
    keys[0],
    memref(tobytes(plaintext)) // eslint-disable-line comma-dangle
  );

  const env1: Omit<EnvelopeV1, "mac"> = {
    v: VERSION,
    alg: Algorithm.HKDFSHA256_A256GCM_HMACSHA256,
    d: options.scope,
    s: b64e(salt),
    iv: b64e(iv),
    ct: b64e(new Uint8Array(ct)),
  };

  const sign = await crypto.subtle.sign(
    "HMAC",
    keys[1],
    mac(env1, options.context) // eslint-disable-line comma-dangle
  );

  return JSON.stringify({
    ...env1,
    mac: b64e(new Uint8Array(sign)),
  });
}

export async function open(token: string, options: ISealOptions): Promise<string> {
  assertScope(options.scope);
  const crypto = wco(options.crypto);
  
  try {
    const env = parseEnvelope(token);

    if(env.d !== options.scope) {
      throw new Error("Scope mismatch.");
    }

    const salt = b64d(env.s);
    const iv = b64d(env.iv);
    const ct = b64d(env.ct);
    const sign = b64d(env.mac);

    if(
      salt.byteLength !== 32 ||
      iv.byteLength !== 12 ||
      sign.byteLength !== 32 ||
      ct.byteLength < 16
    ) {
      throw new Error("Invalid envelope lengths.");
    }

    const keys = await derivePSK(
      crypto.subtle,
      options,
      salt,
      "open" // eslint-disable-line comma-dangle
    );

    const verified = await crypto.subtle.verify(
      "HMAC",
      keys[1],
      memref(sign),
      mac(env, options.context) // eslint-disable-line comma-dangle
    );

    if(!verified) {
      throw new Error("HMAC verification failed.");
    }

    const plain = await crypto.subtle.decrypt(
      {
        name: "AES-GCM",
        iv: memref(iv),
        additionalData: aad(options.scope, options.context),
        tagLength: 128,
      },
      keys[0],
      memref(ct) // eslint-disable-line comma-dangle
    );

    try {
      return new TextDecoder("utf-8", { fatal: true }).decode(plain);
    } finally {
      zeroBuffer(plain);
    }
  } catch {
    throw new Error("Invalid or unauthenticated sealed payload.");
  }
}
