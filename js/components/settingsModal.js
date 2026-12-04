/**
 * MAHA AI - Secure Settings, Gemini API Setup Guidance & Account-Ready Status Modal
 * Never exposes or stores API keys in frontend source or LocalStorage.
 * Developer: Hubdar Hussain (Vibe Coder · Website Developer)
 */
import { icon } from '../icons.js';
import { store } from '../store.js';
import { authService } from '../services/authService.js';

export function renderSettingsModal(modalState = {}) {
  const state = store.getState();
  const conn = state.aiConnection || {};
  const principal = authService.getCurrentPrincipal();
  const statusLabel = conn.statusLabel || (conn.isConnected ? 'Gemini Connected' : 'Gemini Not Configured');
  const statusColor = statusLabel === 'Gemini Connected' ? '#047857' : (statusLabel === 'Connection Error' ? '#DC2626' : '#B45309');

  return `
    <div class="modal-overlay" id="settings-modal-overlay">
      <div class="modal-card">
        <div class="modal-header-row">
          <div style="display: flex; align-items: center; gap: 10px;">
            <img src="assets/maha_avatar_round.png" alt="Maha" style="width: 32px; height: 32px; border-radius: 8px;" />
            <div>
              <h3 style="font-size: 1.15rem;">MAHA API &amp; Workspace Settings</h3>
              <p style="font-size: 0.775rem;">Secure Backend Gemini Configuration</p>
            </div>
          </div>
          <button type="button" class="btn-icon" id="close-settings-modal-btn">
            ${icon('x', 'icon', 18)}
          </button>
        </div>

        <div style="display: flex; flex-direction: column; gap: 14px;">
          <!-- Live Connection Status Box -->
          <div style="background-color: var(--bg-surface-elevated); padding: 12px 14px; border-radius: var(--radius-md); border: 1px solid var(--border-subtle);">
            <div style="display: flex; align-items: center; justify-content: space-between; margin-bottom: 6px;">
              <strong style="color: var(--primary-navy); font-size: 0.9rem;">Gemini Connection Status</strong>
              <span class="badge badge-cyan">Google Gemini</span>
            </div>
            <p style="font-size: 0.82rem; color: var(--text-secondary);">
              Status: <span style="color: ${statusColor}; font-weight: 700;">${statusLabel}</span>
            </p>
            ${conn.statusError ? `<p style="font-size: 0.78rem; color: #DC2626; margin-top: 4px;">Detail: ${conn.statusError}</p>` : ''}
            <p style="font-size: 0.78rem; color: var(--text-secondary); margin-top: 2px;">
              Active Model: <code style="font-weight: 700;">${conn.selectedModel || 'gemini-flash-lite-latest'}</code>
            </p>
          </div>

          <!-- API Setup Guidance -->
          <div style="background-color: #E0F2FE; padding: 12px 14px; border-radius: var(--radius-md); border: 1px solid #BAE6FD; font-size: 0.8rem; color: #0F172A;">
            <p style="color: #0F172A; font-weight: 600; margin-bottom: 6px;">
              To activate MAHA's AI capabilities, create a Gemini API key through Google AI Studio and configure it in MAHA's secure API settings.
            </p>
            <ol style="padding-left: 18px; margin: 0 0 8px 0; line-height: 1.5; color: #1E293B;">
              <li>Open Google AI Studio: <a href="https://aistudio.google.com/apikey" target="_blank" rel="noopener noreferrer" style="font-weight: 700; text-decoration: underline;">https://aistudio.google.com/apikey</a></li>
              <li>Create an API key.</li>
              <li>Return to MAHA.</li>
              <li>Enter your key below to store it securely in backend <code>.env</code>.</li>
              <li>Click <strong>Save &amp; Test Connection</strong>.</li>
            </ol>
          </div>

          <!-- Secure Backend Key Input (Never pre-filled or persisted in LocalStorage) -->
          <div>
            <label style="display: block; font-size: 0.825rem; font-weight: 600; color: var(--primary-navy); margin-bottom: 6px;">
              Configure / Update Gemini API Key (Stored Only in Backend .env)
            </label>
            <input
              type="password"
              id="settings-api-key-input"
              class="unified-textarea"
              style="min-height: 42px; padding: 10px 14px; border: 1px solid var(--border-strong); border-radius: var(--radius-md); font-family: var(--font-mono); font-size: 0.85rem;"
              value=""
              autocomplete="off"
              placeholder="${conn.isConnected ? 'Configured on backend (.env). Paste new key only to replace...' : 'Paste Gemini API key here...'}"
            />
            <p style="font-size: 0.74rem; color: var(--text-muted); margin-top: 4px;">
              Security: Keys are never written to browser LocalStorage or public JavaScript bundles.
            </p>
          </div>

          <!-- Account & Guest Mode Architecture Info -->
          <div style="background-color: #F8FAFC; padding: 10px 14px; border-radius: var(--radius-sm); border: 1px solid var(--border-subtle); font-size: 0.78rem; color: var(--text-secondary);">
            <strong>Workspace Account Mode:</strong> ${principal.displayName} (Guest Access Active &bull; Owner ID: <code>${principal.ownerId}</code>). Records are structured with <code>ownerId</code> scoping for future authenticated cloud sync.
          </div>

          <div style="display: flex; justify-content: flex-end; gap: 10px; margin-top: 4px; padding-top: 10px; border-top: 1px solid var(--border-subtle); flex-wrap: wrap;">
            <button type="button" class="btn btn-secondary" id="test-settings-api-btn">
              Test Connection
            </button>
            <button type="button" class="btn btn-secondary" id="close-settings-btn">
              Close
            </button>
            <button type="button" class="btn btn-primary" id="save-settings-api-btn">
              Save &amp; Test Connection
            </button>
          </div>
        </div>
      </div>
    </div>
  `;
}
