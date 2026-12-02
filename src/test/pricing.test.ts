import { describe, expect, it } from "vitest";

import { discountPercent, freeShippingRemaining, shippingFee } from "@/lib/pricing";

describe("pricing rules", () => {
  it("gives free standard shipping at ₹999 and above", () => {
    expect(shippingFee(999)).toBe(0);
  });
  it("charges the flat ₹79 fee below ₹999", () => {
    expect(shippingFee(998)).toBe(79);
  });
  it("always charges ₹149 for express", () => {
    expect(shippingFee(2500, "express")).toBe(149);
  });
  it("shows how much more is needed for free shipping", () => {
    expect(freeShippingRemaining(799)).toBe(200);
  });
});
