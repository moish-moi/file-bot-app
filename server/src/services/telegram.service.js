import dotenv from "dotenv";

dotenv.config();

const token = process.env.TELEGRAM_BOT_TOKEN;
if (!token) throw new Error("TELEGRAM_BOT_TOKEN is missing in .env");

export async function getTelegramFilePath(fileId) {
  const res = await fetch(`https://api.telegram.org/bot${token}/getFile?file_id=${fileId}`);
  if (!res.ok) throw new Error(`Telegram getFile failed: ${res.status}`);
  const data = await res.json();

  if (!data.ok || !data.result?.file_path) {
    throw new Error(`Telegram getFile response invalid: ${JSON.stringify(data)}`);
  }

  return data.result.file_path;
}

export function buildTelegramDownloadUrl(filePath) {
  return `https://api.telegram.org/file/bot${token}/${filePath}`;
}
