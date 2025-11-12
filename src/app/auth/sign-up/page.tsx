"use client";

import { useState } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { createClient } from "@/lib/supabase/client";
import Link from "next/link";

const schema = z.object({
  full_name: z.string().min(2, "Enter your full name"),
  email: z.string().email(),
  password: z.string().min(8, "Min 8 characters"),
});

type FormValues = z.infer<typeof schema>;

export default function SignUpPage() {
  const supabase = createClient();
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm<FormValues>({ resolver: zodResolver(schema) });

  const onSubmit = async (values: FormValues) => {
    setMessage(null); setError(null);
    const { error } = await supabase.auth.signUp({
      email: values.email,
      password: values.password,
      options: {
        emailRedirectTo: typeof window !== "undefined" ? `${window.location.origin}/auth/callback` : undefined,
        data: { full_name: values.full_name },
      },
    });
    if (error) { setError(error.message); return; }
    setMessage("Check your inbox to verify your email before signing in.");
  };

  return (
    <div className="mx-auto max-w-md p-6">
      <h1 className="text-2xl font-semibold mb-4">Create team leader account</h1>
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4 card p-4">
        <div>
          <label className="block text-sm mb-1">Full name of team leader</label>
          <input type="text" className="w-full rounded-lg border border-zinc-300 px-3 py-2 focus:outline-none focus:ring-2 focus:ring-zinc-200" {...register("full_name")} />
          {errors.full_name && <p className="text-sm text-red-600">{errors.full_name.message}</p>}
        </div>
        <div>
          <label className="block text-sm mb-1">Email</label>
          <input type="email" className="w-full rounded-lg border border-zinc-300 px-3 py-2 focus:outline-none focus:ring-2 focus:ring-zinc-200" {...register("email")} />
          {errors.email && <p className="text-sm text-red-600">{errors.email.message}</p>}
        </div>
        <div>
          <label className="block text-sm mb-1">Password</label>
          <input type="password" className="w-full rounded-lg border border-zinc-300 px-3 py-2 focus:outline-none focus:ring-2 focus:ring-zinc-200" {...register("password")} />
          {errors.password && <p className="text-sm text-red-600">{errors.password.message}</p>}
        </div>
        <button disabled={isSubmitting} className="w-full btn btn-primary disabled:opacity-60">Sign up</button>
      </form>
      {message && <p className="mt-3 text-green-700">{message}</p>}
      {error && <p className="mt-3 text-red-700">{error}</p>}
      <p className="mt-4 text-sm text-zinc-600">Already have an account? <Link className="underline" href="/auth/sign-in">Sign in</Link></p>
    </div>
  );
}
