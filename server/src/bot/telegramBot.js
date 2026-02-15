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

/**
 * Minimal onboarding state per chatId (in-memory only)
 * NEW -> ASKED_NAME -> READY
 */
const OnboardingState = {
  NEW: "NEW",
  ASKED_NAME: "ASKED_NAME",
  READY: "READY",
};

const chatState = new Map(); // chatId -> { state: string, name: string | null }

function getChatEntry(chatId) {
  let entry = chatState.get(chatId);
  if (!entry) {
    entry = { state: OnboardingState.NEW, name: null };
    chatState.set(chatId, entry);
  }
  return entry;
}

function isGreeting(text) {
  const t = String(text || "").trim().toLowerCase();
  return (
    t === "היי" ||
    t === "הי" ||
    t === "שלום" ||
    t === "hello" ||
    t === "hi" ||
    t === "hey"
  );
}

function extractName(text) {
  let t = String(text || "").trim();

  // Very simple cleanup: "שמי משה" / "אני משה"
  t = t.replace(/^שמי\s+/i, "");
  t = t.replace(/^אני\s+/i, "");

  // Keep it short to avoid very long messages being treated as a name
  if (t.length > 40) t = t.slice(0, 40).trim();

  return t || null;
}

function getSenderName(msg) {
  const u = msg.from;
  if (!u) return null;
  const full = [u.first_name, u.last_name].filter(Boolean).join(" ").trim();
  return full || u.username || null;
}

bot.on("message", async (msg) => {
  const chatId = msg?.chat?.id;
  if (!chatId) return;

  const entry = getChatEntry(chatId);

  try {
    // 0) Commands
    if (msg.text && msg.text.trim().startsWith("/")) {
      const cmd = msg.text.trim().split(/\s+/)[0].toLowerCase();

      if (cmd === "/start") {
        entry.state = OnboardingState.ASKED_NAME;
        await bot.sendMessage(chatId, "היי! מה שמך?");
        return;
      }

      if (cmd === "/reset") {
        entry.state = OnboardingState.NEW;
        entry.name = null;
        await bot.sendMessage(chatId, "איפסתי 🙂 כתוב 'היי' כדי להתחיל מחדש.");
        return;
      }

      await bot.sendMessage(chatId, "פקודה לא מוכרת. נסה /start או שלח תמונה/PDF.");
      return;
    }

    // 1) Text handling (onboarding)
    if (msg.text) {
      if (entry.state === OnboardingState.NEW && isGreeting(msg.text)) {
        entry.state = OnboardingState.ASKED_NAME;
        await bot.sendMessage(chatId, "היי! מה שמך?");
        return;
      }

      if (entry.state === OnboardingState.ASKED_NAME) {
        const name = extractName(msg.text);
        if (!name) {
          await bot.sendMessage(chatId, "לא הבנתי את השם 😅 אפשר לכתוב שוב?");
          return;
        }

        entry.name = name;
        entry.state = OnboardingState.READY;
        await bot.sendMessage(chatId, `נעים מאוד, ${name}! עכשיו אפשר לשלוח לי תמונות או PDF 📎`);
        return;
      }

      // READY (or NEW without greeting)
      await bot.sendMessage(chatId, "שלח לי תמונה או PDF 📎 (אפשר גם /start).");
      return;
    }

    // 2) detect fileId + meta
    let fileId = null;
    let dedupKey = null; // Telegram file_unique_id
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
      // Not text, not a supported file message
      return;
    }

    // 2.5) Dedup check BEFORE downloading (best-effort)
    if (dedupKey && (await existsByDedupKey(dedupKey))) {
      await bot.sendMessage(chatId, "Already saved ✅");
      return;
    }

    // 3) telegram file url
    const filePath = await getTelegramFilePath(fileId);
    const downloadUrl = buildTelegramDownloadUrl(filePath);

    // 4) download to uploads
    const { storedName } = await downloadToUploads({
      url: downloadUrl,
      originalName,
      fallbackExt,
    });

    // 5) save metadata
    const meta = {
      type,
      originalName,
      storedName,
      senderName: getSenderName(msg),
      uploadedAt: new Date().toISOString(),
      url: `/uploads/${storedName}`,
      dedupKey,
    };

    await addFile(meta);

    // 6) reply (include onboarding name if available)
    const suffix = entry.name ? ` (${entry.name})` : "";
    await bot.sendMessage(chatId, `Saved ✅${suffix}`);
  } catch (err) {
    console.error("Failed to process message:", err);
    try {
      await bot.sendMessage(chatId, "Failed ❌");
    } catch {}
  }
});

console.log("Telegram bot polling started");

export default bot;
