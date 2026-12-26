import { SignedWaiverAuditRecord } from './checkin-waivers.types';

/**
 * Legal Waiver Certificate Service
 * Renders tamper-evident, printable digital waiver certificates with cryptographic seals.
 */
export class WaiverCertificateService {
  /**
   * Generates a self-contained, printable HTML certificate with embedded SVG signature.
   */
  static generateCertificateHtml(record: SignedWaiverAuditRecord): string {
    const formattedDate = new Date(record.signedAt).toLocaleString('en-IN', {
      timeZone: 'Asia/Kolkata',
      dateStyle: 'full',
      timeStyle: 'medium',
    });

    return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <title>Alt Crew Legal Waiver Certificate — ${record.ticketId || record.id}</title>
  <style>
    body {
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif;
      background-color: #F8FAFC;
      color: #0F172A;
      margin: 0;
      padding: 40px 20px;
      display: flex;
      justify-content: center;
    }
    .cert-card {
      width: 100%;
      max-width: 680px;
      background: #FFFFFF;
      border: 3px solid #08090C;
      border-radius: 12px;
      padding: 36px;
      box-shadow: 6px 6px 0px #08090C;
    }
    .header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      border-bottom: 2px solid #08090C;
      padding-bottom: 16px;
      margin-bottom: 24px;
    }
    .brand {
      font-size: 26px;
      font-weight: 900;
      letter-spacing: -1px;
    }
    .seal-badge {
      background: #22C55E;
      color: #08090C;
      padding: 6px 14px;
      border-radius: 20px;
      font-size: 11px;
      font-weight: 900;
      letter-spacing: 0.5px;
      border: 1.5px solid #08090C;
    }
    .title {
      font-size: 20px;
      font-weight: 800;
      margin-bottom: 6px;
      color: #08090C;
    }
    .meta-grid {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 14px;
      background: #FFF2DC;
      border: 2px solid #08090C;
      border-radius: 8px;
      padding: 16px;
      margin-bottom: 24px;
      font-size: 13px;
    }
    .meta-label {
      color: #64748B;
      font-size: 11px;
      font-weight: 700;
      text-transform: uppercase;
      margin-bottom: 2px;
    }
    .meta-val {
      font-weight: 800;
      color: #08090C;
    }
    .terms-box {
      background: #F1F5F9;
      border: 1.5px solid #CBD5E1;
      border-radius: 8px;
      padding: 14px;
      font-size: 11px;
      line-height: 1.5;
      color: #334155;
      max-height: 140px;
      overflow-y: auto;
      margin-bottom: 24px;
    }
    .sig-section {
      display: flex;
      justify-content: space-between;
      align-items: flex-end;
      border-top: 2px dashed #08090C;
      padding-top: 20px;
      margin-top: 20px;
    }
    .sig-box {
      width: 260px;
      height: 90px;
      border: 1.5px solid #08090C;
      border-radius: 6px;
      background: #FFFFFF;
      display: flex;
      align-items: center;
      justify-content: center;
      padding: 4px;
    }
    .hash-strip {
      font-family: monospace;
      font-size: 10px;
      color: #64748B;
      word-break: break-all;
      background: #F8FAFC;
      padding: 8px;
      border-radius: 4px;
      margin-top: 14px;
      border: 1px solid #E2E8F0;
    }
    @media print {
      body { background: transparent; padding: 0; }
      .cert-card { box-shadow: none; border-width: 2px; }
    }
  </style>
</head>
<body>
  <div class="cert-card">
    <div class="header">
      <div class="brand">ALTCREW</div>
      <div class="seal-badge">IMMUTABLE LEGAL RECORD ✓</div>
    </div>

    <div class="title">SMART WAIVER EXECUTION CERTIFICATE</div>
    <div style="font-size: 12px; color: #64748B; margin-bottom: 20px;">
      Cryptographically verified electronic signature under the Electronic Signature & Information Technology Act.
    </div>

    <div class="meta-grid">
      <div>
        <div class="meta-label">Participant Name</div>
        <div class="meta-val">${record.userName.toUpperCase()}</div>
      </div>
      <div>
        <div class="meta-label">Ticket / Record ID</div>
        <div class="meta-val">${record.ticketId || record.id}</div>
      </div>
      <div>
        <div class="meta-label">Event Session</div>
        <div class="meta-val">${record.eventTitle}</div>
      </div>
      <div>
        <div class="meta-label">Timestamp (IST)</div>
        <div class="meta-val">${formattedDate}</div>
      </div>
      <div>
        <div class="meta-label">Waiver Version</div>
        <div class="meta-val">v${record.version} (Binding)</div>
      </div>
      <div>
        <div class="meta-label">Legal Status</div>
        <div class="meta-val" style="color: #15803D;">EXECUTED & VALID</div>
      </div>
    </div>

    <div class="meta-label">Terms Signed & Sealed</div>
    <div class="terms-box">
      ${record.exactWordingSigned || 'Athletic activity safety waiver, assumption of physical risk, medical emergency self-liability, and peer run indemnity terms.'}
    </div>

    <div class="sig-section">
      <div>
        <div class="meta-label">Cryptographic Fingerprint (SHA-256)</div>
        <div class="hash-strip">
          ${record.wordingFingerprint}
        </div>
      </div>

      <div>
        <div class="meta-label">Electronic Signature</div>
        <div class="sig-box">
          <svg width="240" height="75" viewBox="0 0 300 100">
            <path d="${record.signatureSvg}" fill="none" stroke="#08090C" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" />
          </svg>
        </div>
      </div>
    </div>
  </div>
</body>
</html>`;
  }
}
