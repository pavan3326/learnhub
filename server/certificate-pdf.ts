// Server-side Certificate PDF Generator using pdfkit
// Generates premium A4 landscape certificates from template configs

import PDFDocument from "pdfkit";
import crypto from "crypto";
import { Writable } from "stream";

export interface CertTemplateConfig {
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

export interface CertRenderData {
  learnerName: string;
  certificationTitle: string;
  certificateNumber: string;
  issuedDate: string;
  expiresDate: string | null;
  organizationName: string;
}

interface GeneratedPDF {
  buffer: Buffer;
  hash: string;
}

function hexToRGB(hex: string): [number, number, number] {
  const h = hex.replace("#", "");
  return [parseInt(h.substring(0, 2), 16), parseInt(h.substring(2, 4), 16), parseInt(h.substring(4, 6), 16)];
}

function hexToRGBWithAlpha(hex: string, alpha: number): [number, number, number] {
  const [r, g, b] = hexToRGB(hex);
  // Blend with white for alpha simulation
  return [
    Math.round(r * alpha + 255 * (1 - alpha)),
    Math.round(g * alpha + 255 * (1 - alpha)),
    Math.round(b * alpha + 255 * (1 - alpha)),
  ];
}

// Template-specific background colors (for dark templates)
function getBackgroundRGB(templateId: string, config: CertTemplateConfig): [number, number, number] | null {
  switch (templateId) {
    case "executive-gold": return hexToRGB(config.primaryColor);
    case "dark-premium": return [10, 10, 10];
    case "classic-formal": return [250, 246, 241];
    case "achievement-seal": return [255, 251, 235];
    case "luxe-marble": return [245, 245, 244];
    default: return null; // white
  }
}

function getTextRGB(templateId: string, config: CertTemplateConfig): [number, number, number] {
  if (templateId === "executive-gold" || templateId === "dark-premium") {
    return hexToRGB(config.primaryColor);
  }
  return hexToRGB(config.primaryColor);
}

function getMutedRGB(templateId: string): [number, number, number] {
  if (templateId === "executive-gold") return [180, 175, 160];
  if (templateId === "dark-premium") return [148, 163, 184];
  return [100, 116, 139];
}

export async function generateCertificatePDF(
  templateId: string,
  config: CertTemplateConfig,
  data: CertRenderData,
): Promise<GeneratedPDF> {
  // A4 landscape: 841.89 x 595.28 points
  const doc = new PDFDocument({
    size: "A4",
    layout: "landscape",
    margins: { top: 40, bottom: 40, left: 50, right: 50 },
  });

  const w = 841.89;
  const h = 595.28;
  const accentRGB = hexToRGB(config.accentColor);
  const textRGB = getTextRGB(templateId, config);
  const mutedRGB = getMutedRGB(templateId);
  const bgRGB = getBackgroundRGB(templateId, config);

  // Collect PDF into buffer
  const chunks: Buffer[] = [];
  const writable = new Writable({
    write(chunk: Buffer, _encoding: BufferEncoding, callback: () => void) {
      chunks.push(chunk);
      callback();
    },
  });
  doc.pipe(writable);

  // ─── Background ────────────────────────────────────────────────
  if (bgRGB) {
    doc.rect(0, 0, w, h).fill(bgRGB);
  }

  // ─── Border ────────────────────────────────────────────────────
  switch (config.borderStyle) {
    case "ornamental": {
      // Outer double border
      doc.strokeColor(accentRGB).lineWidth(2.5).rect(28, 28, w - 56, h - 56).stroke();
      doc.lineWidth(0.8).rect(35, 35, w - 70, h - 70).stroke();
      // Corner accents (simple L-shapes)
      const cs = 30;
      const corners = [
        [35, 35], [w - 35, 35], [35, h - 35], [w - 35, h - 35]
      ];
      for (const [cx, cy] of corners) {
        const dx = cx < w / 2 ? 1 : -1;
        const dy = cy < h / 2 ? 1 : -1;
        doc.save()
          .strokeColor(accentRGB)
          .lineWidth(2)
          .moveTo(cx, cy)
          .lineTo(cx + cs * dx, cy)
          .moveTo(cx, cy)
          .lineTo(cx, cy + cs * dy)
          .stroke()
          .restore();
        // Corner dot
        doc.circle(cx, cy, 3).fill(accentRGB);
      }
      break;
    }
    case "gradient": {
      // Left accent strip
      doc.rect(0, 0, 10, h).fill(accentRGB);
      // Right thin strip
      doc.rect(w - 3, 0, 3, h).fill(hexToRGBWithAlpha(config.accentColor, 0.3));
      break;
    }
    case "thin-rule": {
      doc.strokeColor(hexToRGBWithAlpha(config.accentColor, 0.4)).lineWidth(0.5).rect(30, 30, w - 60, h - 60).stroke();
      break;
    }
  }

  // ─── Medallion for achievement-seal ────────────────────────────
  if (templateId === "achievement-seal") {
    doc.save();
    doc.opacity(0.06);
    doc.strokeColor(accentRGB).lineWidth(2);
    doc.circle(w / 2, h / 2, 180).stroke();
    doc.circle(w / 2, h / 2, 160).stroke();
    doc.lineWidth(1);
    for (let i = 0; i < 24; i++) {
      const angle = (i * 15 * Math.PI) / 180;
      const x1 = w / 2 + 140 * Math.cos(angle);
      const y1 = h / 2 + 140 * Math.sin(angle);
      const x2 = w / 2 + 160 * Math.cos(angle);
      const y2 = h / 2 + 160 * Math.sin(angle);
      doc.moveTo(x1, y1).lineTo(x2, y2).stroke();
    }
    doc.restore();
  }

  // ─── Corporate Bold header band ────────────────────────────────
  if (templateId === "corporate-bold") {
    doc.rect(0, 0, w, 80).fill(accentRGB);
  }

  // ─── Content ──────────────────────────────────────────────────
  const centerX = w / 2;
  let y = templateId === "corporate-bold" ? 50 : 90;

  // Organization name
  const orgNameColor = templateId === "corporate-bold" ? [255, 255, 255] as [number, number, number] : mutedRGB;
  doc.fontSize(11).fillColor(orgNameColor);
  doc.text(data.organizationName.toUpperCase(), 0, y, { align: "center", characterSpacing: 3, width: w });
  y += 28;

  // Decorative star
  doc.fontSize(14).fillColor(accentRGB);
  doc.text("✦", 0, y, { align: "center", width: w });
  y += 24;

  // Header text
  doc.fontSize(24).fillColor(textRGB);
  doc.text(config.customHeaderText, 0, y, { align: "center", characterSpacing: 3, width: w });
  y += 36;

  // Decorative line
  doc.moveTo(centerX - 60, y).lineTo(centerX + 60, y).strokeColor(accentRGB).lineWidth(1.5).stroke();
  y += 20;

  // "This is to certify that"
  doc.fontSize(10).fillColor(mutedRGB);
  doc.text("This is to certify that", 0, y, { align: "center", width: w });
  y += 22;

  // Learner name
  doc.fontSize(22).fillColor(textRGB);
  doc.text(data.learnerName, 0, y, { align: "center", width: w });
  y += 30;

  // Name underline
  const nameWidth = doc.widthOfString(data.learnerName);
  doc.moveTo(centerX - nameWidth / 2, y).lineTo(centerX + nameWidth / 2, y)
    .strokeColor(hexToRGBWithAlpha(config.accentColor, 0.5)).lineWidth(0.5).stroke();
  y += 16;

  // "has successfully earned the certification"
  doc.fontSize(10).fillColor(mutedRGB);
  doc.text("has successfully earned the certification", 0, y, { align: "center", width: w });
  y += 22;

  // Certification title
  doc.fontSize(17).fillColor(accentRGB);
  doc.text(`"${data.certificationTitle}"`, 0, y, { align: "center", width: w });
  y += 30;

  // Details line
  doc.fontSize(8.5).fillColor(mutedRGB);
  let detailsText = `Certificate #: ${data.certificateNumber}    •    Issued: ${data.issuedDate}`;
  if (config.showExpiry && data.expiresDate) {
    detailsText += `    •    Valid until: ${data.expiresDate}`;
  }
  doc.text(detailsText, 0, y, { align: "center", width: w });
  y += 30;

  // Signatories
  const sigY = y;
  const sigStartX = config.secondSignatoryName ? centerX - 140 : centerX - 70;
  const sigGap = config.secondSignatoryName ? 180 : 0;

  // Signatory 1
  if (config.signatoryName) {
    const sx = sigStartX;
    doc.moveTo(sx, sigY + 20).lineTo(sx + 140, sigY + 20)
      .strokeColor(hexToRGBWithAlpha(config.accentColor, 0.4)).lineWidth(0.3).stroke();
    doc.fontSize(9).fillColor(textRGB);
    doc.text(config.signatoryName, sx, sigY + 24, { width: 140, align: "center" });
    doc.fontSize(7).fillColor(mutedRGB);
    doc.text(config.signatoryTitle, sx, sigY + 36, { width: 140, align: "center" });
  } else {
    // Default signature line
    doc.moveTo(sigStartX, sigY + 20).lineTo(sigStartX + 140, sigY + 20)
      .strokeColor(hexToRGBWithAlpha(config.accentColor, 0.4)).lineWidth(0.3).stroke();
    doc.fontSize(7).fillColor(mutedRGB);
    doc.text("Authorized Signature", sigStartX, sigY + 24, { width: 140, align: "center" });
  }

  // Signatory 2
  if (config.secondSignatoryName) {
    const sx = sigStartX + sigGap;
    doc.moveTo(sx, sigY + 20).lineTo(sx + 140, sigY + 20)
      .strokeColor(hexToRGBWithAlpha(config.accentColor, 0.4)).lineWidth(0.3).stroke();
    doc.fontSize(9).fillColor(textRGB);
    doc.text(config.secondSignatoryName, sx, sigY + 24, { width: 140, align: "center" });
    doc.fontSize(7).fillColor(mutedRGB);
    doc.text(config.secondSignatoryTitle, sx, sigY + 36, { width: 140, align: "center" });
  }

  // Verify URL footer
  if (config.showVerifyUrl) {
    doc.fontSize(7).fillColor(mutedRGB);
    doc.text(
      `Verify at learnhub.wealthforce.ai/verify/${data.certificateNumber}`,
      0, h - 50, { align: "center", width: w }
    );
  }

  // Finalize
  doc.end();

  // Wait for stream to flush
  const buffer = await new Promise<Buffer>((resolve) => {
    writable.on("finish", () => resolve(Buffer.concat(chunks)));
  });

  // SHA-256 hash
  const hash = crypto.createHash("sha256").update(buffer).digest("hex");

  return { buffer, hash };
}
