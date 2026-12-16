import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { ACHIEVEMENTS_CATALOG, LESSONS_DATA, SUBJECT_META, buildBalancedLessonsData } from '../src/data/curriculum';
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
  sanitizeAchievementMetrics,
  sanitizeBackupPayload,
  sanitizeSavedExams,
  sanitizeSavedQuestions,
} from '../src/utils/backupSanitizer';
import { DEFAULT_SITE_SETTINGS } from '../src/utils/storageValidation';
import {
  AssistantEngineState,
  createInitialAssistantEngineState,
  getOptionsForState,
  processAssistantAction,
} from '../src/utils/assistantEngine';
import {
  QuestionMediaFigure,
  applyQuestionMediaImageError,
} from '../src/components/QuestionMediaFigure';
import { SubjectsHub } from '../src/components/SubjectsHub';
import { SubjectSetup } from '../src/components/SubjectSetup';
import { ExamScreen } from '../src/components/ExamScreen';
import { ChallengeExamScreen, ChallengeResultsScreen, ChallengeSetupScreen } from '../src/components/ChallengeFlow';
import { ResultsScreen } from '../src/components/ResultsScreen';
import { SavedQuestionsScreen } from '../src/components/CollectionsScreens';
import { DailyQuestionModal, SiteAssistantModal } from '../src/components/Modals';
import { CLOUD_SUPPORTED_SUBJECTS, serializeCloudCounterMap } from '../src/services/cloudSyncService';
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

  // Test 12: Full Math 1-1 curriculum integrity, strict page ranges, & unmodified existing 7 subjects
  runTest('12. التحقق من كامل منهج الرياضيات 1-1 (27 درساً، الفترتين والنهائي، 100 شكل) وبقاء المواد السبع دون تغيير', () => {
    const mathLessons = LESSONS_DATA.filter((l) => l.subject === 'math');
    assert.equal(mathLessons.length, 27, 'Full Math 1-1 must contain 27 lessons (Ch.1-4)');
    assert.equal(SUBJECT_META.math.twoModeOnly, false);
    assert.equal(SUBJECT_META.math.hasFinalPeriod, true);
    assert.equal(ACHIEVEMENTS_CATALOG.length, 40, '40 total achievements including 4 Math badges');

    const p1Lessons = mathLessons.filter((l) => l.period === 'period1');
    const p2Lessons = mathLessons.filter((l) => l.period === 'period2');
    assert.equal(p1Lessons.length, 8, 'Period 1 must contain Ch.1 (8 lessons)');
    assert.equal(p2Lessons.length, 19, 'Period 2 must contain Ch.2-4 (19 lessons)');

    // Preserved Lesson 3-2 pilot integrity
    const lesson32 = mathLessons.find((l) => l.id === 'math_p1_1');
    assert.ok(lesson32 && lesson32.period === 'period2');
    assert.equal(lesson32.questions.length, 24);
    assert.equal(lesson32.questions.filter((q) => Boolean(q.media)).length, 17);

    // Strict PDF page boundaries (Period 1: Part1 12-73; Period 2: Part1 86-144 & Part2 1-119; exclude 74-85 & >119)
    for (const lesson of p1Lessons) {
      for (const q of lesson.questions) {
        const page = q.sourceMeta?.pdfPage ?? 0;
        assert.ok(page >= 12 && page <= 73, `Period 1 question ${q.id} page ${page} out of [12..73]`);
      }
    }
    for (const lesson of p2Lessons) {
      for (const q of lesson.questions) {
        const page = q.sourceMeta?.pdfPage ?? 0;
        const pdfFile = q.sourceMeta?.pdfFile || '';
        if (pdfFile.includes('part1')) {
          assert.ok(page >= 86 && page <= 144, `Period 2 Part1 question ${q.id} page ${page} out of [86..144]`);
        } else {
          assert.ok(page >= 1 && page <= 119, `Period 2 Part2 question ${q.id} page ${page} out of [1..119]`);
        }
      }
    }

    const allMathQs = mathLessons.flatMap((l) => l.questions);
    assert.equal(allMathQs.length, 289, 'Full Math 1-1 must contain 289 questions');
    const mediaQuestions = allMathQs.filter((q) => Boolean(q.media));
    assert.equal(mediaQuestions.length, 100, 'Full Math 1-1 must have 100 verified geometry/illustration figures');

    const manifestResult = validateQuestionMediaCatalog(allMathQs);
    assert.equal(manifestResult.valid, true, `Catalog errors: ${manifestResult.errors.join('; ')}`);

    for (const q of mediaQuestions) {
      const m = q.media!;
      assert.equal(m.questionId, q.id);
      assert.equal(m.renderMode, 'raster', 'All textbook figures must stay unmodified raster PNGs');
      assert.equal(m.src, m.originalSrc);
      assert.ok(m.src.startsWith('/assets/questions/math/'));
      const absAssetPath = path.resolve(process.cwd(), 'public', m.src.replace(/^\/+/, ''));
      assert.ok(fs.existsSync(absAssetPath), `Missing cropped raster asset on disk: ${absAssetPath}`);
      const safe = resolveSafeQuestionMedia(q);
      assert.ok(safe, `resolveSafeQuestionMedia rejected ${q.id}`);
    }

    // Balanced Final sampling covers both Period 1 and Period 2
    const finalSample = selectBalancedExamQuestions(allMathQs, 30, 'random');
    assert.equal(finalSample.length, 30);
    assert.ok(finalSample.some((q) => q.period === 'period1'), 'Final exam must sample from Period 1');
    assert.ok(finalSample.some((q) => q.period === 'period2'), 'Final exam must sample from Period 2');

    // Existing 7 subjects + math remain populated and intact
    for (const subj of CLOUD_SUPPORTED_SUBJECTS) {
      const subjLessons = LESSONS_DATA.filter((l) => l.subject === subj);
      assert.ok(subjLessons.length > 0, `Subject ${subj} must remain present`);
    }
  });

  // Test 13: Mathematical accuracy checks across Chapters 1–4 & preserved Lesson 3-2
  runTest('13. مطابقة الإجابات الرياضية الدقيقة في الفصول الأربعة (بما فيها درس 3-2 وتمارين الفصل 4)', () => {
    const mathQs = new Map(
      LESSONS_DATA.filter((l) => l.subject === 'math')
        .flatMap((l) => l.questions)
        .map((q) => [q.id, q]),
    );

    const getAnswerText = (id: string) => {
      const q = mathQs.get(id);
      assert.ok(q, `Missing question ${id}`);
      return q.options[q.answer];
    };

    // Preserved Lesson 3-2 checks
    assert.equal(getAnswerText('math_p1_1_q1'), '180°');
    assert.equal(getAnswerText('math_p1_1_q8'), 'm∠1 = 123°، m∠2 = 52°، m∠3 = 29°');
    assert.equal(getAnswerText('math_p1_1_q10'), '130°');
    assert.equal(getAnswerText('math_p1_1_q16'), 'متطابق الضلعين ومنفرج الزاوية، وقياس كلٍّ منهما 3.5°');
    assert.equal(getAnswerText('math_p1_1_q19'), '51°');
    assert.equal(getAnswerText('math_p1_1_q21'), 'مثلث منفرج الزاوية (x = 7 وأكبر زواياه 106°)');
    assert.equal(getAnswerText('math_p1_1_q23'), 'y = 13 ، z = 14');
    assert.equal(getAnswerText('math_p1_1_q24'), 'a + b = 90°');

    // Chapters 1, 2, 3, 4 verified visual-inspection checks
    assert.equal(getAnswerText('math_c2_2_q9'), '30°');
    assert.equal(getAnswerText('math_c3_6_q8'), '14');
    assert.equal(getAnswerText('math_c3_6_q9'), '∠A ≅ ∠BCA');
    assert.equal(getAnswerText('math_c4_1_q7'), '12');
    assert.equal(getAnswerText('math_c4_1_q9'), '30');
    assert.equal(getAnswerText('math_c4_1_q11'), 'النقطتان S و K فقط');
    assert.equal(getAnswerText('math_c4_4_q5'), 'الباب الأيمن');
    assert.equal(getAnswerText('math_c4_5_q7'), '6 < x < 17');
    assert.equal(getAnswerText('math_c4_6_q7'), '3.5 < x < 24');
    assert.equal(getAnswerText('math_c4_6_q9'), '2.8 < x < 12');
  });

  // Test 14: Render full Math 1-1 across all UI screens and Smart Assistant period routing
  runTest('14. عرض مادة الرياضيات 1-1 والأشكال الهندسية عبر جميع الشاشات والمساعد الذكي', () => {
    const mathLessons = LESSONS_DATA.filter((l) => l.subject === 'math');
    const mathLesson = mathLessons.find((l) => l.id === 'math_p1_1')!;
    const figQuestion = mathLesson.questions.find((q) => q.id === 'math_p1_1_q24')!;
    const ch4Question = mathLessons
      .find((l) => l.id === 'math_c4_6')!
      .questions.find((q) => q.id === 'math_c4_6_q9')!;
    const prepared = prepareBalancedExamQuestions([figQuestion, ch4Question]);

    const hubHtml = renderToStaticMarkup(
      React.createElement(SubjectsHub, {
        dailyStreak: 0,
        dailySolvedToday: false,
        achievementsUnlockedCount: 0,
        achievementsTotalCount: ACHIEVEMENTS_CATALOG.length,
        onOpenAssistant: () => {},
        onOpenDailyModal: () => {},
        onOpenChallengeHub: () => {},
        onOpenAchievements: () => {},
        onOpenSubject: () => {},
      }),
    );
    assert.ok(hubHtml.includes('الرياضيات 1-1'));
    assert.ok(hubHtml.includes('8 مواد دراسية معتمدة'));

    const setupHtml = renderToStaticMarkup(
      React.createElement(SubjectSetup, {
        currentSubject: 'math',
        currentPeriodTab: 'final',
        visibleLessons: mathLessons,
        selectedLessonIds: new Set(mathLessons.map((l) => l.id)),
        examDifficulty: 'random',
        easyCount: 80,
        mediumCount: 110,
        hardCount: 99,
        maxAvailable: 289,
        questionCount: 30,
        durationMinutes: 30,
        noTimer: false,
        instantFeedback: true,
        showDifficultyNotice: false,
        onSelectPeriodTab: () => {},
        onToggleLesson: () => {},
        onSelectAllVisible: () => {},
        onSelectDifficulty: () => {},
        onChangeQuestionCount: () => {},
        onChangeDuration: () => {},
        onToggleNoTimer: () => {},
        onToggleInstantFeedback: () => {},
        onStartExam: () => {},
      }),
    );
    assert.ok(setupHtml.includes('الفترة الأولى'));
    assert.ok(setupHtml.includes('الفترة الثانية'));
    assert.ok(setupHtml.includes('الفترة النهائية'));

    const chSetupHtml = renderToStaticMarkup(
      React.createElement(ChallengeSetupScreen, {
        challengeSubject: 'math',
        challengePeriod: 'final',
        challengeDifficulty: 'mixed',
        challengeCount: 20,
        availableCount: 289,
        challengeTimerEnabled: true,
        challengeTimerMinutes: 20,
        onSelectSubject: () => {},
        onSelectPeriod: () => {},
        onSelectDifficulty: () => {},
        onChangeCount: () => {},
        onToggleTimerEnabled: () => {},
        onChangeTimerMinutes: () => {},
        onStartChallenge: () => {},
      }),
    );
    assert.ok(chSetupHtml.includes('الرياضيات 1-1'));

    const examHtml = renderToStaticMarkup(
      React.createElement(ExamScreen, {
        examQuestions: prepared,
        currentIndex: 1,
        userAnswers: [null, null],
        pendingSelection: null,
        instantFeedback: true,
        noTimer: true,
        timerSecondsRemaining: 0,
        fiftyFiftyUsed: false,
        eliminatedOptionsMap: {},
        isCurrentQuestionSaved: false,
        onSelectOption: () => {},
        onConfirmAnswer: () => {},
        onUseFiftyFifty: () => {},
        onToggleBookmark: () => {},
        onNavigateQuestion: () => {},
        onJumpToQuestion: () => {},
        onFinishExam: () => {},
      }),
    );
    assert.ok(examHtml.includes('/assets/questions/math/math_c4_6_q9_fig1_orig.png'));

    const chExamHtml = renderToStaticMarkup(
      React.createElement(ChallengeExamScreen, {
        challengeSubject: 'math',
        challengeQuestions: prepared,
        challengeIndex: 0,
        challengeAnswers: [null, null],
        challengeLocked: [false, false],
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
    assert.ok(chExamHtml.includes('/assets/questions/math/math_l3_2_p161_38.png'));

    // Assistant routes Math through review_period (period1, period2, final)
    const initState = createInitialAssistantEngineState();
    const step1 = processAssistantAction(
      initState,
      { id: 'sec_review', label: 'مراجعة درس', actionType: 'select_section', payload: 'review_lesson' },
    );
    const step2 = processAssistantAction(
      step1.nextState,
      { id: 'subj_math', label: 'الرياضيات 1-1', actionType: 'select_subject', payload: 'math' },
    );
    assert.equal(step2.nextState.current.step, 'review_period');
    const periodOpts = getOptionsForState(step2.nextState);
    assert.ok(periodOpts.some((opt) => opt.payload === 'period1'));
    assert.ok(periodOpts.some((opt) => opt.payload === 'period2'));
    assert.ok(periodOpts.some((opt) => opt.payload === 'final'));

    const stepFinal = processAssistantAction(
      step2.nextState,
      { id: 'rev_p_final', label: 'محتوى التحديد النهائي', actionType: 'select_period', payload: 'final' },
    );
    assert.equal(stepFinal.nextState.current.step, 'review_lesson');
    const finalLessonOpts = getOptionsForState(stepFinal.nextState);
    assert.ok(finalLessonOpts.some((opt) => opt.payload === 'math_c1_1'));
    assert.ok(finalLessonOpts.some((opt) => opt.payload === 'math_p1_1'));
    assert.ok(finalLessonOpts.some((opt) => opt.payload === 'math_c4_6'));
  });

  // Test 15: Cloud counter serialization includes 'math' (8 keys) and legacy 7-key docs hydrate safely
  runTest('15. تضمين مفتاح math في المزامنة السحابية وتوافق المستندات القديمة والنسخ الاحتياطي', () => {
    const localCounters = {
      biology: 2,
      kifayat: 1,
      chemistry: 0,
      english: 3,
      critical_thinking: 1,
      quran: 0,
      digital_tech: 4,
      math: 5,
    };
    const serialized = serializeCloudCounterMap(localCounters);
    const keys = Object.keys(serialized).sort();
    assert.deepEqual(keys, [...CLOUD_SUPPORTED_SUBJECTS].sort());
    assert.equal(serialized.math, 5);
    assert.equal(serialized.biology, 2);
    assert.equal(serialized.digital_tech, 4);

    // Legacy 7-key cloud metrics document hydrates with math defaulting cleanly to 0
    const hydratedLegacy = sanitizeAchievementMetrics({
      examsCompleted: { biology: 2, kifayat: 1, chemistry: 0, english: 3, critical_thinking: 1, quran: 0, digital_tech: 4 },
      challengesCompleted: { biology: 1 },
      totalCorrectAnswers: 10,
      totalQuestionsAnswered: 12,
      hardExamsPassedCount: 0,
      glossaryMasteredCount: 0,
    });
    assert.equal(hydratedLegacy.examsCompleted.math, 0);
    assert.equal(hydratedLegacy.examsCompleted.digital_tech, 4);

    // Local backup sanitizer preserves math progress and saved math questions with media
    const backup = sanitizeBackupPayload({
      app: 'mraj3aty',
      version: 1,
      exportedAt: '2026-12-15T00:00:00.000Z',
      settings: DEFAULT_SITE_SETTINGS,
      savedQuestions: [
        {
          id: 'math_p1_1_q10',
          subject: 'math',
          subjectName: 'الرياضيات 1-1',
          lessonTitle: 'الدرس 3-2: زوايا المثلثات',
          q: 'سؤال',
          correctOption: '130°',
          explanation: 'شرح',
          media: LESSONS_DATA.find((l) => l.subject === 'math' && l.id === 'math_p1_1')!.questions.find((q) => q.id === 'math_p1_1_q10')!.media,
        },
      ],
      savedExams: [
        { id: 'math_ex_1', date: '2026-12-15', subject: 'math', subjectName: 'الرياضيات 1-1', correct: 24, total: 24, percentage: 100 },
      ],
      dailyState: { streak: 0, lastAnsweredDate: null, todayAnswer: null, todayQuestionId: null, todayPeriod: 'period1' },
      unlockedAchievements: {},
      achievementMetrics: { examsCompleted: localCounters, challengesCompleted: localCounters },
      glossarySaved: [],
      glossaryMastered: [],
    });
    assert.ok(backup);
    assert.equal(backup.achievementMetrics.examsCompleted.math, 5);
    assert.equal(backup.savedQuestions[0].subject, 'math');
    assert.equal(backup.savedQuestions[0].media?.src, '/assets/questions/math/math_l3_2_p157_2.png');
    assert.equal(backup.savedExams[0].subject, 'math');
  });

  console.log('\nALL 15 FUNCTIONAL, MEDIA & MATH PILOT TESTS PASSED!');
} finally {
  fs.rmSync(tmpDir, { recursive: true, force: true });
}
