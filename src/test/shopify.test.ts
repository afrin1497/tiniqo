import { afterEach, describe, expect, it, vi } from "vitest";
import {
  mapShopifyProduct,
  formatCheckoutUrl,
  createShopifyCart,
  addLinesToShopifyCart,
  updateShopifyCartLines,
  removeLinesFromShopifyCart,
  type ShopifyProductNode,
} from "@/lib/shopify";
import { resolveCollection } from "@/data/collections";

// Fixtures are confined to tests; the storefront never loads them.
const fixture = (): ShopifyProductNode => ({
  id: "gid://shopify/Product/42",
  title: "Test shirt",
  handle: "test-shirt",
  descriptionHtml: "<p>Original Shopify description.</p>",
  vendor: "Test",
  productType: "Shirt",
  tags: ["boys"],
  createdAt: "2026-12-02",
  publishedAt: null,
  images: {
    edges: [{ node: { url: "https://example.org/photo.jpg", altText: "Merchant alt text" } }],
  },
  options: [
    { name: "Size", values: ["2-3Y", "4-5Y", "6-7Y", "8-9Y"] },
    { name: "Colour", values: ["Cobalt Blue", "Rose"] },
  ],
  variants: {
    edges: ["2-3Y", "4-5Y", "6-7Y", "8-9Y"].flatMap((size, index) =>
      ["Cobalt Blue", "Rose"].map((colour, c) => ({
        node: {
          id: `gid://shopify/ProductVariant/${index * 2 + c}`,
          title: `${size} / ${colour}`,
          sku: String(index),
          availableForSale: index !== 2 && !(index === 1 && c === 1),
          price: { amount: "899.50", currencyCode: "INR" },
          compareAtPrice: { amount: "999", currencyCode: "INR" },
          image: null,
          selectedOptions: [
            { name: "Size", value: size },
            { name: "Colour", value: colour },
          ],
        },
      })),
    ),
  },
});
afterEach(() => vi.unstubAllGlobals());
describe("Shopify-only product mapping", () => {
  it("uses all four actual Size option labels", () => {
    expect(mapShopifyProduct(fixture()).sizes.map((s) => s.label)).toEqual([
      "2-3Y",
      "4-5Y",
      "6-7Y",
      "8-9Y",
    ]);
  });
  it("retains sold-out sizes and their availability", () => {
    expect(mapShopifyProduct(fixture()).sizes.find((s) => s.label === "6-7Y")?.inStock).toBe(false);
  });
  it("keeps distinct colour variants with individual stock", () => {
    const p = mapShopifyProduct(fixture());
    expect(p.variants.find((s) => s.label === "4-5Y" && s.colour === "Rose")?.inStock).toBe(false);
    expect(p.colours).toEqual(["Cobalt Blue", "Rose"]);
  });
  it("preserves INR prices without rounding the stored amount", () => {
    expect(mapShopifyProduct(fixture()).price).toBe(899.5);
  });
  it("preserves merchant description HTML", () => {
    expect(mapShopifyProduct(fixture()).descriptionHtml).toBe(
      "<p>Original Shopify description.</p>",
    );
  });
  it("preserves Shopify image alt text", () => {
    expect(mapShopifyProduct(fixture()).images[0]?.altText).toBe("Merchant alt text");
  });
  it("does not invent a photo when none is present", () => {
    const p = fixture();
    p.images.edges = [];
    expect(mapShopifyProduct(p).images).toEqual([]);
  });
  it.each(["boys", "girls", "new-arrivals", "best-sellers"])(
    "resolves %s to its real Shopify collection",
    (handle) => {
      expect(resolveCollection(handle)?.shopifyHandle).toBe(handle);
    },
  );
});
describe("Shopify hosted cart", () => {
  it("adds the required online_store channel while retaining the returned checkout URL", () => {
    expect(formatCheckoutUrl("https://shop.example/checkouts/abc?key=123")).toBe(
      "https://shop.example/checkouts/abc?key=123&channel=online_store",
    );
  });
  it.each([
    [
      "cartCreate",
      () => createShopifyCart([{ merchandiseId: "gid://shopify/ProductVariant/1", quantity: 1 }]),
    ],
    [
      "cartLinesAdd",
      () =>
        addLinesToShopifyCart("cart-1", [
          { merchandiseId: "gid://shopify/ProductVariant/2", quantity: 1 },
        ]),
    ],
    ["cartLinesUpdate", () => updateShopifyCartLines("cart-1", [{ id: "line-1", quantity: 2 }])],
    ["cartLinesRemove", () => removeLinesFromShopifyCart("cart-1", ["line-1"])],
  ] as const)("uses %s for the corresponding cart operation", async (operation, action) => {
    const request = vi.fn(async (_url: string, options: RequestInit) => {
      const payload = JSON.parse(String(options.body)) as {
        query: string;
        variables: Record<string, unknown>;
      };
      expect(payload.query).toContain(`mutation ${operation}`);
      expect(payload.variables).toEqual(
        operation === "cartCreate"
          ? {
              input: {
                lines: [{ merchandiseId: "gid://shopify/ProductVariant/1", quantity: 1 }],
                buyerIdentity: { countryCode: "IN" },
              },
            }
          : operation === "cartLinesAdd"
            ? {
                cartId: "cart-1",
                lines: [{ merchandiseId: "gid://shopify/ProductVariant/2", quantity: 1 }],
              }
            : operation === "cartLinesUpdate"
              ? { cartId: "cart-1", lines: [{ id: "line-1", quantity: 2 }] }
              : { cartId: "cart-1", lineIds: ["line-1"] },
      );
      return new Response(
        JSON.stringify({
          data: {
            [operation]: {
              cart: {
                id: "cart-1",
                checkoutUrl: "https://shop.example/checkouts/abc",
                totalQuantity: 1,
                lines: {
                  edges: [
                    {
                      node: {
                        id: "line-1",
                        quantity: 1,
                        merchandise: { id: "gid://shopify/ProductVariant/1" },
                      },
                    },
                  ],
                },
              },
              userErrors: [],
            },
          },
        }),
        { status: 200 },
      );
    });
    vi.stubGlobal("fetch", request);
    const result = await action();
    expect(request).toHaveBeenCalledOnce();
    expect("cart" in result && result.cart.lines[0]?.lineId).toBe("line-1");
    expect("cart" in result && new URL(result.cart.checkoutUrl).searchParams.get("channel")).toBe(
      "online_store",
    );
  });
  it("marks expired carts for clearing", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(
        async () =>
          new Response(
            JSON.stringify({
              data: {
                cartLinesRemove: {
                  cart: null,
                  userErrors: [{ field: null, message: "Cart does not exist" }],
                },
              },
            }),
          ),
      ),
    );
    expect(await removeLinesFromShopifyCart("expired", ["line-1"])).toEqual({ cartNotFound: true });
  });
});

it("saves the existing order note through Shopify", async () => {
  const { updateShopifyCartNote } = await import("@/lib/shopify");
  const request = vi.fn(async (_url: string, options: RequestInit) => {
    const body = JSON.parse(String(options.body)) as {
      query: string;
      variables: Record<string, unknown>;
    };
    expect(body.query).toContain("mutation cartNoteUpdate");
    expect(body.variables).toEqual({ cartId: "cart-1", note: "Gift for Maya" });
    return new Response(
      JSON.stringify({
        data: {
          cartNoteUpdate: {
            cart: {
              id: "cart-1",
              checkoutUrl: "https://shop.example/checkouts/abc",
              note: "Gift for Maya",
              lines: { edges: [] },
            },
            userErrors: [],
          },
        },
      }),
    );
  });
  vi.stubGlobal("fetch", request);
  const result = await updateShopifyCartNote("cart-1", "Gift for Maya");
  expect("cart" in result && result.cart.note).toBe("Gift for Maya");
});
