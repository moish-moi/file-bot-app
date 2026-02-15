import express from "express";
import path from "path";
import { fileURLToPath } from "url";
import dotenv from "dotenv";
import "./bot/telegramBot.js";

import filesRouter from "./api/files.routes.js";

dotenv.config();

const app = express();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);
const UPLOADS_DIR = path.resolve(__dirname, "../uploads");

app.use("/api/files", filesRouter);
app.use("/uploads", express.static(UPLOADS_DIR));

app.get("/health", (_req, res) => res.json({ ok: true }));

app.listen(PORT, () => {
  console.log(`Server listening on http://localhost:${PORT}`);
});
