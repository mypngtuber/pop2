# 🎬 AI Shorts Studio

An **AI-powered YouTube Shorts editor** built specifically for a **VTuber green-screen workflow**. Upload a clip, let **Google Gemini** analyze the speech and plan the edit, review/upload required assets, fine-tune the timeline and TikTok-style captions, then render a vertical **MP4** — all **100% in the browser** (no server).

> **Scope note (Option A — browser-only build):** This is the working, previewable browser edition. Video processing runs via **FFmpeg compiled to WebAssembly (ffmpeg.wasm)** and Gemini is called directly from the browser. It is intended as a **personal/local tool** (your API key stays in your own browser). It is *not* the separate server-side full-stack build (Express + SQLite + native FFmpeg).

---

## ✅ Completed Features

### Gemini (full settings page)
- Save **multiple API keys**; rename, delete, test connection, switch active key.
- **Live model auto-fetch** from the Gemini `models.list` API — never hardcoded.
- Models filtered to those that **support content generation** (`generateContent`).
- Grouped into **Stable** and **Preview**.
- Your spec models appear as **fallback** options when the live list lacks them.
- Selected model is **preserved after refresh**.
- If the selected model becomes unavailable → **auto-switch to `gemini-3.5-flash`** + notification.
- Toggle: *Automatically fetch the latest available Gemini models from the API*.

### Workflow
1. Upload VTuber green-screen video.
2. **Extract audio** with ffmpeg.wasm.
3. **Compress** audio (mono, configurable sample rate / Opus / bitrate).
4. Send **only the audio** to Gemini (bandwidth-efficient inline base64).
5. Gemini returns structured JSON: transcript, caption timing, timeline, scene detection, b-roll, required assets, memes, search keywords, pop effects, sound effects.
6. **Required Assets panel** — each shows Name, Type, Search Query, Reason, Upload button. Low-confidence items are flagged for **manual upload** instead of guessing.
7. **Auto-generate timeline** after assets uploaded.
8. **Manual editing** (timeline + caption editor) before rendering.
9. **Render** with ffmpeg.wasm (chroma-key + background + VTuber overlay + burned-in ASS captions).
10. **Export MP4**.

### Default VTuber editing style (from spec)
- VTuber position `X=547.5, Y=1363.2, Scale=206.1` (editable in Settings → VTuber).
- Single fixed background.
- BGM: Treble `-24`, Volume `-25…-30 dB`.
- Predefined **pop effects** palette.
- **TikTok captions**: all words *muted yellow*, current word *bright yellow* + scale animation.
- **Arabic + English** support (RTL detection, Cairo font).

### UI / UX
- Dark theme, **resizable panels** (horizontal + vertical splitters).
- Timeline editor, video preview, asset library, required-assets panel, caption editor, settings, project manager, export window.
- **Undo/Redo** (Ctrl+Z / Ctrl+Y), autosave, drag-ready timeline, responsive.
- Toast notifications, keyboard shortcuts (Ctrl+S save).

---

## 🗂 Functional Entry Points (client routes / views)

The app is a single page; navigation is via in-app views (no URL params):

| View | How to reach | Purpose |
|------|--------------|---------|
| `welcome` | default | Landing / quick start |
| `projects` | TopBar → Projects | Create / open / delete projects |
| `editor` | TopBar → Editor | Upload, analyze, edit timeline & captions |
| `settings` | TopBar → Settings | Gemini, Captions, Audio, VTuber, Render, Project tabs |
| `export` | TopBar → Export | Render + download MP4 |

### External APIs used (client → Google, no backend)
- `GET  https://generativelanguage.googleapis.com/v1beta/models?key=…` — model discovery & connection test.
- `POST https://generativelanguage.googleapis.com/v1beta/models/{model}:generateContent?key=…` — audio analysis.

---

## 🧱 Architecture

Clean, modular, SOLID-oriented layering (transpiled in-browser via Babel standalone):

```
index.html            → shell, CDN deps, splash
css/style.css         → theme + component styles
js/
  loader.js           → loads & transpiles modules in dependency order
  core/               → utils, storage (localStorage + IndexedDB), toast bus, defaults/presets
  services/           → geminiModels, geminiClient, ffmpegService, projectService (ASS builder)
  state/store.js      → central store + undo/redo history + React hook
  ui/                 → primitives, ResizablePanels, and one component per feature panel
  App.js              → root layout, autosave, shortcuts, toast host
```

- **Separation of concerns:** services (domain) are UI-agnostic; UI reads/writes through the store.
- **Reusable primitives** (`Button`, `Panel`, `Field`, `Modal`, `Toggle`, `Badge`…).
- **Single source of truth** store with immutable-ish updates and history stack.

---

## 💾 Data Models & Storage

- **Settings** → `localStorage` (`ass:settings`): gemini keys/model, caption/audio/render/vtuber/project prefs.
- **Recent projects** → `localStorage` (`ass:recent`).
- **Full projects** → **IndexedDB** (`ass_db › projects`): id, name, video meta, analysis, timeline, captions, assets.
- **Media blobs** (video/assets) → kept in-memory as object URLs during a session (not persisted; re-upload after reopening a project).

**Project shape:** `{ id, name, createdAt, updatedAt, video{name,size,duration}, analysis, timeline[], captions[], assets[], settingsOverrides }`

---

## ⚠️ Known Limitations
- Uses **ffmpeg.wasm 0.11 + single-thread core (`@ffmpeg/core-st`)** so it runs **without SharedArrayBuffer / COOP-COEP headers** (works on plain static hosting). Single-thread is a bit slower than multi-thread but reliable everywhere — best for Shorts ≤ 60s.
- Gemini API key lives in the browser (fine for personal use; **not** for public multi-user).
- Media blobs are not persisted across reloads (project metadata/plan is).
- Model names like `gemini-3.x` come from your spec; the **live fetch shows whatever your key actually returns**.

---

## 🚀 Recommended Next Steps
1. Gemini **File API** upload for large audio (>~20MB) instead of inline base64.
2. Waterfall **retry across saved keys** on quota/429 errors.
3. Per-word caption nudge tools & waveform view in the timeline.
4. Render queue + preview (low-res) vs final export separation.
5. Real pop-effect & meme compositing onto the render graph.
6. Optional migration to the **server-side full-stack build** (Express + SQLite + native FFmpeg) for heavy rendering.

---

## 📦 Deployment
To publish, use the **Publish tab** — it deploys the static site in one click and returns your live URL.
