import { Lock } from "lucide-react";
export function PaymentMethods() {
  return (
    <p className="flex items-center gap-2 text-sm text-muted-foreground">
      <Lock className="size-4" />
      Secure checkout
    </p>
  );
}
