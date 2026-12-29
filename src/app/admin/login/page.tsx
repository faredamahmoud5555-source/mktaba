import { redirect } from "next/navigation";
import { db } from "@/lib/supabase";

async function login(f: FormData) {
  "use server";
  const { error } = await (await db()).auth.signInWithPassword({ email: String(f.get("email")), password: String(f.get("password")) });
  redirect(error ? "/admin/login?failed=1" : "/admin");
}

export default async function Login({ searchParams }: { searchParams: Promise<{ failed?: string }> }) {
  return (
    <form action={login} className="mx-auto mt-24 grid max-w-sm gap-4 px-6">
      <h1 className="text-4xl">Owner sign in</h1>
      {(await searchParams).failed && <p role="alert">Wrong email or password.</p>}
      <input name="email" type="email" required placeholder="Email" className="border border-tan p-3" />
      <input name="password" type="password" required placeholder="Password" className="border border-tan p-3" />
      <button className="bg-ink p-3 text-white">Sign in</button>
    </form>
  );
}
