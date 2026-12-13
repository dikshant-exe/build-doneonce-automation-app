/** Minimal single-page PDF writer (Helvetica) — no dependencies, deterministic output. */

function escapeText(s: string): string {
  return s
    .replace(/\\/g, "\\\\")
    .replace(/\(/g, "\\(")
    .replace(/\)/g, "\\)")
    .replace(/[^\x20-\x7E]/g, (c) => (c === "£" ? "GBP" : "?"));
}

export function buildPdf(lines: { text: string; size?: number; gap?: number }[]): Buffer {
  const contentLines: string[] = ["BT", "/F1 11 Tf", "16 TL", "56 780 Td"];
  for (const l of lines) {
    contentLines.push(`/${l.size ? "F1" : "F1"} ${l.size ?? 11} Tf`);
    contentLines.push(`(${escapeText(l.text)}) Tj`);
    contentLines.push(`0 -${l.gap ?? 16} Td`);
  }
  contentLines.push("ET");
  const content = contentLines.join("\n");

  const objects = [
    "<< /Type /Catalog /Pages 2 0 R >>",
    "<< /Type /Pages /Kids [3 0 R] /Count 1 >>",
    "<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 5 0 R >> >> /Contents 4 0 R >>",
    `<< /Length ${Buffer.byteLength(content, "latin1")} >>\nstream\n${content}\nendstream`,
    "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>",
  ];

  let out = "%PDF-1.4\n";
  const offsets: number[] = [];
  objects.forEach((body, i) => {
    offsets.push(Buffer.byteLength(out, "latin1"));
    out += `${i + 1} 0 obj\n${body}\nendobj\n`;
  });
  const xref = Buffer.byteLength(out, "latin1");
  out += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`;
  for (const off of offsets) out += `${String(off).padStart(10, "0")} 00000 n \n`;
  out += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF`;
  return Buffer.from(out, "latin1");
}
