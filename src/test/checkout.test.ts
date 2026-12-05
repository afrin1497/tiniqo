import { afterEach, describe, expect, it, vi } from "vitest";
import { paymentDisplay, siteConfig } from "@/config/site";
import {
  CHECKOUT_LOAD_TIMEOUT_MS,
  CheckoutLaunchError,
  launchHostedCheckout,
  type CheckoutTab,
} from "@/lib/checkout";
import type { CartSnapshot } from "@/lib/shopify";

const cart = (): CartSnapshot => ({
  id: "cart-test",
  note: "",
  checkoutUrl: "https://test.myshopify.com/checkouts/api-returned?key=test",
  subtotal: 899,
  totalQuantity: 1,
  lines: [],
});
const tab = (): CheckoutTab => ({
  closed: false,
  opener: {},
  location: { href: "" },
  close: vi.fn(),
});
afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

describe("Shopify-only hosted checkout", () => {
  it("opens a tab during the click and uses only the URL returned by the cart", async () => {
    const popup = tab();
    const order: string[] = [];
    const current = cart();
    const read = vi.fn(async () => {
      order.push("read-cart");
      return current;
    });
    const opened = vi.fn(() => {
      order.push("open-tab");
      return popup;
    });
    expect(await launchHostedCheckout(read, opened)).toBe(current);
    expect(order).toEqual(["open-tab", "read-cart"]);
    expect(popup.location.href).toBe(
      "https://test.myshopify.com/checkouts/api-returned?key=test&channel=online_store",
    );
    expect(popup.opener).toBe(null);
  });
  it("reports blocked tabs without calling Shopify", async () => {
    const read = vi.fn(async () => cart());
    await expect(launchHostedCheckout(read, () => null)).rejects.toBeInstanceOf(
      CheckoutLaunchError,
    );
    expect(read).not.toHaveBeenCalled();
  });
  it("reports Shopify connection failures and closes the waiting tab", async () => {
    const popup = tab();
    await expect(
      launchHostedCheckout(
        async () => {
          throw new Error("offline");
        },
        () => popup,
      ),
    ).rejects.toBeInstanceOf(CheckoutLaunchError);
    expect(popup.close).toHaveBeenCalledOnce();
    expect(popup.location.href).toBe("");
  });
  it("reports expired carts rather than manufacturing a checkout", async () => {
    const popup = tab();
    await expect(
      launchHostedCheckout(
        async () => null,
        () => popup,
      ),
    ).rejects.toBeInstanceOf(CheckoutLaunchError);
    expect(popup.location.href).toBe("");
  });
  it("does not checkout an empty cart", async () => {
    await expect(
      launchHostedCheckout(
        async () => ({ ...cart(), totalQuantity: 0 }),
        () => tab(),
      ),
    ).rejects.toBeInstanceOf(CheckoutLaunchError);
  });
  it.each(["", "not-a-url", "http://test.myshopify.com/checkouts/test", "javascript:alert(1)"])(
    "rejects invalid or insecure returned URLs: %s",
    async (checkoutUrl) => {
      const popup = tab();
      await expect(
        launchHostedCheckout(
          async () => ({ ...cart(), checkoutUrl }),
          () => popup,
        ),
      ).rejects.toBeInstanceOf(CheckoutLaunchError);
      expect(popup.location.href).toBe("");
    },
  );
  it("reports a tab closed before checkout can load", async () => {
    await expect(
      launchHostedCheckout(
        async () => cart(),
        () => ({ ...tab(), closed: true }),
      ),
    ).rejects.toBeInstanceOf(CheckoutLaunchError);
  });
  it("times out an unavailable checkout and allows another attempt", async () => {
    vi.useFakeTimers();
    const popup = tab();
    const pending = launchHostedCheckout(
      () => new Promise(() => {}),
      () => popup,
    );
    const assertion = expect(pending).rejects.toBeInstanceOf(CheckoutLaunchError);
    await vi.advanceTimersByTimeAsync(CHECKOUT_LOAD_TIMEOUT_MS);
    await assertion;
    expect(popup.close).toHaveBeenCalledOnce();
    const retry = tab();
    await launchHostedCheckout(
      async () => cart(),
      () => retry,
    );
    expect(new URL(retry.location.href).searchParams.get("channel")).toBe("online_store");
  });
});

describe("shared editable payment configuration", () => {
  it("starts with exactly the five methods requested", () => {
    expect(siteConfig.paymentMethods).toEqual([
      "Debit/Credit Card",
      "UPI",
      "Google Pay",
      "Paytm",
      "Cash on Delivery",
    ]);
  });
  it("uses the configuration array without a separately hardcoded display list", () => {
    expect(paymentDisplay().methods).toBe(siteConfig.paymentMethods);
  });
  it("allows Paytm and Cash on Delivery to be removed in one place", () => {
    const enabled = siteConfig.paymentMethods.filter(
      (method) => method !== "Paytm" && method !== "Cash on Delivery",
    );
    expect(paymentDisplay(enabled).methods).toEqual(["Debit/Credit Card", "UPI", "Google Pay"]);
  });
});
