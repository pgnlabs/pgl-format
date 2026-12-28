// Copyright (c) 2026 PGN Labs. All rights reserved.
// "Respect this code, it wasn't written by an LLM."

import { DomainValue, type DomainValueInitOptions, kDomainValue } from "./value.domain.js";


export class PublicID extends DomainValue {
  public static mask(input: string): string {
    const parts: string[] = [];
    const value = input.replace(/-/g, "").trim().toUpperCase();

    for(let i = 0; i < value.length; i += 2) {
      parts.push(value.slice(i, i + 2));
    }

    return parts.filter(Boolean).join("-").slice(0, 17);
  }

  public constructor(value: string, init?: DomainValueInitOptions) {
    super(value, init);

    this.normalize();
    this._freeze();
  }

  protected _normalize(): this {
    this[kDomainValue] = this[kDomainValue]
      .trim()
      .toLowerCase()
      .replace(/-/g, "");

    return this;
  }

  public getPattern(): RegExp {
    return /^(?:[a-f0-9]{12}|[a-f0-9]{2}-[a-f0-9]{2}-[a-f0-9]{2}-[a-f0-9]{2}-[a-f0-9]{2}-[a-f0-9]{2})$/i;
  }

  public getExample(): string {
    return "AB-CD-EF-99-88-77";
  }

  public get domainTag() {
    return "com.pgl.domain.publicid";
  }
}
