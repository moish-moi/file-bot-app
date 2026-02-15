import TelegramBot from "node-telegram-bot-api";
import dotenv from "dotenv";

import {
  getTelegramFilePath,
  buildTelegramDownloadUrl,
} from "../services/telegram.service.js";
import { downloadToUploads } from "../services/storage.service.js";
import { addFile, existsByDedupKey } from "../services/metadata.service.js";

dotenv.config();

const token = process.env.TELEGRAM_BOT_TOKEN;

if (!token) {
  throw new Error("TELEGRAM_BOT_TOKEN is missing in .env");
}

const bot = new TelegramBot(token, { polling: true });

function getSenderName(msg) {
  const u = msg.from;
  if (!u) return null;
  const full = [u.first_name, u.last_name].filter(Boolean).join(" ").trim();
  return full || u.username || null;
}

bot.on("message", async (msg) => {
  try {
    // 1) detect fileId + meta
    let fileId = null;
    let dedupKey = null; // NEW: Telegram file_unique_id
    let type = "file";
    let originalName = null;
    let fallbackExt = "";

    if (msg.photo && msg.photo.length > 0) {
      const best = msg.photo[msg.photo.length - 1];
      fileId = best.file_id;
      dedupKey = best.file_unique_id || null;

      type = "image";
      originalName = "photo.jpg";
      fallbackExt = ".jpg";
    } else if (msg.document) {
      fileId = msg.document.file_id;
      dedupKey = msg.document.file_unique_id || null;

      originalName = msg.document.file_name || "file";
      const mime = msg.document.mime_type || "";
      const lower = (originalName || "").toLowerCase();

      if (mime.includes("pdf") || lower.endsWith(".pdf")) {
        type = "pdf";
        fallbackExt = ".pdf";
      } else {
        type = "file";
        fallbackExt = "";
      }
    } else {
      // not a file message
      if (msg.text) {
        console.log("Incoming message:", msg.text);
      }
      return;
    }

    // 1.5) Dedup check BEFORE downloading (best-effort)
    if (dedupKey && (await existsByDedupKey(dedupKey))) {
      await bot.sendMessage(msg.chat.id, "Already saved ✅");
      return;
    }

    // 2) telegram file url
    const filePath = await getTelegramFilePath(fileId);
    const downloadUrl = buildTelegramDownloadUrl(filePath);

    // 3) download to uploads
    const { storedName } = await downloadToUploads({
      url: downloadUrl,
      originalName,
      fallbackExt,
    });

    // 4) save metadata
    const meta = {
      type,
      originalName,
      storedName,
      senderName: getSenderName(msg),
      uploadedAt: new Date().toISOString(),
      url: `/uploads/${storedName}`,
      dedupKey, // NEW
    };

    await addFile(meta);

    // 5) reply
    await bot.sendMessage(msg.chat.id, "Saved ✅");
  } catch (err) {
    console.error("Failed to process message:", err);
    try {
      await bot.sendMessage(msg.chat.id, "Failed ❌");
    } catch {}
  }
});

console.log("Telegram bot polling started");

export default bot;
