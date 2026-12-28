// Copyright (c) 2026 PGN Labs. All rights reserved.
// "Respect this code, it wasn't written by an LLM."

import { DomainValue, type DomainValueInitOptions, kDomainValue } from "./value.domain.js";


export type EmailInitOptions = {

  /** @default "rfc-5322" */
  compilance?: "basic" | "rfc-5322";
};

export class EmailAddress extends DomainValue {
  public readonly compilance: NonNullable<EmailInitOptions["compilance"]>;

  public constructor(value: string, init?: DomainValueInitOptions & EmailInitOptions) {
    super(value, init);

    this.compilance = init?.compilance ?? "rfc-5322";

    this.normalize();
    this._freeze();
  }

  public getPattern(): RegExp {
    this.assertNotDisposed();
    
    /* eslint-disable no-useless-escape */

    const expr = this.compilance === "rfc-5322"
      ? /^(([^<>()\[\]\\.,;:\s@"]+(\.[^<>()\[\]\\.,;:\s@"]+)*)|(".+"))@((\[[0-9]{1,3}\.[0-9]{1,3}\.[0-9]{1,3}\.[0-9]{1,3}])|(([a-zA-Z\-0-9]+\.)+[a-zA-Z]{2,}))$/
      : /^(?:[A-Za-z0-9_'+\-]+\.)*[A-Za-z0-9_'+\-]*[A-Za-z0-9_+-]@(?:[A-Za-z0-9][A-Za-z0-9\-]*\.)+[A-Za-z]{2,}$/;  

    /* eslint-enable no-useless-escape */

    return expr;
  }

  public getExample(): string {
    return "mail@example.com";
  }

  public get domainTag() {
    return "com.pgl.domain.emailaddr";
  }

  protected _normalize(): this {
    this[kDomainValue] = this[kDomainValue].trim().toLowerCase();
    return this;
  }
}
