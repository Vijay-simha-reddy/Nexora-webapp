import Link from "next/link";
export default function NotFound() {
  return (
    <main className="grid min-h-screen place-items-center text-center">
      <div><h1 className="text-xl font-semibold">Page not found</h1><Link href="/overview" className="mt-2 inline-block text-primary-text">Back to overview</Link></div>
    </main>
  );
}
