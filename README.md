# 📦 File Bot App  
**Telegram → Local Storage → Web Gallery**

A lightweight file ingestion system built as an interview assignment.

Users send files to a Telegram bot →  
Files are downloaded and stored locally →  
Metadata is persisted safely →  
A React (Vite) UI displays a gallery with previews.

---

## ✨ Features

### 🤖 Telegram Bot (Polling)
- Accepts **photos** and **documents** (e.g. PDFs)
- Downloads files immediately upon receiving a message
- Replies with `Saved ✅` on success
- Basic onboarding flow: greeting → ask name → ready
- Commands: `/start` (begin onboarding), `/reset` (clear saved name/state)
- Prevents duplicate storage using Telegram `file_unique_id` (dedupKey)
- Token stored securely on the server

### 💾 Local File Storage
- Files saved to `server/uploads/`
- Safe generated filenames (timestamp + random suffix)
- No external storage (no S3)

### 🗂 Metadata Persistence
- Stored in `server/data/files.json`
- Atomic write strategy (write to temp → rename)
- Single-writer queue to prevent JSON corruption
- Files returned newest-first

### 🌐 Backend (Express)
- `GET /api/files` → returns metadata
- `GET /uploads/:storedName` → serves files via `express.static`

### 🖥 Client (Vite + React + TypeScript)
- Fetches `/api/files`
- Displays responsive file grid
- Displays a responsive 2-column layout:
- Images
- Files (PDF + others)
- Image preview via `<img>`
- PDF preview via `<iframe>` / `<embed>`
- Click-to-open in new tab

---

## 🧱 Tech Stack

**Server**
- Node.js (ES Modules)
- Express
- dotenv
- node-telegram-bot-api

**Client**
- Vite
- React
- TypeScript

**Storage**
- Local filesystem
- JSON metadata file

---

## 📁 Project Structure

```
repo/
│
├── server/
│   ├── src/
│   │   ├── app.js
│   │   ├── api/
│   │   │   └── files.routes.js
│   │   ├── bot/
│   │   │   └── telegramBot.js
│   │   ├── services/
│   │   │   ├── metadata.service.js
│   │   │   ├── storage.service.js
│   │   │   └── telegram.service.js
│   ├── uploads/
│   ├── data/
│   │   └── files.json
│   └── .env.example
│
├── client/
│   ├── src/
│   │   ├── api/filesApi.ts
│   │   ├── App.tsx
│   │   └── main.tsx
│   └── vite.config.ts
│
└── README.md
```

---

## 📋 Prerequisites

- Node.js 18+ (recommended 20+)
- npm
- Telegram bot token from BotFather

---

## 🚀 Setup

### 1️⃣ Install Dependencies

#### Server
```bash
cd server
npm install
```

#### Client
```bash
cd client
npm install
```

---

### 2️⃣ Configure Environment

Create:

```
server/.env
```

Example:

```
PORT=3000
TELEGRAM_BOT_TOKEN=YOUR_TOKEN_HERE
```

A template exists at:

```
server/.env.example
```

---

### 3️⃣ Ensure Required Folders

Make sure these exist:

```
server/uploads/
server/data/files.json
```

`files.json` can start as:

```json
[]
```
> Note: `server/data/files.json` is tracked in Git as part of the project structure and is initialized as an empty array.

---

## ▶️ Run (Development)

### Terminal 1 — Server

```bash
cd server
npm start
```

Server runs on:

```
http://localhost:3000
```

---

### Terminal 2 — Client

```bash
cd client
npm run dev
```

Client runs on:

```
http://localhost:5173
```

Vite proxy forwards:

```
/api      → http://localhost:3000
/uploads  → http://localhost:3000
```

---

## 🧪 How to Use

1. Open Telegram.
2. (Optional) Send `hi` / `hello` / `שלום` / `היי` or run `/start` to set your name.  
3. Send a photo or document to your bot.
4. Bot replies: `Saved ✅`
5. Open `http://localhost:5173`
6. See file gallery.
7. Click card to open file.

---

## 📡 API

### GET /api/files

Returns:

```json
[
  {
    "id": "uuid",
    "type": "image",
    "originalName": "photo.jpg",
    "storedName": "1700000000000-abcdef.jpg",
    "senderName": "Moshe",
    "uploadedAt": "2026-02-15T12:00:00.000Z",
    "url": "/uploads/1700000000000-abcdef.jpg",
    "dedupKey": "AgACAgQAAxkBAA..."
  }
]
```

---

### GET /uploads/:storedName

Serves the raw file.

---

## 🧠 Design Decisions

- Telegram token stored server-side only
- No file upload endpoint exposed to client
- Atomic JSON writes to reduce corruption risk
- Local filesystem to keep scope simple
- No external cloud dependencies
- Separation of concerns via services layer

---

## ⚠️ Known Limitations

- No authentication
- JSON file not scalable
- No real-time updates
- No file deletion / admin UI
- No size limits enforcement
- Duplicate prevention depends on Telegram file_unique_id (dedupKey)
- Onboarding state is stored in-memory per chat (reset on server restart)
---

## 🔒 Security Notes

- `.env` is git-ignored
- Telegram token never exposed to frontend
- Files publicly accessible via URL (by design — assignment scope)
- Temporary partial downloads (server/uploads/*.part) are git-ignored

---

## 🔮 Possible Improvements

- Add authentication layer
- Replace JSON with database
- Add WebSocket live updates
- Add admin UI
- Add file size/type validation
- Add rate limiting

---

## 📌 Summary

This project demonstrates:

- Backend API design
- File streaming & local persistence
- Concurrency-safe metadata writes
- Telegram Bot integration
- Frontend gallery with previews
- Clean Git history & structured commits

Designed intentionally simple but production-aware in structure.
