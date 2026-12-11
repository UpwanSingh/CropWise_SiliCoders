"use client";

export default function Error({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <div className="mx-auto max-w-md px-6 py-16 text-center">
      <div className="text-6xl">🛠️</div>
      <h1 className="mt-4 text-2xl font-bold">Something went wrong · कुछ गड़बड़ हुई</h1>
      <p className="mt-2 text-ink-2">Your farm data is safe on this phone. Please try again.</p>
      <button onClick={reset} className="mt-6 inline-flex min-h-12 items-center rounded-xl bg-leaf px-5 font-semibold text-white">
        Try again · फिर कोशिश करें
      </button>
    </div>
  );
}
