export default function Offline() {
  return (
    <div className="mx-auto max-w-md px-6 py-16 text-center">
      <div className="text-6xl">📴</div>
      <h1 className="mt-4 text-2xl font-bold">You are offline · आप ऑफ़लाइन हैं</h1>
      <p className="mt-2 text-ink-2">
        Open the Today page — your last weather, crops, tasks, calculators and the crop doctor symptom checker work without
        internet.
      </p>
      <a href="/" className="mt-6 inline-flex min-h-12 items-center rounded-xl bg-leaf px-5 font-semibold text-white">
        Go to Today · आज
      </a>
    </div>
  );
}
