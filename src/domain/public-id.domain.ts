// Copyright (c) 2026 PGN Labs. All rights reserved.
// "Respect this code, it wasn't written by an LLM."

import { DomainEntity } from "./entity.domain.js";


export class PublicID extends DomainEntity {
  public static mask(input: string): string {
    const parts: string[] = [];
    const value = input.replace(/-/g, "").trim().toUpperCase();

    for(let i = 0; i < value.length; i += 2) {
      parts.push(value.slice(i, i + 2));
    }

    return parts.filter(Boolean).join("-").slice(0, 16);
  }

  public get domainTag() {
    return "com.pgl.domain.publicid";
  }
}
