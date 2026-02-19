import Link from 'next/link';

export default function HomePage() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center px-4">
      {/* Logo / Hero */}
      <div className="mb-8 flex flex-col items-center">
        <div className="mb-4 flex h-20 w-20 items-center justify-center rounded-2xl bg-primary-500 text-3xl font-bold text-white shadow-lg">
          JLP
        </div>
        <h1 className="text-2xl font-bold text-gray-900">
          Jambi Learning Platform
        </h1>
        <p className="mt-2 text-center text-sm text-gray-600">
          Free, offline-first education for South Sudan
        </p>
      </div>

      {/* CTA buttons */}
      <div className="w-full max-w-sm space-y-3">
        <Link
          href="/login"
          className="block w-full rounded-lg bg-primary-500 py-3 text-center text-base font-semibold text-white shadow-md transition active:scale-[0.98]"
        >
          Sign In
        </Link>
        <Link
          href="/register"
          className="block w-full rounded-lg border-2 border-primary-500 bg-white py-3 text-center text-base font-semibold text-primary-600 transition active:scale-[0.98]"
        >
          Create Account
        </Link>
      </div>

      <p className="mt-8 text-xs text-gray-400">Phase 1 — Auth + Roles</p>
    </main>
  );
}
