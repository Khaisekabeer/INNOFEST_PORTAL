import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";

export const runtime = "nodejs";

export async function POST(request: Request) {
  const url = process.env.SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL || "";
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY || "";
  if (!url || !serviceKey) {
    return NextResponse.json({ error: "Service role key not configured" }, { status: 500 });
  }
  const admin = createClient(url, serviceKey);

  const form = await request.formData();
  const email = String(form.get("email") || "");
  const redirectTo = String(form.get("redirectTo") || "");
  if (!email) return NextResponse.json({ error: "Missing email" }, { status: 400 });

  const { data, error } = await admin.auth.admin.generateLink({ type: "recovery", email, options: { redirectTo: redirectTo || undefined } });
  if (error) return NextResponse.json({ error: error.message }, { status: 400 });

  // If Supabase SMTP is configured, an email is already sent. Also return link so admin can copy if needed
  return NextResponse.json({ ok: true, action_link: data?.properties?.action_link || null });
}
