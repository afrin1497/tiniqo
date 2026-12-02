import { MapPin } from "lucide-react";
export function PincodeCheck() {
  return (
    <div className="flex items-center gap-2 rounded-xl border border-border bg-card p-4 text-sm text-muted-foreground">
      <MapPin className="size-4" />
      Delivery availability is confirmed at secure checkout.
    </div>
  );
}
