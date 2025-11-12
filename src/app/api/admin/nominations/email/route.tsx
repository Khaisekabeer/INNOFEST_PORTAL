import { NextResponse } from "next/server";
import { sendEmail } from "@/lib/mailer/resend";
import { createRouteHandlerSupabase } from "@/lib/supabase/server";

export const runtime = "nodejs";

export async function POST(request: Request) {
  const supabase = createRouteHandlerSupabase();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const { data: profile } = await supabase.from("profiles").select("role").eq("id", user.id).maybeSingle();
  if (profile?.role !== "admin") return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const form = await request.formData();
  const email = String(form.get("email") || "");
  const teamId = Number(form.get("teamId"));
  const format = String(form.get("format") || "pdf"); // 'pdf' | 'docx'
  if (!email || !teamId) return NextResponse.json({ error: "Missing params" }, { status: 400 });

  // Fetch team details
  const { data: team, error } = await supabase
    .from("teams")
    .select("id,name, team_members(id,full_name,email), room_allocations(room_number)")
    .eq("id", teamId)
    .single();
  if (error) return NextResponse.json({ error: error.message }, { status: 400 });

  // Generate attachment
  let filename = `nomination-team-${teamId}.${format}`;
  let contentType = format === 'docx' ?
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document' :
    'application/pdf';

  let buffer: Buffer;
  if (format === 'docx') {
    const { Document, Packer, Paragraph, HeadingLevel, TextRun } = await import('docx');
    const doc = new Document({
      sections: [{
        children: [
          new Paragraph({ text: "INNOFEST 2025", heading: HeadingLevel.HEADING_1 }),
          new Paragraph({ text: "Nomination Letter", heading: HeadingLevel.HEADING_2 }),
          new Paragraph({ text: " " }),
          new Paragraph({ text: `Team: ${team.name}` }),
          new Paragraph({ text: `Room: ${team.room_allocations?.[0]?.room_number ?? "TBD"}` }),
          new Paragraph({ text: "Members:" }),
          ...((team.team_members || []).map((m: any) => new Paragraph({ children: [ new TextRun({ text: `- ${m.full_name}${m.email ? ` (${m.email})` : ""}` }) ] }))),
        ]
      }]
    });
    buffer = await Packer.toBuffer(doc);
  } else {
    const { pdf, Document, Page, Text, StyleSheet } = await import('@react-pdf/renderer');
    const styles = StyleSheet.create({ page: { padding: 40, fontSize: 12 } });
    const Letter = (
      <Document>
        <Page size="A4" style={styles.page}>
          <Text>Innofest 2025 Nomination Letter</Text>
          <Text>Team: {team.name}</Text>
          <Text>Room: {team.room_allocations?.[0]?.room_number ?? 'TBD'}</Text>
          <Text>Members:</Text>
          {(team.team_members || []).map((m: any) => (
            <Text key={m.id}>- {m.full_name}{m.email ? ` (${m.email})` : ''}</Text>
          ))}
        </Page>
      </Document>
    );
    const instance: any = pdf(Letter);
    if (typeof instance.toBuffer === 'function') {
      const out = await instance.toBuffer();
      buffer = Buffer.isBuffer(out) ? out : Buffer.from(out);
    } else if (typeof instance.toBlob === 'function') {
      const blob: Blob = await instance.toBlob();
      const arr = new Uint8Array(await blob.arrayBuffer());
      buffer = Buffer.from(arr);
    } else if (typeof instance.toString === 'function') {
      const str: string = await instance.toString();
      buffer = Buffer.from(str);
    } else {
      throw new Error('Unable to generate PDF buffer');
    }
  }

  try {
    await sendEmail(email, `Nomination Letter - ${team.name}`, `Please find attached the nomination letter for ${team.name}.`, [
      { filename, content: buffer, contentType }
    ]);
  } catch (e: any) {
    return NextResponse.json({ error: e?.message || 'Email failed' }, { status: 500 });
  }

  return NextResponse.json({ ok: true });
}
