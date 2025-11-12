"use client";

import { useState } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { createClient } from "@/lib/supabase/client";
import Link from "next/link";
import { useRouter } from "next/navigation";

const schema = z.object({
  email: z.string().email(),
  password: z.string().min(8, "Min 8 characters"),
});

type FormValues = z.infer<typeof schema>;

export default function SignInPage() {
  const supabase = createClient();
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const { register, handleSubmit, formState: { isSubmitting } } = useForm<FormValues>({ resolver: zodResolver(schema) });

  const onSubmit = async (values: FormValues) => {
    setError(null);
    const { data, error } = await supabase.auth.signInWithPassword({
      email: values.email,
      password: values.password,
    });
    if (error) { setError(error.message); return; }
    const { data: userRes } = await supabase.auth.getUser();
    const user = userRes?.user ?? data.user;
    if (user) {
      const { data: profile } = await supabase.from("profiles").select("id,role").eq("id", user.id).maybeSingle();
      if (!profile) {
        await supabase.auth.signOut();
        setError("Account not initialized. Please create an account first.");
        return;
      }
      const dest = profile?.role === "admin" ? "/admin" : "/dashboard";
      router.replace(dest);
    } else {
      router.replace("/dashboard");
    }
  };

  return (
    <div className="mx-auto max-w-md p-6">
      <h1 className="text-2xl font-semibold mb-4">Sign in</h1>
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4 card p-4">
        <div>
          <label className="block text-sm mb-1">Email</label>
          <input type="email" className="w-full rounded-lg border border-zinc-300 px-3 py-2 focus:outline-none focus:ring-2 focus:ring-zinc-200" {...register("email")} />
        </div>
        <div>
          <label className="block text-sm mb-1">Password</label>
          <input type="password" className="w-full rounded-lg border border-zinc-300 px-3 py-2 focus:outline-none focus:ring-2 focus:ring-zinc-200" {...register("password")} />
        </div>
        <button disabled={isSubmitting} className="w-full btn btn-primary disabled:opacity-60">Sign in</button>
      </form>
      {error && <p className="mt-3 text-red-700">{error}</p>}
      <p className="mt-4 text-sm text-zinc-600">No account? <Link className="underline" href="/auth/sign-up">Create one</Link></p>
    </div>
  );
}
