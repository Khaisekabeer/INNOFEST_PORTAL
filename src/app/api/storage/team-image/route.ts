import { createRouteHandlerSupabase } from "@/lib/supabase/server";
import { NextResponse } from "next/server";

export const runtime = "nodejs";

// Proxy to return a public URL image for a team, using stored path
export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const id = searchParams.get("id");
  if (!id) return new NextResponse("Missing id", { status: 400 });

  const supabase = createRouteHandlerSupabase();
  const { data: team, error } = await supabase
    .from("teams")
    .select("image_path")
    .eq("id", Number(id))
    .single();
  if (error || !team?.image_path) return new NextResponse("Not found", { status: 404 });

  const { data } = supabase.storage.from("team-images").getPublicUrl(team.image_path);
  return NextResponse.redirect(data.publicUrl);
}
