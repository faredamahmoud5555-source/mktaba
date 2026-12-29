import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { requireOwner } from "@/lib/supabase";

async function update(f: FormData) {
  "use server";
  const s = await requireOwner();
  const id = String(f.get("id"));
  const review = String(f.get("review") || "");
  if (review) {
    const r = await s.from("payment_receipts").update({ verification_status: review, reviewed_at: new Date().toISOString() }).eq("order_id", id);
    if (r.error) throw new Error("Review failed");
  }
  const { error } = await s.from("orders").update(review ? { payment_status: review === "approved" ? "deposit_paid" : "rejected" } : { order_status: String(f.get("status")) }).eq("id", id);
  if (error) throw new Error("Update failed");
  redirect(`/admin/orders/${id}`);
}

export default async function Order({ params }: { params: Promise<{ id: string }> }) {
  const s = await requireOwner();
  const { data: o } = await s.from("orders").select("*, order_items(*), payment_receipts(*)").eq("id", (await params).id).maybeSingle();
  if (!o) notFound();
  const r = o.payment_receipts[0];
  const url = r && (await s.storage.from("payment-receipts").createSignedUrl(r.receipt_image_path, 300)).data?.signedUrl;
  return (
    <main className="mx-auto max-w-xl space-y-3 p-6">
      <Link href="/admin/orders">Back to orders</Link><h1 className="text-3xl">{o.reference}</h1>
      <p dir="auto">{o.customer_name} · {o.customer_phone}<br />{o.full_address}, {o.area}, {o.governorate}<br />{o.notes}</p>
      {o.order_items.map((i: { id: string; quantity: number; book_title_snapshot: string; subtotal: number }) => <p key={i.id}>{i.quantity} × {i.book_title_snapshot}: {i.subtotal} EGP</p>)}
      <p>Total {o.total_amount} · Deposit {o.deposit_amount} · Remaining {o.remaining_amount} EGP</p>
      <p>Payment: {o.payment_status}. Sent from {r?.sender_phone}. {url && <a href={url} target="_blank" rel="noreferrer" className="underline">View receipt</a>}</p>
      <form action={update} className="flex gap-4"><input type="hidden" name="id" value={o.id} /><button name="review" value="approved" className="underline">Approve payment</button><button name="review" value="rejected" className="underline">Reject payment</button></form>
      <form action={update} className="flex gap-4"><input type="hidden" name="id" value={o.id} />
        <select name="status" defaultValue={o.order_status} disabled={o.order_status === "cancelled"} className="border border-tan p-2">{["new", "confirmed", "preparing", "shipped", "delivered", "cancelled"].map((x) => <option key={x}>{x}</option>)}</select>
        <button disabled={o.order_status === "cancelled"} className="underline">Update status</button></form>
    </main>
  );
}
