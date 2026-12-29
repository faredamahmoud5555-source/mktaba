"use client";
import Link from "next/link";
import { useSyncExternalStore } from "react";

export type Cart = Record<string, number>;
const subscribe = (f: () => void) => { addEventListener("cart", f); addEventListener("storage", f); return () => { removeEventListener("cart", f); removeEventListener("storage", f); }; };
const read = () => { try { return localStorage.getItem("cart") ?? "{}"; } catch { return "{}"; } };
export function useCart(): Cart {
  const raw = useSyncExternalStore(subscribe, read, () => "{}");
  try { return JSON.parse(raw); } catch { return {}; }
}
export function setQty(id: string, qty: number) {
  const c = JSON.parse(read());
  if (qty > 0) c[id] = qty; else delete c[id];
  localStorage.setItem("cart", JSON.stringify(c));
  dispatchEvent(new Event("cart"));
}
export function AddButton({ id, stock }: { id: string; stock: number }) {
  const n = useCart()[id] ?? 0;
  return <button disabled={n >= stock} onClick={() => setQty(id, n + 1)} className="mt-2 bg-ink px-4 py-2 text-white disabled:opacity-40">{stock < 1 ? "Out of stock" : n ? `Add to cart (${n})` : "Add to cart"}</button>;
}
export function CartLink() {
  return <Link href="/cart">Cart ({Object.values(useCart()).reduce((a, b) => a + b, 0)})</Link>;
}
