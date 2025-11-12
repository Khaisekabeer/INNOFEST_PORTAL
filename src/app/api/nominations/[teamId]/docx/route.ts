import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";
import { createRouteHandlerSupabase } from "@/lib/supabase/server";
import { Document, Packer, Paragraph, HeadingLevel, TextRun } from "docx";

export const runtime = "nodejs";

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

  const doc = new Document({
    sections: [
      {
        children: [
          new Paragraph({ text: "INNOFEST 2025", heading: HeadingLevel.HEADING_1 }),
          new Paragraph({ text: "Nomination Letter", heading: HeadingLevel.HEADING_2 }),
          new Paragraph({ text: " " }),
          new Paragraph({ text: `Dear Sir/Madam,` }),
          new Paragraph({ text: `This is to nominate the following team for participation in Innofest 2025.` }),
          new Paragraph({ text: `Team: ${team.name}` }),
          new Paragraph({ text: `Room: ${team.room_allocations?.[0]?.room_number ?? "TBD"}` }),
          new Paragraph({ text: "Members:", spacing: { before: 200, after: 100 } }),
          ...((team.team_members || []).map((m: any) =>
            new Paragraph({ children: [ new TextRun({ text: `- ${m.full_name}${m.email ? ` (${m.email})` : ""}` }) ] })
          )),
          new Paragraph({ text: " " }),
          new Paragraph({ text: "Kind regards," }),
          new Paragraph({ text: "Innofest Committee" }),
        ],
      },
    ],
  });

  const buffer = await Packer.toBuffer(doc);
  const uint8 = new Uint8Array(buffer);
  return new NextResponse(uint8, {
    status: 200,
    headers: {
      "Content-Type": "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
      "Content-Disposition": `inline; filename=nomination-team-${id}.docx`,
    },
  });
}
