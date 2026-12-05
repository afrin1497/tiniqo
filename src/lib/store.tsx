import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { toast } from "sonner";

import type { Product } from "@/data/types";
import { CheckoutLaunchError, launchHostedCheckout } from "@/lib/checkout";
import {
  addLinesToShopifyCart,
  createShopifyCart,
  fetchShopifyCart,
  removeLinesFromShopifyCart,
  updateShopifyCartLines,
  updateShopifyCartNote,
  type CartResult,
  type CartSnapshot,
} from "@/lib/shopify";

export interface Address {
  id: string;
  name: string;
  phone: string;
  line1: string;
  line2: string;
  city: string;
  state: string;
  pincode: string;
}

export interface MockUser {
  name: string;
  email: string;
  phone: string;
}

/** A cart line, exactly as Shopify reports it. */
export interface CartLine {
  lineId: string;
  variantId: string;
  title: string;
  handle: string;
  size: string;
  colour: string;
  qty: number;
  lineTotal: number;
  image: string | null;
  imageAlt: string | null;
}

interface StoreState {
  hydrated: boolean;

  /** Live Shopify cart, mirrored locally so the UI renders instantly. */
  cartLines: CartLine[];
  cartCount: number;
  cartSubtotal: number;
  checkoutUrl: string | null;
  cartBusy: boolean;
  checkoutBusy: boolean;
  checkoutError: string | null;
  checkoutAttempted: boolean;
  beginCheckout: (product?: Product, size?: string) => Promise<boolean>;
  retryCheckout: () => Promise<boolean>;
  reportCheckoutFailure: () => void;
  cartNote: string;
  saveCartNote: (note: string) => Promise<void>;
  addToCart: (
    product: Product,
    size: string,
    qty?: number,
    opts?: { openDrawer?: boolean; silent?: boolean },
  ) => Promise<boolean>;
  updateQty: (lineId: string, qty: number) => void;
  removeFromCart: (lineId: string) => void;
  clearCart: () => void;
  cartOpen: boolean;
  setCartOpen: (open: boolean) => void;

  wishlist: string[];
  isWishlisted: (productId: string) => boolean;
  toggleWishlist: (product: Product) => void;

  recentlyViewed: string[];
  trackViewed: (productId: string) => void;

  user: MockUser | null;
  signIn: (user: MockUser) => void;
  signOut: () => void;
  addresses: Address[];
  saveAddress: (a: Address) => void;
  removeAddress: (id: string) => void;
}

const StoreContext = createContext<StoreState | null>(null);

const KEYS = {
  cart: "tiniqo.cart",
  wishlist: "tiniqo.wishlist",
  recent: "tiniqo.recent",
  user: "tiniqo.user",
  addresses: "tiniqo.addresses",
} as const;

function read<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

function toLines(cart: CartSnapshot | null): CartLine[] {
  if (!cart) return [];
  return cart.lines.map((l) => ({
    lineId: l.lineId,
    variantId: l.variantId,
    title: l.title,
    handle: l.handle,
    size: l.size,
    colour: l.colour,
    qty: l.quantity,
    lineTotal: l.amount,
    image: l.image,
    imageAlt: l.imageAlt,
  }));
}

export function StoreProvider({ children }: { children: ReactNode }) {
  const [hydrated, setHydrated] = useState(false);
  const [cart, setCart] = useState<CartSnapshot | null>(null);
  const [wishlist, setWishlist] = useState<string[]>([]);
  const [recentlyViewed, setRecent] = useState<string[]>([]);
  const [user, setUser] = useState<MockUser | null>(null);
  const [addresses, setAddresses] = useState<Address[]>([]);
  const [cartOpen, setCartOpen] = useState(false);
  const [cartBusy, setCartBusy] = useState(false);
  const [checkoutBusy, setCheckoutBusy] = useState(false);
  const [checkoutError, setCheckoutError] = useState<string | null>(null);
  const [checkoutAttempted, setCheckoutAttempted] = useState(false);
  const checkoutAttempt = useRef<{ product?: Product; size?: string }>({});
  const mutationBusy = useRef(false);

  // Load persisted state after hydration so server and client render the same markup.
  useEffect(() => {
    const saved = read<CartSnapshot | null>(KEYS.cart, null);
    setCart(saved?.id && Array.isArray(saved.lines) && saved.checkoutUrl ? saved : null);
    try {
      window.localStorage.removeItem("tiniqo.orders");
    } catch {
      /* storage unavailable */
    }
    setWishlist(read(KEYS.wishlist, []));
    setRecent(read(KEYS.recent, []));
    setUser(read(KEYS.user, null));
    setAddresses(read(KEYS.addresses, []));
    setHydrated(true);
  }, []);

  const persist = useRef(<T,>(key: string, value: T) => {
    try {
      window.localStorage.setItem(key, JSON.stringify(value));
    } catch {
      /* storage full or unavailable */
    }
  }).current;

  useEffect(() => {
    if (hydrated) persist(KEYS.cart, cart);
  }, [cart, hydrated, persist]);
  useEffect(() => {
    if (hydrated) persist(KEYS.wishlist, wishlist);
  }, [wishlist, hydrated, persist]);
  useEffect(() => {
    if (hydrated) persist(KEYS.recent, recentlyViewed);
  }, [recentlyViewed, hydrated, persist]);
  useEffect(() => {
    if (hydrated) persist(KEYS.user, user);
  }, [user, hydrated, persist]);
  useEffect(() => {
    if (hydrated) persist(KEYS.addresses, addresses);
  }, [addresses, hydrated, persist]);

  const applyResult = useCallback((result: CartResult): boolean => {
    if ("cart" in result) {
      setCart(result.cart);
      return true;
    }
    if ("cartNotFound" in result) {
      setCart(null);
      toast.error("Your cart expired", {
        description: "Start a new cart — your items are still saved.",
        position: "top-center",
      });
      return false;
    }
    toast.error("Could not update your cart", {
      description: result.error,
      position: "top-center",
    });
    return false;
  }, []);

  /** Re-reads the live cart so a completed checkout empties the local mirror. */
  const syncCart = useCallback(async () => {
    const id = cart?.id;
    if (!id || mutationBusy.current) return;
    try {
      const fresh = await fetchShopifyCart(id);
      if (!fresh || fresh.totalQuantity === 0) setCart(null);
      else setCart(fresh);
    } catch {
      /* keep the local mirror when Shopify is unreachable */
    }
  }, [cart?.id]);

  // Load the saved cart on mount, then re-sync whenever the tab becomes visible
  // (that is how a finished Shopify checkout clears the cart).
  useEffect(() => {
    if (!hydrated) return;
    void syncCart();
    const onVisible = () => {
      if (document.visibilityState === "visible") void syncCart();
    };
    document.addEventListener("visibilitychange", onVisible);
    return () => document.removeEventListener("visibilitychange", onVisible);
  }, [hydrated, syncCart]);

  useEffect(() => {
    if (hydrated && cartOpen) void syncCart();
  }, [cartOpen, hydrated, syncCart]);

  const addToCart = useCallback<StoreState["addToCart"]>(
    async (product, size, qty = 1, opts = {}) => {
      if (!hydrated || mutationBusy.current) return false;
      const chosen = product.sizes.find((s) => s.label === size);
      if (!chosen || !chosen.inStock) {
        toast.error("That size is sold out", {
          description: product.title,
          position: "top-center",
        });
        return false;
      }

      mutationBusy.current = true;
      setCartBusy(true);
      try {
        const lines = [{ merchandiseId: chosen.variantId, quantity: qty }];
        const result = cart
          ? await addLinesToShopifyCart(cart.id, lines)
          : await createShopifyCart(lines);
        const ok = applyResult(result);
        if (ok) {
          if (!opts.silent)
            toast.success("Added to cart", {
              description: `${product.title} · Size ${size}`,
              position: "top-center",
            });
          if (opts.openDrawer ?? true) setCartOpen(true);
        }
        return ok;
      } catch {
        toast.error("Could not add to cart", {
          description: "Please try again.",
          position: "top-center",
        });
        return false;
      } finally {
        mutationBusy.current = false;
        setCartBusy(false);
      }
    },
    [cart, applyResult, hydrated],
  );

  const updateQty = useCallback<StoreState["updateQty"]>(
    async (lineId, qty) => {
      if (!cart || mutationBusy.current) return;
      mutationBusy.current = true;
      setCartBusy(true);
      try {
        const result =
          qty <= 0
            ? await removeLinesFromShopifyCart(cart.id, [lineId])
            : await updateShopifyCartLines(cart.id, [{ id: lineId, quantity: qty }]);
        applyResult(result);
      } catch {
        toast.error("Could not update your cart", {
          description: "Please try again.",
          position: "top-center",
        });
      } finally {
        mutationBusy.current = false;
        setCartBusy(false);
      }
    },
    [cart, applyResult],
  );

  const removeFromCart = useCallback<StoreState["removeFromCart"]>(
    async (lineId) => {
      if (!cart || mutationBusy.current) return;
      mutationBusy.current = true;
      setCartBusy(true);
      try {
        const result = await removeLinesFromShopifyCart(cart.id, [lineId]);
        applyResult(result);
      } catch {
        toast.error("Could not remove that item", {
          description: "Please try again.",
          position: "top-center",
        });
      } finally {
        mutationBusy.current = false;
        setCartBusy(false);
      }
    },
    [cart, applyResult],
  );

  const saveCartNote = useCallback(
    async (note: string) => {
      if (!cart || mutationBusy.current || note === cart.note) return;
      mutationBusy.current = true;
      setCartBusy(true);
      try {
        applyResult(await updateShopifyCartNote(cart.id, note));
      } catch {
        toast.error("Could not save your order note", { position: "top-center" });
      } finally {
        mutationBusy.current = false;
        setCartBusy(false);
      }
    },
    [cart, applyResult],
  );

  const beginCheckout = useCallback(
    async (product?: Product, size?: string) => {
      if (mutationBusy.current) return false;
      if (!hydrated) {
        setCheckoutError("Your cart is still loading. Please try again.");
        return false;
      }
      const selected = product?.sizes.find((variant) => variant.label === size);
      if (product && (!selected || !selected.inStock)) {
        setCheckoutError("Choose an available size before checking out.");
        return false;
      }
      checkoutAttempt.current = product && size ? { product, size } : {};
      setCheckoutError(null);
      setCheckoutAttempted(false);
      setCheckoutBusy(true);
      mutationBusy.current = true;
      try {
        const liveCart = await launchHostedCheckout(async () => {
          if (product && selected) {
            const lines = [{ merchandiseId: selected.variantId, quantity: 1 }];
            const result = cart
              ? await addLinesToShopifyCart(cart.id, lines)
              : await createShopifyCart(lines);
            if (!("cart" in result)) {
              if ("cartNotFound" in result) setCart(null);
              throw new CheckoutLaunchError(
                "We couldn’t prepare your Shopify cart. Please try again.",
              );
            }
            setCart(result.cart);
            // Once Shopify added it, retries must not add the same item twice.
            checkoutAttempt.current = {};
            return result.cart;
          }
          return cart?.id ? fetchShopifyCart(cart.id) : null;
        });
        setCart(liveCart);
        setCheckoutAttempted(true);
        setCartOpen(false);
        return true;
      } catch (error) {
        setCheckoutError(
          error instanceof CheckoutLaunchError
            ? error.message
            : "We couldn’t load Shopify checkout. Please try again.",
        );
        return false;
      } finally {
        mutationBusy.current = false;
        setCheckoutBusy(false);
      }
    },
    [cart, hydrated],
  );

  const toggleWishlist = useCallback((product: Product) => {
    setWishlist((prev) => {
      const has = prev.includes(product.id);
      toast(has ? "Removed from wishlist" : "Saved to wishlist", {
        description: product.title,
        position: "top-center",
      });
      return has ? prev.filter((id) => id !== product.id) : [product.id, ...prev];
    });
  }, []);

  const trackViewed = useCallback((productId: string) => {
    setRecent((prev) => [productId, ...prev.filter((id) => id !== productId)].slice(0, 12));
  }, []);

  const cartLines = useMemo(() => toLines(cart), [cart]);

  const value: StoreState = {
    hydrated,
    cartLines,
    cartCount: cart?.totalQuantity ?? cartLines.reduce((n, l) => n + l.qty, 0),
    cartSubtotal: cart?.subtotal ?? 0,
    checkoutUrl: cart?.checkoutUrl ?? null,
    cartBusy,
    checkoutBusy,
    checkoutError,
    checkoutAttempted,
    beginCheckout,
    retryCheckout: () =>
      beginCheckout(checkoutAttempt.current.product, checkoutAttempt.current.size),
    reportCheckoutFailure: () =>
      setCheckoutError("Checkout couldn’t load. Please try again or contact us on WhatsApp."),
    cartNote: cart?.note ?? "",
    saveCartNote,
    addToCart,
    updateQty,
    removeFromCart,
    clearCart: () => setCart(null),
    cartOpen,
    setCartOpen,
    wishlist,
    isWishlisted: (id) => wishlist.includes(id),
    toggleWishlist,
    recentlyViewed,
    trackViewed,
    user,
    signIn: (u) => setUser(u),
    signOut: () => setUser(null),
    addresses,
    saveAddress: (a) => setAddresses((prev) => [a, ...prev.filter((x) => x.id !== a.id)]),
    removeAddress: (id) => setAddresses((prev) => prev.filter((x) => x.id !== id)),
  };

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
}

export function useStore(): StoreState {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error("useStore must be used inside <StoreProvider>");
  return ctx;
}
