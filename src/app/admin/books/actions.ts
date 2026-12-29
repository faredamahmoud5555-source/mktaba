"use server";
import { redirect } from "next/navigation";
import { requireOwner } from "@/lib/supabase";

export async function saveBook(f: FormData) {
  const s = await requireOwner();
  const id = String(f.get("id") || "");
  const back = id ? `/admin/books/${id}/edit` : "/admin/books/new";
  const fail = (m: string): never => redirect(`${back}?error=${encodeURIComponent(m)}`);
  const text = (k: string) => String(f.get(k) ?? "").trim() || null;
  const num = (k: string) => (text(k) === null ? null : Number(text(k)));
  const row: Record<string, unknown> = {
    title: text("title"), author: text("author"), description: text("description"), language: text("language"),
    category_id: text("category_id"), price: num("price"), stock: num("stock"), is_published: f.has("is_published"),
  };
  const file = f.get("cover") as File;
  if (file?.size) {
    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type) || file.size > 4 * 1024 * 1024)
      fail("Cover must be a JPG, PNG or WebP under 4 MB.");
    const path = `${crypto.randomUUID()}.${file.type.split("/")[1]}`;
    const up = await s.storage.from("book-covers").upload(path, file);
    if (up.error) fail("The cover could not be uploaded.");
    row.cover_image_url = s.storage.from("book-covers").getPublicUrl(path).data.publicUrl;
  }
  const { data, error } = await (id
    ? s.from("books").update(row).eq("id", id) : s.from("books").insert(row)).select("id").single();
  if (error || !data) fail("Not saved. Publishing needs a title, author, price, stock and category.");
  const place = num("position");
  const removed = await s.from("featured_books").delete().eq("book_id", data!.id);
  const added = place ? await s.from("featured_books").upsert({ position: place, book_id: data!.id }) : null;
  if (removed.error || added?.error) redirect(`/admin/books/${data!.id}/edit?error=Book+saved,+but+best+seller+place+was+not.`);
  redirect("/admin/books");
}

export async function deleteBook(f: FormData) {
  const s = await requireOwner();
  const { error } = await s.from("books").delete().eq("id", String(f.get("id")));
  if (error) throw new Error("Could not delete the book");
  redirect("/admin/books");
}
