/**
 * Shopify Storefront API layer — the single source of product, collection,
 * price, image and stock data for this storefront.
 *
 * Everything here talks to the live store. Nothing is mocked.
 */
import { toast } from "sonner";

import type { Badge, Gender, Product, ProductImage, ProductSize } from "@/data/types";

export const SHOPIFY_API_VERSION = "2026-10";
export const SHOPIFY_STORE_PERMANENT_DOMAIN = "0r0unu-x3.myshopify.com";
export const SHOPIFY_STOREFRONT_URL = `https://${SHOPIFY_STORE_PERMANENT_DOMAIN}/api/${SHOPIFY_API_VERSION}/graphql.json`;
/** Public Storefront API token — safe in the browser bundle. */
export const SHOPIFY_STOREFRONT_TOKEN = "eefaedb6e4dbe762eb96d218b74cc30b";

export interface Money {
  amount: string;
  currencyCode: string;
}

export interface ShopifyVariant {
  id: string;
  title: string;
  sku: string;
  availableForSale: boolean;
  price: Money;
  compareAtPrice: Money | null;
  selectedOptions: { name: string; value: string }[];
  image: { url: string; altText: string | null } | null;
}

export interface ShopifyProductNode {
  id: string;
  title: string;
  handle: string;
  descriptionHtml: string;
  vendor: string;
  productType: string;
  tags: string[];
  createdAt: string;
  publishedAt: string | null;
  images: { edges: { node: { url: string; altText: string | null } }[] };
  options: { name: string; values: string[] }[];
  variants: { edges: { node: ShopifyVariant }[] };
}

export interface ShopifyCollectionNode {
  id: string;
  title: string;
  handle: string;
  description: string;
  image: { url: string; altText: string | null } | null;
}

async function storefrontApiRequest<T = unknown>(
  query: string,
  variables: Record<string, unknown> = {},
): Promise<T | null> {
  const response = await fetch(SHOPIFY_STOREFRONT_URL, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "X-Shopify-Storefront-Access-Token": SHOPIFY_STOREFRONT_TOKEN,
    },
    body: JSON.stringify({ query, variables }),
  });

  if (response.status === 402) {
    toast.error("Shopify: Payment required", {
      description:
        "Your Shopify store needs an active plan before the storefront can load products. Visit https://admin.shopify.com to upgrade.",
      position: "top-center",
    });
    throw new Error("Shopify billing access is unavailable.");
  }

  if (!response.ok) throw new Error(`Shopify request failed (${response.status})`);

  const data = (await response.json()) as { data?: T; errors?: { message: string }[] };
  if (data.errors?.length)
    throw new Error(`Error calling Shopify: ${data.errors.map((e) => e.message).join(", ")}`);
  return data.data ?? null;
}

/* ------------------------------------------------------------------ *
 * Product shape mapping
 * ------------------------------------------------------------------ */

const SIZE_OPTION = "size";
const COLOUR_OPTION = "colour";

const optionValue = (options: { name: string; value: string }[], wanted: string) =>
  options.find((o) => o.name.trim().toLowerCase() === wanted)?.value ?? "";

const money = (m: Money | null | undefined): number | null => {
  if (!m) return null;
  const n = Number.parseFloat(m.amount);
  return Number.isFinite(n) ? n : null;
};

/** First plain-text paragraph of the Shopify description, used as the short blurb. */
function plainTeaser(html: string, max = 180): string {
  const text = html
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&#39;/g, "'")
    .replace(/&quot;/g, '"')
    .replace(/\s+/g, " ")
    .trim();
  if (text.length <= max) return text;
  const cut = text.slice(0, max);
  const stop = Math.max(cut.lastIndexOf("."), cut.lastIndexOf(" "));
  return `${cut.slice(0, stop > 40 ? stop : max).trim()}…`;
}

const GENDERS: Gender[] = ["girls", "boys", "baby"];

function genderOf(tags: string[], productType: string): Gender | null {
  const hay = `${tags.join(" ")} ${productType}`.toLowerCase();
  for (const g of GENDERS) if (hay.includes(g)) return g;
  return null;
}

function badgesOf(tags: string[]): Badge[] {
  const out: Badge[] = [];
  const t = tags.map((x) => x.toLowerCase());
  if (t.some((x) => x === "new-arrival" || x === "new-arrivals" || x === "new")) out.push("new");
  if (
    t.some(
      (x) =>
        x === "best-seller" || x === "best-sellers" || x === "bestseller" || x === "bestselling",
    )
  )
    out.push("bestseller");
  return out;
}

/**
 * Shopify gives one variant per Size × Colour combination. The storefront shows
 * Size as buttons and the Colour as a name, so variants are grouped by size:
 * a size is in stock when at least one of its variants is, and the variant used
 * for price/stock is the first available one.
 */
export function mapShopifyProduct(node: ShopifyProductNode): Product {
  const variants = node.variants.edges.map((e) => e.node);

  const bySize = new Map<string, ShopifyVariant[]>();
  for (const v of variants) {
    const size = optionValue(v.selectedOptions, SIZE_OPTION) || v.title;
    const bucket = bySize.get(size);
    if (bucket) bucket.push(v);
    else bySize.set(size, [v]);
  }

  const sizes: ProductSize[] = [...bySize.entries()].flatMap(([label, group]) => {
    const chosen = group.find((v) => v.availableForSale) ?? group[0];
    if (!chosen) return [];
    return [
      {
        label,
        inStock: group.some((v) => v.availableForSale),
        variantId: chosen.id,
        price: money(chosen.price) ?? 0,
        compareAtPrice: money(chosen.compareAtPrice),
        colour: optionValue(chosen.selectedOptions, COLOUR_OPTION),
        sku: chosen.sku,
      },
    ];
  });

  const prices = sizes.map((s) => s.price).filter((p) => p > 0);
  const price = prices.length ? Math.min(...prices) : 0;
  const compareCandidates = sizes
    .map((s) => s.compareAtPrice)
    .filter((c): c is number => c !== null && c > price);
  const compareAtPrice = compareCandidates.length ? Math.max(...compareCandidates) : null;

  const images: ProductImage[] = node.images.edges.map((e) => ({
    url: e.node.url,
    altText: e.node.altText,
  }));
  const allVariants: ProductSize[] = variants.map((v) => ({
    label: optionValue(v.selectedOptions, SIZE_OPTION) || v.title,
    colour: optionValue(v.selectedOptions, COLOUR_OPTION),
    variantId: v.id,
    inStock: v.availableForSale,
    price: money(v.price) ?? 0,
    compareAtPrice: money(v.compareAtPrice),
    sku: v.sku,
  }));
  const colours = [...new Set(allVariants.map((s) => s.colour).filter(Boolean))];

  return {
    id: node.id.split("/").pop() ?? node.id,
    gid: node.id,
    slug: node.handle,
    title: node.title,
    descriptionHtml: node.descriptionHtml ?? "",
    shortDescription: plainTeaser(node.descriptionHtml ?? ""),
    category: node.productType || "Clothing",
    gender: genderOf(node.tags, node.productType),
    colour: colours[0] ?? "",
    colours,
    sizes,
    variants: allVariants,
    price,
    compareAtPrice,
    images,
    tags: node.tags,
    productType: node.productType,
    vendor: node.vendor,
    badges: badgesOf(node.tags),
    availableForSale: sizes.some((s) => s.inStock),
    createdAt: node.publishedAt ?? node.createdAt,
  };
}

/* ------------------------------------------------------------------ *
 * Reads
 * ------------------------------------------------------------------ */

const PRODUCT_FIELDS = /* GraphQL */ `
  fragment ProductFields on Product {
    id
    title
    handle
    descriptionHtml
    vendor
    productType
    tags
    createdAt
    publishedAt
    images(first: 8) {
      edges {
        node {
          url
          altText
        }
      }
    }
    options {
      name
      values
    }
    variants(first: 100) {
      edges {
        node {
          id
          title
          sku
          availableForSale
          price {
            amount
            currencyCode
          }
          compareAtPrice {
            amount
            currencyCode
          }
          selectedOptions {
            name
            value
          }
          image {
            url
            altText
          }
        }
      }
    }
  }
`;

const ALL_PRODUCTS_QUERY = /* GraphQL */ `
  ${PRODUCT_FIELDS}
  query GetProducts($first: Int!, $query: String) @inContext(country: IN) {
    products(first: $first, query: $query) {
      edges {
        node {
          ...ProductFields
        }
      }
    }
  }
`;

const PRODUCT_BY_HANDLE_QUERY = /* GraphQL */ `
  ${PRODUCT_FIELDS}
  query GetProductByHandle($handle: String!) @inContext(country: IN) {
    product(handle: $handle) {
      ...ProductFields
    }
  }
`;

const COLLECTION_QUERY = /* GraphQL */ `
  ${PRODUCT_FIELDS}
  query GetCollection($handle: String!, $first: Int!) @inContext(country: IN) {
    collection(handle: $handle) {
      id
      title
      handle
      description
      image {
        url
        altText
      }
      products(first: $first) {
        edges {
          node {
            ...ProductFields
          }
        }
      }
    }
  }
`;

const COLLECTIONS_QUERY = /* GraphQL */ `
  query GetCollections($first: Int!) {
    collections(first: $first) {
      edges {
        node {
          id
          title
          handle
          description
          image {
            url
            altText
          }
        }
      }
    }
  }
`;

export interface CollectionWithProducts {
  collection: ShopifyCollectionNode;
  products: Product[];
}

export async function fetchProducts(first = 250, query?: string): Promise<Product[]> {
  const data = await storefrontApiRequest<{
    products: { edges: { node: ShopifyProductNode }[] };
  }>(ALL_PRODUCTS_QUERY, { first, ...(query ? { query } : {}) });
  return (data?.products?.edges ?? []).map((e) => mapShopifyProduct(e.node));
}

export async function fetchProductByHandle(handle: string): Promise<Product | null> {
  const data = await storefrontApiRequest<{ product: ShopifyProductNode | null }>(
    PRODUCT_BY_HANDLE_QUERY,
    { handle },
  );
  return data?.product ? mapShopifyProduct(data.product) : null;
}

export async function fetchCollection(
  handle: string,
  first = 250,
): Promise<CollectionWithProducts | null> {
  const data = await storefrontApiRequest<{
    collection:
      (ShopifyCollectionNode & { products: { edges: { node: ShopifyProductNode }[] } }) | null;
  }>(COLLECTION_QUERY, { handle, first });
  if (!data?.collection) return null;
  const { products: raw, ...collection } = data.collection;
  return { collection, products: (raw?.edges ?? []).map((e) => mapShopifyProduct(e.node)) };
}

export async function fetchCollections(first = 50): Promise<ShopifyCollectionNode[]> {
  const data = await storefrontApiRequest<{
    collections: { edges: { node: ShopifyCollectionNode }[] };
  }>(COLLECTIONS_QUERY, { first });
  return (data?.collections?.edges ?? []).map((e) => e.node);
}

/* ------------------------------------------------------------------ *
 * Cart — Shopify owns the cart, the storefront only mirrors it
 * ------------------------------------------------------------------ */

export interface CartLineSnapshot {
  lineId: string;
  variantId: string;
  title: string;
  handle: string;
  size: string;
  colour: string;
  quantity: number;
  amount: number;
  image: string | null;
  imageAlt: string | null;
}

export interface CartSnapshot {
  note: string;
  id: string;
  checkoutUrl: string;
  totalQuantity: number;
  subtotal: number;
  lines: CartLineSnapshot[];
}

const CART_FIELDS = /* GraphQL */ `
  fragment CartFields on Cart {
    note
    id
    checkoutUrl
    totalQuantity
    cost {
      subtotalAmount {
        amount
        currencyCode
      }
    }
    lines(first: 100) {
      edges {
        node {
          id
          quantity
          cost {
            totalAmount {
              amount
              currencyCode
            }
          }
          merchandise {
            ... on ProductVariant {
              id
              title
              sku
              image {
                url
                altText
              }
              product {
                title
                handle
              }
              selectedOptions {
                name
                value
              }
            }
          }
        }
      }
    }
  }
`;

const CART_CREATE_MUTATION = /* GraphQL */ `
  ${CART_FIELDS}
  mutation cartCreate($input: CartInput!) {
    cartCreate(input: $input) {
      cart {
        ...CartFields
      }
      userErrors {
        field
        message
      }
    }
  }
`;

const CART_LINES_ADD_MUTATION = /* GraphQL */ `
  ${CART_FIELDS}
  mutation cartLinesAdd($cartId: ID!, $lines: [CartLineInput!]!) {
    cartLinesAdd(cartId: $cartId, lines: $lines) {
      cart {
        ...CartFields
      }
      userErrors {
        field
        message
      }
    }
  }
`;

const CART_LINES_UPDATE_MUTATION = /* GraphQL */ `
  ${CART_FIELDS}
  mutation cartLinesUpdate($cartId: ID!, $lines: [CartLineUpdateInput!]!) {
    cartLinesUpdate(cartId: $cartId, lines: $lines) {
      cart {
        ...CartFields
      }
      userErrors {
        field
        message
      }
    }
  }
`;

const CART_LINES_REMOVE_MUTATION = /* GraphQL */ `
  ${CART_FIELDS}
  mutation cartLinesRemove($cartId: ID!, $lineIds: [ID!]!) {
    cartLinesRemove(cartId: $cartId, lineIds: $lineIds) {
      cart {
        ...CartFields
      }
      userErrors {
        field
        message
      }
    }
  }
`;

const CART_QUERY = /* GraphQL */ `
  ${CART_FIELDS}
  query GetCart($id: ID!) {
    cart(id: $id) {
      ...CartFields
    }
  }
`;

/** Keeps the hosted checkout working without a storefront password. */
export function formatCheckoutUrl(checkoutUrl: string): string {
  try {
    const url = new URL(checkoutUrl);
    url.searchParams.set("channel", "online_store");
    return url.toString();
  } catch {
    return checkoutUrl;
  }
}

function isCartNotFoundError(userErrors: { field: string[] | null; message: string }[]): boolean {
  return userErrors.some((e) => /cart not found|does not exist/i.test(e.message));
}

function readCart(cart: unknown): CartSnapshot | null {
  const c = cart as {
    id?: string;
    note?: string;
    checkoutUrl?: string;
    totalQuantity?: number;
    cost?: { subtotalAmount?: Money };
    lines?: { edges: { node: unknown }[] };
  } | null;
  if (!c?.id || !c.checkoutUrl) return null;

  const lines: CartLineSnapshot[] = (c.lines?.edges ?? []).map((edge) => {
    const n = edge.node as {
      id: string;
      quantity: number;
      cost?: { totalAmount?: Money };
      merchandise?: {
        id?: string;
        title?: string;
        image?: { url: string; altText: string | null } | null;
        product?: { title?: string; handle?: string };
        selectedOptions?: { name: string; value: string }[];
      };
    };
    const m = n.merchandise ?? {};
    return {
      lineId: n.id,
      variantId: m.id ?? "",
      title: m.product?.title ?? m.title ?? "Item",
      handle: m.product?.handle ?? "",
      size: optionValue(m.selectedOptions ?? [], SIZE_OPTION),
      colour: optionValue(m.selectedOptions ?? [], COLOUR_OPTION),
      quantity: n.quantity,
      amount: money(n.cost?.totalAmount) ?? 0,
      image: m.image?.url ?? null,
      imageAlt: m.image?.altText ?? null,
    };
  });

  return {
    id: c.id,
    note: c.note ?? "",
    checkoutUrl: formatCheckoutUrl(c.checkoutUrl),
    totalQuantity: c.totalQuantity ?? lines.reduce((n, l) => n + l.quantity, 0),
    subtotal: money(c.cost?.subtotalAmount) ?? lines.reduce((n, l) => n + l.amount, 0),
    lines,
  };
}

export type CartResult = { cart: CartSnapshot } | { cartNotFound: true } | { error: string };

const CART_NOT_FOUND: CartResult = { cartNotFound: true };

async function runCartMutation(
  query: string,
  variables: Record<string, unknown>,
  key: string,
): Promise<CartResult> {
  const data = await storefrontApiRequest<
    Record<string, { cart?: unknown; userErrors?: { field: string[] | null; message: string }[] }>
  >(query, variables);
  const payload = data?.[key];
  const userErrors = payload?.userErrors ?? [];
  if (isCartNotFoundError(userErrors)) return CART_NOT_FOUND;
  if (userErrors.length) return { error: userErrors.map((e) => e.message).join(", ") };

  const cart = readCart(payload?.cart);
  if (!cart) return { error: "Shopify did not return a cart." };
  return { cart };
}

export function createShopifyCart(
  lines: { merchandiseId: string; quantity: number }[],
): Promise<CartResult> {
  return runCartMutation(
    CART_CREATE_MUTATION,
    { input: { lines, buyerIdentity: { countryCode: "IN" } } },
    "cartCreate",
  );
}

export function addLinesToShopifyCart(
  cartId: string,
  lines: { merchandiseId: string; quantity: number }[],
): Promise<CartResult> {
  return runCartMutation(CART_LINES_ADD_MUTATION, { cartId, lines }, "cartLinesAdd");
}

export function updateShopifyCartLines(
  cartId: string,
  lines: { id: string; quantity: number }[],
): Promise<CartResult> {
  return runCartMutation(CART_LINES_UPDATE_MUTATION, { cartId, lines }, "cartLinesUpdate");
}

export function removeLinesFromShopifyCart(cartId: string, lineIds: string[]): Promise<CartResult> {
  return runCartMutation(CART_LINES_REMOVE_MUTATION, { cartId, lineIds }, "cartLinesRemove");
}

/** Reads the live cart. Returns null when Shopify reports no cart (order completed). */
export async function fetchShopifyCart(cartId: string): Promise<CartSnapshot | null> {
  const data = await storefrontApiRequest<{ cart: unknown }>(CART_QUERY, { id: cartId });
  return readCart(data?.cart);
}

export function updateShopifyCartNote(cartId: string, note: string): Promise<CartResult> {
  return runCartMutation(
    `${CART_FIELDS} mutation cartNoteUpdate($cartId: ID!, $note: String!) { cartNoteUpdate(cartId: $cartId, note: $note) { cart { ...CartFields } userErrors { field message } } }`,
    { cartId, note },
    "cartNoteUpdate",
  );
}
