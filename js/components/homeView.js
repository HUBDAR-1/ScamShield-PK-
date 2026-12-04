/**
 * MAHA AI - Unified AI Workspace Command Hub
 * Connects General Assistant, Mission Mode, Deep Research, Document Intelligence,
 * Security Investigation Lab, and Creation Studio in a single ecosystem.
 * Developer: Hubdar Hussain (Vibe Coder · Website Developer)
 */
import { icon } from '../icons.js';
import { store } from '../store.js';
import { workspaceService } from '../services/workspaceService.js';
import { historyStorageService } from '../services/historyStorageService.js';

const CAPABILITIES = [
  { id: 'assistant', label: 'General Assistant', iconName: 'sparkles', placeholder: 'Ask MAHA anything (Coding, Math, Writing, General Q&A)... Simple questions go straight to Assistant.' },
  { id: 'mission', label: 'Mission Mode', iconName: 'zap', placeholder: 'Describe a complex multi-step goal for Mission Mode tool orchestration...' },
  { id: 'research', label: 'Deep Research', iconName: 'search', placeholder: 'Enter a topic or question for live Deep Research (collects real web sources + synthesis)...' },
  { id: 'doc_intel', label: 'Document Intelligence', iconName: 'fileText', placeholder: 'Paste document text or attach a file (.txt, .md, .csv, .json) to extract entities & summary...' },
  { id: 'security', label: 'Security Lab', iconName: 'shield', placeholder: 'Paste suspicious SMS, URL, email, or job offer to launch Security Lab investigation...' },
  { id: 'studio', label: 'Creation Studio', iconName: 'layers', placeholder: 'Describe a PDF, DOCX, XLSX, CSV, PPTX, or Code deliverable to build in Creation Studio...' }
];

export function renderHomeView(workspaceState = {}) {
  const state = store.getState();
  const pendingAttachments = state.pendingAttachments || [];
  const voiceState = state.voiceState || {};
  const activeCap = workspaceState.capability || 'assistant';
  const capObj = CAPABILITIES.find(c => c.id === activeCap) || CAPABILITIES[0];
  const isBusy = workspaceState.isRunning || false;
  const overview = workspaceService.getUnifiedOverview();

  const currentResearch = workspaceState.currentResearch || null;
  const currentDocIntel = workspaceState.currentDocIntel || null;
  const conn = state.aiConnection || {};
  const showOnboarding = !state.onboardingDismissed && conn.statusLabel !== 'Gemini Connected';

  return `
    <div class="home-page-view">
      <!-- 1. Unified Command Hero Section -->
      <section class="hero-wrapper">
        <div class="container hero-content">
          ${showOnboarding ? `
            <div class="onboarding-notice-banner" id="gemini-onboarding-banner">
              <div class="onboarding-notice-head">
                <div class="onboarding-notice-title">
                  ${icon('key', 'icon', 16)}
                  <span>Connect Your Gemini API Key (One-Time Setup)</span>
                </div>
                <button type="button" class="btn btn-secondary btn-sm" id="dismiss-onboarding-btn" title="Dismiss notice">Dismiss</button>
              </div>
              <p class="onboarding-notice-desc">
                To activate MAHA's AI capabilities, create a Gemini API key through Google AI Studio and configure it in MAHA's secure API settings. Keys are saved securely on your local backend <code>.env</code> and never exposed in browser storage.
              </p>
              <ol class="onboarding-steps-list">
                <li>Open Google AI Studio: <a href="https://aistudio.google.com/apikey" target="_blank" rel="noopener noreferrer">https://aistudio.google.com/apikey</a></li>
                <li>Sign in with your Google account and click <strong>Create API Key</strong>.</li>
                <li>Copy the generated key and click <strong>Open API Settings</strong> below.</li>
                <li>Paste the key and click <strong>Save &amp; Test Connection</strong>.</li>
                <li>Wait for the header badge to turn <strong>Gemini Connected</strong>.</li>
              </ol>
              <div class="onboarding-notice-actions">
                <button type="button" class="btn btn-primary btn-sm" id="open-ai-settings-btn">
                  ${icon('settings', 'icon', 14)} Open API Settings
                </button>
                <a href="https://aistudio.google.com/apikey" target="_blank" rel="noopener noreferrer" class="btn btn-secondary btn-sm">
                  Get Key at Google AI Studio
                </a>
              </div>
            </div>
          ` : ''}

          <div class="hero-pill-badge">
            <span class="pulse-dot"></span>
            <span>MAHA Unified AI Workspace</span>
          </div>

          <h1 class="hero-heading">
            One Workspace for <span class="hero-heading-highlight">Research, Analysis &amp; Creation</span>
          </h1>

          <p class="hero-subheading">
            Ask the Assistant directly, orchestrate autonomous Missions, run live Deep Research, analyze Documents, inspect Security threats, and export validated deliverables in Creation Studio — all with shared context.
          </p>

          <!-- Capability Selector Pills -->
          <div class="ws-capability-bar" role="tablist" aria-label="Select MAHA Capability">
            ${CAPABILITIES.map(c => `
              <button type="button" class="ws-cap-pill ${c.id === activeCap ? 'active' : ''}" data-wscap="${c.id}">
                ${icon(c.iconName, 'icon', 14)}
                <span>${c.label}</span>
              </button>
            `).join('')}
          </div>

          <!-- 2. Unified AI Command Box -->
          <div class="unified-input-container">
            <div class="unified-input-card">
              ${pendingAttachments.length > 0 ? `
                <div class="attachment-preview-tray">
                  ${pendingAttachments.map((att, i) => `
                    <div class="attachment-pill">
                      ${att.thumbnail ? `
                        <img src="${att.thumbnail}" class="attachment-thumbnail" alt="${escapeHtml(att.name)}" />
                      ` : `
                        ${icon('fileText', 'icon', 14)}
                      `}
                      <span style="max-width: 140px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap;">
                        ${escapeHtml(att.name)}
                      </span>
                      <button type="button" class="attachment-remove-btn" data-removeidx="${i}">
                        ${icon('x', 'icon', 12)}
                      </button>
                    </div>
                  `).join('')}
                </div>
              ` : ''}

              <textarea
                id="home-unified-input"
                class="unified-textarea"
                placeholder="${escapeHtml(capObj.placeholder)}"
                rows="2"
              >${escapeHtml(workspaceState.inputText || voiceState.transcript || '')}</textarea>

              <div class="unified-toolbar">
                <div class="toolbar-left-actions">
                  <input type="file" id="universal-file-input" style="display: none;" multiple accept=".pdf,.doc,.docx,.txt,.csv,.json,.md,image/png,image/jpeg,image/webp" />
                  <input type="file" id="image-file-input" style="display: none;" accept="image/png,image/jpeg,image/webp" />

                  <button type="button" class="toolbar-btn" id="open-dropup-menu-btn" title="Attach files (PDF, DOC, DOCX, TXT, CSV, Images)">
                    ${icon('plus', 'icon', 16)} Attach
                  </button>

                  <div class="attachment-dropup-menu" id="attachment-dropup-menu" style="display: none;">
                    <button type="button" class="attachment-menu-item" id="menu-upload-docs-btn">
                      ${icon('fileText', 'icon', 16)} Upload Documents (TXT, CSV, MD, PDF)
                    </button>
                    <button type="button" class="attachment-menu-item" id="menu-upload-images-btn">
                      ${icon('image', 'icon', 16)} Upload Images / Screenshots
                    </button>
                  </div>

                  <button type="button" class="toolbar-btn" id="quick-image-btn" title="Upload Image / Screenshot">
                    ${icon('image', 'icon', 16)} Image
                  </button>

                  <button type="button" class="toolbar-btn ${voiceState.isListening ? 'recording' : ''}" id="toggle-voice-btn" title="Voice Input">
                    ${icon('mic', 'icon', 16)} ${voiceState.isListening ? 'Listening...' : 'Voice'}
                  </button>
                </div>

                <div style="display: flex; align-items: center; gap: 10px;">
                  <span class="ws-target-tag">Mode: <strong>${capObj.label}</strong></span>
                  <button type="button" class="toolbar-send-btn" id="home-send-btn" title="Launch in ${capObj.label}" ${isBusy ? 'disabled' : ''}>
                    ${isBusy ? '<span class="pulse-dot"></span>' : icon('send', 'icon', 18)}
                  </button>
                </div>
              </div>
            </div>

            ${workspaceState.errorMsg ? `
              <div class="ws-error-notice">${escapeHtml(workspaceState.errorMsg)}</div>
            ` : ''}

            <!-- Suggested Quick Prompts -->
            <div class="prompt-chips-wrapper" style="margin-top: 14px;">
              <button class="prompt-pill" data-prompt="Write an optimized Python script for multithreaded API fetching with error handling">
                ${icon('code', 'icon', 12)} Python Async Fetcher
              </button>
              <button class="prompt-pill" data-prompt="Analyze this SMS: '8171 Benazir Program Rs 25000 approved, call 0312-xxxxxx'">
                ${icon('alertTriangle', 'icon', 12)} 8171 BISP Verification
              </button>
              <button class="prompt-pill" data-wsresearch="Pakistan digital payment fraud prevention PTA FIA">
                ${icon('search', 'icon', 12)} Deep Research: PK Cyber Safety
              </button>
              <button class="prompt-pill" data-tab="studio">
                ${icon('layers', 'icon', 12)} Open Creation Studio
              </button>
            </div>
          </div>

          <!-- Active Deep Research or Document Intelligence Result Panel -->
          ${(activeCap === 'research' || currentResearch) && currentResearch ? renderResearchResultCard(currentResearch) : ''}
          ${(activeCap === 'doc_intel' || currentDocIntel) && currentDocIntel ? renderDocIntelResultCard(currentDocIntel) : ''}
        </div>
      </section>

      <!-- 3. Unified Workspace Activity & Connected Ecosystem Hub -->
      <section class="ws-hub-section">
        <div class="container">
          <!-- Active / Incomplete Tasks Banner -->
          ${overview.activeTasks.length > 0 ? `
            <div class="ws-active-tasks-bar">
              <div class="ws-active-head">
                <span class="pulse-dot"></span>
                <strong>Active &amp; Incomplete Tasks (${overview.activeTasks.length})</strong>
              </div>
              <div class="ws-active-list">
                ${overview.activeTasks.slice(0, 3).map(t => `
                  <div class="ws-active-item">
                    <div>
                      <span class="ws-id-badge">${escapeHtml(t.id)}</span>
                      <span class="ws-item-title">${escapeHtml((t.goal || '').slice(0, 72))}</span>
                      <span class="ws-status-pill">${escapeHtml(t.status)}</span>
                    </div>
                    <button type="button" class="ws-resume-btn" data-wsopenmission="${t.id}">
                      ${icon('arrowRight', 'icon', 13)} <span>Open in Mission Mode</span>
                    </button>
                  </div>
                `).join('')}
              </div>
            </div>
          ` : ''}

          <!-- 6-Module Ecosystem Directory -->
          <div class="section-header-centered" style="margin-bottom: 24px;">
            <span class="badge badge-cyan" style="margin-bottom: 8px;">Connected Ecosystem</span>
            <h2>Unified MAHA Capabilities</h2>
            <p>Switch seamlessly between specialized modules while preserving active work, history, and deliverable links.</p>
          </div>

          <div class="ws-modules-grid">
            <div class="ws-module-card" data-tab="maha">
              <div class="ws-mod-top">
                <div class="feature-icon-box">${icon('sparkles', 'icon', 20)}</div>
                <span class="ws-mod-count">${overview.counts.chats} Sessions</span>
              </div>
              <h3>General AI Assistant</h3>
              <p>Direct streaming chat, coding, reasoning, multimodal uploads, and voice notes.</p>
            </div>

            <div class="ws-module-card" data-tab="mission">
              <div class="ws-mod-top">
                <div class="feature-icon-box">${icon('zap', 'icon', 20)}</div>
                <span class="ws-mod-count">${overview.counts.missions} Missions</span>
              </div>
              <h3>Mission Mode</h3>
              <p>Goal decomposition, live tool execution, milestone tracking, and verified dossiers.</p>
            </div>

            <div class="ws-module-card" data-tab="security">
              <div class="ws-mod-top">
                <div class="feature-icon-box">${icon('shield', 'icon', 20)}</div>
                <span class="ws-mod-count">${overview.counts.investigations} Scans</span>
              </div>
              <h3>Security Investigation Lab</h3>
              <p>Forensic threat scoring, indicator extraction, and PECA 2016 safety guidance.</p>
            </div>

            <div class="ws-module-card" data-wscap="research">
              <div class="ws-mod-top">
                <div class="feature-icon-box">${icon('search', 'icon', 20)}</div>
                <span class="ws-mod-count">${overview.counts.research} Reports</span>
              </div>
              <h3>Deep Research</h3>
              <p>Live web search collection, source-preserving synthesis, and slide/report handoff.</p>
            </div>

            <div class="ws-module-card" data-wscap="doc_intel">
              <div class="ws-mod-top">
                <div class="feature-icon-box">${icon('fileText', 'icon', 20)}</div>
                <span class="ws-mod-count">${overview.counts.docs} Analyzed</span>
              </div>
              <h3>Document Intelligence</h3>
              <p>Entity extraction, executive summaries, and structured table conversion.</p>
            </div>

            <div class="ws-module-card" data-tab="workspace">
              <div class="ws-mod-top">
                <div class="feature-icon-box">${icon('layers', 'icon', 20)}</div>
                <span class="ws-mod-count">${overview.counts.deliverables} Exports</span>
              </div>
              <h3>Creation Studio</h3>
              <p>Validated PDF, DOCX, XLSX, CSV, PPTX, Markdown, and Code deliverables.</p>
            </div>

            <div class="ws-module-card ws-module-card-highlight" data-tab="workspace">
              <div class="ws-mod-top">
                <div class="feature-icon-box">${icon('shield', 'icon', 20)}</div>
                <span class="ws-mod-count">7-Step Flow</span>
              </div>
              <h3>Security Workspace</h3>
              <p>Unified Input, Investigation, Deep Research, Monitoring, Creation Studio, Report &amp; Export.</p>
            </div>
          </div>

          <!-- Recent Records & Cross-Module Activity Feed -->
          ${renderRecentRecordsGrid(overview)}
        </div>
      </section>

      <!-- 4. ABOUT DEVELOPER SECTION (Hubdar Hussain — Premium Blue Networking & Language Orbit) -->
      <section class="developer-section" id="about-developer-section">
        <div class="container">
          <div class="developer-card dev-card-network">
            <!-- Subtle Blue Networking SVG Layer -->
            <svg class="dev-network-svg" viewBox="0 0 900 420" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
              <defs>
                <radialGradient id="devGlowCenter" cx="50%" cy="38%" r="45%">
                  <stop offset="0%" stop-color="#38BDF8" stop-opacity="0.22" />
                  <stop offset="100%" stop-color="#0B1D42" stop-opacity="0" />
                </radialGradient>
              </defs>
              <rect width="900" height="420" fill="url(#devGlowCenter)" />
              <g stroke="#38BDF8" stroke-opacity="0.22" stroke-width="1.2" fill="none">
                <path d="M40,90 L180,140 L310,75 L450,145 L600,80 L740,135 L860,70" />
                <path d="M70,320 L210,250 L360,330 L520,260 L680,335 L830,275" />
                <path d="M180,140 L210,250 M450,145 L520,260 M600,80 L680,335 M310,75 L360,330" />
                <path class="dev-net-signal" d="M40,90 L180,140 L310,75 L450,145 L600,80 L740,135 L860,70" stroke="#7DD3FC" stroke-opacity="0.65" stroke-width="1.6" stroke-dasharray="14 140" />
                <path class="dev-net-signal dev-net-signal-2" d="M70,320 L210,250 L360,330 L520,260 L680,335 L830,275" stroke="#38BDF8" stroke-opacity="0.65" stroke-width="1.5" stroke-dasharray="12 130" />
              </g>
              <g fill="#7DD3FC" fill-opacity="0.55">
                <circle cx="40" cy="90" r="3" />
                <circle cx="180" cy="140" r="3.5" />
                <circle cx="310" cy="75" r="3" />
                <circle cx="450" cy="145" r="4" />
                <circle cx="600" cy="80" r="3" />
                <circle cx="740" cy="135" r="3.5" />
                <circle cx="860" cy="70" r="3" />
                <circle cx="70" cy="320" r="3" />
                <circle cx="210" cy="250" r="3.5" />
                <circle cx="360" cy="330" r="3" />
                <circle cx="520" cy="260" r="3.5" />
                <circle cx="680" cy="335" r="3" />
                <circle cx="830" cy="275" r="3" />
              </g>
            </svg>

            <div class="dev-card-content">
              <!-- Central Photo + 6-Language Circular Orbit -->
              <div class="dev-orbit-stage">
                <div class="dev-orbit-track" aria-hidden="true"></div>
                <div class="dev-photo-frame dev-photo-center">
                  <img
                    src="assets/hubdar_hussain.jpg"
                    alt="Hubdar Hussain"
                    class="dev-photo-img"
                    onerror="this.src='assets/maha_avatar_round.png'"
                  />
                </div>

                <div class="dev-orbit-ring" aria-label="Programming languages: Python, C, C++, Java, Kotlin, Ruby">
                  <!-- 1. Python -->
                  <div class="dev-orbit-slot" style="--angle: 0deg;">
                    <div class="dev-orbit-badge" title="Python">
                      <svg viewBox="0 0 32 32" width="24" height="24" aria-label="Python">
                        <path fill="#3776AB" d="M15.885 2.1c-7.1 0-6.651 3.07-6.651 3.07v3.19h6.752v.96H6.545S2 8.8 2 16.005s4.013 6.912 4.013 6.912h2.33v-3.323s-.126-4.013 3.95-4.013h6.688s3.825.062 3.825-3.7V5.86s.58-3.76-6.921-3.76zm-3.73 2.17a1.21 1.21 0 1 1 0 2.42 1.21 1.21 0 0 1 0-2.42z"/>
                        <path fill="#FFD43B" d="M16.115 29.9c7.1 0 6.651-3.07 6.651-3.07v-3.19h-6.752v-.96h9.441S30 23.2 30 15.995s-4.013-6.912-4.013-6.912h-2.33v3.323s.126 4.013-3.95 4.013h-6.688s-3.825-.062-3.825 3.7v6.02s-.58 3.76 6.921 3.76zm3.73-2.17a1.21 1.21 0 1 1 0-2.42 1.21 1.21 0 0 1 0 2.42z"/>
                      </svg>
                    </div>
                  </div>
                  <!-- 2. C -->
                  <div class="dev-orbit-slot" style="--angle: 60deg;">
                    <div class="dev-orbit-badge" title="C">
                      <svg viewBox="0 0 32 32" width="24" height="24" aria-label="C">
                        <polygon fill="#283593" points="16,2 28,9 28,23 16,30 4,23 4,9"/>
                        <path fill="#FFFFFF" d="M16.2 9.5c2.9 0 5.1 1.5 5.9 3.9l-3 1.2c-.5-1.2-1.5-1.9-2.9-1.9-2.1 0-3.4 1.4-3.4 3.4s1.3 3.4 3.4 3.4c1.4 0 2.4-.7 2.9-1.9l3 1.2c-.8 2.4-3 3.9-5.9 3.9-4 0-6.8-2.7-6.8-6.6s2.8-6.6 6.8-6.6z"/>
                      </svg>
                    </div>
                  </div>
                  <!-- 3. C++ -->
                  <div class="dev-orbit-slot" style="--angle: 120deg;">
                    <div class="dev-orbit-badge" title="C++">
                      <svg viewBox="0 0 32 32" width="24" height="24" aria-label="C++">
                        <polygon fill="#00599C" points="16,2 28,9 28,23 16,30 4,23 4,9"/>
                        <path fill="#FFFFFF" d="M13.5 11.2c2.1 0 3.7 1.1 4.3 2.8l-2.2.9c-.4-.9-1.1-1.4-2.1-1.4-1.5 0-2.4 1-2.4 2.5s.9 2.5 2.4 2.5c1 0 1.7-.5 2.1-1.4l2.2.9c-.6 1.7-2.2 2.8-4.3 2.8-2.9 0-5-2-5-4.8s2.1-4.8 5-4.8zm6.7 3.6h1.3v1.3h-1.3v1.3H19v-1.3h-1.3v-1.3H19v-1.3h1.2v1.3zm4.3 0h1.3v1.3h-1.3v1.3h-1.2v-1.3H22v-1.3h1.3v-1.3h1.2v1.3z"/>
                      </svg>
                    </div>
                  </div>
                  <!-- 4. Java -->
                  <div class="dev-orbit-slot" style="--angle: 180deg;">
                    <div class="dev-orbit-badge" title="Java">
                      <svg viewBox="0 0 32 32" width="24" height="24" aria-label="Java">
                        <path fill="#EA2D2E" d="M15.8 3.5c1.5 2.1-2.6 3.5-1.2 5.9 1.1 1.8-.8 3-.8 3s2.9-.9 1.9-3.1c-.9-1.9 1.9-3.2.1-5.8zm3.7 2.2c.9 1.6-2 2.7-.8 4.6.8 1.3-.6 2.2-.6 2.2s2.1-.6 1.5-2.3c-.6-1.4 1.3-2.5-.1-4.5z"/>
                        <path fill="#5382A1" d="M9 14.5h12.2v3.6c0 3.2-2.6 5.4-6.1 5.4S9 21.3 9 18.1v-3.6zm12.2.8h1.8a2.5 2.5 0 0 1 0 5h-1.8v-1.6h1.6a.9.9 0 0 0 0-1.8h-1.6v-1.6zM7 25.2h16.5v1.9H7z"/>
                      </svg>
                    </div>
                  </div>
                  <!-- 5. Kotlin -->
                  <div class="dev-orbit-slot" style="--angle: 240deg;">
                    <div class="dev-orbit-badge" title="Kotlin">
                      <svg viewBox="0 0 32 32" width="22" height="22" aria-label="Kotlin">
                        <defs>
                          <linearGradient id="kotlinGrad" x1="0%" y1="100%" x2="100%" y2="0%">
                            <stop offset="0%" stop-color="#0095D5"/>
                            <stop offset="50%" stop-color="#7F52FF"/>
                            <stop offset="100%" stop-color="#C711E1"/>
                          </linearGradient>
                        </defs>
                        <polygon fill="url(#kotlinGrad)" points="4,4 28,4 16,16 28,28 4,28"/>
                      </svg>
                    </div>
                  </div>
                  <!-- 6. Ruby -->
                  <div class="dev-orbit-slot" style="--angle: 300deg;">
                    <div class="dev-orbit-badge" title="Ruby">
                      <svg viewBox="0 0 32 32" width="22" height="22" aria-label="Ruby">
                        <polygon fill="#CC342D" points="10,4 22,4 29,12 16,28 3,12"/>
                        <polygon fill="#F4665E" points="10,4 22,4 16,12"/>
                        <polygon fill="#A41E17" points="3,12 16,12 16,28"/>
                        <polygon fill="#E0433A" points="29,12 16,12 16,28"/>
                      </svg>
                    </div>
                  </div>
                </div>
              </div>

              <h2 class="dev-name">Hubdar Hussain</h2>

              <div class="dev-roles">
                <span>Vibe Coder</span>
                <span class="dev-role-bullet">&bull;</span>
                <span>Website Developer</span>
              </div>

              <p class="dev-bio">
                Passionate software developer crafting high-performance, aesthetically refined web experiences and modern AI-driven applications. Focused on intuitive frontend design, clean system architectures, and reliable human-centric software.
              </p>

              <div class="dev-tags-group">
                <div class="dev-tag-item">
                  ${icon('code', 'icon', 14)} Full-Stack Craftsmanship
                </div>
                <div class="dev-tag-item">
                  ${icon('sparkles', 'icon', 14)} Clean Architecture
                </div>
                <div class="dev-tag-item">
                  ${icon('checkCircle', 'icon', 14)} Modern Web Engineering
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <!-- 5. Professional Footer -->
      <footer class="app-footer">
        <div class="container footer-inner">
          <div class="footer-brand">
            <img src="assets/maha_avatar_round.png" alt="Maha" style="width: 24px; height: 24px; border-radius: 6px;" />
            <strong style="color: var(--primary-navy); font-size: 0.95rem;">MAHA AI</strong>
            <span style="color: var(--text-muted); font-size: 0.85rem;">&bull; Unified Intelligence Platform</span>
          </div>

          <div class="footer-nav">
            <a href="javascript:void(0)" class="footer-nav-link" data-tab="home">Home</a>
            <a href="javascript:void(0)" class="footer-nav-link" data-tab="maha">MAHA AI</a>
            <a href="javascript:void(0)" class="footer-nav-link" data-tab="workspace">Security Workspace</a>
            <a href="#about-developer-section" class="footer-nav-link">About Developer</a>
          </div>

          <div class="footer-copy">
            &copy; 2026 MAHA AI. Developed by <strong>Hubdar Hussain</strong>. All rights reserved.
          </div>
        </div>
      </footer>
    </div>
  `;
}

function renderResearchResultCard(res) {
  return `
    <div class="ws-result-panel">
      <div class="ws-result-header">
        <div>
          <span class="ws-id-badge">${escapeHtml(res.id)}</span>
          <span class="ws-mod-badge">DEEP RESEARCH</span>
        </div>
        <div class="ws-handoff-actions">
          <button type="button" class="ws-handoff-btn primary" data-wsexportresearch="${res.id}" data-targetfmt="pptx">
            ${icon('presentation', 'icon', 13)} <span>Create Presentation (PPTX)</span>
          </button>
          <button type="button" class="ws-handoff-btn" data-wsexportresearch="${res.id}" data-targetfmt="pdf">
            ${icon('fileText', 'icon', 13)} <span>Export Report (PDF)</span>
          </button>
        </div>
      </div>
      <h3 class="ws-result-title">${escapeHtml(res.title || res.query)}</h3>
      <p class="ws-result-summary">${escapeHtml(res.executiveSummary || '')}</p>
      ${res.sources && res.sources.length > 0 ? `
        <div class="ws-sources-list">
          <div class="ws-sources-label">Verified Live Sources (${res.sources.length})</div>
          ${res.sources.map(s => `
            <div class="ws-source-row">
              <strong>${escapeHtml(s.title)}</strong>
              <span class="ws-source-url">${escapeHtml(s.url)}</span>
            </div>
          `).join('')}
        </div>
      ` : `<div class="ws-empty-note">No live web sources retrieved for this query.</div>`}
    </div>
  `;
}

function renderDocIntelResultCard(doc) {
  const ent = doc.entities || {};
  return `
    <div class="ws-result-panel">
      <div class="ws-result-header">
        <div>
          <span class="ws-id-badge">${escapeHtml(doc.id)}</span>
          <span class="ws-mod-badge">DOCUMENT INTELLIGENCE</span>
        </div>
        <div class="ws-handoff-actions">
          <button type="button" class="ws-handoff-btn primary" data-wsexportdoc="${doc.id}" data-targetfmt="pdf">
            ${icon('layers', 'icon', 13)} <span>Send to Creation Studio</span>
          </button>
          <button type="button" class="ws-handoff-btn" data-wsscandoc="${doc.id}">
            ${icon('shield', 'icon', 13)} <span>Scan in Security Lab</span>
          </button>
        </div>
      </div>
      <h3 class="ws-result-title">${escapeHtml(doc.fileName)} (${doc.charCount} chars)</h3>
      <p class="ws-result-summary">${escapeHtml(doc.executiveSummary || '')}</p>
      <div class="ws-entity-chips">
        <span class="ws-ent-chip">URLs: ${(ent.urls || []).length}</span>
        <span class="ws-ent-chip">Phones: ${(ent.phoneNumbers || []).length}</span>
        <span class="ws-ent-chip">Emails: ${(ent.emails || []).length}</span>
        <span class="ws-ent-chip">Amounts: ${(ent.monetaryAmounts || []).length}</span>
        <span class="ws-ent-chip">Urgency Cues: ${(ent.urgencyCues || []).length}</span>
      </div>
    </div>
  `;
}

function renderRecentRecordsGrid(overview) {
  const hasAny = overview.recentMissions.length || overview.recentInvestigations.length ||
    overview.recentResearch.length || overview.recentDocs.length || overview.recentDeliverables.length;

  if (!hasAny) return '';

  return `
    <div class="ws-recent-wrapper">
      <h3 class="ws-recent-heading">Recent Workspace Activity &amp; Deliverables</h3>
      <div class="ws-recent-grid">
        ${overview.recentDeliverables.map(d => `
          <div class="ws-recent-card">
            <div class="ws-rec-top">
              <span class="ws-id-badge">${escapeHtml((d.fileType || 'FILE').toUpperCase())}</span>
              <span class="ws-rec-mod">${escapeHtml(d.sourceModule || 'Studio')}</span>
            </div>
            <div class="ws-rec-title">${escapeHtml(d.fileName)}</div>
            <div class="ws-rec-sub">${escapeHtml(d.validationSummary || 'Validated Deliverable')}</div>
            <div class="ws-rec-actions">
              <button type="button" class="ws-mini-btn" data-downloadstudio="${d.id}">${icon('download', 'icon', 12)} Download</button>
              <button type="button" class="ws-mini-btn" data-openstudio="${d.id}">${icon('edit3', 'icon', 12)} Studio</button>
            </div>
          </div>
        `).join('')}

        ${overview.recentMissions.slice(0, 2).map(m => `
          <div class="ws-recent-card">
            <div class="ws-rec-top">
              <span class="ws-id-badge">${escapeHtml(m.id)}</span>
              <span class="ws-rec-mod">Mission (${escapeHtml(m.status || 'Completed')})</span>
            </div>
            <div class="ws-rec-title">${escapeHtml((m.goal || '').slice(0, 68))}</div>
            ${m.linkedDeliverables && m.linkedDeliverables.length ? `
              <div class="ws-linked-tag">Linked: ${escapeHtml(m.linkedDeliverables[0].fileName)}</div>
            ` : `<div class="ws-rec-sub">${escapeHtml(m.verdict || 'Evaluated')}</div>`}
            <div class="ws-rec-actions">
              <button type="button" class="ws-mini-btn" data-wsopenmission="${m.id}">${icon('eye', 'icon', 12)} Open</button>
              <button type="button" class="ws-mini-btn" data-wsexportmission="${m.id}">${icon('layers', 'icon', 12)} Studio</button>
            </div>
          </div>
        `).join('')}

        ${overview.recentInvestigations.slice(0, 2).map(inv => `
          <div class="ws-recent-card">
            <div class="ws-rec-top">
              <span class="ws-id-badge">${escapeHtml(inv.id)}</span>
              <span class="ws-rec-mod">Security Lab</span>
            </div>
            <div class="ws-rec-title">${escapeHtml((inv.inputContent || 'Artifact').slice(0, 68))}</div>
            ${inv.linkedDeliverables && inv.linkedDeliverables.length ? `
              <div class="ws-linked-tag">Linked: ${escapeHtml(inv.linkedDeliverables[0].fileName)}</div>
            ` : `<div class="ws-rec-sub">Risk: ${inv.report?.riskScore ?? 0}/100 (${escapeHtml(inv.report?.verdict || 'Evaluated')})</div>`}
            <div class="ws-rec-actions">
              <button type="button" class="ws-mini-btn" data-wsopensec="${inv.id}">${icon('eye', 'icon', 12)} Open</button>
              <button type="button" class="ws-mini-btn" data-wsexportsec="${inv.id}">${icon('layers', 'icon', 12)} PDF / Studio</button>
            </div>
          </div>
        `).join('')}

        ${overview.recentResearch.slice(0, 2).map(r => `
          <div class="ws-recent-card">
            <div class="ws-rec-top">
              <span class="ws-id-badge">${escapeHtml(r.id)}</span>
              <span class="ws-rec-mod">Deep Research</span>
            </div>
            <div class="ws-rec-title">${escapeHtml(r.title || r.query)}</div>
            ${r.linkedDeliverables && r.linkedDeliverables.length ? `
              <div class="ws-linked-tag">Linked: ${escapeHtml(r.linkedDeliverables[0].fileName)}</div>
            ` : `<div class="ws-rec-sub">${(r.sources || []).length} live sources verified</div>`}
            <div class="ws-rec-actions">
              <button type="button" class="ws-mini-btn" data-wsexportresearch="${r.id}" data-targetfmt="pptx">${icon('presentation', 'icon', 12)} Slides</button>
              <button type="button" class="ws-mini-btn" data-wsexportresearch="${r.id}" data-targetfmt="pdf">${icon('fileText', 'icon', 12)} PDF</button>
            </div>
          </div>
        `).join('')}
      </div>
    </div>
  `;
}

function escapeHtml(str) {
  if (str === null || str === undefined) return '';
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}
