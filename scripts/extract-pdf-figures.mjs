#!/usr/bin/env node
import { execFileSync } from 'node:child_process';
import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import zlib from 'node:zlib';

const VISUAL_CUE_PATTERNS = [
  /الشكل\s*(المقابل|التالي|أدناه|المجاور|الآتي)/u,
  /في\s*الشكل/u,
  /(?:انظر|راجع|لاحظ)\s*(?:إلى\s*)?(?:الكتاب\s*)?(?:ال)?(شكل|رسم|صورة|جدول|مخطط)/u,
  /الرسم\s*(البياني|التوضيحي|التالي|أدناه|المقابل)/u,
  /المخطط\s*(التالي|المقابل|أدناه|التدفق)/u,
  /التمثيل\s*البياني/u,
  /من\s*خلال\s*(الشكل|الرسم|الجدول|الصورة)/u,
  /\b(figure|diagram|graph|chart|table|shown\s+below|look\s+at\s+the\s+(picture|diagram|figure))\b/i,
  /(المثلث|المستطيل|المربع|الدائرة|المضلع|متوازي\s*الأضلاع|الزاوية|قياس\s*الزاوية)\s*(أب\s*ج|ABC|المجاور|المقابل|أدناه)/u,
];

const REVERSED_ARABIC_HINT_RX =
  /(?:^|\s)(?:ة[\u0621-\u064A]{2,}|[\u0621-\u064A]{2,}لا|رظنا|لكش|مسر|لودج|ةروص|ةحفص)(?=\s|$|[.,:;()[\]{}])/u;

const MIRROR_BRACKETS = {
  '(': ')',
  ')': '(',
  '[': ']',
  ']': '[',
  '{': '}',
  '}': '{',
};

/**
 * Reconstructs logical Arabic order from Ghostscript `txtwrite` visual RTL lines
 * while preserving LTR alphanumeric sequences and bracket pairing.
 */
export function reconstructVisualRtlLine(line) {
  if (typeof line !== 'string' || !/[\u0600-\u06FF]/.test(line)) {
    return line;
  }
  if (!REVERSED_ARABIC_HINT_RX.test(line)) {
    return line;
  }

  // Split into LTR spans (Latin/digits/connectors) vs RTL/neutral segments
  const tokens = line.match(/[A-Za-z0-9][A-Za-z0-9.,:/_-]*|[^A-Za-z0-9]+/g);
  if (!tokens) return line;

  const transformed = tokens.reverse().map((tok) => {
    if (/^[A-Za-z0-9]/.test(tok)) {
      return tok;
    }
    return [...tok]
      .reverse()
      .map((ch) => MIRROR_BRACKETS[ch] || ch)
      .join('');
  });

  return transformed.join('').replace(/\s{2,}/g, ' ').trim();
}

export function normalizePdfVisualArabicText(rawText) {
  if (typeof rawText !== 'string' || !rawText) return '';
  return rawText
    .split(/\r?\n/)
    .map((line) => reconstructVisualRtlLine(line))
    .join('\n');
}

// ---- Pure Node PNG Decoder & Encoder (8-bit RGB/RGBA, filters 0-4) ----
const CRC_TABLE = (() => {
  const table = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) {
      c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    }
    table[n] = c >>> 0;
  }
  return table;
})();

function crc32(buf) {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) {
    c = CRC_TABLE[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  }
  return (c ^ 0xffffffff) >>> 0;
}

function paethPredictor(a, b, c) {
  const p = a + b - c;
  const pa = Math.abs(p - a);
  const pb = Math.abs(p - b);
  const pc = Math.abs(p - c);
  if (pa <= pb && pa <= pc) return a;
  if (pb <= pc) return b;
  return c;
}

export function decodePng(fileBuffer) {
  const signature = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
  if (!fileBuffer.subarray(0, 8).equals(signature)) {
    throw new Error('Invalid PNG signature');
  }

  let pos = 8;
  let width = 0;
  let height = 0;
  let bitDepth = 0;
  let colorType = 0;
  const idatChunks = [];

  while (pos < fileBuffer.length) {
    const length = fileBuffer.readUInt32BE(pos);
    const type = fileBuffer.subarray(pos + 4, pos + 8).toString('ascii');
    const data = fileBuffer.subarray(pos + 8, pos + 8 + length);
    pos += 12 + length;

    if (type === 'IHDR') {
      width = data.readUInt32BE(0);
      height = data.readUInt32BE(4);
      bitDepth = data[8];
      colorType = data[9];
    } else if (type === 'IDAT') {
      idatChunks.push(data);
    } else if (type === 'IEND') {
      break;
    }
  }

  if (bitDepth !== 8 || (colorType !== 2 && colorType !== 6)) {
    throw new Error(`Unsupported PNG format (bitDepth=${bitDepth}, colorType=${colorType})`);
  }

  const bpp = colorType === 6 ? 4 : 3;
  const stride = width * bpp;
  const raw = zlib.inflateSync(Buffer.concat(idatChunks));
  const pixels = Buffer.alloc(height * stride);

  for (let y = 0; y < height; y++) {
    const rowStart = y * (1 + stride);
    const filterType = raw[rowStart];
    const outStart = y * stride;
    const prevStart = (y - 1) * stride;

    for (let x = 0; x < stride; x++) {
      const filt = raw[rowStart + 1 + x];
      const a = x >= bpp ? pixels[outStart + x - bpp] : 0;
      const b = y > 0 ? pixels[prevStart + x] : 0;
      const c = x >= bpp && y > 0 ? pixels[prevStart + x - bpp] : 0;

      let recon = filt;
      if (filterType === 1) recon = (filt + a) & 0xff;
      else if (filterType === 2) recon = (filt + b) & 0xff;
      else if (filterType === 3) recon = (filt + ((a + b) >> 1)) & 0xff;
      else if (filterType === 4) recon = (filt + paethPredictor(a, b, c)) & 0xff;
      else if (filterType !== 0) {
        throw new Error(`Unsupported PNG scanline filter: ${filterType}`);
      }
      pixels[outStart + x] = recon;
    }
  }

  return { width, height, bpp, colorType, pixels };
}

function makePngChunk(type, data) {
  const typeBuf = Buffer.from(type, 'ascii');
  const lenBuf = Buffer.alloc(4);
  lenBuf.writeUInt32BE(data.length, 0);
  const crcInput = Buffer.concat([typeBuf, data]);
  const crcBuf = Buffer.alloc(4);
  crcBuf.writeUInt32BE(crc32(crcInput), 0);
  return Buffer.concat([lenBuf, typeBuf, data, crcBuf]);
}

export function encodePng({ width, height, colorType, pixels }) {
  const bpp = colorType === 6 ? 4 : 3;
  const stride = width * bpp;
  const raw = Buffer.alloc(height * (1 + stride));

  for (let y = 0; y < height; y++) {
    const rawRow = y * (1 + stride);
    raw[rawRow] = 0;
    pixels.copy(raw, rawRow + 1, y * stride, (y + 1) * stride);
  }

  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8;
  ihdr[9] = colorType;
  ihdr[10] = 0;
  ihdr[11] = 0;
  ihdr[12] = 0;

  const compressed = zlib.deflateSync(raw, { level: 6 });
  return Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    makePngChunk('IHDR', ihdr),
    makePngChunk('IDAT', compressed),
    makePngChunk('IEND', Buffer.alloc(0)),
  ]);
}

export function cropPngImage(decoded, box) {
  const x0 = Math.max(0, Math.min(decoded.width - 1, Math.round(box.x)));
  const y0 = Math.max(0, Math.min(decoded.height - 1, Math.round(box.y)));
  const x1 = Math.max(x0 + 1, Math.min(decoded.width, Math.round(box.x + box.width)));
  const y1 = Math.max(y0 + 1, Math.min(decoded.height, Math.round(box.y + box.height)));

  const outW = x1 - x0;
  const outH = y1 - y0;
  const bpp = decoded.bpp;
  const outPixels = Buffer.alloc(outW * outH * bpp);

  for (let row = 0; row < outH; row++) {
    const srcStart = ((y0 + row) * decoded.width + x0) * bpp;
    const dstStart = row * outW * bpp;
    decoded.pixels.copy(outPixels, dstStart, srcStart, srcStart + outW * bpp);
  }

  return encodePng({
    width: outW,
    height: outH,
    colorType: decoded.colorType,
    pixels: outPixels,
  });
}

function boxGapDistance(a, b) {
  const dx = Math.max(0, Math.max(a.minX - b.maxX, b.minX - a.maxX));
  const dy = Math.max(0, Math.max(a.minY - b.maxY, b.minY - a.maxY));
  return Math.hypot(dx, dy);
}

/**
 * 2D Connected-Component Figure Detector:
 * 1) Builds a 2D ink/color occupancy grid so side-by-side text columns and figures stay separated.
 * 2) Runs 8-connected component labeling to isolate individual diagrams/shapes.
 * 3) Expands detected figure bounds to include nearby detached vertex labels / angle numbers
 *    within a tight proximity radius without swallowing neighboring wide text blocks.
 * 4) Flags uncertain or borderline auto-crops with `needsManualCrop: true` and Arabic reasons.
 */
export function detectFigureRegions(decoded, opts = {}) {
  const { width, height, bpp, pixels } = decoded;
  const inkThreshold = opts.inkThreshold ?? 242;
  const minDim = Math.min(width, height);
  const minRegionHeight = opts.minRegionHeight ?? Math.round(height * 0.055);
  const minRegionWidth = opts.minRegionWidth ?? Math.round(width * 0.08);
  const pad = opts.paddingPx ?? Math.round(minDim * 0.014);

  const cellPx = Math.max(3, Math.round(minDim / 240));
  const gridW = Math.ceil(width / cellPx);
  const gridH = Math.ceil(height / cellPx);
  const totalCells = gridW * gridH;

  const cellInk = new Uint16Array(totalCells);
  const cellColor = new Uint16Array(totalCells);
  const cellMinX = new Int32Array(totalCells).fill(width);
  const cellMinY = new Int32Array(totalCells).fill(height);
  const cellMaxX = new Int32Array(totalCells).fill(-1);
  const cellMaxY = new Int32Array(totalCells).fill(-1);

  const sampleStep = Math.max(1, Math.min(2, Math.floor(cellPx / 2)));
  for (let y = 0; y < height; y += sampleStep) {
    const gy = Math.floor(y / cellPx);
    const rowBase = y * width * bpp;
    for (let x = 0; x < width; x += sampleStep) {
      const idx = rowBase + x * bpp;
      const r = pixels[idx];
      const g = pixels[idx + 1];
      const b = pixels[idx + 2];
      if (r < inkThreshold || g < inkThreshold || b < inkThreshold) {
        const gx = Math.floor(x / cellPx);
        const cIdx = gy * gridW + gx;
        cellInk[cIdx]++;
        if (Math.max(r, g, b) - Math.min(r, g, b) > 18) {
          cellColor[cIdx]++;
        }
        if (x < cellMinX[cIdx]) cellMinX[cIdx] = x;
        if (y < cellMinY[cIdx]) cellMinY[cIdx] = y;
        if (x > cellMaxX[cIdx]) cellMaxX[cIdx] = x;
        if (y > cellMaxY[cIdx]) cellMaxY[cIdx] = y;
      }
    }
  }

  const visited = new Uint8Array(totalCells);
  const components = [];
  const queue = new Int32Array(totalCells);

  for (let startIdx = 0; startIdx < totalCells; startIdx++) {
    if (cellInk[startIdx] === 0 || visited[startIdx]) continue;
    let qHead = 0;
    let qTail = 0;
    queue[qTail++] = startIdx;
    visited[startIdx] = 1;

    let minX = width;
    let minY = height;
    let maxX = 0;
    let maxY = 0;
    let inkSamples = 0;
    let colorSamples = 0;
    let activeCells = 0;

    while (qHead < qTail) {
      const curr = queue[qHead++];
      const gx = curr % gridW;
      const gy = (curr - gx) / gridW;

      activeCells++;
      inkSamples += cellInk[curr];
      colorSamples += cellColor[curr];
      if (cellMinX[curr] < minX) minX = cellMinX[curr];
      if (cellMinY[curr] < minY) minY = cellMinY[curr];
      if (cellMaxX[curr] > maxX) maxX = cellMaxX[curr];
      if (cellMaxY[curr] > maxY) maxY = cellMaxY[curr];

      for (let dy = -1; dy <= 1; dy++) {
        const ny = gy + dy;
        if (ny < 0 || ny >= gridH) continue;
        for (let dx = -1; dx <= 1; dx++) {
          if (dx === 0 && dy === 0) continue;
          const nx = gx + dx;
          if (nx < 0 || nx >= gridW) continue;
          const nIdx = ny * gridW + nx;
          if (cellInk[nIdx] > 0 && !visited[nIdx]) {
            visited[nIdx] = 1;
            queue[qTail++] = nIdx;
          }
        }
      }
    }

    const bw = maxX - minX + 1;
    const bh = maxY - minY + 1;
    if (bw <= 1 && bh <= 1 && inkSamples <= 2) continue;
    components.push({
      minX,
      minY,
      maxX,
      maxY,
      width: bw,
      height: bh,
      inkSamples,
      colorSamples,
      activeCells,
    });
  }

  // Merge strictly overlapping or sub-1% dashed diagram sub-strokes that belong to the same figure
  const bridgeGap = Math.max(4, Math.round(minDim * 0.01));
  const isMajorGraphic = (c) =>
    (c.height >= minRegionHeight && c.width >= minRegionWidth) ||
    (c.colorSamples >= 25 && c.width >= width * 0.05 && c.height >= height * 0.035);

  const majorFigs = [];
  const satellites = [];
  for (const c of components) {
    if (isMajorGraphic(c)) {
      majorFigs.push({ ...c, mergedIds: [] });
    } else {
      satellites.push(c);
    }
  }

  // Merge overlapping/touching major graphic components (without bridging wide horizontal text gaps)
  let mergedAny = true;
  while (mergedAny) {
    mergedAny = false;
    for (let i = 0; i < majorFigs.length; i++) {
      for (let j = i + 1; j < majorFigs.length; j++) {
        const a = majorFigs[i];
        const b = majorFigs[j];
        if (boxGapDistance(a, b) <= bridgeGap) {
          majorFigs[i] = {
            minX: Math.min(a.minX, b.minX),
            minY: Math.min(a.minY, b.minY),
            maxX: Math.max(a.maxX, b.maxX),
            maxY: Math.max(a.maxY, b.maxY),
            width: Math.max(a.maxX, b.maxX) - Math.min(a.minX, b.minX) + 1,
            height: Math.max(a.maxY, b.maxY) - Math.min(a.minY, b.minY) + 1,
            inkSamples: a.inkSamples + b.inkSamples,
            colorSamples: a.colorSamples + b.colorSamples,
            activeCells: a.activeCells + b.activeCells,
            mergedIds: [],
          };
          majorFigs.splice(j, 1);
          mergedAny = true;
          break;
        }
      }
      if (mergedAny) break;
    }
  }

  // Proximity-merge detached small labels / angle degrees / side measurements near each figure
  const labelProximityPx = opts.labelProximityPx ?? Math.round(minDim * 0.036);
  const maxLabelW = Math.round(width * 0.16);
  const maxLabelH = Math.round(height * 0.07);
  const attachedSatellites = new Set();

  for (const fig of majorFigs) {
    let expanded = true;
    while (expanded) {
      expanded = false;
      for (let sIdx = 0; sIdx < satellites.length; sIdx++) {
        if (attachedSatellites.has(sIdx)) continue;
        const sat = satellites[sIdx];
        if (sat.width > maxLabelW || sat.height > maxLabelH) continue;
        const d = boxGapDistance(fig, sat);
        if (d <= labelProximityPx) {
          attachedSatellites.add(sIdx);
          fig.minX = Math.min(fig.minX, sat.minX);
          fig.minY = Math.min(fig.minY, sat.minY);
          fig.maxX = Math.max(fig.maxX, sat.maxX);
          fig.maxY = Math.max(fig.maxY, sat.maxY);
          fig.width = fig.maxX - fig.minX + 1;
          fig.height = fig.maxY - fig.minY + 1;
          fig.inkSamples += sat.inkSamples;
          fig.colorSamples += sat.colorSamples;
          expanded = true;
        }
      }
    }
  }

  const regions = [];
  for (const fig of majorFigs) {
    const areaSamples = Math.max(1, (fig.width / sampleStep) * (fig.height / sampleStep));
    const inkDensity = fig.inkSamples / areaSamples;
    const isPlausibleFigure =
      fig.height >= height * 0.085 || inkDensity >= 0.035 || fig.colorSamples >= 30;
    if (!isPlausibleFigure) continue;

    // Assess uncertainty / clipping / merge risk
    const uncertainReasons = [];
    if (fig.width > width * 0.85) {
      uncertainReasons.push('العرض يتجاوز 85% من الصفحة (احتمال تداخل نص مجاور)');
    }
    if (fig.height > height * 0.72) {
      uncertainReasons.push('الارتفاع يتجاوز 72% من الصفحة (احتمال دمج عدة عناصر)');
    }

    const nearbyMargin = Math.round(minDim * 0.02);
    const hasNearbyUnmergedBlock = satellites.some((sat, idx) => {
      if (attachedSatellites.has(idx)) return false;
      const isSubstantialTextOrShape = sat.width > width * 0.14 || sat.height > height * 0.03;
      return isSubstantialTextOrShape && boxGapDistance(fig, sat) <= nearbyMargin;
    });
    if (hasNearbyUnmergedBlock) {
      uncertainReasons.push('يوجد نص أو عنصر قريب جداً من حافة الشكل (احتمال اقتطاع أو تداخل)');
    }

    if (inkDensity < 0.015 && fig.colorSamples < 25) {
      uncertainReasons.push('كثافة الخطوط منخفضة نسبياً');
    }

    const needsManualCrop = uncertainReasons.length > 0;
    const confidence =
      uncertainReasons.length >= 2 ? 'low' : uncertainReasons.length === 1 ? 'medium' : 'high';

    const px = Math.max(0, fig.minX - pad);
    const py = Math.max(0, fig.minY - pad);
    const pw = Math.min(width - px, fig.width + pad * 2);
    const ph = Math.min(height - py, fig.height + pad * 2);

    regions.push({
      x: px,
      y: py,
      width: pw,
      height: ph,
      normalized: {
        x: Number((px / width).toFixed(4)),
        y: Number((py / height).toFixed(4)),
        width: Number((pw / width).toFixed(4)),
        height: Number((ph / height).toFixed(4)),
      },
      inkDensity: Number(inkDensity.toFixed(4)),
      confidence,
      needsManualCrop,
      ...(uncertainReasons.length > 0 ? { reason: uncertainReasons.join('؛ ') } : {}),
    });
  }

  regions.sort((a, b) => (Math.abs(a.y - b.y) > 20 ? a.y - b.y : a.x - b.x));
  return regions;
}

// ---- PDF Rendering & Text Scanning via Ghostscript ----
export function getPdfPageCount(pdfPath) {
  const out = execFileSync(
    'gs',
    [
      '-q',
      '-dNODISPLAY',
      '-dNOSAFER',
      '-c',
      `(${pdfPath.replace(/[()\\]/g, '\\$&')}) (r) file runpdfbegin pdfpagecount = quit`,
    ],
    { encoding: 'utf8' },
  );
  const count = parseInt(out.trim(), 10);
  if (!Number.isFinite(count) || count <= 0) {
    throw new Error(`Unable to determine page count for ${pdfPath}`);
  }
  return count;
}

export function extractPdfPageText(pdfPath, pageNum) {
  const tmpTxt = path.join(os.tmpdir(), `mraj3aty_txt_${process.pid}_${pageNum}.txt`);
  try {
    execFileSync(
      'gs',
      [
        '-q',
        '-dNOPAUSE',
        '-dBATCH',
        '-sDEVICE=txtwrite',
        `-dFirstPage=${pageNum}`,
        `-dLastPage=${pageNum}`,
        `-sOutputFile=${tmpTxt}`,
        pdfPath,
      ],
      { stdio: 'pipe' },
    );
    return fs.existsSync(tmpTxt) ? fs.readFileSync(tmpTxt, 'utf8') : '';
  } finally {
    if (fs.existsSync(tmpTxt)) fs.unlinkSync(tmpTxt);
  }
}

export function renderPdfPageToPng(pdfPath, pageNum, dpi = 300) {
  const tmpPng = path.join(os.tmpdir(), `mraj3aty_page_${process.pid}_${pageNum}_${dpi}.png`);
  try {
    execFileSync(
      'gs',
      [
        '-q',
        '-dNOPAUSE',
        '-dBATCH',
        '-sDEVICE=png16m',
        `-r${dpi}`,
        `-dFirstPage=${pageNum}`,
        `-dLastPage=${pageNum}`,
        `-sOutputFile=${tmpPng}`,
        pdfPath,
      ],
      { stdio: 'pipe' },
    );
    return fs.readFileSync(tmpPng);
  } finally {
    if (fs.existsSync(tmpPng)) fs.unlinkSync(tmpPng);
  }
}

export function detectVisualCuesInText(text) {
  if (typeof text !== 'string' || !text.trim()) return [];
  const candidates = [normalizePdfVisualArabicText(text), text];
  const matches = [];
  for (const candidate of candidates) {
    for (const rx of VISUAL_CUE_PATTERNS) {
      const m = candidate.match(rx);
      if (m) matches.push(m[0]);
    }
  }
  return [...new Set(matches)];
}

/**
 * Scans a PDF page range without relying exclusively on text keywords:
 * detects Ghostscript reversed-RTL cues, flags scanned/image-only pages as `ocrRequired: true`,
 * and checks 2D figure regions on every page in range.
 */
export function scanPdfPages(pdfPath, options = {}) {
  const totalPages = getPdfPageCount(pdfPath);
  const startPage = Math.max(1, options.startPage ?? 1);
  const endPage = Math.min(totalPages, options.endPage ?? Math.min(totalPages, 20));
  const scanDpi = options.scanDpi ?? 120;

  const findings = [];
  const ocrRequiredPages = [];
  const pagesWithCues = [];
  const pagesWithFigureRegions = [];

  for (let p = startPage; p <= endPage; p++) {
    const rawText = extractPdfPageText(pdfPath, p);
    const normalizedText = normalizePdfVisualArabicText(rawText);
    const textLength = normalizedText.replace(/\s+/g, '').length;
    const ocrRequired = textLength === 0;
    const cues = detectVisualCuesInText(rawText);

    const pngBuf = renderPdfPageToPng(pdfPath, p, scanDpi);
    const decoded = decodePng(pngBuf);
    const regions = detectFigureRegions(decoded);

    if (ocrRequired) ocrRequiredPages.push(p);
    if (cues.length > 0) pagesWithCues.push(p);
    if (regions.length > 0) pagesWithFigureRegions.push(p);

    if (cues.length > 0 || ocrRequired || regions.length > 0 || options.all) {
      findings.push({
        page: p,
        textLength,
        ocrRequired,
        ...(ocrRequired
          ? {
              warning:
                'صفحة مصورة بدون طبقة نصية (0 أحرف) — تتطلب OCR لاستخراج النص؛ لا يُفترض غياب الأشكال عند فراغ النص.',
            }
          : {}),
        cues,
        detectedFigureRegions: regions.length,
        regions: regions.map((r) => ({
          ...r.normalized,
          confidence: r.confidence,
          needsManualCrop: r.needsManualCrop,
          ...(r.reason ? { reason: r.reason } : {}),
        })),
      });
    }
  }

  return {
    pdf: pdfPath,
    totalPages,
    scannedRange: [startPage, endPage],
    summary: {
      scannedPagesCount: endPage - startPage + 1,
      ocrRequiredPages,
      pagesWithCues,
      pagesWithFigureRegions,
      keywordSearchLimitationNote:
        'لا يُعد غياب الإشارات النصية أو فراغ الطبقة النصية دليلاً على غياب الأشكال؛ تم فحص المناطق الرسومية ثنائية الأبعاد لكل صفحة.',
    },
    findings,
  };
}

// ---- Security & Geometric Verification Matching src/utils/questionMedia.ts ----
function containsDangerousSvgConstructs(svgMarkup) {
  if (typeof svgMarkup !== 'string' || !svgMarkup.trim()) return true;
  const dangerousTagOrAttr =
    /<\/?\s*(script|foreignObject|iframe|object|embed|applet|meta|link|base|use|image|feImage)\b|\bon[a-z0-9_-]*\s*=|\bxlink:href\b|\b(?:javascript|vbscript)\s*:|\bdata\s*:\s*text\/html|@import\b/i;
  if (dangerousTagOrAttr.test(svgMarkup)) return true;

  const unsafeHrefAttr = /\bhref\s*=\s*(?:["']\s*(?!#)[^"']*["']|(?!#)[^\s>]+)/i;
  if (unsafeHrefAttr.test(svgMarkup)) return true;

  const cssUrlCall = /url\s*\(\s*(['"]?)([^)]*?)\1\s*\)/gi;
  let m;
  while ((m = cssUrlCall.exec(svgMarkup)) !== null) {
    const target = (m[2] || '').trim();
    if (!/^#[A-Za-z_][A-Za-z0-9_:-]*$/.test(target)) return true;
  }
  return false;
}

function parsePointsList(pointsAttr) {
  const nums = pointsAttr.match(/-?\d+(?:\.\d+)?/g);
  if (!nums || nums.length < 4) return [];
  const pts = [];
  for (let i = 0; i + 1 < nums.length; i += 2) {
    const x = Number(nums[i]);
    const y = Number(nums[i + 1]);
    if (Number.isFinite(x) && Number.isFinite(y)) pts.push({ x, y });
  }
  return pts;
}

function computePolygonAnglesDeg(pts) {
  const n = pts.length;
  if (n < 3) return [];
  const angles = [];
  for (let i = 0; i < n; i++) {
    const prev = pts[(i - 1 + n) % n];
    const curr = pts[i];
    const next = pts[(i + 1) % n];
    const v1x = prev.x - curr.x;
    const v1y = prev.y - curr.y;
    const v2x = next.x - curr.x;
    const v2y = next.y - curr.y;
    const m1 = Math.hypot(v1x, v1y);
    const m2 = Math.hypot(v2x, v2y);
    if (m1 === 0 || m2 === 0) return [];
    const cosVal = Math.max(-1, Math.min(1, (v1x * v2x + v1y * v2y) / (m1 * m2)));
    angles.push((Math.acos(cosVal) * 180) / Math.PI);
  }
  return angles;
}

function parseAttr(tag, name) {
  const rx = new RegExp(`\\b${name}\\s*=\\s*["']([^"']+)["']`, 'i');
  const m = tag.match(rx);
  if (!m) return null;
  const val = Number(m[1]);
  return Number.isFinite(val) ? val : null;
}

export function verifySvgMarkup(svgMarkup, options = {}) {
  const reasons = [];
  const missingTokens = [];
  const automatedVerificationLimits = [
    'وجود النصوص أو الأرقام مثل (65° أو 12 سم) داخل <text> لا يثبت هندسياً صحة الرسم بمفرده ما لم يُختبر عبر إحداثيات الأضلاع والزوايا أو مراجعة هندسية موثقة.',
    'لا يُعتمد وضع verified_svg تلقائياً إلا عند اجتياز فحص الإحداثيات الهندسية أو وجود اعتماد مراجعة هندسية صريح.',
  ];

  if (typeof svgMarkup !== 'string' || !svgMarkup.trim()) {
    return {
      passed: false,
      geometricVerified: false,
      canPromoteToVerifiedSvg: false,
      missingTokens: [],
      shapePrimitiveCount: 0,
      reasons: ['محتوى SVG فارغ'],
      automatedVerificationLimits,
    };
  }

  if (containsDangerousSvgConstructs(svgMarkup)) {
    reasons.push('يحتوي SVG على وسوم أو سكريبتات أو روابط خارجية غير مسموحة');
  }

  if (!/<svg[\s>][\s\S]*<\/svg>/i.test(svgMarkup)) {
    reasons.push('وسم <svg> غير مكتمل أو غير صالح');
  }

  const vbMatch = svgMarkup.match(
    /viewBox\s*=\s*["']\s*([-\d.]+)\s+([-\d.]+)\s+([-\d.]+)\s+([-\d.]+)\s*["']/i,
  );
  let vbW = 0;
  let vbH = 0;
  if (!vbMatch) {
    reasons.push('يفتقد viewBox صريحاً للحفاظ على النسب الهندسية');
  } else {
    vbW = Number(vbMatch[3]);
    vbH = Number(vbMatch[4]);
    if (!Number.isFinite(vbW) || !Number.isFinite(vbH) || vbW <= 0 || vbH <= 0) {
      reasons.push('أبعاد viewBox غير صالحة');
    } else if (options.expectedAspectRatio && options.expectedAspectRatio > 0) {
      const actual = vbW / vbH;
      const tol = options.aspectRatioTolerance ?? 0.08;
      if (Math.abs(actual - options.expectedAspectRatio) / options.expectedAspectRatio > tol) {
        reasons.push('نسبة العرض إلى الارتفاع في SVG لا تطابق الشكل الأصلي');
      }
    }
  }

  const primitiveMatches =
    svgMarkup.match(/<(path|line|polygon|polyline|rect|circle|ellipse)\b/gi) || [];
  const minPrimitives = options.minShapePrimitives ?? 1;
  if (primitiveMatches.length < minPrimitives) {
    reasons.push(
      `عدد العناصر الهندسية (${primitiveMatches.length}) أقل من الحد المطلوب (${minPrimitives})`,
    );
  }

  const normalizedText = svgMarkup.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
  for (const tok of options.requiredTokens || []) {
    const t = String(tok).trim();
    if (!t) continue;
    if (!normalizedText.includes(t) && !svgMarkup.includes(t)) {
      missingTokens.push(t);
    }
  }
  if (missingTokens.length > 0) {
    reasons.push(`رموز أو قياسات مفقودة في SVG: ${missingTokens.join('، ')}`);
  }

  // Coordinate-level geometric checks
  const polygons = [];
  for (const m of svgMarkup.matchAll(/<polygon\b[^>]*>/gi)) {
    const ptsMatch = m[0].match(/points\s*=\s*["']([^"']+)["']/i);
    if (ptsMatch) {
      const pts = parsePointsList(ptsMatch[1]);
      if (pts.length >= 3) polygons.push(pts);
    }
  }
  const polylines = [];
  for (const m of svgMarkup.matchAll(/<polyline\b[^>]*>/gi)) {
    const ptsMatch = m[0].match(/points\s*=\s*["']([^"']+)["']/i);
    if (ptsMatch) {
      const pts = parsePointsList(ptsMatch[1]);
      if (pts.length >= 2) polylines.push(pts);
    }
  }
  const lines = [];
  for (const m of svgMarkup.matchAll(/<line\b[^>]*>/gi)) {
    const x1 = parseAttr(m[0], 'x1');
    const y1 = parseAttr(m[0], 'y1');
    const x2 = parseAttr(m[0], 'x2');
    const y2 = parseAttr(m[0], 'y2');
    if (x1 !== null && y1 !== null && x2 !== null && y2 !== null) {
      lines.push({ a: { x: x1, y: y1 }, b: { x: x2, y: y2 } });
    }
  }

  let geometricVerified = false;
  const computedMetrics = {};
  if (options.geometry) {
    const g = options.geometry;
    const angleTol = g.angleToleranceDeg ?? 2.0;
    const ratioTol = g.ratioTolerance ?? 0.06;
    let performedCheck = false;

    const triangle = polygons.find((p) => p.length === 3);
    if (triangle) {
      const rawAngles = computePolygonAnglesDeg(triangle).map((a) => Number(a.toFixed(2)));
      const sideLens = [
        Math.hypot(triangle[1].x - triangle[0].x, triangle[1].y - triangle[0].y),
        Math.hypot(triangle[2].x - triangle[1].x, triangle[2].y - triangle[1].y),
        Math.hypot(triangle[0].x - triangle[2].x, triangle[0].y - triangle[2].y),
      ].sort((a, b) => a - b);
      computedMetrics.triangleAnglesDeg = [...rawAngles].sort((a, b) => a - b);
      computedMetrics.sideLengthRatios =
        sideLens[0] > 0 ? sideLens.map((s) => Number((s / sideLens[0]).toFixed(3))) : [];
      computedMetrics.hasRightAngle = rawAngles.some((a) => Math.abs(a - 90) <= angleTol);
    }

    if (Array.isArray(g.triangleAnglesDeg) && g.triangleAnglesDeg.length === 3) {
      performedCheck = true;
      const expectedSorted = [...g.triangleAnglesDeg].sort((a, b) => a - b);
      if (!computedMetrics.triangleAnglesDeg) {
        reasons.push('لا يوجد <polygon> ثلاثي الرؤوس في SVG للتحقق من زوايا المثلث');
      } else if (
        expectedSorted.some((exp, i) => Math.abs(exp - computedMetrics.triangleAnglesDeg[i]) > angleTol)
      ) {
        reasons.push(
          `زوايا المثلث المرسوم فعلياً (${computedMetrics.triangleAnglesDeg.join('°, ')}°) لا تطابق الزوايا المطلوبة (${expectedSorted.join('°, ')}°)`,
        );
      }
    }

    if (Array.isArray(g.sideLengthRatios) && g.sideLengthRatios.length === 3) {
      performedCheck = true;
      const minExp = Math.min(...g.sideLengthRatios);
      if (minExp <= 0 || !computedMetrics.sideLengthRatios) {
        reasons.push('تعذر التحقق من نسب أضلاع المثلث في SVG');
      } else {
        const normExp = [...g.sideLengthRatios].map((s) => s / minExp).sort((a, b) => a - b);
        if (
          normExp.some(
            (exp, i) => Math.abs(exp - computedMetrics.sideLengthRatios[i]) / exp > ratioTol,
          )
        ) {
          reasons.push('نسب أضلاع المثلث المرسوم لا تطابق النسب المطلوبة');
        }
      }
    }

    if (g.requireRightAngle) {
      performedCheck = true;
      let okRight = Boolean(computedMetrics.hasRightAngle);
      if (!okRight) {
        for (const poly of [...polygons, ...polylines]) {
          if (computePolygonAnglesDeg(poly).some((a) => Math.abs(a - 90) <= angleTol)) {
            okRight = true;
            break;
          }
        }
      }
      computedMetrics.hasRightAngle = okRight;
      if (!okRight) {
        reasons.push('لا يحتوي الرسم على زاوية قائمة (90°) فعلية في الإحداثيات');
      }
    }

    if (g.linearFunction) {
      performedCheck = true;
      const slopes = [];
      for (const pl of polylines) {
        for (let i = 0; i + 1 < pl.length; i++) {
          const dx = pl[i + 1].x - pl[i].x;
          if (Math.abs(dx) > 1e-3) slopes.push(Number((-(pl[i + 1].y - pl[i].y) / dx).toFixed(4)));
        }
      }
      for (const ln of lines) {
        const dx = ln.b.x - ln.a.x;
        const dy = ln.b.y - ln.a.y;
        if (Math.abs(dx) > 1e-3 && Math.abs(dy) > 1e-3) {
          slopes.push(Number((-dy / dx).toFixed(4)));
        }
      }
      computedMetrics.slopes = slopes;
      if (slopes.length === 0) {
        reasons.push('لم يُعثر على قطعة مستقيمة غير محورية لحساب الميل');
      } else {
        if (g.linearFunction.slopeSign === 'positive' && !slopes.some((s) => s > 0.02)) {
          reasons.push('ميل المستقيم في الرسم ليس موجباً');
        }
        if (g.linearFunction.slopeSign === 'negative' && !slopes.some((s) => s < -0.02)) {
          reasons.push('ميل المستقيم في الرسم ليس سالباً');
        }
        if (typeof g.linearFunction.expectedSlope === 'number') {
          const tol = g.linearFunction.tolerance ?? 0.12;
          if (!slopes.some((s) => Math.abs(s - g.linearFunction.expectedSlope) <= tol)) {
            reasons.push(`الميل الفعلي (${slopes.join(', ')}) لا يطابق المتوقع (${g.linearFunction.expectedSlope})`);
          }
        }
      }
    }

    if (performedCheck && reasons.length === 0) {
      geometricVerified = true;
    }
  }

  const passed = reasons.length === 0;
  const canPromoteToVerifiedSvg = passed && (geometricVerified || options.manualAuditApproved === true);

  return {
    passed,
    geometricVerified,
    canPromoteToVerifiedSvg,
    missingTokens,
    shapePrimitiveCount: primitiveMatches.length,
    reasons,
    automatedVerificationLimits,
    ...(Object.keys(computedMetrics).length > 0 ? { computedMetrics } : {}),
    viewBoxWidth: vbW || undefined,
    viewBoxHeight: vbH || undefined,
  };
}

/**
 * Extracts a figure from a PDF page at high resolution (300 DPI default), preserves the unmodified PNG crop
 * as `originalSrc`, and ONLY promotes to `verified_svg` if BOTH security/token checks AND real geometric
 * or documented manual-audit verification pass; otherwise defaults safely to `originalSrc` raster.
 */
export function extractAndBindQuestionFigure({
  pdfPath,
  pageNum,
  questionId,
  subject,
  kind = /** @type {'diagram'|'geometry'|'graph'|'chart'|'photo'|'chemical'|'table'|'illustration'} */ ('diagram'),
  alt = 'شكل توضيحي مرتبط بالسؤال',
  caption = /** @type {string | undefined} */ (undefined),
  cropBox = /** @type {{ x: number; y: number; width: number; height: number; unit: 'px' | 'norm' } | undefined} */ (undefined),
  figureIndex = 1,
  dpi = 300,
  outputDir = path.resolve(process.cwd(), 'public/assets/questions'),
  publicUrlPrefix = '/assets/questions',
  svgCandidatePath = /** @type {string | undefined} */ (undefined),
  requiredTokens = /** @type {string[]} */ ([]),
  geometrySpec = /** @type {Record<string, any> | undefined} */ (undefined),
  manualAuditApproved = false,
  checkedFeatures = /** @type {string[]} */ ([]),
  verifiedBy = /** @type {string | undefined} */ (undefined),
}) {
  if (!questionId || !subject) {
    throw new Error('questionId and subject are required for strict 1-to-1 media binding');
  }

  const pagePngBuffer = renderPdfPageToPng(pdfPath, pageNum, dpi);
  const decoded = decodePng(pagePngBuffer);

  let resolvedBox;
  let cropMode = 'explicit';
  let autoNeedsManualCrop = false;
  let autoConfidence = 'high';
  let autoReason;

  if (cropBox) {
    if (cropBox.unit === 'norm') {
      resolvedBox = {
        x: Math.round(cropBox.x * decoded.width),
        y: Math.round(cropBox.y * decoded.height),
        width: Math.round(cropBox.width * decoded.width),
        height: Math.round(cropBox.height * decoded.height),
        unit: 'px',
      };
    } else {
      resolvedBox = {
        x: Math.round(cropBox.x),
        y: Math.round(cropBox.y),
        width: Math.round(cropBox.width),
        height: Math.round(cropBox.height),
        unit: 'px',
      };
    }
  } else {
    cropMode = 'auto_2d';
    const regions = detectFigureRegions(decoded);
    const chosen = regions[figureIndex - 1];
    if (!chosen) {
      throw new Error(`No figure region #${figureIndex} detected on ${pdfPath} page ${pageNum}`);
    }
    autoNeedsManualCrop = Boolean(chosen.needsManualCrop);
    autoConfidence = chosen.confidence || 'medium';
    autoReason = chosen.reason;
    resolvedBox = {
      x: chosen.x,
      y: chosen.y,
      width: chosen.width,
      height: chosen.height,
      unit: 'px',
    };
  }

  const croppedPng = cropPngImage(decoded, resolvedBox);
  const croppedMeta = decodePng(croppedPng);
  const extractionHash = crypto.createHash('sha256').update(croppedPng).digest('hex');

  const safeSubject = subject.replace(/[^a-z0-9_-]/gi, '_');
  const safeQid = questionId.replace(/[^a-z0-9_-]/gi, '_');
  const subjectDir = path.join(outputDir, safeSubject);
  fs.mkdirSync(subjectDir, { recursive: true });

  const origFileName = `${safeQid}_fig${figureIndex}_orig.png`;
  const origFilePath = path.join(subjectDir, origFileName);
  fs.writeFileSync(origFilePath, croppedPng);

  const originalSrc = `${publicUrlPrefix}/${safeSubject}/${origFileName}`;
  const aspectRatio = Number((croppedMeta.width / croppedMeta.height).toFixed(4));
  const extractedAt = new Date().toISOString();

  let renderMode = 'raster';
  let activeSrc = originalSrc;
  let verification = {
    verified: !autoNeedsManualCrop,
    verifiedBy: verifiedBy || 'pdf-raster-crop',
    verifiedAt: extractedAt,
    checkedFeatures: checkedFeatures.length ? checkedFeatures : ['original_pdf_crop'],
    fallbackToOriginal: false,
    notes: autoNeedsManualCrop
      ? `تحذير: حدود الاقتطاع التلقائي غير مؤكدة بالكامل (${autoReason})؛ يُنصح بتمرير --crop x,y,w,h لضمان دقة الحدود.`
      : 'استُخدمت الصورة الأصلية المستخرجة مباشرة بدقة عالية من مصدر PDF.',
  };

  if (svgCandidatePath && fs.existsSync(svgCandidatePath)) {
    const svgContent = fs.readFileSync(svgCandidatePath, 'utf8');
    const check = verifySvgMarkup(svgContent, {
      requiredTokens,
      minShapePrimitives: 1,
      expectedAspectRatio: aspectRatio,
      aspectRatioTolerance: 0.12,
      geometry: geometrySpec,
      manualAuditApproved,
    });

    if (check.canPromoteToVerifiedSvg && verifiedBy) {
      const svgFileName = `${safeQid}_fig${figureIndex}.svg`;
      const svgOutPath = path.join(subjectDir, svgFileName);
      fs.writeFileSync(svgOutPath, svgContent, 'utf8');
      renderMode = 'verified_svg';
      activeSrc = `${publicUrlPrefix}/${safeSubject}/${svgFileName}`;
      verification = {
        verified: true,
        verifiedBy,
        verifiedAt: extractedAt,
        checkedFeatures:
          checkedFeatures.length > 0
            ? checkedFeatures
            : check.geometricVerified
              ? ['coordinates', 'angles', 'side_ratios', 'point_labels', 'aspect_ratio']
              : ['manual_geometric_audit', 'point_labels', 'numbers', 'aspect_ratio'],
        fallbackToOriginal: false,
        notes: check.geometricVerified
          ? 'تم التحقق الرياضي من الإحداثيات والرموز والنسب الأصلية لملف SVG.'
          : 'تم اعتماد SVG بعد المراجعة اليدوية الصريحة مع التحقق البنيوي للرموز والنسب.',
      };
    } else {
      const fallbackReasons = [...check.reasons];
      if (check.passed && !check.canPromoteToVerifiedSvg) {
        fallbackReasons.push(
          'لا توجد مواصفات تحقق هندسي بالإحداثيات (geometrySpec) أو اعتماد مراجعة يدوية صريح؛ لا يُعتمد SVG تلقائياً بناءً على النصوص وحدها',
        );
      } else if (!verifiedBy) {
        fallbackReasons.push('معرّف المراجع verifiedBy مطلوب لاعتماد SVG');
      }
      verification = {
        verified: false,
        verifiedBy: verifiedBy || 'auto-verifier',
        verifiedAt: extractedAt,
        checkedFeatures,
        fallbackToOriginal: true,
        notes: `تم الإبقاء على الصورة الأصلية (${fallbackReasons.join('؛ ')}).`,
      };
    }
  }

  return {
    id: `${safeQid}_fig${figureIndex}`,
    questionId,
    kind,
    renderMode,
    src: activeSrc,
    originalSrc,
    alt,
    ...(caption ? { caption } : {}),
    width: croppedMeta.width,
    height: croppedMeta.height,
    aspectRatio,
    zoomable: true,
    source: {
      pdfPath: pdfPath.replace(`${process.cwd()}/`, ''),
      pdfPage: pageNum,
      figureIndex,
      cropMode,
      needsManualCrop: autoNeedsManualCrop,
      cropConfidence: autoConfidence,
      originalImageUrl: originalSrc,
      boundingBox: resolvedBox,
      extractionHash,
      extractedAt,
    },
    verification,
  };
}

// ---- CLI Entry Point ----
function parseArgs(argv) {
  const args = { _: [] };
  for (let i = 0; i < argv.length; i++) {
    const tok = argv[i];
    if (tok.startsWith('--')) {
      const key = tok.slice(2);
      const next = argv[i + 1];
      if (!next || next.startsWith('--')) {
        args[key] = true;
      } else {
        args[key] = next;
        i++;
      }
    } else {
      args._.push(tok);
    }
  }
  return args;
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const args = parseArgs(process.argv.slice(2));
  const cmd = args._[0];

  if (!cmd || cmd === 'help') {
    console.log(`Usage:
  node scripts/extract-pdf-figures.mjs scan --pdf <path> [--pages 1-10]
  node scripts/extract-pdf-figures.mjs extract --pdf <path> --page <n> --question-id <id> --subject <subj> [--crop x,y,w,h] [--unit norm|px] [--dpi 300] [--output-dir <dir>] [--kind geometry|diagram|graph|photo|chemical|table] [--alt "..."] [--svg <file.svg>] [--require-tokens "A,B,C,35°"] [--geometry-spec '{"triangleAnglesDeg":[90,37,53]}'] [--manual-audit-approved] [--verified-by "reviewer"]`);
    process.exit(0);
  }

  if (cmd === 'scan') {
    const pdfPath = path.resolve(String(args.pdf || ''));
    if (!fs.existsSync(pdfPath)) {
      console.error(`PDF not found: ${pdfPath}`);
      process.exit(1);
    }
    let startPage = 1;
    let endPage;
    if (typeof args.pages === 'string') {
      const [a, b] = args.pages.split('-').map((n) => parseInt(n, 10));
      if (Number.isFinite(a)) startPage = Math.max(1, a);
      if (Number.isFinite(b)) endPage = b;
    }

    const result = scanPdfPages(pdfPath, { startPage, endPage, all: Boolean(args.all) });
    console.log(JSON.stringify(result, null, 2));
  } else if (cmd === 'extract') {
    const pdfPath = path.resolve(String(args.pdf || ''));
    const pageNum = parseInt(String(args.page || ''), 10);
    const questionId = String(args['question-id'] || '');
    const subject = String(args.subject || '');
    if (!fs.existsSync(pdfPath) || !Number.isFinite(pageNum) || !questionId || !subject) {
      console.error('Missing required arguments: --pdf, --page, --question-id, --subject');
      process.exit(1);
    }

    let cropBox;
    if (typeof args.crop === 'string') {
      const [x, y, width, height] = args.crop.split(',').map(Number);
      cropBox = { x, y, width, height, unit: args.unit === 'px' ? 'px' : 'norm' };
    }

    let geometrySpec;
    if (typeof args['geometry-spec'] === 'string') {
      geometrySpec = JSON.parse(args['geometry-spec']);
    }

    const media = extractAndBindQuestionFigure({
      pdfPath,
      pageNum,
      questionId,
      subject,
      kind: String(args.kind || 'diagram'),
      alt: String(args.alt || 'شكل توضيحي مرتبط بالسؤال'),
      caption: args.caption ? String(args.caption) : undefined,
      cropBox,
      figureIndex: args['figure-index'] ? parseInt(String(args['figure-index']), 10) : 1,
      dpi: args.dpi ? parseInt(String(args.dpi), 10) : 300,
      ...(args['output-dir'] ? { outputDir: path.resolve(String(args['output-dir'])) } : {}),
      svgCandidatePath: args.svg ? path.resolve(String(args.svg)) : undefined,
      requiredTokens:
        typeof args['require-tokens'] === 'string'
          ? args['require-tokens'].split(',').map((s) => s.trim())
          : [],
      geometrySpec,
      manualAuditApproved: Boolean(args['manual-audit-approved']),
      verifiedBy: typeof args['verified-by'] === 'string' ? args['verified-by'] : undefined,
    });

    console.log(JSON.stringify(media, null, 2));
  } else {
    console.error(`Unknown command: ${cmd}`);
    process.exit(1);
  }
}
