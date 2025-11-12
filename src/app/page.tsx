import { createServerSupabase } from "@/lib/supabase/server";
import Image from "next/image";
import { MotionSection, MotionArticle } from "@/components/MotionFade";

export default async function Home() {
  const supabase = createServerSupabase();
  const { data: teams, error } = await supabase
    .from("teams")
    .select("id,name,image_path")
    .eq("is_public", true)
    .order("created_at", { ascending: false });

  const dbMissing = !!error;

  return (
    <div className="space-y-10">
      <MotionSection className="card-gradient p-8 text-center">
        <h1 className="text-4xl font-semibold tracking-tight">Innofest 2025</h1>
        <p className="mt-2 text-zinc-600">Register your team, manage members and uploads, and access admin tools.</p>
        <div className="mt-6 flex justify-center gap-3">
          <a href="/auth/sign-up" className="btn btn-primary">Create team account</a>
          <a href="/auth/sign-in" className="btn btn-ghost">Sign in</a>
        </div>
      </MotionSection>

      {dbMissing && (
        <div className="rounded-xl border border-amber-300 bg-amber-50 text-amber-900 p-4">
          <p className="font-medium">Database not initialized.</p>
          <p className="text-sm">Run supabase.sql in your Supabase SQL Editor, then refresh this page.</p>
        </div>
      )}

      {!dbMissing && (
        <section className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-xl font-semibold">Registered teams</h2>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-6">
            {teams?.map((t) => (
              <MotionArticle key={t.id} className="card p-4">
                <div className="aspect-video w-full overflow-hidden rounded bg-zinc-100 mb-3">
                  {t.image_path ? (
                    <Image src={`/api/storage/team-image?id=${t.id}`} alt={t.name} width={640} height={360} className="w-full h-full object-cover" />
                  ) : (
                    <div className="w-full h-full grid place-items-center text-sm text-zinc-500">No image</div>
                  )}
                </div>
                <h3 className="font-medium text-lg">{t.name}</h3>
              </MotionArticle>
            ))}
            {!teams?.length && (
              <p className="col-span-full text-center text-zinc-500">No teams yet.</p>
            )}
          </div>
        </section>
      )}
    </div>
  );
}
