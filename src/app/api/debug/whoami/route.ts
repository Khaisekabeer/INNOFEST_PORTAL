import { NextResponse } from "next/server";
import { createRouteHandlerSupabase } from "@/lib/supabase/server";

export async function GET() {
  const supabase = createRouteHandlerSupabase();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ authenticated: false });
  const { data: profile } = await supabase.from("profiles").select("role").eq("id", user.id).maybeSingle();
  return NextResponse.json({ authenticated: true, user: { id: user.id, email: user.email }, role: profile?.role ?? null });
}
