import { NextResponse } from "next/server";
import { createRouteHandlerSupabase } from "@/lib/supabase/server";

export async function GET(request: Request) {
  const supabase = createRouteHandlerSupabase();
  await supabase.auth.signOut();
  const { origin } = new URL(request.url);
  return NextResponse.redirect(`${origin}/`);
}
