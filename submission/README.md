# Scam Shield PK — Autonomous Cyber Forensics & MAHA AI Workspace

**Developer:** Hubdar Hussain  
**Track:** Google Antigravity — Agents of Change Buildathon  
**Stack:** Vanilla JavaScript (ES Modules + `bundle.py`), HTML5/CSS3, Three.js, Python 3.13 (`serve.py`, `studio_engine.py`), Google Gemini API

---

## Project Overview

Scam Shield PK is a unified cybersecurity investigation and AI assistant platform designed to help citizens, students, and analysts in Pakistan inspect suspicious SMS alerts (e.g., fake 8171/BISP notices), phishing URLs, fraudulent emails, fake job offers, screenshots, and documents (`PDF`, `DOCX`, `TXT`) in one automated workflow.

## Problem Statement

Digital fraud in Pakistan—including fake Benazir Income Support Programme (`8171`) messages, mobile wallet (`Easypaisa`/`JazzCash`) OTP social engineering, and disposable-TLD phishing links—often targets non-technical users who lack forensic tools to verify threats safely, correlate public advisories, and document evidence.

## Solution

Scam Shield PK combines two complementary workspaces under a clean three-tab interface (**Home**, **MAHA AI**, **Security Workspace**):
1. **One-Click 7-Stage Security Workspace**: Users submit evidence once and click **Start Investigation** to automatically run evidence extraction, threat scoring, live Deep Research, 3D/SVG relationship analytics, report drafting, graphical dossier generation, and optional export.
2. **MAHA AI Assistant**: A multilingual (English, Urdu, Roman Urdu, Sindhi) streaming chat and voice assistant powered by Google Gemini with smart conversation titling and empty-draft filtering.

## Main Features

- **Three-Tab Navigation**: `Home`, `MAHA AI`, `Security Workspace`.
- **One-Click Automated 7-Stage Pipeline**:
  1. `Input & Evidence` (URL, Email/SMS text, Screenshot `PNG/JPEG/WEBP`, `PDF`/`DOCX`/`TXT` extraction via `pypdf` & `python-docx`).
  2. `Security Investigation` (Gemini Vision/text analysis + built-in Pakistani scam heuristic fallback with explicit verified vs. heuristic labeling).
  3. `Deep Research` (live DuckDuckGo Lite + Wikipedia source retrieval with honest timeout handling).
  4. `Monitoring & Visual Analytics` (Three.js 3D relationship mesh + SVG relationship graph constructed strictly from real findings).
  5. `Creation Studio` (automated structured report drafting with honest local fallback notice when Gemini is unavailable).
  6. `Graphical Report & History` (SVG risk gauge, severity distribution bars, timeline, URL/indicator cards, and persistent `localStorage` + IndexedDB history).
  7. `Export` (optional `PDF` graphical report, `DOCX` compact executive brief, and `PPTX` 4–10 slide deck with editable chart).
- **PWA Support**: Installable web app shell (`manifest.json`, `sw.js`, `offline.html`) that strictly bypasses `/api/*` caches.

## Installation & Run Instructions

### Prerequisites
- Python 3.10+ (`python` on PATH)
- Dependencies: `pypdf`, `python-docx`, `python-pptx`, `pillow`
- A Google Gemini API key configured in `.env` (`MAHA_API_KEY=...`) or via the in-app **API Settings** modal.

### Run Locally
```powershell
cd D:\ScamShield-PK-App
python bundle.py
python -u serve.py
```
Open `http://localhost:5000` (or `http://localhost:8000`) in a modern browser.

## Technology Stack

- **Frontend**: Vanilla JavaScript (bundled via `bundle.py` to `js/app.bundle.js`), HTML5, CSS3 (`css/theme.css`, `css/components.css`), `three.min.js`.
- **Backend**: Python `ThreadingHTTPServer` (`serve.py`) + `studio_engine.py` (`pypdf`, `python-docx`, `python-pptx`, `openpyxl`, `xlsxwriter`).
- **AI & Search**: Google Gemini `v1beta` (`gemini-flash-lite-latest`), DuckDuckGo Lite HTML search, Wikipedia Query API.
- **Persistence**: Browser `localStorage` + `IndexedDB` (for binary evidence blobs) and server-side `.env` (for `MAHA_API_KEY`).

## Architecture Overview

See [TECHNICAL_ARCHITECTURE.md](TECHNICAL_ARCHITECTURE.md) for full frontend, backend, pipeline, and security details.

## Screenshots

Genuine application screenshots captured from `http://localhost:5000` are stored in [`submission/screenshots/`](screenshots/):
- `home.png` — Home Workspace & Navigation
- `developer_card.png` — Blue Networking Developer Card & 6-Language Orbit
- `maha_ai.png` — MAHA AI Chat Interface
- `security_workspace_report.png` — Automated 7-Stage Pipeline & Graphical Report
- `export_options.png` — Stage 7 Export Panel (`PDF`, `DOCX`, `PPTX`)

## Known Limitations

- **DOCX Exact One-Page Pagination**: Layout constraints and compact spacing are implemented in `studio_engine.py`, but **actual rendered DOCX page count remains unverified** because no DOCX rendering engine (`LibreOffice`/`soffice`, Microsoft Word COM, or `docx2pdf`) is installed in this environment.
- **PDF Visual Inspection**: PDF structure, page count, and graphical content markers (`Risk Severity Score`, `Investigation Timeline`, `Entity Graph`) are verified via `pypdf`, but **rendered PDF page-image inspection remains unverified** (`fitz`/`pypdfium2` unavailable and headless browser PDF screenshots did not emit PNGs).
- **MAHA AI Browser UI Regression**: Backend MAHA regression (`/api/status?verify=1`, `/api/chat/title`, `/api/chat`) passed, and an earlier live browser session verified MAHA chat streaming (`"2 + 2 equals 4."`); however, the latest fresh-session interactive MAHA UI click-through was blocked by a `30000ms` browser automation script timeout.
- **Gemini Connectivity**: Latest backend check passed (`Gemini Connected`, `20` models), though transient upstream timeouts/HTTP `502` can occur depending on network conditions (handled via retry + honest fallback notices).
- **No OCR on Scanned PDFs**: `pypdf` extracts embedded PDF text only; image-only/scanned PDFs report an explicit limitation.
