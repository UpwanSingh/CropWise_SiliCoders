import Link from "next/link";

export default function NotFound() {
  return (
    <div className="mx-auto max-w-md px-6 py-16 text-center">
      <div className="text-6xl">🌾</div>
      <h1 className="mt-4 text-2xl font-bold">Page not found · पेज नहीं मिला</h1>
      <Link href="/" className="mt-6 inline-flex min-h-12 items-center rounded-xl bg-leaf px-5 font-semibold text-white">
        Go to Today · आज
      </Link>
    </div>
  );
}
