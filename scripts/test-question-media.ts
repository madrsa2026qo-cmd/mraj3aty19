import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { LESSONS_DATA, buildBalancedLessonsData } from '../src/data/curriculum';
import {
  NormalizedQuestion,
  QuestionMedia,
  RawLessonData,
  SavedQuestionItem,
  ShuffledQuestion,
} from '../src/types';
import {
  isSafeMediaUrl,
  resolveSafeQuestionMedia,
  verifySvgMathematicalIntegrity,
} from '../src/utils/questionMedia';
import {
  dedupeQuestions,
  prepareBalancedExamQuestions,
  selectBalancedExamQuestions,
} from '../src/utils/storage';
import {
  hydrateSavedQuestionsMedia,
  sanitizeBackupPayload,
  sanitizeSavedExams,
  sanitizeSavedQuestions,
} from '../src/utils/backupSanitizer';
import { DEFAULT_SITE_SETTINGS } from '../src/utils/storageValidation';
import {
  AssistantEngineState,
  createInitialAssistantEngineState,
} from '../src/utils/assistantEngine';
import {
  QuestionMediaFigure,
  applyQuestionMediaImageError,
} from '../src/components/QuestionMediaFigure';
import { ExamScreen } from '../src/components/ExamScreen';
import { ChallengeExamScreen, ChallengeResultsScreen } from '../src/components/ChallengeFlow';
import { ResultsScreen } from '../src/components/ResultsScreen';
import { SavedQuestionsScreen } from '../src/components/CollectionsScreens';
import { DailyQuestionModal, SiteAssistantModal } from '../src/components/Modals';
import {
  decodePng,
  detectFigureRegions,
  detectVisualCuesInText,
  encodePng,
  extractAndBindQuestionFigure,
  extractPdfPageText,
  getPdfPageCount,
  normalizePdfVisualArabicText,
  scanPdfPages,
  verifySvgMarkup,
} from './extract-pdf-figures.mjs';
import { validateQuestionMediaCatalog } from './validate-question-media.mjs';

const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'mraj3aty_media_test_'));

function runTest(name: string, fn: () => void) {
  fn();
  console.log(`PASS: ${name}`);
}

try {
  // Test 1: rawQ.id preservation & stability when inserting mid-lesson
  runTest('1. ثبات معرّف rawQ.id وعدم تغيّره عند إضافة سؤال في منتصف الدرس', () => {
    const baseLessons: RawLessonData[] = [
      {
        id: 'math_g1_l1',
        subject: 'biology',
        period: 'period1',
        lessonNumber: 1,
        title: 'اختبار المعرفات',
        questions: [
          {
            id: 'custom_geom_alpha',
            q: 'سؤال أول بمعرف صريح',
            options: ['أ', 'ب', 'ج', 'د'],
            answer: 0,
            hint: 'تلميح',
            explanation: 'شرح',
            media: {
              id: 'fig_alpha',
              questionId: 'custom_geom_alpha',
              kind: 'geometry',
              renderMode: 'raster',
              src: '/assets/aistudio/icon.page_e5fa0268.png',
              originalSrc: '/assets/aistudio/icon.page_e5fa0268.png',
              alt: 'مثلث ألفا',
            },
          },
          {
            q: 'سؤال تقليدي ثانٍ بدون rawQ.id',
            options: ['أ', 'ب', 'ج', 'د'],
            answer: 1,
            hint: 'تلميح',
            explanation: 'شرح',
          },
          {
            id: 'custom_geom_beta',
            q: 'سؤال ثالث بمعرف صريح',
            options: ['أ', 'ب', 'ج', 'د'],
            answer: 2,
            hint: 'تلميح',
            explanation: 'شرح',
          },
        ],
      },
    ];

    const builtBefore = buildBalancedLessonsData(baseLessons);
    assert.equal(builtBefore[0].questions[0].id, 'custom_geom_alpha');
    assert.equal(builtBefore[0].questions[0].media?.questionId, 'custom_geom_alpha');
    assert.equal(builtBefore[0].questions[1].id, 'math_g1_l1_q1');
    assert.equal(builtBefore[0].questions[2].id, 'custom_geom_beta');

    // Insert a new question with explicit id right in the middle!
    const withInsertedMid: RawLessonData[] = [
      {
        ...baseLessons[0],
        questions: [
          baseLessons[0].questions[0],
          {
            id: 'custom_geom_inserted_mid',
            q: 'سؤال مضاف في المنتصف',
            options: ['أ', 'ب', 'ج', 'د'],
            answer: 0,
            hint: 'تلميح',
            explanation: 'شرح',
          },
          baseLessons[0].questions[1],
          baseLessons[0].questions[2],
        ],
      },
    ];

    const builtAfter = buildBalancedLessonsData(withInsertedMid);
    assert.equal(builtAfter[0].questions[0].id, 'custom_geom_alpha');
    assert.equal(builtAfter[0].questions[1].id, 'custom_geom_inserted_mid');
    assert.equal(builtAfter[0].questions[2].id, 'math_g1_l1_q1'); // Legacy sibling stays unchanged!
    assert.equal(builtAfter[0].questions[3].id, 'custom_geom_beta'); // Explicit sibling stays unchanged!

    // Duplicate ID must be rejected
    assert.throws(() =>
      buildBalancedLessonsData([
        {
          ...baseLessons[0],
          questions: [
            { ...baseLessons[0].questions[0], id: 'dup_q_id' },
            { ...baseLessons[0].questions[1], id: 'dup_q_id' },
          ],
        },
      ]),
    );
  });

  // Test 2: Global uniqueness of IDs across LESSONS_DATA
  runTest('2. عدم احتواء LESSONS_DATA على أي معرّف مكرر', () => {
    const allIds = LESSONS_DATA.flatMap((l) => l.questions.map((q) => q.id));
    assert.ok(allIds.length > 500);
    const uniqueIds = new Set(allIds);
    assert.equal(uniqueIds.size, allIds.length);
  });

  // Test 3: Base64 SVG XSS blocking + dangerous constructs
  runTest('3. رفض data:image/svg+xml;base64 الخبيث والوسوم الخطرة في SVG', () => {
    const attacks = [
      '<svg xmlns="http://www.w3.org/2000/svg"><script>alert(1)</script></svg>',
      '<svg xmlns="http://www.w3.org/2000/svg"><foreignObject><body onload="alert(1)"></body></foreignObject></svg>',
      '<svg xmlns="http://www.w3.org/2000/svg"><rect width="10" height="10" onload="alert(1)"/></svg>',
      '<svg xmlns="http://www.w3.org/2000/svg"><use href="https://evil.example/sprite.svg#x"/></svg>',
      '<svg xmlns="http://www.w3.org/2000/svg"><image xlink:href="https://evil.example/track.png"/></svg>',
      '<svg xmlns="http://www.w3.org/2000/svg"><style>@import url(https://evil.example/a.css);</style><rect width="10" height="10"/></svg>',
      '<svg xmlns="http://www.w3.org/2000/svg"><rect style="fill:url(https://evil.example/a)" width="10" height="10"/></svg>',
    ];

    for (const payload of attacks) {
      const b64Uri = `data:image/svg+xml;base64,${Buffer.from(payload, 'utf8').toString('base64')}`;
      assert.equal(isSafeMediaUrl(b64Uri), false, `Expected Base64 SVG attack blocked: ${payload}`);

      const resolved = resolveSafeQuestionMedia({
        id: 'xss_b64_q',
        media: {
          id: 'xss_b64_fig',
          questionId: 'xss_b64_q',
          kind: 'geometry',
          renderMode: 'verified_svg',
          src: b64Uri,
          originalSrc: '',
          alt: 'غير آمن',
          verification: { verified: true, fallbackToOriginal: false },
        },
      });
      assert.equal(resolved, null, 'Blocked Base64 SVG must never reach rendering');
    }

    // Valid safe SVG encoded in Base64 MUST pass
    const cleanSvg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><circle cx="50" cy="50" r="30" fill="none" stroke="#0f172a"/></svg>`;
    const cleanB64 = `data:image/svg+xml;base64,${Buffer.from(cleanSvg, 'utf8').toString('base64')}`;
    assert.equal(isSafeMediaUrl(cleanB64), true);
  });

  // Test 4: Reject untrusted https:// URLs consistently across questionMedia.ts & backupSanitizer.ts
  runTest('4. رفض الروابط الخارجية https:// غير الموثوقة في questionMedia.ts وbackupSanitizer.ts', () => {
    const externalUrl = 'https://untrusted.example.com/diagram.png';
    assert.equal(isSafeMediaUrl(externalUrl), false);
    assert.equal(isSafeMediaUrl('//untrusted.example.com/diagram.png'), false);

    assert.equal(
      resolveSafeQuestionMedia({
        id: 'ext_q1',
        media: {
          id: 'ext_fig1',
          questionId: 'ext_q1',
          kind: 'diagram',
          renderMode: 'raster',
          src: externalUrl,
          originalSrc: externalUrl,
          alt: 'رابط خارجي غير موثوق',
        },
      }),
      null,
    );

    const sanitizedSaved = sanitizeSavedQuestions([
      {
        id: 'ext_q1',
        subject: 'biology',
        subjectName: 'الأحياء 1',
        lessonTitle: 'درس',
        q: 'سؤال',
        correctOption: 'أ',
        explanation: 'شرح',
        media: {
          id: 'ext_fig1',
          questionId: 'ext_q1',
          kind: 'diagram',
          renderMode: 'raster',
          src: externalUrl,
          originalSrc: externalUrl,
          alt: 'خارجي',
        },
      },
    ]);
    assert.equal(sanitizedSaved.length, 1);
    assert.equal(sanitizedSaved[0].media, undefined);
  });

  // Test 5: Zoom modal originalSrc failure isolation
  runTest('5. عدم اختفاء الصورة الصالحة أو انهيار المكون عند فشل originalSrc داخل نافذة التكبير', () => {
    const svgSrc =
      'data:image/svg+xml;utf8,' +
      encodeURIComponent(
        '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><polygon points="10,90 50,10 90,90" fill="none" stroke="#000"/></svg>',
      );
    const resolved = resolveSafeQuestionMedia({
      id: 'zoom_err_q1',
      media: {
        id: 'zoom_err_fig1',
        questionId: 'zoom_err_q1',
        kind: 'geometry',
        renderMode: 'verified_svg',
        src: svgSrc,
        originalSrc: '/assets/questions/non_existent_orig.png',
        alt: 'مثلث',
        verification: { verified: true, fallbackToOriginal: false, verifiedBy: 'qa' },
      },
    });
    assert.ok(resolved);

    // Simulate user clicking "المصدر الأصلي" in zoom modal and originalSrc failing to load:
    const afterZoomOriginalFail = applyQuestionMediaImageError(
      {
        activeSrc: resolved.src,
        loadFailed: false,
        showOriginalInZoom: true,
        zoomOriginalFailed: false,
        zoomActiveFailed: false,
      },
      resolved,
      'zoom',
    );
    assert.equal(afterZoomOriginalFail.zoomOriginalFailed, true);
    assert.equal(afterZoomOriginalFail.loadFailed, false, 'Card figure MUST remain mounted');
    assert.equal(afterZoomOriginalFail.activeSrc, resolved.src, 'Working activeSrc MUST NOT be overwritten');

    // Card failure on primary src still falls back to originalSrc before hiding:
    const afterCardSvgFail = applyQuestionMediaImageError(
      {
        activeSrc: resolved.src,
        loadFailed: false,
        showOriginalInZoom: false,
        zoomOriginalFailed: false,
        zoomActiveFailed: false,
      },
      resolved,
      'card',
    );
    assert.equal(afterCardSvgFail.activeSrc, resolved.originalSrc);
    assert.equal(afterCardSvgFail.loadFailed, false);
  });

  // Test 6: AI Assistant media rendering across review_quiz, hard_q_quiz, improve_quiz, activeContextQuestion
  runTest('6. عرض الصور والأشكال داخل المساعد الذكي في جميع أوضاع الأسئلة', () => {
    const geomSvg =
      '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 160"><polygon points="30,130 30,30 170,130" fill="none" stroke="#0f172a"/><text x="90" y="95">س</text></svg>';
    const sampleMedia: QuestionMedia = {
      id: 'assist_q_fig1',
      questionId: 'assist_q_1',
      kind: 'geometry',
      renderMode: 'verified_svg',
      src: 'data:image/svg+xml;utf8,' + encodeURIComponent(geomSvg),
      originalSrc: '/assets/aistudio/icon.page_e5fa0268.png',
      alt: 'مثلث توضيحي في المساعد الذكي',
      verification: { verified: true, fallbackToOriginal: false, verifiedBy: 'qa' },
    };

    const customPool: NormalizedQuestion[] = [
      {
        ...LESSONS_DATA[0].questions[0],
        id: 'assist_q_1',
        q: 'أوجد قيمة س في الشكل المقابل',
        media: sampleMedia,
      },
    ];

    // 6a) activeContextQuestion
    const ctxHtml = renderToStaticMarkup(
      React.createElement(SiteAssistantModal, {
        open: true,
        onClose: () => {},
        contextQuestion: {
          q: 'أوجد قيمة س في الشكل المقابل',
          questionId: 'assist_q_1',
          subject: 'biology',
          subjectName: 'الرياضيات',
          lessonTitle: 'المثلثات',
          media: sampleMedia,
        },
      }),
    );
    assert.ok(ctxHtml.includes('<figure'), 'activeContextQuestion renders figure');
    assert.ok(ctxHtml.includes('مثلث توضيحي في المساعد الذكي'));

    // 6b) review_quiz, hard_q_quiz, improve_quiz
    for (const step of ['review_quiz', 'hard_q_quiz', 'improve_quiz'] as const) {
      const state: AssistantEngineState = {
        ...createInitialAssistantEngineState(),
        current: {
          step,
          subject: 'biology',
          lessonId: customPool[0].lessonId,
          quizQuestionId: 'assist_q_1',
        },
      };
      const html = renderToStaticMarkup(
        React.createElement(SiteAssistantModal, {
          open: true,
          onClose: () => {},
          initialEngineState: state,
          questionsPool: customPool,
        }),
      );
      assert.ok(html.includes('<figure'), `${step} renders QuestionMediaFigure`);
      assert.ok(html.includes('data:image/svg+xml'), `${step} includes media src`);
    }
  });

  // Test 7: Real Arabic & English PDF scan + RTL normalization + OCR flagging + extract
  runTest('7. اختبار scan وextract على ملفات PDF عربية وإنجليزية فعلية مع معالجة RTL وOCR', () => {
    const arPdf = path.resolve(process.cwd(), 'public/assets/aistudio/10____f5c7249e.pdf');
    const enScannedPdf = path.resolve(process.cwd(), 'public/assets/aistudio/MegaGoal1_pages_2_to_102_7183edfe.pdf');
    assert.ok(fs.existsSync(arPdf));
    assert.ok(fs.existsSync(enScannedPdf));

    // Verify RTL visual reversal reconstruction on Ghostscript txtwrite sample
    const rawPage3 = extractPdfPageText(arPdf, 3);
    const normalizedPage3 = normalizePdfVisualArabicText(rawPage3);
    assert.ok(normalizedPage3.includes('شكل') || normalizedPage3.includes('انظر'), 'Reconstructs reversed RTL Arabic text');
    const cues = detectVisualCuesInText(rawPage3);
    assert.ok(cues.length >= 1, 'Detects Arabic visual cue on reversed Ghostscript txtwrite page 3');

    // Real scan on Arabic PDF pages 2-3
    const arScan = scanPdfPages(arPdf, { startPage: 2, endPage: 3, scanDpi: 100 });
    assert.ok(arScan.summary.pagesWithCues.includes(2) && arScan.summary.pagesWithCues.includes(3));
    assert.equal(arScan.summary.ocrRequiredPages.length, 0);

    // Real scan on image-only MegaGoal1 English PDF must detect 0 text -> ocrRequired: true
    const enScan = scanPdfPages(enScannedPdf, { startPage: 1, endPage: 2, scanDpi: 100 });
    assert.deepEqual(enScan.summary.ocrRequiredPages, [1, 2]);
    assert.equal(enScan.findings[0].ocrRequired, true);
    assert.ok(enScan.findings[0].warning?.includes('OCR'));

    // Real extract into temp outputDir at 300 DPI
    const extracted = extractAndBindQuestionFigure({
      pdfPath: path.resolve(process.cwd(), 'public/assets/aistudio/1_____0dd95663.pdf'),
      pageNum: 1,
      questionId: 'real_pdf_test_q1',
      subject: 'biology',
      cropBox: { x: 0.1, y: 0.15, width: 0.8, height: 0.35, unit: 'norm' },
      dpi: 300,
      outputDir: tmpDir,
      publicUrlPrefix: '/assets/questions',
    }) as QuestionMedia;
    assert.equal(extracted.renderMode, 'raster');
    assert.ok((extracted.width || 0) > 1000);
  });

  // Test 8: 2D connected component separation (side-by-side text + diagram + detached labels)
  runTest('8. فصل الشكل عن النص المجاور مع ضم التسميات والأرقام القريبة ثنائياً', () => {
    const W = 600;
    const H = 400;
    const pixels = Buffer.alloc(W * H * 3, 255); // Pure white background
    const drawRect = (x0: number, y0: number, x1: number, y1: number, rgb: [number, number, number] = [20, 20, 20]) => {
      for (let y = Math.max(0, y0); y <= Math.min(H - 1, y1); y++) {
        for (let x = Math.max(0, x0); x <= Math.min(W - 1, x1); x++) {
          const i = (y * W + x) * 3;
          pixels[i] = rgb[0];
          pixels[i + 1] = rgb[1];
          pixels[i + 2] = rgb[2];
        }
      }
    };

    // Left diagram (x: 40..220, y: 90..260) — hollow colored triangle/box frame
    drawRect(50, 100, 220, 106, [15, 118, 110]);
    drawRect(50, 250, 220, 256, [15, 118, 110]);
    drawRect(50, 100, 56, 256, [15, 118, 110]);
    drawRect(214, 100, 220, 256, [15, 118, 110]);

    // Detached vertex/measurement labels right next to diagram (gap ~8px <= 3.6% of 400px = 14px)
    drawRect(120, 86, 145, 92, [20, 20, 20]); // Top vertex label
    drawRect(228, 165, 252, 175, [20, 20, 20]); // Right side label

    // Side-by-side question text column far to the right (x: 340..560) — gap 88px!
    drawRect(340, 110, 550, 118, [30, 30, 30]);
    drawRect(360, 132, 550, 140, [30, 30, 30]);
    drawRect(350, 154, 550, 162, [30, 30, 30]);

    const pngBuf = encodePng({ width: W, height: H, colorType: 2, pixels });
    const decoded = decodePng(pngBuf);
    const regions = detectFigureRegions(decoded);

    assert.ok(regions.length >= 1, 'Detects figure region');
    const fig = regions[0];
    // Must NOT merge with right text column at x >= 340!
    assert.ok(fig.x + fig.width < 320, `Side-by-side text must stay excluded (got right edge ${fig.x + fig.width})`);
    // Must include detached labels at y=86 and x=252!
    assert.ok(fig.y <= 88, `Top detached label must be preserved (got y=${fig.y})`);
    assert.ok(fig.x + fig.width >= 250, `Right detached label must be preserved (got right=${fig.x + fig.width})`);
  });

  // Test 9: Reject verified_svg promotion when coordinate geometry fails or is unverified
  runTest('9. رفض الترقية إلى verified_svg دون تحقق هندسي حقيقي واعتماده عند صحة الإحداثيات', () => {
    // Polygon has vertices (90,200)-(200,60)-(310,200): actual apex is ~76.3° and base ~51.8°, NOT 65°/40°!
    const textOnlyFakeGeometry = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 260">
      <polygon points="90,200 200,60 310,200" fill="none" stroke="#0f172a" stroke-width="2" />
      <text x="195" y="100">65°</text><text x="120" y="190">40°</text>
    </svg>`;

    // Checking tokens alone must NOT allow promotion to verified_svg
    const noGeomSpecCheck = verifySvgMathematicalIntegrity(textOnlyFakeGeometry, {
      requiredTokens: ['65°', '40°'],
      minShapePrimitives: 1,
    });
    assert.equal(noGeomSpecCheck.passed, true);
    assert.equal(noGeomSpecCheck.geometricVerified, false);
    assert.equal(noGeomSpecCheck.canPromoteToVerifiedSvg, false, 'Text alone must NEVER authorize verified_svg');

    // Checking actual triangle angles against claimed [65, 40, 75] MUST FAIL!
    const angleMismatchCheck = verifySvgMathematicalIntegrity(textOnlyFakeGeometry, {
      requiredTokens: ['65°', '40°'],
      geometry: { triangleAnglesDeg: [65, 40, 75], angleToleranceDeg: 2 },
    });
    assert.equal(angleMismatchCheck.passed, false);
    assert.equal(angleMismatchCheck.canPromoteToVerifiedSvg, false);

    // True 3-4-5 right triangle SVG (vertices (40,200), (40,80) [len 120], (200,200) [len 160], hyp 200)
    const trueRightTriangleSvg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 280 240">
      <polygon points="40,200 40,80 200,200" fill="none" stroke="#0f172a" stroke-width="2" />
      <text x="20" y="140">3 سم</text><text x="115" y="220">4 سم</text><text x="55" y="190">90°</text>
    </svg>`;
    const validGeomCheck = verifySvgMathematicalIntegrity(trueRightTriangleSvg, {
      requiredTokens: ['3 سم', '4 سم', '90°'],
      geometry: {
        requireRightAngle: true,
        sideLengthRatios: [3, 4, 5],
        ratioTolerance: 0.04,
      },
    });
    assert.equal(validGeomCheck.passed, true);
    assert.equal(validGeomCheck.geometricVerified, true);
    assert.equal(validGeomCheck.canPromoteToVerifiedSvg, true);

    // True linear function y = +1x (Cartesian slope +1 -> SVG y goes down from 180 to 60 as x goes 60 to 180)
    const trueLineSvg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 260 220">
      <line x1="30" y1="190" x2="230" y2="190" stroke="#94a3b8" />
      <line x1="40" y1="20" x2="40" y2="200" stroke="#94a3b8" />
      <line x1="60" y1="180" x2="180" y2="60" stroke="#059669" stroke-width="2.5" />
      <text x="140" y="75">y = x</text>
    </svg>`;
    const lineCheck = verifySvgMathematicalIntegrity(trueLineSvg, {
      requiredTokens: ['y = x'],
      geometry: { linearFunction: { slopeSign: 'positive', expectedSlope: 1, tolerance: 0.05 } },
    });
    assert.equal(lineCheck.canPromoteToVerifiedSvg, true);

    // Also confirm extractAndBindQuestionFigure keeps raster fallback when no geometrySpec/manualAuditApproved
    const samplePdf = path.resolve(process.cwd(), 'public/assets/aistudio/1_____0dd95663.pdf');
    const svgPath = path.join(tmpDir, 'geom_unverified.svg');
    fs.writeFileSync(svgPath, textOnlyFakeGeometry, 'utf8');
    const unpromoted = extractAndBindQuestionFigure({
      pdfPath: samplePdf,
      pageNum: 1,
      questionId: 'no_auto_promote_q1',
      subject: 'biology',
      cropBox: { x: 0.1, y: 0.15, width: 0.4, height: 0.26, unit: 'norm' },
      dpi: 150,
      outputDir: tmpDir,
      publicUrlPrefix: '/assets/questions',
      svgCandidatePath: svgPath,
      requiredTokens: ['65°', '40°'],
      verifiedBy: 'qa-bot',
    });
    assert.equal(unpromoted.renderMode, 'raster');
    assert.equal(unpromoted.src, unpromoted.originalSrc);
    assert.equal(unpromoted.verification.fallbackToOriginal, true);

    // And promotes ONLY when geometric verification passes!
    const validSvgPath = path.join(tmpDir, 'geom_valid.svg');
    fs.writeFileSync(validSvgPath, trueRightTriangleSvg, 'utf8');
    const promoted = extractAndBindQuestionFigure({
      pdfPath: samplePdf,
      pageNum: 1,
      questionId: 'promoted_valid_q1',
      subject: 'biology',
      cropBox: { x: 0.1, y: 0.15, width: 0.25, height: 0.3, unit: 'norm' },
      dpi: 150,
      outputDir: tmpDir,
      publicUrlPrefix: '/assets/questions',
      svgCandidatePath: validSvgPath,
      requiredTokens: ['3 سم', '4 سم', '90°'],
      geometrySpec: { requireRightAngle: true, sideLengthRatios: [3, 4, 5] },
      verifiedBy: 'qa-math',
    });
    assert.equal(promoted.renderMode, 'verified_svg');
    assert.equal(promoted.verification.verified, true);
  });

  // Test 10: Local backup export/restore preserves safe data: URLs without truncation or loss
  runTest('10. الحفاظ على صور data: URLs الآمنة عند التصدير والاستيراد في النسخ الاحتياطي', () => {
    const longSafeSvg =
      '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 320 220">' +
      '<polygon points="40,180 40,40 260,180" fill="none" stroke="#0f172a" stroke-width="2" />' +
      '<text x="120" y="198">قاعدة المثلث الطويلة للتحقق من عدم القص عند 300 حرف — 12 سم</text>' +
      '</svg>';
    const longDataUri = 'data:image/svg+xml;utf8,' + encodeURIComponent(longSafeSvg);
    assert.ok(longDataUri.length > 350, 'Test URI exceeds legacy 300-char limit');

    const backup = sanitizeBackupPayload({
      app: 'mraj3aty',
      version: 2,
      exportedAt: '2026-12-14T00:00:00.000Z',
      settings: DEFAULT_SITE_SETTINGS,
      savedQuestions: [
        {
          id: 'backup_data_q1',
          subject: 'biology',
          subjectName: 'الأحياء 1',
          lessonTitle: 'درس',
          q: 'سؤال مع صورة data:',
          correctOption: 'إجابة',
          explanation: 'شرح',
          media: {
            id: 'backup_data_fig1',
            questionId: 'backup_data_q1',
            kind: 'geometry',
            renderMode: 'verified_svg',
            src: longDataUri,
            originalSrc: longDataUri,
            alt: 'مثلث',
            verification: { verified: true, fallbackToOriginal: false, verifiedBy: 'qa' },
          },
        },
      ],
      savedExams: [],
      dailyState: { streak: 0, lastAnsweredDate: null, todayAnswer: null, todayQuestionId: null, todayPeriod: 'period1' },
      unlockedAchievements: {},
      achievementMetrics: {},
      glossarySaved: [],
      glossaryMastered: [],
    });

    assert.ok(backup);
    assert.equal(backup.savedQuestions.length, 1);
    assert.equal(backup.savedQuestions[0].media?.src, longDataUri);
    assert.equal(backup.savedQuestions[0].media?.renderMode, 'verified_svg');
  });

  // Test 11: Saved questions hydration + exams + results + anti-mix protection without breaking legacy data
  runTest('11. بقاء ربط الصور بالأسئلة المحفوظة والاختبارات والنتائج وحماية عدم الاختلاط', () => {
    const customMedia: QuestionMedia = {
      id: 'hydrated_fig_1',
      questionId: 'hydrated_q_1',
      kind: 'diagram',
      renderMode: 'raster',
      src: '/assets/aistudio/icon.page_e5fa0268.png',
      originalSrc: '/assets/aistudio/icon.page_e5fa0268.png',
      alt: 'شكل محفوظ',
    };

    const miniCurriculum = buildBalancedLessonsData([
      {
        id: 'sample_l1',
        subject: 'biology',
        period: 'period1',
        title: 'درس تجريبي',
        questions: [
          {
            id: 'hydrated_q_1',
            q: 'ما اسم التركيب الموضح؟',
            options: ['أ', 'ب', 'ج', 'د'],
            answer: 0,
            hint: 'تلميح',
            explanation: 'شرح',
            media: customMedia,
          },
        ],
      },
    ]);

    // Simulate SavedQuestionItem loaded back from Firestore (no `media` property stored in cloud doc)
    const cloudLoadedWithoutMedia: SavedQuestionItem[] = [
      {
        id: 'hydrated_q_1',
        subject: 'biology',
        subjectName: 'الأحياء 1',
        lessonTitle: 'درس تجريبي',
        q: 'ما اسم التركيب الموضح؟',
        correctOption: 'أ',
        explanation: 'شرح',
      },
    ];

    const hydrated = hydrateSavedQuestionsMedia(cloudLoadedWithoutMedia, [], miniCurriculum);
    assert.equal(hydrated[0].media?.src, customMedia.src);
    assert.equal(hydrated[0].media?.questionId, 'hydrated_q_1');

    // Screens render cleanly with hydrated media
    const qPrepared: ShuffledQuestion = prepareBalancedExamQuestions(miniCurriculum[0].questions)[0];
    const examHtml = renderToStaticMarkup(
      React.createElement(ExamScreen, {
        examQuestions: [qPrepared],
        currentIndex: 0,
        userAnswers: [null],
        pendingSelection: null,
        instantFeedback: true,
        noTimer: true,
        timerSecondsRemaining: 0,
        fiftyFiftyUsed: false,
        eliminatedOptionsMap: {},
        isCurrentQuestionSaved: true,
        onSelectOption: () => {},
        onConfirmAnswer: () => {},
        onUseFiftyFifty: () => {},
        onToggleBookmark: () => {},
        onNavigateQuestion: () => {},
        onJumpToQuestion: () => {},
        onFinishExam: () => {},
      }),
    );
    assert.ok(examHtml.includes('<figure'));

    const resHtml = renderToStaticMarkup(
      React.createElement(ResultsScreen, {
        examQuestions: [qPrepared],
        userAnswers: [0],
        isExamSaved: false,
        onSaveExam: () => {},
        onNewExam: () => {},
        onGoToSubjectsHub: () => {},
      }),
    );
    assert.ok(resHtml.includes('<figure'));

    const chHtml = renderToStaticMarkup(
      React.createElement(ChallengeExamScreen, {
        challengeSubject: 'biology',
        challengeQuestions: [qPrepared],
        challengeIndex: 0,
        challengeAnswers: [null],
        challengeLocked: [false],
        challengePendingOption: null,
        challengeTimerEnabled: false,
        challengeSecondsLeft: 0,
        onSelectPendingOption: () => {},
        onConfirmAnswer: () => {},
        onNavigate: () => {},
        onJumpTo: () => {},
        onSubmitChallenge: () => {},
      }),
    );
    assert.ok(chHtml.includes('<figure'));

    const chResHtml = renderToStaticMarkup(
      React.createElement(ChallengeResultsScreen, {
        challengeQuestions: [qPrepared],
        challengeAnswers: [0],
        challengeSecondsElapsed: 20,
        onRestart: () => {},
        onGoToSubjectsHub: () => {},
      }),
    );
    assert.ok(chResHtml.includes('<figure'));

    const dailyHtml = renderToStaticMarkup(
      React.createElement(DailyQuestionModal, {
        open: true,
        dailyState: { streak: 1, lastAnsweredDate: null, todayAnswer: null, todayQuestionId: null, todayPeriod: 'period1' },
        solvedToday: false,
        dailyPeriod: 'period1',
        dailyDifficulty: 'medium',
        question: qPrepared,
        selectedOption: null,
        onSelectPeriod: () => {},
        onSelectDifficulty: () => {},
        onSelectOption: () => {},
        onSubmitAnswer: () => {},
        onClose: () => {},
      }),
    );
    assert.ok(dailyHtml.includes('<figure'));

    const savedHtml = renderToStaticMarkup(
      React.createElement(SavedQuestionsScreen, {
        savedQuestions: hydrated,
        onRemoveQuestion: () => {},
        onClearAll: () => {},
      }),
    );
    assert.ok(savedHtml.includes('<figure'));

    // Anti-mix protection + catalog validator
    assert.equal(resolveSafeQuestionMedia({ id: 'other_q', media: customMedia }), null);
    const catCheck = validateQuestionMediaCatalog([{ id: 'other_q', media: customMedia }]);
    assert.equal(catCheck.valid, false);

    // Compatibility with legacy pool & saved exams
    const legacyPool = LESSONS_DATA[0].questions.slice(0, 5);
    const combined = dedupeQuestions([...legacyPool, ...miniCurriculum[0].questions]);
    const selected = selectBalancedExamQuestions(combined, 5, 'random');
    assert.equal(selected.length, 5);
    assert.equal(
      sanitizeSavedExams([
        { id: 'ex1', date: '2026-12-14', subject: 'biology', subjectName: 'الأحياء 1', correct: 8, total: 10, percentage: 80 },
      ]).length,
      1,
    );
  });

  console.log('\nALL 11 FUNCTIONAL & SECURITY TESTS PASSED!');
} finally {
  fs.rmSync(tmpDir, { recursive: true, force: true });
}
