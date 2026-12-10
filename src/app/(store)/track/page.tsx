import type { Metadata } from "next";
import { TrackForm } from "./track-form";

export const metadata: Metadata = { title: "Track your order", description: "Check the status of your Vedyana order with your order number and mobile number." };

export default function TrackPage() {
  return (
    <div className="container-x max-w-md py-12 md:py-20">
      <p className="eyebrow text-center">Order status</p>
      <h1 className="mt-2 text-center text-3xl font-semibold">Track your order</h1>
      <p className="mt-2 text-center text-ink-soft">Enter the mobile number you ordered with. Add the order number if you have more than one order.</p>
      <TrackForm />
    </div>
  );
}
