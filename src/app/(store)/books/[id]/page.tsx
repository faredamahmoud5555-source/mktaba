import { notFound } from "next/navigation";
import { Cover } from "@/components/books";
import { AddButton } from "@/components/cart-store";
import { db } from "@/lib/supabase";

export default async function Details({ params }: { params: Promise<{ id: string }> }) {
  const { data: b } = await (await db()).from("books").select("*, categories(name)")
    .eq("id", (await params).id).eq("is_published", true).maybeSingle();
  if (!b) notFound();
  return (
    <article className="grid gap-10 md:grid-cols-[1fr_2fr]">
      <Cover book={b} />
      <div dir="auto" className="space-y-4">
        <h1 className="text-5xl">{b.title}</h1>
        <p className="text-xl">{b.author}</p>
        <p className="text-2xl">{b.price} EGP</p>
        <p className="whitespace-pre-line">{b.description}</p>
        <p>Category: {b.categories?.name}</p>
        {b.language && <p>Language: {b.language}</p>}
        <p>{b.stock > 0 ? `In stock: ${b.stock}` : "Out of stock"}</p>
        <AddButton id={b.id} stock={b.stock ?? 0} />
      </div>
    </article>
  );
}
