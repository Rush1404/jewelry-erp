import Link from "next/link";

export default function NotFound() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-4 bg-base-900 px-6 text-center">
      <p className="font-serif text-6xl text-gold">404</p>
      <p className="text-sm text-ink-dim">This page doesn’t exist yet.</p>
      <Link
        href="/dashboard"
        className="mt-2 inline-flex h-10 items-center rounded-none border border-base-600 bg-base-800 px-5 text-xs uppercase tracking-widest text-ink transition-colors hover:bg-base-700"
      >
        Back to Dashboard
      </Link>
    </div>
  );
}
