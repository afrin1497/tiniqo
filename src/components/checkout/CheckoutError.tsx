import { MessageCircle, RotateCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { whatsappLink } from "@/lib/whatsapp";

export function CheckoutError({
  error,
  busy,
  onRetry,
  attempted = false,
  onReportFailure,
}: {
  error: string | null;
  busy: boolean;
  onRetry: () => void;
  attempted?: boolean;
  onReportFailure?: () => void;
}) {
  if (!error) {
    return attempted && onReportFailure ? (
      <Button variant="link" size="sm" className="h-auto px-0 text-xs" onClick={onReportFailure}>
        Checkout not opening?
      </Button>
    ) : null;
  }
  return (
    <div className="space-y-2 border-l-2 border-coral pl-3" role="alert">
      <p className="text-sm text-foreground">{error}</p>
      <div className="flex flex-wrap items-center gap-2">
        <Button variant="outline" size="sm" disabled={busy} onClick={onRetry}>
          <RotateCw className={busy ? "size-3.5 animate-spin" : "size-3.5"} aria-hidden />
          Try again
        </Button>
        <Button variant="link" size="sm" asChild>
          <a
            href={whatsappLink("Hi Tiniqo! I need help opening Shopify checkout.")}
            target="_blank"
            rel="noopener noreferrer"
          >
            <MessageCircle className="size-3.5" aria-hidden />
            Contact us on WhatsApp
          </a>
        </Button>
      </div>
    </div>
  );
}
