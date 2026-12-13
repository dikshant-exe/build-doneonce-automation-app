import { rmSync } from "node:fs";
import { NextResponse } from "next/server";
import { listUserFiles, saveUserFile, userFile } from "@/lib/files";
import { jsonError, messageOf } from "@/lib/api";

export const dynamic = "force-dynamic";

const MAX = 15 * 1024 * 1024;

export async function GET() {
  return NextResponse.json({ files: listUserFiles() });
}

export async function POST(req: Request) {
  if (Number(req.headers.get("content-length") ?? 0) > 3 * MAX) return jsonError("Those files are too large.", 413);
  try {
    const form = await req.formData();
    const files = form.getAll("file").filter((f): f is File => typeof f !== "string");
    if (!files.length) return jsonError("Choose a file.");
    const saved: string[] = [];
    for (const file of files) {
      if (file.size > MAX) return jsonError(`${file.name} is over 15 MB.`, 413);
      saved.push(saveUserFile(file.name, new Uint8Array(await file.arrayBuffer())));
    }
    return NextResponse.json({ saved, files: listUserFiles() });
  } catch (err) {
    return jsonError(messageOf(err));
  }
}

export async function DELETE(req: Request) {
  const path = userFile(new URL(req.url).searchParams.get("name") ?? "");
  if (path) rmSync(path);
  return NextResponse.json({ files: listUserFiles() });
}
