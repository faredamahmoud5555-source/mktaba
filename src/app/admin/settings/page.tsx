import Link from "next/link";
import { redirect } from "next/navigation";
import { requireOwner } from "@/lib/supabase";

const fields = ["deposit_percentage", "vodafone_cash_number", "whatsapp_number", "tiktok_url", "delivery_policy", "payment_policy", "return_policy"];

async function save(f: FormData) {
  "use server";
  const s = await requireOwner();
  const row = Object.fromEntries(fields.map((k) => [k, String(f.get(k)).trim() || null]));
  if (row.tiktok_url && !row.tiktok_url.startsWith("https://")) throw new Error("TikTok link must start with https://");
  const { error } = await s.from("store_settings").update(row).eq("id", true);
  if (error) throw new Error("Settings not saved");
  redirect("/admin/settings");
}
async function zone(f: FormData) {
  "use server";
  const s = await requireOwner();
  const governorate = String(f.get("governorate")).trim();
  const fee = String(f.get("fee"));
  const { error } = fee === ""
    ? await s.from("delivery_zones").delete().eq("governorate", governorate)
    : await s.from("delivery_zones").upsert({ governorate, fee: Number(fee) });
  if (error) throw new Error("Delivery fee not saved");
  redirect("/admin/settings");
}

export default async function Settings() {
  const s = await requireOwner();
  const [{ data: set }, { data: zones }] = await Promise.all([s.from("store_settings").select("*").single(), s.from("delivery_zones").select("*")]);
  return (
    <main className="mx-auto max-w-xl space-y-4 p-6">
      <Link href="/admin/books">Back to books</Link><h1 className="text-4xl">Settings</h1>
      <form action={save} className="grid gap-3">{fields.map((k) => <label key={k} className="capitalize">{k.replaceAll("_", " ")}
        {k.endsWith("policy") ? <textarea name={k} dir="auto" defaultValue={set?.[k] ?? ""} className="w-full border border-tan p-2" /> : <input name={k} required={k === "deposit_percentage"} defaultValue={set?.[k] ?? ""} className="w-full border border-tan p-2" />}</label>)}
        <button className="bg-ink p-3 text-white">Save settings</button></form>
      <h2 className="text-2xl">Delivery fees</h2>
      {zones?.map((z) => <p key={z.governorate}>{z.governorate}: {z.fee} EGP</p>)}
      <form action={zone} className="flex flex-wrap gap-2"><input name="governorate" required placeholder="Governorate" className="border border-tan p-2" /><input name="fee" type="number" min="0" step="0.01" placeholder="Fee (empty removes)" className="border border-tan p-2" /><button className="underline">Save fee</button></form>
    </main>
  );
}
