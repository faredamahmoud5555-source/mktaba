import Link from "next/link";
import { Search } from "lucide-react";
import { CartLink } from "@/components/cart-store";
import { db } from "@/lib/supabase";

export default async function StoreLayout({ children }: { children: React.ReactNode }) {
  const { data: s } = await (await db()).from("store_settings").select("*").single();
  return (
    <>
      <nav className="sticky top-0 z-10 flex flex-wrap items-center gap-x-6 gap-y-2 border-b border-beige bg-white/95 px-6 py-4 text-sm md:text-base">
        <Link href="/" className="mr-auto font-serif text-3xl font-bold">ثقافة</Link>
        <Link href="/">Home</Link>
        <Link href="/books">Explore</Link>
        <Link href="/#categories">Categories</Link>
        <Link href="/books" aria-label="Search"><Search size={20} /></Link>
        <CartLink />
      </nav>
      <main className="mx-auto max-w-6xl px-6 py-10">{children}</main>
      <footer className="space-y-3 bg-ink px-6 py-10 text-beige">
        <p className="flex gap-6">
          {s?.whatsapp_number && <a href={`https://wa.me/${s.whatsapp_number}`}>WhatsApp</a>}
          {s?.tiktok_url && <a href={s.tiktok_url}>TikTok</a>}
        </p>
        {[["Delivery policy", s?.delivery_policy], ["Payment policy", s?.payment_policy], ["Returns and exchanges", s?.return_policy]].map(([name, text]) => (
          <details key={name}><summary>{name}</summary><p dir="auto" className="whitespace-pre-line">{text || "To be announced."}</p></details>
        ))}
        <p>© {new Date().getFullYear()} ثقافة</p>
      </footer>
    </>
  );
}
