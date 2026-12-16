import { NextResponse } from "next/server";
import { ZodError } from "zod";
import { publicSettings, saveDoNotEmail, saveLimits, saveMcpScopes, saveSettings } from "@/lib/settings";
import { mailSettings, transportFor } from "@/lib/email/smtp";
import { jsonError, messageOf, readJson } from "@/lib/api";

export const dynamic = "force-dynamic";

export async function GET() {
  return NextResponse.json(publicSettings());
}

export async function POST(req: Request) {
  const body = (await readJson(req).catch(() => null)) as { action?: string; smtp?: unknown; ai?: unknown } | null;
  if (!body) return jsonError("Invalid JSON body");
  try {
    if (body.action === "test-email") {
      await transportFor(mailSettings()).verify(); // signs in; sends nothing
      return NextResponse.json({ ok: true });
    }
    if (body.action === "send-test") {
      // Only ever to your own address, and only when you press the button.
      const s = mailSettings();
      await transportFor(s).sendMail({
        from: s.fromName ? { name: s.fromName.replace(/[\r\n]/g, " "), address: s.fromAddress } : s.fromAddress,
        to: s.fromAddress,
        subject: "Dohoro test email",
        text: "If you can read this, Dohoro can send email from your account.",
      });
      return NextResponse.json({ ok: true });
    }
    if (body.action === "limits") saveLimits((body as { limits?: unknown }).limits);
    else if (body.action === "mcp") saveMcpScopes((body as { mcp?: unknown }).mcp);
    else if (typeof (body as { doNotEmail?: unknown }).doNotEmail === "string") saveDoNotEmail((body as { doNotEmail: string }).doNotEmail);
    else saveSettings(body);
    return NextResponse.json(publicSettings());
  } catch (err) {
    if (err instanceof ZodError) return jsonError(`Check the ${err.issues[0]?.path.join(".") || "values"}: ${err.issues[0]?.message}`);
    return jsonError(messageOf(err));
  }
}
