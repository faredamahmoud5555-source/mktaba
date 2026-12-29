import Link from "next/link";
import { requireOwner } from "@/lib/supabase";

export default async function Orders({ searchParams }: { searchParams: Promise<{ q?: string; status?: string; pay?: string }> }) {
  const s = await requireOwner();
  const { q, status, pay } = await searchParams;
  let query = s.from("orders").select("*").order("created_at", { ascending: false });
  if (status) query = query.eq("order_status", status);
  if (pay) query = query.eq("payment_status", pay);
  const term = q?.replace(/[^\p{L}\p{M}\p{N} -]/gu, "");
  if (term) query = query.or(`reference.ilike.%${term}%,customer_name.ilike.%${term}%`);
  const { data, error } = await query;
  if (error) throw new Error("Could not load orders");
  const pick = (name: string, label: string, list: string[], v?: string) => <select name={name} defaultValue={v} className="border border-tan p-2"><option value="">{label}</option>{list.map((x) => <option key={x}>{x}</option>)}</select>;
  return (
    <main className="mx-auto max-w-3xl space-y-4 p-6">
      <Link href="/admin/books">Back to books</Link><h1 className="text-4xl">Orders</h1>
      <form className="flex flex-wrap gap-2"><input name="q" defaultValue={q} placeholder="Name or reference" className="border border-tan p-2" />
        {pick("status", "Any order status", ["new", "confirmed", "preparing", "shipped", "delivered", "cancelled"], status)}
        {pick("pay", "Any payment status", ["pending_verification", "deposit_paid", "rejected"], pay)}<button className="underline">Filter</button></form>
      {data.map((o) => <Link key={o.id} href={`/admin/orders/${o.id}`} className="block border-b border-beige py-2">{o.reference} · {o.customer_name} · {o.total_amount} EGP · {o.order_status} · {o.payment_status}</Link>)}
    </main>
  );
}
