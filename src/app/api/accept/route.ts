import { NextResponse } from "next/server";
import { acceptTerms, termsAccepted } from "@/lib/settings";

export const dynamic = "force-dynamic";

export const GET = () => NextResponse.json({ accepted: termsAccepted() });

export function POST() {
  acceptTerms();
  return NextResponse.json({ accepted: true });
}
