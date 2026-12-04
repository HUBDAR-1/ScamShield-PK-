/**
 * ScamShield PK - Threat Intelligence Directory
 * Team ShieldForge
 */
import { icon } from '../icons.js';

const SCAM_DATABASE = [
  {
    id: 1,
    title: '8171 Benazir Income Support / Ehsaas Fraud',
    category: 'Government Impersonation',
    risk: 'Critical',
    riskBadge: 'badge-critical',
    vector: 'SMS / WhatsApp',
    description: 'Fraudulent SMS claiming Rs. 25,000 or Rs. 35,000 relief funds approved. Demands contacting an unofficial 03xx mobile number or sending JazzCash fees.',
    prevention: 'Official 8171 messages ONLY originate from the 4-digit shortcode "8171". Government schemes never request advance registration charges.'
  },
  {
    id: 2,
    title: 'Bank Verification & Account Suspension Call',
    category: 'Financial Phishing',
    risk: 'Critical',
    riskBadge: 'badge-critical',
    vector: 'Voice Call (Vishing) / SMS',
    description: 'Callers impersonating SBP, HBL, Meezan, Easypaisa, or JazzCash claiming account will be permanently closed within 2 hours unless OTP/PIN is confirmed.',
    prevention: 'No Pakistani financial institution will ever request your OTP, debit card PIN, or CVV. Disconnect immediately.'
  },
  {
    id: 3,
    title: 'WhatsApp 6-Digit Verification Code Hijack',
    category: 'Account Takeover',
    risk: 'Critical',
    riskBadge: 'badge-critical',
    vector: 'SMS / Social Engineering',
    description: 'Scammers trigger a WhatsApp registration code to your number, then message from a friend\'s compromised account saying "I mistakenly sent my code to your number, please send it back".',
    prevention: 'Enable Two-Step Verification with a custom 6-digit PIN in WhatsApp settings. Never forward SMS codes to anyone.'
  },
  {
    id: 4,
    title: 'Fake Armed Forces / Customs Recruitment Notice',
    category: 'Employment Fraud',
    risk: 'High',
    riskBadge: 'badge-critical',
    vector: 'Social Media / WhatsApp PDF',
    description: 'Circulating fake advertisements for Pak Army, Navy, or Customs Inspector jobs requiring application processing fees deposited into personal mobile accounts.',
    prevention: 'All recruitment is published via official .gov.pk portals (joinpakarmy.gov.pk) and designated testing services (NTS/PTS).'
  },
  {
    id: 5,
    title: 'FBR Tax Refund / Penalty Notice SMS',
    category: 'Tax Phishing',
    risk: 'Suspicious',
    riskBadge: 'badge-warning',
    vector: 'SMS with Malicious Link',
    description: 'SMS claiming pending income tax refund or severe legal audit with a deceptive link leading to a cloned government portal requesting CNIC and banking details.',
    prevention: 'Access IRIS FBR solely through iris.fbr.gov.pk. Never click links sent in SMS.'
  },
  {
    id: 6,
    title: 'Guaranteed Canadian / Gulf Work Visa Scheme',
    category: 'Immigration Fraud',
    risk: 'High',
    riskBadge: 'badge-warning',
    vector: 'Facebook Ads / WhatsApp',
    description: 'Promises guaranteed overseas work visas with no qualifications required. Demands medical or visa processing fees into local private accounts.',
    prevention: 'Verify overseas employment promoters through the official Bureau of Emigration portal (beoe.gov.pk).'
  }
];

export function renderIntelView() {
  return `
    <div class="container">
      <div style="margin-bottom: 28px;">
        <h2>Active Pakistani Threat Intelligence</h2>
        <p>Verified repository of prevalent cyber fraud campaigns, indicators of compromise, and prevention protocols.</p>
      </div>

      <div class="grid-2">
        ${SCAM_DATABASE.map(item => `
          <div class="card card-glow">
            <div style="display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: 12px;">
              <div>
                <span class="badge ${item.riskBadge}" style="margin-bottom: 6px;">${item.risk} Risk</span>
                <h3 style="font-size: 1.15rem; margin-top: 4px;">${item.title}</h3>
              </div>
              <span style="font-size: 0.75rem; color: var(--text-muted); background: var(--bg-surface-elevated); padding: 4px 8px; border-radius: 4px;">
                ${item.vector}
              </span>
            </div>

            <p style="font-size: 0.875rem; margin-bottom: 14px; line-height: 1.5;">
              ${item.description}
            </p>

            <div style="background-color: var(--bg-surface-elevated); padding: 12px; border-radius: var(--radius-md); font-size: 0.8125rem; border-left: 3px solid var(--accent-emerald);">
              <strong>Defense Protocol:</strong> ${item.prevention}
            </div>
          </div>
        `).join('')}
      </div>
    </div>
  `;
}
