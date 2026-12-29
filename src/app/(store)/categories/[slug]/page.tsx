import { notFound } from "next/navigation";
import { BookGrid } from "@/components/books";
import { db } from "@/lib/supabase";

export default async function Category({ params }: { params: Promise<{ slug: string }> }) {
  const s = await db();
  const { data: c } = await s.from("categories").select("*").eq("slug", (await params).slug).maybeSingle();
  if (!c) notFound();
  const { data } = await s.from("books").select("*").eq("category_id", c.id).eq("is_published", true);
  return <><h1 className="mb-6 text-5xl">{c.name} <span lang="ar">{c.name_ar}</span></h1><BookGrid books={data ?? []} /></>;
}
