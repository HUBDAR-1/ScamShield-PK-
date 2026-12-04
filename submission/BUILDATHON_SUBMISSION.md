# BUILDATHON SUBMISSION — SCAM SHIELD PK

## Project Title
**Scam Shield PK — Autonomous Cyber Forensics & MAHA AI Workspace**

## Tagline
One-click 7-stage scam investigation, live source corroboration, graphical reporting, and multilingual AI protection for Pakistan.

## Problem
Online scams in Pakistan—fake `8171`/BISP welfare alerts, OTP harvesting, fraudulent job offers, and disposable-TLD phishing links—leave everyday users without an accessible way to inspect evidence, verify claims, and document threats.

## Solution
Scam Shield PK provides a unified three-tab web platform (**Home**, **MAHA AI**, **Security Workspace**) where users submit suspicious URLs, messages, screenshots, or documents (`PDF`, `DOCX`, `TXT`) once and click **Start Investigation** to automatically execute a 7-stage forensic pipeline and generate a persistent graphical intelligence report.

## Innovation
- **One-Click 7-Stage Orchestration**: Automates evidence extraction, threat analysis, Deep Research, 3D/SVG relationship analytics, report drafting, graphical dossier generation, and export readiness from a single user action.
- **Honest Transparency**: Separates AI analysis from heuristic fallbacks, labels timed-out external research as incomplete rather than fabricating citations, and never sends API keys to browser storage.
- **Multilingual MAHA AI**: Supports English, Urdu, Roman Urdu, Sindhi, and mixed technical conversations alongside voice input.

## Main Features
- 3-Tab Unified Workspace (`Home`, `MAHA AI`, `Security Workspace`)
- Real `PDF` (`pypdf`) and `DOCX` (`python-docx`) text extraction + `PNG`/`JPEG`/`WEBP` Vision analysis
- Live Web Deep Research (DuckDuckGo Lite + Wikipedia)
- Interactive Three.js 3D Relationship Mesh & SVG Graphical Report
- Optional Exports: Graphical `PDF`, Compact `DOCX`, and `4–10` Slide `PPTX` with native chart
- Persistent `localStorage` + `IndexedDB` History & Installable PWA Shell

## Technologies
Vanilla JavaScript (ES Modules + `bundle.py`), HTML5, CSS3, Three.js, Python 3.13 (`ThreadingHTTPServer`), `pypdf`, `python-docx`, `python-pptx`, `openpyxl`, `pillow`, Google Gemini API.

## Impact
Empowers Pakistani citizens, students, and responders to triage digital fraud safely in seconds, preserve evidence across sessions, and export structured reports for PTA (`9000`) or FIA Cyber Crime reporting.

## Demo Instructions
1. Run `python bundle.py && python -u serve.py` inside `D:\ScamShield-PK-App`.
2. Open `http://localhost:5000`.
3. Follow [`DEMO_SCRIPT.md`](DEMO_SCRIPT.md) using synthetic test data (`http://bisp-claim-pk.xyz`).

## Honest Limitations
- **DOCX One-Page Pagination**: Compact single-page layout constraints are implemented, but actual rendered DOCX page count remains **unverified** (no LibreOffice/Word COM renderer installed on this host).
- **PDF Visual Inspection**: Graphical PDF elements are verified via `pypdf` text/marker extraction; rendered PDF page-image inspection remains **unverified**.
- **Latest Browser MAHA UI Click-Through**: Backend MAHA regression (`/api/chat`, `/api/chat/title`, `/api/status?verify=1`) passed and an earlier browser session verified live MAHA chat streaming, while the latest fresh-session browser MAHA UI check timed out in the automation harness (`30000ms` script timeout).
- **Gemini Connectivity**: Latest backend check passed (`Gemini Connected`, `20` models); upstream network timeouts are handled with retries and honest fallback notices.
