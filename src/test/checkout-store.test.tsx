import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, cleanup, renderHook, waitFor } from "@testing-library/react";
import type { ReactNode } from "react";
import * as shopify from "@/lib/shopify";
import { StoreProvider, useStore } from "@/lib/store";
import type { Product } from "@/data/types";

const variant = {
  label: "2-3Y",
  inStock: true,
  variantId: "gid://shopify/ProductVariant/101",
  price: 899,
  compareAtPrice: null,
  colour: "Sage",
  sku: "test",
};
const product: Product = {
  id: "101",
  gid: "gid://shopify/Product/101",
  slug: "test-shirt",
  title: "Test shirt",
  descriptionHtml: "",
  shortDescription: "",
  category: "Shirt",
  gender: "boys",
  colour: "Sage",
  colours: ["Sage"],
  sizes: [variant],
  variants: [variant],
  price: 899,
  compareAtPrice: null,
  images: [],
  tags: [],
  productType: "Shirt",
  vendor: "Test",
  badges: [],
  availableForSale: true,
  createdAt: "2026-12-05",
};
const cart: shopify.CartSnapshot = {
  id: "cart-test",
  note: "",
  checkoutUrl: "https://test.myshopify.com/checkouts/from-api",
  totalQuantity: 1,
  subtotal: 899,
  lines: [
    {
      lineId: "line-test",
      variantId: variant.variantId,
      title: product.title,
      handle: product.slug,
      size: variant.label,
      colour: variant.colour,
      quantity: 1,
      amount: 899,
      image: null,
      imageAlt: null,
    },
  ],
};
function wrapper({ children }: { children: ReactNode }) {
  return <StoreProvider>{children}</StoreProvider>;
}
function popup() {
  return { closed: false, opener: null, location: { href: "" }, close: vi.fn() };
}
beforeEach(() => {
  localStorage.clear();
  vi.spyOn(shopify, "fetchShopifyCart").mockResolvedValue(cart);
});
afterEach(() => {
  cleanup();
  localStorage.clear();
  vi.restoreAllMocks();
});

describe("connected cart checkout actions", () => {
  it("refreshes the connected Shopify cart before Checkout", async () => {
    localStorage.setItem(
      "tiniqo.cart",
      JSON.stringify({ ...cart, checkoutUrl: "https://test.myshopify.com/checkouts/old" }),
    );
    const tab = popup();
    const open = vi.spyOn(window, "open").mockReturnValue(tab as unknown as Window);
    const { result } = renderHook(() => useStore(), { wrapper });
    await waitFor(() => expect(result.current.hydrated).toBe(true));
    await act(async () => {
      expect(await result.current.beginCheckout()).toBe(true);
    });
    expect(shopify.fetchShopifyCart).toHaveBeenCalledWith("cart-test");
    expect(open).toHaveBeenCalledWith("", "_blank");
    expect(tab.location.href).toBe(
      "https://test.myshopify.com/checkouts/from-api?channel=online_store",
    );
    expect(result.current.checkoutError).toBe(null);
  });
  it("Buy now creates a Shopify cart with the selected variant and goes directly to hosted checkout", async () => {
    const create = vi.spyOn(shopify, "createShopifyCart").mockResolvedValue({ cart });
    const tab = popup();
    vi.spyOn(window, "open").mockReturnValue(tab as unknown as Window);
    const { result } = renderHook(() => useStore(), { wrapper });
    await waitFor(() => expect(result.current.hydrated).toBe(true));
    await act(async () => {
      expect(await result.current.beginCheckout(product, "2-3Y")).toBe(true);
    });
    expect(create).toHaveBeenCalledExactlyOnceWith([
      { merchandiseId: "gid://shopify/ProductVariant/101", quantity: 1 },
    ]);
    expect(tab.location.href).toBe(
      "https://test.myshopify.com/checkouts/from-api?channel=online_store",
    );
    expect(result.current.cartCount).toBe(1);
  });
  it("Buy now uses cartLinesAdd when a Shopify cart already exists", async () => {
    localStorage.setItem("tiniqo.cart", JSON.stringify(cart));
    const add = vi.spyOn(shopify, "addLinesToShopifyCart").mockResolvedValue({ cart });
    const tab = popup();
    vi.spyOn(window, "open").mockReturnValue(tab as unknown as Window);
    const { result } = renderHook(() => useStore(), { wrapper });
    await waitFor(() => expect(result.current.hydrated).toBe(true));
    await act(async () => {
      expect(await result.current.beginCheckout(product, "2-3Y")).toBe(true);
    });
    expect(add).toHaveBeenCalledExactlyOnceWith("cart-test", [
      { merchandiseId: "gid://shopify/ProductVariant/101", quantity: 1 },
    ]);
  });
  it("retry succeeds after a blocked checkout tab", async () => {
    localStorage.setItem("tiniqo.cart", JSON.stringify(cart));
    const tab = popup();
    const open = vi
      .spyOn(window, "open")
      .mockReturnValueOnce(null)
      .mockReturnValue(tab as unknown as Window);
    const { result } = renderHook(() => useStore(), { wrapper });
    await waitFor(() => expect(result.current.hydrated).toBe(true));
    await act(async () => {
      expect(await result.current.beginCheckout()).toBe(false);
    });
    expect(result.current.checkoutError).not.toBe(null);
    await act(async () => {
      expect(await result.current.retryCheckout()).toBe(true);
    });
    expect(open).toHaveBeenCalledTimes(2);
    expect(result.current.checkoutError).toBe(null);
    expect(tab.location.href).toContain("channel=online_store");
  });
  it("a retry after cart creation does not add the Buy now item twice", async () => {
    const create = vi
      .spyOn(shopify, "createShopifyCart")
      .mockResolvedValue({ cart: { ...cart, checkoutUrl: "invalid" } });
    const add = vi.spyOn(shopify, "addLinesToShopifyCart").mockResolvedValue({ cart });
    vi.spyOn(window, "open").mockImplementation(() => popup() as unknown as Window);
    const { result } = renderHook(() => useStore(), { wrapper });
    await waitFor(() => expect(result.current.hydrated).toBe(true));
    await act(async () => {
      expect(await result.current.beginCheckout(product, "2-3Y")).toBe(false);
    });
    await act(async () => {
      expect(await result.current.retryCheckout()).toBe(true);
    });
    expect(create).toHaveBeenCalledOnce();
    expect(add).not.toHaveBeenCalled();
  });
});

it("retries Buy now with a new Shopify cart after the saved cart expires", async () => {
  localStorage.setItem("tiniqo.cart", JSON.stringify(cart));
  const add = vi.spyOn(shopify, "addLinesToShopifyCart").mockResolvedValue({ cartNotFound: true });
  const create = vi.spyOn(shopify, "createShopifyCart").mockResolvedValue({ cart });
  vi.spyOn(window, "open").mockImplementation(() => popup() as unknown as Window);
  const { result } = renderHook(() => useStore(), { wrapper });
  await waitFor(() => expect(result.current.hydrated).toBe(true));
  await act(async () => {
    expect(await result.current.beginCheckout(product, "2-3Y")).toBe(false);
  });
  await act(async () => {
    expect(await result.current.retryCheckout()).toBe(true);
  });
  expect(add).toHaveBeenCalledOnce();
  expect(create).toHaveBeenCalledExactlyOnceWith([
    { merchandiseId: "gid://shopify/ProductVariant/101", quantity: 1 },
  ]);
});
