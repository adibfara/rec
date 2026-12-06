# AGENTS.md

## Project Overview

**Rec** is a zero-build, zero-dependency, single-file web app for speaking and shadowing practice. Users can record and replay audio takes, write practice text, and attach a YouTube video with a synced scrollable transcript, custom start/end snippets, and a smart Replay control.

## Repository Layout

- `index.html` — Entire application (CSS, HTML, and vanilla JS inside a single IIFE).
- `serve.js` — Zero-dependency Node.js static HTTP server bound to `127.0.0.1` (default port `3000`, auto-increments on `EADDRINUSE`, supports `--open` and custom port argument).
- `start.bat` — Windows double-click launcher (`node serve.js --open`, with `python -m http.server` fallback).
- `README.md` — Local run instructions.

## Running Locally

```sh
node serve.js          # serves at http://localhost:3000
node serve.js 8080 --open
```

Always test over `http://localhost` (or HTTPS), not `file://`. Both `navigator.mediaDevices.getUserMedia` and YouTube IFrame embeds restrict `file://` origins.

## Engineering Conventions

- **No build step or external packages:** Keep the app self-contained in `index.html` using vanilla HTML, CSS, and browser APIs. Keep `serve.js` dependency-free (Node built-ins only).
- **Theme & CSS:** Reuse the CSS variables defined in `:root` and `@media (prefers-color-scheme: dark)` (`--bg`, `--surface`, `--surface-subtle`, `--border`, `--text`, `--accent`, `--play`, etc.). Keep `[hidden] { display: none !important; }` intact so flex/grid rules do not override the `hidden` attribute.
- **IndexedDB (`rec-practice-db`, v1):**
  - Object stores: `sessions` (`keyPath: "id"`) and `takes` (`keyPath: "id"`, index `sessionId`).
  - Keep new session fields optional and backward-compatible with previously saved sessions (`text`, `youtubeUrl`, `youtubeVideoId`, `youtubeTitle`, `transcriptRaw`, `snippets`, `createdAt`, `updatedAt`).
  - Store `transcriptRaw` as the source of truth and derive cues/chapters via `parseTranscript(raw)` rather than duplicating parsed structures in IndexedDB.
- **YouTube IFrame API & Playback Coordination:**
  - Keep `#ytPlayerHost` mounted in the DOM (never clear its parent via `innerHTML`). Ensure `#ytWorkspace` is visible before instantiating `new YT.Player(...)`.
  - Pass `origin: window.location.origin` in `playerVars` only on `http:` / `https:`.
  - Keep the seek guard (`seekGuardUntil`) when enforcing line/snippet `end` times so stale `getCurrentTime()` values immediately after `seekTo` do not prematurely pause playback.
  - Keep playback sources mutually exclusive: pause YouTube when recording or playing a recorded take, and stop recorded takes when YouTube starts playing.
- **Transcript Parsing (`parseTranscript`, `stripSpokenDuration`):**
  - Preserve support for YouTube's copy-pasted transcript format: chapter lines (e.g. `Chapter 1: Intro`), `M:SS` / `H:MM:SS` timestamps, and glued screen-reader durations (`0:011 secondText...`, `0:099 secondsText...`, `1:051 minute, 5 secondsText...`) as well as classic multi-line transcripts.
  - Avoid false-positive stripping of normal spoken text (e.g. preserving `"and"` after `"1 minute"` and preserving mismatched durations like `"5 seconds later"`).

## Verification

- When modifying pure helpers (`extractYouTubeVideoId`, `parseTimeInput`, `formatTimestamp`, `stripSpokenDuration`, `parseTranscript`), run Node assertion checks covering user transcript formats and edge cases.
- When modifying UI, YouTube sync, snippets, Replay, or IndexedDB logic, serve locally via `node serve.js` and verify in a browser with zero console errors, including reload persistence and session switching.
