import { formatCheckoutUrl, type CartSnapshot } from "@/lib/shopify";

export class CheckoutLaunchError extends Error {}

/** Narrow browser interface keeps checkout behavior independently testable. */
export interface CheckoutTab {
  closed: boolean;
  opener: unknown;
  location: { href: string };
  close: () => void;
}

/** Open during the click, then obtain the checkout URL from the connected cart. */
export async function launchHostedCheckout(
  loadCart: () => Promise<CartSnapshot | null>,
  openTab: () => CheckoutTab | null = () => window.open("", "_blank"),
): Promise<CartSnapshot> {
  let tab: CheckoutTab | null = null;
  try {
    tab = openTab();
    if (!tab) throw new CheckoutLaunchError("Checkout could not open. Allow a new tab, then try again.");
    tab.opener = null;
    const cart = await loadCart();
    if (!cart || cart.totalQuantity === 0) {
      throw new CheckoutLaunchError("Your cart is no longer available. Please add your items again or try again.");
    }
    let url: URL;
    try {
      url = new URL(cart.checkoutUrl);
    } catch {
      throw new CheckoutLaunchError("The checkout link is unavailable. Please try again.");
    }
    if (url.protocol !== "https:" || url.username || url.password) {
      throw new CheckoutLaunchError("The checkout link is unavailable. Please try again.");
    }
    if (tab.closed) throw new CheckoutLaunchError("Checkout was closed before it could load. Please try again.");
    tab.location.href = formatCheckoutUrl(cart.checkoutUrl);
    return cart;
  } catch (error) {
    try { tab?.close(); } catch { /* The tab may already be closed. */ }
    if (error instanceof CheckoutLaunchError) throw error;
    throw new CheckoutLaunchError("We couldn’t load Shopify checkout. Please try again or contact us on WhatsApp.");
  }
}