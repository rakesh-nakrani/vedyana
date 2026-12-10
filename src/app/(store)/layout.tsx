import { CartProvider } from "@/components/store/cart";
import { CartDrawer } from "@/components/store/cart-drawer";
import { AnnouncementBar, Header } from "@/components/store/header";
import { Footer, WhatsAppFloat } from "@/components/store/footer";
import { Analytics } from "@/components/store/analytics";
import { UtmCapture } from "@/components/store/utm";
import { getSetting } from "@/lib/data";
import { formatINR } from "@/lib/money";

export default async function StoreLayout({ children }: { children: React.ReactNode }) {
  const commerce = await getSetting("commerce");
  const note = commerce.freeShippingPrepaid
    ? "Free shipping on prepaid orders. Taxes included."
    : commerce.freeShippingMin > 0
      ? `Free shipping on orders above ${formatINR(commerce.freeShippingMin)}.`
      : "Shipping calculated at checkout.";
  return (
    <CartProvider>
      <div className="flex min-h-dvh flex-col">
        <AnnouncementBar />
        <Header />
        <main id="main" className="flex-1">{children}</main>
        <Footer />
      </div>
      <CartDrawer freeShippingNote={note} />
      <WhatsAppFloat />
      <Analytics />
      <UtmCapture />
    </CartProvider>
  );
}
