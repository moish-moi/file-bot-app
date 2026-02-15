import fs from "fs";
import fsp from "fs/promises";
import path from "path";
import { fileURLToPath } from "url";
import crypto from "crypto";
import { pipeline } from "stream/promises";
import { Readable } from "stream";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const UPLOADS_DIR = path.resolve(__dirname, "../../uploads");

function safeExtFromName(name) {
  const ext = path.extname(name || "").toLowerCase();
  // keep it conservative
  if (!ext) return "";
  if (ext.length > 10) return "";
  return ext.replace(/[^a-z0-9.]/g, "");
}

export async function downloadToUploads({ url, originalName, fallbackExt = "" }) {
  await fsp.mkdir(UPLOADS_DIR, { recursive: true });

  const ext = safeExtFromName(originalName) || fallbackExt || "";
  const storedName = `${Date.now()}-${crypto.randomBytes(6).toString("hex")}${ext}`;
  const finalPath = path.join(UPLOADS_DIR, storedName);
  const tmpPath = `${finalPath}.part`;

  const res = await fetch(url);

  if (!res.ok || !res.body) {
    throw new Error(`Download failed: ${res.status}`);
  }

  try {
    const nodeStream = Readable.fromWeb(res.body);
    await pipeline(nodeStream, fs.createWriteStream(tmpPath));
    await fsp.rename(tmpPath, finalPath);
    return { storedName };
  } catch (err) {
    // cleanup partial
    try {
      await fsp.unlink(tmpPath);
    } catch {}
    throw err;
  }
}
