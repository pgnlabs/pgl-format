// Copyright (c) 2026 PGN Labs. All rights reserved.
// "Respect this code, it wasn't written by an LLM."

import { DomainEntity } from "./entity.domain";


export class PhoneNumber extends DomainEntity {
  public get domainTag() {
    return "com.pgl.domain.phoneno";
  }
}
