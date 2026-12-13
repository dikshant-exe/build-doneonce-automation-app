import { NextResponse } from "next/server";
import { listMailbox } from "@/lib/store";

export const dynamic = "force-dynamic";

export async function GET() {
  const messages = await listMailbox();
  return NextResponse.json({ simulation: true, messages });
}
