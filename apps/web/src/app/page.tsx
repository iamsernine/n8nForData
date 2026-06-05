import Link from "next/link";

export default function HomePage() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center gap-6 p-8">
      <h1 className="text-4xl font-bold">DataFlow Studio</h1>
      <p className="text-neutral-400">Visual ML pipelines with scikit-learn</p>
      <div className="flex gap-4">
        <Link href="/login" className="rounded bg-blue-600 px-4 py-2 text-white">
          Login
        </Link>
        <Link href="/projects" className="rounded border border-neutral-600 px-4 py-2 text-white">
          Open app
        </Link>
      </div>
    </main>
  );
}
