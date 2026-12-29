import Link from "next/link";
import { requireOwner } from "@/lib/supabase";

export default async function Overview() {
  const s = await requireOwner();
  const [stats, recent] = await Promise.all([s.rpc("store_stats"), s.from("orders").select("*").order("created_at", { ascending: false }).limit(5)]);
  if (stats.error || recent.error) throw new Error("Could not load statistics");
  const { books, categories, ...numbers } = stats.data;
  const top = (title: string, list: { name: string; qty: number }[]) => (
    <section><h2 className="text-2xl">{title}</h2>{list.length ? list.map((x) => <p key={x.name} dir="auto">{x.name}: {x.qty}</p>) : <p>No sales yet.</p>}</section>
  );
  return (
    <main className="mx-auto max-w-3xl space-y-6 p-6">
      <h1 className="text-4xl">Overview</h1>
      <nav className="flex flex-wrap gap-6 underline">{["books", "categories", "orders", "settings"].map((p) => <Link key={p} href={`/admin/${p}`} className="capitalize">{p}</Link>)}</nav>
      <dl className="grid grid-cols-2 gap-4 md:grid-cols-3">{Object.entries(numbers).map(([k, v]) => <div key={k} className="bg-beige p-4"><dt>{k}</dt><dd className="font-serif text-3xl">{String(v)}</dd></div>)}</dl>
      {top("Best-selling books", books)}
      {top("Best-selling categories", categories)}
      <section><h2 className="text-2xl">Recent orders</h2>{recent.data.map((o) => <Link key={o.id} href={`/admin/orders/${o.id}`} className="block">{o.reference} · {o.customer_name} · {o.total_amount} EGP</Link>)}</section>
    </main>
  );
}
