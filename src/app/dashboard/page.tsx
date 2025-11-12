import { redirect } from "next/navigation";
import { createServerSupabase } from "@/lib/supabase/server";
import DashboardClient from "./client";

export default async function DashboardPage() {
  const supabase = createServerSupabase();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/auth/sign-in");

  const { data: team } = await supabase
    .from("teams")
    .select("id,name,description,image_path,ppt_path, team_members(id,full_name,email), room_allocations(room_number)")
    .eq("leader_id", user!.id)
    .maybeSingle();

  const { data: profile } = await supabase.from("profiles").select("full_name").eq("id", user.id).maybeSingle();

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-semibold">Team Dashboard</h1>
      <p className="text-sm text-zinc-600">Leader: {profile?.full_name || user.email}</p>
      <p className="text-sm text-zinc-600">{team?.room_allocations?.[0]?.room_number ? `Room: ${team.room_allocations[0].room_number}` : 'Room allocation pending by Admin'}</p>
      <DashboardClient initialTeam={team ?? null} />
    </div>
  );
}
