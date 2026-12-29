import Link from "next/link";
import { BookGrid } from "@/components/books";
import { db, type Book } from "@/lib/supabase";

export default async function Home() {
  const s = await db();
  const [featured, categories] = await Promise.all([
    s.from("featured_books").select("books(*)").order("position"),
    s.from("categories").select("*").order("created_at"),
  ]);
  if (featured.error || categories.error) throw new Error("Could not load the store");
  const best = featured.data.flatMap((r) => r.books as unknown as Book).filter((b) => b?.is_published);
  return (
    <div className="space-y-16">
      <header className="grid items-center gap-10 bg-beige px-8 py-16 md:grid-cols-2 md:px-14">
        <div>
          <h1 lang="ar" className="text-8xl font-bold md:text-9xl">ثقافة</h1>
          <p className="my-6 max-w-sm font-serif text-3xl italic text-brown">Stories to keep, knowledge to carry.</p>
          <Link href="/books" className="inline-block bg-ink px-8 py-3 text-white transition-colors hover:bg-brown">Explore books</Link>
        </div>
        <div aria-hidden className="flex h-72 items-end justify-center gap-2 border-b-8 border-brown">
          {best.some((x) => x.cover_image_url)
            ? best.filter((x) => x.cover_image_url).map((x) => <img key={x.id} src={x.cover_image_url!} alt="" className="w-1/3 max-w-36 shadow-xl" />)
            : ["h-56 bg-ink", "h-64 bg-brown", "h-48 bg-tan", "h-72 bg-ink", "h-60 bg-brown", "h-52 bg-tan"].map((c, i) => (
                <span key={i} className={`w-10 border-y-8 border-double border-beige shadow-lg ${c}`} />
              ))}
        </div>
      </header>
      {best.length > 0 && <section><h2 className="mb-6 text-4xl">Best sellers</h2><BookGrid books={best} /></section>}
      <section id="categories">
        <h2 className="mb-6 text-4xl">Shop by category</h2>
        <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
          {categories.data.map((c) => (
            <Link key={c.id} href={`/categories/${c.slug}`} className="border border-tan px-4 py-10 text-center transition-colors hover:border-ink hover:bg-ink hover:text-beige">
              <span className="block font-serif text-2xl">{c.name}</span><span lang="ar">{c.name_ar}</span>
            </Link>
          ))}
        </div>
      </section>
    </div>
  );
}
