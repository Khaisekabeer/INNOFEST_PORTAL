import { cookies } from "next/headers";
import { createServerClient, type CookieOptions } from "@supabase/ssr";
import { SUPABASE_ANON_KEY, SUPABASE_URL } from "@/lib/config";

// For Server Components (pages/layouts) — read-only cookie access to avoid Next.js restriction
export function createServerSupabase() {
  return createServerClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
    cookies: {
      async get(name: string) {
        const store = await cookies();
        return store.get(name)?.value;
      },
      // No-ops in Server Components; mutation must happen in Route Handlers or Server Actions
      async set(_name: string, _value: string, _options: CookieOptions) {},
      async remove(_name: string, _options: CookieOptions) {},
    },
  });
}

// For Route Handlers where cookie mutation is allowed
export function createRouteHandlerSupabase() {
  return createServerClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
    cookies: {
      async get(name: string) {
        const store = await cookies();
        return store.get(name)?.value;
      },
      async set(name: string, value: string, options: CookieOptions) {
        const store = await cookies();
        store.set({ name, value, ...options });
      },
      async remove(name: string, _options: CookieOptions) {
        const store = await cookies();
        store.delete(name);
      },
    },
  });
}
