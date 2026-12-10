import Link from "next/link";

export default function NotFound() {
  return (
    <div className="flex min-h-dvh flex-col items-center justify-center bg-cream px-6 text-center">
      <p className="eyebrow">404</p>
      <h1 className="mt-2 text-4xl font-semibold">This page wandered off</h1>
      <p className="mt-3 text-ink-soft">The page you&apos;re looking for doesn&apos;t exist or has moved.</p>
      <div className="mt-6 flex gap-3">
        <Link href="/" className="btn-primary">Go home</Link>
        <Link href="/products/vedyana-suprabhat-churna" className="btn-ghost">Shop</Link>
      </div>
    </div>
  );
}
