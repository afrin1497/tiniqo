import { Lock } from "lucide-react";
import { paymentDisplay } from "@/config/site";
import { cn } from "@/lib/utils";
export function PaymentMethods({ className }: { className?: string }) {
  return (
    <div className={cn("space-y-2", className)} aria-label="Payment options">
      <p className="flex items-center gap-1.5 text-xs font-semibold text-foreground">
        <Lock className="size-3.5 text-sage-deep" aria-hidden />
        Secure checkout
      </p>
      <ul className="flex flex-wrap gap-1.5" aria-label="Payment methods">
        {paymentDisplay().methods.map((method) => (
          <li
            key={method}
            className="rounded-md border border-border bg-background px-2 py-1 text-[11px] font-medium text-foreground"
          >
            {method}
          </li>
        ))}
      </ul>
      <p className="text-xs text-muted-foreground">Payments are processed securely at checkout.</p>
    </div>
  );
}
