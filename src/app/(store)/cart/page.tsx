"use client";
import Link from "next/link";
import { useEffect, useState, useTransition } from "react";
import { setQty, useCart } from "@/components/cart-store";
import { lookup, placeOrder } from "./actions";

export default function CartPage() {
  const cart = useCart();
  const ids = Object.keys(cart).join();
  const [data, setData] = useState<Awaited<ReturnType<typeof lookup>>>();
  const [gov, setGov] = useState("");
  const [error, setError] = useState("");
  const [done, setDone] = useState<{ reference: string; whatsapp: string }>();
  const [busy, start] = useTransition();
  useEffect(() => { if (ids) lookup(ids.split(",")).then(setData).catch(() => setError("Could not load the cart.")); }, [ids]);

  if (done) return <div className="space-y-4"><h1 className="text-5xl">Order saved</h1><p>Reference: {done.reference}. Your payment is awaiting review.</p>
    <a href={done.whatsapp} target="_blank" rel="noreferrer" className="inline-block bg-ink px-6 py-3 text-white">Open WhatsApp</a><p>Then press Send to notify the store.</p></div>;
  if (!ids) return <p>Your cart is empty. <Link href="/books" className="underline">Explore books</Link></p>;
  if (!data) return <p>{error || "Loading…"}</p>;

  const items = data.books.filter((b) => cart[b.id]).map((b) => ({ ...b, qty: cart[b.id] }));
  const gone = Object.keys(cart).filter((id) => !data.books.some((b) => b.id === id));
  const blocked = gone.length > 0 || items.some((b) => b.qty > b.stock!);
  const subtotal = items.reduce((a, b) => a + Math.round(b.price! * 100) * b.qty, 0) / 100;
  const fee = data.zones.find((z) => z.governorate === gov)?.fee;
  const total = fee === undefined ? undefined : Math.round((subtotal + Number(fee)) * 100) / 100;
  const deposit = total === undefined ? undefined : Math.round(Math.round(total * 100) * data.settings.deposit_percentage / 100) / 100;
  const box = "border border-tan p-2";

  return (
    <div className="space-y-6">
      <h1 className="text-5xl">Cart and checkout</h1>
      {items.map((b) => <p key={b.id} className="flex flex-wrap items-center gap-4"><span dir="auto" className="mr-auto">{b.title}, {b.price} EGP (stock {b.stock})</span>
        <button aria-label="Decrease" onClick={() => setQty(b.id, b.qty - 1)}>−</button>{b.qty}
        <button aria-label="Increase" disabled={b.qty >= b.stock!} onClick={() => setQty(b.id, b.qty + 1)}>+</button>
        <button className="underline" onClick={() => setQty(b.id, 0)}>Remove</button></p>)}
      {gone.length > 0 && <button className="underline" onClick={() => gone.forEach((id) => setQty(id, 0))}>Remove unavailable books</button>}
      <p>Subtotal: {subtotal} EGP · Delivery: {fee ?? "choose governorate"} · Total: {total ?? "–"}</p>
      <p>Deposit now: {deposit ?? "–"} EGP · On delivery: {total === undefined ? "–" : Math.round((total - deposit!) * 100) / 100} EGP</p>
      <Link href="/books" className="underline">Continue shopping</Link>
      {!data.zones.length || !data.settings.vodafone_cash_number ? <p>Ordering is not open yet.</p> : (
        <form className="grid max-w-md gap-3" onSubmit={(e) => {
          e.preventDefault();
          const f = new FormData(e.currentTarget);
          start(async () => {
            try {
              const r = await placeOrder(f);
              if ("error" in r) return setError(r.error!);
              setDone(r); items.forEach((b) => setQty(b.id, 0));
            } catch { setError("The order could not be confirmed. Contact the store before transferring again."); }
          });
        }}>
          <input type="hidden" name="items" value={JSON.stringify(items.map((b) => ({ id: b.id, qty: b.qty })))} />
          <input type="hidden" name="expected" value={total ?? ""} />
          <input name="name" required placeholder="Full name" className={box} />
          <input name="phone" required placeholder="Phone number" className={box} />
          <select name="governorate" required value={gov} onChange={(e) => setGov(e.target.value)} className={box}><option value="">Governorate</option>{data.zones.map((z) => <option key={z.governorate}>{z.governorate}</option>)}</select>
          <input name="area" required placeholder="Area" className={box} />
          <textarea name="address" required placeholder="Full address" className={box} />
          <textarea name="notes" placeholder="Notes (optional)" className={box} />
          <p>Transfer the deposit by Vodafone Cash to <b>{data.settings.vodafone_cash_number}</b>, then upload the screenshot.</p>
          <input name="sender" required placeholder="Phone you transferred from" className={box} />
          <input name="receipt" type="file" required accept="image/jpeg,image/png,image/webp" className={box} />
          {error && <p role="alert" className="bg-beige p-3">{error}</p>}
          <button disabled={busy || blocked || total === undefined} className="bg-ink p-3 text-white disabled:opacity-40">{busy ? "Sending…" : "Place order"}</button>
        </form>)}
    </div>
  );
}
