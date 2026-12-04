# Scam Shield PK — Project Overview

## Detailed Project Explanation

**Scam Shield PK** is an integrated cyber-forensics and AI workspace built to make threat investigation fast, visual, and accessible. Rather than forcing users to copy-paste suspicious messages across separate tools—a URL checker, a document parser, a search engine, and a report writer—Scam Shield PK unifies the entire investigation lifecycle behind a single **Start Investigation** button.

Alongside the automated investigation pipeline, **MAHA AI** provides an interactive multilingual assistant capable of communicating in English, Urdu (native script and Roman Urdu), Sindhi, and mixed-language technical queries.

## Target Users

1. **Everyday Citizens in Pakistan**: Verifying suspicious `8171`/BISP SMS alerts, bank/mobile-wallet OTP requests, and fake prize/job messages before clicking links or sending money.
2. **Students & Educators**: Analyzing suspicious attachments (`PDF`, `DOCX`, `TXT`), learning cybersecurity concepts in English/Urdu/Sindhi, and generating structured summaries.
3. **Junior Security Analysts & Community Responders**: Collecting evidence, corroborating indicators with live web sources, and exporting shareable `PDF`, `DOCX`, and `PPTX` intelligence briefs.

## Core Use Cases

- **Fake Welfare / 8171 SMS Triage**: Paste an SMS and suspicious URL; receive an automated risk score (`0–100`), indicator breakdown, PTA `9000` reporting guidance, and a saved graphical dossier.
- **Screenshot & Document Forensics**: Upload a phishing screenshot (`PNG`/`JPEG`/`WEBP`) for Gemini Vision inspection or attach a `PDF`/`DOCX` offer letter for server-side text extraction and entity scanning.
- **Multilingual AI Guidance**: Ask MAHA AI in Roman Urdu, Urdu, Sindhi, or English to explain threats, draft responses, or answer technical questions.
- **Shareable Deliverables**: Keep reports saved locally in browser history or optionally export a graphical `PDF`, compact `DOCX` executive brief, or `4–10` slide `PPTX` deck with an editable chart.

## Innovation & Differentiation

1. **Single-Action 7-Stage Orchestration**: Eliminates repetitive "Next / Run / Continue" friction while preserving stage-by-stage state, error isolation, and real elapsed timing.
2. **Strict Anti-Fabrication & Honesty Model**: Explicitly distinguishes AI-assisted analysis from local heuristic fallback, marks timed-out Deep Research as `Incomplete (Timed Out / Unavailable)` instead of inventing citations, and never pretends OCR or external telecom checks occurred when they did not.
3. **Zero-Key-Leak Architecture**: API keys are stored strictly in backend `.env`—never in frontend JS bundles, `localStorage`, or Service Worker caches.

## Real-World Impact

- Helps users recognize Pakistani social-engineering patterns (`8171`, `BISP`, `Easypaisa`, `JazzCash`, OTP harvesting, disposable TLDs) before financial loss occurs.
- Lowers the barrier to evidence documentation for reporting cyber fraud to **PTA (9000)** and **FIA Cyber Crime Wing**.
- Preserves frictionless guest access (`guest_local`) with an account-ready ownership schema (`authService.js`) for future multi-user cloud deployment.
