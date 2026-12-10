import type { Metadata } from "next";
import { CartPageView } from "./view";

export const metadata: Metadata = { title: "Your cart", robots: { index: false } };

export default function CartPage() {
  return <CartPageView />;
}
