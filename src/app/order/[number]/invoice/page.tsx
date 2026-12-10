import type { Metadata } from "next";
import { Suspense } from "react";
import { notFound } from "next/navigation";
import { getOrderByNumber } from "@/lib/orders";
import { readSetting } from "@/lib/data";
import { Invoice } from "@/components/order/invoice";

export const metadata: Metadata = { title: "Invoice", robots: { index: false } };

// Lives outside the (store) layout so the printout has no header/footer.
export default function InvoicePage(props: PageProps<"/order/[number]/invoice">) {
  return (
    <Suspense>
      <InvoiceView {...props} />
    </Suspense>
  );
}

async function InvoiceView({ params, searchParams }: PageProps<"/order/[number]/invoice">) {
  const { number } = await params;
  const { t } = await searchParams;
  const order = await getOrderByNumber(number);
  if (!order || typeof t !== "string" || t !== order.accessToken || !order.invoiceNumber) notFound();
  const store = await readSetting("store");
  return <Invoice order={order} store={store} />;
}
