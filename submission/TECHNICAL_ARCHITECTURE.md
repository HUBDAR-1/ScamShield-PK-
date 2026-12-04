# Scam Shield PK — Technical Architecture

## 1. Frontend Architecture

- **Zero-Framework Modular Vanilla JS**: Source modules live under `js/components/` and `js/services/` and are bundled via `bundle.py` into a single IIFE (`js/app.bundle.js`) so the app runs cleanly without Node/Vite/React build toolchains.
- **Three-Tab Navigation** (`js/components/header.js`, `js/store.js`):
  - `Home` (`homeView.js`): Unified command hub, onboarding banner, recent activity, and Blue Networking Developer Card with 6 orbiting SVG language logos.
  - `MAHA AI` (`mahaChatView.js`): Protected streaming chat, thinking dots, voice recorder, and session sidebar.
  - `Security Workspace` (`securityWorkspaceView.js`): One-click 7-stage automated investigation UI, live progress telemetry, graphical report, history, and export panel.
- **Visual & 3D Layer** (`js/services/visualEffectsService.js`):
  - Lightweight Canvas 2D Bezier flowing-line mesh (`#sw-mesh-bg`) respecting `prefers-reduced-motion` and tab visibility.
  - `IntersectionObserver` scroll-triggered reveals.
  - Three.js (`js/three.min.js`) 3D relationship mesh driven strictly by real investigation stage and evidence nodes.

## 2. Backend Architecture (`serve.py` & `studio_engine.py`)

- **HTTP Server (`serve.py`)**: Python 3.13 `ThreadingHTTPServer` serving static assets and JSON/SSE APIs on ports `5000` and `8000`.
- **Security & Document Endpoints**:
  - `POST /api/security-analyze`: Validates image MIME (`image/png`, `image/jpeg`, `image/webp`), Base64 integrity, and `8 MB` max size; calls Gemini Vision/text (`25s` timeout) with an honest Pakistani scam heuristic fallback (`visualAnalysisCompleted: false` if Vision fails).
  - `POST /api/tools/analyze-doc`: Extracts text from `PDF` (`pypdf`), `DOCX` (`python-docx`), and plain text files (`8 MB` / `100,000`-char limits; handles encrypted/corrupted/empty files with `HTTP 400`), plus regex entity extraction (URLs, emails, Pakistani phone numbers, shortcodes, CNICs, currency, urgency cues).
  - `POST /api/tools/web-search`: Live DuckDuckGo Lite + Wikipedia Query API source retrieval.
  - `POST /api/studio/generate` & `POST /api/studio/export`: Structured draft synthesis (with honest `usedFallback` flag on upstream failure) and multi-format binary export + validation.
- **Protected MAHA AI Routes**: `/api/chat` (SSE streaming), `/api/voice` (multimodal audio), `/api/chat/title`, `/api/status`, `/api/models`, `/api/config`, `/api/test-connection`.

## 3. AI Integration

- **Model**: Google Gemini `v1beta` (`gemini-flash-lite-latest`).
- **Connection Reliability**: `verifyInitialGeminiStatus()` in `js/app.js` uses an in-flight guard, neutral `'Checking Connection...'` state, and `0ms / 1000ms / 2000ms` exponential backoff retries on transient timeouts. Backend `test_gemini_connectivity()` queries `?pageSize=20` with a `20s` timeout and 1 retry.

## 4. Seven-Stage Investigation Pipeline (`securityWorkspaceService.js`)

- Protected by `_activeRunIds` and `isRunning` locks (preventing duplicate submissions and duplicate report generation).
- Executes sequentially with per-stage `withTimeout` guards and `persistProgress()` after every stage:
  1. `Input & Evidence` -> validates & extracts `PDF`/`DOCX`/`TXT` text.
  2. `Security Investigation` -> calls `securityService.analyzeThreat()`.
  3. `Deep Research` -> queries `workspaceService.runDeepResearch()` (`25s` timeout; isolated failure).
  4. `Monitoring & Visual Analytics` -> constructs real relationship nodes & severity bars.
  5. `Creation Studio` -> prepares structured report draft (`usedFallbackDraft` tracked).
  6. `Graphical Report` -> finalizes `timelineEvents`, `overallStatus`, and saves dossier.
  7. `Export` -> marks `PDF`/`DOCX`/`PPTX` ready without auto-downloading.

## 5. Data Persistence (`historyStorageService.js`)

- **`localStorage`**: Versioned (`STORAGE_VERSION = 4`) keys for `maha_security_workspaces`, `maha_security_investigations`, `maha_creation_studio_history`, `maha_deep_research_history`, `maha_chat_sessions`, etc., with `sanitizeRecord()` stripping any secret keys.
- **`IndexedDB`**: Stores heavy Base64 evidence attachments (`storeFileBlob`) so `localStorage` stays lightweight and quota-safe.
- **Ownership Schema** (`authService.js`): Attaches `ownerId: 'guest_local'` and `visibility: 'private'` for future server-authenticated cloud sync.

## 6. Export Architecture (`studio_engine.py`)

- **PDF**: Native vector PDF 1.4 generator + `pypdf` validator; renders Risk Severity Meter, Indicator Distribution Bar Chart, 6-stage Timeline, Entity Graph, and keep-with-next section headings (`ensure_space(68.0)`).
- **DOCX**: `python-docx` compact single-page executive brief layout (`0.4in` top/bottom margins, `8.8pt` base font, capped sections/bullets). *(Note: Actual rendered page count remains unverified without LibreOffice/Word COM.)*
- **PPTX**: `python-pptx` widescreen deck enforcing `4 <= slides <= 10`, including a native editable `XL_CHART_TYPE.BAR_CLUSTERED` chart slide when analytics bars are present.

## 7. Security Considerations

- `MAHA_API_KEY` is stored solely in backend `.env` (`.gitignore` excludes `.env`).
- Service Worker (`sw.js`) caches static shell files only and explicitly bypasses `/api/*` and `googleapis.com`.
- All user-supplied strings are HTML-escaped (`esc()`) in UI templates and secret-scrubbed (`scrub_secrets()`) before export.
