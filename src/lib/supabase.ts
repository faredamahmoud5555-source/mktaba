import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";

export async function db() {
  const jar = await cookies();
  return createServerClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!, {
    cookies: {
      getAll: () => jar.getAll(),
      setAll: (list) => { try { list.forEach((c) => jar.set(c.name, c.value, c.options)); } catch {} },
    },
  });
}

export async function requireOwner() {
  const s = await db();
  const { data } = await s.rpc("is_owner");
  if (data !== true) redirect("/admin/login");
  return s;
}

export type Book = {
  id: string; title: string; author: string | null; description: string | null; price: number | null;
  category_id: string | null; cover_image_url: string | null; language: string | null;
  stock: number | null; is_published: boolean;
};
