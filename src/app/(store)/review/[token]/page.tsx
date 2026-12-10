import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { getOrderByToken } from "@/lib/orders";
import { ReviewForm } from "@/components/product/review-form";

export const metadata: Metadata = { title: "Write a review", robots: { index: false } };

export default function ReviewPage(props: PageProps<"/review/[token]">) {
  return (
    <div className="container-x max-w-lg py-10 md:py-16">
      <Suspense fallback={<div className="h-96 animate-pulse rounded-3xl bg-sand" />}>
        <ReviewView {...props} />
      </Suspense>
    </div>
  );
}

async function ReviewView({ params }: PageProps<"/review/[token]">) {
  const { token } = await params;
  const order = await getOrderByToken(token);
  if (!order || !order.items.length) {
    return (
      <div className="text-center">
        <h1 className="text-3xl font-semibold">Link not valid</h1>
        <Link href="/" className="btn-primary mt-6">Go to the store</Link>
      </div>
    );
  }
  const item = order.items[0];
  return (
    <>
      <p className="eyebrow text-center">Your review</p>
      <h1 className="mt-2 text-center text-3xl font-semibold">How was your {item.productName}?</h1>
      <p className="mt-2 text-center text-ink-soft">Your honest review helps others choose. Photos and videos are welcome!</p>
      <div className="mt-8">
        <ReviewForm productId={item.productId} productName={item.productName} orderToken={token} defaultName={order.name} startOpen />
      </div>
    </>
  );
}
