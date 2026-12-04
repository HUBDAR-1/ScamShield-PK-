/**
 * ScamShield PK - Emergency Response Center
 * Team ShieldForge
 */
import { icon } from '../icons.js';

export function renderEmergencyView() {
  return `
    <div class="container" style="max-width: 900px;">
      <div style="margin-bottom: 28px; text-align: center;">
        <span class="badge badge-critical" style="margin-bottom: 8px;">Incident Response Portal</span>
        <h2>Emergency Cybersecurity Action Center</h2>
        <p>If you have been scammed or suspect an unauthorized transaction, act immediately.</p>
      </div>

      <div class="grid-3" style="margin-bottom: 32px;">
        <div class="card" style="text-align: center; border-color: rgba(239, 68, 68, 0.4);">
          <div style="font-size: 2rem; color: var(--risk-critical-text); margin-bottom: 8px;">
            ${icon('phoneCall', 'icon', 32)}
          </div>
          <h3 style="margin-bottom: 4px;">FIA Cyber Crime</h3>
          <p style="font-size: 0.8rem; margin-bottom: 12px;">Toll-Free National Helpline</p>
          <a href="tel:1991" class="btn btn-danger" style="width: 100%; font-size: 1rem; font-weight: 700;">
            Dial 1991
          </a>
        </div>

        <div class="card" style="text-align: center; border-color: rgba(16, 185, 129, 0.4);">
          <div style="font-size: 2rem; color: var(--accent-emerald); margin-bottom: 8px;">
            ${icon('messageSquare', 'icon', 32)}
          </div>
          <h3 style="margin-bottom: 4px;">PTA Spam SMS</h3>
          <p style="font-size: 0.8rem; margin-bottom: 12px;">Forward SMS & Number</p>
          <a href="sms:4224" class="btn btn-primary" style="width: 100%; font-size: 1rem; font-weight: 700;">
            SMS to 4224
          </a>
        </div>

        <div class="card" style="text-align: center; border-color: rgba(6, 182, 212, 0.4);">
          <div style="font-size: 2rem; color: var(--accent-cyan); margin-bottom: 8px;">
            ${icon('externalLink', 'icon', 32)}
          </div>
          <h3 style="margin-bottom: 4px;">FIA E-Portal</h3>
          <p style="font-size: 0.8rem; margin-bottom: 12px;">Official Complaint System</p>
          <a href="https://complaints.fia.gov.pk" target="_blank" rel="noopener" class="btn btn-secondary" style="width: 100%; font-size: 0.9rem;">
            Open Portal
          </a>
        </div>
      </div>

      <div class="card">
        <h3 style="margin-bottom: 16px; display: flex; align-items: center; gap: 8px;">
          ${icon('alertTriangle', 'icon', 18)} 3-Step Emergency Checklist
        </h3>

        <div style="display: flex; flex-direction: column; gap: 16px;">
          <div style="display: flex; gap: 14px; align-items: flex-start;">
            <div style="width: 28px; height: 28px; border-radius: 50%; background: var(--risk-critical-bg); color: var(--risk-critical-text); display: flex; align-items: center; justify-content: center; font-weight: 700; flex-shrink: 0;">1</div>
            <div>
              <strong>Freeze Banking & Mobile Wallets Immediately:</strong>
              <p style="font-size: 0.875rem; margin-top: 4px;">
                Call your bank helpline to block your ATM card, internet banking, and mobile app. If using Easypaisa, dial <strong>3737</strong>. If JazzCash, dial <strong>4444</strong>. Demand a dispute/complaint reference number.
              </p>
            </div>
          </div>

          <div style="display: flex; gap: 14px; align-items: flex-start;">
            <div style="width: 28px; height: 28px; border-radius: 50%; background: var(--risk-warning-bg); color: var(--risk-warning-text); display: flex; align-items: center; justify-content: center; font-weight: 700; flex-shrink: 0;">2</div>
            <div>
              <strong>Preserve Digital Evidence:</strong>
              <p style="font-size: 0.875rem; margin-top: 4px;">
                Take screenshots of all WhatsApp messages, SMS notifications, transaction IDs (TRX IDs), and caller phone numbers. Do not delete the chat history.
              </p>
            </div>
          </div>

          <div style="display: flex; gap: 14px; align-items: flex-start;">
            <div style="width: 28px; height: 28px; border-radius: 50%; background: var(--risk-safe-bg); color: var(--risk-safe-text); display: flex; align-items: center; justify-content: center; font-weight: 700; flex-shrink: 0;">3</div>
            <div>
              <strong>Lodge Official FIA Cybercrime Report:</strong>
              <p style="font-size: 0.875rem; margin-top: 4px;">
                Submit your complaint online at <code>complaints.fia.gov.pk</code> or visit your local FIA Cybercrime Circle in person with your CNIC copy and evidence printout.
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  `;
}
