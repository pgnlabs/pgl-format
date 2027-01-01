// Copyright (c) 2026 PGN Labs. All rights reserved.
// "Respect this code, it wasn't written by an LLM."

import { type ISecretGetter } from "../common/getter.js";
import { WSID } from "../common/identifier.js";
import { seal } from "../common/seal.js";


export const kDomainValue = Symbol("$$kDomainValue$$");

export type DomainValueInitOptions = {
  id?: string;
  salt?: ISecretGetter;
  secretKey?: ISecretGetter;
};


export abstract class DomainValue {
  #init: DomainValueInitOptions;
  #disposed: boolean;
  #normalized: boolean;
  readonly #hasExternalId: boolean;

  public abstract readonly domainTag: string;
  protected [kDomainValue]: string;

  protected constructor(value: string, init?: DomainValueInitOptions) {
    this[kDomainValue] = value;
    this.#disposed = false;
    
    this.#hasExternalId = !!init?.id;
    this.#init = { ...init, id: init?.id ?? WSID.new().toString() };
  }

  public get id(): string {
    return this.#init.id!;
  }

  public normalize(): this {
    this.assertNotDisposed();

    if(!this.#normalized) {
      this.#normalized = true;
      this._normalize();
    }

    return this;
  }

  protected abstract _normalize(): void;

  protected _freeze(): void {
    Object.freeze(this);
  }

  public abstract getPattern(): RegExp;
  public abstract getExample(): string;

  public getValue(): string {
    this.normalize();
    return this[kDomainValue];
  }

  public toString(): string {
    if(this.#disposed)
      return `DISPOSED (${this.constructor.name ?? "DomainValue"})`;

    return this.getValue();
  }

  public toJSON(): object {
    if(this.#disposed) return {
      kind: "DomainValue",
      ctr: this.constructor.name,
      tag: this.domainTag,
      id: this.id,
      disposed: true,
    };

    return {
      kind: "DomainValue",
      ctr: this.constructor.name,
      tag: this.domainTag,
      id: this.id,
      value: this.getValue(),
      disposed: false,
    };
  }

  public equals(other: unknown, strictCompareValue?: boolean): other is this {
    if(!(other instanceof DomainValue))
      return false;

    if(other === this)
      return true;

    if(strictCompareValue)
      return (other.id === this.id) || (other.getValue() === this.getValue());

    return other.id === this.id;
  }

  public async getRedactedValue(): Promise<string> {
    this.assertNotDisposed();

    const key = this.#init.secretKey;

    if(!key) {
      throw new Error("Redaction operation requires a secret key to be provided.");
    }

    return await seal(this[kDomainValue], {
      scope: this.domainTag,
      context: this.#hasExternalId ? this.#init.id! : void 0,
      secret: await key.getValue(),
      salt: await this.#init.salt?.getValue(),
    });
  }

  public isValid(o?: { skipNormalization?: boolean }): boolean {
    this.assertNotDisposed();

    if(o?.skipNormalization !== true) {
      this.normalize();
    }

    return this.getPattern().test(this[kDomainValue]);
  }

  public assertValid(): void {
    if(!this.isValid({ skipNormalization: false })) {
      throw new Error(`[${this.constructor.name ?? "DomainValue"}]: The given value is not valid (tag=${this.domainTag} id=${this.id})`);
    }
  }

  public assertNotDisposed(): void {
    if( this.#disposed ) {
      throw new Error(`[${this.constructor.name ?? "DomainValue"}]: Instance has already been disposed (tag=${this.domainTag} id=${this.#init.id})`);
    }
  }

  public dispose(): void {
    if( ! this.#disposed ) {
      this.#disposed = true;
      this.#init.salt?.dispose();
      this.#init.secretKey?.dispose();
    }
  }
}
