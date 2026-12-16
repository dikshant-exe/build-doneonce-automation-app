import { extname } from "node:path";

/** Files a workflow may never save: things a computer can run or install. */
const BLOCKED = new Set([
  ".exe", ".msi", ".bat", ".cmd", ".com", ".scr", ".pif", ".ps1", ".psm1", ".vbs", ".vbe", ".js", ".jse", ".wsf", ".wsh", ".hta", ".jar",
  ".dll", ".sys", ".lnk", ".reg", ".cpl", ".msp", ".app", ".command", ".dmg", ".pkg", ".sh", ".run", ".bin", ".appimage", ".deb", ".rpm", ".apk",
]);

export const maxDownloadBytes = () => {
  const mb = Number(process.env.DONEONCE_MAX_DOWNLOAD_MB);
  return (Number.isFinite(mb) && mb > 0 ? mb : 50) * 1024 * 1024;
};

/** A plain-language reason, or null if the file name is fine to save. */
export function blockedDownload(name: string): string | null {
  const lower = name.toLowerCase();
  // Every extension counts, so "report.pdf.exe" and "archive.exe.txt" are both caught.
  const parts = lower.split(".").slice(1).map((p) => `.${p}`);
  const hit = parts.find((p) => BLOCKED.has(p)) ?? (BLOCKED.has(extname(lower)) ? extname(lower) : undefined);
  return hit ? `Dohoro does not save ${hit} files, because they can run or install software.` : null;
}
