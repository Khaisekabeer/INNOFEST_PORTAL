import { createServerSupabase } from "@/lib/supabase/server";
import { redirect } from "next/navigation";
import AdminClient from "./client";

export default async function AdminPage() {
  const supabase = createServerSupabase();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/auth/sign-in");

  const { data: profile } = await supabase.from("profiles").select("role").eq("id", user.id).single();
  if (profile?.role !== "admin") redirect("/");

  const { data: teams } = await supabase
    .from("teams")
    .select("id,name,description,image_path,ppt_path, team_members(id,full_name,email), room_allocations(room_number)")
    .order("created_at", { ascending: false });

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold">Admin Dashboard</h1>
        <p className="text-sm text-zinc-600">Logged in as {user.email}</p>
      </div>
      <AdminClient teams={teams || []} />
    </div>
  );
}
