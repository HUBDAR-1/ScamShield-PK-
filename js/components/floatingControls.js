/**
 * MAHA AI - Floating Developer Credit Badge & Scroll-To-Top Button
 * Developer: Hubdar Hussain (Vibe Coder · Website Developer)
 */
import { icon } from '../icons.js';
import { store } from '../store.js';

export function renderFloatingControls() {
  const state = store.getState();
  const isDismissed = state.isBadgeDismissed;

  return `
    <!-- 1. Floating Developer Credit Badge (Bottom-Left) -->
    ${!isDismissed ? `
      <div class="floating-dev-badge" id="floating-dev-badge" title="Developer Portfolio">
        <img 
          src="assets/hubdar_hussain.jpg" 
          alt="Hubdar Hussain" 
          class="dev-badge-avatar" 
          onerror="this.src='assets/maha_avatar_round.png'"
        />
        <div class="dev-badge-text-box" id="dev-badge-click-target">
          <span class="dev-badge-sub">Website by</span>
          <span class="dev-badge-name">Hubdar Hussain</span>
        </div>
        <button type="button" class="dev-badge-close" id="dismiss-dev-badge-btn" title="Dismiss credit">
          ${icon('x', 'icon', 12)}
        </button>
      </div>
    ` : ''}

    <!-- 2. Floating Scroll-To-Top Button (Bottom-Right) -->
    <button type="button" class="scroll-top-btn" id="scroll-top-btn" title="Scroll to top">
      ${icon('chevronUp', 'icon', 20)}
    </button>
  `;
}
