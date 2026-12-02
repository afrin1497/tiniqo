import { siteConfig } from "@/config/site";

export function formatPrice(amount: number): string {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 2,
  }).format(amount);
}

/** Whole-number "Save %" for a discounted product, or 0 when not discounted. */
export function discountPercent(price: number, compareAtPrice: number | null): number {
  if (!compareAtPrice || compareAtPrice <= price) return 0;
  return Math.round(((compareAtPrice - price) / compareAtPrice) * 100);
}

export interface PricedLine {
  price: number;
  qty: number;
}

export function subtotalOf(lines: PricedLine[]): number {
  return lines.reduce((sum, l) => sum + l.price * l.qty, 0);
}

/** Amount still needed to unlock free shipping (0 once unlocked). */
export function freeShippingRemaining(
  subtotal: number,
  threshold: number = siteConfig.freeShippingThreshold,
): number {
  return Math.max(0, threshold - subtotal);
}

export type DeliveryMethod = "standard" | "express";

export function shippingFee(
  subtotalAfterDiscount: number,
  method: DeliveryMethod = "standard",
  cfg: {
    freeShippingThreshold: number;
    flatShippingFee: number;
    expressShippingFee: number;
  } = siteConfig,
): number {
  if (subtotalAfterDiscount <= 0) return 0;
  if (method === "express") return cfg.expressShippingFee;
  return subtotalAfterDiscount >= cfg.freeShippingThreshold ? 0 : cfg.flatShippingFee;
}
