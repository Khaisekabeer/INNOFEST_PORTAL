import { NextResponse } from "next/server";
import { createRouteHandlerSupabase } from "@/lib/supabase/server";

export const runtime = "nodejs";

export async function POST(request: Request) {
  const supabase = createRouteHandlerSupabase();
  const form = await request.formData();
  const teamId = Number(form.get("teamId"));
  const room = String(form.get("room") || "");

  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const { data: profile } = await supabase.from("profiles").select("role").eq("id", user.id).single();
  if (profile?.role !== "admin") return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const { error } = await supabase.from("room_allocations").upsert({ team_id: teamId, room_number: room });
  if (error) return NextResponse.json({ error: error.message }, { status: 400 });
  return NextResponse.redirect(new URL("/admin", request.url));
}
