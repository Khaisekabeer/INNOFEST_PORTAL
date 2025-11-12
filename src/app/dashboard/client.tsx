"use client";

import { createClient } from "@/lib/supabase/client";
import { useMemo, useState } from "react";
import { toast } from "sonner";

type Member = { id?: number; full_name: string; email?: string | null };

type Team = {
  id: number;
  name: string;
  description?: string | null;
  image_path?: string | null;
  ppt_path?: string | null;
  team_members?: Member[];
  room_allocations?: { room_number?: string | null }[];
};

export default function DashboardClient({ initialTeam }: { initialTeam: Team | null }) {
  const supabase = useMemo(() => createClient(), []);
  const [team, setTeam] = useState<Team | null>(initialTeam);
  const [creating, setCreating] = useState(false);
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");

  const createTeam = async () => {
    setCreating(true);
    const { data: auth } = await supabase.auth.getUser();
    if (!auth?.user) { setCreating(false); return alert("Please sign in again."); }
    const { data, error } = await supabase
      .from("teams")
      .insert({ name, description, is_public: true, leader_id: auth.user.id })
      .select("id,name,description")
      .single();
    setCreating(false);
    if (error) { toast.error(error.message); return; }
    toast.success("Team created");
    setTeam(data as Team);
  };

  const addMember = async (full_name: string, email?: string) => {
    if (!team) return;
    const { data, error } = await supabase
      .from("team_members")
      .insert({ team_id: team.id, full_name, email })
      .select("id,full_name,email")
      .single();
    if (error) { toast.error(error.message); return; }
    toast.success("Member added");
    setTeam({ ...team, team_members: [...(team.team_members || []), data as Member] });
  };

  const uploadImage = async (file: File) => {
    if (!team) return;
    if (!file.type.startsWith("image/")) return alert("Please select an image file.");
    if (file.size > 5 * 1024 * 1024) return alert("Max image size is 5MB.");
    const path = `team-${team.id}/${Date.now()}-${file.name}`;
    const { error } = await supabase.storage.from("team-images").upload(path, file, { upsert: true, cacheControl: "3600", contentType: file.type });
    if (error) { toast.error(error.message); return; }
    const { error: upErr } = await supabase.from("teams").update({ image_path: path }).eq("id", team.id);
    if (upErr) { toast.error(upErr.message); return; }
    toast.success("Image uploaded");
    setTeam({ ...team, image_path: path });
  };

  const uploadPPT = async (file: File) => {
    if (!team) return;
    const allowed = ["application/pdf", "application/vnd.ms-powerpoint", "application/vnd.openxmlformats-officedocument.presentationml.presentation"];
    if (!allowed.includes(file.type)) return alert("Please upload a PDF or PPT/PPTX file.");
    if (file.size > 20 * 1024 * 1024) return alert("Max PPT size is 20MB.");
    const path = `team-${team.id}/${Date.now()}-${file.name}`;
    const { error } = await supabase.storage.from("team-ppts").upload(path, file, { upsert: true, cacheControl: "3600", contentType: file.type });
    if (error) { toast.error(error.message); return; }
    const { error: upErr } = await supabase.from("teams").update({ ppt_path: path }).eq("id", team.id);
    if (upErr) { toast.error(upErr.message); return; }
    toast.success("Presentation uploaded");
    setTeam({ ...team, ppt_path: path });
  };

  if (!team) {
    return (
      <div className="max-w-lg space-y-4">
        <p className="text-zinc-600 dark:text-zinc-400">Create your team to begin.</p>
        <input value={name} onChange={(e) => setName(e.target.value)} placeholder="Team name" className="w-full border rounded px-3 py-2" />
        <textarea value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Short description" className="w-full border rounded px-3 py-2" />
        <button disabled={!name || creating} onClick={createTeam} className="bg-black text-white rounded px-4 py-2 disabled:opacity-60">Create team</button>
      </div>
    );
  }

  return (
    <div className="grid gap-8 md:grid-cols-2">
      <section className="space-y-4 card p-4">
        <h2 className="text-lg font-semibold">Team details</h2>
        <p className="text-sm text-zinc-600">{team.description || "No description"}</p>
        <div className="space-y-2">
          <label className="block text-sm font-medium">Team image</label>
          <input type="file" accept="image/*" onChange={(e) => e.target.files?.[0] && uploadImage(e.target.files[0])} className="block w-full text-sm" />
          {team.image_path && (
            <div className="space-y-1">
              <p className="text-xs text-zinc-500">Uploaded: {team.image_path}</p>
              <img src={createClient().storage.from("team-images").getPublicUrl(team.image_path).data.publicUrl} alt="Team" className="mt-1 w-full max-w-sm rounded-lg border" />
            </div>
          )}
        </div>
        <div className="space-y-2">
          <label className="block text-sm font-medium">Upload PPT</label>
          <input type="file" accept=".ppt,.pptx,.pdf" onChange={(e) => e.target.files?.[0] && uploadPPT(e.target.files[0])} className="block w-full text-sm" />
          {team.ppt_path && <p className="text-xs text-zinc-500">Uploaded: {team.ppt_path}</p>}
        </div>
      </section>

      <section className="space-y-4 card p-4">
        <h2 className="text-lg font-semibold">Team members</h2>
        <MemberForm onAdd={addMember} />
        <ul className="space-y-2">
          {(team.team_members || []).map((m) => (
            <li key={m.id} className="border rounded-lg px-3 py-2 flex items-center justify-between">
              <div>
                <p className="font-medium">{m.full_name}</p>
                {m.email && <p className="text-sm text-zinc-500">{m.email}</p>}
              </div>
            </li>
          ))}
        </ul>
      </section>

    </div>
  );
}

function MemberForm({ onAdd }: { onAdd: (full_name: string, email?: string) => void }) {
  const [full_name, setFullName] = useState("");
  const [email, setEmail] = useState("");
  return (
    <div className="flex flex-col gap-2 sm:flex-row">
      <input value={full_name} onChange={(e) => setFullName(e.target.value)} placeholder="Full name" className="flex-1 rounded-lg border border-zinc-300 px-3 py-2 focus:outline-none focus:ring-2 focus:ring-zinc-200" />
      <input value={email} onChange={(e) => setEmail(e.target.value)} placeholder="Email (optional)" className="flex-1 rounded-lg border border-zinc-300 px-3 py-2 focus:outline-none focus:ring-2 focus:ring-zinc-200" />
      <button disabled={!full_name} onClick={() => onAdd(full_name, email || undefined)} className="btn btn-primary disabled:opacity-60">Add</button>
    </div>
  );
}

