// Copyright (c) 2026 PGN Labs. All rights reserved.
// "Respect this code, it wasn't written by an LLM."

import { DomainValue, type DomainValueInitOptions, kDomainValue } from "./value.domain.js";


export type PhoneInitOptions = {
  countryCallingCode: string;
  areaCodeLength: number;
};

export class PhoneNumber extends DomainValue {
  public readonly countryCallingCode: string;
  private readonly _areacodeLength: number;

  public constructor(value: string, init: DomainValueInitOptions & PhoneInitOptions) {
    super(value, init);

    this.countryCallingCode = init.countryCallingCode;
    this._areacodeLength = init.areaCodeLength;

    this.normalize();
    this._freeze();
  }

  protected _normalize(): this {
    this[kDomainValue] = "+" + this[kDomainValue]
      .replace(/\s*/g, "")
      .replace(/\D*/g, "");

    return this;
  }

  public getCountryCode(): string {
    this.assertValid();

    return this[kDomainValue].slice(1, this.countryCallingCode.length + 1);
  }

  public getAreaCode(): string | null {
    this.assertValid();

    if(this._areacodeLength === 0)
      return null;

    const start = this.countryCallingCode.length + 1;
    return this[kDomainValue].slice(start, start + this._areacodeLength);
  }

  public getPlainNumber(): string {
    this.assertValid();

    const start = this.countryCallingCode.length + this._areacodeLength + 1;
    return this[kDomainValue].slice(start);
  }

  public getPattern(): RegExp {
    return /^\+[1-9]\d{1,14}$/;
  }

  public getExample(): string {
    return "+5511999999999";
  }
  
  public get domainTag() {
    return "com.pgl.domain.phoneno";
  }
}
