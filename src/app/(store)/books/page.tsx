import Link from "next/link";
import { BookGrid } from "@/components/books";
import { db } from "@/lib/supabase";

type Params = { q?: string; sort?: string; category?: string; max?: string; page?: string };

export default async function Explore({ searchParams }: { searchParams: Promise<Params> }) {
  const p = await searchParams;
  const s = await db();
  const page = Math.max(1, Math.floor(Number(p.page)) || 1);
  let query = s.from("books").select("*", { count: "exact" }).eq("is_published", true);
  const term = (p.q ?? "").replace(/[^\p{L}\p{M}\p{N} ]/gu, "").trim();
  if (term) query = query.or(`title.ilike.%${term}%,author.ilike.%${term}%`);
  if (p.category) query = query.eq("category_id", p.category);
  if (Number(p.max) > 0) query = query.lte("price", Number(p.max));
  query = p.sort === "price" ? query.order("price") : p.sort === "high" ? query.order("price", { ascending: false }) : query.order("created_at", { ascending: false });
  const [books, cats] = await Promise.all([query.order("id").range((page - 1) * 12, page * 12 - 1), s.from("categories").select("*")]);
  if (books.error && books.error.code !== "PGRST103") throw new Error("Could not load books");
  const link = (n: number) => `/books?${new URLSearchParams({ ...p, page: String(n) })}`;
  const box = "border border-tan px-3 py-2";
  return (
    <>
      <h1 className="mb-6 text-5xl">Explore</h1>
      <form className="mb-8 flex flex-wrap gap-3">
        <input name="q" defaultValue={p.q} placeholder="Title or author" className={box} />
        <select name="category" defaultValue={p.category} className={box}><option value="">All categories</option>{cats.data?.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select>
        <input name="max" type="number" min="1" defaultValue={p.max} placeholder="Max price" className={box} />
        <select name="sort" defaultValue={p.sort} className={box}><option value="new">Newest</option><option value="price">Lowest price</option><option value="high">Highest price</option></select>
        <button className="bg-ink px-5 text-white">Search</button>
      </form>
      <BookGrid books={books.data ?? []} />
      <p className="mt-8 flex gap-6">
        {page > 1 && <Link href={link(page - 1)} className="underline">Previous</Link>}
        {page * 12 < (books.count ?? 0) && <Link href={link(page + 1)} className="underline">Next</Link>}
      </p>
    </>
  );
}
