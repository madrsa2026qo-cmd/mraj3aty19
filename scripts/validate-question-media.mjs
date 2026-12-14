#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';
import { verifySvgMarkup } from './extract-pdf-figures.mjs';

const PUBLIC_DIR = path.resolve(process.cwd(), 'public');

/**
 * Validates an array of question objects (`{ id, media }`) for:
 * 1) Strict 1-to-1 questionId binding (no cross-question mixing).
 * 2) Unique `media.id` across questions.
 * 3) Preservation of `originalSrc` and local asset file existence.
 * 4) Mathematical/geometric verification gate for any `renderMode === 'verified_svg'`.
 */
export function validateQuestionMediaCatalog(questions) {
  const errors = [];
  const warnings = [];
  const seenMediaIds = new Map();
  const seenOriginalHashes = new Map();

  for (const q of questions) {
    if (!q.media) continue;
    const m = q.media;

    if (!m.id || typeof m.id !== 'string') {
      errors.push(`[${q.id}] media.id مفقود`);
    } else if (seenMediaIds.has(m.id)) {
      errors.push(`[${q.id}] تكرار media.id "${m.id}" مع السؤال ${seenMediaIds.get(m.id)}`);
    } else {
      seenMediaIds.set(m.id, q.id);
    }

    if (m.questionId && m.questionId !== q.id) {
      errors.push(`[${q.id}] تعارض ربط الصورة: media.questionId="${m.questionId}" لا يطابق "${q.id}"`);
    }

    if (!m.originalSrc || typeof m.originalSrc !== 'string') {
      errors.push(`[${q.id}] يجب الاحتفاظ بالمسار الأصلي originalSrc`);
    } else if (m.originalSrc.startsWith('/')) {
      const diskPath = path.join(PUBLIC_DIR, m.originalSrc.replace(/^\//, ''));
      if (!fs.existsSync(diskPath) || fs.statSync(diskPath).size === 0) {
        errors.push(`[${q.id}] ملف الصورة الأصلية مفقود أو فارغ: ${m.originalSrc}`);
      }
    }

    if (!m.src || typeof m.src !== 'string') {
      errors.push(`[${q.id}] مسار العرض src مفقود`);
    } else if (m.src.startsWith('/')) {
      const diskPath = path.join(PUBLIC_DIR, m.src.replace(/^\//, ''));
      if (!fs.existsSync(diskPath) || fs.statSync(diskPath).size === 0) {
        errors.push(`[${q.id}] ملف العرض src مفقود أو فارغ: ${m.src}`);
      } else if (m.renderMode === 'verified_svg' && diskPath.endsWith('.svg')) {
        const svgContent = fs.readFileSync(diskPath, 'utf8');
        const check = verifySvgMarkup(svgContent, { minShapePrimitives: 1 });
        if (!check.passed) {
          errors.push(`[${q.id}] فشل التحقق البنيوي لملف SVG (${m.src}): ${check.reasons.join('؛ ')}`);
        }
      }
    }

    if (m.renderMode === 'verified_svg') {
      if (
        m.verification?.verified !== true ||
        m.verification?.fallbackToOriginal === true ||
        !m.verification?.verifiedBy ||
        !Array.isArray(m.verification?.checkedFeatures) ||
        m.verification.checkedFeatures.length === 0
      ) {
        errors.push(
          `[${q.id}] لا يجوز اعتماد renderMode="verified_svg" دون توثيق verification.verified=true وverifiedBy وcheckedFeatures`,
        );
      }
    }

    if (m.source?.extractionHash) {
      if (seenOriginalHashes.has(m.source.extractionHash)) {
        warnings.push(
          `[${q.id}] تحذير: نفس بصمة الصورة (${m.source.extractionHash.slice(0, 10)}) مستخدمة أيضاً في ${seenOriginalHashes.get(m.source.extractionHash)}`,
        );
      } else {
        seenOriginalHashes.set(m.source.extractionHash, q.id);
      }
    }
  }

  return { valid: errors.length === 0, errors, warnings };
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const manifestArg = process.argv[2];
  if (!manifestArg) {
    console.log('Usage: node scripts/validate-question-media.mjs <manifest.json>');
    process.exit(0);
  }
  const items = JSON.parse(fs.readFileSync(path.resolve(manifestArg), 'utf8'));
  const result = validateQuestionMediaCatalog(Array.isArray(items) ? items : [items]);
  console.log(JSON.stringify(result, null, 2));
  process.exit(result.valid ? 0 : 1);
}
