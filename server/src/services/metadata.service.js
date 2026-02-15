import fs from "fs/promises";
import path from "path";
import { fileURLToPath } from "url";
import crypto from "crypto";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const DATA_FILE = path.resolve(__dirname, "../../data/files.json");

let writeQueue = Promise.resolve();

async function readJsonSafe() {
  try {
    const raw = await fs.readFile(DATA_FILE, "utf8");
    const data = JSON.parse(raw);
    return Array.isArray(data) ? data : [];
  } catch (err) {
    if (err.code === "ENOENT") return [];
    throw err;
  }
}

async function atomicWriteJson(data) {
  const dir = path.dirname(DATA_FILE);
  await fs.mkdir(dir, { recursive: true });

  const tmp = `${DATA_FILE}.${process.pid}.${Date.now()}.tmp`;
  const json = JSON.stringify(data, null, 2);

  await fs.writeFile(tmp, json, "utf8");
  await fs.rename(tmp, DATA_FILE);
}

function enqueueWrite(fn) {
  writeQueue = writeQueue.then(fn, fn);
  return writeQueue;
}

export async function listFiles() {
  const files = await readJsonSafe();
  // newest first, stable even if uploadedAt missing
  return files.slice().sort((a, b) => {
    const ta = Date.parse(a.uploadedAt || 0) || 0;
    const tb = Date.parse(b.uploadedAt || 0) || 0;
    return tb - ta;
  });
}

export async function addFile(meta) {
  return enqueueWrite(async () => {
    const files = await readJsonSafe();

    const newFile = {
      id: crypto.randomUUID(),
      ...meta,
    };

    files.unshift(newFile);
    await atomicWriteJson(files);

    return newFile;
  });
}
