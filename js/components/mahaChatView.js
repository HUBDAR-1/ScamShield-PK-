/**
 * MAHA AI - Vonza & Modern AI Chat Interface with Voice Recorder Integration
 * Developer: Hubdar Hussain (Vibe Coder · Website Developer)
 */
import { icon } from '../icons.js';
import { store, getRandomGreeting } from '../store.js';
import { formatStreamingMarkdown } from '../services/markdownService.js';

export function renderMahaChatView(chatState = {}) {
  const state = store.getState();
  const currentSession = store.getCurrentSession();
  const messages = currentSession ? currentSession.messages : [];
  const greeting = (currentSession && currentSession.welcomeGreeting) ? currentSession.welcomeGreeting : getRandomGreeting();
  const pendingAttachments = state.pendingAttachments || [];
  const isGenerating = chatState.isGenerating || false;
  const sessions = state.chatSessions || [];
  const q = (state.searchQuery || '').toLowerCase();

  const filteredSessions = q 
    ? sessions.filter(s => (s.title || '').toLowerCase().includes(q))
    : sessions;

  return `
    <div class="chat-page-layout">
      <!-- 1. Left Sidebar (Collapsible on mobile) -->
      <aside class="chat-sidebar" id="chat-sidebar">
        <div class="sidebar-header">
          <div class="sidebar-brand-name">
            <img src="assets/maha_avatar_round.png" alt="Maha" style="width: 26px; height: 26px; border-radius: 6px;" />
            <span>MAHA AI</span>
          </div>
          <button type="button" class="btn-icon" id="sidebar-toggle-btn" title="Toggle Sidebar">
            ${icon('chevronLeft', 'icon', 18)}
          </button>
        </div>

        <div class="sidebar-actions-bar">
          <button type="button" class="new-chat-btn" id="sidebar-new-chat-btn">
            ${icon('plus', 'icon', 16)}
            <span>New Chat</span>
          </button>

          <div class="sidebar-search-box">
            ${icon('search', 'icon', 14)}
            <input 
              type="text" 
              class="sidebar-search-input" 
              id="sidebar-search-input" 
              placeholder="Search chats..." 
              value="${state.searchQuery || ''}"
            />
          </div>
        </div>

        <div class="sidebar-section-title">Chats</div>

        <div class="sidebar-sessions-list">
          ${filteredSessions.map(sess => `
            <div class="session-tab-item ${sess.id === state.currentSessionId ? 'active' : ''}" data-sessionid="${sess.id}">
              <div class="session-tab-title" title="${sess.title}">
                ${sess.title || 'Conversation'}
              </div>
              ${sessions.length > 1 ? `
                <button type="button" class="session-delete-btn" data-delsession="${sess.id}" title="Delete session">
                  ${icon('trash2', 'icon', 12)}
                </button>
              ` : ''}
            </div>
          `).join('')}
        </div>

        <div class="sidebar-footer">
          <div class="user-profile-card">
            <img src="assets/hubdar_hussain.jpg" alt="Hubdar Hussain" class="user-avatar-small" onerror="this.src='assets/maha_avatar_round.png'" />
            <div style="display: flex; flex-direction: column;">
              <span class="user-name-small">Hubdar Hussain</span>
              <span class="user-status-small">Developer • Gemini Active</span>
            </div>
          </div>
        </div>
      </aside>

      <!-- 2. Main Chat Workspace Panel (Three-Region Layout: Header, Scroll Container, Centered Composer) -->
      <main class="chat-workspace-panel" id="chat-workspace-panel">
        <!-- Region 1: Top Agent Bar -->
        <div class="chat-top-bar">
          <button type="button" class="btn-icon mobile-sidebar-trigger" id="mobile-sidebar-trigger" style="display: none; margin-right: 12px;">
            ${icon('menu', 'icon', 20)}
          </button>
          <div class="agent-selector-pill">
            <span class="pulse-dot"></span>
            <span>Maha — Executive AI Specialist</span>
            <span style="color: var(--text-muted); font-size: 0.75rem;">(Gemini Flash Active)</span>
          </div>
        </div>

        <!-- Region 2: Independently Scrollable Message Container -->
        <div class="chat-messages-container" id="chat-messages-container">
          <div class="chat-messages-inner" id="chat-messages-inner">
            ${messages.length === 0 ? `
              <div class="chat-welcome-container">
                <div class="welcome-avatar-wrap">
                  <img src="assets/maha_avatar_round.png" alt="Maha AI" class="welcome-avatar-img" />
                </div>
                <h1 class="welcome-heading">${greeting.heading}</h1>
                <p class="welcome-subtitle">${greeting.subtitle}</p>
              </div>
            ` : `
              ${messages.map((m, idx) => renderMessageBubble(m, idx)).join('')}
            `}
          </div>
        </div>

        <!-- Floating Jump to Latest Button -->
        <button type="button" id="chat-jump-latest-btn" class="chat-jump-btn" style="display: none;" title="Scroll to bottom">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M12 5v14M19 12l-7 7-7-7"/></svg>
          <span>Jump to latest</span>
        </button>

        <!-- Region 3: Bottom Centered Message Composer Bar -->
        <div class="chat-bottom-input-bar">
          <div class="unified-input-container">
            <div class="unified-input-card">
              <!-- Pending Attachments -->
              ${pendingAttachments.length > 0 ? `
                <div class="attachment-preview-tray">
                  ${pendingAttachments.map((att, i) => `
                    <div class="attachment-pill">
                      ${att.thumbnail ? `
                        <img src="${att.thumbnail}" class="attachment-thumbnail" alt="${att.name}" />
                      ` : `
                        ${icon('fileText', 'icon', 14)}
                      `}
                      <span style="max-width: 140px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap;">
                        ${att.name}
                      </span>
                      <button type="button" class="attachment-remove-btn" data-removeidx="${i}">
                        ${icon('x', 'icon', 12)}
                      </button>
                    </div>
                  `).join('')}
                </div>
              ` : ''}

              <!-- Integrated Real-Time Voice Recorder Tray (WhatsApp-Style) -->
              <div class="voice-recorder-tray" id="voice-recorder-tray" style="display: none;">
                <div class="voice-rec-left">
                  <span class="voice-rec-indicator">
                    <span class="rec-dot"></span>
                    <span class="rec-label" id="voice-rec-status-label">REC</span>
                  </span>
                  <span class="voice-rec-timer" id="voice-rec-timer">00:00</span>
                </div>
                <div class="voice-rec-center">
                  <canvas id="voice-waveform-canvas" width="280" height="34"></canvas>
                  <audio id="voice-playback-preview" style="display: none;" controls></audio>
                </div>
                <div class="voice-rec-actions">
                  <button type="button" class="voice-btn voice-pause-btn" id="voice-pause-btn" title="Pause recording">
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor"><rect width="4" height="16" x="6" y="4" rx="1"/><rect width="4" height="16" x="14" y="4" rx="1"/></svg>
                  </button>
                  <button type="button" class="voice-btn voice-resume-btn" id="voice-resume-btn" style="display: none;" title="Resume recording">
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor"><polygon points="5 3 19 12 5 21 5 3"/></svg>
                  </button>
                  <button type="button" class="voice-btn voice-cancel-btn" id="voice-cancel-btn" title="Cancel recording">
                    ${icon('trash2', 'icon', 14)}
                  </button>
                  <button type="button" class="voice-btn voice-send-btn" id="voice-send-btn" title="Send Voice Message">
                    ${icon('send', 'icon', 14)}
                  </button>
                </div>
              </div>

              <!-- Standard Textarea -->
              <textarea 
                id="chat-user-input" 
                class="unified-textarea" 
                placeholder="Message Maha AI... (Shift+Enter for newline, Ctrl+V to paste screenshot)"
                rows="1"
              ></textarea>

              <!-- Controls Toolbar -->
              <div class="unified-toolbar" id="chat-unified-toolbar">
                <div class="toolbar-left-actions">
                  <input type="file" id="chat-universal-file-input" style="display: none;" multiple accept=".pdf,.doc,.docx,.txt,.csv,image/png,image/jpeg,image/webp" />
                  <input type="file" id="chat-image-file-input" style="display: none;" accept="image/png,image/jpeg,image/webp" />

                  <!-- Attachments Dropup -->
                  <button type="button" class="toolbar-btn" id="chat-open-dropup-btn" title="Attach files">
                    ${icon('plus', 'icon', 16)}
                  </button>

                  <div class="attachment-dropup-menu" id="chat-attachment-dropup-menu" style="display: none;">
                    <button type="button" class="attachment-menu-item" id="chat-menu-upload-docs-btn">
                      ${icon('fileText', 'icon', 16)} Upload Documents (PDF, DOC, TXT)
                    </button>
                    <button type="button" class="attachment-menu-item" id="chat-menu-upload-images-btn">
                      ${icon('image', 'icon', 16)} Upload Images / Screenshots
                    </button>
                  </div>

                  <!-- Quick Image -->
                  <button type="button" class="toolbar-btn" id="chat-quick-image-btn" title="Upload Image / Screenshot">
                    ${icon('image', 'icon', 16)}
                  </button>

                  <!-- Real Voice Recorder Mic Button -->
                  <button type="button" class="toolbar-btn" id="chat-toggle-voice-btn" title="Hold or Click to Record Voice Note">
                    ${icon('mic', 'icon', 16)}
                  </button>
                </div>

                <!-- Action Button (Send / Stop) -->
                <div id="chat-action-btn-container">
                  ${isGenerating ? `
                    <button type="button" class="chat-stop-btn" id="stop-generation-btn" title="Stop generating">
                      <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor"><rect width="18" height="18" x="3" y="3" rx="2"/></svg>
                      <span>Stop</span>
                    </button>
                  ` : `
                    <button type="button" class="toolbar-send-btn" id="chat-send-btn" title="Send message">
                      ${icon('send', 'icon', 18)}
                    </button>
                  `}
                </div>
              </div>
            </div>
          </div>
        </div>
      </main>
    </div>
  `;
}

export function renderMessageBubble(msg, idx) {
  const isMaha = msg.role === 'model' || msg.role === 'assistant';
  const formatted = formatStreamingMarkdown(msg.text || '', false);

  if (isMaha) {
    // Maha Response: Direct on chat background, transparent, NO message box or card border
    return `
      <div class="chat-row assistant-row" data-msgindex="${idx}">
        <div class="assistant-content-wrapper">
          <div class="assistant-meta-header">
            <div class="assistant-avatar-box">
              <img src="assets/maha_avatar_round.png" alt="Maha AI" class="assistant-avatar-img" />
            </div>
            <span class="assistant-name-label">Maha AI</span>
            <span class="bubble-timestamp">${msg.timestamp || ''}</span>
          </div>

          <div class="assistant-body-content">
            ${msg.audio ? `
              <div class="voice-note-player-card">
                <audio controls src="${msg.audio.base64 || ''}" class="voice-html5-player"></audio>
              </div>
            ` : ''}
            ${formatted}
          </div>

          <div class="assistant-actions-tray">
            <button type="button" class="msg-action-btn copy-msg-btn" data-msgtext="${encodeURIComponent(msg.text || '')}" title="Copy response">
              ${icon('copy', 'icon', 12)} <span>Copy</span>
            </button>
            <button type="button" class="msg-action-btn regen-msg-btn" data-msgidx="${idx}" title="Regenerate response">
              ${icon('rotateCcw', 'icon', 12)} <span>Regenerate</span>
            </button>
            <button type="button" class="msg-action-btn export-studio-msg-btn" data-msgidx="${idx}" title="Export response in Creation Studio">
              ${icon('layers', 'icon', 12)} <span>Export in Studio</span>
            </button>
            <button type="button" class="msg-action-btn escalate-mission-msg-btn" data-msgidx="${idx}" title="Continue as Mission Mode task">
              ${icon('zap', 'icon', 12)} <span>Run as Mission</span>
            </button>
          </div>
        </div>
      </div>
    `;
  }

  // User Message: Light Sky-Blue Bubble (#E0F2FE), Right-Aligned
  return `
    <div class="chat-row user-row" data-msgindex="${idx}">
      <div class="user-bubble-wrapper">
        <div class="chat-bubble user">
          ${msg.audio ? `
            <div class="voice-note-player-card">
              <audio controls src="${msg.audio.base64 || ''}" class="voice-html5-player"></audio>
            </div>
          ` : ''}
          ${msg.text && (!msg.audio || msg.text !== 'Voice Message') ? `<div class="bubble-body">${formatted}</div>` : ''}
        </div>
        <div class="user-meta-footer">
          <span class="bubble-timestamp">${msg.timestamp || ''}</span>
        </div>
      </div>
    </div>
  `;
}
