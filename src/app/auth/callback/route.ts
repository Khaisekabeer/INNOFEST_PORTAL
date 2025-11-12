import { NextResponse } from "next/server";
import { createRouteHandlerSupabase } from "@/lib/supabase/server";

export async function GET(request: Request) {
  const { searchParams, origin } = new URL(request.url);
  const code = searchParams.get("code");
  let dest = "/dashboard";
  const supabase = createRouteHandlerSupabase();
  if (code) {
    await supabase.auth.exchangeCodeForSession(code);
  }
  const { data: { user } } = await supabase.auth.getUser();
  if (user) {
    const { data: profile } = await supabase.from("profiles").select("role").eq("id", user.id).maybeSingle();
    if (profile?.role === "admin") dest = "/admin";
  }
  return NextResponse.redirect(`${origin}${dest}`);
}
