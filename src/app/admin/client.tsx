"use client";

import React from "react";
import Link from "next/link";
import { useMemo, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { toast } from "sonner";

type Team = {
  id: number;
  name: string;
  description?: string | null;
  image_path?: string | null;
  ppt_path?: string | null;
  team_members?: Array<{ id: number; full_name: string; email?: string | null }>;
  room_allocations?: Array<{ room_number: string }>;
};

export default function AdminClient({ teams: initial }: { teams: Team[] }) {
  const supabase = useMemo(() => createClient(), []);
  const [teams, setTeams] = useState<Team[]>(initial);

  const setRoom = async (teamId: number, room: string) => {
    const form = new FormData();
    form.append("teamId", String(teamId));
    form.append("room", room);
    const res = await fetch("/api/admin/room", { method: "POST", body: form });
    if (!res.ok) {
      toast.error("Failed to save room");
      return;
    }
    toast.success("Room saved");
    setTeams((prev) => prev.map((t) => (t.id === teamId ? { ...t, room_allocations: [{ room_number: room }] } : t)));
  };

  const getPptUrl = async (pptPath?: string | null) => {
    if (!pptPath) return null;
    const { data } = await supabase.storage.from("team-ppts").createSignedUrl(pptPath, 60 * 60);
    return data?.signedUrl || null;
  };

  return (
    <div className="space-y-6">
      <section className="card p-4 flex items-center gap-3">
        <input
          id="reset-email"
          placeholder="User email for password reset"
          className="flex-1 rounded-lg border border-zinc-300 px-3 py-2 focus:outline-none focus:ring-2 focus:ring-zinc-200"
        />
        <button
          className="btn btn-primary"
          onClick={async () => {
            const input = document.getElementById("reset-email") as HTMLInputElement;
            const email = input?.value.trim();
            if (!email) {
              toast.error("Enter an email");
              return;
            }
            const form = new FormData();
            form.append("email", email);
            form.append("redirectTo", `${window.location.origin}/auth/callback`);
            const res = await fetch("/api/admin/users/reset-password", { method: "POST", body: form });
            const data = await res.json().catch(() => ({}));
            if (res.ok) toast.success("Password reset email triggered");
            else toast.error(data?.error || "Failed");
          }}
        >
          Reset password
        </button>
      </section>

      <div className="grid gap-4">
        {teams.map((t) => {
          const publicImageUrl = t.image_path
            ? supabase.storage.from("team-images").getPublicUrl(t.image_path).data.publicUrl
            : null;
          return (
            <article key={t.id} className="card p-4">
              <div className="flex items-center justify-between">
                <h2 className="font-medium text-lg">{t.name}</h2>
                <div className="flex items-center gap-3 text-sm">
                  <Link href={`/api/nominations/${t.id}/pdf`} className="underline">
                    PDF
                  </Link>
                  <Link href={`/api/nominations/${t.id}/docx`} className="underline">
                    DOCX
                  </Link>
                  <button
                    className="underline"
                    onClick={async () => {
                      const email = prompt("Send letter to email:");
                      if (!email) return;
                      const form = new FormData();
                      form.append("teamId", String(t.id));
                      form.append("email", email);
                      form.append("format", "docx");
                      const res = await fetch("/api/admin/nominations/email", { method: "POST", body: form });
                      if (res.ok) toast.success("Letter sent");
                      else toast.error("Failed to send");
                    }}
                  >
                    Email DOCX
                  </button>
                </div>
              </div>
              {t.description ? (
                <p className="text-sm text-zinc-600 mt-1">{t.description}</p>
              ) : null}

              <div className="mt-3 grid md:grid-cols-2 gap-4">
                <div>
                  <p className="font-medium text-sm">Members</p>
                  <ul className="text-sm list-disc pl-5">
                    {(t.team_members || []).map((m) => (
                      <li key={m.id}>
                        {m.full_name}
                        {m.email ? ` (${m.email})` : ""}
                      </li>
                    ))}
                  </ul>
                </div>
                <div>
                  <p className="font-medium text-sm">Assets</p>
                  <ul className="text-sm list-disc pl-5">
                    <li>
                      Team image: {publicImageUrl ? (
                        <Link className="underline" href={publicImageUrl}>
                          View
                        </Link>
                      ) : (
                        <span>&mdash;</span>
                      )}
                    </li>
                    <li>
                      PPT/PDF: {t.ppt_path ? (
                        <button
                          className="underline"
                          onClick={async () => {
                            const url = await getPptUrl(t.ppt_path);
                            if (url) window.open(url, "_blank");
                            else toast.error("Failed to get signed URL");
                          }}
                        >
                          Open
                        </button>
                      ) : (
                        <span>&mdash;</span>
                      )}
                    </li>
                  </ul>
                </div>
              </div>

              <div className="mt-3 flex items-center gap-2">
                <input
                  defaultValue={t.room_allocations?.[0]?.room_number || ""}
                  placeholder="Room number"
                  className="rounded-lg border border-zinc-300 px-3 py-2 focus:outline-none focus:ring-2 focus:ring-zinc-200"
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      setRoom(t.id, (e.target as HTMLInputElement).value);
                    }
                  }}
                />
                <button
                  className="btn btn-primary"
                  onClick={(e) => {
                    const input = e.currentTarget.previousSibling as HTMLInputElement;
                    setRoom(t.id, input.value);
                  }}
                >
                  Save room
                </button>
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
}
