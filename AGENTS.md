<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.

## What Lovable manages

Rules outside this block are the project's own. Change the pieces below in
Lovable, not by hand. With the [Lovable MCP](https://mcp.lovable.dev)
connected, `send_message` asks Lovable to do it; otherwise ask the user to
use the editor.

- **Database.** Do not add or edit `supabase/migrations/` or `drizzle/`.
  Ask Lovable to change the schema.
- **Generated files.** Do not edit a file whose header says it is automatically
  generated.
- **AI gateway.** Keep model calls on Lovable's gateway, and keep
  `LOVABLE_API_KEY` out of browser code.
- **Connectors.** Lovable provides native connectors. `list_connectors` shows
  which are enabled; `add_connector` only returns the dashboard link. When a
  connector is enabled, calls go through the connector gateway and need
  `LOVABLE_API_KEY`. When Lovable does not provide one, users can bring their
  own key and store it in Secrets.
- **Secrets.** Lovable manages them. Do not put secret values in the repo.
<!-- LOVABLE:END -->

## Project rules
- Shopify Storefront API is the only catalog source; query options load collections and products so all pages share live prices, variants, images and availability.
- Cart operations use Shopify Cart mutations and only API-returned hosted checkout URLs through the shared launch helper; never add custom payment forms, card/UPI inputs, payment gateways or local orders, so Shopify alone processes payments.
- Payment display and FAQ consume the same array in site configuration; display labels do not enable payment methods in Shopify.
- Hosted checkout opens a new tab during the click and validates a live Shopify cart before navigation; show retry/WhatsApp errors locally and offer manual recovery for failures inside the cross-origin checkout.
- Cart and wishlist persist in browser storage after hydration; re-read the Shopify cart on mount, drawer open and tab return to avoid stale orders.
- Keep the existing storefront presentation; use sage name tiles when Shopify has no product image and hide empty homepage product rows.
- Non-commerce editorial content, contact settings and size guidance remain separate from Shopify catalog data so they can be reviewed without altering product pages.
