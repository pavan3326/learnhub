// Certificate Template System — Registry & Types
// Each template is a pre-built HTML/CSS design with configurable overrides

export interface CertificateTemplateConfig {
  primaryColor: string;
  accentColor: string;
  fontFamily: string;
  organizationName: string;
  organizationLogoUrl: string;
  signatoryName: string;
  signatoryTitle: string;
  signatorySignatureUrl: string;
  secondSignatoryName: string;
  secondSignatoryTitle: string;
  secondSignatorySignatureUrl: string;
  showQrCode: boolean;
  showExpiry: boolean;
  showVerifyUrl: boolean;
  borderStyle: "ornamental" | "thin-rule" | "gradient" | "none";
  customHeaderText: string;
}

export interface CertificateTemplate {
  id: string;
  name: string;
  category: string;
  description: string;
  defaultConfig: CertificateTemplateConfig;
  previewColors: { bg: string; accent: string; text: string };
}

export interface CertificateRenderData {
  learnerName: string;
  certificationTitle: string;
  certificateNumber: string;
  issuedDate: string;
  expiresDate: string | null;
  organizationName: string;
  organizationLogoUrl: string;
  signatoryName: string;
  signatoryTitle: string;
  signatorySignatureUrl: string;
  secondSignatoryName: string;
  secondSignatoryTitle: string;
  secondSignatorySignatureUrl: string;
  qrCodeDataUrl: string;
  verifyUrl: string;
  showQrCode: boolean;
  showExpiry: boolean;
  showVerifyUrl: boolean;
}

const DEFAULT_CONFIG_BASE: CertificateTemplateConfig = {
  primaryColor: "#1e293b",
  accentColor: "#3b82f6",
  fontFamily: "Inter, sans-serif",
  organizationName: "LearnHub Academy",
  organizationLogoUrl: "",
  signatoryName: "",
  signatoryTitle: "",
  signatorySignatureUrl: "",
  secondSignatoryName: "",
  secondSignatoryTitle: "",
  secondSignatorySignatureUrl: "",
  showQrCode: true,
  showExpiry: true,
  showVerifyUrl: true,
  borderStyle: "thin-rule",
  customHeaderText: "CERTIFICATE OF COMPLETION",
};

// ─── Template Definitions ──────────────────────────────────────────────────

export const CERTIFICATE_TEMPLATES: CertificateTemplate[] = [
  {
    id: "executive-gold",
    name: "Executive Gold",
    category: "Premium",
    description: "Dark navy background with gold foil borders and serif typography. Ideal for leadership and executive programs.",
    defaultConfig: {
      ...DEFAULT_CONFIG_BASE,
      primaryColor: "#0f1b2d",
      accentColor: "#d4a853",
      fontFamily: "'Playfair Display', serif",
      borderStyle: "ornamental",
      customHeaderText: "CERTIFICATE OF ACHIEVEMENT",
    },
    previewColors: { bg: "#0f1b2d", accent: "#d4a853", text: "#f8fafc" },
  },
  {
    id: "modern-gradient",
    name: "Modern Gradient",
    category: "Modern",
    description: "Clean white layout with a blue-purple gradient accent strip. Perfect for technology and product certifications.",
    defaultConfig: {
      ...DEFAULT_CONFIG_BASE,
      primaryColor: "#1e293b",
      accentColor: "#6366f1",
      fontFamily: "'Plus Jakarta Sans', sans-serif",
      borderStyle: "gradient",
      customHeaderText: "CERTIFICATE OF COMPLETION",
    },
    previewColors: { bg: "#ffffff", accent: "#6366f1", text: "#1e293b" },
  },
  {
    id: "classic-formal",
    name: "Classic Formal",
    category: "Traditional",
    description: "Warm cream parchment background with ornamental borders and calligraphy-style title. Best for compliance and regulatory training.",
    defaultConfig: {
      ...DEFAULT_CONFIG_BASE,
      primaryColor: "#44403c",
      accentColor: "#92400e",
      fontFamily: "'Cormorant Garamond', serif",
      borderStyle: "ornamental",
      customHeaderText: "CERTIFICATE OF COMPLETION",
    },
    previewColors: { bg: "#faf6f1", accent: "#92400e", text: "#44403c" },
  },
  {
    id: "minimal-clean",
    name: "Minimal Clean",
    category: "Minimal",
    description: "Pure white canvas with thin borders and generous whitespace. A versatile default for any certification type.",
    defaultConfig: {
      ...DEFAULT_CONFIG_BASE,
      primaryColor: "#111827",
      accentColor: "#6b7280",
      fontFamily: "'Inter', sans-serif",
      borderStyle: "thin-rule",
      customHeaderText: "CERTIFICATE OF COMPLETION",
    },
    previewColors: { bg: "#ffffff", accent: "#6b7280", text: "#111827" },
  },
  {
    id: "corporate-bold",
    name: "Corporate Bold",
    category: "Corporate",
    description: "Brand-color header band with bold typography. Designed for sales enablement and corporate training programs.",
    defaultConfig: {
      ...DEFAULT_CONFIG_BASE,
      primaryColor: "#1e40af",
      accentColor: "#3b82f6",
      fontFamily: "'Montserrat', sans-serif",
      borderStyle: "none",
      customHeaderText: "CERTIFICATE OF COMPLETION",
    },
    previewColors: { bg: "#ffffff", accent: "#1e40af", text: "#1e293b" },
  },
  {
    id: "achievement-seal",
    name: "Achievement Seal",
    category: "Achievement",
    description: "Centered medallion seal with radial decorative pattern and warm tones. Perfect for milestone completions and awards.",
    defaultConfig: {
      ...DEFAULT_CONFIG_BASE,
      primaryColor: "#78350f",
      accentColor: "#d97706",
      fontFamily: "'DM Serif Display', serif",
      borderStyle: "thin-rule",
      customHeaderText: "CERTIFICATE OF ACHIEVEMENT",
    },
    previewColors: { bg: "#fffbeb", accent: "#d97706", text: "#78350f" },
  },
  {
    id: "dark-premium",
    name: "Dark Premium",
    category: "Dark",
    description: "Sleek black background with metallic silver accents and modern typography. Suited for developer and specialist certifications.",
    defaultConfig: {
      ...DEFAULT_CONFIG_BASE,
      primaryColor: "#e2e8f0",
      accentColor: "#94a3b8",
      fontFamily: "'Space Grotesk', sans-serif",
      borderStyle: "thin-rule",
      customHeaderText: "CERTIFICATE OF COMPLETION",
    },
    previewColors: { bg: "#0a0a0a", accent: "#94a3b8", text: "#e2e8f0" },
  },
  {
    id: "luxe-marble",
    name: "Luxe Marble",
    category: "Luxury",
    description: "Subtle marble texture background with thin gold double rules and elegant serif typography. For executive education programs.",
    defaultConfig: {
      ...DEFAULT_CONFIG_BASE,
      primaryColor: "#1c1917",
      accentColor: "#b8860b",
      fontFamily: "'Libre Baskerville', serif",
      borderStyle: "ornamental",
      customHeaderText: "CERTIFICATE OF EXCELLENCE",
    },
    previewColors: { bg: "#f5f5f4", accent: "#b8860b", text: "#1c1917" },
  },
];

export function getTemplate(templateId: string): CertificateTemplate | undefined {
  return CERTIFICATE_TEMPLATES.find((t) => t.id === templateId);
}

export function getDefaultTemplate(): CertificateTemplate {
  return CERTIFICATE_TEMPLATES.find((t) => t.id === "minimal-clean")!;
}

// ─── HTML/CSS Template Renderer ────────────────────────────────────────────

function getOrnamentalBorderCSS(accent: string): string {
  return `
    .cert-border { position: absolute; top: 16px; left: 16px; right: 16px; bottom: 16px; border: 3px double ${accent}; pointer-events: none; }
    .cert-border::before { content: ''; position: absolute; top: 6px; left: 6px; right: 6px; bottom: 6px; border: 1px solid ${accent}40; }
    .cert-corner { position: absolute; width: 40px; height: 40px; pointer-events: none; }
    .cert-corner svg { width: 100%; height: 100%; }
    .cert-corner-tl { top: 10px; left: 10px; }
    .cert-corner-tr { top: 10px; right: 10px; transform: scaleX(-1); }
    .cert-corner-bl { bottom: 10px; left: 10px; transform: scaleY(-1); }
    .cert-corner-br { bottom: 10px; right: 10px; transform: scale(-1); }
  `;
}

function getGradientBorderCSS(accent: string): string {
  return `
    .cert-gradient-strip { position: absolute; top: 0; left: 0; bottom: 0; width: 12px; background: linear-gradient(180deg, ${accent}, ${accent}88, ${accent}); }
    .cert-gradient-strip-right { position: absolute; top: 0; right: 0; bottom: 0; width: 3px; background: linear-gradient(180deg, ${accent}44, ${accent}22, ${accent}44); }
  `;
}

function getThinRuleBorderCSS(accent: string): string {
  return `
    .cert-thin-border { position: absolute; top: 20px; left: 20px; right: 20px; bottom: 20px; border: 1px solid ${accent}55; pointer-events: none; }
  `;
}

function getCornerSvg(accent: string): string {
  return `<svg viewBox="0 0 40 40" fill="none" xmlns="http://www.w3.org/2000/svg">
    <path d="M2 2 L38 2 L38 8 L8 8 L8 38 L2 38 Z" fill="${accent}" opacity="0.3"/>
    <path d="M0 0 L20 0 L20 3 L3 3 L3 20 L0 20 Z" fill="${accent}"/>
    <circle cx="5" cy="5" r="2" fill="${accent}"/>
  </svg>`;
}

function getMedallionSvg(accent: string): string {
  return `<svg viewBox="0 0 120 120" fill="none" xmlns="http://www.w3.org/2000/svg">
    <circle cx="60" cy="60" r="55" stroke="${accent}" stroke-width="2" opacity="0.3"/>
    <circle cx="60" cy="60" r="48" stroke="${accent}" stroke-width="1" opacity="0.2"/>
    ${Array.from({ length: 24 }, (_, i) => {
      const angle = (i * 15 * Math.PI) / 180;
      const x1 = 60 + 42 * Math.cos(angle);
      const y1 = 60 + 42 * Math.sin(angle);
      const x2 = 60 + 48 * Math.cos(angle);
      const y2 = 60 + 48 * Math.sin(angle);
      return `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${accent}" stroke-width="1" opacity="0.4"/>`;
    }).join("")}
    <circle cx="60" cy="60" r="35" stroke="${accent}" stroke-width="2"/>
    <text x="60" y="56" text-anchor="middle" fill="${accent}" font-size="18" font-family="serif">★</text>
    <text x="60" y="74" text-anchor="middle" fill="${accent}" font-size="8" font-family="sans-serif" letter-spacing="2">CERTIFIED</text>
  </svg>`;
}

function getBackgroundCSS(templateId: string, config: CertificateTemplateConfig): string {
  switch (templateId) {
    case "executive-gold":
      return `background: linear-gradient(135deg, ${config.primaryColor} 0%, #1a2744 50%, ${config.primaryColor} 100%);`;
    case "classic-formal":
      return `background: #faf6f1; background-image: url("data:image/svg+xml,%3Csvg width='60' height='60' viewBox='0 0 60 60' xmlns='http://www.w3.org/2000/svg'%3E%3Cg fill='none' fill-rule='evenodd'%3E%3Cg fill='%23d4c5a9' fill-opacity='0.08'%3E%3Cpath d='M36 34v-4h-2v4h-4v2h4v4h2v-4h4v-2h-4zm0-30V0h-2v4h-4v2h4v4h2V6h4V4h-4zM6 34v-4H4v4H0v2h4v4h2v-4h4v-2H6zM6 4V0H4v4H0v2h4v4h2V6h4V4H6z'/%3E%3C/g%3E%3C/g%3E%3C/svg%3E");`;
    case "dark-premium":
      return `background: #0a0a0a; background-image: radial-gradient(circle at 25% 25%, #1a1a2e 0%, transparent 50%), radial-gradient(circle at 75% 75%, #16213e 0%, transparent 50%);`;
    case "luxe-marble":
      return `background: #f5f5f4; background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='400' height='400'%3E%3Cfilter id='a'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='.015' numOctaves='4' stitchTiles='stitch'/%3E%3CfeColorMatrix values='0 0 0 0 0.9 0 0 0 0 0.9 0 0 0 0 0.88 0 0 0 0.15 0'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23a)'/%3E%3C/svg%3E");`;
    case "achievement-seal":
      return `background: linear-gradient(180deg, #fffbeb 0%, #fef3c7 100%);`;
    default:
      return `background: #ffffff;`;
  }
}

function getTextColor(templateId: string, config: CertificateTemplateConfig): string {
  if (templateId === "executive-gold" || templateId === "dark-premium") {
    return config.primaryColor; // light text on dark bg
  }
  return config.primaryColor;
}

export function renderCertificateHTML(
  templateId: string,
  config: CertificateTemplateConfig,
  data: CertificateRenderData
): string {
  const textColor = getTextColor(templateId, config);
  const mutedColor = templateId === "executive-gold" || templateId === "dark-premium" 
    ? `${config.primaryColor}bb` 
    : "#64748b";
  const bgCSS = getBackgroundCSS(templateId, config);

  let borderHTML = "";
  let borderCSS = "";
  switch (config.borderStyle) {
    case "ornamental":
      borderCSS = getOrnamentalBorderCSS(config.accentColor);
      borderHTML = `
        <div class="cert-border"></div>
        <div class="cert-corner cert-corner-tl">${getCornerSvg(config.accentColor)}</div>
        <div class="cert-corner cert-corner-tr">${getCornerSvg(config.accentColor)}</div>
        <div class="cert-corner cert-corner-bl">${getCornerSvg(config.accentColor)}</div>
        <div class="cert-corner cert-corner-br">${getCornerSvg(config.accentColor)}</div>
      `;
      break;
    case "gradient":
      borderCSS = getGradientBorderCSS(config.accentColor);
      borderHTML = `<div class="cert-gradient-strip"></div><div class="cert-gradient-strip-right"></div>`;
      break;
    case "thin-rule":
      borderCSS = getThinRuleBorderCSS(config.accentColor);
      borderHTML = `<div class="cert-thin-border"></div>`;
      break;
  }

  // Template-specific elements
  let medallionHTML = "";
  if (templateId === "achievement-seal") {
    medallionHTML = `<div style="position:absolute;top:50%;left:50%;transform:translate(-50%,-50%);opacity:0.08;width:300px;height:300px;">${getMedallionSvg(config.accentColor)}</div>`;
  }

  let headerBandHTML = "";
  if (templateId === "corporate-bold") {
    headerBandHTML = `<div style="position:absolute;top:0;left:0;right:0;height:80px;background:${config.accentColor};"></div>`;
  }

  const logoHTML = data.organizationLogoUrl
    ? `<img src="${data.organizationLogoUrl}" alt="" style="height:36px;max-width:160px;object-fit:contain;margin:0 auto 8px;" />`
    : "";

  const orgNameY = templateId === "corporate-bold" ? "color:#ffffff;" : `color:${mutedColor};`;

  // Signatory blocks
  const sig1HTML = data.signatoryName
    ? `<div style="text-align:center;min-width:180px;">
        ${data.signatorySignatureUrl ? `<img src="${data.signatorySignatureUrl}" alt="" style="height:40px;margin:0 auto 4px;display:block;" />` : `<div style="border-bottom:1px solid ${config.accentColor}66;width:140px;margin:0 auto 8px;"></div>`}
        <div style="font-size:11px;font-weight:600;color:${textColor};">${data.signatoryName}</div>
        <div style="font-size:9px;color:${mutedColor};">${data.signatoryTitle}</div>
      </div>`
    : `<div style="text-align:center;min-width:180px;">
        <div style="border-bottom:1px solid ${config.accentColor}66;width:140px;margin:0 auto 8px;"></div>
        <div style="font-size:9px;color:${mutedColor};">Authorized Signature</div>
      </div>`;

  const sig2HTML = data.secondSignatoryName
    ? `<div style="text-align:center;min-width:180px;">
        ${data.secondSignatorySignatureUrl ? `<img src="${data.secondSignatorySignatureUrl}" alt="" style="height:40px;margin:0 auto 4px;display:block;" />` : `<div style="border-bottom:1px solid ${config.accentColor}66;width:140px;margin:0 auto 8px;"></div>`}
        <div style="font-size:11px;font-weight:600;color:${textColor};">${data.secondSignatoryName}</div>
        <div style="font-size:9px;color:${mutedColor};">${data.secondSignatoryTitle}</div>
      </div>`
    : "";

  const qrHTML = data.showQrCode && data.qrCodeDataUrl
    ? `<div style="position:absolute;bottom:30px;right:40px;"><img src="${data.qrCodeDataUrl}" alt="QR" style="width:64px;height:64px;" /></div>`
    : "";

  const expiryLine = data.showExpiry && data.expiresDate
    ? `<span style="margin-left:24px;">Valid until: ${data.expiresDate}</span>`
    : "";

  const verifyLine = data.showVerifyUrl && data.verifyUrl
    ? `<div style="font-size:8px;color:${mutedColor};margin-top:4px;">Verify at: ${data.verifyUrl}</div>`
    : "";

  return `<!DOCTYPE html>
<html>
<head>
<meta charset="utf-8"/>
<style>
  @import url('https://fonts.googleapis.com/css2?family=Playfair+Display:wght@400;700&family=Plus+Jakarta+Sans:wght@400;600;700&family=Cormorant+Garamond:wght@400;600;700&family=Inter:wght@400;500;600;700&family=Montserrat:wght@400;600;700;800&family=DM+Serif+Display&family=DM+Sans:wght@400;500;700&family=Space+Grotesk:wght@400;500;700&family=Space+Mono&family=Libre+Baskerville:wght@400;700&family=JetBrains+Mono:wght@400;500&display=swap');

  * { margin: 0; padding: 0; box-sizing: border-box; }

  .cert-page {
    width: 297mm;
    height: 210mm;
    position: relative;
    overflow: hidden;
    font-family: ${config.fontFamily};
    ${bgCSS}
  }

  .cert-content {
    position: relative;
    z-index: 1;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    height: 100%;
    padding: 40px 60px;
    text-align: center;
  }

  ${borderCSS}
</style>
</head>
<body>
<div class="cert-page">
  ${borderHTML}
  ${medallionHTML}
  ${headerBandHTML}
  ${qrHTML}

  <div class="cert-content">
    ${logoHTML}
    <div style="font-size:13px;letter-spacing:3px;${orgNameY};margin-bottom:16px;font-weight:500;">
      ${data.organizationName.toUpperCase()}
    </div>

    <div style="font-size:14px;color:${config.accentColor};margin-bottom:6px;">✦</div>

    <h1 style="font-size:28px;font-weight:700;color:${textColor};letter-spacing:4px;margin-bottom:8px;">
      ${config.customHeaderText}
    </h1>

    <div style="width:100px;height:2px;background:${config.accentColor};margin:0 auto 20px;"></div>

    <div style="font-size:12px;color:${mutedColor};margin-bottom:8px;">This is to certify that</div>

    <div style="font-size:26px;font-weight:700;color:${textColor};margin-bottom:4px;padding:0 20px;">
      ${data.learnerName}
    </div>
    <div style="width:200px;height:1px;background:${config.accentColor}88;margin:0 auto 16px;"></div>

    <div style="font-size:12px;color:${mutedColor};margin-bottom:8px;">has successfully earned the certification</div>

    <div style="font-size:20px;font-weight:600;color:${config.accentColor};margin-bottom:20px;padding:0 40px;">
      "${data.certificationTitle}"
    </div>

    <div style="font-size:10px;color:${mutedColor};margin-bottom:24px;">
      Certificate #: ${data.certificateNumber}
      <span style="margin:0 12px;">•</span>
      Issued: ${data.issuedDate}
      ${expiryLine}
    </div>

    <div style="display:flex;align-items:flex-end;justify-content:center;gap:60px;margin-bottom:12px;">
      ${sig1HTML}
      ${sig2HTML}
    </div>

    ${verifyLine}
  </div>
</div>
</body>
</html>`;
}

// ─── Preview-ready render with sample data ─────────────────────────────────

export function renderPreviewHTML(
  templateId: string,
  config: CertificateTemplateConfig
): string {
  const sampleData: CertificateRenderData = {
    learnerName: "Priya Sharma",
    certificationTitle: "Advanced Portfolio Management",
    certificateNumber: "CERT-2026-A3F8K9",
    issuedDate: "March 11, 2026",
    expiresDate: config.showExpiry ? "March 11, 2027" : null,
    organizationName: config.organizationName || "LearnHub Academy",
    organizationLogoUrl: config.organizationLogoUrl,
    signatoryName: config.signatoryName || "Rajiv Mehta",
    signatoryTitle: config.signatoryTitle || "Chief Learning Officer",
    signatorySignatureUrl: config.signatorySignatureUrl,
    secondSignatoryName: config.secondSignatoryName,
    secondSignatoryTitle: config.secondSignatoryTitle,
    secondSignatorySignatureUrl: config.secondSignatorySignatureUrl,
    qrCodeDataUrl: "",
    verifyUrl: config.showVerifyUrl ? "learnhub.wealthforce.ai/verify/CERT-2026-A3F8K9" : "",
    showQrCode: config.showQrCode,
    showExpiry: config.showExpiry,
    showVerifyUrl: config.showVerifyUrl,
  };
  return renderCertificateHTML(templateId, config, sampleData);
}
