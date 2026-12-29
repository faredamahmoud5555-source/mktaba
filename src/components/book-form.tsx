import Link from "next/link";
import { deleteBook, saveBook } from "@/app/admin/books/actions";
import { requireOwner, type Book } from "@/lib/supabase";

const box = "w-full border border-tan p-2";

export async function BookForm({ id, error }: { id?: string; error?: string }) {
  const s = await requireOwner();
  const { data: cats } = await s.from("categories").select("*");
  const book = id ? ((await s.from("books").select("*").eq("id", id).single()).data as Book) : null;
  const place = id ? (await s.from("featured_books").select("position").eq("book_id", id).maybeSingle()).data?.position : "";
  return (
    <main className="mx-auto max-w-xl space-y-6 p-6">
      <Link href="/admin/books">Back to books</Link>
      <h1 className="text-4xl">{book ? "Edit book" : "Add a book"}</h1>
      {error && <p role="alert" className="bg-beige p-3">{error}</p>}
      <form action={saveBook} className="grid gap-4">
        <input type="hidden" name="id" value={id ?? ""} />
        {(["title", "author", "language", "price", "stock"] as const).map((k) => (
          <label key={k} className="capitalize">{k}
            <input name={k} dir="auto" required={k === "title"} defaultValue={book?.[k] ?? ""} placeholder="Not set yet"
              type={k === "price" || k === "stock" ? "number" : "text"} min={k === "price" ? "0.01" : 0} step={k === "price" ? "0.01" : 1} className={box} />
          </label>
        ))}
        <label>Description<textarea name="description" dir="auto" defaultValue={book?.description ?? ""} className={box} /></label>
        <label>Category<select name="category_id" defaultValue={book?.category_id ?? ""} className={box}>
          <option value="">Not set yet</option>{cats?.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
        </select></label>
        <label>Cover image<input name="cover" type="file" accept="image/jpeg,image/png,image/webp" className={box} /></label>
        <label>Best seller place (replaces the book now there)<select name="position" defaultValue={place ?? ""} className={box}>
          <option value="">Not a best seller</option><option>1</option><option>2</option><option>3</option>
        </select></label>
        <label><input name="is_published" type="checkbox" defaultChecked={book?.is_published} /> Published</label>
        <button className="bg-ink p-3 text-white">Save book</button>
      </form>
      {id && (
        <form action={deleteBook} className="flex gap-4">
          <input type="hidden" name="id" value={id} />
          <label><input type="checkbox" required /> Yes, delete this book</label>
          <button className="underline">Delete</button>
        </form>
      )}
    </main>
  );
}
