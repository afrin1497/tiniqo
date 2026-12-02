import { MessageCircle } from "lucide-react";
import { useMatch } from "@tanstack/react-router";

import { useQueryClient } from "@tanstack/react-query";
import { productQueryOptions } from "@/lib/products";
import { defaultWhatsappMessage, productWhatsappMessage, whatsappLink } from "@/lib/whatsapp";

export function WhatsAppButton() {
  const match = useMatch({ from: "/products/$slug", shouldThrow: false });
  const queryClient = useQueryClient();
  const product = match ? queryClient.getQueryData(productQueryOptions(match.params.slug).queryKey) : undefined;
  const message = product ? productWhatsappMessage(product.title, product.sizes[0]?.sku ?? "") : defaultWhatsappMessage;
  return (
    <a
      href={whatsappLink(message)}
      target="_blank"
      rel="noopener noreferrer"
      aria-label="Chat with us on WhatsApp"
      className={`fixed right-4 z-30 grid size-14 place-items-center rounded-full bg-whatsapp text-whatsapp-foreground shadow-lift transition-transform hover:scale-105 md:bottom-6 md:right-6 ${product ? "bottom-24" : "bottom-5"}`}
    >
      <MessageCircle className="size-7" aria-hidden />
    </a>
  );
}
