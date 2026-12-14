import { QuestionMedia } from '../types';

export interface ResolvedQuestionMedia {
  id: string;
  questionId?: string;
  kind: QuestionMedia['kind'];
  renderMode: 'raster' | 'verified_svg';
  src: string;
  originalSrc: string;
  alt: string;
  caption?: string;
  width?: number;
  height?: number;
  aspectRatio?: number;
  zoomable: boolean;
  usedFallbackToOriginal: boolean;
  verificationNotes?: string;
}

/**
 * Trusted external CDN hosts allowed for question media (empty by default).
 * Arbitrary external https:// URLs are rejected unless explicitly allowlisted here.
 */
export const TRUSTED_MEDIA_HOSTS: readonly string[] = [];

const MAX_RELATIVE_URL_LENGTH = 1000;
const MAX_DATA_URL_LENGTH = 1_500_000;

const VALID_MEDIA_KINDS: readonly QuestionMedia['kind'][] = [
  'diagram',
  'geometry',
  'graph',
  'chart',
  'photo',
  'chemical',
  'table',
  'illustration',
];

function decodeURIComponentSafe(value: string): string {
  try {
    return decodeURIComponent(value);
  } catch {
    return value;
  }
}

function decodeBase64Utf8(b64Payload: string): string | null {
  const cleaned = b64Payload.replace(/\s+/g, '');
  if (!cleaned || !/^[A-Za-z0-9+/]*={0,2}$/.test(cleaned)) {
    return null;
  }
  try {
    if (typeof Buffer !== 'undefined') {
      return Buffer.from(cleaned, 'base64').toString('utf8');
    }
    const binary = atob(cleaned);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) {
      bytes[i] = binary.charCodeAt(i);
    }
    return new TextDecoder('utf-8', { fatal: false }).decode(bytes);
  } catch {
    return null;
  }
}

function decodeXmlEntities(input: string): string {
  return input
    .replace(/&#x([0-9a-f]+);?/gi, (_, hex) => {
      const code = parseInt(hex, 16);
      return Number.isFinite(code) && code > 0 && code <= 0x10ffff ? String.fromCodePoint(code) : '';
    })
    .replace(/&#([0-9]+);?/g, (_, dec) => {
      const code = parseInt(dec, 10);
      return Number.isFinite(code) && code > 0 && code <= 0x10ffff ? String.fromCodePoint(code) : '';
    })
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&quot;/gi, '"')
    .replace(/&apos;/gi, "'")
    .replace(/&amp;/gi, '&');
}

/**
 * Extracts raw SVG XML markup from a `data:image/svg+xml` data URI,
 * properly decoding Base64 and URI-encoded payloads before security inspection.
 */
export function extractSvgDataUriMarkup(url: string): string | null {
  const trimmed = url.trim();
  const commaIdx = trimmed.indexOf(',');
  if (commaIdx === -1) return null;

  const header = trimmed.slice(0, commaIdx).toLowerCase();
  const payload = trimmed.slice(commaIdx + 1);

  if (!/^data:image\/svg\+xml(?:;[a-z0-9=._+-]+)*$/i.test(header)) {
    return null;
  }

  const params = header.split(';').slice(1);
  const isBase64 = params.includes('base64');

  if (isBase64) {
    return decodeBase64Utf8(payload);
  }
  return decodeURIComponentSafe(payload);
}

/**
 * Detects dangerous active content, external resource loading, and XSS vectors in SVG markup.
 */
export function containsDangerousSvgConstructs(svgMarkup: string): boolean {
  if (typeof svgMarkup !== 'string' || !svgMarkup.trim()) return true;

  const normalizedCandidates = [
    svgMarkup,
    decodeXmlEntities(svgMarkup),
    decodeXmlEntities(decodeURIComponentSafe(svgMarkup)),
  ];

  const dangerousTagOrAttr =
    /<\/?\s*(script|foreignObject|iframe|object|embed|applet|meta|link|base|use|image|feImage)\b|\bon[a-z0-9_-]*\s*=|\bxlink:href\b|\b(?:javascript|vbscript)\s*:|\bdata\s*:\s*text\/html|@import\b/i;

  const unsafeHrefAttr = /\bhref\s*=\s*(?:["']\s*(?!#)[^"']*["']|(?!#)[^\s>]+)/i;
  const cssUrlCall = /url\s*\(\s*(['"]?)([^)]*?)\1\s*\)/gi;

  for (const candidate of normalizedCandidates) {
    if (dangerousTagOrAttr.test(candidate)) {
      return true;
    }
    if (unsafeHrefAttr.test(candidate)) {
      return true;
    }
    cssUrlCall.lastIndex = 0;
    let m: RegExpExecArray | null;
    while ((m = cssUrlCall.exec(candidate)) !== null) {
      const target = (m[2] || '').trim();
      // Only permit strictly safe local SVG fragment references like url(#clip1)
      if (!/^#[A-Za-z_][A-Za-z0-9_:-]*$/.test(target)) {
        return true;
      }
    }
  }

  return false;
}

/**
 * Unified security validator for all media URLs used across rendering, backup import/export,
 * and catalog validation:
 * - Allows safe root-relative paths (`/assets/...`, rejecting protocol-relative `//...`).
 * - Allows validated Base64 raster data URIs (`png`, `jpeg`, `webp`).
 * - Allows `data:image/svg+xml` ONLY after decoding Base64/URI payload and blocking all XSS/external vectors.
 * - Rejects arbitrary external `https://` URLs unless hostname is in `TRUSTED_MEDIA_HOSTS`.
 */
export function isSafeMediaUrl(url: unknown): url is string {
  if (typeof url !== 'string') return false;
  const trimmed = url.trim();
  if (!trimmed) return false;

  if (trimmed.startsWith('/')) {
    return !trimmed.startsWith('//') && trimmed.length <= MAX_RELATIVE_URL_LENGTH;
  }

  const lower = trimmed.toLowerCase();
  if (
    lower.startsWith('data:image/png;base64,') ||
    lower.startsWith('data:image/jpeg;base64,') ||
    lower.startsWith('data:image/webp;base64,')
  ) {
    if (trimmed.length > MAX_DATA_URL_LENGTH) return false;
    const b64 = trimmed.slice(trimmed.indexOf(',') + 1).replace(/\s+/g, '');
    return b64.length > 0 && /^[A-Za-z0-9+/]*={0,2}$/.test(b64);
  }

  if (lower.startsWith('data:image/svg+xml')) {
    if (trimmed.length > MAX_DATA_URL_LENGTH) return false;
    const decodedSvg = extractSvgDataUriMarkup(trimmed);
    if (!decodedSvg) return false;
    if (containsDangerousSvgConstructs(decodedSvg)) return false;
    return /<svg[\s>][\s\S]*<\/svg>/i.test(decodedSvg);
  }

  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== 'https:') return false;
    if (trimmed.length > MAX_RELATIVE_URL_LENGTH) return false;
    return TRUSTED_MEDIA_HOSTS.includes(parsed.hostname.toLowerCase());
  } catch {
    return false;
  }
}

/**
 * Unified sanitizer used by backup import/export and cloud hydration so `data:` URLs and
 * strict security checks behave identically everywhere.
 */
export function sanitizeQuestionMedia(raw: unknown, expectedQuestionId: string): QuestionMedia | undefined {
  if (!raw || typeof raw !== 'object') return undefined;
  const m = raw as Record<string, unknown>;

  if (typeof m.questionId === 'string' && m.questionId.trim() && m.questionId.trim() !== expectedQuestionId) {
    return undefined;
  }

  const src = isSafeMediaUrl(m.src) ? m.src.trim() : '';
  const originalSrc = isSafeMediaUrl(m.originalSrc) ? m.originalSrc.trim() : '';
  if (!src && !originalSrc) return undefined;

  const kind: QuestionMedia['kind'] =
    typeof m.kind === 'string' && (VALID_MEDIA_KINDS as readonly string[]).includes(m.kind)
      ? (m.kind as QuestionMedia['kind'])
      : 'diagram';

  let renderMode: QuestionMedia['renderMode'] =
    m.renderMode === 'verified_svg' ? 'verified_svg' : 'raster';

  const v = m.verification && typeof m.verification === 'object' ? (m.verification as Record<string, unknown>) : null;
  const isVerifiedSvg =
    renderMode === 'verified_svg' && v?.verified === true && v?.fallbackToOriginal !== true;

  if (renderMode === 'verified_svg' && !isVerifiedSvg) {
    if (!originalSrc) return undefined;
    renderMode = 'raster';
  }

  const resolvedSrc =
    renderMode === 'verified_svg' ? src || originalSrc : src || originalSrc;
  const resolvedOriginalSrc = originalSrc || resolvedSrc;

  return {
    id: typeof m.id === 'string' && m.id.trim() ? m.id.trim().slice(0, 100) : `${expectedQuestionId}_media`,
    questionId: expectedQuestionId,
    kind,
    renderMode,
    src: resolvedSrc,
    originalSrc: resolvedOriginalSrc,
    alt: typeof m.alt === 'string' && m.alt.trim() ? m.alt.trim().slice(0, 240) : 'شكل توضيحي مرتبط بالسؤال',
    ...(typeof m.caption === 'string' && m.caption.trim() ? { caption: m.caption.trim().slice(0, 300) } : {}),
    ...(typeof m.width === 'number' && Number.isFinite(m.width) && m.width > 0 ? { width: Math.round(m.width) } : {}),
    ...(typeof m.height === 'number' && Number.isFinite(m.height) && m.height > 0 ? { height: Math.round(m.height) } : {}),
    ...(typeof m.aspectRatio === 'number' && Number.isFinite(m.aspectRatio) && m.aspectRatio > 0
      ? { aspectRatio: m.aspectRatio }
      : {}),
    zoomable: m.zoomable !== false,
    ...(v
      ? {
          verification: {
            verified: v.verified === true,
            fallbackToOriginal: v.fallbackToOriginal === true,
            ...(typeof v.verifiedBy === 'string' ? { verifiedBy: v.verifiedBy.slice(0, 80) } : {}),
            ...(typeof v.verifiedAt === 'string' ? { verifiedAt: v.verifiedAt.slice(0, 48) } : {}),
            ...(Array.isArray(v.checkedFeatures)
              ? {
                  checkedFeatures: v.checkedFeatures
                    .filter((f): f is string => typeof f === 'string' && f.trim().length > 0)
                    .slice(0, 16)
                    .map((f) => f.slice(0, 60)),
                }
              : {}),
            ...(typeof v.notes === 'string' ? { notes: v.notes.slice(0, 300) } : {}),
          },
        }
      : {}),
  };
}

/**
 * Resolves and validates question media before UI rendering:
 * 1) Enforces 1-to-1 questionId binding when specified so images never mix across questions.
 * 2) Enforces strict URL & decoded SVG XSS filtering.
 * 3) Enforces mathematical/geometric verification before rendering `verified_svg`.
 */
export function resolveSafeQuestionMedia(question: {
  id?: string;
  media?: QuestionMedia | null;
}): ResolvedQuestionMedia | null {
  const media = question?.media;
  if (!media || typeof media !== 'object') return null;

  // Anti-mix protection: never render a figure explicitly bound to a different question ID.
  if (media.questionId && question.id && media.questionId !== question.id) {
    return null;
  }

  const originalOk = isSafeMediaUrl(media.originalSrc) ? media.originalSrc.trim() : '';
  const primaryOk = isSafeMediaUrl(media.src) ? media.src.trim() : '';

  if (!originalOk && !primaryOk) {
    return null;
  }

  let effectiveRenderMode: 'raster' | 'verified_svg' =
    media.renderMode === 'verified_svg' ? 'verified_svg' : 'raster';
  let effectiveSrc = primaryOk || originalOk;
  let usedFallbackToOriginal = false;

  if (effectiveRenderMode === 'verified_svg') {
    let svgIntegrityOk = true;
    if (effectiveSrc.toLowerCase().startsWith('data:image/svg+xml')) {
      const decodedSvg = extractSvgDataUriMarkup(effectiveSrc);
      if (!decodedSvg || !verifySvgMathematicalIntegrity(decodedSvg, { minShapePrimitives: 1 }).passed) {
        svgIntegrityOk = false;
      }
    }

    const isVerified =
      media.verification?.verified === true &&
      media.verification?.fallbackToOriginal !== true &&
      svgIntegrityOk;

    if (!isVerified) {
      if (originalOk) {
        effectiveRenderMode = 'raster';
        effectiveSrc = originalOk;
        usedFallbackToOriginal = true;
      } else {
        return null;
      }
    }
  }

  const fallbackSrc = originalOk || effectiveSrc;
  if (!effectiveSrc) return null;

  const width =
    typeof media.width === 'number' && Number.isFinite(media.width) && media.width > 0
      ? media.width
      : undefined;
  const height =
    typeof media.height === 'number' && Number.isFinite(media.height) && media.height > 0
      ? media.height
      : undefined;
  const aspectRatio =
    typeof media.aspectRatio === 'number' && Number.isFinite(media.aspectRatio) && media.aspectRatio > 0
      ? media.aspectRatio
      : width && height
        ? width / height
        : undefined;

  return {
    id: media.id || `${question.id || 'question'}_media`,
    questionId: media.questionId || question.id,
    kind: media.kind || 'diagram',
    renderMode: effectiveRenderMode,
    src: effectiveSrc,
    originalSrc: fallbackSrc,
    alt: (media.alt || 'شكل توضيحي مرتبط بالسؤال').trim(),
    caption: media.caption?.trim() || undefined,
    width,
    height,
    aspectRatio,
    zoomable: media.zoomable !== false,
    usedFallbackToOriginal,
    verificationNotes: media.verification?.notes,
  };
}

export interface GeometricVerificationSpec {
  /** Expected triangle interior angles in degrees (order-independent, checked against polygon coordinates). */
  triangleAnglesDeg?: number[];
  angleToleranceDeg?: number;
  /** Expected proportional triangle/polygon side ratios (normalized to shortest side). */
  sideLengthRatios?: number[];
  ratioTolerance?: number;
  /** Requires an actual ~90° corner computed from vertex/line coordinates. */
  requireRightAngle?: boolean;
  /** Verifies Cartesian slope sign/value of drawn line/polyline (accounting for inverted SVG Y-axis). */
  linearFunction?: {
    slopeSign?: 'positive' | 'negative' | 'zero';
    expectedSlope?: number;
    tolerance?: number;
  };
  /** Verifies text element coordinates sit inside viewBox bounds. */
  requireTextInsideViewBox?: boolean;
}

export interface SvgVerificationSpec {
  requiredTokens?: string[];
  minShapePrimitives?: number;
  expectedAspectRatio?: number;
  aspectRatioTolerance?: number;
  geometry?: GeometricVerificationSpec;
  manualAuditApproved?: boolean;
}

export interface SvgVerificationResult {
  passed: boolean;
  geometricVerified: boolean;
  canPromoteToVerifiedSvg: boolean;
  missingTokens: string[];
  shapePrimitiveCount: number;
  reasons: string[];
  automatedVerificationLimits: string[];
  computedMetrics?: {
    triangleAnglesDeg?: number[];
    sideLengthRatios?: number[];
    slopes?: number[];
    hasRightAngle?: boolean;
  };
  viewBoxWidth?: number;
  viewBoxHeight?: number;
}

interface Point2D {
  x: number;
  y: number;
}

function parsePointsList(pointsAttr: string): Point2D[] {
  const nums = pointsAttr.match(/-?\d+(?:\.\d+)?/g);
  if (!nums || nums.length < 4) return [];
  const pts: Point2D[] = [];
  for (let i = 0; i + 1 < nums.length; i += 2) {
    const x = Number(nums[i]);
    const y = Number(nums[i + 1]);
    if (Number.isFinite(x) && Number.isFinite(y)) {
      pts.push({ x, y });
    }
  }
  return pts;
}

function dist(a: Point2D, b: Point2D): number {
  return Math.hypot(b.x - a.x, b.y - a.y);
}

function computePolygonAnglesDeg(pts: Point2D[]): number[] {
  const n = pts.length;
  if (n < 3) return [];
  const angles: number[] = [];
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

function parseAttr(tag: string, name: string): number | null {
  const rx = new RegExp(`\\b${name}\\s*=\\s*["']([^"']+)["']`, 'i');
  const m = tag.match(rx);
  if (!m) return null;
  const val = Number(m[1]);
  return Number.isFinite(val) ? val : null;
}

/**
 * Validates SVG text for XSS safety, structural integrity, and actual coordinate-level geometric
 * accuracy when `spec.geometry` is provided.
 * Note on automated verification limits: the presence of text tokens (e.g. "65°") NEVER proves
 * geometric accuracy on its own without coordinate/geometry checks or documented manual review.
 */
export function verifySvgMathematicalIntegrity(
  svgMarkup: string,
  spec: SvgVerificationSpec = {},
): SvgVerificationResult {
  const reasons: string[] = [];
  const missingTokens: string[] = [];
  const automatedVerificationLimits: string[] = [
    'وجود النصوص أو الأرقام مثل (65° أو 12 سم) داخل <text> لا يثبت هندسياً صحة الرسم بمفرده ما لم يُختبر عبر إحداثيات الأضلاع والزوايا أو مراجعة هندسية موثقة.',
    'لا يتحقق الفحص الآلي من دقة التطابق البصري التام مع النص اللغوي أو الأسئلة المركبة خارج المواصفات الهندسية الرقمية المعطاة.',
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

  let viewBoxMinX = 0;
  let viewBoxMinY = 0;
  let viewBoxWidth: number | undefined;
  let viewBoxHeight: number | undefined;
  const vbMatch = svgMarkup.match(/viewBox\s*=\s*["']\s*([-\d.]+)\s+([-\d.]+)\s+([-\d.]+)\s+([-\d.]+)\s*["']/i);
  if (!vbMatch) {
    reasons.push('يفتقد viewBox صريحاً للحفاظ على النسب الهندسية');
  } else {
    viewBoxMinX = Number(vbMatch[1]);
    viewBoxMinY = Number(vbMatch[2]);
    viewBoxWidth = Number(vbMatch[3]);
    viewBoxHeight = Number(vbMatch[4]);
    if (!Number.isFinite(viewBoxWidth) || !Number.isFinite(viewBoxHeight) || viewBoxWidth <= 0 || viewBoxHeight <= 0) {
      reasons.push('أبعاد viewBox غير صالحة');
    } else if (spec.expectedAspectRatio && spec.expectedAspectRatio > 0) {
      const actualRatio = viewBoxWidth / viewBoxHeight;
      const tol = spec.aspectRatioTolerance ?? 0.08;
      if (Math.abs(actualRatio - spec.expectedAspectRatio) / spec.expectedAspectRatio > tol) {
        reasons.push('نسبة العرض إلى الارتفاع في SVG لا تطابق الشكل الأصلي');
      }
    }
  }

  const primitiveMatches = svgMarkup.match(/<(path|line|polygon|polyline|rect|circle|ellipse)\b/gi) || [];
  const shapePrimitiveCount = primitiveMatches.length;
  const minPrimitives = spec.minShapePrimitives ?? 1;
  if (shapePrimitiveCount < minPrimitives) {
    reasons.push(`عدد العناصر الهندسية (${shapePrimitiveCount}) أقل من الحد المطلوب (${minPrimitives})`);
  }

  const normalizedTextContent = svgMarkup.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
  for (const token of spec.requiredTokens || []) {
    const t = token.trim();
    if (!t) continue;
    if (!normalizedTextContent.includes(t) && !svgMarkup.includes(t)) {
      missingTokens.push(t);
    }
  }
  if (missingTokens.length > 0) {
    reasons.push(`رموز أو قياسات مفقودة في SVG: ${missingTokens.join('، ')}`);
  }

  // ---- Inspect actual coordinates of polygons, lines, circles, rects, text ----
  const polygons: Point2D[][] = [];
  for (const m of svgMarkup.matchAll(/<polygon\b[^>]*>/gi)) {
    const ptsMatch = m[0].match(/points\s*=\s*["']([^"']+)["']/i);
    if (ptsMatch) {
      const pts = parsePointsList(ptsMatch[1]);
      if (pts.length >= 3) polygons.push(pts);
    }
  }

  const polylines: Point2D[][] = [];
  for (const m of svgMarkup.matchAll(/<polyline\b[^>]*>/gi)) {
    const ptsMatch = m[0].match(/points\s*=\s*["']([^"']+)["']/i);
    if (ptsMatch) {
      const pts = parsePointsList(ptsMatch[1]);
      if (pts.length >= 2) polylines.push(pts);
    }
  }

  const lines: { a: Point2D; b: Point2D }[] = [];
  for (const m of svgMarkup.matchAll(/<line\b[^>]*>/gi)) {
    const x1 = parseAttr(m[0], 'x1');
    const y1 = parseAttr(m[0], 'y1');
    const x2 = parseAttr(m[0], 'x2');
    const y2 = parseAttr(m[0], 'y2');
    if (x1 !== null && y1 !== null && x2 !== null && y2 !== null) {
      lines.push({ a: { x: x1, y: y1 }, b: { x: x2, y: y2 } });
    }
  }

  // Degenerate geometry checks
  for (const poly of polygons) {
    if (poly.length === 3) {
      const area2 = Math.abs(
        (poly[1].x - poly[0].x) * (poly[2].y - poly[0].y) -
          (poly[2].x - poly[0].x) * (poly[1].y - poly[0].y),
      );
      if (area2 < 1e-3) {
        reasons.push('مثلث غير صالح (النقاط تقع على استقامة واحدة والمساحة صفر)');
      }
    }
  }
  for (const ln of lines) {
    if (dist(ln.a, ln.b) < 1e-3) {
      reasons.push('عنصر <line> طوله صفر');
    }
  }
  for (const m of svgMarkup.matchAll(/<circle\b[^>]*>/gi)) {
    const r = parseAttr(m[0], 'r');
    if (r !== null && r <= 0) reasons.push('دائرة بنصف قطر غير صالح');
  }
  for (const m of svgMarkup.matchAll(/<rect\b[^>]*>/gi)) {
    const w = parseAttr(m[0], 'width');
    const h = parseAttr(m[0], 'height');
    if ((w !== null && w <= 0) || (h !== null && h <= 0)) reasons.push('مستطيل بأبعاد غير صالحة');
  }

  // Optional text clipping check against viewBox
  if (spec.geometry?.requireTextInsideViewBox && viewBoxWidth && viewBoxHeight) {
    const marginX = viewBoxWidth * 0.08;
    const marginY = viewBoxHeight * 0.08;
    for (const m of svgMarkup.matchAll(/<text\b[^>]*>/gi)) {
      const tx = parseAttr(m[0], 'x');
      const ty = parseAttr(m[0], 'y');
      if (
        tx !== null &&
        ty !== null &&
        (tx < viewBoxMinX - marginX ||
          tx > viewBoxMinX + viewBoxWidth + marginX ||
          ty < viewBoxMinY - marginY ||
          ty > viewBoxMinY + viewBoxHeight + marginY)
      ) {
        reasons.push(`نص/تسمية خارج حدود viewBox عند (${tx}, ${ty})`);
      }
    }
  }

  // Real geometric verification (coordinates/angles/ratios/slopes)
  let geometricVerified = false;
  const computedMetrics: SvgVerificationResult['computedMetrics'] = {};

  if (spec.geometry) {
    const g = spec.geometry;
    const angleTol = g.angleToleranceDeg ?? 2.0;
    const ratioTol = g.ratioTolerance ?? 0.06;
    let performedGeometryCheck = false;

    const triangle = polygons.find((p) => p.length === 3);
    if (triangle) {
      const rawAngles = computePolygonAnglesDeg(triangle).map((a) => Number(a.toFixed(2)));
      const sideLens = [
        dist(triangle[0], triangle[1]),
        dist(triangle[1], triangle[2]),
        dist(triangle[2], triangle[0]),
      ].sort((a, b) => a - b);
      const sideRatios = sideLens[0] > 0 ? sideLens.map((s) => Number((s / sideLens[0]).toFixed(3))) : [];
      computedMetrics.triangleAnglesDeg = [...rawAngles].sort((a, b) => a - b);
      computedMetrics.sideLengthRatios = sideRatios;
      computedMetrics.hasRightAngle = rawAngles.some((a) => Math.abs(a - 90) <= angleTol);
    }

    if (g.triangleAnglesDeg && g.triangleAnglesDeg.length === 3) {
      performedGeometryCheck = true;
      const expectedSorted = [...g.triangleAnglesDeg].sort((a, b) => a - b);
      const sumExpected = expectedSorted.reduce((acc, v) => acc + v, 0);
      if (Math.abs(sumExpected - 180) > 1.5) {
        reasons.push(`مجموع الزوايا المطلوبة (${sumExpected}°) لا يساوي 180°`);
      } else if (!computedMetrics.triangleAnglesDeg || computedMetrics.triangleAnglesDeg.length !== 3) {
        reasons.push('لا يوجد <polygon> ثلاثي الرؤوس في SVG للتحقق من زوايا المثلث');
      } else {
        const mismatches = expectedSorted.some(
          (exp, i) => Math.abs(exp - computedMetrics.triangleAnglesDeg![i]) > angleTol,
        );
        if (mismatches) {
          reasons.push(
            `زوايا المثلث المرسوم فعلياً (${computedMetrics.triangleAnglesDeg.join('°, ')}°) لا تطابق الزوايا المطلوبة (${expectedSorted.join('°, ')}°)`,
          );
        }
      }
    }

    if (g.sideLengthRatios && g.sideLengthRatios.length === 3) {
      performedGeometryCheck = true;
      const minExp = Math.min(...g.sideLengthRatios);
      if (minExp <= 0 || !computedMetrics.sideLengthRatios || computedMetrics.sideLengthRatios.length !== 3) {
        reasons.push('تعذر التحقق من نسب أضلاع المثلث في SVG');
      } else {
        const normExp = [...g.sideLengthRatios].map((s) => s / minExp).sort((a, b) => a - b);
        const mismatch = normExp.some(
          (exp, i) => Math.abs(exp - computedMetrics.sideLengthRatios![i]) / exp > ratioTol,
        );
        if (mismatch) {
          reasons.push(
            `نسب أطوال أضلاع المثلث المرسومة (${computedMetrics.sideLengthRatios.join(':')}) لا تطابق المطلوب (${normExp.map((n) => n.toFixed(2)).join(':')})`,
          );
        }
      }
    }

    if (g.requireRightAngle) {
      performedGeometryCheck = true;
      let foundRightAngle = Boolean(computedMetrics.hasRightAngle);
      if (!foundRightAngle) {
        for (const poly of [...polygons, ...polylines]) {
          const angles = computePolygonAnglesDeg(poly);
          if (angles.some((a) => Math.abs(a - 90) <= angleTol)) {
            foundRightAngle = true;
            break;
          }
        }
      }
      if (!foundRightAngle && lines.length >= 2) {
        for (let i = 0; i < lines.length; i++) {
          for (let j = i + 1; j < lines.length; j++) {
            const v1x = lines[i].b.x - lines[i].a.x;
            const v1y = lines[i].b.y - lines[i].a.y;
            const v2x = lines[j].b.x - lines[j].a.x;
            const v2y = lines[j].b.y - lines[j].a.y;
            const m1 = Math.hypot(v1x, v1y);
            const m2 = Math.hypot(v2x, v2y);
            if (m1 > 0 && m2 > 0) {
              const dotNorm = Math.abs(v1x * v2x + v1y * v2y) / (m1 * m2);
              if (dotNorm <= Math.sin((angleTol * Math.PI) / 180)) {
                foundRightAngle = true;
                break;
              }
            }
          }
          if (foundRightAngle) break;
        }
      }
      computedMetrics.hasRightAngle = foundRightAngle;
      if (!foundRightAngle) {
        reasons.push('لا يحتوي الرسم على زاوية قائمة (90°) فعلية في الإحداثيات');
      }
    }

    if (g.linearFunction) {
      performedGeometryCheck = true;
      const nonAxisSlopes: number[] = [];
      const segments: { a: Point2D; b: Point2D }[] = [];
      for (const ln of lines) {
        const dx = Math.abs(ln.b.x - ln.a.x);
        const dy = Math.abs(ln.b.y - ln.a.y);
        // Ignore strict horizontal/vertical axis lines when angled curve/line segments exist
        if (dx > 1e-3 && dy > 1e-3) {
          segments.push(ln);
        }
      }
      for (const pl of polylines) {
        for (let i = 0; i + 1 < pl.length; i++) {
          segments.push({ a: pl[i], b: pl[i + 1] });
        }
      }
      for (const seg of segments) {
        const dx = seg.b.x - seg.a.x;
        if (Math.abs(dx) > 1e-3) {
          // Inverted Y-axis in SVG screen coordinates -> Cartesian slope is -(y2 - y1) / (x2 - x1)
          const slope = -((seg.b.y - seg.a.y) / dx);
          nonAxisSlopes.push(Number(slope.toFixed(4)));
        }
      }
      computedMetrics.slopes = nonAxisSlopes;

      if (nonAxisSlopes.length === 0) {
        reasons.push('لم يُعثر على قطعة مستقيمة غير محورية لحساب ميل الدالة الخطية');
      } else {
        const tol = g.linearFunction.tolerance ?? 0.12;
        if (g.linearFunction.slopeSign === 'positive' && !nonAxisSlopes.some((s) => s > 0.02)) {
          reasons.push('ميل المستقيم في الرسم ليس موجباً في الإحداثيات الديكارتية');
        }
        if (g.linearFunction.slopeSign === 'negative' && !nonAxisSlopes.some((s) => s < -0.02)) {
          reasons.push('ميل المستقيم في الرسم ليس سالباً في الإحداثيات الديكارتية');
        }
        if (g.linearFunction.slopeSign === 'zero' && !lines.some((l) => Math.abs(l.b.y - l.a.y) < 1e-2)) {
          reasons.push('المستقيم ليس أفقياً (ميل صفر)');
        }
        if (typeof g.linearFunction.expectedSlope === 'number') {
          const target = g.linearFunction.expectedSlope;
          if (!nonAxisSlopes.some((s) => Math.abs(s - target) <= tol)) {
            reasons.push(`الميل الفعلي (${nonAxisSlopes.join(', ')}) لا يطابق الميل المتوقع (${target})`);
          }
        }
      }
    }

    if (g.requireTextInsideViewBox && !performedGeometryCheck) {
      // requireTextInsideViewBox alone checks clipping, not full geometric construction proof
      geometricVerified = false;
    } else if (performedGeometryCheck && reasons.length === 0) {
      geometricVerified = true;
    }
  }

  const passed = reasons.length === 0;
  const canPromoteToVerifiedSvg = passed && (geometricVerified || spec.manualAuditApproved === true);

  return {
    passed,
    geometricVerified,
    canPromoteToVerifiedSvg,
    missingTokens,
    shapePrimitiveCount,
    reasons,
    automatedVerificationLimits,
    ...(Object.keys(computedMetrics).length > 0 ? { computedMetrics } : {}),
    viewBoxWidth,
    viewBoxHeight,
  };
}
