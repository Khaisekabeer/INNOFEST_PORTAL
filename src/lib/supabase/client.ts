"use client";

import { createBrowserClient } from "@supabase/ssr";
import { SUPABASE_ANON_KEY, SUPABASE_URL } from "@/lib/config";

export function createClient() {
  if (!SUPABASE_URL || !SUPABASE_ANON_KEY) {
    console.warn("Supabase env not set. Fill SUPABASE_URL and SUPABASE_ANON_KEY in .env.local");
  }
  return createBrowserClient(SUPABASE_URL, SUPABASE_ANON_KEY);
}
