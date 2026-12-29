import Link from "next/link";
import { redirect } from "next/navigation";
import { requireOwner } from "@/lib/supabase";

async function logout() {
  "use server";
  await (await requireOwner()).auth.signOut();
  redirect("/admin/login");
}

export default async function Books({ searchParams }: { searchParams: Promise<{ category?: string }> }) {
  const s = await requireOwner();
  const { category } = await searchParams;
  let q = s.from("books").select("*").order("created_at", { ascending: false });
  if (category) q = q.eq("category_id", category);
  const [{ data: books }, { data: cats }] = await Promise.all([q, s.from("categories").select("*")]);
  return (
    <main className="mx-auto max-w-3xl space-y-6 p-6">
      <h1 className="text-4xl">Books</h1>
      <div className="flex gap-6"><Link href="/admin/books/new" className="underline">Add a book</Link><Link href="/admin">Overview</Link><Link href="/admin/categories">Categories</Link><Link href="/admin/orders">Orders</Link><Link href="/admin/settings">Settings</Link><form action={logout}><button className="underline">Sign out</button></form></div>
      <nav className="flex flex-wrap gap-4"><Link href="/admin/books">All</Link>{cats?.map((c) => <Link key={c.id} href={`/admin/books?category=${c.id}`}>{c.name}</Link>)}</nav>
      <ul>{books?.map((b) => (
        <li key={b.id} className="border-b border-beige py-3"><Link href={`/admin/books/${b.id}/edit`}>{b.title} ({b.is_published ? "Published" : "Draft"})</Link></li>
      ))}</ul>
    </main>
  );
}
