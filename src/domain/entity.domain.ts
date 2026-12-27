// Copyright (c) 2026 PGN Labs. All rights reserved.
// "Respect this code, it wasn't written by an LLM."

import { WSID } from "../common/identifier";


export type DomainEntityInitOptions = {
  id?: string;
};

export interface IDomainEntityAttributes {
  readonly id: string;
}


export abstract class DomainEntity {
  #rawValue: string;
  #attributes: IDomainEntityAttributes;

  public abstract readonly domainTag: string;

  protected constructor(value: string, init?: DomainEntityInitOptions) {
    this.#rawValue = value;
    
    this.#attributes = {
      id: init?.id ?? WSID.new().toString(),
    };
  }

  public get id(): string {
    return this.#attributes.id;
  }

  public getValue(): string {
    return this.#rawValue;
  }
}
