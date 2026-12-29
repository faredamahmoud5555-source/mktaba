"use server";
import { createClient } from "@supabase/supabase-js";
import { db, type Book } from "@/lib/supabase";

export async function lookup(ids: string[]) {
  const s = await db();
  const [books, zones, set] = await Promise.all([
    s.from("books").select("*").in("id", ids).eq("is_published", true),
    s.from("delivery_zones").select("*"),
    s.from("store_settings").select("*").single(),
  ]);
  if (books.error || zones.error || set.error) throw new Error("Could not load cart");
  return { books: books.data as Book[], zones: zones.data as { governorate: string; fee: number }[], settings: set.data };
}

export async function placeOrder(f: FormData) {
  const t = (k: string) => String(f.get(k) ?? "").trim().slice(0, 500);
  const file = f.get("receipt") as File;
  const phone = /^01\d{9}$/;
  if (!phone.test(t("phone")) || !phone.test(t("sender"))) return { error: "Enter 11-digit Egyptian mobile numbers." };
  if (!["image/jpeg", "image/png", "image/webp"].includes(file?.type) || file.size > 4 * 1024 * 1024) return { error: "Receipt must be a JPG, PNG or WebP under 4 MB." };
  const admin = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SECRET_KEY!, { auth: { persistSession: false } });
  const path = `${crypto.randomUUID()}.${file.type.split("/")[1]}`;
  if ((await admin.storage.from("payment-receipts").upload(path, file)).error) return { error: "Receipt upload failed." };
  const c = Object.fromEntries(["name", "phone", "governorate", "area", "address", "notes"].map((k) => [k, t(k)]));
  const { data: o, error } = await admin.rpc("create_order", { c, items: JSON.parse(String(f.get("items"))), receipt: path, sender: t("sender"), expected: Number(t("expected")) });
  if (error) {
    await admin.storage.from("payment-receipts").remove([path]);
    return { error: error.message };
  }
  const { data: lines } = await admin.from("order_items").select("*").eq("order_id", o.id);
  const { data: set } = await admin.from("store_settings").select("whatsapp_number").single();
  const msg = [`Order ${o.reference}`, `Name: ${c.name}`, `Phone: ${c.phone}`, `Address: ${c.address}, ${c.area}, ${c.governorate}`,
    ...(lines ?? []).map((l) => `${l.quantity} x ${l.book_title_snapshot}`),
    `Subtotal: ${o.subtotal} EGP`, `Delivery: ${o.delivery_fee} EGP`, `Total: ${o.total_amount} EGP`,
    `Deposit: ${o.deposit_amount} EGP`, `Remaining: ${o.remaining_amount} EGP`,
    "Payment: Vodafone Cash", `Sent from: ${t("sender")}`, "Status: pending verification"].join("\n");
  return { reference: o.reference as string, whatsapp: `https://wa.me/${set?.whatsapp_number || "201278181138"}?text=${encodeURIComponent(msg)}` };
}
