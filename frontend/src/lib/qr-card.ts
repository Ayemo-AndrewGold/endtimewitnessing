/**
 * Renders a bespoke, high-contrast EndtimeWitness editorial QR card onto a Canvas.
 * Uses error-correction level H (30% recovery) so the brand emblem sits safely
 * in the center while every phone camera scans it reliably.
 */

function roundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
) {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}

function isFinderZone(row: number, col: number, count: number): boolean {
  const inTopLeft = row < 7 && col < 7;
  const inTopRight = row < 7 && col >= count - 7;
  const inBottomLeft = row >= count - 7 && col < 7;
  return inTopLeft || inTopRight || inBottomLeft;
}

function drawFinderEye(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  cell: number,
  outerColor: string,
  innerColor: string,
) {
  const size = cell * 7;
  ctx.fillStyle = outerColor;
  roundedRect(ctx, x, y, size, size, cell * 1.9);
  ctx.fill();

  ctx.fillStyle = "#ffffff";
  roundedRect(ctx, x + cell, y + cell, cell * 5, cell * 5, cell * 1.2);
  ctx.fill();

  ctx.fillStyle = innerColor;
  roundedRect(ctx, x + cell * 2, y + cell * 2, cell * 3, cell * 3, cell * 0.85);
  ctx.fill();
}

function wrapLines(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  maxLines: number,
): string[] {
  const words = text.trim().split(/\s+/).filter(Boolean);
  const lines: string[] = [];
  let current = "";

  for (let i = 0; i < words.length; i++) {
    const word = words[i];
    const test = current ? `${current} ${word}` : word;
    if (ctx.measureText(test).width > maxWidth && current) {
      lines.push(current);
      current = word;
      if (lines.length === maxLines - 1) {
        let last = current;
        let truncated = false;
        for (let j = i + 1; j < words.length; j++) {
          const candidate = `${last} ${words[j]}`;
          if (ctx.measureText(`${candidate}…`).width <= maxWidth) {
            last = candidate;
          } else {
            truncated = true;
            break;
          }
        }
        lines.push(truncated ? `${last.replace(/[.,;:\s]+$/, "")}…` : last);
        return lines;
      }
    } else {
      current = test;
    }
  }
  if (current) lines.push(current);
  return lines;
}

async function loadImage(src: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

export interface RenderedQrCard {
  dataUrl: string;
  blob: Blob;
}

export async function renderBrandedQrCard(
  url: string,
  title: string,
): Promise<RenderedQrCard> {
  const QRCode = await import("qrcode");
  const qr = QRCode.create(url, { errorCorrectionLevel: "H" });
  const count = qr.modules.size;
  const data = qr.modules.data;

  const W = 720;
  const H = 940;
  const canvas = document.createElement("canvas");
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas unavailable");

  // 1. Warm editorial linen backdrop
  const bgGrad = ctx.createLinearGradient(0, 0, W, H);
  bgGrad.addColorStop(0, "#faf6ee");
  bgGrad.addColorStop(0.55, "#f5efe3");
  bgGrad.addColorStop(1, "#ede6d6");
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, W, H);

  const glow = ctx.createRadialGradient(W / 2, 340, 40, W / 2, 340, 340);
  glow.addColorStop(0, "rgba(52, 86, 58, 0.12)");
  glow.addColorStop(1, "rgba(52, 86, 58, 0)");
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, W, H);

  ctx.strokeStyle = "rgba(52, 86, 58, 0.18)";
  ctx.lineWidth = 2;
  roundedRect(ctx, 22, 22, W - 44, H - 44, 30);
  ctx.stroke();

  ctx.fillStyle = "#34563a";
  roundedRect(ctx, W / 2 - 42, 22, 84, 5, 3);
  ctx.fill();

  // 2. Top brand header
  const logo = await loadImage("/images/brand-app-icon.png");
  ctx.textAlign = "center";
  ctx.fillStyle = "#34563a";
  ctx.font = '600 17px system-ui, -apple-system, "Segoe UI", sans-serif';
  ctx.fillText("ENDTIMEWITNESS", W / 2, 74);

  // 3. Elevated pure white QR frame
  const frameSize = 488;
  const frameX = (W - frameSize) / 2;
  const frameY = 104;

  ctx.save();
  ctx.shadowColor = "rgba(23, 37, 58, 0.12)";
  ctx.shadowBlur = 32;
  ctx.shadowOffsetY = 14;
  ctx.fillStyle = "#ffffff";
  roundedRect(ctx, frameX, frameY, frameSize, frameSize, 32);
  ctx.fill();
  ctx.restore();

  ctx.strokeStyle = "rgba(52, 86, 58, 0.14)";
  ctx.lineWidth = 1.5;
  roundedRect(ctx, frameX, frameY, frameSize, frameSize, 32);
  ctx.stroke();

  // 4. Rounded-dot QR matrix
  const quiet = 36;
  const qrArea = frameSize - quiet * 2;
  const cell = qrArea / count;
  const qrOriginX = frameX + quiet;
  const qrOriginY = frameY + quiet;

  const centerIdx = count / 2;
  const clearRadiusCells = count * 0.145;

  ctx.fillStyle = "#17253a";
  const dotRadius = cell * 0.44;
  for (let row = 0; row < count; row++) {
    for (let col = 0; col < count; col++) {
      if (!data[row * count + col]) continue;
      if (isFinderZone(row, col, count)) continue;

      const dx = col + 0.5 - centerIdx;
      const dy = row + 0.5 - centerIdx;
      if (Math.hypot(dx, dy) < clearRadiusCells) continue;

      const cx = qrOriginX + (col + 0.5) * cell;
      const cy = qrOriginY + (row + 0.5) * cell;
      ctx.beginPath();
      ctx.arc(cx, cy, dotRadius, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  drawFinderEye(ctx, qrOriginX, qrOriginY, cell, "#34563a", "#17253a");
  drawFinderEye(
    ctx,
    qrOriginX + (count - 7) * cell,
    qrOriginY,
    cell,
    "#34563a",
    "#17253a",
  );
  drawFinderEye(
    ctx,
    qrOriginX,
    qrOriginY + (count - 7) * cell,
    cell,
    "#34563a",
    "#17253a",
  );

  // Centered brand crest
  const crestR = Math.round(qrArea * 0.135);
  const crestX = W / 2;
  const crestY = frameY + frameSize / 2;
  ctx.fillStyle = "#ffffff";
  ctx.beginPath();
  ctx.arc(crestX, crestY, crestR + 5, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = "rgba(52, 86, 58, 0.22)";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(crestX, crestY, crestR, 0, Math.PI * 2);
  ctx.stroke();

  if (logo) {
    const drawSize = crestR * 1.4;
    ctx.save();
    ctx.beginPath();
    ctx.arc(crestX, crestY, crestR - 2, 0, Math.PI * 2);
    ctx.clip();
    ctx.drawImage(logo, crestX - drawSize / 2, crestY - drawSize / 2, drawSize, drawSize);
    ctx.restore();
  } else {
    ctx.fillStyle = "#34563a";
    ctx.font = "700 28px Georgia, serif";
    ctx.fillText("E", crestX, crestY + 10);
  }

  // 5. Editorial footer with WhatsApp timestamp clearance
  const pillW = 240;
  const pillH = 32;
  const pillY = frameY + frameSize + 34;
  ctx.fillStyle = "rgba(52, 86, 58, 0.11)";
  roundedRect(ctx, W / 2 - pillW / 2, pillY, pillW, pillH, 16);
  ctx.fill();

  ctx.fillStyle = "#34563a";
  ctx.font = '600 13px system-ui, -apple-system, "Segoe UI", sans-serif';
  ctx.fillText("ENDTIMEWITNESS LIBRARY", W / 2, pillY + 21);

  ctx.fillStyle = "#17253a";
  ctx.font = '500 32px Georgia, "Times New Roman", serif';
  const lines = wrapLines(ctx, title, W - 120, 3);
  const titleStartY = pillY + 76;
  lines.forEach((line, idx) => {
    ctx.fillText(line, W / 2, titleStartY + idx * 40);
  });

  ctx.fillStyle = "#6c675e";
  ctx.font = '400 17px system-ui, -apple-system, "Segoe UI", sans-serif';
  ctx.fillText("Point your phone camera to read", W / 2, H - 64);

  const dataUrl = canvas.toDataURL("image/png");
  const blob = await new Promise<Blob>((resolve, reject) => {
    canvas.toBlob(
      (b) => (b ? resolve(b) : reject(new Error("PNG export failed"))),
      "image/png",
    );
  });

  return { dataUrl, blob };
}
