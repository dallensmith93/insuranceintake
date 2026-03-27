import path from "node:path";
import fs from "node:fs";

const root = process.cwd();

export function getUploadRoot(): string {
  const dir = process.env.UPLOAD_DIR ?? path.join(root, "uploads");
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
  return dir;
}

export function claimUploadDir(claimId: string): string {
  const dir = path.join(getUploadRoot(), claimId);
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
  return dir;
}
