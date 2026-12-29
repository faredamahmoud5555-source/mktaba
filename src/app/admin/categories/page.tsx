import Link from "next/link";
import { redirect } from "next/navigation";
import { requireOwner } from "@/lib/supabase";

async function save(f: FormData) {
  "use server";
  const s = await requireOwner();
  const id = String(f.get("id") || "");
  const t = (k: string) => String(f.get(k) ?? "").trim() || null;
  const row = { name: t("name"), name_ar: t("name_ar"), description: t("description") };
  const { error } = f.get("remove")
    ? await s.from("categories").delete().eq("id", id)
    : id ? await s.from("categories").update(row).eq("id", id)
    : await s.from("categories").insert({ ...row, slug: t("slug") });
  redirect(error ? "/admin/categories?failed=1" : "/admin/categories");
}

export default async function Categories({ searchParams }: { searchParams: Promise<{ failed?: string }> }) {
  const s = await requireOwner();
  const { data } = await s.from("categories").select("*").order("created_at");
  const box = "border border-tan p-2";
  return (
    <main className="mx-auto max-w-3xl space-y-4 p-6">
      <Link href="/admin">Overview</Link><h1 className="text-4xl">Categories</h1>
      {(await searchParams).failed && <p role="alert" className="bg-beige p-3">Not saved. A category with books cannot be deleted, and each web address must be unique.</p>}
      {[...(data ?? []), null].map((c) => (
        <form key={c?.id ?? "new"} action={save} className="flex flex-wrap gap-2 border-b border-beige pb-3">
          <input type="hidden" name="id" value={c?.id ?? ""} />
          <input name="name" required defaultValue={c?.name} placeholder="New category name" className={box} />
          <input name="name_ar" dir="rtl" defaultValue={c?.name_ar ?? ""} placeholder="الاسم" className={box} />
          <input name="description" defaultValue={c?.description ?? ""} placeholder="Description" className={box} />
          {!c && <input name="slug" required pattern="[a-z0-9]+(-[a-z0-9]+)*" placeholder="web-address" className={box} />}
          <button className="underline">{c ? "Save" : "Add"}</button>
          {c && <button name="remove" value="1" className="underline">Delete (if empty)</button>}
        </form>
      ))}
    </main>
  );
}
