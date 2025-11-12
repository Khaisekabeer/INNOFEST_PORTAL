import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";
import { createRouteHandlerSupabase } from "@/lib/supabase/server";
import { Document, Page, Text, View, StyleSheet, renderToStream } from "@react-pdf/renderer";

export const runtime = "nodejs";

type Member = { id: number; full_name: string; email: string | null };
type TeamDto = { id: number; name: string; team_members?: Member[]; room_allocations?: { room_number: string | null }[] };

function Letter({ team }: { team: TeamDto }) {
  const styles = StyleSheet.create({
    page: { padding: 40, fontSize: 12 },
    title: { fontSize: 18, marginBottom: 10 },
    section: { marginTop: 12 },
  });
  return (
    <Document>
      <Page size="A4" style={styles.page}>
        <Text style={styles.title}>Innofest 2025 Nomination Letter</Text>
        <View style={styles.section}>
          <Text>Team: {team.name}</Text>
          {team.room_allocations?.[0]?.room_number && (
            <Text>Room: {team.room_allocations[0].room_number}</Text>
          )}
        </View>
        <View style={styles.section}>
          <Text>Members:</Text>
          {(team.team_members || []).map((m: Member) => (
            <Text key={m.id}>- {m.full_name}{m.email ? ` (${m.email})` : ""}</Text>
          ))}
        </View>
      </Page>
    </Document>
  );
}

export async function GET(_req: NextRequest, ctx: { params: Promise<{ teamId: string }> }) {
  const { teamId } = await ctx.params;
  const id = Number(teamId);
  const supabase = createRouteHandlerSupabase();
  const { data: team, error } = await supabase
    .from("teams")
    .select("id,name, team_members(id,full_name,email), room_allocations(room_number)")
    .eq("id", id)
    .single();
  if (error) return NextResponse.json({ error: error.message }, { status: 400 });

  const doc = <Letter team={team} />;
  const stream = await renderToStream(doc);

  return new Response(stream as unknown as ReadableStream<Uint8Array>, {
    status: 200,
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `inline; filename=nomination-team-${id}.pdf`,
    },
  });
}
